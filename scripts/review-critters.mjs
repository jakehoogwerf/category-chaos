import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
const out='art-review';await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const errors=[],report=[];
try{
 const page=await browser.newPage({viewport:{width:1280,height:1000},deviceScaleFactor:1,reducedMotion:'no-preference'});
 page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await page.goto('http://127.0.0.1:4173/',{waitUntil:'networkidle'});
 await page.getByRole('button',{name:/JOIN A GAME/}).waitFor();
 await page.getByRole('button',{name:/Chaos Critters/}).click();
 await page.waitForFunction(()=>document.querySelectorAll('.critter-card img').length===14&&Array.from(document.querySelectorAll('.critter-card img')).every(i=>i.complete&&i.naturalWidth>0));
 await page.locator('.collection-shell').screenshot({path:out+'/vault-desktop.png'});
 await page.getByRole('button',{name:'Owned 3',exact:true}).click();assert.equal(await page.locator('.critter-card').count(),3);
 await page.getByRole('button',{name:'Locked',exact:true}).click();assert.equal(await page.locator('.critter-card').count(),11);
 await page.getByRole('button',{name:'All',exact:true}).click();await page.getByRole('combobox',{name:'Filter rarity'}).selectOption('Mythic');assert.equal(await page.locator('.critter-card').count(),2);
 await page.getByRole('combobox',{name:'Filter rarity'}).selectOption('All rarities');await page.getByRole('textbox',{name:'Search critters'}).fill('nibbler');assert.equal(await page.locator('.critter-card').count(),1);await page.getByRole('textbox',{name:'Search critters'}).fill('');
 for(const name of ['Bloop','Mush Munch','Midnight Nibbler','Byte Bite','Captain Squiggle','Ember Sovereign','The Cosmic Devourer','Chomp Stomp','Magma Muncher','Solar Majesty','Eclipse Eternal','Sir Quacksalot','Boo Bop','Prickles']){
  await page.getByRole('button',{name:'View '+name,exact:true}).click();
  await page.getByRole('button',{name:/Live 3D preview/}).click();
  const stage=page.locator('.critter-preview .companion-stage'),canvas=stage.locator('canvas[data-ready=true]');
  await canvas.waitFor({timeout:20000});
  await page.getByRole('button',{name:'Inspect model'}).click();await page.waitForTimeout(150);
  const slug=name.toLowerCase().replaceAll(' ','-');
  const stats=await canvas.evaluate(c=>({triangles:Number(c.dataset.triangles),calls:Number(c.dataset.calls),width:c.width,height:c.height}));
  assert(stats.triangles>0&&stats.calls>0,name+' did not render');
  report.push({name,...stats,withinBudget:stats.triangles<=30000&&stats.calls<=100});assert(stats.triangles<=30000&&stats.calls<=100,name+' exceeds budget');
  await stage.screenshot({path:out+'/'+slug+'-front.png'});
  const slider=page.getByRole('slider',{name:'Rotate character'});
  for(const [angle,label] of [[90,'side'],[180,'back']]){
   await slider.fill(String(angle));await page.waitForTimeout(180);
   await stage.screenshot({path:out+'/'+slug+'-'+label+'.png'});
  }
  await page.getByRole('button',{name:'Resume dance'}).click();await page.waitForTimeout(200);await stage.screenshot({path:out+'/'+slug+'-dance.png'});
  await page.getByRole('button',{name:'Close preview'}).click();
  assert.equal(await page.locator('.critter-preview canvas').count(),0);
 }
 await page.setViewportSize({width:390,height:844});
 await page.getByRole('button',{name:'View Eclipse Eternal',exact:true}).click();await page.locator('.collection-shell').screenshot({path:out+'/vault-mobile.png'});assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await page.getByRole('button',{name:/Live 3D preview/}).click();
 await page.locator('.critter-preview canvas[data-ready=true]').waitFor();
 await page.locator('.critter-preview .companion-stage').screenshot({path:out+'/dragon-mobile.png'});
 await page.getByRole('button',{name:'Pause 3D'}).click();
 await page.locator('.critter-preview .companion-stage img').waitFor();
 assert.equal(await page.locator('.critter-preview canvas').count(),0);
 await page.getByRole('button',{name:'Close preview'}).click();
 await page.evaluate(()=>{const p=JSON.parse(localStorage.getItem('chaos-profile-v1')||'{}');localStorage.setItem('chaos-profile-v1',JSON.stringify({...p,coins:500,owned:['blob'],equipped:'blob'}));window.dispatchEvent(new Event('chaos-profile'))});
 await page.getByRole('button',{name:'View Midnight Nibbler',exact:true}).click();await page.getByRole('button',{name:'UNLOCK · 180 C',exact:true}).click();await page.getByRole('button',{name:/CURRENTLY EQUIPPED/}).waitFor();
 const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('chaos-profile-v1')));assert.equal(saved.coins,320);assert.equal(saved.equipped,'bat');assert(saved.owned.includes('bat'));
 await page.getByRole('button',{name:'Buy Bubblegum'}).click();await page.getByRole('button',{name:'Accessories',exact:true}).click();await page.getByRole('button',{name:'Buy Party Crown'}).click();await page.getByRole('button',{name:'Dance moves',exact:true}).click();await page.getByRole('button',{name:'Buy Spin Cycle'}).click();const styled=await page.evaluate(()=>JSON.parse(localStorage.getItem('chaos-profile-v1')));assert.equal(styled.coins,55);assert.equal(styled.looks.bat.skin,'bubblegum');assert.equal(styled.looks.bat.accessory,'crown');assert.equal(styled.looks.bat.move,'spin');await page.screenshot({path:out+'/vault-style-lab.png',fullPage:true});
 await page.getByRole('button',{name:'View Bloop',exact:true}).click();await page.getByRole('button',{name:'EQUIP CRITTER',exact:true}).click();assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('chaos-profile-v1')).equipped),'blob');
 assert.deepEqual(errors,[]);
}finally{await writeFile(out+'/report.json',JSON.stringify({report,errors},null,2));await browser.close()}
