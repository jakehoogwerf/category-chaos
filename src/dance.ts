import type {ArtRig} from './critterArt3d';
// Choreography uses a four/eight-beat phrase, with distinct silhouettes and readable poses.
// All motion is cosmetic; the authoritative clock and answer flow are independent.
export const danceNames:Record<string,string>={blob:'The Jelly Jive',mush:'The Fungi Shuffle',robot:'The Glitch Hop',bat:'The Midnight Flap',kraken:'The Eight-Leg Disco',shark:'The Fin Wiggle',golem:'The Rocky Stomp',phoenix:'The Flame Fan',lion:'The Royal Boogie',void:'The Gravity Groove',dragon:'The Eclipse Twist',duck:'The Quack Attack',ghost:'The Boo Bounce',cactus:'The Prickle Polka'};
export const danceLines:Record<string,string[]>={blob:['Wiggle level: unreasonable.','No bones. No problems.','Jelly legs activated.'],mush:['A real fungi.','Spore power!','Not enough room on the mushroom.'],robot:['ERROR: TOO MUCH GROOVE','Rebooting dance.exe…','100% certified beep boop.'],duck:['Quack first, questions later.','Waddle mode engaged.','Absolutely no bread required.'],ghost:['Boo! Did I scare the beat?','Zero gravity, maximum groove.','Spooktacular footwork.'],cactus:['Can’t touch this.','Prickly but polite.','Desert disco!']};
const pi=Math.PI, sin=Math.sin, cos=Math.cos;
const smooth=(x:number)=>{const a=Math.max(0,Math.min(1,x));return a*a*(3-2*a)};
export function poseDance(rig:ArtRig,id:string,beat:number,urgent:boolean,mood:string,variant='signature'){
 const {root,body,parts}=rig,t=beat*2*pi,bar=((beat%8)+8)%8,w=sin(t/2),step=sin(t),hop=Math.max(0,sin(t)),twist=smooth((bar-6)/1.65)*2*pi;
 root.position.set(.10*w,.08+.13*hop,0);root.rotation.set(0,.22*w,0);body.rotation.set(0,0,.13*w);body.scale.set(1,1,1);
 let arms=.55,legs=.45;
 switch(id){
 case 'blob': {const squash=cos(t);root.position.set(.22*w,.10+.26*hop,0);body.scale.set(1+.22*squash,1-.24*squash,1+.15*squash);body.rotation.z=.24*w;root.rotation.y=.28*w+twist;arms=.95;break}
 case 'mush':root.position.set(.24*sin(t/2),.10+.24*Math.pow(hop,2),0);body.rotation.z=.32*w;root.rotation.y=.32*sin(t/2)+twist;arms=.8;legs=.75;break;
 case 'robot': {const pose=Math.sign(sin(t/2));root.position.set(.12*pose,.06+.15*Math.pow(hop,4),0);root.rotation.y=.45*pose;body.rotation.z=.16*Math.sign(step);body.rotation.x=.08*Math.sign(cos(t));arms=1.1;legs=.7;break}
 case 'duck':root.position.set(.24*w,.13+.18*hop,0);body.rotation.z=.24*sin(t);root.rotation.y=.55*w+twist;arms=1;legs=.8;break;
 case 'ghost':root.position.set(.24*sin(t/4),.34+.23*sin(t/2),0);body.scale.set(1+.10*w,1-.12*w,1+.08*w);root.rotation.y=.42*w+twist;arms=.8;break;
 case 'cactus':root.position.set(.23*w,.08+.23*hop,0);body.rotation.z=.25*w;root.rotation.y=.36*sin(t/2);arms=1;legs=.65;break;
 case 'bat':root.position.y=.33+.24*sin(t/2);arms=.85;break;
 case 'kraken':root.rotation.y=.45*w;arms=.9;break;
 case 'shark':root.rotation.y=.65*w;body.rotation.z=.25*step;break;
 case 'golem':root.position.y=.03+.12*Math.pow(hop,5);body.rotation.z=.18*Math.sign(w);arms=.75;break;
 case 'lion':root.position.y=.12+.28*hop;root.rotation.y=.5*w+twist;arms=.9;break;
 case 'phoenix':root.position.y=.38+.25*hop;root.rotation.y=.5*w;arms=1;break;
 case 'dragon':root.position.y=.35+.25*sin(t/2);root.rotation.y=.5*sin(t/2);arms=.8;break;
 case 'void':root.position.y=.38+.15*sin(t/4);root.rotation.y=beat*.6;break;
 }
 // Purchasable moves are alternate flourishes, not gameplay modifiers.
 if(variant==='spin'){root.rotation.y+=twist;root.position.y+=.12*hop}
 if(variant==='stomp'){root.position.y+=.17*Math.pow(hop,4);body.rotation.z+=.13*Math.sign(step)}
 if(variant==='disco'){body.rotation.z+=.12*step;arms+=.3}
 for(const p of parts){
  if(p.kind==='orbit'){p.node.rotation.z=beat*.55;continue}
  if(p.kind==='planet'){if(p.node.userData.danceBase===undefined)p.node.userData.danceBase=p.node.rotation.y;p.node.rotation.y=Number(p.node.userData.danceBase)+beat*.35;continue}
  if(p.kind==='cap'){p.node.rotation.z=.12*sin(t);p.node.scale.y=1+.055*cos(t);continue}
  if(p.kind==='tail'){p.node.rotation.y=.55*sin(t/2);continue}
  if(p.kind==='arm'){const a=id==='robot'?Math.sign(sin(t/2+p.side*pi/2)):sin(t/2+p.side*pi/2);p.node.rotation.z=p.side*(.35+arms*a);if(id==='robot')p.node.rotation.x=.45*Math.sign(sin(t+p.side));continue}
  if(p.kind==='leg'){p.node.rotation.x=legs*sin(t/2+p.side*pi/2);continue}
  p.node.rotation.z=.4*sin(t/2+p.side);
 }
 if(mood==='saved'||mood==='celebrate'){root.position.y+=.22*hop;for(const p of parts)if(p.kind==='arm')p.node.rotation.z=p.side*1.65}
 if(mood==='thinking'){root.position.y*=.5;root.position.x*=.5;body.rotation.z*=.4}
 if(urgent){body.rotation.z*=1.15}
}
