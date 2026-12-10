import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
export type ArtPart={node:T.Object3D;side:number;kind:string};
export type ArtRig={root:T.Group;body:T.Group;parts:ArtPart[];eyes:T.Group[];particles:T.Mesh[]};
type XYZ=[number,number,number];

// A sweep follows a continuous spine with a variable cross section, rather than
// assembling visible beads. TubeGeometry supplies a stable Frenet frame.
function sweep(points:XYZ[],radii:number[],segments=28,radial=10){
 const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
 const g=new T.TubeGeometry(path,segments,1,radial,false);
 const a=g.attributes.position, v=new T.Vector3();
 for(let i=0;i<=segments;i++){
  const u=i/segments, k=u*(radii.length-1), j=Math.min(radii.length-2,Math.floor(k));
  const r=T.MathUtils.lerp(radii[j],radii[j+1],k-j), c=path.getPointAt(u);
  for(let n=0;n<=radial;n++){const index=i*(radial+1)+n;v.fromBufferAttribute(a,index).sub(c).multiplyScalar(r).add(c);a.setXYZ(index,v.x,v.y,v.z)}
 }
 g.computeVertexNormals();g.computeBoundingSphere();return g;
}
export function premiumCreature(id:string):ArtRig|null{
 if(!['blob','robot','phoenix','dragon','void'].includes(id))return null;
 const root=new T.Group(),body=new T.Group(),parts:ArtPart[]=[],eyes:T.Group[]=[],particles:T.Mesh[]=[];
 root.add(body);
 const palette:Record<string,[number,number,number]>={blob:[0x83db45,0xd9ff9f,0x25834b],robot:[0x247aab,0xa5e7ed,0x28374f],phoenix:[0xda3b24,0xffdb6c,0x8a222d],dragon:[0x30234f,0x9c75d9,0x17172f],void:[0x191435,0x9269ff,0x4df6e8]};
 const [primary,accent,shadow]=palette[id];
 const m=(color:number,roughness=.48,metalness=0,glow=0)=>new T.MeshStandardMaterial({color,roughness,metalness,emissive:color,emissiveIntensity:glow});
 const skin=m(primary),trim=m(accent,.37,.12),deep=m(shadow,.56),white=m(0xfff6df,.27),black=m(0x151225,.3),gold=m(0xe8a52a,.31,.55),light=m(id==='phoenix'?0xffcc57:0x73eaff,.3,.1,.8);
 const sphere=new T.SphereGeometry(1,24,16),smallSphere=new T.SphereGeometry(1,12,8);
 function mesh(g:T.BufferGeometry,mat:T.Material,parent:T.Object3D,p:XYZ=[0,0,0]){const o=new T.Mesh(g,mat);o.position.set(...p);parent.add(o);return o}
 function ell(parent:T.Object3D,mat:T.Material,p:XYZ,s:XYZ,small=false){const o=mesh(small?smallSphere:sphere,mat,parent,p);o.scale.set(...s);return o}
 function joint(side:number,kind:string,p:XYZ){const o=new T.Group();o.position.set(...p);body.add(o);parts.push({node:o,side,kind});return o}
 function tube(parent:T.Object3D,mat:T.Material,p:XYZ[],r:number[],n=24){return mesh(sweep(p,r,n),mat,parent)}
 function profile(parent:T.Object3D,mat:T.Material,p:[number,number][],scale:XYZ=[1,1,1]){const o=mesh(new T.LatheGeometry(p.map(q=>new T.Vector2(...q)),40),mat,parent);o.scale.set(...scale);return o}
 function plate(parent:T.Object3D,mat:T.Material,outline:XYZ[],depth=.035){const s=new T.Shape();s.moveTo(outline[0][0],outline[0][1]);for(const p of outline.slice(1))s.lineTo(p[0],p[1]);s.closePath();return mesh(new T.ExtrudeGeometry(s,{depth,bevelEnabled:true,bevelSize:.025,bevelThickness:.025,bevelSegments:2,curveSegments:8}),mat,parent)}
 function face(y:number,z:number,spacing=.33,scale=1,one=false){
 for(const side of one?[0]:[-1,1]){const eye=new T.Group();eye.position.set(side*spacing,y,z);eye.scale.setScalar(scale);body.add(eye);eyes.push(eye);
 ell(eye,deep,[0,0,-.035],[.265,.32,.125]);ell(eye,white,[0,0,.012],[.224,.273,.12]);ell(eye,trim,[0,-.018,.11],[.135,.17,.052]);ell(eye,black,[0,-.025,.145],[.084,.116,.032]);ell(eye,white,[-.043,.045,.175],[.043,.052,.021],true);ell(eye,white,[.046,-.066,.175],[.019,.023,.012],true);
 if(!one)tube(body,deep,[[side*spacing-.18,y+.33,z-.015],[side*spacing,y+.38,z+.025],[side*spacing+.18,y+.33,z-.015]],[.025,.045,.025],12);}
 }
 function smile(y:number,z:number){tube(body,black,[[-.19,y+.04,z-.025],[0,y-.07,z+.035],[.19,y+.04,z-.025]],[.021,.049,.021],16);ell(body,m(0xff8993),[0,y-.055,z+.07],[.085,.027,.014],true)}
 function feet(){for(const side of [-1,1]){const leg=joint(side,'leg',[side*.33,-.61,0]);tube(leg,skin,[[0,.06,0],[0,-.18,.02],[0,-.28,.2]],[.18,.18,.19]);ell(leg,deep,[0,-.31,.22],[.24,.15,.31]);ell(leg,trim,[0,-.28,.34],[.19,.1,.15]);}}
 function sparks(count:number){for(let i=0;i<count;i++)particles.push(mesh(new T.OctahedronGeometry(1,0),light,root));}
 if(id==='blob'){
  profile(body,new T.MeshPhysicalMaterial({color:primary,roughness:.3,clearcoat:.65,clearcoatRoughness:.25}),[[0,-.77],[.32,-.76],[.58,-.64],[.77,-.42],[.82,-.12],[.76,.28],[.57,.61],[.30,.76],[0,.8]],[1,1,.81]);
  ell(body,trim,[0,-.31,.53],[.51,.37,.18]);face(.19,.58,.31);smile(-.24,.72);
  for(const side of [-1,1]){const arm=joint(side,'arm',[side*.65,-.04,0]);tube(arm,skin,[[0,0,0],[side*.22,-.13,.02],[side*.31,-.37,.12],[side*.26,-.45,.18]],[.17,.19,.17,.04]);ell(body,m(0xffb28d),[side*.52,-.09,.54],[.1,.055,.035],true)}
  feet();tube(body,deep,[[0,.73,0],[.03,.91,0],[.15,1.04,.02],[.24,1.05,.06]],[.1,.085,.06,.004]);ell(body,trim,[.15,.87,0],[.15,.06,.08]);
 }else if(id==='robot'){
  const metal=m(primary,.3,.48);mesh(new RoundedBoxGeometry(1.32,1.23,.93,4,.18),metal,body,[0,-.12,0]);
  mesh(new RoundedBoxGeometry(1.48,.76,1.03,4,.17),deep,body,[0,.45,0]);mesh(new RoundedBoxGeometry(1.23,.52,.1,3,.12),m(0x152c43,.2),body,[0,.45,.52]);face(.45,.57,.32,.72);
  mesh(new RoundedBoxGeometry(.72,.35,.12,3,.08),deep,body,[0,-.27,.49]);
  for(let i=0;i<3;i++)ell(body,[light,m(0xffba57,.4,0,.5),m(0x90ff80,.4,0,.5)][i],[-.2+i*.2,-.27,.57],[.067,.067,.038],true);
  for(const side of [-1,1]){const arm=joint(side,'arm',[side*.69,-.02,0]);ell(arm,gold,[0,0,0],[.17,.17,.17]);tube(arm,metal,[[0,0,0],[side*.19,-.17,0],[side*.27,-.33,.07]],[.11,.15,.13]);mesh(new RoundedBoxGeometry(.33,.29,.34,3,.08),trim,arm,[side*.27,-.38,.07]);ell(body,deep,[side*.74,.44,0],[.11,.23,.23]);ell(body,trim,[side*.81,.44,0],[.08,.13,.13]);}
  feet();tube(body,gold,[[0,.8,0],[.04,1,0],[.18,1.13,0]],[.055,.047,.03]);ell(body,light,[.18,1.15,0],[.105,.105,.105]);
 }else if(id==='phoenix'){
  profile(body,skin,[[0,-.69],[.28,-.65],[.49,-.46],[.54,-.12],[.43,.24],[.32,.56],[.25,.74],[0,.86]],[1,1,.85]);
  ell(body,trim,[0,-.18,.38],[.35,.47,.19]);ell(body,skin,[0,.54,.04],[.51,.46,.43]);face(.59,.4,.23,.78);
  const beak=mesh(new T.ConeGeometry(.19,.32,20),gold,body,[0,.34,.54]);beak.rotation.x=Math.PI/2;
  for(const side of [-1,1]){const wing=joint(side,'arm',[side*.43,.13,-.06]);
   for(let j=0;j<6;j++){const x=.25+j*.11,y=.21-j*.16;const feather=profile(wing,j<2?trim:skin,[[0,0],[.11,.06],[.15,.25],[.13,.55],[.07,.8],[0,1.03]],[1,1,.4]);feather.position.set(side*x,y,-j*.028);feather.rotation.z=-side*(.86+j*.18);}
   tube(wing,gold,[[0,0,.07],[side*.32,.15,.09],[side*.7,.44,.08]],[.045,.055,.008]);
   tube(body,gold,[[side*.12,.84,0],[side*.23,1.08,-.06],[side*.1,1.35,-.18]],[.11,.075,.005]);
   const leg=joint(side,'leg',[side*.2,-.55,.02]);tube(leg,gold,[[0,0,0],[0,-.24,.04],[0,-.27,.24]],[.065,.065,.04]);for(let j=-1;j<=1;j++)tube(leg,gold,[[0,-.27,.18],[j*.1,-.3,.31],[j*.13,-.27,.4]],[.045,.035,.004],10);
  }
  const tail=joint(1,'tail',[0,-.44,-.28]);for(let i=-2;i<=2;i++)tube(tail,i%2?trim:skin,[[0,0,0],[i*.15,-.26,-.37],[i*.28,-.54,-.76],[i*.35,-.26,-1.2]],[.13,.16,.11,.003]);
  mesh(new T.OctahedronGeometry(.16),light,body,[0,-.06,.59]);sparks(18);
 }else if(id==='dragon'){
  profile(body,skin,[[0,-.72],[.32,-.68],[.54,-.5],[.58,-.12],[.46,.2],[.35,.49],[0,.7]],[1,1,.87]);
  ell(body,trim,[0,-.24,.41],[.35,.43,.17]);ell(body,skin,[0,.55,.13],[.55,.43,.46]);ell(body,deep,[0,.34,.48],[.4,.23,.32]);face(.62,.49,.26,.84);smile(.29,.76);
  for(const side of [-1,1]){ell(body,black,[side*.15,.39,.76],[.055,.035,.018],true);tube(body,gold,[[side*.33,.83,.03],[side*.49,1.05,-.08],[side*.44,1.32,-.22],[side*.31,1.46,-.29]],[.12,.1,.055,.003]);
   const wing=joint(side,'arm',[side*.45,.15,-.28]);const outline:XYZ[]=[[0,0,0],[side*.43,.55,0],[side*1.15,.73,0],[side*1.03,.26,0],[side*1.17,-.09,0],[side*.72,-.02,0],[side*.57,-.39,0],[side*.28,-.14,0]];
   plate(wing,m(0x6951a7,.62),outline);for(const pt of [outline[2],outline[4],outline[6]])tube(wing,trim,[[0,0,.065],[pt[0]*.53,pt[1]*.65,.065],[pt[0],pt[1],.065]],[.085,.045,.009],16);
   const paw=joint(side,'leg',[side*.32,-.56,.06]);ell(paw,skin,[0,-.16,.1],[.22,.25,.24]);ell(paw,deep,[0,-.32,.23],[.24,.13,.29]);for(let j=-1;j<=1;j++)mesh(new T.ConeGeometry(.044,.14,10),gold,paw,[j*.12,-.27,.45]).rotation.x=Math.PI/2;
  }
  const tail=joint(1,'tail',[0,-.43,-.3]);tube(tail,skin,[[0,0,0],[.16,-.24,-.35],[.4,-.22,-.74],[.56,.04,-1.03],[.4,.36,-1.22]],[.22,.19,.13,.075,.008],36);
  for(let i=0;i<5;i++){const y=.62-i*.22;const spike=mesh(new T.ConeGeometry(.12,.28,12),trim,body,[0,y,-.43]);spike.rotation.x=-.9;}
  for(let i=0;i<4;i++)mesh(new T.OctahedronGeometry(.085),light,body,[(i%2?1:-1)*(.16+Math.floor(i/2)*.09),-.18-Math.floor(i/2)*.24,.58]);sparks(20);
 }else{
  const orb=m(primary,.24,.28,.15);ell(body,orb,[0,0,0],[.81,.84,.72]);face(.08,.65,0,1.66,true);
  for(let i=0;i<9;i++){const a=i*2*Math.PI/9;const crystal=mesh(new T.OctahedronGeometry(.16),i%2?trim:light,body,[Math.sin(a)*.78,Math.cos(a)*.79,0]);crystal.scale.y=1.7;crystal.rotation.z=-a;}
  for(let i=0;i<2;i++){const ring=mesh(new T.TorusGeometry(1.12+i*.17,.027,8,64),i?trim:gold,root);ring.rotation.x=1.1+i*.5;ring.rotation.y=.3+i*.75;parts.push({node:ring,side:i?1:-1,kind:'orbit'});}
  for(let i=0;i<3;i++){const p=joint(1,'planet',[0,0,0]);p.rotation.y=i*2.094;ell(p,i===0?trim:light,[1.3,0,0],[.12,.12,.12],true);}
  for(let i=0;i<18;i++){const a=i*2.399, y=1-2*(i+.5)/18;const rad=Math.sqrt(1-y*y);ell(body,i%3?light:white,[rad*Math.cos(a)*.81,y*.84,rad*Math.sin(a)*.72],[.022,.022,.022],true);}
  sparks(24);
 }
 return {root,body,parts,eyes,particles};
}
