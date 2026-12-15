import {T,V,PI,TAU,mesh,group,metal,glowing,beam,tube,torus,loft,wing,box,flatMerge,sin,cos,flare,labelPlane} from './lib.js'
import {fleet} from './career.js'

const ink=metal(0x122136,.36,.69),titanium=metal(0x70849b,.3,.77),ice=metal(0xe9eddd,.38,.32),
 silver=metal(0xd5e3e7,.21,.68),glass=metal(0x063753,.16,.63,{emissive:0x005b8b,emissiveIntensity:.47}),
 cyan=glowing(0x2deaff,2.8),white=glowing(0xfff9e5,2.87),amber=glowing(0xff7722,3)

// Nose, shoulder beam, keel height, canopy position, nacelle spacing,
// nozzle elevation, diameter scale and rear station, in the same frame as OP–07.
const profiles=[
 [3.6,1.03,.61,-1.43,1.31,.03,.53,2.18],
 [2.82,1.28,.57,-1.06,1.43,.13,.6,2.85],
 [4.23,1.13,.56,-1.58,2.62,.09,.52,3.04],
 [4.61,1.44,.53,-1.69,1.92,.13,.46,2.39],
 [3.12,.89,.73,-1.01,1.11,.04,.62,2.59],
 [4.79,.99,.62,-1.9,1.4,-.05,.52,2.94],
 [5.94,.68,.41,-2.15,1.01,.13,.49,3.23],
 [3.89,1.07,.44,-1.54,1.39,.06,.54,2.22],
 [2.22,.91,.46,-.69,2.46,-.04,.6,3.45],
 [4.55,.82,.47,-1.63,.95,.02,.41,2.17],
 [5.31,.86,.55,-2.01,1.46,.03,.54,3.21],
 [3.04,.89,.59,-1.23,.82,.07,.43,2.99],
 [3.55,2.27,.82,-1.41,2.65,-.12,.73,3.19],
 [4.04,1.71,.78,-1.31,1.55,-.06,.68,2.77],
 [4.69,1.69,.91,-2.07,2.22,-.07,.57,2.61],
 [3.16,1.61,.69,-1.1,3.31,0,.71,3.47],
 [3.74,1.31,.75,-1.4,1.31,-.27,.57,3.13],
 [3.37,1.74,.86,-1.22,2.19,.14,.52,2.94]
]
const circle=(g,m,x,y,z,r,d,n=44,arc=TAU,angle=0)=>{
 const ring=torus(g,m,x,y,z,r,d,n,6,arc)
 ring.rotation.x=-PI/2;ring.rotateZ(angle)
 return ring
}
export function hull(parent,id,decal){
 const model=fleet[id],fast=model.family===1,heavy=model.family===2
 const root=group(parent),body=group(root),engines=[],wings=[],jets=[],hinges=[],rotors=[],beacons=[]
 const coat=metal(model.paint,.3,.42),rim=heavy?amber:cyan
 const [nose,w,h,cx,span,py,r,tail]=profiles[id-3]
 const prow=heavy?.7:id===4?.64:.095
 loft(body,ink,[[-nose,0,w*prow,h*.43],[cx-.59,0,w*.78,h*.79],[.21,0,w,h],[tail-.13,-.07,w*.81,h*.91],[tail+.2,-.09,w*.67,h*.57]])
 loft(body,coat,[[-nose-.045,.09,w*prow,h*.32],[cx-.5,.21,w*.81,h*.63],[.48,.24,w*.94,h*.67],[tail,.08,w*.64,h*.53]])
 // Glazing, windscreen rails, an overhead service hatch and readable identity.
 const cy=.21+h*.65,cw=Math.min(.92,w*.64),ch=heavy?.58:fast?.37:.45
 const pane=(m,dy,width)=>loft(body,m,[[cx-.94,cy-.17+dy,cw*.5*width,.09],[cx,cy+dy,cw*width,ch],[cx+.76,cy+.02+dy,cw*.97*width,ch*.9],[cx+1.16,cy+dy,cw*.79*width,.16]])
 pane(ice,-.124,1.14);pane(glass,.016,1)
 for(const s of [-1,1]){
  beam(body,ink,V(s*cw*.44,cy-.04,cx-.95),V(s*cw*.69,cy+ch+.021,cx),.036)
  beam(body,silver,V(s*cw*.69,cy+ch+.021,cx),V(s*cw*.67,cy+.28,cx+.95),.041)
  beam(body,rim,V(s*cw*.91,cy+.14,cx-.21),V(s*cw*.92,cy+.15,cx+.53),.022)
 }
 const deck=.29+h*.69
 box(body,titanium,0,deck-.067,1.06,w*1.32,.133,1.21)
 box(body,ice,0,deck,1.06,w*1.21,.14,1.01)
 // Recessed service panels and paired running lights follow the actual keel.
 for(const s of [-1,1]){
  const x=s*w
  for(let j=0;j<3;j++){
   const a=j*.11
   box(body,j===model.family?rim:ink,.554*x,deck+.083,.82+a,.061,.034,.061)
  }
  beam(body,ice,V(x*prow*.77,h*.34,-nose),V(x*.51,h*.61+.15,cx-.46),.048)
  beam(body,rim,V(x*prow*.7,h*.36,-nose-.052),V(x*(prow*.66+.08),h*.41+.035,-nose+.41),.03)
  box(body,titanium,.69*x,deck-.13,.39,.11,.14,.76)
  box(body,coat,.7*x,deck-.07,.42,.099,.081,.36)
  box(body,silver,.45*x,.056,tail+.19,.092,.22,.085)
 }
 if(heavy){
  const rad=w*.34
  for(let j=-2;j<=2;j++){
   box(body,ink,j*rad,.05,-nose-.056,.247,.27,.124)
   box(body,j===0?white:cyan,j*rad,.087,-nose-.128,.174,.074,.047)
  }
 }
 labelPlane(body,decal,w,Math.min(.45,w*.43),0,deck+.073,1.06)
 for(let k=0;k<6;k++)box(body,k?ink:rim,0,deck-.07,1.66+.096*k,w*.81,.25,.053,.16)
 for(let j=-2;j<=2;j++)box(body,j?rim:white,j*w*.19,.044,tail+.212,w*.115,.105,.07)
 if(id===3){
  // Concentric annular rail and free-running segmented collar.
  const race=group(root,0,.09,.03)
  race.scale.z=.904
  circle(body,ink,0,0,0,4.24,.325,76).scale.y=.904
  circle(body,coat,0,.166,0,4.34,.266,76).scale.y=.904
  for(let k=0;k<10;k++){
   const a=TAU*k/10
   circle(race,k%5?ice:coat,0,.316,0,4.23,.115,10,.49,a)
   circle(race,rim,0,.23,0,4.56,.039,10,.41,a)
   box(race,titanium,4.24*cos(a),.251,-4.24*sin(a),.81,.22,.28,0,a,0)
  }
  flatMerge(race);rotors.push([race,.32])
 }
 if(id===20){
  const cap=group(body,0,.34,.73)
  tube(cap,ink,0,0,0,2.26,2.04,.52,42,0)
  circle(cap,silver,0,.21,0,2.19,.11)
  const roof=mesh(cap,new T.SphereGeometry(1,28,10,0,TAU,0,PI/2),coat)
  roof.position.y=.48;roof.scale.set(2.13,1.12,2.13)
  circle(cap,ice,0,.58,0,2.11,.092)
  circle(cap,rim,0,1.37,0,1.2,.048)
  for(let j=0;j<30;j++){
   const a=TAU*j/30
   box(cap,j%5?cyan:ink,2.135*cos(a),.39,2.135*sin(a),.074,.14,.328,0,-a)
  }
  tube(cap,titanium,0,1.53,0,.62,.76,.22,24,0)
  circle(cap,rim,0,1.67,0,.41,.043)
 }
 for(const s of [-1,1]){
  const g=group(root),m=(x,y,z)=>V(x*s,y,z)
  const link=(mat,a,b,d)=>beam(g,mat,m(...a),m(...b),d,8)
  const plate=(mat,path,y=0,d=.24,slant=0,target=g)=>wing(target,mat,path.map(([x,z])=>[x*s,z]),y,d,.024,slant)
  const pod=(mat,x,y,z,dx,dy,dz,angle=0)=>box(g,mat,s*x,y,z,dx,dy,dz,0,s*angle)
  const spine=(mat,x,z1,z2,r,dy=0)=>loft(g,mat,[[z1,dy,r*.28,r*.35,x*s],[z1+(z2-z1)*.24,dy,r,r*.79,x*s],[z2-.38,dy,r*.94,r*.87,x*s],[z2,dy-.034,r*.68,r*.55,x*s]])
  const trim=(path,y=.18,mat=coat)=>plate(mat,path,y,.086)
  const vent=(x,y,z,n,dx,dz)=>{for(let k=0;k<n;k++)pod(k===0?rim:ink,x+dx*k,y,z+dz*k,.38,.081,.073,-dx)}
  const cabin=(x,z,r,d,y=.18)=>{
   spine(ink,x,z-d/2,z+d/2,r,y);spine(coat,x,z-d/2,z+d/2,r*.89,y+.14)
   for(const k of [-1,1])pod(silver,x,y+.46*r+.26,z+d*k*.27,1.83*r,r*.81,d*.08)
   pod(ice,x,y+r*.76+.13,z,r*1.09,.115,d*.4)
   pod(rim,x,y,z+d/2,.92*r,.15,.07)
  }
  const fan=(x,z,rad)=>{
   const wheel=group(g,x*s,.07,z)
   circle(wheel,ink,0,0,0,rad,.233)
   circle(wheel,coat,0,.197,0,rad,.183)
   circle(wheel,rim,0,.22,0,rad-.19,.043)
   tube(wheel,titanium,0,0,0,.34,.41,.55,20,0)
   tube(wheel,ice,0,.36,0,.22,.32,.14,16,0)
   const blades=group(root,x*s,.079,z)
   for(let j=0;j<12;j++){
    const angle=j*TAU/12
    box(blades,j%3?silver:coat,.53*rad*cos(angle),0,-.53*rad*sin(angle),rad*.75,.09,rad*.192,.42,angle)
   }
   flatMerge(blades);rotors.push([blades,s*4.7])
  }
  const fin=(x,y,z,height,depth,incline)=>{
   const hinge=group(root,s*x,y,z)
   plate(coat,[[0,-depth*.7],[height*.79,-depth*.21],[height,depth*.6],[height*.62,depth*.58],[0,depth*.38]],0,.14,0,hinge)
   plate(ice,[[height*.58,-depth*.2],[height*.71,-depth*.16],[height*.87,depth*.45],[height*.73,depth*.39]],.084,.046,0,hinge)
   beam(hinge,rim,m(height*.79,.048,-depth*.21),m(height,.048,depth*.6),.032)
   flatMerge(hinge);hinges.push([hinge,s*incline])
  }
  let tip
  switch(id){
   case 3:
    for(const a of [-1,1]){
     link(ink,[.59,.06,.74*a],[3.7,.06,1.64*a],.22)
     link(ice,[.65,.24,.8*a],[3.72,.24,1.65*a],.095)
    }
    pod(coat,3.69,.18,0,.68,.42,2.85)
    vent(3.71,.41,-.71,7,0,.19)
    tip=m(4.49,.21,0);break
   case 4:
    plate(ink,[[.4,-1.42],[1.27,-2.12],[2.25,-4.7],[3.04,-4.13],[3.63,1.39],[2.38,2.57],[.47,1.31]],0,.49)
    trim([[1.73,-2.7],[2.34,-4.76],[2.98,-4.06],[3.55,1.31],[2.68,2.16]],.294)
    spine(ice,2.49,-4.91,2.29,.49,.19);vent(2.49,.63,-.24,6,0,.19)
    fin(2.42,.34,1.39,1.25,2,.85)
    link(rim,[3.04,.31,-3.5],[3.49,.31,1.16],.034)
    tip=m(3.57,.14,1.34);break
   case 5:
    plate(ink,[[.53,-1.57],[2.83,-1.21],[5.18,1.3],[4.96,2.47],[2.51,1.41],[.55,.3]],0,.35)
    trim([[.73,-1.46],[2.79,-1.08],[4.94,1.3],[4.92,2.12],[2.47,.77],[.51,.09]],.218,ice)
    spine(coat,2.61,-2.65,3.18,.51,.193);vent(2.61,.654,-.31,5,0,.18)
    pod(ice,1.49,.46,2.42,2.47,.19,.39)
    fin(2.61,.53,2.34,1.69,2.31,1.23)
    tip=m(5.03,.11,2.18);break
   case 6:
    plate(ink,[[0,-4.16],[5.56,1.8],[4.8,3.3],[2.13,2.42],[.4,1.88]],0,.39)
    trim([[.46,-3.53],[5.49,1.83],[4.8,3.13],[3.21,2.47],[1.3,-.11]],.25)
    trim([[1.33,-2.21],[5.15,1.87],[4.93,2.21],[2.03,-.47]],.33,ice)
    for(let j=0;j<3;j++)link(titanium,[2.33+j*.37,.31,.19+j*.51],[2.66+j*.43,.31,2.29+j*.17],.027)
    link(rim,[2.68,.31,2.25],[4.81,.31,3.12],.04)
    vent(2.5,.29,.89,7,.169,.12)
    tip=m(5.38,.22,2);break
   case 7:
    for(const a of [-1,1]){
     const z=2.67*a
     link(titanium,[.35,0,.28*a],[3.57,.12,z],.42)
     link(coat,[.35,.27,.28*a],[3.54,.41,z],.26)
     cabin(3.48,z,.61,2.38)
     link(rim,[1,.44,.74*a],[3.45,.54,z],.038)
    }
    tip=m(3.53,.24,3.83);break
   case 8:
    plate(ink,[[.23,-1.47],[4.8,.92],[3.52,2.94],[.69,2.14]],.05,.38)
    trim([[.68,-1.19],[4.63,1.02],[3.43,2.77],[.91,1.88]],.276,ice)
    fin(1.42,.32,.62,2.83,4.35,1.12)
    fin(3.09,.35,1.34,1.55,2.73,.71)
    vent(2.65,.343,.92,6,0,.18);tip=m(4.79,.18,.97);break
   case 9:
    plate(ink,[[.09,-2.26],[1.46,.13],[3.46,3.43],[2.27,2.97],[.42,1.56]],.04,.27)
    trim([[.38,-1.22],[1.37,.12],[3.41,3.4],[2.1,2.47]],.23)
    spine(ice,1.1,-2.05,2.71,.31,.09);fin(.91,.41,2.41,.95,3.11,1.19)
    link(rim,[.31,.16,-4.42],[.81,.19,-.16],.025);tip=m(3.42,.16,3.36);break
   case 10:
    plate(ink,[[.33,.11],[2.18,.28],[3.91,-.94],[4.57,-3.21],[4.83,-.61],[4.35,1.13],[2.71,2.53],[.63,1.72]],0,.32)
    trim([[.76,.4],[2.22,.49],[3.91,-.73],[4.51,-2.61],[4.73,-.53],[4.27,1.04],[2.74,2.34],[.91,1.61]],.196)
    trim([[2.23,.67],[4.1,-.6],[4.48,-1.92],[4.09,.74],[2.87,1.69]],.272,ice)
    link(rim,[4.53,.3,-2.39],[4.68,.3,-.46],.04);tip=m(4.72,.29,-.21);break
   case 11:
    pod(titanium,1.2,.045,-.71,2.57,.36,.71)
    pod(ice,1.2,.18,1.63,2.64,.28,.51)
    spine(ink,2.44,-5.01,3.12,.65,.055);spine(coat,2.44,-5.1,2.49,.55,.28)
    spine(glass,2.44,-3.1,-.41,.36,.52)
    link(rim,[2.98,.09,-2.83],[3.02,.11,2.62],.04)
    vent(2.42,.735,-.11,7,0,.2);fin(2.51,.47,2.13,1.97,2.41,.76);tip=m(2.96,.32,3.15);break
   case 12:
    plate(ink,[[.26,-.82],[1.18,-.21],[4.57,4.11],[3.36,3.96],[.42,1.18]],.09,.34)
    trim([[.41,-.58],[1.1,-.09],[4.47,4.04],[3.42,3.89],[1.08,1.31]],.315)
    plate(ice,[[.52,.81],[.33,.02],[4.01,-2.33],[3.33,-.38],[1.58,.78]],-.17,.23)
    link(rim,[1.4,.33,.73],[4.31,.33,3.91],.044)
    fin(1.31,.31,1.09,2.1,2.67,.82);tip=m(4.4,.26,4);break
   case 13:
    plate(ink,[[.14,-4.51],[4.53,3.43],[2.42,2.71],[1.6,3.49],[.47,1.21]],.04,.31)
    trim([[.31,-4.21],[4.41,3.33],[2.36,2.53],[1.13,.17]],.242,ice)
    trim([[.68,-2.81],[4.29,3.15],[3.6,2.71],[1.44,-.52]],.32)
    fin(.86,.38,1.71,1.31,3.18,.92)
    vent(2.93,.323,1.59,5,.09,.183)
    link(ink,[1.57,.412,-1.47],[3.48,.412,2.1],.031)
    spine(coat,2.34,-.34,2.81,.26,.26);tip=m(4.47,.17,3.36);break
   case 14:
    pod(ink,1.04,0,-.21,1.77,.42,1.87)
    pod(coat,1.11,.23,-.18,1.56,.17,1.47)
    fan(3.14,-.36,1.55)
    fin(.62,.35,2.21,.8,1.71,1.12)
    link(silver,[.63,.03,2.18],[2.72,.03,1.1],.173)
    tip=m(4.87,.19,-.37);break
   case 15:
    plate(ink,[[1,-3.35],[3.3,-3.35],[4.62,-2.45],[4.62,2.22],[3.6,3.2],[.8,3.21]],0,1.17)
    pod(coat,3.03,.49,-.06,2.83,.72,4.71)
    for(let j=0;j<4;j++){
     pod(j===1?ice:coat,3.14,.94,-1.82+j*1.18,2.09,.41,1.06)
     pod(ink,3.14,1.17,-1.82+j*1.18,1.66,.073,.28)
     for(let n=0;n<7;n++)pod(n===1?amber:titanium,2.45+.22*n,1.22,-1.82+j*1.18,.086,.06,.19)
    }
    spine(titanium,4.49,-2.43,2.63,.32,.28)
    vent(4.45,.61,-1.42,11,0,.28);tip=m(4.49,.32,2.61);break
   case 16:
    plate(ink,[[0,-4.11],[4.58,-3.21],[5.17,-1.66],[2.12,1.91],[.54,2.46]],.08,1.13)
    plate(coat,[[.18,-4.26],[4.77,-3.37],[5.18,-1.63],[4.18,-1.13],[2.62,-2.13],[.43,-2.52]],.26,1.27)
    link(ice,[.18,.932,-4.01],[4.55,.932,-3.18],.13)
    link(rim,[.17,.1,-4.33],[4.71,.1,-3.46],.061)
    for(let i=0;i<6;i++)pod(i===2?ice:titanium,.65+i*.68,.96,-3.26+i*.14,.49,.13,.94,.21)
    for(let j=0;j<5;j++){
     const x=.91+.77*j
     pod(ink,x,.017,-4.28+.19*x,.53,.57,.21,-.19)
     pod(j===0?amber:ice,x,.23,-4.4+.19*x,.42,.081,.11,-.19)
    }
    fin(1.53,.67,1.61,1.54,2.49,.91);tip=m(5.12,.21,-1.71);break
   case 17:
    plate(ice,[[.27,-3.16],[2.74,-1.76],[4.77,1.89],[3.49,2.56],[.38,1.43]],.04,.54)
    for(let j=0;j<6;j++){
     const z=-1.32+j*.661,a=1.14+sin(j/5*PI)*.42
     link(j%2?ice:coat,[0,a,z],[1.93,a*.76,z+.2],.183)
     link(j%2?ice:coat,[1.93,a*.76,z+.2],[2.79,.27,z+.32],.198)
     pod(titanium,2.82,.34,z+.32,.31,.289,.31)
    }
    link(cyan,[2.93,.31,-.79],[4.57,.31,1.92],.077)
    fin(3.76,.15,1.31,1.61,2.11,.48);tip=m(4.67,.28,2);break
   case 18:
    for(const z of [-1.5,1.36])pod(titanium,2.31,.06,z,2.63,.68,.92)
    spine(ink,3.38,-4.03,3.72,1.21,.04)
    for(let j=0;j<12;j++){
     const z=-3.34+j*.562,y=1.06-.07*Math.max(0,Math.abs(z)-2.06)
     pod(j===3||j===4?ice:coat,3.33,y,z,1.96,.3,.463)
     pod(j%4?ink:rim,3.33,y+.17,z,1.42,.093,.109)
    }
    for(let j=0;j<5;j++){
     const wheel=tube(g,silver,s*4.45,0,-2.51+j*1.18,.43,.43,.184,16,0)
     wheel.rotation.z=PI/2
     const hub=torus(g,ink,s*4.56,0,-2.51+j*1.18,.28,.063,18,5);hub.rotation.y=PI/2
    }
    tip=m(4.32,.29,3.19);break
   case 19:
    pod(ink,1.58,.03,.01,1.03,.57,3.48)
    pod(ice,.56,1.01,1.55,.258,.93,2.93)
    link(amber,[.55,1.56,.27],[.55,1.56,2.92],.049)
    for(let j=0;j<3;j++){
     const z=-2.82+j*2.82,y=j===1?.75:.04,x=j===1?4.12:3.23
     link(titanium,[1.08,.31,z*.62],[x,y,z],.256)
     cabin(x,z,1.09,2.13,y)
     pod(ink,x,y+1.07,z,.71,.21,.46)
     pod(rim,x,y+1.18,z,.53,.04,.09)
     pod(coat,x,y-.36,z,1.51,.89,1.48)
    }
    tip=m(3.24,.22,3.74);break
   case 20:
    for(const a of [-1,1]){
     const brace=torus(g,a<0?coat:ink,0,0,0,a<0?3.68:3.19,a<0?.38:.23,56,8,PI)
     brace.rotation.x=-PI/2;brace.rotateZ(s<0?PI/2:-PI/2)
     pod(titanium,2.37,0,a*1.67,2.28,.49,.84)
    }
    pod(ice,3.53,.19,0,1.51,.83,1.88)
    vent(3.56,.641,-.58,6,0,.221);tip=m(4.28,.28,.86);break
  }
  flatMerge(g);wings.push({g,s,tip})
  beacons.push(flare(g,s<0?0xff4a1d:0x54ffff,1.28,tip,.87))
  const x=span*s,z=tail+.03
  const length=fast?3.1:3.76
  beam(body,titanium,V(.23*s,-.22,z-1.38),V(x,py,z-1.29),r*.56)
  loft(body,ink,[[z-length,py,.6*r,.56*r,x],[z-length*.77,py,r,r,x],[z-.62,py,1.14*r,1.17*r,x],[z,py,r,r,x]])
  for(let k=0;k<4;k++)tube(body,[coat,titanium,ink,silver][k],x,py,z-.68+k*.19,r*1.09,r*1.01,.162,20)
  for(let j=0;j<10;j++){
   const a=j*TAU/10
   box(body,j%2?ink:coat,x+r*.98*cos(a),py+r*.98*sin(a),z-.04,r*.19,r*.34,.51,0,0,a)
  }
  tube(body,ink,x,py,z+.09,r*.91,r,.21,20)
  torus(body,rim,x,py,z+.214,r*.73,r*.073,28,6)
  tube(body,rim,x,py,z+.22,r*.48,r*.51,.04,18)
  tube(body,white,x,py,z+.261,r*.27,r*.26,.07,16)
  engines.push(V(x,py,z+.31))
  const field=glowing(heavy?0xff6834:0x19eaff,1.96)
  field.transparent=true;field.opacity=.53;field.blending=T.AdditiveBlending;field.depthWrite=false
  const jet=mesh(root,new T.CylinderGeometry(.016,r*.58,1,14,1,true).translate(0,.5,0),field,x,py,z+.24)
  jet.rotation.x=PI/2
  jets.push([jet,flare(root,heavy?0xff9254:0x16dcff,2.86,V(x,py,z+.49),1.07)])
 }
 flatMerge(body)
 return {root,engines,wings,paint:[coat],update(t,boost,turn,speed){
  for(const {g,s} of wings){
   g.rotation.y=id===12?-s*boost*.39:0
   g.rotation.z=(id===14||id===20||id===3)?0:s*(fast?.085:heavy?.012:.056)*boost+turn*.012
  }
  for(const [hinge,angle] of hinges)hinge.rotation.z=angle*(1-.25*boost)+.018*sin(1.13*t)
  for(const [rotor,rate] of rotors)rotor.rotation.y=t*rate*(1+.04*speed)
  beacons.forEach((lamp,j)=>lamp.material.opacity=.49+.65*sin(t*2.72+j)**12)
  for(const [jet,glow] of jets){
   jet.scale.y=(1+3.6*boost+speed*.57)*(1+.085*sin(t*51))
   glow.scale.setScalar(2.41+boost*1.87+.09*sin(t*29))
  }
 }}
}
