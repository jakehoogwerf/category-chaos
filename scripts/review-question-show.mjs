import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
const out='art-review';await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true});
const checks=[],errors=[];
try{
 const id='11111111-2222-4333-8444-555555555555',headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*','Access-Control-Allow-Methods':'POST, OPTIONS'};
 const players=[{id:'p1',nickname:'One',avatar:'blob',team_id:null},{id:'p2',nickname:'Two',avatar:'robot',team_id:null},{id:'p3',nickname:'Three',avatar:'dragon',team_id:null}];
 const categories=[{id:'c1',label:'A job for a penguin'}],round={id:'r1',number:1,letter:'P',ends_at:new Date(Date.now()+60000).toISOString()};
 const answers=[{id:'a1',category_id:'c1',player_id:'p1',answer:'Plumber',group_key:'plumber',eligible:true,verdict:'pending',points:0,revision:1},{id:'a2',category_id:'c1',player_id:'p2',answer:'Plumbers',group_key:'plumber',eligible:true,verdict:'pending',points:0,revision:1},{id:'a3',category_id:'c1',player_id:'p3',answer:'Pilot',group_key:'pilot',eligible:true,verdict:'pending',points:0,revision:1}];
 const cards=[{kind:'duplicate',answer:'Plumber',count:2,points:0},{kind:'unique',answer:'Pilot',count:1,points:1},{kind:'bonus',answer:'Pilot',count:1,points:1,recipient:'Three'}];
 let phase='review',pos=0,scorePayload=null;
 async function make(host,display=false){
  const page=await browser.newPage({viewport:{width:1280,height:900},reducedMotion:'reduce'});
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(({id})=>{localStorage.setItem('chaos-room',id);localStorage.setItem('chaos-session',JSON.stringify({access_token:'fixture',expires_at:Date.now()/1000+3600}));localStorage.setItem('chaos-3d','off')},{id});
  await page.route('**/functions/v1/chaos-lobby',r=>r.request().method()==='OPTIONS'?r.fulfill({status:204,headers}):r.fulfill({json:{room_id:id,pin:'123456',phase,mode:'individual',duration:60,rounds:10,is_host:host,players},headers}));
  await page.route('**/functions/v1/chaos-game',r=>{if(r.request().method()==='OPTIONS')return r.fulfill({status:204,headers});const {action,payload}=r.request().postDataJSON();if(action==='judge_group'){assert(host&&!display);const a=answers.find(x=>x.id===payload.answer_id);answers.filter(x=>x.group_key===a.group_key).forEach(x=>x.verdict=payload.verdict)}if(action==='score'){assert(host&&!display);scorePayload=payload;phase='reveal';pos=1}if(action==='advance'){assert(host&&!display);assert.equal(payload.expected_position,pos);if(pos===3)phase='leaderboard';else pos++}
   return r.fulfill({json:{show_mode:true,show_total:phase==='reveal'?3:0,show_card:phase==='reveal'?cards[pos-1]:undefined,reveal_position:pos,phase,round,server_time:new Date().toISOString(),categories,answers:phase==='review'&&host&&!display?answers:[],scores:phase==='leaderboard'?[{nickname:'Three',points:2},{nickname:'One',points:0},{nickname:'Two',points:0}]:[]},headers})});
  await page.goto('http://127.0.0.1:4173/'+(display?'?display='+id:''));return page;
 }
 const host=await make(true),board=await make(true,true),student=await make(false);
 await host.getByRole('heading',{name:'A job for a penguin'}).waitFor();
 await board.getByRole('heading',{name:'Your teacher is checking answers'}).waitFor();
 await student.getByRole('heading',{name:'Your teacher is checking answers'}).waitFor();
 assert.equal(await board.getByText('Plumber',{exact:true}).count(),0);assert.equal(await student.getByText('Plumber',{exact:true}).count(),0);
 assert.equal(await host.locator('.show-group').count(),2);
 await host.screenshot({path:out+'/question-show-private-review.png',fullPage:true});
 await host.locator('.show-group').filter({hasText:'Plumber'}).getByRole('button',{name:/Accept group/}).click();
 await host.locator('.show-group').filter({hasText:'Pilot'}).getByRole('button',{name:/Accept group/}).click();
 await host.getByRole('combobox',{name:'Bonus recipient'}).selectOption('a3');
 await host.locator('.show-group').filter({hasText:'Plumber'}).getByRole('button',{name:/Feature in reveal/}).click();
 await host.getByRole('button',{name:/START THE ANSWER SHOW/}).click();
 await board.getByText('POPULAR ANSWER',{exact:true}).waitFor({timeout:10000});
 assert.equal(scorePayload.bonus_id,'a3');assert.deepEqual(scorePayload.feature_ids,['a1']);
 assert.equal(await board.getByText('Pilot',{exact:true}).count(),0);
 await board.screenshot({path:out+'/question-show-popular.png',fullPage:true});
 await host.getByRole('button',{name:/REVEAL NEXT ANSWER/}).click();
 await board.getByText('UNIQUE ANSWER',{exact:true}).waitFor({timeout:10000});
 await board.screenshot({path:out+'/question-show-unique.png',fullPage:true});
 await host.getByRole('button',{name:/REVEAL NEXT ANSWER/}).click();
 await board.getByText("TEACHER'S CHOICE",{exact:true}).waitFor({timeout:10000});
 await board.screenshot({path:out+'/question-show-bonus.png',fullPage:true});
 await host.getByRole('button',{name:/SHOW LEADERBOARD/}).click();
 await board.getByRole('heading',{name:'Leaderboard'}).waitFor({timeout:10000});
 checks.push('Private grouped review, bonus selection, selected highlights, synchronized reveals and leaderboard with mocked API');
 assert.deepEqual(errors,[]);
}finally{await writeFile(out+'/question-show-report.json',JSON.stringify({checks,errors},null,2));await browser.close()}
