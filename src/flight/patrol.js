import {T,V,PI,TAU,group,mesh,box,torus,tube,metal,basic,glowing,loft,flatMerge,flare,beam,cos,sin,fill,clamp} from './lib.js'
import {coord,basis} from './path.js'
import {drones} from './combat.js'

// All escorts are made from beveled, solid plates around a moving core. Geometry
// is built once for each type; each live instance reuses the merged meshes.
const iron=metal(0x22253a,.38,.7),silver=metal(0xe2ebe5,.32,.54),black=metal(0x100d23,.42,.62),
 vermilion=metal(0xf23a2c,.3,.57),orchid=metal(0x9142c7,.3,.46),brass=metal(0xbf6341,.43,.53),
 frost=glowing(0xb2fcff,2.4),scarlet=glowing(0xff1625,3.7),pink=glowing(0xff49fd,3.3),
 amber=glowing(0xff8a20,3.2),violet=glowing(0x9233fa,2.6)
function plate(parent,mat,points,z,depth,bevel=.045){
 const path=new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)))
 const geo=new T.ExtrudeGeometry(path,{depth,bevelEnabled:true,bevelThickness:bevel,bevelSize:bevel,bevelSegments:1,steps:1})
 return mesh(parent,geo,mat,0,0,z)
}
function optic(body,r,hue,z){
 tube(body,black,0,0,z,r*.94,r*1.23,r*.84,14)
 torus(body,silver,0,0,z+r*.4,r*.88,.105*r,24)
 torus(body,hue,0,0,z+r*.49,r*.72,.08*r,28)
 mesh(body,new T.IcosahedronGeometry(r*.48,1),hue,0,0,z+r*.41)
}
function drone(type){
 const body=group(),rotor=group()
 if(type==='dart'){
  loft(body,iron,[[-2.5,0,.42,.45],[-.72,.05,1.51,.91],[1.075,.1,1.29,.68],[1.84,.07,.61,.56]])
  optic(body,.83,scarlet,1.63)
  for(const s of [-1,1]){
   const wing=group(body)
   // Reflect contour coordinates before triangulation to preserve front-face winding.
   const wingPanel=(material,points,z,depth)=>plate(wing,material,points.map(([x,y])=>[s*x,y]),z,depth)
   wingPanel(vermilion,[[.48,.22],[1.31,.88],[3.89,1.61],[3.27,.52],[1.64,-.33]],-.73,1.37)
   wingPanel(iron,[[1.31,.36],[3.55,1.39],[2.79,.59],[1.63,.12]],.68,.11)
   beam(wing,scarlet,V(s*1.2,-.073,.674),V(s*3.24,.66,.72),.074)
   tube(wing,black,s*2.52,.33,-.58,.42,.61,2.75,9)
   tube(wing,amber,s*2.52,.33,.864,.25,.19,.18,9)
   wingPanel(iron,[[.35,-.47],[1.9,-.32],[2.56,-1.72],[1.3,-.99]],-.73,.8)
   beam(wing,scarlet,V(s*1.34,-.89,.16),V(s*2.46,-1.63,.16),.069)
   plate(rotor,silver,[[s*.42,.49],[s*1.57,.92],[s*2.3,1.75],[s*.71,.95]],-.53,.58)
  }
 }else if(type==='kite'){
  plate(body,orchid,[[0,2.34],[2.21,0],[0,-2.34],[-2.21,0]],-1.09,1.81,.18)
  optic(body,1.32,pink,.88)
  for(let j=0;j<4;j++){
   const rib=group(rotor);rib.rotation.z=j*PI/2
   plate(rib,silver,[[1.33,1.41],[1.74,-.44],[4.8,-.13],[3.45,.73]],-.73,1.11,.11)
   plate(rib,orchid,[[1.61,1.26],[2.42,.26],[4.68,-.05],[3.41,.61]],.49,.175)
   beam(rib,pink,V(1.96,-.37,.48),V(4.73,-.11,.5),.083)
   beam(rib,violet,V(4.85,-.12,-.36),V(.13,-4.85,-.36),.084)
   box(rib,black,2.58,.014,.667,.81,.28,.12)
   box(rib,pink,2.56,.014,.74,.54,.085,.12)
  }
 }else if(type==='halo'){
  mesh(body,new T.IcosahedronGeometry(3.47,2),brass)
  optic(body,2.24,amber,2.74)
  for(let j=0;j<3;j++){
   const g=group(rotor);g.rotation.z=j*TAU/3
   torus(g,brass,0,0,0,8.25,1.08,31,8,1.79)
   torus(g,amber,0,0,1.04,8.25,.19,32,5,1.79)
   for(let i=0;i<8;i++){
    const h=group(g);h.rotation.z=i*.225+.07
    box(h,i%2?silver:iron,8.33,0,.16,2.41,.89,2.04)
    box(h,amber,7.89,0,1.23,i%2?.85:1.8,.17,.14)
   }
   plate(g,brass,[[2,-.94],[10.81,-.44],[12.3,.21],[6.8,1.57],[2,.49]],-.97,2.45,.13)
   beam(g,amber,V(3,.11,1.63),V(11.89,.186,1.64),.16)
  }
  torus(body,amber,0,0,1.24,3.75,.22,46,8)
 }else if(type==='mirror'){
  plate(body,iron,[[0,5.63],[4.29,0],[0,-5.63],[-4.29,0]],-2.2,3.84,.31)
  optic(body,2.7,frost,2.05)
  for(const s of [-1,1])for(const f of [-1,1]){
   const g=group(rotor),mirror=list=>list.map(([x,y])=>[x*s,y*f])
   plate(g,silver,mirror([[2,.71],[7.6,2.81],[11.74,8.97],[5.59,6.82]]),-.95,1.82,.19)
   plate(g,orchid,mirror([[3,1.43],[7.32,3.02],[10.78,8.12],[5.91,6.26]]),1.08,.41)
   beam(g,frost,V(3.24*s,1.41*f,1.66),V(10.79*s,8.04*f,1.67),.13)
   plate(g,iron,mirror([[3.4,.03],[7.6,.12],[13.7,2.73],[8.25,2.38]]),-1.74,2.26)
   beam(g,violet,V(3.79*s,.217*f,.82),V(12.98*s,2.63*f,.82),.15)
   plate(body,silver,mirror([[.182,8.29],[1.79,4.5],[.72,2.72]]),0,1.8)
  }
 }else{
  mesh(body,new T.IcosahedronGeometry(4.23,1),black)
  optic(body,2.53,scarlet,3.1)
  torus(body,brass,0,0,1.04,4.24,.44,46)
  torus(body,amber,0,0,1.54,4.47,.13,55)
  for(let k=0;k<12;k++){
   const arm=group(rotor);arm.rotation.z=k*TAU/12
   const r=k%2?7.72:10.86
   plate(arm,k%2?iron:brass,[[3,-.58],[5.7,-1.21],[r,.18],[r-1.83,1.23],[3.63,.71]],-1.47,2.32,.155)
   plate(arm,iron,[[4.1,-.31],[6.11,-.82],[r-.45,.17],[r-1.93,.68]],1.1,.49)
   beam(arm,k%2?pink:scarlet,V(5,-.88,1.52),V(r-.42,.16,1.63),.125,6)
   box(arm,silver,5.24,0,1.66,.412,.821,.42)
   box(arm,scarlet,5.24,0,1.91,.212,.46,.14)
   for(let j=0;j<3;j++)box(arm,amber,3.4,j*.254-.28,2.7,.442,.121,.32)
   const ring=torus(arm,scarlet,0,0,-2,8.81,.115,9,5,.393)
   ring.rotation.z=.064
  }
  torus(rotor,brass,0,0,-2.3,9.11,.26,66,7)
 }
 return {body:flatMerge(body),rotor:flatMerge(rotor)}
}
function vehicle(parent,type,model){
 const root=group(parent),rotor=model.rotor.clone(),boss=!!drones[type].chief
 root.add(model.body.clone(),rotor)
 const front=boss?5.24:type==='kite'?2.34:2.42
 const spark=flare(root,type==='mirror'?0x63edff:type==='halo'?0xff991f:type==='kite'?0xf242ff:0xff2a27,boss?12:5,V(0,0,front),.8)
 const charge=torus(root,scarlet,0,0,front,1,.06,28,4)
 const hit=mesh(root,new T.IcosahedronGeometry(drones[type].r*1.16,1),basic(0xffffff,
  {transparent:true,opacity:.25,depthWrite:false,wireframe:true,blending:T.AdditiveBlending}))
 return {root,rotor,hit,spark,charge}
}
const axis=V(0,0,1),direction=V(),back=V()
function tracer(parent,kind){
 const hostile=kind===3
 const pivot=group(parent),r=hostile?.259:kind===2?.215:.105,hue=[0x28eaff,0xff54d3,0xff9c18,0xff1731][kind]
 if(kind===2){
  torus(pivot,amber,0,0,-.06,.67,.075,16,5)
  torus(pivot,frost,0,0,-.16,.51,.037,16,5)
 }
 const tr=tube(pivot,[frost,pink,amber,scarlet][kind],0,0,-.5,r,r*.245,1,7)
 const shell=tube(pivot,basic(hue,{transparent:true,opacity:.38,blending:T.AdditiveBlending,depthWrite:false}),0,0,-.46,r*2.82,.04,.99,6)
 const flash=flare(parent,hue,hostile?3.9:2.45,V(),1)
 tr.frustumCulled=shell.frustumCulled=false
 return {pivot,flash}
}
function beacon(zone){
 const root=group(),rim=[amber,frost,pink][zone]
 if(zone===0){
  for(const s of [-1,1]){
   const tower=group(root,53*s,0,0)
   box(tower,iron,0,-4,0,6,53,9)
   for(let i=0;i<9;i++){
    box(tower,silver,0,i*6-28,0,8,1.55,10)
    box(tower,rim,0,i*6-27,5.2,7.2,.44,.39)
   }
   for(let j=0;j<3;j++){
    const arc=group(tower,0,31+j*2.6,0);arc.rotation.x=PI/2
    torus(arc,j?iron:rim,0,0,0,9-j,.64,28,6)
   }
   beam(tower,vermilion,V(0,0,0),V(-s*10,27,0),1.47)
   beam(tower,rim,V(0,1,1),V(-s*10,28,1),.284)
  }
 }else if(zone===1){
  const mast=group(root)
  for(let j=0;j<6;j++){
   const g=group(mast);g.rotation.z=TAU*j/6
   plate(g,iron,[[40,-4],[43,-11],[64,-3],[48,12],[39,7]],0,4,.33)
   plate(g,silver,[[41,-2],[44,-7],[51,-3],[43,9]],4.37,.832,.32)
   beam(g,rim,V(39,-5,5.6),V(39,7,5.6),.382)
   beam(g,violet,V(40,7,5.6),V(26,31,5.6),.26)
  }
 }else{
  for(let j=0;j<3;j++){
   let piece=group(root);piece.rotation.z=j*TAU/3
   torus(piece,black,0,0,0,58,3.1,31,7,1.79)
   torus(piece,rim,0,0,2.41,56,.421,38,5,1.79)
   for(let k=0;k<8;k++){
    const a=.06+k*.23,x=cos(a),y=sin(a)
    box(piece,brass,x*56,y*56,0,13,3.83,7,0,0,a)
    box(piece,scarlet,x*51,y*51,4,2.2,3.37,1,0,0,a)
   }
  }
 }
 return flatMerge(root)
}
export function makePatrol(scene){
 const main=group(scene),models={},craft={},tracers=[[],[],[],[]],deaths=[],beacons=[]
 const target=V()
 function update(st,cam){
  main.visible=!!st.escort&&!st.ended
  if(!main.visible)return
  const c=st.combat,t=st.courseTime,zone=st.zone
  if(!beacons[zone]){
   const model=beacon(zone)
   beacons[zone]=fill(4,i=>{
    const z=405+i*489,frame=group(main)
    coord(zone,z,0,0,frame.position);basis(zone,z,frame.quaternion)
    const hull=model.clone();frame.add(hull)
    return {frame,hull,z}
   })
  }
  beacons.forEach((list,i)=>list.forEach(({frame,hull,z})=>{
   frame.visible=zone===i&&z-st.s<565&&z-st.s>-77
   if(frame.visible){
    hull.rotation.z=(i===0?.13*sin(z):t*(i===1?.123:-.163)+z)+st.leg*.31
    hull.scale.setScalar(1+.13*sin(st.level+st.leg+z))
   }
  }))
  for(const entry of Object.values(craft))entry.root.visible=false
  for(const e of c.enemies){
   const type=e.type,key=type+e.id
   models[type]??=drone(type)
   let obj=craft[key]??=vehicle(main,type,models[type])
   const {root,rotor,hit,charge,spark}=obj
   root.visible=true
   coord(zone,st.s+e.d,e.x,e.y,root.position)
   basis(zone,st.s+e.d,root.quaternion)
   root.rotateZ(e.bank);root.rotateY(clamp(e.vx*.013,-.35,.35))
   root.rotateX(.083*sin(e.age*3.47))
   rotor.rotation.z=type==='dart'?0:type==='mirror'?.37*sin(e.age*.94):e.age*(e.chief?.36:1.09)
   rotor.position.y=type==='dart'?.34*sin(e.age*5.7):0
   let f=e.wind?1-e.wind/drones[type].delay:0
   hit.visible=e.guard||e.flash>.61;hit.material.opacity=e.guard?.65:Math.max(0,e.flash-.61)*.43
   charge.visible=e.wind>0;charge.scale.setScalar(e.r*(1.3-f*.91))
   spark.material.opacity=.33+f*.54+e.flash*.31
   spark.scale.setScalar(e.r*(1.68+f*1.18+e.flash*.44))
   if(c.lock===e.id)target.copy(root.position).project(cam)
  }
  for(const pool of tracers)for(const item of pool)item.pivot.visible=item.flash.visible=false
  const used=[0,0,0,0]
  for(const b of c.bolts){
   const k=b.hostile?3:b.w
   const {pivot,flash}=tracers[k][used[k]++]??=tracer(main,k)
   pivot.visible=flash.visible=true
   const duration=Math.min(b.age,b.hostile?.109:.057)
   coord(zone,st.s+b.d,b.x,b.y,pivot.position)
   coord(zone,st.s+b.d-b.dz*duration,b.x-b.dx*duration,b.y-b.dy*duration,back)
   direction.subVectors(pivot.position,back)
   pivot.scale.z=direction.length();pivot.quaternion.setFromUnitVectors(axis,direction.normalize())
   flash.position.copy(pivot.position)
  }
  for(const obj of deaths)obj.root.visible=false
  c.bursts.forEach((b,i)=>{
   if(!deaths[i]){
    const root=group(main),ring=torus(root,amber,0,0,0,1,.024,39,4)
    const bits=fill(15,k=>mesh(root,new T.TetrahedronGeometry(1),[vermilion,silver,brass,iron][k%4]))
    deaths[i]={root,bits,ring,halo:flare(root,0xff5414,10,V(),1)}
   }
   const {root,ring,bits,halo}=deaths[i],u=b.age/.78
   root.visible=true
   coord(zone,st.s+b.d,b.x,b.y,root.position);basis(zone,st.s+b.d,root.quaternion)
   ring.visible=u<.61;ring.scale.setScalar(b.r*(.31+u*4.8))
   halo.scale.setScalar(b.r*(7+4*u));halo.material.opacity=(1-u)**3*1.9
   bits.forEach((bit,k)=>{
    const a=k*2.399+b.id,r=b.r*(.37+u*(1.15+.62*(k%5)))
    bit.position.set(r*sin(a),r*cos(a),sin(k*1.9)*r)
    bit.rotation.set(a+u*9,k*1.8+u*5,k-u*8)
    bit.scale.setScalar((1-u)*b.r*(.11+.045*(k%4)))
   })
  })
 }
 return {update,target}
}
