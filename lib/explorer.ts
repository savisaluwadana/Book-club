import type {KnowledgeNode,Edge} from './graph';
export type ExplorerFilter={query:string;kind:string;sourceType:string;relation:string;status:string;focusId:string;depth:number};
export const defaultExplorer:ExplorerFilter={query:'',kind:'all',sourceType:'all',relation:'all',status:'all',focusId:'',depth:1};
export function exploreGraph(nodes:KnowledgeNode[],edges:Edge[],f:ExplorerFilter){
 const map=new Map(nodes.map(n=>[n.id,n]));
 const allowed=edges.filter(e=>map.has(e.from_id)&&map.has(e.to_id)&&e.status!=='rejected'&&(f.status==='all'||e.status===f.status)&&(f.relation==='all'||e.relation===f.relation));
 const reached=new Set<string>();
 if(f.focusId&&map.has(f.focusId)){
  reached.add(f.focusId);let frontier=[f.focusId];
  const adj=new Map<string,string[]>();
  for(const e of allowed){adj.set(e.from_id,[...(adj.get(e.from_id)??[]),e.to_id]);adj.set(e.to_id,[...(adj.get(e.to_id)??[]),e.from_id]);}
  for(let i=0;i<Math.min(3,Math.max(0,f.depth));i++){const next:string[]=[];for(const id of frontier)for(const neighbor of adj.get(id)??[]){if(!reached.has(neighbor)){reached.add(neighbor);next.push(neighbor);}}frontier=next;}
 }
 const q=f.query.trim().toLowerCase();
 const result=nodes.filter(n=>(!f.focusId||reached.has(n.id))&&(n.id===f.focusId||((f.kind==='all'||n.kind===f.kind)&&(f.sourceType==='all'||(n.kind==='source'&&n.source_type===f.sourceType))&&(!q||[n.title,n.body,n.source_type].join(' ').toLowerCase().includes(q)))));
 const ids=new Set(result.map(n=>n.id));
 return {nodes:result,edges:allowed.filter(e=>ids.has(e.from_id)&&ids.has(e.to_id))};
}
export function discoveryList(nodes:KnowledgeNode[],edges:Edge[],mode:'recent'|'connected'|'unexplored'){
 const map=new Set(nodes.map(n=>n.id));const count=new Map<string,Set<string>>();
 for(const e of edges){if(e.status!=='accepted'||!map.has(e.from_id)||!map.has(e.to_id))continue;for(const [a,b] of [[e.from_id,e.to_id],[e.to_id,e.from_id]]){if(!count.has(a))count.set(a,new Set());count.get(a)!.add(b);}}
 const rows=nodes.map(node=>({node,connections:count.get(node.id)?.size??0}));
 const recent=(a:typeof rows[number],b:typeof rows[number])=>b.node.created_at.localeCompare(a.node.created_at)||a.node.id.localeCompare(b.node.id);
 return rows.sort((a,b)=>mode==='connected'?b.connections-a.connections||recent(a,b):mode==='unexplored'?a.connections-b.connections||recent(a,b):recent(a,b));
}
