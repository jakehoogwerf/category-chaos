import {useState} from 'react';
import {catalog,slots,cosmeticKey,type Slot} from './cosmetics';
import {chooseCosmetic,lookFor,type Profile} from './progression';
const titles:Record<Slot,string>={skin:'Skins',accessory:'Accessories',move:'Dance moves',effect:'Effects'};
export default function CosmeticStudio({p,id}:{p:Profile;id:string}){
 const [slot,setSlot]=useState<Slot>('skin'),[notice,setNotice]=useState('');
 const look=lookFor(p,id),owned=p.owned.includes(id);
 return <section className="cosmetic-studio" aria-label="Critter dressing room"><div className="studio-heading"><div><small>STYLE LAB</small><h3>Make it yours</h3></div><span>{p.coins.toLocaleString()} C</span></div><p>Cosmetic only. Nothing changes your score.</p><div className="studio-tabs" role="group" aria-label="Cosmetic types">{slots.map(s=><button key={s} type="button" aria-pressed={slot===s} onClick={()=>{setSlot(s);setNotice('')}}>{titles[s]}</button>)}</div>{!owned?<p className="studio-locked">Unlock this critter before styling it.</p>:<div className="studio-grid">{catalog.filter(c=>c.slot===slot).map(c=>{const has=c.price===0||p.cosmetics.includes(cosmeticKey(slot,c.id)),selected=look[slot]===c.id;return <button type="button" className="cosmetic-item" key={c.id} aria-label={(selected?'Equipped ':has?'Equip ':'Buy ')+c.name} aria-pressed={selected} disabled={selected||(!has&&p.coins<c.price)} onClick={()=>setNotice(chooseCosmetic(id,slot,c.id)?c.name+' equipped!':'Not enough coins.')}><span className={'cosmetic-swatch swatch-'+c.id}>{c.symbol}</span><strong>{c.name}</strong><small>{selected?'EQUIPPED':has?'OWNED':c.price+' C'}</small></button>})}</div>}<p role="status">{notice||'Choose an item to equip it instantly. Owned styles can be used on any unlocked critter.'}</p></section>
}
