import {chromium} from 'playwright';
import {mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const dir='dist/portraits';await mkdir(dir,{recursive:true});
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
 const page=await browser.newPage({viewport:{width:1280,height:1000},deviceScaleFactor:1});
 await page.goto('http://127.0.0.1:4173/?bakePortraits=1');
 await page.getByRole('button',{name:/Chaos Critters/}).click();
 await page.waitForFunction(()=>document.querySelectorAll('.critter-card img[src^="data:image/webp"]').length===14,{},{timeout:90000});
 const images=await page.locator('.critter-card').evaluateAll(cards=>cards.map(c=>[c.dataset.critterId,c.querySelector('img').src]));
 const manifest={};
 for(const [id,src] of images){assert(/^[a-z]+$/.test(id));assert(src.startsWith('data:image/webp;base64,'));const bytes=Buffer.from(src.split(',')[1],'base64');assert(bytes.length>1000);await writeFile(dir+'/'+id+'.webp',bytes);manifest[id]=id+'.webp';}
 assert.equal(Object.keys(manifest).length,14);await writeFile(dir+'/manifest.json',JSON.stringify(manifest));
 console.log('Baked '+images.length+' actual 3D character portraits.');
}finally{await browser.close()}
