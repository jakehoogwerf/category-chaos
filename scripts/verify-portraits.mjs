import {readFile,stat} from 'node:fs/promises';
import assert from 'node:assert/strict';
const ids=['blob','mush','bat','robot','kraken','shark','golem','phoenix','lion','void','dragon','duck','ghost','cactus'];
const manifest=JSON.parse(await readFile('dist/portraits/manifest.json','utf8'));
assert.equal(Object.keys(manifest).length,ids.length);
for(const id of ids){
 assert.equal(manifest[id],id+'.webp');
 const p='dist/portraits/'+id+'.webp';
 const bytes=await readFile(p);
 assert(bytes.length>1000&&bytes.toString('ascii',0,4)==='RIFF'&&bytes.toString('ascii',8,12)==='WEBP',p+' is not a valid WebP file');
}
console.log('All 14 portable character portraits are present.');
