import type {ReactNode} from 'react';
import {defaultLook,skinFilter,type Look} from './cosmetics';
import './party.css';
// Decorative accessories are local overlays, not network identity or gameplay powers.
export function CritterLook({look=defaultLook,children,active=false,realModel=false}:{look?:Look;children:ReactNode;active?:boolean;realModel?:boolean}){
 return <div className={'critter-look'+(active?' look-active':'')}><div className="look-art" style={{filter:realModel?'none':skinFilter[look.skin]||'none'}}>{children}</div>
 {!realModel&&look.accessory!=='none'&&<span aria-hidden="true" className={'look-accessory accessory-'+look.accessory}>{look.accessory==='crown'?'♛':look.accessory==='shades'?'▰ ▰':'⋈'}</span>}
 {look.effect!=='none'&&<div className={'look-effects effect-'+look.effect} aria-hidden="true">{Array.from({length:8},(_,i)=><span key={i} style={{'--i':i} as React.CSSProperties}>{look.effect==='hearts'?'♥':look.effect==='confetti'?['◆','●','▮','✧'][i%4]:'✦'}</span>)}</div>}</div>
}
