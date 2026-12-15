import {T,V,PI,TAU,group,mesh,box,glowing,torus,tube,beam,loft,wing,flatMerge,metal,flare,sin,cos,canvasMap,labelPlane} from './lib.js'
import {makeShip} from './ship.js'
import {fleet,emitters,colors} from './career.js'
import {hull} from './hulls.js'
import {aegis,fittings} from './aegis.js'

const graphite=metal(0x142131,.32,.66),slate=metal(0x46566a,.29,.73),chrome=metal(0xc6d6d9,.22,.71),
 porcelain=metal(0xe3ede4,.33,.41),glass=metal(0x10314a,.14,.72,{emissive:0x093348,emissiveIntensity:.58}),
 orange=metal(0xe46212,.38,.47),gold=metal(0xffac2a,.31,.44),blue=metal(0x086cac,.23,.53),
 edge=glowing(0x6df7ff,3.3),white=glowing(0xf2feff,3),hot=glowing(0xff7a32,2.9)
function livery(index){
 return canvasMap(448,192,(ctx,w,h)=>{
  ctx.fillStyle='#e7f1ec';ctx.fillRect(0,0,w,h)
  ctx.fillStyle='#112235';ctx.font='italic 900 114px Bahnschrift, Arial';ctx.fillText(fleet[index].code,10,116,423)
  ctx.fillRect(13,126,w-26,7);ctx.font='bold 36px Bahnschrift, Arial';ctx.fillText('O R B I T A L    P O S T',12,173,420)
 })
}
const skins=[null,livery(1),livery(2)]
function alternate(parent,index){
 const heavy=index===2,body=group(parent),main=group(body),wings=[],engines=[],jets=[],beacons=[]
 const coat=heavy?gold:blue,rim=heavy?hot:edge,dist=heavy?1.78:1.12
 const section=(material,sections)=>loft(main,material,sections)
 section(graphite,heavy?[[-3.43,.01,.91,.48],[-2.92,.02,1.32,.72],[.56,.03,1.63,.86],[2.82,-.13,1.45,.72],[3.26,-.15,1.09,.51]]:
  [[-5.5,-.09,.065,.074],[-2.05,0,.81,.36],[.68,0,1.04,.59],[3.03,-.14,.5,.35]])
 section(coat,heavy?[[-3.54,.04,.93,.42],[-3.18,.13,1.18,.52],[-1.71,.12,1.31,.71],[-1.19,.08,1.27,.73]]:
  [[-5.6,-.05,.04,.033],[-3.2,.09,.442,.176],[-1.82,.13,.71,.324],[.4,.13,.86,.39],[2.5,.07,.55,.21]])
 section(slate,[[-2.85,.32,.34,.139],[-1.67,.52,.79,.43],[-.51,.53,.77,.5],[.2,.4,.7,.327]])
 section(glass,[[-2.81,.495,.37,.063],[-1.66,.736,.73,.332],[-.61,.724,.71,.441],[-.024,.611,.584,.184]])
 for(const s of [-1,1]){
  beam(main,chrome,V(s*.352,.57,-2.79),V(s*.553,1.1,-.64),.034)
  beam(main,graphite,V(s*.55,1.1,-.64),V(s*.664,.628,.105),.057)
  beam(main,rim,V(s*.66,.632,-1.78),V(s*.705,.61,-.51),.022)
 }
 if(heavy){
  // A row of three separately braced cargo vaults rises behind the canopy.
  for(let j=0;j<3;j++){
   const z=.38+j*.924
   box(main,j===1?orange:gold,0,.778,z,2.45,.58,.84)
   for(const s of [-1,1]){
    box(main,graphite,s*.92,1.074,z,.21,.081,.866)
    box(main,chrome,s*.92,1.12,z,.14,.043,.51)
    for(let k=0;k<3;k++)box(main,slate,s*(.6-k*.095),1.081,z,.057,.047,.35)
   }
  }
  labelPlane(main,skins[index],1.11,.48,0,1.08,1.33)
  for(let j=0;j<7;j++)box(main,j===3?white:hot,(j-3)*.232,.18,3.273,.182,.125,.041)
 }else{
  section(porcelain,[[-.04,.56,.54,.235],[.88,.5,.67,.28],[2.77,.13,.32,.136]])
  section(blue,[[.56,.64,.44,.19],[1.45,.56,.45,.124],[3.21,.071,.14,.051]])
  for(const s of [-1,1])beam(main,edge,V(s*.08,.15,-5.16),V(s*.259,.322,-3.08),.023)
  labelPlane(main,skins[index],.76,.333,0,.81,.976,-PI/2+.165)
 }
 for(const s of [-1,1]){
  const x=dist*s
  const mirror=list=>list.map(([a,b])=>[a*s,b])
  // One frame carries forward-swept blades. The freighter has short, boxed
  // wings and outboard mail lockers with visible ribbing and loading rails.
  const g=group(body,1.49*s,0,.28)
  const slab=(mat,shape,y,h,bevel=.02)=>wing(g,mat,mirror(shape),y,h,bevel)
  if(heavy){
   slab(slate,[[-.55,-1.78],[1.61,-1.96],[3.6,-.51],[3.6,2.26],[1.42,2.68],[-.68,2.52]],-.06,.67,.078)
   slab(gold,[[.13,-1.65],[1.5,-1.78],[3.54,-.47],[3.46,1.45],[.25,1.92]],.32,.211)
   slab(porcelain,[[.39,-1.43],[1.48,-1.43],[2.89,-.44],[2.89,.19],[.43,-.54]],.456,.102)
   for(let k=0;k<3;k++){
    box(g,k===1?gold:orange,s*2.112,.249,.501+.626*k,1.38,.718,.576)
    box(g,graphite,s*2.112,.63,.51+.626*k,.92,.049,.25)
    for(let b=0;b<4;b++)box(g,hot,s*(1.84+.18*b),.66,.51+.626*k,.077,.021,.168)
   }
   loft(g,graphite,[[-1.29,0,.25,.31,s*3.32],[-.871,0,.489,.54,s*3.32],[1.92,0,.49,.56,s*3.32],[2.56,.05,.38,.43,s*3.32]])
   for(let k=0;k<9;k++){
    box(g,k%3===0?gold:slate,s*3.32,.458,-.72+k*.324,.807,.21,.238)
    box(g,k===4?edge:chrome,s*3.32,.547,-.72+k*.324,.523,.078,.093)
   }
   box(g,edge,s*3.32,0,2.571,.56,.17,.051)
   box(g,graphite,s*.96,.78,1.11,.245,1.59,1.84,.32,0,-s*.13)
   box(g,gold,s*1.079,1.38,1.34,.262,.42,1.53,.32,0,-s*.13)
  }else{
   slab(graphite,[[-.63,.12],[.71,-.38],[3.77,-2.73],[3.6,-1.44],[1.65,1.52],[.36,2.61],[-.72,2.54]],-.056,.339)
   slab(porcelain,[[-.37,.24],[.99,-.524],[3.692,-2.57],[3.36,-1.53],[1.19,.958],[.031,1.53]],.135,.134)
   slab(blue,[[.07,.55],[1.112,-.51],[3.621,-2.55],[3.241,-1.69],[1.231,.53]],.218,.078)
   slab(blue,[[.32,1.405],[1.401,.79],[2.593,-.63],[1.63,1.261],[.39,2.44]],.119,.174)
   beam(g,edge,V(s*.23,.223,1.47),V(s*3.391,.223,-1.621),.042)
   loft(g,slate,[[-3.35,.12,.051,.064,s*3.58],[-2.41,.123,.199,.19,s*3.5],[-1.313,.123,.167,.176,s*3.4]])
   box(g,edge,s*3.4,.142,-1.297,.235,.207,.077)
   for(let j=0;j<9;j++)box(g,j===3?edge:slate,s*(.398+j*.117),.223,1.7-j*.12,.081,.056,.33,.07,-s*.33,0)
   const vane=group(g,s*.31,.24,1.81);vane.rotation.z=s*.77
   wing(vane,blue,mirror([[0,-1.49],[.39,-.901],[1.71,1.1],[1.54,1.78],[0,.82]]),0,.16)
   beam(vane,edge,V(s*1.54,.105,1.727),V(s*.392,.101,1.043),.04)
  }
  flatMerge(g);wings.push({g,s,tip:V(s*3.46,.254,heavy?2.52:-1.29)})
  beacons.push(flare(g,s<0?0xff4422:0x66faff,.91,V(s*3.46,.254,heavy?2.52:-1.29),.83))
  const r=heavy?.745:.535,z=heavy?2.85:2.43
  loft(main,graphite,[[-2.63,0,r*.477,r*.53,x*.78],[-1.71,0,r*.99,r*.86,x],[1.363,0,r*1.23,r*1.11,x],[z,0,r,r,x]])
  loft(main,coat,[[-2.33,.14,r*.42,r*.37,x*.8],[-1.44,.31,r*.99,r*.623,x],[1.672,.299,r*1.1,r*.73,x],[2.113,.207,r,r*.64,x]])
  for(let j=0;j<8;j++)box(main,j===0?rim:slate,x,r*.669+.34,.853-j*.173,r*1.027,.06,.1)
  for(let j=0;j<6;j++)tube(main,[graphite,chrome,slate,coat,graphite,chrome][j],x,0,z-.397+j*.13,r,r*1.06,.119,24)
  for(let j=0;j<14;j++){
   const a=j*TAU/14
   box(main,j%2?slate:chrome,x+r*cos(a),r*sin(a),z-.26,r*.23,.211,.75,0,0,a)
  }
  tube(main,graphite,x,0,z+.35,r*.95,r,.39,24)
  torus(main,rim,x,0,z+.55,r*.76,r*.075,30)
  tube(main,rim,x,0,z+.558,r*.55,r*.49,.089,26)
  tube(main,white,x,0,z+.62,r*.36,r*.28,.11,22)
  const a=V(x,0,z+.697)
  engines.push(a)
  const jet=group(body,x,0,z+.614)
  const tail=mesh(jet,new T.CylinderGeometry(.033,r*.615,1,20,1,true).translate(0,.5,0),glowing(heavy?0xff8442:0x18dfff,1.87))
  tail.material.transparent=true;tail.material.opacity=.47;tail.material.blending=T.AdditiveBlending;tail.material.depthWrite=false;tail.rotation.x=PI/2
  const glow=flare(jet,heavy?0xff5627:0x23edff,3.1,V(0,0,.22),1.09)
  jets.push({tail,glow})
 }
 flatMerge(main)
 return {root:body,wings,engines,paint:[coat],update(t,boost,turn,speed,warp){
  for(const {g,s} of wings){g.rotation.z=s*(heavy?.037:.163)*(boost+.4)+turn*.063;g.rotation.y=s*boost*(heavy?.03:.22)}
  for(const {tail,glow} of jets){tail.scale.y=(1.27+3.4*boost+speed*.43)*(1+.08*cos(t*49));glow.scale.setScalar(2.87+boost*1.46)}
  beacons.forEach((lamp,j)=>lamp.material.opacity=.41+.64*sin(t*3.2+j)**12)
 }}
}
function fitEmitter(parent,weapon){
 const root=group(parent),luminous=glowing(emitters[weapon].color,2.83)
 for(const side of [-1,1]){
  const g=group(root,side*1.86,-.024,-1.39)
  // Anchor the luminous pods to the keel of even the narrowest courier.
  beam(g,slate,V(-side*1.31,-.19,-.33),V(0,-.06,-.03),.157)
  beam(g,chrome,V(-side*.84,.03,.92),V(0,.01,.37),.127)
  loft(g,porcelain,[[-1.17,0,.299,.221],[-.818,0,.344,.277],[.579,.01,.286,.214],[.955,.014,.176,.13]])
  box(g,orange,side*.331,.026,-.547,.023,.251,.356)
  for(let z=0;z<4;z++)box(g,slate,side*(.327-z*.008),.053,-.26+z*.161,.044,.208,.082,-.32,0,0)
  box(g,slate,0,.22,-.21,.41,.165,1.63)
  box(g,chrome,0,-.19,-.46,.674,.123,.79)
  box(g,graphite,0,0,-1.065,.701,.54,.27)
  for(let j=0;j<3;j++)box(g,side>0?orange:gold,0,.303,.19-.244*j,.355,.04,.12)
  for(const x of (weapon===1?[-.2,0,.2]:[0])){
   const rr=weapon===1?.114:weapon===2?.398:.21
   tube(g,chrome,x,0,-1.05,rr,rr,.74,12)
   tube(g,luminous,x,0,-1.43,rr*.84,rr*.84,.12,12)
   for(let k=0;k<3;k++)torus(g,k%2?slate:luminous,x,0,-.81-k*.23,rr*1.071,.033,18,5)
  }
 }
 return flatMerge(root)
}
export function makeFleet(parent){
 const root=group(parent),models=[],gear=[],field=aegis(parent,root),pins=fittings(root)
 let current=null,accessory=null,frame=0
 function build(index){
  const model=index>2?hull(root,index,livery(index)):index?alternate(root,index):makeShip(root)
  // Legacy variants share material instances. Tint a per-model copy, never
  // the inventory master or another visible preview.
  model.finishes=model.paint.map(original=>{
   const clone=original.clone()
   model.root.traverse(node=>{if(node.material===original)node.material=clone})
   return {clone,original}
  })
  return model
 }
 function select(index=0,weapon=0,kit={}){
  frame=index
  if(current)current.root.visible=false
  if(accessory)accessory.visible=false
  current=models[index]??=build(index)
  const tint=colors[kit.paint||0][1]
  for(const {clone,original} of current.finishes){
   if(tint)clone.color.set(tint)
   else clone.color.copy(original.color)
  }
  accessory=gear[weapon]??=fitEmitter(root,weapon)
  current.root.visible=accessory.visible=true
  field.select(kit);pins(kit.frameRank||1,fleet[index])
 }
 select()
 return {root,select,get frame(){return frame},get family(){return fleet[frame].family},
  get engines(){return current.engines},get wings(){return current.wings},
  update(t,boost,turn,speed,warp,defense,inside=false){
   current.update(t,boost,turn,speed,warp)
   field.update(t,defense,inside)
  }}
}
