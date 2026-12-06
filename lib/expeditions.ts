export type Expedition={id:string;title:string;description:string;created_by:string;created_at:string};
export type ExpeditionStep={id:string;position:number;title:string;instructions:string;node_id:string|null};
export type Progress={step_id:string;completed_at:string|null;reflection:string};
export type StepDraft={title:string;instructions:string;node_id:string|null};
export function expeditionProgress(steps:ExpeditionStep[],progress:Progress[]){
 const done=new Set(progress.filter(p=>p.completed_at!==null).map(p=>p.step_id));
 const completed=steps.filter(s=>done.has(s.id)).length;
 const total=steps.length;
 return {completed,total,percent:total?Math.round(completed/total*100):0,finished:total>0&&completed===total,next:[...steps].sort((a,b)=>a.position-b.position).find(s=>!done.has(s.id))??null};
}
export function validateSteps(steps:StepDraft[]){
 if(steps.length<1||steps.length>20)throw Error('Choose 1 to 20 steps.');
 return steps.map(s=>{const title=s.title.trim(),instructions=s.instructions.trim();if(!title||title.length>200||instructions.length>4000)throw Error('Every step needs a title of 1–200 characters and instructions of up to 4,000 characters.');return {title,instructions,node_id:s.node_id||null};});
}
