import {categoryPacks} from './categoryPacks';
export type Pack={id:string;name:string;categories:string[]};
export type Tournament={id:string;name:string;games:string[];scores:Record<string,{name:string;points:number}>};
export type GameRecord={id:string;date:string;questions:number;players:number;topScore:number};
export type HostPreset={title:string;duration:number;rounds:number;categories:string[]};
export const hostPresets:HostPreset[]=[
 {title:'Quick brain break',duration:25,rounds:5,categories:categoryPacks[0].categories.slice(0,8)},
 {title:'Silly showdown',duration:30,rounds:8,categories:categoryPacks.find(p=>p.id==='silly')!.categories},
 {title:'Word wizards',duration:35,rounds:6,categories:categoryPacks.find(p=>p.id==='words')!.categories},
 {title:'Classroom favourites',duration:40,rounds:8,categories:categoryPacks.find(p=>p.id==='school')!.categories}
];
type Data={packs:Pack[];tournaments:Tournament[];active:string|null;history:GameRecord[];saveHistory:boolean};
const base=():Data=>({packs:[],tournaments:[],active:null,history:[],saveHistory:true});
export function teacher():Data{try{const d={...base(),...JSON.parse(localStorage.getItem('chaos-teacher')||'{}')};if(!Array.isArray(d.packs))d.packs=[];if(!Array.isArray(d.history))d.history=[];return d}catch{return base()}}
export function saveTeacher(d:Data){localStorage.setItem('chaos-teacher',JSON.stringify(d));window.dispatchEvent(new Event('chaos-teacher'))}
export function recordGame(id:string,scores:{nickname:string;points:number}[],questions:number){const d=teacher();if(!d.saveHistory||d.history.some(x=>x.id===id))return;d.history=[{id,date:new Date().toISOString(),questions,players:scores.length,topScore:Math.max(0,...scores.map(x=>x.points))},...d.history].slice(0,30);saveTeacher(d)}
