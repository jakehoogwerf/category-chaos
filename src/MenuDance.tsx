import {useEffect,useRef,useState} from 'react';
import {CritterArt,critters} from './critters';
import {CritterLook} from './CritterLook';
import type {Look} from './cosmetics';
import './menu-dance.css';
const frames=96,columns=12,rows=8,duration=6667;
export default function MenuDance({id,look,dancing}:{id:string;look:Look;dancing:boolean}){
 const [atlas,setAtlas]=useState(''),[portraitError,setPortraitError]=useState(false),[frame,setFrame]=useState(0);
 const [reduced,setReduced]=useState(()=>matchMedia('(prefers-reduced-motion: reduce)').matches);
 const target=useRef<HTMLDivElement>(null);
 const name=critters.find(c=>c.id===id)?.name||'Critter';
 useEffect(()=>{const q=matchMedia('(prefers-reduced-motion: reduce)');const change=()=>setReduced(q.matches);q.addEventListener('change',change);return()=>q.removeEventListener('change',change)},[]);
 // Dance is a deliberate, reversible opt-in, not decorative autoplay.
 // Device preferences still suppress the idle/decorative animation elsewhere.
 useEffect(()=>{if(!dancing)return;let active=true;const img=new Image();const url=import.meta.env.BASE_URL+'dances-v2/'+id+'.webp';img.onload=()=>{if(active&&img.naturalWidth===2304&&img.naturalHeight===1536)setAtlas(url)};img.onerror=()=>{};img.src=url;return()=>{active=false;img.onload=null;img.onerror=null}},[id,dancing]);
 const baked=dancing&&!!atlas;
 useEffect(()=>{if(!dancing){setFrame(0);return}let request=0,start=-1,last=-1;
 function tick(now:number){if(start<0)start=now;const n=Math.floor(((now-start)%duration)*frames/duration);if(n!==last){last=n;setFrame(n)}request=requestAnimationFrame(tick)}
 request=requestAnimationFrame(tick);return()=>cancelAnimationFrame(request)
 },[dancing,id,baked]);
 // Fallback is a full-body portrait routine, not a single little hop.
 const t=frame/frames*Math.PI*2,phase=frame/frames;
 const wobble=Math.sin(t*3),kick=Math.max(0,Math.sin(t*6));
 const move=look.move==='spin'?Math.sin(t*2)*35:look.move==='disco'?Math.sin(t*6)*10:0;
 const fallbackTransform=dancing?('translate('+((id==='robot'?Math.sign(wobble):wobble)*12)+'%,'+(-kick*(look.move==='stomp'?15:10))+'%) rotate('+((id==='robot'?Math.sign(wobble)*14:wobble*19)+move)+'deg) scale('+ (1+.10*Math.cos(t*6))+','+(1-.14*Math.cos(t*6))+')'):'none';
 return <div ref={target} className={'feature-portrait menu-dance dance-v2'+(dancing?' dance-active':'')+(reduced?' dance-reduced':'')} data-dance-mode={!dancing?'idle':baked?'baked':'portrait'} data-dance-frame={dancing?frame:0}>
 <CritterLook look={look} active={dancing&&!reduced}><div className={'menu-dance-square move-'+look.move} style={dancing&&baked&&look.move!=='signature'?{transform:look.move==='spin'?'rotate('+Math.sin(t)*12+'deg)':look.move==='stomp'?'translateY('+(-kick*5)+'%)':'rotate('+Math.sin(t*6)*5+'deg)'}:undefined}>
 {baked?<div role="img" aria-label={name+' dancing'} className="dance-atlas" style={{backgroundImage:'url('+atlas+')',backgroundPosition:(frame%columns)*100/(columns-1)+'% '+Math.floor(frame/columns)*100/(rows-1)+'%'}}/>:<div className={'menu-dance-portrait dance-'+id} style={{transform:fallbackTransform}}>{portraitError?<CritterArt id={id}/>:<img src={import.meta.env.BASE_URL+'portraits/'+id+'.webp'} alt={name} draggable={false} onError={()=>setPortraitError(true)}/>}</div>}
 </div></CritterLook></div>
}
