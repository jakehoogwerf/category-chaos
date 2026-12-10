import type {ArtRig} from './critterArt3d';
// Choreography uses a four/eight-beat phrase, with distinct silhouettes and readable poses.
// All motion is cosmetic; the authoritative clock and answer flow are independent.
export const danceNames:Record<string,string>={blob:'The Jelly Jive',mush:'The Fungi Shuffle',robot:'The Glitch Hop',bat:'The Midnight Flap',kraken:'The Eight-Leg Disco',shark:'The Fin Wiggle',golem:'The Rocky Stomp',phoenix:'The Flame Fan',lion:'The Royal Boogie',void:'The Gravity Groove',dragon:'The Eclipse Twist',duck:'The Quack Attack',ghost:'The Boo Bounce',cactus:'The Prickle Polka'};
export const danceLines:Record<string,string[]>={blob:['Wiggle level: unreasonable.','No bones. No problems.','Jelly legs activated.'],mush:['A real fungi.','Spore power!','Not enough room on the mushroom.'],robot:['ERROR: TOO MUCH GROOVE','Rebooting dance.exe…','100% certified beep boop.'],duck:['Quack first, questions later.','Waddle mode engaged.','Absolutely no bread required.'],ghost:['Boo! Did I scare the beat?','Zero gravity, maximum groove.','Spooktacular footwork.'],cactus:['Can’t touch this.','Prickly but polite.','Desert disco!']};
// Twelve-beat routines: an opening move, a contrasting middle phrase and a finale.
// Positions are relative to the model's rig. Preserve the rest orientation of every joint.
const pi=Math.PI,sin=Math.sin,cos=Math.cos;
const smooth=(x:number)=>{const a=Math.max(0,Math.min(1,x));return a*a*(3-2*a)};
type Pose=[number,number,number,number,number,number,number,number,number,number];
// x, lift, yaw, lean, pitch, squash, left arm, right arm, left leg, right leg
const neutral:Pose=[0,0,0,0,0,1,0,0,0,0];
const routines:Record<string,Pose[]> = {
 blob:[
 [0,-.14,0,0,0,.73,.4,.4,0,0],
 [-.42,.28,-.35,-.4,0,1.18,1.8,.2,.7,-.2],
 [.46,.02,.42,.42,0,.85,.2,1.9,-.3,.7],
 [0,.40,0,0,-.15,1.24,1.95,1.95,.5,.5],
 [-.37,-.12,-.65,-.50,.12,.72,.25,1.6,-.2,.55],
 [.42,.08,.65,.48,0,1.06,1.6,.25,.55,-.2],
 [0,-.19,0,0,.15,.70,.2,.2,0,0],
 [0,.54,pi/2,.35,-.12,1.16,1.7,1.7,.4,.4],
 [0,.22,pi,0,0,1.06,1.2,1.2,0,0],
 [0,.34,pi*1.5,-.35,0,1.18,1.7,1.7,.4,.4],
 [0,-.15,pi*2,0,0,.76,.15,.15,0,0],
 [.20,.09,pi*2,.34,0,1.03,2.1,.55,0,.45]
 ],
 mush:[
 [0,0,0,0,0,1,.3,.3,0,0],
 [-.42,.08,-.3,-.28,0,1,1.45,.15,1.0,-.25],
 [-.18,.25,.10,.22,0,1.08,.3,1.5,-.2,.9],
 [.42,.03,.35,.3,0,.95,.2,1.6,-.35,.95],
 [.18,.25,-.12,-.22,0,1.08,1.6,.3,.95,-.25],
 [0,.04,0,0,.3,.87,1.8,1.8,0,0],
 [-.35,.34,-.85,-.25,0,1.12,1.7,.55,.8,.1],
 [0,.13,-pi/2,0,0,1,.5,1.3,.1,.8],
 [.35,.34,-pi,.25,0,1.12,.55,1.7,.1,.8],
 [0,.13,-pi*1.5,0,0,1,1.3,.5,.8,.1],
 [0,.04,-pi*2,-.35,.15,.94,1.8,.2,0,.4],
 [0,.18,-pi*2,0,0,1.05,1.5,1.5,.5,.5]
 ],
 robot:[
 [-.28,0,-.4,-.22,0,1,1.7,.1,.35,0],
 [-.28,0,-.4,-.22,0,1,1.7,.1,.35,0],
 [.26,0,.4,.22,0,1,.1,1.7,0,.35],
 [.26,0,.4,.22,0,1,.1,1.7,0,.35],
 [0,.12,0,0,-.22,1,2.1,2.1,.6,.6],
 [0,0,0,.32,.22,1,1.8,.2,.3,-.3],
 [-.48,0,-.7,-.27,0,1,.1,1.4,.7,-.2],
 [-.20,0,-.7,-.27,0,1,.1,1.4,.1,.1],
 [.48,0,.7,.27,0,1,1.4,.1,-.2,.7],
 [.20,0,.7,.27,0,1,1.4,.1,.1,.1],
 [0,.38,0,0,0,1,2.2,2.2,.65,.65],
 [0,0,0,-.25,0,1,2.0,.35,0,0]
 ],
 duck:[
 [-.38,0,-.7,-.28,0,1,1.1,.1,.85,-.4],
 [-.16,.13,-.5,.28,0,1,.1,1.1,-.4,.85],
 [.38,0,.7,.28,0,1,.1,1.1,-.4,.85],
 [.16,.13,.5,-.28,0,1,1.1,.1,.85,-.4],
 [0,0,0,0,.38,.9,.2,.2,0,0],
 [0,.4,0,0,-.25,1.1,1.8,1.8,.5,.5],
 [-.25,0,-pi/2,-.18,0,1,1,.1,.7,0],
 [0,.1,-pi,0,0,1,.1,1,0,.7],
 [.25,0,-pi*1.5,.18,0,1,1,.1,.7,0],
 [0,.12,-pi*2,0,0,1,.1,1,0,.7],
 [0,0,-pi*2,.25,.28,.91,1.4,.2,0,0],
 [0,.12,-pi*2,-.22,0,1.05,.2,1.4,0,.4]
 ],
 ghost:[
 [0,.28,0,0,0,1,.2,.2,0,0],[-.45,.55,-.5,-.45,0,1.15,.8,.2,0,0],
 [-.18,.1,-.8,.2,.3,.75,.2,.8,0,0],[.45,.55,.5,.45,0,1.15,.2,.8,0,0],
 [.18,.1,.8,-.2,.3,.75,.8,.2,0,0],[0,.5,0,0,-.2,1.2,.9,.9,0,0],
 [-.3,.35,pi/2,.45,0,1,.5,.5,0,0],[0,.62,pi,0,0,1.1,.9,.9,0,0],
 [.3,.35,pi*1.5,-.45,0,1,.5,.5,0,0],[0,.22,pi*2,0,0,.9,.2,.2,0,0],
 [0,.5,pi*2,.35,-.15,1.1,.9,.2,0,0],[0,.35,pi*2,-.35,0,1,.2,.9,0,0]
 ],
 cactus:[
 [-.25,0,-.3,-.25,0,1,.4,-.6,.2,0],[.25,.1,.3,.25,0,1,-.6,.4,0,.2],
 [-.35,.16,-.5,-.3,0,.96,.7,-.5,.3,0],[.35,.16,.5,.3,0,1.04,-.5,.7,0,.3],
 [0,-.12,0,0,0,.84,.3,.3,0,0],[0,.38,0,0,0,1.1,.75,.75,.2,.2],
 [-.2,.05,pi/2,-.3,0,1,.5,-.5,.2,0],[0,.12,pi,0,0,1,-.5,.5,0,.2],
 [.2,.05,pi*1.5,.3,0,1,.5,-.5,.2,0],[0,.12,pi*2,0,0,1,-.5,.5,0,.2],
 [0,-.08,pi*2,-.3,0,.92,.75,.1,0,0],[0,.08,pi*2,.3,0,1.05,.1,.75,0,.2]
 ]
};
function sample(id:string,beat:number):Pose{
 const b=((beat%12)+12)%12;
 const seq=routines[id];if(seq){const i=Math.floor(b),a=seq[i],next=seq[(i+1)%12];let u=smooth(b-i);if(id==='robot'&&i<10)u=smooth((b-i-.65)/.35);
 const q=a.map((v,j)=>{let n=next[j];if(j===2){while(n-v>pi)n-=2*pi;while(n-v< -pi)n+=2*pi}return v+(n-v)*u}) as Pose;return q}
 const t=beat*2*pi,w=sin(t/2),hop=Math.max(0,sin(t)),turn=smooth((b-8)/3)*2*pi;
 const p:Pose=[.34*w,.10+.24*hop,.42*w,.27*w,0,1,.85+.8*sin(t/2),.85-.8*sin(t/2),.7*w,-.7*w];
 switch(id){
 case 'bat':p[1]=.35+.27*sin(t/2);p[2]=.62*w;p[6]=p[7]=1.4*sin(t);break;
 case 'kraken':p[0]=.36*sin(t/4);p[2]=.8*sin(t/2)+turn;p[5]=1+.16*cos(t);break;
 case 'shark':p[1]=.24+.15*sin(t/2);p[2]=.95*sin(t/2)+turn;p[3]=.42*cos(t/2);p[6]=p[7]=.8*sin(t);break;
 case 'golem':p[0]=.23*Math.sign(w);p[1]=.06+.25*Math.pow(hop,5);p[3]=.25*Math.sign(w);p[6]=1.8*hop;p[7]=1.8*Math.max(0,-sin(t));break;
 case 'lion':p[2]+=turn;p[1]+=.18*hop;p[6]+= .4;p[7]+=.4;break;
 case 'phoenix':p[1]=.35+.32*sin(t/2);p[2]=.7*w+turn;p[6]=p[7]=1.2*sin(t);break;
 case 'dragon':p[1]=.35+.25*sin(t/2);p[2]=.7*w+turn;p[6]=p[7]=.95*cos(t);break;
 case 'void':p[1]=.35+.24*sin(t/4);p[2]=b*pi/3;p[3]=.37*w;break;
 default:return neutral;
 }return p;
}
export function poseDance(rig:ArtRig,id:string,beat:number,urgent:boolean,mood:string,variant='signature'){
 const {root,body,parts}=rig,t=beat*2*pi;const [x,y,yaw,lean,pitch,squash,left,right,lleg,rleg]=sample(id,beat);
 const strength=mood==='thinking'?.45:1;
 root.position.set(x*strength,y*strength,0);root.rotation.set(0,yaw,0);
 body.rotation.set(pitch*strength,0,lean*strength);body.scale.set(1+(1-squash)*.55,squash,1+(1-squash)*.40);
 if(variant==='spin')root.rotation.y+=smooth((((beat%12)+12)%12-8)/3)*2*pi;
 if(variant==='stomp')root.position.y+=.17*Math.pow(Math.max(0,sin(t)),4);
 if(variant==='disco')body.rotation.z+=.15*sin(t);
 for(const p of parts){
  if(!p.node.userData.danceRest)p.node.userData.danceRest={x:p.node.rotation.x,y:p.node.rotation.y,z:p.node.rotation.z};
  const rest=p.node.userData.danceRest;p.node.rotation.set(rest.x,rest.y,rest.z);
  if(p.kind==='orbit'){p.node.rotation.z+=beat*.65;continue}
  if(p.kind==='planet'){p.node.rotation.y+=beat*.45;continue}
  if(p.kind==='cap'){p.node.rotation.z+=.23*sin(t/2);p.node.scale.y=1+.1*cos(t);continue}
  if(p.kind==='tail'){p.node.rotation.y+=.8*sin(t/2);continue}
  if(p.kind==='arm'){let raise=p.side<0?left:right;if(mood==='saved'||mood==='celebrate')raise=1.8;p.node.rotation.z+=p.side*raise*strength; if(id==='robot')p.node.rotation.x+=.65*Math.sign(sin(t/2+p.side));continue}
  if(p.kind==='leg'){p.node.rotation.x+=(p.side<0?lleg:rleg)*strength;continue}
  p.node.rotation.z+=.65*sin(t/2+p.side+p.node.position.x*2);
 }
 if(mood==='saved'||mood==='celebrate')root.position.y+=.13*Math.max(0,sin(t));
 if(urgent)body.rotation.z*=1.1;
}
