import {useEffect,useState} from 'react';
import {game,lobby,type GameState,type Room} from './api';
import {LobbyPanel,RoundHeader,Waiting,Reveal,Rankings} from './ArenaViews';
import './game.css';
import {AnswerShow} from './QuestionShow';
import {SoundToggle} from './Show';
export default function Display({id}:{id:string}){
const [state,setState]=useState<GameState|null>(null),[room,setRoom]=useState<Room|null>(null),[error,setError]=useState(''),[now,setNow]=useState(Date.now()),[offset,setOffset]=useState(0);
useEffect(()=>{let stopped=false;let timer:number;async function tick(){try{const [s,r]=await Promise.all([game('display',{room_id:id}),lobby('state',{room_id:id})]);if(!stopped){setState(s);setRoom(r);setOffset(Date.parse(s.server_time)-Date.now());setError('')}}catch{if(!stopped)setError('Display connection interrupted. Retrying…')}finally{if(!stopped)timer=window.setTimeout(tick,3000)}}void tick();return()=>{stopped=true;clearTimeout(timer)}},[id]);
useEffect(()=>{const t=window.setInterval(()=>setNow(Date.now()),250);return()=>clearInterval(t)},[]);
const seconds=Math.max(0,Math.ceil((Date.parse(state?.round?.ends_at||'')-now-offset)/1000)||0);
return <main className="display-mode arena-display"><header><strong className="brand">CATEGORY<span>CHAOS!</span></strong><small>CLASSROOM DISPLAY</small><SoundToggle/></header><div className="arena">{error&&<p role="alert" className="arena-error">{error}</p>}{!state||!room?<Waiting title="Connecting…" detail="Getting the latest game state."/>:state.phase==='lobby'?<LobbyPanel room={room} display/>:state.phase==='playing'?<><RoundHeader room={room} state={state} seconds={seconds} display/><section className="display-categories"><div className="arena-kicker">{state.show_mode?'YOUR QUESTION':'YOUR CATEGORIES'}</div><div>{state.categories.map((c,i)=><article key={c.id}><span>{String(i+1).padStart(2,'0')}</span><strong>{c.label}</strong></article>)}</div></section></>:state.phase==='review'?<Waiting title="Your teacher is checking answers" detail="The reveal is coming next."/>:state.phase==='reveal'?state.show_mode?<AnswerShow state={state} room={room} sound/>:<Reveal state={state} room={room} position={state.reveal_position||1} showNames={false}/>:<Rankings room={room} state={state} final={state.phase==='finished'}/>}</div></main>
}