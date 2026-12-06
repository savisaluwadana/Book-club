import type {KnowledgeNode,Edge} from './graph';
export function explainPath(path:string[],nodes:KnowledgeNode[],edges:Edge[]){
 const map=new Map(nodes.map(n=>[n.id,n]));return path.slice(1).map((id,i)=>{const from=path[i];return {from:map.get(from),to:map.get(id),links:edges.filter(e=>e.status==='accepted'&&((e.from_id===from&&e.to_id===id)||(e.from_id===id&&e.to_id===from))).sort((a,b)=>a.id.localeCompare(b.id))}});
}
export function connectedSources(root:string,nodes:KnowledgeNode[],edges:Edge[]){
 const byId=new Map(nodes.map(n=>[n.id,n]));const valid=edges.filter(e=>e.status==='accepted'&&byId.has(e.from_id)&&byId.has(e.to_id));
 const nearby=new Set([root]);for(const e of valid){if(e.from_id===root)nearby.add(e.to_id);if(e.to_id===root)nearby.add(e.from_id)}
 const refs=new Set<string>();for(const id of nearby){if(byId.get(id)?.kind==='source')refs.add(id);for(const e of valid){if(e.from_id===id&&['REFERENCES','DERIVED_FROM'].includes(e.relation)&&byId.get(e.to_id)?.kind==='source')refs.add(e.to_id)}}
 return [...refs].map(id=>byId.get(id)!).sort((a,b)=>a.title.localeCompare(b.title));
}
export function crossFormatPairs(nodes:KnowledgeNode[],edges:Edge[]){
 const byId=new Map(nodes.map(n=>[n.id,n]));const groups=new Map<string,Set<string>>();
 for(const e of edges){if(e.status!=='accepted')continue;const a=byId.get(e.from_id),b=byId.get(e.to_id);if(!a||!b)continue;const source=a.kind==='source'&&b.kind==='concept'?a:b.kind==='source'&&a.kind==='concept'?b:null;const concept=source===a?b:source===b?a:null;if(!source?.source_type||!concept)continue;if(!groups.has(concept.id))groups.set(concept.id,new Set());groups.get(concept.id)!.add(source.id)}
 const result:{concept:KnowledgeNode;left:KnowledgeNode;right:KnowledgeNode}[]=[];
 for(const [id,sourceIds] of groups){const sources=[...sourceIds].map(x=>byId.get(x)!).sort((a,b)=>a.id.localeCompare(b.id));for(let i=0;i<sources.length;i++)for(let j=i+1;j<sources.length;j++){if(sources[i].source_type!==sources[j].source_type){result.push({concept:byId.get(id)!,left:sources[i],right:sources[j]});if(result.length===12)return result}}}
 return result;
}
