import {chromium} from 'playwright';
import {mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const ids=Object.keys(JSON.parse(await (await import('node:fs/promises')).readFile('public/portraits/manifest.json','utf8')));
assert.equal(ids.length,14);
await mkdir('public/dances-v2',{recursive:true});
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{const page=await browser.newPage();await page.goto('http://127.0.0.1:4173/?bakeDances=1');await page.waitForFunction(()=>typeof window.__chaosBakeDance==='function');
for(const id of ids){const data=await page.evaluate(id=>window.__chaosBakeDance(id),id);assert(data.startsWith('data:image/webp;base64,'));const bytes=Buffer.from(data.split(',')[1],'base64');assert(bytes.length>10000);await writeFile('public/dances-v2/'+id+'.webp',bytes);console.log(id,bytes.length)}
}finally{await browser.close()}
