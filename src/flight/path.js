import {T,V,Q,sin,cos,PI,TAU,mix,clamp,smooth,rng,fill} from './lib.js'
export const lengthPerGate=166,first=165,gateCount=12,end=first+(gateCount-1)*lengthPerGate+37
export const bounds=[34,23.5],laneSpeed=81
export const BIOMES=[
 {name:'熔金星环',tag:'AMBER RINGS',color:'#73faff',small:'绕过碎石，穿越星门。',accent:0x34ecff,rock:0x926b51,dark:0x211a1b,key:0xffd5a2},
 {name:'冰海天桥',tag:'ICE ARCADES',color:'#a6ffca',small:'在天桥下收集流动的金色信标。',accent:0x54ffc9,rock:0x8fcce0,dark:0x102744,key:0xbdedff},
 {name:'引力深渊',tag:'EVENT HORIZON',color:'#ffc775',small:'避开碎星，冲出吸积盘。',accent:0xff993d,rock:0x605166,dark:0x1a0e2b,key:0xff966a}
]
export function center(i,s,out=V()){
 const a=[39,50,54][i],q=.00422*s,b=.0074*s
 return out.set(
   a*(1-cos(q))+(i===1?-1:1)*12.5*(sin(b)-b*.18)+9*(1-cos(.0119*s)),
   (16+i*4)*sin(q*1.47)-12*sin(b*.72)+8.4*(1-cos(b*1.4)),
   -s
 )
}
export function basis(i,s,out=Q()){
 const f=center(i,s+1).sub(center(i,s-1)).normalize(),right=f.clone().cross(V(0,1,0)).normalize(),up=right.clone().cross(f)
 return out.setFromRotationMatrix(new T.Matrix4().makeBasis(right,up,f.negate()))
}
export function coord(i,s,x=0,y=0,out=V()){
 const c=center(i,s);return out.set(x,y,0).applyQuaternion(basis(i,s)).add(c)
}
export function createPath(i,mission=null){
 const rand=rng(715+i*32197+(mission?4057+(mission.seed||0):0)),spec=mission?{...BIOMES[i],...mission}:BIOMES[i]
 const gates=fill(gateCount,j=>{
   const z=first+j*lengthPerGate,amp=clamp(j/2+.12)*(.93+i*.125);
   const x=j?Math.round((sin(j*1.725+i*.27)*12+sin(j*.53)*2.8)*amp*10)/10:0;
   const y=j?Math.round((cos(j*1.31+i)*8+sin(j*2.31+.23)*3.34)*amp*10)/10:0;
   if(mission){
     const [u,v]=mission.line[j]
     return {id:j,s:z,x:u,y:v,r:mission.radius+(j===11?2:0),pos:coord(i,z,u,v),rot:basis(i,z),passed:false,got:false}
   }
   return {id:j,s:z,x,y,r:(j===gateCount-1?13.6:j<2?11.85:10.9)-i*.79,pos:coord(i,z,x,y),rot:basis(i,z),passed:false,got:false}
 })
 function guide(s,out=V()){
  let j=(s-first)/lengthPerGate,n=Math.floor(j),f=j-n;
  const at=k=>gates[clamp(k,0,gateCount-1)];
  let p=at(n-1),a=at(n),b=at(n+1),c=at(n+2)
  const cubic=(x0,x1,x2,x3)=>x1+.5*f*((x2-x0)+f*((2*x0-5*x1+4*x2-x3)+f*(3*(x1-x2)+x3-x0)))
  return out.set(cubic(p.x,a.x,b.x,c.x),cubic(p.y,a.y,b.y,c.y),0)
 }
 const cargo=[],hazards=[];
 for(let j=0;j<gateCount;j++){
   const gate=gates[j],s=gate.s-84,ideal=guide(s)
   let sign=rand()>.5?1:-1;
   let cx=ideal.x+(j%3===0?0:sign*(2.5+i*1.41)),cy=ideal.y+(j%3===0?0:sin(j*3.1+i+.58)*(3.85+i));
   const supply=mission?.task==='collect'
   if(supply){cx=gate.x;cy=gate.y}
   cargo.push({s,x:cx,y:cy,r:supply?9.4:4.55,pos:coord(i,s,cx,cy),taken:false,passed:false,rot:basis(i,s)})
   if(!j||mission&&j%2===0)continue;
   let count=j%2===1?2:1;if(i===2)count++;
   for(let k=0;k<count;k++){
     const t=s+rand()*65-32,r=3.23+rand()*4.74,target=guide(t),az=rand()*TAU;
     let azimuth=az;
     for(let trials=0;trials<17;trials++){
      const len=r+7.2+rand()*7.3;
      const x=target.x+cos(azimuth)*len,y=target.y+sin(azimuth)*len;
      if(i===1&&j===1&&y>4){azimuth+=2.4;continue}
      const away=Math.hypot(x-cx,y-cy);
      if(away>r+6&&Math.abs(x)<34&&Math.abs(y)<24&&hazards.every(h=>Math.hypot(x-h.x,y-h.y,t-h.s)>r+h.r+3)){
        hazards.push({id:hazards.length,s:t,x,y,pos:coord(i,t,x,y),r,passed:false,twist:rand()-.5});break
      }
      azimuth+=2.4;
     }
   }
 }
 return {i,spec,gates,guide,cargo,hazards}
}
export const routes=BIOMES.map((_,i)=>createPath(i))
export const deadlines=[19.5,18.8,18]
// On the express route every gate follows a different orbit in its own entrance plane.
// Store the two unit vectors once so the physics and the rendering use the very same transforms.
export const express=routes.map((r,i)=>({
 ...r,moving:true,
 gates:r.gates.map((g,j)=>({...g,pos:g.pos.clone(),home:g.pos,cx:g.x,cy:g.y,
  axisX:V(1,0,0).applyQuaternion(g.rot),axisY:V(0,1,0).applyQuaternion(g.rot),
  r:g.r*(j===0?.94:.842),
  ax:j===0?2.41:4.9+i*1.14+sin(j*1.34)*1.29,
  ay:j===0?1.76:3.41+i*.94+cos(j*2.06)*1.03,
  omega:1.036+.238*i+.19*cos(j*1.47),phi:1.84*j+.26*i,
  style:i
 }))
}))
export function orbitAt(g,time,out){
 const q=g.phi+time*g.omega
 out.x=g.cx+g.ax*sin(q)
 out.y=g.cy+g.ay*(g.style===0?cos(q):g.style===1?sin(q*2)*.9:cos(q*1.47+g.phi))
 return out
}
export function updateOrbit(path,time){
 for(const g of path.gates){
  orbitAt(g,time,g)
  g.pos.copy(g.home).addScaledVector(g.axisX,g.x-g.cx).addScaledVector(g.axisY,g.y-g.cy)
 }
}
