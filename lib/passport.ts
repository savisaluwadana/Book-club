import type {KnowledgeNode,Edge} from './graph';
export type Journey={id:string;title:string;joined_at:string;total:number;completed:number};
export type JourneyStep={id:string;expedition_id:string};
export type JourneyCompletion={step_id:string;expedition_id:string;completed_at:string|null};
export function summarizeJourneys(enrollments:{expedition_id:string;joined_at:string}[],paths:{id:string;title:string}[],steps:JourneyStep[],progress:JourneyCompletion[]):Journey[]{
 const titles=new Map(paths.map(p=>[p.id,p.title]));
 const grouped=new Map<string,Set<string>>();
 for(const step of steps){if(!grouped.has(step.expedition_id))grouped.set(step.expedition_id,new Set());grouped.get(step.expedition_id)!.add(step.id)}
 const done=new Map<string,Set<string>>();
 for(const p of progress){if(!p.completed_at||!grouped.get(p.expedition_id)?.has(p.step_id))continue;if(!done.has(p.expedition_id))done.set(p.expedition_id,new Set());done.get(p.expedition_id)!.add(p.step_id)}
 return enrollments.filter(e=>titles.has(e.expedition_id)).map(e=>({id:e.expedition_id,title:titles.get(e.expedition_id)!,joined_at:e.joined_at,total:grouped.get(e.expedition_id)?.size??0,completed:done.get(e.expedition_id)?.size??0}));
}
export function passport(uid:string,nodes:KnowledgeNode[],edges:Edge[],journeys:Journey[]){
 const own=nodes.filter(n=>n.created_by===uid);
 const ownIds=new Set(own.map(n=>n.id));const ids=new Set(nodes.map(n=>n.id));
 const valid=edges.filter(e=>ids.has(e.from_id)&&ids.has(e.to_id)&&e.status!=='rejected');
 const personalEdges=valid.filter(e=>e.created_by===uid||((ownIds.has(e.from_id)||ownIds.has(e.to_id))&&e.status==='accepted'));
 const included=new Set(ownIds);for(const e of personalEdges){included.add(e.from_id);included.add(e.to_id)}
 const personalNodes=nodes.filter(n=>included.has(n.id));
 const accepted=valid.filter(e=>e.created_by===uid&&e.status==='accepted');
 const proposed=valid.filter(e=>e.created_by===uid&&e.status==='proposed');
 const completed=journeys.filter(j=>j.total>0&&j.total===j.completed);
 const concepts=personalNodes.filter(n=>n.kind==='concept');
 const timeline=[...own].sort((a,b)=>b.created_at.localeCompare(a.created_at)||a.id.localeCompare(b.id));
 const milestones=[
  {id:'contributor',title:'Knowledge contributor',description:'Captured a personal insight.',earned:own.some(n=>n.kind==='contribution')},
  {id:'connector',title:'Connection builder',description:'Proposed a connection or has an accepted/disputed connection of your own.',earned:valid.some(e=>e.created_by===uid)},
  {id:'reviewed',title:'Reviewed connection',description:'At least one connection you created is accepted by a community owner.',earned:accepted.length>0},
  {id:'researcher',title:'Research explorer',description:'Created a research question or project.',earned:own.some(n=>n.kind==='research')},
  {id:'author',title:'Community author',description:'Created a private journal publication.',earned:own.some(n=>n.kind==='publication')},
  {id:'expedition',title:'Expedition finisher',description:'Completed all steps in a nonempty learning journey.',earned:completed.length>0}
 ];
 return {own,personalNodes,personalEdges,accepted,proposed,completed,concepts,timeline,milestones};
}
export function personalSummary(result:ReturnType<typeof passport>,journeys:Journey[],limited:boolean){
 const ownCounts=new Map<string,number>();for(const n of result.own)ownCounts.set(n.kind,(ownCounts.get(n.kind)??0)+1);
 // Export only activity counts and earned milestone labels, never source titles, reflections, or other members' material.
 return ['# Intellectual Passport — private activity summary','This is a self-reported export of visible application records, not a credential or measure of expertise.',...(limited?['Some records were outside the loaded window. Counts are partial.']:[]),'','## Activity counts',...([...ownCounts].sort(([a],[b])=>a.localeCompare(b)).map(([k,v])=>'- '+k+': '+v)),'- Accepted connections created: '+result.accepted.length,'- Proposed connections created: '+result.proposed.length,'- Learning journeys loaded: '+journeys.length,'- Completed journeys: '+result.completed.length,'','## Milestones',...result.milestones.filter(m=>m.earned).map(m=>'- '+m.title)].join('\n');
}
