export type Pack={id:string;name:string;categories:string[]};
export type Tournament={id:string;name:string;games:string[];scores:Record<string,{name:string;points:number}>};
type Data={packs:Pack[];tournaments:Tournament[];active:string|null};
export function teacher():Data{try{return JSON.parse(localStorage.getItem('chaos-teacher')||'null')||{packs:[],tournaments:[],active:null}}catch{return {packs:[],tournaments:[],active:null}}}
export function saveTeacher(d:Data){localStorage.setItem('chaos-teacher',JSON.stringify(d));window.dispatchEvent(new Event('chaos-teacher'))}
export function recordGame(id:string, scores:{nickname:string;points:number}[]){const d=teacher(),t=d.tournaments.find(t=>t.id===d.active);if(!t||t.games.includes(id))return;t.games.push(id);for(const s of scores){const k=s.nickname.trim().toLowerCase();if(!Object.prototype.hasOwnProperty.call(t.scores,k))Object.defineProperty(t.scores,k,{value:{name:s.nickname,points:0},enumerable:true,writable:true,configurable:true});t.scores[k].points+=s.points}saveTeacher(d)}
