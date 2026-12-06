'use client';
import {useEffect,useRef,useState} from 'react';
import type {KnowledgeNode,Edge} from '../lib/graph';
import {visibleEdges} from '../lib/graph';
import {graphColors,graphInk} from '../lib/theme';
export default function GraphView({nodes,edges,onSelect,selectedId}:{nodes:KnowledgeNode[],edges:Edge[],onSelect:(id:string)=>void;selectedId?:string}){
 const host=useRef<HTMLDivElement>(null);
 const select=useRef(onSelect);
 const instance=useRef<import('cytoscape').Core|null>(null);
 const selected=useRef(selectedId);
 const [status,setStatus]=useState<'loading'|'ready'|'error'>('loading');
 useEffect(()=>{selected.current=selectedId;const cy=instance.current;if(cy){cy.nodes().unselect();if(selectedId)cy.getElementById(selectedId).select()}},[selectedId]);
 useEffect(()=>{select.current=onSelect},[onSelect]);
 useEffect(()=>{
  setStatus('loading');let cancelled=false;let observer:ResizeObserver|undefined;let graph:import('cytoscape').Core|undefined;
  void import('cytoscape').then(({default:cytoscape})=>{
   if(cancelled||!host.current)return;
   graph=cytoscape({container:host.current,elements:[...nodes.map(n=>({data:{id:n.id,label:n.title,color:graphColors[n.kind]}})),...visibleEdges(nodes,edges).map(e=>({data:{id:e.id,source:e.from_id,target:e.to_id,label:e.relation,status:e.status}}))],style:[
    {selector:'node',style:{'background-color':'data(color)',label:'data(label)',color:graphInk.label,'font-size':11,'text-wrap':'wrap','text-max-width':'100px',width:20,height:20,'text-valign':'bottom','text-margin-y':6}},
    {selector:'edge',style:{width:1.5,'line-color':graphInk.edge,'target-arrow-color':graphInk.edge,'target-arrow-shape':'triangle','curve-style':'bezier'}},
    {selector:'edge[status != "accepted"]',style:{'line-style':'dashed'}},
    {selector:':selected',style:{'border-width':3,'border-color':graphInk.selected}}
   ],layout:{name:'cose',animate:false,padding:40},minZoom:.25,maxZoom:4});
   instance.current=graph;if(typeof ResizeObserver!=='undefined'){observer=new ResizeObserver(()=>{if(!cancelled)graph?.resize()});observer.observe(host.current)}if(selected.current)graph.getElementById(selected.current).select();graph.on('tap','node',event=>select.current(event.target.id()));setStatus('ready');
  }).catch(()=>{if(!cancelled)setStatus('error');});
  return()=>{cancelled=true;observer?.disconnect();if(instance.current===graph)instance.current=null;graph?.destroy()};
 },[nodes,edges]);
 return <div className="graph-shell"><div className="row graph-tools"><button className="secondary" disabled={status!=='ready'} onClick={()=>{const cy=instance.current;if(cy)cy.zoom(Math.min(cy.maxZoom(),cy.zoom()*1.25))}}>Zoom in</button><button className="secondary" disabled={status!=='ready'} onClick={()=>{const cy=instance.current;if(cy)cy.zoom(Math.max(cy.minZoom(),cy.zoom()/1.25))}}>Zoom out</button><button className="secondary" disabled={status!=='ready'} onClick={()=>{const cy=instance.current;if(cy){cy.resize();cy.fit(undefined,40)}}}>Fit view</button></div>{status==='error'&&<p role="alert" className="notice">Graph renderer unavailable. Use the node list.</p>}<div ref={host} className="graph" aria-label="Interactive knowledge graph; accessible node list follows"/></div>;
}
