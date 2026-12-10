import {useEffect,useRef,useState} from 'react';
import * as T from 'three';
import {profile,lookFor} from './progression';
import {poseDance,danceNames} from './dance';
import {CritterLook} from './CritterLook';
import type {Look} from './cosmetics';
import {dressRig} from './wardrobe3d';
import {CritterArt,critters} from './critters';
import './companion.css';
import {premiumCreature,type ArtPart} from './critterArt3d';
type Part=ArtPart;
function creature(id:string){
 const sculpt=premiumCreature(id);if(sculpt)return sculpt;
 const root=new T.Group(),body=new T.Group(),parts:Part[]=[],eyes:T.Group[]=[];root.add(body);
 const colors:Record<string,number>={blob:0x91e844,mush:0xe85d8c,bat:0x8264df,robot:0x36cbd0,kraken:0x9153df,phoenix:0xff8b26,void:0x35206c,shark:0x478fce,golem:0x51434c,lion:0xffb83c,dragon:0x39265f};
 const color=colors[id]||colors.blob;
 const mat=(c:number,metal=0,glow=0)=>new T.MeshStandardMaterial({color:c,roughness:.36,metalness:metal,emissive:c,emissiveIntensity:glow});
 const skin=mat(color,id==='robot'?.55:0,id==='void'?.22:0),cream=mat(0xffe9c1),dark=mat(0x18112b),white=mat(0xffffff),gold=mat(0xffd36a,.35,.12);
 function mesh(g:T.BufferGeometry,m:T.Material,parent:T.Object3D,x=0,y=0,z=0){const o=new T.Mesh(g,m);o.position.set(x,y,z);parent.add(o);return o}
 function ball(parent:T.Object3D,m:T.Material,x:number,y:number,z:number,a:number,b=a,c=a){const o=mesh(new T.SphereGeometry(1,24,16),m,parent,x,y,z);o.scale.set(a,b,c);return o}
 function limb(side:number,kind:string,x:number,y:number,z:number){const g=new T.Group();g.position.set(x,y,z);body.add(g);parts.push({node:g,side,kind});return g}
 const shark=id==='shark',golem=id==='golem',lion=id==='lion',dragon=id==='dragon';
 const robot=id==='robot',bird=id==='phoenix',bat=id==='bat',oct=id==='kraken',cosmic=id==='void',mush=id==='mush';
 if(golem){mesh(new T.DodecahedronGeometry(.9,0),skin,body);for(let i=0;i<8;i++){const a=i*Math.PI/4;mesh(new T.OctahedronGeometry(.23),mat(0xff5722,0,.9),body,Math.cos(a)*.65,Math.sin(a)*.65,.43)}}else if(robot){mesh(new T.BoxGeometry(1.35,1.35,.95),skin,body,0,.05,0);mesh(new T.BoxGeometry(1.5,.77,.95),mat(0x203c60,.3),body,0,.5,.1);mesh(new T.CylinderGeometry(.045,.045,.45,12),gold,body,0,.95,0);ball(body,gold,0,1.2,0,.13)}
 else {ball(body,skin,0,0,0,.83,bird?.9:.78,.62);ball(body,cosmic?mat(0x7555e8,0,.3):cream,0,-.22,.46,.49,.43,.18)}
 if(shark){mesh(new T.ConeGeometry(.32,.8,3),skin,body,0,.88,-.27);const tail=limb(1,'tail',0,-.25,-.58);ball(tail,skin,0,0,-.45,.18,.42,.55);}
 if(lion){for(let i=0;i<12;i++){const a=i*Math.PI/6;ball(body,gold,Math.cos(a)*.72,Math.sin(a)*.72+.22,-.04,.29,.32,.33)}}
 if(dragon){for(const side of [-1,1]){const horn=mesh(new T.ConeGeometry(.16,.58,12),gold,body,side*.43,.93,0);horn.rotation.z=-side*.3;}const tail=limb(1,'tail',0,-.35,-.5);for(let i=0;i<5;i++)ball(tail,skin,0,-i*.05,-i*.18,.22-i*.025);}
 if(mush){ball(body,cream,0,.25,0,.55,.65,.5);ball(body,skin,0,.8,0,1.05,.43,.85);for(let i=0;i<6;i++){const a=i*Math.PI/3;ball(body,cream,Math.cos(a)*.66,.99,Math.sin(a)*.48,.14,.055,.13)}}
 for(const side of [-1,1]){
 const x=side*.32,y=mush?.25:.28,z=robot?.59:.55;
 const eye=new T.Group();eye.position.set(x,y,z);body.add(eye);eyes.push(eye);ball(eye,white,0,0,0,.23,.28,.13);ball(eye,dark,side*.025,0,.12,.105,.15,.06);ball(eye,white,-.035,.07,.17,.04);
 if(!oct){const leg=limb(side,'leg',side*.38,-.62,0);ball(leg,skin,0,-.18,.12,.23,.29,.25);ball(leg,robot?gold:skin,0,-.37,.23,.29,.14,.33)}
 const arm=limb(side,'arm',side*.73,.05,0);
 if(dragon){for(let j=0;j<4;j++){const wing=mesh(new T.ConeGeometry(.25,.85,3),mat(0x8866ff,0,.25),arm,side*(.3+j*.18),.15-j*.15,-.12);wing.rotation.z=-side*1.1}}else if(bird||bat){for(let j=0;j<5;j++){const feather=ball(arm,bird?(j%2?gold:skin):skin,side*(.27+j*.12),.08-j*.10,-.04,.48,.13,.16);feather.rotation.z=side*(.5-j*.13)}}
 else if(golem){mesh(new T.DodecahedronGeometry(.34),skin,arm,side*.22,-.2,0);mesh(new T.OctahedronGeometry(.16),mat(0xff652e,0,.8),arm,side*.22,-.2,.28)}else if(!oct){ball(arm,skin,side*.22,-.17,0,.19,.36,.19);ball(arm,robot?gold:skin,side*.35,-.38,.04,.22)}
 if(bat){const ear=mesh(new T.ConeGeometry(.27,.65,24),skin,body,side*.53,.91,0);ear.rotation.z=-side*.25}
 if(bird){const crest=mesh(new T.ConeGeometry(.15,.6,20),gold,body,side*.17,.98,-.05);crest.rotation.z=-side*.3}
 }
 for(const side of [-1,1]){const brow=ball(body,dark,side*.32,mush?.58:.61,robot?.59:.59,.19,.045,.055);brow.rotation.z=side*.18;if(!robot&&!cosmic)ball(body,mat(0xff9a9a),side*.49,-.025,.54,.105,.06,.035)}
 if(bird)mesh(new T.ConeGeometry(.18,.32,24),gold,body,0,.02,.75).rotation.x=Math.PI/2;
 else {ball(body,dark,0,-.13,.65,.17,.075,.055);ball(body,mat(0xf58a9d),0,-.16,.696,.085,.027,.018);}
 if(robot){for(let i=0;i<3;i++)ball(body,mat([0xffb84c,0x7affab,0xff77b9][i],.1,.35),-.25+i*.25,-.35,.49,.075);}
 if(bird){for(const side of [-1,1]){for(let j=0;j<3;j++){const plume=ball(body,j%2?gold:skin,side*(.2+j*.12),-.55-j*.12,-.5,.14,.48,.12);plume.rotation.x=.7;plume.rotation.z=side*.3}}const gem=mesh(new T.OctahedronGeometry(.17),mat(0xffe88a,.45,.5),body,0,-.34,.66);gem.rotation.z=.2;}
 if(cosmic){for(let i=0;i<5;i++){const a=i*2*Math.PI/5;const gem=mesh(new T.OctahedronGeometry(.13),mat(0x7ffaff,.25,.6),body,Math.sin(a)*.48,Math.cos(a)*.49,.58);gem.rotation.z=a;}}
 if(oct){for(let i=0;i<8;i++){const a=i*Math.PI/4,g=limb(i%2?1:-1,'tentacle',Math.cos(a)*.52,-.48,Math.sin(a)*.38);g.rotation.y=-a;for(let j=0;j<4;j++){ball(g,skin,.16+j*.17,-.10-j*.07,0,.19-j*.025);ball(g,cream,.16+j*.17,-.19-j*.07,.12,.075-j*.008)}}}
 if(cosmic){const ring=mesh(new T.TorusGeometry(1.15,.045,12,64),gold,root,0,.15,0);ring.rotation.x=1.1;parts.push({node:ring,side:1,kind:'orbit'});for(let i=0;i<3;i++){const g=limb(1,'planet',0,0,0);g.rotation.y=i*2.1;ball(g,mat([0xffaaff,0x64eaff,0xffd46b][i],.1,.35),1.23,.35,0,.13)}}
 const particles:T.Mesh[]=[];if(bird||cosmic||dragon||lion||golem){for(let i=0;i<18;i++){const p=ball(root,bird||lion?gold:mat(golem?0xff5722:0x9beaff,0,.65),0,0,0,.025+(i%3)*.012);particles.push(p)}}return {root,body,parts,eyes,particles};
}
export default function Companion({urgent=false,previewId,reaction='dance',controlsLocked=false,presentation='full',look:customLook}:{urgent?:boolean;previewId?:string;controlsLocked?:boolean;presentation?:'full'|'card';look?:Look;reaction?:'dance'|'saved'|'thinking'|'celebrate'}){
 const mount=useRef<HTMLDivElement>(null),speed=useRef(urgent),mood=useRef(reaction),angle=useRef(0),inspect=useRef(false),[inspecting,setInspecting]=useState(false),[equipped]=useState(()=>profile().equipped),[enabled,setEnabled]=useState(()=>localStorage.getItem('chaos-3d')!=='off'&&!matchMedia('(prefers-reduced-motion: reduce)').matches),[failed,setFailed]=useState(false);
 const id=previewId||equipped,look=customLook||lookFor(profile(),id),move=useRef(look.move);
 useEffect(()=>{move.current=look.move},[look.move]);
 useEffect(()=>{speed.current=urgent},[urgent]);useEffect(()=>{mood.current=reaction},[reaction]);
 useEffect(()=>{if(!enabled||!mount.current)return;const el=mount.current;let renderer:T.WebGLRenderer;try{renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'})}catch{setFailed(true);return}
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(36,1,.1,50);camera.position.set(0,1.1,5.6);camera.lookAt(0,.12,0);renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.18;renderer.setClearColor(0,0);el.appendChild(renderer.domElement);
 scene.add(new T.HemisphereLight(0xfff3dc,0x564478,1.8));const key=new T.DirectionalLight(0xffe5c7,2.8);key.position.set(3,5,4);scene.add(key);const rim=new T.DirectionalLight(0xc2a2ff,2.4);rim.position.set(-3,2,-3);scene.add(rim);
 const rig=creature(id),{root,body,parts,eyes,particles}=rig;dressRig(rig,look);scene.add(root);const bounds=new T.Box3().setFromObject(root);const size=bounds.getSize(new T.Vector3());const radius=Math.max(size.x,size.z)*.5;const height=size.y+1.1;const center=bounds.getCenter(new T.Vector3());const baseEyes=eyes.map(e=>e.scale.y);const floor=new T.Mesh(new T.CircleGeometry(1.2,48),new T.MeshBasicMaterial({color:0x9b72e8,transparent:true,opacity:.22}));floor.rotation.x=-Math.PI/2;floor.position.y=-1.15;scene.add(floor);
 const resize=()=>{const w=el.clientWidth||200,h=el.clientHeight||220;renderer.setSize(w,h);camera.aspect=w/h;const v=Math.tan(T.MathUtils.degToRad(camera.fov/2));const distance=Math.max(height/2/v,radius/(v*camera.aspect))*1.21+size.z*.35;camera.position.set(0,center.y+.65,distance);camera.lookAt(0,center.y+.25,0);camera.updateProjectionMatrix()};const observer=new ResizeObserver(resize);observer.observe(el);resize();
 let frame=0,last=0,beat=0;const initial=parts.map(p=>({rotation:p.node.rotation.clone()}));const initialRoot=root.rotation.clone();
 function animate(t:number){frame=requestAnimationFrame(animate);if(document.hidden||t-last<32)return;
  const dt=last?Math.min(.065,(t-last)/1000):0;last=t;beat+=dt*(speed.current?2.9:1.8);
  poseDance(rig,id,beat,speed.current,mood.current,move.current);
  const blink=beat%7.4;eyes.forEach((eye,i)=>eye.scale.y=baseEyes[i]*(blink<.20?Math.max(.08,Math.abs(blink-.10)/.10):1));
  particles.forEach((p,i)=>{const a=beat*2.2+i*2.399,h=(beat*.16+i/18)%1;p.position.set(Math.cos(a)*(.75+h*.5),-.9+h*2.5,Math.sin(a)*(.65+h*.4));p.scale.setScalar(.023+(i%3)*.012*(1+Math.sin(a)))});
  if(previewId&&inspect.current){root.position.set(0,0,0);root.rotation.copy(initialRoot);root.rotation.y=angle.current;body.rotation.set(0,0,0);body.scale.set(1,1,1);eyes.forEach((e,i)=>e.scale.y=baseEyes[i]);parts.forEach((p,i)=>p.node.rotation.copy(initial[i].rotation))}
  else if(previewId&&presentation==='full')root.rotation.y+=angle.current;
  renderer.render(scene,camera);renderer.domElement.dataset.triangles=String(renderer.info.render.triangles);renderer.domElement.dataset.calls=String(renderer.info.render.calls);renderer.domElement.dataset.ready='true';renderer.domElement.dataset.dance=danceNames[id]||'Signature dance';
 }frame=requestAnimationFrame(animate);
 return()=>{cancelAnimationFrame(frame);observer.disconnect();scene.traverse(o=>{if(o instanceof T.Mesh){o.geometry.dispose();const m=Array.isArray(o.material)?o.material:[o.material];m.forEach(x=>x.dispose())}});renderer.dispose();renderer.forceContextLoss();renderer.domElement.remove()};
 },[enabled,id,previewId,presentation,look.skin,look.accessory]);
 const info=critters.find(c=>c.id===id);const compact=presentation==='card',motion=enabled&&!failed;
 return <aside className={'companion'+(compact?' companion-card':'')} aria-label={(info?.name||'Critter')+' dancing companion'}><CritterLook look={look} active={compact||controlsLocked||motion} realModel={motion}><div className="companion-stage" ref={mount}>{!motion&&(<div className={'portrait-dance dance-'+id+' move-'+look.move+(!compact&&!controlsLocked?' still':'')}><img src={import.meta.env.BASE_URL+'portraits/'+id+'.webp'} alt={info?.name||'Critter'} onError={e=>{e.currentTarget.style.display='none';e.currentTarget.parentElement?.classList.add('portrait-error')}}/><div className="dance-art-fallback"><CritterArt id={id}/></div></div>)}</div></CritterLook>
 {!compact&&<><strong>{info?.name||'Bloop'}</strong><small>{reaction==='saved'?'Nice work!':reaction==='celebrate'?'Round complete!':urgent?'Final seconds!':reaction==='thinking'?'Thinking with you…':danceNames[id]||'Your dancing companion'}</small></>}
 {!compact&&previewId&&!controlsLocked&&<button className="secondary" aria-pressed={inspecting} onClick={()=>{inspect.current=!inspecting;setInspecting(!inspecting)}}>{inspecting?'Resume dance':'Inspect model'}</button>}{!compact&&previewId&&!controlsLocked&&<label>Rotate character<input aria-label="Rotate character" type="range" min="-180" max="180" defaultValue="0" onChange={e=>{angle.current=Number(e.target.value)*Math.PI/180}}/></label>}{!compact&&!controlsLocked&&<button className="secondary" aria-pressed={enabled&&!failed} onClick={()=>{const next=!enabled;setFailed(false);setEnabled(next);localStorage.setItem('chaos-3d',next?'on':'off')}}>{enabled?(failed?'Disable 3D':'Pause 3D'):'Enable 3D'}</button>}</aside>
}
