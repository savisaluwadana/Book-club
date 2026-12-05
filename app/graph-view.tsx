'use client';
import {useEffect,useRef} from 'react';
import type {KnowledgeNode,Edge} from '../lib/graph';
import {visibleEdges} from '../lib/graph';
const colors:Record<string,string>={concept:'#c4f45a',source:'#83b3d0',contribution:'#dfbd86',question:'#b79dcb',perspective:'#d899a0',research:'#80b6a1',publication:'#eae5cf'};
export default function GraphView({nodes,edges,onSelect}:{nodes:KnowledgeNode[],edges:Edge[],onSelect:(id:string)=>void}){
 const host=useRef<HTMLDivElement>(null);
 const select=useRef(onSelect);
 useEffect(()=>{select.current=onSelect},[onSelect]);
 useEffect(()=>{
  let cancelled=false;let graph:import('cytoscape').Core|undefined;
  void import('cytoscape').then(({default:cytoscape})=>{
   if(cancelled||!host.current)return;
   graph=cytoscape({container:host.current,elements:[...nodes.map(n=>({data:{id:n.id,label:n.title,color:colors[n.kind]}})),...visibleEdges(nodes,edges).map(e=>({data:{id:e.id,source:e.from_id,target:e.to_id,label:e.relation,status:e.status}}))],style:[
    {selector:'node',style:{'background-color':'data(color)',label:'data(label)',color:'#f3f0e7','font-size':11,'text-wrap':'wrap','text-max-width':'100px',width:20,height:20,'text-valign':'bottom','text-margin-y':6}},
    {selector:'edge',style:{width:1.5,'line-color':'#617061','target-arrow-color':'#617061','target-arrow-shape':'triangle','curve-style':'bezier'}},
    {selector:'edge[status != "accepted"]',style:{'line-style':'dashed'}},
    {selector:':selected',style:{'border-width':3,'border-color':'#f3f0e7'}}
   ],layout:{name:'cose',animate:false,padding:40},minZoom:.25,maxZoom:4});
   graph.on('tap','node',event=>select.current(event.target.id()));
  }).catch(()=>{if(host.current&&!cancelled)host.current.textContent='Graph renderer unavailable. Use the node list below.';});
  return()=>{cancelled=true;graph?.destroy()};
 },[nodes,edges]);
 return <div ref={host} className="graph" aria-label="Interactive knowledge graph; accessible node list follows"/>;
}
