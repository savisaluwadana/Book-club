import type {KnowledgeNode,Edge} from './graph';
export type ResearchCategory='support'|'counterargument'|'source'|'question'|'perspective'|'related';
export type ResearchItem={node:KnowledgeNode;edge:Edge;category:ResearchCategory};
export type Citation={node:KnowledgeNode;via:KnowledgeNode[]};
export function researchBoard(project:string,nodes:KnowledgeNode[],edges:Edge[]){
 const map=new Map(nodes.map(n=>[n.id,n]));
 if(map.get(project)?.kind!=='research')return {items:[] as ResearchItem[],citations:[] as Citation[]};
 const items:ResearchItem[]=[];
 for(const edge of edges){
  if(edge.status==='rejected'||(edge.from_id!==project&&edge.to_id!==project))continue;
  const node=map.get(edge.from_id===project?edge.to_id:edge.from_id);
  if(!node)continue;
  // A directional argument only supports/contradicts the project when it points into it.
  const category:ResearchCategory=edge.to_id===project&&edge.relation==='CONTRADICTS'?'counterargument':edge.to_id===project&&edge.relation==='SUPPORTS'?'support':node.kind==='source'?'source':node.kind==='question'?'question':node.kind==='perspective'?'perspective':'related';
  items.push({node,edge,category});
 }
 const refs=new Map<string,Citation>();
 function add(node:KnowledgeNode,via:KnowledgeNode){const existing=refs.get(node.id);if(existing){if(!existing.via.some(n=>n.id===via.id))existing.via.push(via)}else refs.set(node.id,{node,via:[via]});}
 for(const item of items){
  if(item.edge.status!=='accepted')continue;
  if(item.node.kind==='source'){add(item.node,map.get(project)!);continue}
  for(const edge of edges){
   if(edge.status!=='accepted'||edge.from_id!==item.node.id||!['DERIVED_FROM','REFERENCES'].includes(edge.relation))continue;
   const source=map.get(edge.to_id);if(source?.kind==='source')add(source,item.node);
  }
 }
 return {items,citations:[...refs.values()].sort((a,b)=>a.node.title.localeCompare(b.node.title))};
}
export function briefTemplate(project:KnowledgeNode,items:ResearchItem[],citations:Citation[]){
 const list=(categories:ResearchCategory[])=>items.filter(i=>i.edge.status==='accepted'&&categories.includes(i.category)).map(i=>'- '+i.node.title+' — '+i.edge.explanation).join('\n')||'- Add your own synthesis.';
 return ['Research question: '+project.title,'## Context\n'+project.body,'## Supporting arguments\n'+list(['support']),'## Counterarguments\n'+list(['counterargument']),'## Other perspectives and open questions\n'+list(['perspective','question','related']),'## Working conclusion\nWrite your own conclusion and distinguish evidence from interpretation.','## Sources to review\n'+(citations.map(c=>'- '+c.node.title+(c.node.source_url?' — '+c.node.source_url:'')).join('\n')||'- No accepted source links in this graph window.')].join('\n\n');
}
