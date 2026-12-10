const url='https://riczgiakpyrljybnygwk.supabase.co';
const key='sb_publishable_SZLGVIhBXqoPqtEcfPemrw_mwtfnIip';
type Session={access_token:string;refresh_token:string;expires_at?:number;expires_in?:number};
let pending:Promise<Session>|undefined;
async function session():Promise<Session>{
 if(pending)return pending;
 pending=(async()=>{let old:Session|undefined;try{old=JSON.parse(localStorage.getItem('chaos-session')||'null')||undefined}catch{}
 if(old?.expires_at && old.expires_at>Date.now()/1000+60)return old;
 const response=await fetch(url+'/auth/v1/'+(old?.refresh_token?'token?grant_type=refresh_token':'signup'),{method:'POST',headers:{apikey:key,'Content-Type':'application/json'},body:JSON.stringify(old?.refresh_token?{refresh_token:old.refresh_token}:{data:{}})});
 const data=await response.json();if(!response.ok||!data.access_token)throw Error(data.msg||data.message||'Unable to authenticate. Ask your host to check guest sign-in.');
 data.expires_at=Math.floor(Date.now()/1000)+(data.expires_in||3600);localStorage.setItem('chaos-session',JSON.stringify(data));return data as Session;})();
 try{return await pending}finally{pending=undefined}
}
export type Room={room_id:string;pin:string;phase:string;mode:string;duration:number;rounds:number;is_host:boolean;can_remove_players?:boolean;players:{id:string;nickname:string;avatar:string;team_id:string|null}[]};
async function lobbyRequest<T>(action:string,payload:Record<string,unknown>):Promise<T>{const s=await session();const r=await fetch(url+'/functions/v1/chaos-lobby',{method:'POST',headers:{apikey:key,Authorization:'Bearer '+s.access_token,'Content-Type':'application/json'},body:JSON.stringify({action,payload})});const d=await r.json();if(!r.ok)throw Error(d.error||d.message||'Connection failed');return d;}
export function lobby(action:string,payload:Record<string,unknown>){return lobbyRequest<Room>(action,payload)}
export type TeacherAccess={teacher_token:string;expires_at:string};
export async function unlockTeacher(password:string):Promise<TeacherAccess>{const access=await lobbyRequest<TeacherAccess>('teacher_unlock',{password});if(!/^[0-9a-f]{64}$/.test(access.teacher_token)||!Number.isFinite(Date.parse(access.expires_at))||Date.parse(access.expires_at)<=Date.now())throw Error('Unable to unlock teacher access');return access}
export function lockTeacher(token:string){return lobbyRequest<{locked:boolean}>('teacher_lock',{teacher_token:token})}
export type ShowCard={kind:'unique'|'duplicate'|'bonus'|'empty';answer:string;count:number;points:number;recipient?:string};
export type GameState={response_count?:number;response_total?:number;show_mode?:boolean;show_total?:number;show_card?:ShowCard;reveal_position?:number;personal_points?:number|null;phase:string;round:{id:string;number:number;letter:string;ends_at:string}|null;server_time:string;categories:{id:string;label:string}[];answers:{id:string;category_id:string;player_id:string|null;team_id?:string|null;revision:number;group_key?:string;owner_name?:string;eligible?:boolean;answer:string;verdict:string;points:number}[];scores:{nickname:string;points:number}[]};
export async function game(action:string,payload:Record<string,unknown>):Promise<GameState>{const s=await session();const r=await fetch(url+'/functions/v1/chaos-game',{method:'POST',headers:{apikey:key,Authorization:'Bearer '+s.access_token,'Content-Type':'application/json'},body:JSON.stringify({action,payload})});const d=await r.json();if(!r.ok)throw Error(d.error||d.message||'Connection failed');return d;}
