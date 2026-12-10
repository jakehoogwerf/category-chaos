import {chromium} from 'playwright';
import {mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const out='art-review';await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const id='11111111-2222-4333-8444-555555555555',players=[{id:'p1',nickname:'Word Wizard',avatar:'blob',team_id:null},{id:'p2',nickname:'Captain Chaos',avatar:'dragon',team_id:null},{id:'p3',nickname:'Speedy',avatar:'robot',team_id:null},{id:'p4',nickname:'The Brain',avatar:'phoenix',team_id:null},{id:'p5',nickname:'Wild Words',avatar:'bat',team_id:null},{id:'p6',nickname:'Super Scribbler',avatar:'shark',team_id:null}];
const categories=['An animal','A food','A country','A colour','A sport'].map((label,i)=>({id:'c'+i,label}));
const scores=players.map((p,i)=>({nickname:p.nickname,points:[18,15,13,12,9,7][i]}));
const answers=[{id:'a1',category_id:'c0',player_id:'p1',answer:'Penguin',verdict:'accepted',points:1,revision:1},{id:'a2',category_id:'c0',player_id:'p2',answer:'Panda',verdict:'accepted',points:1,revision:1},{id:'a3',category_id:'c0',player_id:'p3',answer:'Parrot',verdict:'accepted',points:0,revision:1},{id:'a4',category_id:'c0',player_id:'p4',answer:'Parrot',verdict:'accepted',points:0,revision:1},{id:'a5',category_id:'c1',player_id:'p1',answer:'Pizza',verdict:'accepted',points:1,revision:1},{id:'a6',category_id:'c2',player_id:'p1',answer:'Peru',verdict:'accepted',points:1,revision:1}];
const headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*','Access-Control-Allow-Methods':'POST, OPTIONS'};
const report=[];
try{
 for(const [name,phase,host,display,mobile] of [
 ['01-student-lobby','lobby',false,false,false],['02-host-lobby','lobby',true,false,false],['03-classroom-lobby','lobby',true,true,false],['04-student-answering','playing',false,false,false],['05-student-mobile','playing',false,false,true],['06-classroom-round','playing',true,true,false],['07-host-review','review',true,false,false],['08-answer-reveal','reveal',false,false,false],['09-leaderboard','leaderboard',false,false,false],['10-final-podium','finished',false,false,false],['11-classroom-final','finished',true,true,false]]){
  const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1280,height:1000},deviceScaleFactor:1});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(({id})=>{localStorage.setItem('chaos-room',id);localStorage.setItem('chaos-session',JSON.stringify({access_token:'fixture',refresh_token:'fixture',expires_at:Date.now()/1000+3600}));localStorage.setItem('chaos-3d','on')},{id});
  await page.route('**/functions/v1/chaos-lobby',r=>r.request().method()==='OPTIONS'?r.fulfill({status:204,headers}):r.fulfill({json:{room_id:id,pin:'482731',phase,mode:'individual',duration:60,rounds:5,is_host:host,players},headers}));
  await page.route('**/functions/v1/chaos-game',r=>r.request().method()==='OPTIONS'?r.fulfill({status:204,headers}):r.fulfill({json:{phase,round:phase==='lobby'?null:{id:'round-2',number:2,letter:'P',ends_at:new Date(Date.now()+42000).toISOString()},server_time:new Date().toISOString(),categories:phase==='lobby'?[]:categories,answers:phase==='playing'?(host?[]:answers.filter(a=>a.player_id==='p1')):phase==='review'?[{...answers[0],answer:'Pangolin',verdict:'pending'},{...answers[4],answer:'Pavlova',verdict:'pending'},{...answers[5],answer:'Pangea',verdict:'pending'}]:phase==='lobby'?[]:answers,scores:phase==='leaderboard'||phase==='finished'?scores:[],reveal_position:1,personal_points:phase==='finished'?18:null},headers}));
  await page.goto('http://127.0.0.1:4173/'+(display?'?display='+id:''));await page.getByText(display&&phase==='finished'?'Chaos champions!':display&&phase==='lobby'?'Join the chaos!':'CATEGORYCHAOS!',{exact:false}).first().waitFor({timeout:15000});
  if(phase==='playing'&&!host&&!display){await page.locator('.companion-stage canvas[data-ready=true]').waitFor({timeout:20000})}
  else if(phase==='review')await page.getByText('Check uncertain answers',{exact:true}).waitFor();
  else if(phase==='reveal')await page.locator('.arena-reveal').waitFor();
  else if(phase==='finished')await page.locator('.arena-podium').waitFor();
  else if(phase==='leaderboard')await page.getByRole('heading',{name:'Leaderboard',exact:true}).waitFor();
  else if(phase==='lobby'&&!display&&host)await page.getByText('Set up the first question').waitFor();
  else if(phase==='lobby')await page.locator('.arena-lobby').waitFor();
  else if(phase==='playing')await page.getByRole('timer').waitFor();
  await page.waitForTimeout(1500);await page.screenshot({path:out+'/'+name+'.png',fullPage:true});assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),name+' has horizontal overflow');report.push({name,errors,width:await page.evaluate(()=>document.documentElement.scrollWidth)});assert.deepEqual(errors,[]);await page.close();
 }
}finally{await writeFile(out+'/game-screen-report.json',JSON.stringify(report,null,2));await browser.close()}
