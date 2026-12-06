export type NodeKind = 'source'|'concept'|'contribution'|'question'|'perspective'|'research'|'publication';
export type KnowledgeNode = {id:string;kind:NodeKind;title:string;body:string;source_type:string|null;source_url:string|null;locator:string;created_by:string;created_at:string;revision?:number;updated_at?:string};
export type Edge = {id:string;from_id:string;to_id:string;relation:string;explanation:string;status:'proposed'|'accepted'|'disputed'|'rejected';created_by:string};
export const relations=['RELATES_TO','SUPPORTS','CONTRADICTS','EXTENDS','REFERENCES','APPLIES_TO','PART_OF','DERIVED_FROM','ANSWERS','QUESTIONS','COMPARES_WITH'] as const;
export const sourceTypes=['book','video','podcast','article','paper','course','lecture','documentation','discussion','observation','other'];
export function normalizeConcept(value:string){return value.trim().replace(/\s+/g,' ').toLowerCase();}
export function collision(a:string,b:string,nodes:KnowledgeNode[],edges:Edge[],maxDepth=4){
 const ids=new Set(nodes.map(n=>n.id)); const accepted=edges.filter(e=>e.status==='accepted'&&ids.has(e.from_id)&&ids.has(e.to_id));
 const adjacent=new Map<string,Set<string>>();
 for(const e of accepted){if(!adjacent.has(e.from_id))adjacent.set(e.from_id,new Set());if(!adjacent.has(e.to_id))adjacent.set(e.to_id,new Set());adjacent.get(e.from_id)!.add(e.to_id);adjacent.get(e.to_id)!.add(e.from_id);}
 const neighbors=(id:string)=>adjacent.get(id)??new Set<string>();
 if(a===b||!ids.has(a)||!ids.has(b))return {shared:[],path:[]};
 const shared=[...neighbors(a)].filter(id=>neighbors(b).has(id));
 const seen=new Set([a]); const queue:string[][]=[[a]];
 while(queue.length){const path=queue.shift()!;const last=path[path.length-1];if(last===b)return {shared,path};if(path.length-1>=maxDepth)continue;for(const next of neighbors(last)){if(!seen.has(next)){seen.add(next);queue.push([...path,next]);}}}
 return {shared,path:[]};
}
export function visibleEdges(nodes:KnowledgeNode[],edges:Edge[]){const ids=new Set(nodes.map(n=>n.id));return edges.filter(e=>ids.has(e.from_id)&&ids.has(e.to_id)&&e.status!=='rejected');}
