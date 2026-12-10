import * as T from 'three';
import {premiumCreature} from './critterArt3d';
import {poseDance} from './dance';
// Build-time renderer: 96 actual 3D poses in one transparent WebP atlas.
// Never needed on a student's device to play the baked animation.
export function bakeDance(id:string){
 const rig=premiumCreature(id);if(!rig)throw new Error('Unknown critter '+id);
 const renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
 const scene=new T.Scene(),tile=192,columns=12,rows=8,frames=columns*rows;
 const atlas=document.createElement('canvas');atlas.width=columns*tile;atlas.height=rows*tile;
 const ctx=atlas.getContext('2d');if(!ctx)throw new Error('2D canvas unavailable');
 try{
  renderer.setPixelRatio(1);renderer.setSize(tile,tile,false);renderer.setClearColor(0,0);
  renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.2;
  scene.add(rig.root,new T.HemisphereLight(0xfff3dc,0x645384,1.9));
  for(const [color,intensity,pos] of [[0xffe6d0,3,[3,4,5]],[0x98b7ff,1.5,[-4,2,3]],[0xffc3ef,2.2,[-2,3,-4]]] as [number,number,number[]][]){const l=new T.DirectionalLight(color,intensity);l.position.set(pos[0],pos[1],pos[2]);scene.add(l)}
  // Sample the entire routine before framing, avoiding chopped limbs at the peak of a hop.
  const bounds=new T.Box3(),box=new T.Box3();
  const baseEyes=rig.eyes.map(e=>e.scale.y);
  function pose(i:number){const beat=i*12/frames;poseDance(rig!,id,beat,false,'dance');
   const blink=beat%7.4;rig!.eyes.forEach((eye,j)=>eye.scale.y=baseEyes[j]*(blink<.2?Math.max(.08,Math.abs(blink-.1)/.1):1));
   rig!.particles.forEach((p,j)=>{const a=beat*2.2+j*2.399,h=(beat*.16+j/18)%1;p.position.set(Math.cos(a)*(.75+h*.5),-.9+h*2.5,Math.sin(a)*(.65+h*.4));p.scale.setScalar(.03+(j%3)*.009)});
   rig!.root.updateMatrixWorld(true);
  }
  for(let i=0;i<frames;i++){pose(i);bounds.union(box.setFromObject(rig.root))}
  const center=bounds.getCenter(new T.Vector3()),size=bounds.getSize(new T.Vector3());
  const span=Math.max(size.x,size.y)*.56;
  const camera=new T.OrthographicCamera(-span,span,span,-span,.1,50);
  camera.position.set(center.x,center.y+.13,center.z+8);camera.lookAt(center);
  for(let i=0;i<frames;i++){pose(i);renderer.render(scene,camera);ctx.drawImage(renderer.domElement,(i%columns)*tile,Math.floor(i/columns)*tile)}
  return atlas.toDataURL('image/webp',.88);
 }finally{
  const geos=new Set<T.BufferGeometry>(),mats=new Set<T.Material>();scene.traverse(o=>{if(o instanceof T.Mesh){geos.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])mats.add(m)}});geos.forEach(g=>g.dispose());mats.forEach(m=>m.dispose());
  renderer.dispose();renderer.forceContextLoss();
 }
}
