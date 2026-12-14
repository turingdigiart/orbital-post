import {T,V,Q,PI,TAU,group,mesh,box,tube,torus,metal,glowing,col,flatMerge,shader,flare,fill,beam,cos,sin,clamp,mix,smooth,noiseFn,noise} from './lib.js'
import {BIOMES,gateCount} from './path.js'
const plate=metal(0x42556a,.34,.81),black=metal(0x101922,.49,.72),slate=metal(0x9aacae,.54,.74),ceramic=metal(0xd7dfdd,.29,.55),rust=metal(0xe14a17,.47,.41)
const warm=glowing(0xff9b32,3.3),bright=glowing(0xe6ffff,3.4)
const rim=glowing(0x4df7ff,3.1),link=glowing(0x45ecff,2.4)
const slots=glowing(0x34d8ff,1.9),centerLight=glowing(0xffe79b,4.3)
function gateBody(supergate){
 const hoop=group()
 torus(hoop,black,0,0,0,10.707,.452,96,8);
 torus(hoop,slate,0,0,-.29,10.558,.143,96,6);
 torus(hoop,rim,0,0,.165,10.09,.105,128,6);
 torus(hoop,bright,0,0,.171,10.044,.036,128,4);
 torus(hoop,plate,0,0,-1.065,10.651,.249,88,7);
 torus(hoop,slots,0,0,-1.234,10.336,.066,96,4);
 torus(hoop,plate,0,0,.212,11.133,.112,96,5)
 for(let j=0;j<12;j++){
   let a=j*PI/6;
   const arc=torus(hoop,j%3===0?ceramic:slate,0,0,.056,10.794,.389,9,6,.409);arc.rotation.z=a+.057;
   const trim=torus(hoop,slots,0,0,.481,10.752,.072,12,4,.36);trim.rotation.z=a+.083;
   const glow=torus(hoop,bright,0,0,.494,10.81,.046,4,3,.069);glow.rotation.z=a+.089;
   const seg=group(hoop);seg.rotation.z=a;
   box(seg,black,10.899,0,-.31,1.29,.945,2.19);
   box(seg,j%2?rust:ceramic,10.826,0,.27,1.307,.73,.585);
   box(seg,slate,11.561,0,-.32,.168,.465,1.664);
   box(seg,warm,10.893,0,.75,.42,.17,.08);
   for(let d of [-1,1])box(seg,plate,10.67,d*.614,-.31,.93,.136,1.81)
   if(j%3===0){
    box(seg,plate,11.932,0,-.44,1.44,1.02,2.76)
    box(seg,black,12.537,0,-.232,.32,.86,2.82)
    box(seg,rim,12.775,0,-.274,.135,.332,2.41)
    box(seg,black,11.62,0,1.038,1.54,.855,.596)
    box(seg,ceramic,11.62,0,1.354,1.42,.707,.146)
    box(seg,rim,11.62,0,1.44,.712,.248,.07)
    for(let d of [-1,1]){
      box(seg,rust,11.573,d*.665,-.087,1.948,.161,1.994,0,0,d*.128)
      box(seg,slate,12.69,d*1.25,-.021,.54,.44,2.77,0,0,d*.24)
      box(seg,bright,12.67,d*1.26,1.4,.227,.123,.088)
      beam(seg,plate,V(11.1,d*2,0),V(12.671,d*1.24,0),.157)
    }
    if(supergate){
     for(let sign of [-1,1]){
      box(seg,black,12.781,sign*2,-.734,1.27,2.8,2.152,0,0,sign*.1)
      box(seg,warm,12.731,sign*2,.52,.198,2.11,.144,0,0,sign*.1)
     }
    }
   }
 }
 return flatMerge(hoop)
}
function rotor(supergate){
 let g=group()
 for(let i=0;i<6;i++){
  const a=i*TAU/6;
  const arc=torus(g,plate,0,0,-.64,11.811,.154,13,6,.796);arc.rotation.z=a;
  const light=torus(g,link,0,0,-.57,11.985,.071,13,5,.764);light.rotation.z=a+.016;
  const r=group(g);r.rotation.z=a+.05;
  box(r,slate,11.82,0,-.62,.675,.218,.49);
  box(r,bright,11.824,0,-.277,.666,.23,.165);
  for(let j=0;j<4;j++){
    const q=a+j*.212-.21;
    const len=j===1?.576:.226;box(g,link,cos(q)*9.587,sin(q)*9.587,.51,len,.067,.071,0,0,q);
  }
 }
 if(supergate)torus(g,centerLight,0,0,-.68,13.377,.078,106,4);
 return flatMerge(g)
}
const fluxMat=shader(`
 varying vec2 xy;
 void main(){xy=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
`,`
 varying vec2 xy;uniform float t;uniform vec3 tint;
 void main(){
  float r=length(xy)*.1;float a=atan(xy.y,xy.x);
  float tier=pow(max(0.,.5+.5*sin(r*47.+t*9.+sin(a*6.-t)*.71)),6.);
  float drop=exp(-abs(r-1.)*7.8);
  float k=drop*(.38+tier*.28)+.084*(1.-smoothstep(.51,1.,r));
  float q=pow(max(.0,cos(3.*a+t*1.76)),15.)*exp(-abs(r-.987)*22.);
  gl_FragColor=vec4(tint*(k+.9*q),.8);
 }`,{t:0,tint:col(0x3dfaff)},{depthWrite:false,transparent:true,blending:T.AdditiveBlending,side:T.DoubleSide})
fluxMat.forceSinglePass=true
function pickupBody(){
 const g=group(),gold=metal(0xfc8b14,.19,.8);
 let ring=torus(g,warm,0,0,0,2.6,.114,4,6);ring.rotation.z=.005;
 let ring2=torus(g,gold,0,0,0,2.87,.126,4,5);ring2.rotation.z=.005;
 const mail=group(g);
 box(mail,centerLight,0,0,0,2.274,1.431,.302);
 for(let d of [-1,1]){
   for(let s of [-1,1])beam(mail,rust,V(0,-.11,.184*d),V(1.11*s,.549,.184*d),.095,5);
   box(g,whiteG,0,d*2.61,0,.354,.36,.27,0,0,PI/4)
 }
 return flatMerge(g)
}
const whiteG=glowing(0xffd050,2.74)
export function makeGates(scene){
 const groupMain=group(scene)
 const body=gateBody(false),last=gateBody(true),rot=rotor(false),rotL=rotor(true),mini=pickupBody();
 const bundle=fill(gateCount,j=>{
  const final=j===gateCount-1;
  const hub=group(groupMain),hull=group(hub),base=(final?last:body).clone(),outer=(final?rotL:rot).clone()
  hull.add(base,outer)
  const disk=mesh(hull,new T.CircleGeometry(13.35,99),fluxMat)
  const blinks=fill(4,k=>flare(hull,0x6bf3ff,3.95,V(11.684*cos(k*PI/2),11.684*sin(k*PI/2),1.73),.87))
  const grab=group(groupMain),part=mini.clone();grab.add(part);
  const shine=flare(grab,0xffad36,7,V(0,0,.36),.78)
  return {hub,hull,base,outer,disk,blinks,grab,part,shine}
 })
 let current;
 function set(path){
  current=path
  const tint=col(path.spec.accent)
  rim.color.copy(tint).multiplyScalar(3.1);link.color.copy(tint).multiplyScalar(2.6);slots.color.copy(tint).multiplyScalar(1.95);fluxMat.uniforms.tint.value.copy(tint);
  for(const [j,e] of bundle.entries()){
   const gate=path.gates[j],packet=path.cargo[j]
   e.hub.position.copy(gate.pos);e.hub.quaternion.copy(gate.rot);e.hub.scale.setScalar(gate.r/10)
   for(let light of e.blinks)light.material.color.copy(tint);
   e.grab.position.copy(packet.pos);e.grab.quaternion.copy(packet.rot);
  }
 }
 const projected=V()
 function update(t,s,orbit=false,cam=null,lock=null){
  fluxMat.uniforms.t.value=t
  for(const [j,e] of bundle.entries()){
   const g=current.gates[j],c=current.cargo[j],near=g.s-s,dc=c.s-s
   e.hub.visible=near<(orbit?965:613)&&near>(orbit?-830:-40)
   if(e.hub.visible){
    if(current.moving)e.hub.position.copy(g.pos)
    e.outer.rotation.z=-t*.377+j;e.hull.rotation.z=.15*t*((j%2)?1:-1)+j*.25;
    e.blinks.forEach((p,k)=>p.material.opacity=.77+sin(t*5+k)*.21)
    let scl=g.r/10*smooth(640,474,near);
    e.hub.scale.setScalar(orbit?g.r/10:Math.max(.01,scl))
    e.outer.visible=near<311;e.disk.visible=near<420
   }
   e.grab.visible=!c.taken&&dc<353&&dc>(cam?-9:-32)
   if(e.grab.visible){
    // Let uncollected mail recede before it reaches the camera. This is
    // a local mesh scale; the corridor-space pickup radius stays unchanged.
    const distance=cam?cam.position.distanceTo(c.pos):100
    let scale=cam?smooth(-9,1,dc)*mix(.08,1,smooth(3,23,distance)):1
    if(lock&&dc>0&&distance<140){
     projected.copy(c.pos).project(cam)
     const gap=Math.hypot((projected.x-lock.x)*cam.aspect,projected.y-lock.y)
     scale*=mix(.18,1,smooth(.04,.31,gap))
    }
    e.grab.scale.setScalar(scale)
    e.grab.position.copy(c.pos);e.grab.position.y+=.37*sin(t*2.2+j)
    e.part.rotation.y=.48*sin(2.21*t+j);e.part.rotation.z=.23*sin(t*1.54+j);
    e.shine.material.opacity=.66+.34*sin(3*t)
   }
  }
 }
 return {set,update,group:groupMain}
}
