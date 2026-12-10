import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const manifest=JSON.parse(await readFile('dist/portraits/manifest.json','utf8'));
assert.equal(Object.keys(manifest).length,14);
for(const id of Object.keys(manifest)){const data=await readFile('dist/dances-v2/'+id+'.webp');assert(data.length>10000&&data.toString('ascii',0,4)==='RIFF'&&data.toString('ascii',8,12)==='WEBP','Invalid dance asset '+id)}
console.log('All 14 offline dance atlases present.');
