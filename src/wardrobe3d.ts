import * as T from 'three';
import type {ArtRig} from './critterArt3d';
import type {Look} from './cosmetics';
// Real wearables are attached to the character rig, so they travel with the dance.
export function dressRig(rig:ArtRig,look:Look){
 const {body,eyes}=rig;
 const hue:Record<string,number>={bubblegum:.94,ice:.55,gold:.115};
 if(hue[look.skin]!==undefined){const seen=new Set<T.Material>();body.traverse(o=>{if(!(o instanceof T.Mesh))return;for(const mat of Array.isArray(o.material)?o.material:[o.material]){if(seen.has(mat))continue;seen.add(mat);if(!(mat instanceof T.MeshStandardMaterial))continue;const hsl={h:0,s:0,l:0};mat.color.getHSL(hsl);if(hsl.s>.2&&hsl.l>.12&&hsl.l<.91)mat.color.setHSL((hue[look.skin]+(hsl.h*.06))%1,Math.min(.8,Math.max(.25,hsl.s*.9)),hsl.l)}})}
 if(look.accessory==='none')return;
 body.updateMatrixWorld(true);
 const bounds=new T.Box3().setFromObject(body),top=bounds.max.y,center=bounds.getCenter(new T.Vector3()),width=bounds.max.x-bounds.min.x;
 const mat=(c:number,metalness=.25)=>new T.MeshStandardMaterial({color:c,metalness,roughness:.3});
 const gold=mat(0xffc957,.55),pink=mat(0xe65292),dark=mat(0x211a40,.35),light=mat(0xa9e9ec);
 function mesh(g:T.BufferGeometry,m:T.Material,x:number,y:number,z:number){const o=new T.Mesh(g,m);o.position.set(x,y,z);body.add(o);return o}
 if(look.accessory==='crown'){
  const radius=Math.min(.38,Math.max(.18,width*.17)),y=top+.035,z=center.z+.08;
  const band=mesh(new T.TorusGeometry(radius,.047,8,24),gold,center.x,y,z);band.rotation.x=Math.PI/2;
  for(let i=0;i<5;i++){const a=i*Math.PI*2/5;const cone=mesh(new T.ConeGeometry(radius*.27,.22,5),gold,center.x+radius*.85*Math.cos(a),y+.12,z+radius*.85*Math.sin(a));mesh(new T.SphereGeometry(.045,10,8),i%2?pink:light,cone.position.x,y+.25,cone.position.z)}
 }else if(look.accessory==='shades'){
  for(const e of eyes){const radius=.24*Math.abs(e.scale.x);const lens=mesh(new T.SphereGeometry(1,16,10),dark,e.position.x,e.position.y+.015,e.position.z+.2*Math.abs(e.scale.z));lens.scale.set(radius,.14*Math.abs(e.scale.y),.045);const gloss=mesh(new T.SphereGeometry(1,8,6),light,lens.position.x-radius*.3,lens.position.y+.035,lens.position.z+.04);gloss.scale.set(radius*.28,.015,.012)}
  if(eyes.length===2){const a=eyes[0].position,b=eyes[1].position;const bridge=mesh(new T.BoxGeometry(Math.abs(a.x-b.x),.035,.05),dark,(a.x+b.x)/2,(a.y+b.y)/2+.015,Math.max(a.z,b.z)+.19)}
 }else if(look.accessory==='bow'){
  const eye=eyes[0]?.position||center,y=eye.y-.48,z=eye.z+.20;
  for(const side of [-1,1]){const wing=mesh(new T.ConeGeometry(.16,.26,12),pink,side*.11,y,z);wing.rotation.z=side*Math.PI/2}
  const knot=mesh(new T.SphereGeometry(.085,12,8),gold,0,y,z+.05);knot.scale.z=.6;
 }
}
