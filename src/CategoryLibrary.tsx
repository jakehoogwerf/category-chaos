import {useState} from 'react';
import {categoryPacks,allCategories,funnyCategories,chooseFresh,recentQuestions} from './categoryPacks';
import {teacher} from './teacher';
import './category-library.css';
type Props={value:string;onChange:(value:string)=>void;previous:string[];disabled?:boolean;customAllowed?:boolean;onPoolChange?:(pool:string[])=>void};
export default function CategoryLibrary({value,onChange,previous,disabled=false,customAllowed=false,onPoolChange}:Props){
 const [theme,setTheme]=useState('All'),[query,setQuery]=useState(''),[packId,setPackId]=useState('party-mix'),[count,setCount]=useState(5),[expanded,setExpanded]=useState(false);
 const packs=categoryPacks.filter(p=>(theme==='All'||p.theme===theme)&&[p.name,p.description,...p.categories].join(' ').toLowerCase().includes(query.trim().toLowerCase()));
 const chosen=categoryPacks.find(p=>p.id===packId)||categoryPacks[0];
 const actual=value.split('\n').map(x=>x.trim()).filter(Boolean);
 const pool=packId==='mixed'?allCategories:packId==='party-mix'?funnyCategories:chosen.categories;
 const max=Math.min(12,pool.length);
 function choose(id:string){setPackId(id);const p=categoryPacks.find(x=>x.id===id);if(p){onPoolChange?.(p.categories);onChange(chooseFresh(p.categories,count,previous,recentQuestions()).join('\n'))}}
 function shuffle(){onChange(chooseFresh(pool,Math.min(count,max),previous,[...recentQuestions(),...actual]).join('\n'))}
 function add(label:string){if(actual.length>=12||actual.some(x=>x.toLowerCase()===label.toLowerCase()))return;onChange([...actual,label].join('\n'))}
 return <div className="category-library">
  <div className="category-library-top"><div><h3>Category library</h3><p>{categoryPacks.length} themed packs · {allCategories.length} different prompts</p></div><button type="button" className="arena-secondary" aria-expanded={expanded} onClick={()=>setExpanded(!expanded)}>{expanded?'Hide library':'Browse all packs'}</button></div>
  <div className="category-quick-picks"><button type="button" className="arena-secondary" disabled={disabled} aria-pressed={packId==='party-mix'} onClick={()=>{setPackId('party-mix');onPoolChange?.(funnyCategories);onChange(chooseFresh(funnyCategories,count,previous,recentQuestions()).join('\n'))}}>Party mix</button>{['classic','silly','absurd','critterparty','school'].map(id=>{const p=categoryPacks.find(x=>x.id===id)!;return <button type="button" disabled={disabled} key={id} className="arena-secondary" aria-pressed={packId===id} onClick={()=>choose(id)}>{p.name}</button>})}<button type="button" className="arena-secondary" disabled={disabled} aria-pressed={packId==='mixed'} onClick={()=>{setPackId('mixed');onPoolChange?.(allCategories);onChange(chooseFresh(allCategories,count,previous,[...recentQuestions(),...actual]).join('\n'))}}>Mixed bag</button></div>
  {expanded&&<div className="category-browser">
   <div className="category-themes" role="group" aria-label="Category pack themes">{['All','Everyday','Funny','Imagination','Learning'].map(t=><button type="button" className="arena-secondary" aria-pressed={theme===t} onClick={()=>setTheme(t)} key={t}>{t}</button>)}</div>
   <label>Find a category pack<input aria-label="Find a category pack" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Try animals, silly, science…"/></label>
   <div className="category-pack-grid">{packs.map(p=><button type="button" disabled={disabled} aria-pressed={packId===p.id} className="category-pack" key={p.id} onClick={()=>choose(p.id)}><small>{p.theme}</small><strong>{p.name}</strong><span>{p.description}</span><small>{p.categories.length} prompts</small></button>)}</div>{!packs.length&&<p>No matching packs. Try a different search.</p>}
   <details><summary>Browse individual prompts in {packId==='mixed'?'Mixed bag':packId==='party-mix'?'Party mix':chosen.name}</summary><div className="category-prompt-list">{pool.map(label=><button type="button" disabled={disabled||actual.length>=12||actual.some(x=>x.toLowerCase()===label.toLowerCase())} className="arena-secondary" key={label} onClick={()=>add(label)}>+ {label}</button>)}</div></details>
  </div>}
  <div className="category-shuffle"><label>Categories per shuffle<select aria-label="Categories per shuffle" value={Math.min(count,max)} onChange={e=>setCount(+e.target.value)}>{Array.from({length:max-2},(_,i)=>i+3).map(n=><option key={n}>{n}</option>)}</select></label><button type="button" disabled={disabled} className="arena-secondary" onClick={shuffle}>↻ Shuffle categories</button><small>Prioritises unused prompts, including across recent games on this browser.</small></div>
  {customAllowed&&teacher().packs.length>0&&<label>Saved category pack<select defaultValue="" onChange={e=>{const p=teacher().packs.find(p=>p.id===e.target.value);if(p){onPoolChange?.(p.categories);onChange(p.categories.join('\n'))}}}><option value="">Choose a saved pack</option>{teacher().packs.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>}
  {customAllowed?<label>Categories for this round (one per line, 3–12)<textarea rows={Math.max(5,Math.min(actual.length,12))} value={value} disabled={disabled} onChange={e=>onChange(e.target.value)}/></label>:<div><strong>Selected categories</strong><ol>{actual.map(c=><li key={c}>{c}</li>)}</ol><p>Custom categories are available through password-protected Teacher Tools.</p></div>}
  <p className="category-note">Funny and imaginative answers are checked by the host when the game cannot verify them automatically. Choose a real answer or a made-up idea that fits the prompt and letter.</p>
 </div>
}
