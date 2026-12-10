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
 if(!['blob','robot','phoenix','dragon','void','mush','bat','kraken','shark','golem','lion','duck','ghost','cactus'].includes(id))return null;
 const root=new T.Group(),body=new T.Group(),parts:ArtPart[]=[],eyes:T.Group[]=[],particles:T.Mesh[]=[];
 root.add(body);
 const palette:Record<string,[number,number,number]>={blob:[0x83db45,0xd9ff9f,0x25834b],robot:[0x247aab,0xa5e7ed,0x28374f],phoenix:[0xda3b24,0xffdb6c,0x8a222d],dragon:[0x30234f,0x9c75d9,0x17172f],void:[0x191435,0x9269ff,0x4df6e8],mush:[0xc95a68,0xf6e6cb,0x873942],bat:[0x7760b9,0xb7a2ed,0x44326e],kraken:[0x9a50c4,0xf5b0dc,0x4c285f],shark:[0x538eb6,0xc9e5e6,0x244b70],golem:[0x504652,0xffa450,0x29242c],lion:[0xd78c30,0xffdb76,0x7d471d],duck:[0xf3cb47,0xffed9f,0xa56222],ghost:[0xa5d9ef,0xe3f9ff,0x5a81b5],cactus:[0x359d6a,0xa0f4a9,0x24604d]};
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
 }else if(id==='duck'){
  const bill=m(0xf49838,.38),feather=m(0xffedac,.5);
  ell(body,skin,[0,-.33,0],[.68,.58,.65]);ell(body,feather,[0,-.36,.40],[.47,.4,.28]);ell(body,skin,[0,.43,.16],[.56,.54,.48]);
  face(.48,.55,.25,.76);ell(body,bill,[0,.16,.66],[.32,.135,.33]);tube(body,deep,[[-.22,.13,.78],[0,.10,.94],[.22,.13,.78]],[.012,.018,.012],12);
  for(const side of [-1,1]){const wing=joint(side,'arm',[side*.53,-.2,0]);ell(wing,trim,[side*.12,-.04,-.03],[.25,.36,.46]);for(let j=0;j<3;j++)ell(wing,feather,[side*.2,-.14-j*.10,.05-j*.10],[.13,.13,.23],true);const leg=joint(side,'leg',[side*.29,-.73,.08]);ell(leg,bill,[0,-.12,.17],[.25,.11,.32]);}
  const tail=joint(1,'tail',[0,-.16,-.51]);for(let i=-1;i<=1;i++)ell(tail,trim,[i*.15,.17,-.24],[.17,.3,.26]);
  // A tiny top hat and bow tie give Sir Quacksalot a recognizable silhouette.
  const hat=m(0x31233d,.36);mesh(new T.CylinderGeometry(.27,.27,.055,24),hat,body,[.17,.95,.05]);mesh(new T.CylinderGeometry(.17,.2,.29,24),hat,body,[.17,1.11,.05]);mesh(new T.CylinderGeometry(.185,.19,.065,24),gold,body,[.17,1.02,.05]);
  for(const side of [-1,1]){const bow=mesh(new T.ConeGeometry(.14,.2,12),m(0xb52f64),body,[side*.1,-.15,.59]);bow.rotation.z=side*Math.PI/2}
  ell(body,gold,[0,-.15,.63],[.07,.07,.045],true);
 }else if(id==='ghost'){
  const sheet=new T.MeshPhysicalMaterial({color:primary,roughness:.33,clearcoat:.25,emissive:0x4179b0,emissiveIntensity:.18});
  profile(body,sheet,[[0,-.56],[.52,-.66],[.73,-.55],[.77,-.14],[.65,.39],[.46,.66],[.23,.82],[0,.87]],[1,1,.86]);
  for(let i=0;i<8;i++){const a=i*Math.PI/4;const hem=joint(i%2?1:-1,'tentacle',[Math.cos(a)*.55,-.48,Math.sin(a)*.46]);ell(hem,sheet,[0,-.09,0],[.25,.23,.24]);}
  face(.21,.55,.29,.9);smile(-.19,.63);
  for(const side of [-1,1]){const arm=joint(side,'arm',[side*.59,-.02,0]);tube(arm,sheet,[[0,0,0],[side*.24,.1,0],[side*.38,.24,.09]],[.18,.14,.045]);ell(body,m(0xf59bc8),[side*.48,-.07,.51],[.085,.04,.022],true);}
  const curl=joint(1,'tail',[0,.74,-.02]);tube(curl,sheet,[[0,0,0],[.05,.21,0],[.24,.32,-.04],[.38,.22,-.08]],[.18,.13,.08,.005]);sparks(8);
 }else if(id==='cactus'){
  const clay=m(0xd77c55,.7),soil=m(0x5d3b32,.86),flower=m(0xf372b0,.4),green=m(primary,.5);
  profile(body,clay,[[0,-.82],[.43,-.82],[.53,-.7],[.65,-.28],[.7,-.23],[.7,-.12],[.55,-.11],[.52,-.23],[0,-.23]],[1,1,1]);
  ell(body,soil,[0,-.17,0],[.55,.09,.55]);profile(body,green,[[0,-.17],[.4,-.16],[.48,.08],[.48,.63],[.35,.91],[.16,1.02],[0,1.03]],[1,1,.9]);
  for(let i=0;i<8;i++){const a=i*Math.PI/4;tube(body,trim,[[Math.cos(a)*.42,-.06,Math.sin(a)*.38],[Math.cos(a)*.48,.38,Math.sin(a)*.43],[Math.cos(a)*.3,.89,Math.sin(a)*.28]],[.025,.036,.01],12)}
  face(.45,.42,.23,.72);smile(.12,.49);
  for(const side of [-1,1]){const arm=joint(side,'arm',[side*.4,.20,0]);tube(arm,green,[[0,0,0],[side*.31,.04,0],[side*.42,.28,0],[side*.4,.54,0]],[.16,.19,.17,.035]);}
  for(let i=0;i<6;i++){const a=i*Math.PI/3;const petal=ell(body,flower,[.24+Math.cos(a)*.15,1.03+Math.sin(a)*.15,.10],[.105,.14,.07],true);petal.rotation.z=-a;}ell(body,gold,[.24,1.03,.17],[.09,.09,.06],true);
  for(const side of [-1,1]){const leg=joint(side,'leg',[side*.26,-.78,0]);ell(leg,clay,[0,-.09,.12],[.23,.12,.25]);}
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
  for(let i=0;i<4;i++)mesh(new T.OctahedronGeometry(.085),light,body,[(i%2?1:-1)*(.16+Math.floor(i/2)*.09),-.18-Math.floor(i/2)*.24,.58]);
  // Crown jewel and gilded collar mark the mythic tier without covering the face.
  const jewel=mesh(new T.OctahedronGeometry(.115),light,body,[0,.97,.39]);jewel.scale.y=1.35;
  tube(body,gold,[[-.37,.12,.36],[-.23,-.05,.52],[0,-.13,.58],[.23,-.05,.52],[.37,.12,.36]],[.035,.044,.055,.044,.035],20);
  mesh(new T.OctahedronGeometry(.10),light,body,[0,-.17,.64]);
  for(const side of [-1,1]){const wing=parts.find(p=>p.kind==='arm'&&p.side===side)?.node;if(wing)for(let i=0;i<3;i++){const gem=mesh(new T.OctahedronGeometry(.055+i*.008),light,wing,[side*(.39+i*.23),.13+i*.12,.09]);gem.scale.y=1.7;gem.rotation.z=-side*.65;}}
  sparks(20);
 }else if(id==='mush'){
  const stem=m(0xf6e6cb,.72),cap=m(0xd95b68,.42),gills=m(0xa75e54,.76);
  profile(body,stem,[[0,-.76],[.34,-.74],[.51,-.52],[.47,-.22],[.32,.15],[.4,.51],[0,.65]],[1,1,.86]);
  const capRig=joint(0,'cap',[0,.55,0]);const hat=profile(capRig,cap,[[0,-.04],[.52,-.04],[.93,.02],[1.03,.16],[.96,.32],[.76,.55],[.44,.72],[0,.76]],[1,1,.82]);hat.position.y=0;
  const under=profile(capRig,gills,[[0,-.03],[.5,-.055],[.95,.02],[.99,.055]],[1,1,.82]);under.position.y=0;
  for(let i=0;i<13;i++){const a=i*2.399;const r=.26+(i%4)*.17;const spot=ell(capRig,stem,[r*Math.cos(a),.12+.62*Math.sqrt(1-r*r),r*Math.sin(a)*.82],[.1+.025*(i%3),.034,.085],true);spot.rotation.z=-.45*Math.cos(a);}
  face(.05,.4,.23,.85);smile(-.33,.48);
  for(const side of [-1,1]){const arm=joint(side,'arm',[side*.42,-.22,0]);tube(arm,stem,[[0,0,0],[side*.2,-.12,0],[side*.3,-.28,.16]],[.13,.13,.07]);}
  feet();
 }else if(id==='bat'){
  ell(body,skin,[0,-.19,0],[.48,.62,.42]);ell(body,trim,[0,-.24,.33],[.29,.37,.16]);ell(body,skin,[0,.45,.03],[.56,.47,.44]);face(.45,.42,.25,.84);smile(.12,.47);
  for(const side of [-1,1]){
   const ear=plate(body,skin,[[side*.19,.68,0],[side*.35,1.32,0],[side*.65,1.22,0],[side*.53,.63,0]],.12);ear.position.z=-.02;
   const inner=plate(body,trim,[[side*.28,.77,0],[side*.37,1.15,0],[side*.53,1.08,0],[side*.45,.76,0]],.025);inner.position.z=.13;
   const wing=joint(side,'arm',[side*.37,-.03,-.09]);
   const pts:XYZ[]=[[0,0,0],[side*.48,.59,0],[side*1.2,.37,0],[side*.93,.08,0],[side*1.03,-.28,0],[side*.67,-.16,0],[side*.53,-.52,0],[side*.28,-.21,0]];
   plate(wing,deep,pts,.035);
   for(const p of [pts[2],pts[4],pts[6]])tube(wing,skin,[[0,0,.06],[p[0]*.6,p[1]*.4+.06,.065],[p[0],p[1],.04]],[.075,.04,.007],16);
   mesh(new T.ConeGeometry(.048,.14,12),white,body,[side*.13,.04,.51]).rotation.x=Math.PI;
  }
  feet();
 }else if(id==='kraken'){
  const mantle=profile(body,new T.MeshPhysicalMaterial({color:primary,roughness:.4,clearcoat:.38}),[[0,-.56],[.36,-.54],[.58,-.35],[.65,.03],[.61,.43],[.42,.75],[.18,.87],[0,.89]],[1,1,.86]);
  mantle.rotation.z=.04;face(.2,.51,.25,.96);smile(-.2,.56);
  const sucker=m(0xffbfc9,.65),ring=m(0xe98aa9,.58);
  for(let i=0;i<8;i++){const a=i*Math.PI/4;
   const g=joint(i%2?1:-1,'tentacle',[Math.cos(a)*.36,-.43,Math.sin(a)*.28]);g.rotation.y=-a;
   tube(g,skin,[[0,0,0],[.3,-.16,0],[.65,-.4,.02],[.95,-.38,.06],[1.1,-.15,.09]],[.19,.17,.13,.08,.004],32);
   const cups=new T.InstancedMesh(new T.TorusGeometry(.072,.022,6,12),ring,5),pads=new T.InstancedMesh(smallSphere,sucker,5),dummy=new T.Object3D();g.add(cups,pads);for(let j=0;j<5;j++){const x=.21+j*.145,y=-.13-.22*Math.sin(j*.42)-.105;dummy.position.set(x,y,.08);dummy.rotation.set(Math.PI*.4,0,0);dummy.scale.setScalar(1-j*.1);dummy.updateMatrix();cups.setMatrixAt(j,dummy.matrix);dummy.position.z=.082;dummy.rotation.set(0,0,0);dummy.scale.set(.05-j*.005,.05-j*.005,.017);dummy.updateMatrix();pads.setMatrixAt(j,dummy.matrix);}cups.instanceMatrix.needsUpdate=true;pads.instanceMatrix.needsUpdate=true;
  }
  const hat=mesh(new T.CylinderGeometry(.36,.48,.19,24),deep,body,[0,.84,0]);hat.rotation.z=-.14;
  const brim=ell(body,deep,[0,.76,0],[.55,.075,.41]);brim.rotation.z=-.14;ell(body,gold,[.04,.89,.31],[.13,.11,.035]);
 }else if(id==='shark'){
  // Horizontal fusiform body: pointed tail stock and blunt muzzle.
  const hull=profile(body,skin,[[0,-1.03],[.16,-.89],[.35,-.58],[.55,-.18],[.61,.19],[.47,.57],[.23,.79],[0,.84]],[1,1,.87]);hull.rotation.x=Math.PI/2;
  ell(body,white,[0,-.27,.03],[.47,.31,.68]);ell(body,skin,[0,.04,.57],[.48,.28,.34]);
  ell(body,white,[0,-.15,.71],[.4,.16,.22]);face(.38,.80,.27,.78);smile(-.12,.91);
  for(const side of [-1,1]){const tooth=mesh(new T.ConeGeometry(.035,.085,10),white,body,[side*.12,-.12,.928]);tooth.rotation.z=Math.PI;}
  for(const side of [-1,1]){
   for(let i=0;i<3;i++)tube(body,deep,[[side*(.53-i*.04),.1-i*.12,.05],[side*(.56-i*.04),.02-i*.12,.11]],[.017,.013],8);
   const fin=joint(side,'arm',[side*.42,-.12,-.03]);plate(fin,skin,[[0,0,0],[side*.68,-.3,0],[side*.46,-.43,0],[side*.07,-.18,0]],.09);
  }
  const dorsal=plate(body,skin,[[0,0,0],[.11,.62,0],[.4,.06,0]],.11);dorsal.rotation.y=Math.PI/2;dorsal.position.set(0,.42,-.29);
  const tail=joint(1,'tail',[0,0,-.83]);const fluke=plate(tail,deep,[[0,0,0],[-.13,.53,0],[.1,.3,0],[.2,0,0],[.1,-.33,0],[-.14,-.45,0]],.07);fluke.rotation.y=Math.PI/2;
  feet();
 }else if(id==='golem'){
  const lava=m(0xff6a23,.55,0,1.4),rock=m(0x473c47,.88),ash=m(0x71616a,.9);
  const stone=new T.DodecahedronGeometry(1,0);
  mesh(stone,rock,body,[0,-.12,0]).scale.set(.78,.65,.62);
  mesh(stone,ash,body,[0,.48,.12]).scale.set(.58,.44,.51);
  const core=mesh(new T.OctahedronGeometry(.17),lava,body,[0,-.30,.56]);core.scale.y=1.25;
  const crack=m(0xff7b32,.62,0,.65);for(const side of [-1,1]){tube(body,crack,[[side*.09,-.29,.62],[side*.23,-.18,.61],[side*.32,-.23,.56],[side*.46,-.12,.47]],[.018,.025,.014,.004],12);tube(body,crack,[[side*.09,-.38,.61],[side*.23,-.47,.54],[side*.38,-.44,.43]],[.02,.018,.004],10);}
  for(let i=0;i<7;i++){const a=i*2*Math.PI/7;const slab=mesh(stone,i%2?ash:rock,body,[Math.cos(a)*.57,Math.sin(a)*.58,.25]);slab.scale.set(.27,.26,.3);slab.rotation.z=a;}
  face(.47,.63,.26,.78);smile(.15,.65);
  for(const side of [-1,1]){const arm=joint(side,'arm',[side*.64,.04,0]);mesh(stone,rock,arm,[side*.18,-.12,0]).scale.set(.34,.38,.31);mesh(stone,ash,arm,[side*.34,-.43,.09]).scale.set(.32,.31,.32);ell(arm,lava,[side*.34,-.43,.33],[.15,.075,.025]);}
  feet();sparks(18);
 }else if(id==='lion'){
  const fur=m(0xd78c30,.67),mane=m(0xb35c24,.66),bright=m(0xffd56b,.47);
  ell(body,fur,[0,-.28,0],[.49,.65,.43]);ell(body,bright,[0,-.24,.33],[.3,.4,.15]);
  for(let i=0;i<14;i++){const a=i*2*Math.PI/14;const lock=profile(body,i%3?mane:gold,[[0,0],[.17,.04],[.24,.24],[.19,.47],[.08,.7],[0,.82]],[1,1,.65]);lock.position.set(Math.sin(a)*.28,.49+Math.cos(a)*.28,-.1);lock.rotation.z=-a;}
  ell(body,fur,[0,.45,.15],[.53,.52,.43]);ell(body,bright,[0,.22,.5],[.35,.22,.2]);face(.55,.54,.24,.81);ell(body,black,[0,.28,.69],[.13,.085,.06]);smile(.09,.65);
  for(const side of [-1,1]){ell(body,fur,[side*.43,.83,0],[.19,.21,.13]);ell(body,trim,[side*.43,.84,.105],[.12,.14,.04]);const arm=joint(side,'arm',[side*.4,-.09,0]);tube(arm,fur,[[0,0,0],[side*.14,-.2,.09],[side*.23,-.38,.18]],[.15,.16,.13]);ell(arm,bright,[side*.23,-.38,.22],[.19,.15,.15]);}
  const tail=joint(1,'tail',[0,-.48,-.33]);tube(tail,fur,[[0,0,0],[.21,-.14,-.35],[.48,.03,-.64],[.54,.38,-.74]],[.09,.065,.05,.035]);ell(tail,mane,[.54,.43,-.74],[.14,.23,.13]);
  feet();const crown=mesh(new T.TorusGeometry(.29,.043,10,32),gold,body,[0,1.12,.02]);crown.rotation.x=Math.PI/2;for(let i=0;i<5;i++){const a=i*2*Math.PI/5;mesh(new T.ConeGeometry(.07,.24,8),gold,body,[Math.cos(a)*.27,1.23,Math.sin(a)*.27]);}
  sparks(18);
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
