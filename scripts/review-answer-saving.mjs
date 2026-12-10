import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
const out='art-review';await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true});
const checks=[],errors=[];
try{
 const page=await browser.newPage({viewport:{width:1280,height:900},reducedMotion:'reduce'});
 page.on('pageerror',e=>errors.push(e.message));
 const room_id='11111111-2222-4333-8444-555555555555',round={id:'round-1',number:1,letter:'P',ends_at:new Date(Date.now()+120000).toISOString()};
 const categories=[{id:'animal',label:'An animal'},{id:'food',label:'A food'},{id:'country',label:'A country'}],answers=new Map(),requests=[];
 let phase='playing',mode='team',delayNext=true,injectConflict=false;
 await page.addInitScript(id=>{localStorage.setItem('chaos-room',id);localStorage.setItem('chaos-session',JSON.stringify({access_token:'fixture',expires_at:Date.now()/1000+3600}));localStorage.setItem('chaos-3d','off')},room_id);
 const headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*','Access-Control-Allow-Methods':'POST, OPTIONS'};
 await page.route('**/functions/v1/chaos-lobby',r=>r.request().method()==='OPTIONS'?r.fulfill({status:204,headers}):r.fulfill({json:{room_id,pin:'123456',phase,mode,duration:120,rounds:3,is_host:false,players:[{id:'p1',nickname:'Test player',avatar:'blob',team_id:'t1'}]},headers}));
 const state=()=>({phase,round,server_time:new Date().toISOString(),categories,answers:[...answers.values()],scores:[]});
 const put=(id,value)=>answers.set(id,{id:'answer-'+id,category_id:id,player_id:null,team_id:'t1',answer:value,verdict:'pending',points:0,revision:(answers.get(id)?.revision||0)+1});
 await page.route('**/functions/v1/chaos-game',async r=>{
  if(r.request().method()==='OPTIONS')return r.fulfill({status:204,headers});
  const {action,payload}=r.request().postDataJSON();
  if(action==='answer'){
   requests.push(payload);
   if(delayNext){delayNext=false;await new Promise(resolve=>setTimeout(resolve,900))}
   if(injectConflict&&payload.category_id==='food'){injectConflict=false;put('food','Pasta')}
   if(payload.revision!==(answers.get(payload.category_id)?.revision||0))return r.fulfill({status:400,json:{error:'Answer changed by teammate'},headers});
   if(payload.answer==='invalid')return r.fulfill({status:400,json:{error:'Invalid answer'},headers});
   put(payload.category_id,payload.answer);
  }
  await r.fulfill({json:state(),headers});
 });
 await page.goto('http://127.0.0.1:4173/');await page.getByRole('textbox',{name:'An animal'}).waitFor();
 assert.equal(await page.locator('.arena-lobby').count(),0);assert.equal(await page.locator('.sound-toggle').count(),0);await page.locator('.companion').waitFor();assert.equal(await page.locator('.companion button,.companion input').count(),0);checks.push('Student gameplay settings are locked while the companion remains visible');
 await page.getByRole('textbox',{name:'An animal'}).fill('Peng');
 await page.waitForFunction(()=>document.querySelector('.arena-savebar strong')?.textContent==='Saving answers…');
 assert(await page.getByRole('textbox',{name:'An animal'}).isEnabled());
 await page.getByRole('textbox',{name:'An animal'}).fill('Penguin');
 await page.waitForFunction(()=>document.querySelector('.arena-savebar strong')?.textContent==='✓ All changes saved',{}, {timeout:10000});
 assert.equal(answers.get('animal').answer,'Penguin');assert.equal(await page.getByRole('textbox',{name:'An animal'}).inputValue(),'Penguin');checks.push('Typing during a delayed save preserves newer edits');
 injectConflict=true;await page.getByRole('textbox',{name:'A food'}).fill('Pizza');await page.getByRole('button',{name:'Keep mine'}).waitFor({timeout:10000});assert.equal(await page.getByRole('textbox',{name:'A food'}).inputValue(),'Pizza');await page.getByRole('button',{name:'Keep mine'}).click();
 await page.waitForFunction(()=>document.querySelector('.arena-savebar strong')?.textContent==='✓ All changes saved',{}, {timeout:10000});assert.equal(answers.get('food').answer,'Pizza');checks.push('Team revision conflict preserves local answer and explicit retry');
 await page.getByRole('textbox',{name:'An animal'}).fill('invalid');await page.getByRole('textbox',{name:'A country'}).fill('Peru');
 await page.getByText('Check this answer — not saved',{exact:true}).waitFor({timeout:10000});await page.waitForFunction(()=>Array.from(document.querySelectorAll('.answer-card')).some(x=>x.textContent.includes('A country')&&x.textContent.includes('✓ Saved')));
 assert.equal(answers.get('country').answer,'Peru');const invalidCount=requests.filter(x=>x.answer==='invalid').length;await page.waitForTimeout(2000);assert.equal(requests.filter(x=>x.answer==='invalid').length,invalidCount);checks.push('Invalid answer does not block other fields or retry continuously');
 await page.getByRole('textbox',{name:'An animal'}).fill('Panda');await page.waitForFunction(()=>document.querySelector('.arena-savebar strong')?.textContent==='✓ All changes saved',{}, {timeout:10000});assert.equal(answers.get('animal').answer,'Panda');checks.push('Correcting invalid answer resumes saving');
 phase='review';await page.getByRole('heading',{name:'Your teacher is checking answers'}).waitFor({timeout:10000});assert.equal(await page.locator('.answer-grid').count(),0);checks.push('Review phase hides answer entry and shows student waiting state');
 assert.deepEqual(errors,[]);
}finally{await writeFile(out+'/answer-saving-report.json',JSON.stringify({checks,errors},null,2));await browser.close()}
