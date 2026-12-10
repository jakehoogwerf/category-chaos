import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {categoryPacks,allCategories,randomCategories,chooseFresh,funnyCategories} from '../src/categoryPacks.ts';
const checks=[];
assert.equal(categoryPacks.length,38);assert.equal(allCategories.length,441);
assert(categoryPacks.every(p=>p.categories.length>=10&&p.categories.every(c=>c.length<=100)));
for(let i=0;i<100;i++){const a=randomCategories(allCategories,12,allCategories.slice(0,100));assert.equal(new Set(a).size,12);assert(a.every(c=>!allCategories.slice(0,100).includes(c)));}
checks.push('38 packs, 441 distinct prompts, valid limits, no duplicates and unused-first shuffle');
const first=chooseFresh(funnyCategories,12,[]),second=chooseFresh(funnyCategories,12,first);assert(second.every(x=>!first.includes(x)));checks.push('Fresh question selection excludes used questions when possible');
const browser=await chromium.launch({headless:true});
const errors=[];
try{
 const page=await browser.newPage({viewport:{width:1280,height:1000}});
 page.on('pageerror',e=>errors.push(e.message));
 const id='11111111-2222-4333-8444-555555555555',headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'*','Access-Control-Allow-Methods':'POST, OPTIONS'};
 await page.addInitScript(id=>{localStorage.setItem('chaos-room',id);localStorage.setItem('chaos-session',JSON.stringify({access_token:'fixture',expires_at:Date.now()/1000+3600}))},id);
 let phase='lobby',selected=[];
 await page.route('**/functions/v1/chaos-lobby',r=>r.request().method()==='OPTIONS'?r.fulfill({status:204,headers}):r.fulfill({json:{room_id:id,pin:'123456',phase,mode:'individual',duration:60,rounds:5,is_host:true,players:[{id:'p1',nickname:'Test',avatar:'blob',team_id:null}]},headers}));
 await page.route('**/functions/v1/chaos-game',r=>{if(r.request().method()==='OPTIONS')return r.fulfill({status:204,headers});const {action,payload}=r.request().postDataJSON();if(action==='show_start'){selected=payload.categories;phase='playing'}return r.fulfill({json:{phase,round:phase==='playing'?{id:'r1',number:1,letter:'P',ends_at:new Date(Date.now()+60000).toISOString()}:null,server_time:new Date().toISOString(),categories:selected.map((label,i)=>({id:'c'+i,label})),answers:[],scores:[]},headers})});
 await page.goto('http://127.0.0.1:4173/');
 await page.getByRole('button',{name:'Browse all packs'}).click();
 assert.equal(await page.locator('.category-pack').count(),38);
 await page.getByRole('button',{name:'Funny',exact:true}).click();assert.equal(await page.locator('.category-pack').count(),10);
 await page.getByRole('textbox',{name:'Find a category pack'}).fill('penguin');assert(await page.locator('.category-pack').count()>=2);
 await page.getByRole('textbox',{name:'Find a category pack'}).fill('');
 await page.locator('.category-pack').filter({hasText:'Animals gone wild'}).click();
 assert.equal(await page.locator('.category-library textarea').count(),0);const options=page.getByRole('combobox',{name:'Choose the next question'}).locator('option');
 assert.equal(await options.count(),5);
 await page.getByRole('combobox',{name:'Categories per shuffle'}).selectOption('7');await page.getByRole('button',{name:/Shuffle categories/}).click();assert.equal(await options.count(),7);
 await page.getByRole('button',{name:'Mixed bag',exact:true}).click();await page.getByRole('combobox',{name:'Categories per shuffle'}).selectOption('12');await page.getByRole('button',{name:/Shuffle categories/}).click();assert.equal(new Set(await options.allTextContents()).size,12);
 await mkdir('art-review',{recursive:true});await page.screenshot({path:'art-review/category-library-desktop.png',fullPage:true});
 await page.setViewportSize({width:390,height:844});assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await page.screenshot({path:'art-review/category-library-mobile.png',fullPage:true});

 await page.locator('.category-pack').filter({hasText:'Animals gone wild'}).click();const chosen=await options.first().getAttribute('value');await page.getByRole('combobox',{name:'Choose the next question'}).selectOption(chosen);await page.getByRole('button',{name:/START QUESTION/}).click();await page.getByRole('timer').waitFor();assert.deepEqual(selected,[chosen]);checks.push('Browser filtering, random selection, read-only student category selection and round start payload');
 assert.deepEqual(errors,[]);
}finally{await mkdir('art-review',{recursive:true});await writeFile('art-review/category-report.json',JSON.stringify({checks,errors},null,2));await browser.close()}
