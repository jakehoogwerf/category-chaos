import {useEffect,useState} from 'react';
import {CritterArt,critters} from './critters';
import {CritterLook} from './CritterLook';
import type {Look} from './cosmetics';
import './menu-dance.css';
export default function MenuDance({id,look,dancing}:{id:string;look:Look;dancing:boolean}){
 const [atlas,setAtlas]=useState(''),[portraitError,setPortraitError]=useState(false);
 const [reduced,setReduced]=useState(()=>matchMedia('(prefers-reduced-motion: reduce)').matches);
 const name=critters.find(c=>c.id===id)?.name||'Critter';
 useEffect(()=>{const q=matchMedia('(prefers-reduced-motion: reduce)');const change=()=>setReduced(q.matches);q.addEventListener('change',change);return()=>q.removeEventListener('change',change)},[]);
 useEffect(()=>{if(!dancing||reduced)return;let active=true;const img=new Image();const url=import.meta.env.BASE_URL+'dances/'+id+'.webp';img.onload=()=>{if(active&&img.naturalWidth===1536&&img.naturalHeight===1152)setAtlas(url)};img.onerror=()=>{};img.src=url;return()=>{active=false;img.onload=null;img.onerror=null}},[id,dancing,reduced]);
 const baked=dancing&&!reduced&&!!atlas;
 return <div className={'feature-portrait menu-dance'+(dancing?' dance-active':'')+(reduced?' dance-reduced':'')} data-dance-mode={!dancing?'idle':baked?'baked':reduced?'gentle':'portrait'}>
 <CritterLook look={look} active={dancing}><div className={'menu-dance-square move-'+look.move}>
 {baked?<div role="img" aria-label={name+' dancing'} className="dance-atlas" style={{backgroundImage:'url('+atlas+')'}}/>:<div className={'menu-dance-portrait dance-'+id}>{portraitError?<CritterArt id={id}/>:<img src={import.meta.env.BASE_URL+'portraits/'+id+'.webp'} alt={name} draggable={false} onError={()=>setPortraitError(true)}/>}</div>}
 </div></CritterLook></div>
}
