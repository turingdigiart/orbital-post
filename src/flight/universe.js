import {T,V,PI,TAU,col,group,mesh,shader,clamp,mix,sin,cos} from './lib.js'
import {makeWell} from './well.js'
import {newPlanet,volume,sphereVert,backgroundFrag,backgroundStars,sunDisc} from './cosmos.js'
export function makeUniverse(scene){
 const far=group(scene),fixed=group(scene),starParent=group(fixed);
 const sky=mesh(fixed,new T.SphereGeometry(13200,42,32),shader(sphereVert,backgroundFrag,{
   field:volume,lamp:V(),ink:col(0x0b192f),blue:col(0x4d8fae),flame:col(0xa07ea6),epoch:0
 },{depthWrite:false,side:T.BackSide}));sky.renderOrder=-50;
 const stars=backgroundStars(starParent)
 const golden=group(far),frost=group(far),voidHub=group(far),sets=[golden,frost,voidHub];
 let a=V(.79,.52,.23).normalize(),b=V(-.86,.33,.12).normalize(),d=V(.16,.14,-1.).normalize()
 const orbs=[
   [newPlanet(golden,0,1127,V(-1182,-440,-2170),.396,-.19,a,col(0xffb770),true),
    newPlanet(golden,2,137,V(1447,-208,-2720),-.33,.026,a,col(0x7dacdf),false),
    newPlanet(golden,2,57,V(384,861,-2320),.34,.31,a,col(0xaaafa9),false)],
   [newPlanet(frost,1,1460,V(1180,-755,-2510),-.225,.042,b,col(0x58d0ff),false),
    newPlanet(frost,2,384,V(-1533,674,-2710),-.55,.13,b,col(0x54c5fc),false)],
   [newPlanet(voidHub,3,476,V(-1852,-859,-2694),.83,.24,d,col(0xff4845),false)]
 ];
 const sunshine=[sunDisc(golden,V(2340,1250,-4400)),sunDisc(frost,V(-1427,795,-4690))];
 const lens=makeWell(voidHub,volume),palettes=[
   [0x08162a,0x46879f,0x96618c],[0x050f23,0x218c9b,0x5557d0],[0x110b20,0x72476b,0xb7445a]
 ];
 let last=-1;
 function update(stage,t,cam,h){
  fixed.position.copy(cam.position);far.position.copy(cam.position).multiplyScalar(.944);
  for(const g of sets)g.position.set(0,0,0);
  far.updateMatrixWorld(true);
  const u=sky.material.uniforms;
  if(stage!==last){
   last=stage;sets.forEach((o,j)=>o.visible=stage===j);
   u.epoch.value=stage;u.ink.value.setHex(palettes[stage][0]);u.blue.value.setHex(palettes[stage][1]);u.flame.value.setHex(palettes[stage][2]);
   u.lamp.value.copy(stage<2?sunshine[stage].light.position:lens.obj.position).normalize();
  }
  stars.uniforms.t.value=t;stars.uniforms.scale.value=Math.min(1.55,Math.max(.76,h/1050));
  orbs[stage].forEach(p=>p.update(t));
  if(stage===2)lens.update(t,cam);else sunshine[stage].update(t,cam)
 }
 return {update,sets,far}
}
