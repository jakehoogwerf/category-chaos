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
 await page.getByRole('button',{name:/CHAOS CRITTERS/}).click();
 for(const name of ['Bloop','Mush Munch','Midnight Nibbler','Byte Bite','Captain Squiggle','Ember Sovereign','The Cosmic Devourer','Chomp Stomp','Magma Muncher','Solar Majesty','Eclipse Eternal']){
  const card=page.locator('.critter-card').filter({has:page.getByRole('heading',{name,exact:true})});
  await card.getByRole('button',{name:'PREVIEW 3D'}).click();
  const stage=page.locator('.critter-preview .companion-stage'),canvas=stage.locator('canvas[data-ready=true]');
  await canvas.waitFor({timeout:20000});
  await page.getByRole('button',{name:'Inspect model'}).click();await page.waitForTimeout(150);
  const slug=name.toLowerCase().replaceAll(' ','-');
  const stats=await canvas.evaluate(c=>({triangles:Number(c.dataset.triangles),calls:Number(c.dataset.calls),width:c.width,height:c.height}));
  assert(stats.triangles>0&&stats.calls>0,name+' did not render');
  report.push({name,...stats,withinBudget:stats.triangles<=30000&&stats.calls<=100});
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
 await page.locator('.critter-card').filter({has:page.getByRole('heading',{name:'Eclipse Eternal',exact:true})}).getByRole('button',{name:'PREVIEW 3D'}).click();
 await page.locator('.critter-preview canvas[data-ready=true]').waitFor();
 await page.locator('.critter-preview .companion-stage').screenshot({path:out+'/dragon-mobile.png'});
 await page.getByRole('button',{name:'Pause 3D'}).click();
 await page.locator('.critter-preview .companion-stage svg').waitFor();
 assert.equal(await page.locator('.critter-preview canvas').count(),0);
 assert.deepEqual(errors,[]);
}finally{await writeFile(out+'/report.json',JSON.stringify({report,errors},null,2));await browser.close()}
