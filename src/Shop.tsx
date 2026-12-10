import {lazy,Suspense,useEffect,useMemo,useRef,useState} from 'react';
import {profile,store,lookFor} from './progression';
import {critters,CritterArt} from './critters';
import './shop.css';
import {CritterLook} from './CritterLook';
import CosmeticStudio from './CosmeticStudio';
import {danceNames} from './dance';
const Companion=lazy(()=>import('./Companion'));
const ranks=['Common','Uncommon','Rare','Epic','Legendary','Mythic'] as const;
const motifs:Record<string,string>={Common:'●',Uncommon:'✦',Rare:'◆',Epic:'✧',Legendary:'♛',Mythic:'✺'};
const lore:Record<string,[string,string]>={blob:['Bouncy buddy','A tiny champion with a big heart.'],mush:['Forest groove','A woodland wanderer who never misses a beat.'],bat:['Midnight flight','A playful creature of the twilight.'],robot:['Circuit shuffle','Powered by imagination and questionable dance moves.'],kraken:['Eight-arm shuffle','Captain of the chaos seas.'],shark:['Fin flip','An ocean explorer with a legendary appetite.'],golem:['Volcanic stomp','Forged in the heart of a restless volcano.'],phoenix:['Firebird flight','A brilliant guardian of the golden flame.'],lion:['Royal bounce','The radiant ruler of the sunlit kingdom.'],void:['Orbital drift','A curious traveller from beyond the stars.'],dragon:['Eclipse flight','A celestial dragon that dances between worlds.'],duck:['Dapper duck','A very serious duck with very unserious moves.'],ghost:['Boo bounce','A friendly ghost who failed spooky school.'],cactus:['Desert disco','Flowerpot first, questions later.']};
function Portrait({id,url}:{id:string;url?:string}){const [failed,setFailed]=useState<string>();return url&&failed!==url?<img className="critter-portrait" src={url} alt="" draggable={false} onError={()=>setFailed(url)}/>:<div className="portrait-fallback"><CritterArt id={id}/></div>}
export default function Shop({embedded=false,onExit}:{embedded?:boolean;onExit?:()=>void}={}){
 const [p,setP]=useState(profile),[open,setOpen]=useState(embedded),[selected,setSelected]=useState(()=>profile().equipped),[ownership,setOwnership]=useState('All'),[rarity,setRarity]=useState('All rarities'),[sort,setSort]=useState('rarity'),[query,setQuery]=useState(''),[notice,setNotice]=useState(''),[pending,setPending]=useState(false),[portraits,setPortraits]=useState<Record<string,string>>({}),[artStatus,setArtStatus]=useState(''),[unlocked,setUnlocked]=useState(''),[live,setLive]=useState(false);
 const openBtn=useRef<HTMLButtonElement>(null);
 useEffect(()=>{const update=()=>setP(profile());window.addEventListener('chaos-profile',update);window.addEventListener('storage',update);return()=>{window.removeEventListener('chaos-profile',update);window.removeEventListener('storage',update)}},[]);
 useEffect(()=>{if(!open)return;let active=true;setArtStatus('Loading character portraits…');(async()=>{try{
  const manifest=new URLSearchParams(location.search).has('bakePortraits')?null:await fetch(import.meta.env.BASE_URL+'portraits/manifest.json');
  if(manifest?.ok){const data=await manifest.json() as Record<string,string>;if(critters.every(c=>typeof data[c.id]==='string'&&data[c.id]===c.id+'.webp')){if(active){setPortraits(Object.fromEntries(critters.map(c=>[c.id,import.meta.env.BASE_URL+'portraits/'+data[c.id]])));setArtStatus('')}return}}
 }catch{}try{const {renderPortraits}=await import('./critterPortraits');const data=await renderPortraits();if(active){setPortraits(data);setArtStatus('')}}catch{if(active)setArtStatus('3D portraits unavailable on this device. Showing simplified artwork.')}})();return()=>{active=false}},[open]);
 useEffect(()=>{if(!unlocked)return;const t=window.setTimeout(()=>setUnlocked(''),1900);return()=>clearTimeout(t)},[unlocked]);
 useEffect(()=>{if(!open)return;const close=(e:KeyboardEvent)=>{if(e.key==='Escape'){setOpen(false);setLive(false);if(embedded)onExit?.();else openBtn.current?.focus()}};window.addEventListener('keydown',close);return()=>window.removeEventListener('keydown',close)},[open,embedded,onExit]);
 const visible=useMemo(()=>critters.filter(c=>(ownership==='All'||(ownership==='Owned'?p.owned.includes(c.id):!p.owned.includes(c.id)))&&(rarity==='All rarities'||c.rarity===rarity)&&c.name.toLowerCase().includes(query.toLowerCase().trim())).sort((a,b)=>sort==='price'?a.price-b.price:sort==='name'?a.name.localeCompare(b.name):ranks.indexOf(a.rarity)-ranks.indexOf(b.rarity)||a.price-b.price),[ownership,rarity,sort,query,p.owned]);
 const c=critters.find(x=>x.id===selected)||critters[0],owned=p.owned.includes(c.id),equipped=p.equipped===c.id,remaining=Math.max(0,c.price-p.coins);
 function choose(){if(pending)return;const next=profile();setPending(true);try{
  if(!next.owned.includes(c.id)){if(next.coins<c.price){setNotice('You need '+(c.price-next.coins)+' more coins.');return}next.coins-=c.price;next.owned.push(c.id);setNotice(c.name+' unlocked and equipped!')}
  else setNotice(c.name+' equipped!');
  next.equipped=c.id;store(next);if(!owned)setUnlocked(c.id);
 }catch{setNotice('Your changes could not be saved. Please check browser storage.')}finally{setPending(false)}}
 function select(id:string){setSelected(id);setLive(false);setNotice('');setUnlocked('');if(window.matchMedia('(max-width:600px)').matches)requestAnimationFrame(()=>document.querySelector('.critter-preview')?.scrollIntoView({block:'start',behavior:'auto'}))}
 return <section className="shop" aria-label="Chaos Critters">
 {!embedded&&<button ref={openBtn} className="collection-entry" onClick={()=>{setOpen(!open);setLive(false);if(!open)setSelected(profile().equipped)}} aria-expanded={open}><span className="entry-emblem" aria-hidden="true">✦</span><span><small>YOUR COLLECTION</small><strong>Chaos Critters</strong></span><span className="entry-count">{p.owned.length}/{critters.length}<span aria-hidden="true">{open?' −':' ›'}</span></span></button>}
 {open&&<div className="collection-shell">
  <div className="collection-heading"><div><span className="collection-kicker">CATEGORY CHAOS / COLLECTION</span><h2>THE CRITTER VAULT<span>.</span></h2><p>Play. Earn. Collect. Make every round yours.</p></div><button className="vault-close" aria-label="Close collection" onClick={()=>{setOpen(false);setLive(false);if(embedded)onExit?.();else openBtn.current?.focus()}}>×</button></div>
  <div className="vault-stats"><div><small>COIN BALANCE</small><strong><span className="coin-mark" aria-hidden="true">C</span> {p.coins.toLocaleString()}</strong></div><div><small>COLLECTION</small><strong>{p.owned.length} <span>/ {critters.length}</span></strong><div className="collection-progress" role="progressbar" aria-label="Collection progress" aria-valuemin={0} aria-valuemax={critters.length} aria-valuenow={p.owned.length}><i style={{width:p.owned.length/critters.length*100+'%'}}/></div></div><div><small>GAMES PLAYED</small><strong>{p.games}</strong></div></div>
  <div className="vault-body">
   <section tabIndex={-1} className={'critter-preview showcase rarity-'+c.rarity.toLowerCase()+(unlocked===c.id?' just-unlocked':'')} aria-label={c.name+' showcase'}>
    <div className="showcase-top"><span className="rarity-label">{motifs[c.rarity]} {c.rarity}</span><span className="catalog-number">NO. {String(critters.indexOf(c)+1).padStart(2,'0')}</span></div>
    <div className="showcase-art"><div className="showcase-orbit"/><div className="showcase-pedestal"/>{live?<Suspense fallback={<Portrait id={c.id} url={portraits[c.id]}/>}><Companion key={c.id} previewId={c.id} look={lookFor(p,c.id)}/></Suspense>:<CritterLook look={lookFor(p,c.id)}><Portrait id={c.id} url={portraits[c.id]}/></CritterLook>}
    {unlocked===c.id&&<div className="unlock-burst" role="status">NEW CRITTER UNLOCKED!</div>}</div>
    <div className="showcase-controls"><button className="vault-subbutton" onClick={()=>setLive(!live)}>{live?'Close preview':'▶ Live 3D preview'}</button><span>{equipped?'● EQUIPPED':owned?'✓ IN COLLECTION':'◇ NOT OWNED'}</span></div>
    <div className="showcase-info"><small className="collection-kicker">{danceNames[c.id]||lore[c.id][0]}</small><h3>{c.name}</h3><p>{lore[c.id][1]}</p></div>
    {!owned&&<div className="unlock-progress"><div><span>{p.coins>=c.price?'Ready to unlock!':remaining.toLocaleString()+' coins to go'}</span><strong>{c.price.toLocaleString()} C</strong></div><div className="collection-progress"><i style={{width:Math.min(100,p.coins/c.price*100)+'%'}}/></div></div>}
    <button className="vault-action" disabled={pending||equipped||(!owned&&remaining>0)} onClick={choose}>{equipped?'✓ CURRENTLY EQUIPPED':owned?'EQUIP CRITTER':remaining>0?'LOCKED · '+c.price.toLocaleString()+' C':'UNLOCK · '+c.price.toLocaleString()+' C'}</button>
    <div className="vault-notice" role="status">{notice||(!owned?'Earn coins by finishing games.':'Your equipped critter dances beside you during games.')}</div>
    <CosmeticStudio key={c.id} p={p} id={c.id}/>
   </section>
   <section className="vault-catalog" aria-label="Critter catalog"><div className="catalog-heading"><h3>ALL CRITTERS</h3><span>{visible.length} FOUND</span></div>
    <div className="collection-tabs" role="group" aria-label="Filter ownership">{['All','Owned','Locked'].map(v=><button key={v} aria-pressed={ownership===v} onClick={()=>setOwnership(v)}>{v}{v==='Owned'?' '+p.owned.length:''}</button>)}</div>
    <div className="catalog-filters"><input aria-label="Search critters" placeholder="Search critters…" value={query} onChange={e=>setQuery(e.target.value)}/><select aria-label="Filter rarity" value={rarity} onChange={e=>setRarity(e.target.value)}><option>All rarities</option>{ranks.map(v=><option key={v}>{v}</option>)}</select><select aria-label="Sort critters" value={sort} onChange={e=>setSort(e.target.value)}><option value="rarity">Rarity</option><option value="price">Price</option><option value="name">Name</option></select></div>
    {artStatus&&<p className="art-status" role="status">{artStatus}</p>}
    <div className="shop-grid">{visible.map(a=><button key={a.id} data-critter-id={a.id} className={'critter-card rarity-'+a.rarity.toLowerCase()+(a.id===c.id?' selected':'')} aria-label={'View '+a.name} aria-pressed={a.id===c.id} onClick={()=>select(a.id)}><span className="card-top"><span>{motifs[a.rarity]} {a.rarity}</span><span>{p.equipped===a.id?'●':p.owned.includes(a.id)?'✓':'◇'}</span></span><div className="card-art"><Portrait id={a.id} url={portraits[a.id]}/></div><span className="card-name">{a.name}</span><span className="card-price">{p.equipped===a.id?'EQUIPPED':p.owned.includes(a.id)?'OWNED':a.price.toLocaleString()+' C'}</span></button>)}</div>
    {!visible.length&&<div className="catalog-empty"><strong>No critters found.</strong><button className="vault-subbutton" onClick={()=>{setOwnership('All');setRarity('All rarities');setQuery('')}}>Reset filters</button></div>}
   </section>
  </div>
 </div>}
 </section>
}
