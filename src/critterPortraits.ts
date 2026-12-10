import * as T from 'three';
import {premiumCreature} from './critterArt3d';
import {critters} from './critters';

const cache:Record<string,string>={};
let pending:Promise<Record<string,string>>|undefined;
function dispose(scene:T.Scene){
 const geometries=new Set<T.BufferGeometry>(),materials=new Set<T.Material>();
 scene.traverse(o=>{if(o instanceof T.Mesh){geometries.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])materials.add(m)}});
 geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());
}
// One reusable offscreen renderer makes every portrait, then releases the GPU.
// Images are static and use the same procedural geometry as gameplay.
export function renderPortraits():Promise<Record<string,string>>{
 if(Object.keys(cache).length===critters.length)return Promise.resolve({...cache});
 if(pending)return pending;
 pending=(async()=>{
  const renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true,powerPreference:'low-power'});
  try{
   renderer.setSize(384,384,false);renderer.setPixelRatio(1);
   renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.2;
   renderer.setClearColor(0,0);
   for(const c of critters){
    if(cache[c.id])continue;
    const rig=premiumCreature(c.id);if(!rig)continue;
    const scene=new T.Scene();scene.add(rig.root);
    const hemi=new T.HemisphereLight(0xfff3dc,0x645384,1.9);scene.add(hemi);
    for(const [color,intensity,pos] of [[0xffe6d0,3,[3,4,5]],[0x98b7ff,1.5,[-4,2,3]],[0xffc3ef,2.2,[-2,3,-4]]] as [number,number,number[]][]){const l=new T.DirectionalLight(color,intensity);l.position.set(pos[0],pos[1],pos[2]);scene.add(l)}
    for(const [i,p] of rig.particles.entries()){const a=i*2.399;p.position.set(Math.cos(a)*1.1,-.35+(i%7)*.28,Math.sin(a)*.8);p.scale.setScalar(.035+(i%3)*.009)}
    rig.root.rotation.y=c.id==='shark'?.5:c.id==='void'?0:.18;
    rig.root.updateMatrixWorld(true);
    const bounds=new T.Box3().setFromObject(rig.root),size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3());
    const span=Math.max(size.x,size.y)*.57;
    const camera=new T.OrthographicCamera(-span,span,span,-span,.1,30);
    camera.position.set(center.x,center.y+.15,center.z+6);camera.lookAt(center);renderer.render(scene,camera);
    cache[c.id]=renderer.domElement.toDataURL('image/webp',.88);
    dispose(scene);
    await new Promise<void>(resolve=>setTimeout(resolve,0));
   }
   return {...cache};
  }finally{renderer.dispose();renderer.forceContextLoss()}
 })().finally(()=>{pending=undefined});
 return pending;
}
