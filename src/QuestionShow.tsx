import {useEffect,useState} from 'react';
import type {GameState,Room} from './api';
import './question-show.css';
import {Portrait} from './ArenaViews';
import {revealCue} from './Show';
import './show-party.css';
type Answer=GameState['answers'][number];
type Action=(action:string,payload?:Record<string,unknown>)=>void;
export function ShowReview({state,room,busy,act}:{state:GameState;room:Room;busy:boolean;act:Action}){
 const [bonus,setBonus]=useState(''),[features,setFeatures]=useState<string[]>([]),[filter,setFilter]=useState<'all'|'pending'>('all');
 useEffect(()=>{setBonus('');setFeatures([]);setFilter('all')},[state.round?.id]);
 const groups=new Map<string,Answer[]>();
 for(const a of state.answers){const key=a.group_key??a.answer.trim().toLowerCase();groups.set(key,[...(groups.get(key)||[]),a])}
 const pending=state.answers.filter(a=>a.verdict==='pending').length;
 const accepted=state.answers.filter(a=>a.verdict==='accepted'),rejected=state.answers.filter(a=>a.verdict==='rejected').length;
 const validBonus=accepted.some(a=>a.id===bonus)?bonus:'';
 const validFeatures=features.filter(id=>accepted.some(a=>a.id===id));
 function person(a:Answer){return a.owner_name||room.players.find(p=>p.id===a.player_id)?.nickname||(a.team_id?'Team':'Player')}
 return <section className="arena-review show-review"><div className="arena-heading-row"><div><div className="arena-kicker">PRIVATE HOST REVIEW · QUESTION {state.round?.number}</div><h2>{state.categories[0]?.label}</h2></div><strong>{pending} LEFT</strong></div>
 <div className="review-summary"><b className="review-letter">{state.round?.letter}</b><span>{state.answers.filter(a=>a.answer.trim()).length} responses received</span><span>{groups.size} different answer groups</span></div><div className="review-metrics"><div><small>APPROVED</small><strong>{accepted.length}</strong></div><div><small>TO CHECK</small><strong>{pending}</strong></div><div><small>REJECTED</small><strong>{rejected}</strong></div></div><div className="moderation-track" role="progressbar" aria-label="Answers checked" aria-valuemin={0} aria-valuemax={Math.max(1,state.answers.length)} aria-valuenow={state.answers.length-pending}><i style={{width:100*(state.answers.length-pending)/Math.max(1,state.answers.length)+'%'}}/></div>
 <p>Check the meaning of each response. Matching answers can be approved together. Choose up to three highlights and optionally one individual or team for a creativity bonus.</p>
 <div className="pack-row"><button className="arena-secondary" aria-pressed={filter==='all'} onClick={()=>setFilter('all')}>All responses</button><button className="arena-secondary" aria-pressed={filter==='pending'} onClick={()=>setFilter('pending')}>Needs review ({pending})</button></div>
 <div className="show-groups">{[...groups.entries()].filter(([,arr])=>filter==='all'||arr.some(a=>a.verdict==='pending')).sort((a,b)=>Number(b[1].some(x=>x.verdict==='pending'))-Number(a[1].some(x=>x.verdict==='pending'))||b[1].length-a[1].length).map(([key,arr])=>{
 const eligible=arr.filter(a=>a.eligible!==false),ok=arr.filter(a=>a.verdict==='accepted'),rep=eligible[0],highlight=validFeatures.some(id=>arr.some(a=>a.id===id)),status=arr.every(a=>a.verdict==='accepted')?'Accepted':arr.every(a=>a.verdict==='rejected')?'Rejected':arr.some(a=>a.verdict==='pending')?'Needs review':'Mixed';
 return <article className={"show-group status-"+status.toLowerCase().replaceAll(" ","-")} key={key}><div className="show-group-top"><div><small>{arr.length} {arr.length===1?'response':'matching responses'} · {status}</small><h3>{arr[0].answer||'(blank)'}</h3></div><div className="group-actions">{rep&&<><button className="accept" disabled={busy} onClick={()=>act('judge_group',{answer_id:rep.id,verdict:'accepted'})}>✓ Accept group</button><button className="reject" disabled={busy} onClick={()=>act('judge_group',{answer_id:rep.id,verdict:'rejected'})}>✕ Reject group</button></>}{!rep&&<span className="locked-verdict">Wrong letter or blank</span>}</div></div>
 <details><summary>View {arr.length} {arr.length===1?'response':'responses'} individually</summary>{arr.map(a=><div className="group-person" key={a.id}><span>{person(a)} · {a.answer||'(blank)'} · {a.verdict}</span>{a.eligible!==false&&<div><button disabled={busy} className="accept" onClick={()=>act('judge',{answer_id:a.id,verdict:'accepted'})}>Accept</button><button disabled={busy} className="reject" onClick={()=>act('judge',{answer_id:a.id,verdict:'rejected'})}>Reject</button></div>}</div>)}</details>
 {ok.length>0&&<button className="arena-secondary highlight-button" aria-pressed={highlight} disabled={busy||(!highlight&&validFeatures.length>=3)} onClick={()=>setFeatures(highlight?features.filter(id=>!arr.some(a=>a.id===id)):[...validFeatures,ok[0].id])}>{highlight?'★ Highlight selected':'☆ Feature in reveal'}</button>}</article>
 })}</div>
 {pending===0&&<div className="arena-ready">✓ All responses checked</div>}
 <div className="teacher-choice"><div><span className="arena-kicker">OPTIONAL · +1 POINT</span><h3>Teacher's Choice</h3><p>Choose one accepted response for an extra point. The bonus is revealed last.</p></div><label>Bonus recipient<select value={validBonus} disabled={busy} onChange={e=>setBonus(e.target.value)}><option value="">No bonus this question</option>{accepted.map(a=><option value={a.id} key={a.id}>{person(a)} — {a.answer}</option>)}</select></label></div>
 <div className="show-review-dock"><p>{validFeatures.length}/3 highlights selected. If fewer than three are chosen, the game selects other accepted answers automatically.</p>
 <button className="arena-primary" disabled={busy||pending>0} onClick={()=>act('score',{bonus_id:validBonus||null,feature_ids:validFeatures})}>START THE ANSWER SHOW →</button></div></section>
}
export function AnswerShow({state,room,sound=false}:{state:GameState;room?:Room;sound?:boolean}){
 const card=state.show_card,pos=state.reveal_position||1;
 const key=(state.round?.id||'')+'-'+pos,bonus=card?.kind==='bonus';
 useEffect(()=>{if(sound&&card)revealCue(card.kind)},[key,sound]);
 const player=bonus?room?.players.find(p=>p.nickname===card?.recipient):undefined;
 return <section className={'answer-show party-reveal '+(bonus?'bonus-show':'')+(card?.kind==='duplicate'?' duplicate-show':'')}>
 <div className="show-top"><span>QUESTION {state.round?.number} · THE ANSWER SHOW</span><span>{pos} / {state.show_total||1}</span></div><h2>{state.categories[0]?.label||'Answer reveal'}</h2>
 {!card?<p>Get ready for the reveal…</p>:<div className="show-theatre" key={key}><div className="theatre-lights" aria-hidden="true"/><div className="theatre-suspense" aria-hidden="true"><span>✦</span> THE ANSWER IS… <span>✦</span></div><div className="show-moment"><div className="show-kind">{bonus?"TEACHER'S CHOICE":card.kind==='duplicate'?'POPULAR ANSWER':card.kind==='empty'?'NEXT TIME!':'UNIQUE ANSWER'}</div><div className="show-emblem" aria-hidden="true">{bonus?'★':card.kind==='duplicate'?'↔':card.kind==='empty'?'✦':'◆'}</div><strong className="show-word">{card.answer}</strong>
 {bonus?<div className="bonus-recipient">{player&&<Portrait id={player.avatar}/>}<p>{card.recipient}</p></div>:card.kind==='duplicate'?<p>{card.count} {card.count===1?'response':'matching responses'}</p>:card.kind==='unique'?<p>One of a kind!</p>:null}
 {card.kind!=='empty'&&<div className="show-points">+{card.points} {card.points===1?'POINT':'POINTS'}{bonus?' BONUS':card.kind==='duplicate'?' EACH':''}</div>}</div>
 {bonus&&<div className="show-confetti" aria-hidden="true">{Array.from({length:22},(_,i)=><i key={i} style={{'--i':i,'--x':((i*37)%100)+'%','--r':((i*97)%360)+'deg'} as React.CSSProperties}/>)}</div>}
 </div>}
 <div className="show-progress">{Array.from({length:state.show_total||1},(_,i)=><i className={i+1<=pos?'lit':''} key={i}/>)}</div></section>
}
