import React,{useState} from 'react';
import {DndContext,DragOverlay,MouseSensor,TouchSensor,useSensor,useSensors,useDraggable,useDroppable,pointerWithin} from '@dnd-kit/core';
type Source={kind:'chosen'|'bank'|'punctuation';index:number;label:string};
export function TileDrag({children,onDrop}:{children:React.ReactNode;onDrop:(source:Source,target:string)=>void}){
 const sensors=useSensors(useSensor(MouseSensor,{activationConstraint:{distance:6}}),useSensor(TouchSensor,{activationConstraint:{delay:180,tolerance:8}}));
 const [drag,setDrag]=useState<Source|null>(null);
 return <DndContext sensors={sensors} autoScroll={{threshold:{x:0.1,y:0.1}}} collisionDetection={args=>{const hits=pointerWithin(args);return hits.sort((a,b)=>Number(String(b.id).startsWith('slot-'))-Number(String(a.id).startsWith('slot-')))}} onDragStart={e=>setDrag(e.active.data.current as Source)} onDragCancel={()=>setDrag(null)} onDragEnd={e=>{setDrag(null);if(e.over&&e.active.data.current)onDrop(e.active.data.current as Source,String(e.over.id))}}>
 {children}
 <DragOverlay dropAnimation={null} style={{pointerEvents:'none'}}>{drag&&<div className="tile dragged-preview" aria-hidden="true">{drag.label}</div>}</DragOverlay>
 </DndContext>
}
export function DropArea({id,className,children}:{id:string;className:string;children:React.ReactNode}){
 const {setNodeRef,isOver}=useDroppable({id});
 return <div ref={setNodeRef} className={className+(isOver?' drop-over':'')}>{children}</div>;
}
export function DragTile({dragId,source,className,disabled,onClick,onMove,ariaLabel,children}:{dragId:string;source:Source;className:string;disabled?:boolean;onClick:()=>void;onMove?:(direction:number)=>void;ariaLabel?:string;children:React.ReactNode}){
 const {attributes,listeners,setNodeRef,isDragging}=useDraggable({id:dragId,data:source,disabled});
 const {setNodeRef:setDropRef,isOver}=useDroppable({id:source.kind==='chosen'?'slot-'+source.index:'inactive-'+dragId,disabled:source.kind!=='chosen'});
 return <button ref={el=>{setNodeRef(el);if(source.kind==='chosen')setDropRef(el)}} {...attributes} {...listeners} aria-label={ariaLabel} className={className+(isDragging?' dragging':'')+(isOver&&source.kind==='chosen'?' drop-target':'')} disabled={disabled} onClick={onClick} onKeyDown={e=>{if(onMove&&['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();onMove(e.key==='ArrowLeft'?-1:1)}}}>{children}</button>
}
