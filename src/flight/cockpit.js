import {T,V,PI,TAU,col,group,mesh,beam,box,metal,glowing,basic,canvasMap,flatMerge,fill,clamp,mix,sin,cos,poly3} from './lib.js'

import {fleet,emitters,colors} from './career.js'
const graphite=metal(0x1b2639,.39,.56),steel=metal(0x445366,.35,.71),black=metal(0x080f1a,.73,.35)
const copper=metal(0xb64928,.41,.54),rim=metal(0x859ea4,.32,.78)
const light=glowing(0x4ee5ff,1.38),gold=glowing(0xff8736,1.78),green=glowing(0x63ffbc,1.4)
const panelDark=basic(0x040d13)
for(const m of [graphite,steel,black,copper,rim,light,gold,green,panelDark])m.side=T.DoubleSide

// A point on the canopy is specified by its position on the aperture and its
// depth from the eye. Every strip and bevel below is independent geometry.
// The rig tracks the current frustum, including the boost lens and mobile FOV.
function point(x,y,z){return V((x-.5)*2*z,(.5-y)*2*z,-z)}
function rail(parent,mat,path,r){
 for(let i=1;i<path.length;i++)beam(parent,mat,point(...path[i-1]),point(...path[i]),r,7)
}
function shell(parent,material,front,depth,shrink=1){
 const center=front.reduce((sum,p)=>[sum[0]+p[0]/front.length,sum[1]+p[1]/front.length],[0,0])
 const back=front.map(([x,y,d])=>[mix(center[0],x,shrink),mix(center[1],y,shrink),d+depth])
 const n=front.length
 const faces=[fill(n,k=>k),fill(n,k=>n*2-k-1)]
 for(let j=0;j<n;j++){
  const k=(j+1)%n;faces.push([j,j+n,k+n,k])
 }
 return poly3(parent,material,front.concat(back).map(p=>point(...p).toArray()),faces)
}
function bevel(parent,material,x,y,w,h,d,clip=.017,depth=.07){
 const c=Math.min(clip,h*.45,w*.42),l=x-w*.5,r=x+w*.5,t=y-h*.5,b=y+h*.5
 return shell(parent,material,[[l+c,t,d],[r-c,t,d],[r,t+c,d],[r,b-c,d],
  [r-c,b,d],[l+c,b,d],[l,b-c,d],[l,t+c,d]],depth,1.075)
}
function pane(parent,map,x,y,w,h,d){
 const panel=mesh(parent,new T.PlaneGeometry(w*2*d,h*2*d),basic(0xffffff,{map,fog:false}))
 panel.position.copy(point(x,y,d));return panel
}
function bolt(parent,x,y,d,r){
 let head=mesh(parent,new T.CylinderGeometry(r,r,.025,8),rim)
 head.rotation.x=PI/2;head.position.copy(point(x,y,d))
 let slot=box(parent,black,0,0,0,r*1.27,r*.33,.009,0,0,PI*.23)
 slot.position.copy(point(x,y,d-.015))
}
function canopy(parent){
 for(const side of [0,1]){
  const u=x=>side?1-x:x
  const outline=[[.5,.016,2.89],[.274,.022,2.83],[.135,.073,2.62],[.049,.195,2.11],
    [.016,.34,1.83],[.018,.592,1.62],[.087,.733,1.55],[.254,.814,1.54]]
  const at=(i,w=0,depth=0)=>{
   const [x,y,d]=outline[i],dx=i<3?0:i>5?.6:1,dy=i<3?1:i===3?.51:i===6?-.6:i===7?-1:0
   return [u(x+w*dx),y+w*dy,d+depth]
  }
  const line=(a,b,offset,depth)=>fill(b-a+1,i=>at(a+i,offset,depth))
  for(let j=1;j<outline.length;j++){
   const l=j-1
   shell(parent,black,[at(l,-.057,-.11),at(j,-.057,-.11),at(j,.009,.03),at(l,.009,.03)],.15)
   shell(parent,steel,[at(l,-.03,-.15),at(j,-.03,-.15),at(j,-.004,-.05),at(l,-.004,-.05)],.09)
  }
  rail(parent,rim,line(0,7,.003,-.012),.009)
  rail(parent,graphite,line(0,7,.01,.031),.018)
  rail(parent,light,line(2,6,.012,.016),.0034)
  rail(parent,copper,line(2,6,.017,.032),.0061)
  rail(parent,steel,line(0,4,-.027,-.22),.031)
  for(const j of [2,3,5,6]){
   const [x,y,d]=at(j,-.009,-.22)
   bevel(parent,graphite,x,y,.041,.063,d,.009)
   bevel(parent,black,x,y,.022,.045,d-.021,.006)
   bolt(parent,x,y-.009,d-.04,.016)
   bevel(parent,gold,x,y+.012,.012,.005,d-.042,.001)
  }
  for(let j=0;j<7;j++){
   const x=.023+.0042*j,y=.606+j*.008
   bevel(parent,j<3?gold:rim,u(x),y,.013,.0037,1.49,.001)
  }
 }
}
function buildDeck(parent,narrow){
 const centerWidth=narrow?.818:.452,centerHeight=narrow?.117:.144
 const y=narrow?.826:.854,z=1.43
 const deck=group(parent),edge=.5-centerWidth*.5,body=group(deck)
 body.scale.setScalar(1.68)
 const canopyFrame=group(deck)
 canopyFrame.scale.setScalar(1.24)
 canopy(canopyFrame)
 bevel(body,black,.5,.984,1.15,.352,1.99,.02,.05)
 for(let side of [0,1]){
  const x=n=>side?1-n:n
  const pts=arr=>arr.map(([a,b,c])=>[x(a),b,c])
  // Side consoles recede towards the windshield. Alternating lips catch
  // reflected starlight, with recessed grilles and safety latches below.
  shell(body,black,pts([[-.09,.644,1.17],[.1,.735,1.63],[.41,.822,1.87],[.43,1.12,1.04],[-.08,1.15,1.01]]),.3)
  shell(body,graphite,pts([[-.04,.667,1.15],[.148,.756,1.71],[.299,.803,1.83],[.263,.943,1.21],[-.06,.909,1.02]]),.09)
  rail(body,steel,pts([[-.04,.655,1.16],[.138,.743,1.58],[.303,.794,1.79]]),.032)
  rail(body,light,pts([[-.04,.663,1.13],[.138,.754,1.56],[.303,.805,1.77]]),.006)
  rail(body,copper,pts([[-.05,.872,1.03],[.101,.918,1.1],[.26,.951,1.12]]),.021)
  for(let j=0;j<8;j++){
   const a=.011+j*.0076,b=.752+j*.0032
   rail(deck,black,pts([[a,b,1.13],[a+.017,b+.083,1.06]]),.0095)
   rail(deck,steel,pts([[a-.002,b+.002,1.116],[a+.014,b+.083,1.05]]),.0043)
  }
  for(let j=0;j<6;j++){
   const a=.067+j*.032
   bevel(deck,steel,x(a),.949+.031*a,.025,.036,.986,.006)
   bevel(deck,black,x(a),.946+.031*a,.021,.031,.965,.005)
   bevel(deck,j===1?gold:j%3===0?light:rim,x(a),.94+.031*a,.013,.006,.955,.001)
  }
  if(!narrow){
   bevel(deck,steel,x(.169),.841,.16,.126,1.271,.021)
   bevel(deck,black,x(.169),.841,.154,.119,1.25,.016)
   bevel(deck,panelDark,x(.169),.841,.141,.109,1.23,.014)
   for(const dy of [-1,1])bolt(deck,x(.098),.841+dy*.033,1.22,.01)
   for(let i=0;i<3;i++)bevel(deck,i===0?gold:light,x(.111+i*.014),.918,.009,.005,1.05,.001)
  }
 }
 // Thick center binnacle with a separate visor, gasket, screen and switch bank.
 const w=centerWidth,h=centerHeight
 bevel(deck,black,.5,y+.066,w+.139,h+.204,z+.165,.081,.28)
 bevel(deck,steel,.5,y+.017,w+.099,h+.103,z+.072,.052,.173)
 bevel(deck,graphite,.5,y+.012,w+.085,h+.098,z+.038,.042,.061)
 bevel(deck,black,.5,y,w+.047,h+.028,z+.018,.014,.045)
 bevel(deck,panelDark,.5,y,w+.011,h+.009,z+.009,.004,.014)
 const top=y-h*.5
 shell(deck,steel,[[edge-.041,top-.018,z-.01],[edge-.021,top-.039,z+.048],
  [1-edge+.021,top-.039,z+.048],[1-edge+.041,top-.018,z-.01]],.07)
 rail(deck,black,[[edge-.032,top-.017,z-.036],[1-edge+.032,top-.017,z-.036]],.014)
 for(const side of [0,1]){
  for(const j of [-1,1])bolt(deck,side?1-edge+.027:edge-.027,y+j*.043,z-.019,.0156)
  for(let j=0;j<4;j++){
   const pos=.5+(side?1:-1)*(.049+j*.029)
   bevel(deck,side?light:gold,pos,top-.027,.017,.005,z-.019,.001)
  }
 }
 for(let j=0;j<11;j++){
  const x=.5+(j-5)*.034
  bevel(deck,steel,x,y+h*.5+.046,.027,.036,1.14,.006)
  bevel(deck,black,x,y+h*.5+.044,.021,.029,1.119,.005)
  bevel(deck,j===7?green:j===2?gold:rim,x,y+h*.5+.039,.012,.005,1.105,.001)
 }
 flatMerge(deck)
 const map=canvasMap(narrow?768:1152,216,()=>{})
 map.generateMipmaps=false;map.minFilter=T.LinearFilter
 pane(deck,map,.5,y,w,h,z)
 const sides=[]
 if(!narrow){
  for(const side of [0,1]){
   const screen=canvasMap(440,204,()=>{})
   screen.generateMipmaps=false;screen.minFilter=T.LinearFilter
   pane(deck,screen,side?.831:.169,.841,.132,.099,1.213)
   sides.push(screen)
  }
 }
 return {deck,map,sides}
}
const white='#efffff',aqua='#66eeff',orange='#ffb55a',cool='#10293b'
const pad=n=>String(Math.round(n)).padStart(2,'0')
function paint(map){
 const canvas=map.image,c=canvas.getContext('2d'),w=canvas.width,h=canvas.height
 const bg=c.createLinearGradient(0,0,0,h);bg.addColorStop(0,'#112736');bg.addColorStop(1,'#05131c')
 c.fillStyle=bg;c.fillRect(0,0,w,h)
 function text(x,y,size,value,color=white,align='center'){
  c.font='600 '+size+'px Bahnschrift, Arial, "Microsoft YaHei", sans-serif'
  c.textAlign=align;c.fillStyle=color;c.fillText(value,x,y)
 }
 function rect(x,y,width,height,color){c.fillStyle=color;c.fillRect(x,y,width,height)}
 function bar(x,y,width,height,f,hue,count=12){
  for(let j=0;j<count;j++)rect(x+j*width/count,y,width/count-4,height,f*count>=j+.5?hue:'#284157')
 }
 function line(x1,y1,x2,y2,hue,width=3){
  c.strokeStyle=hue;c.lineWidth=width;c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke()
 }
 map.needsUpdate=true
 return {c,w,h,text,rect,bar,line}
}
function centerScreen(map,st){
 const {w,text,bar,rect,line}=paint(map),combat=st.combat
 const narrow=w<1000,heat=combat&&combat.vent>0,warning=heat||combat?.heat>.78
 const a=w*.171,b=w*.829,n=w*.5,v=st.speed*(1+st.warp*6.77)
 const accent=colors[st.setup.paint||0][1]||fleet[st.setup.frame].paint
 line(w*.34,22,w*.34,160,'#366277',3);line(w*.66,22,w*.66,160,'#366277',3)
 text(a,48,narrow?28:30,combat?fleet[st.setup.frame].name+' · 星门':'星 门',accent)
 text(a,126,narrow?55:66,pad(st.cleared)+' / 12',st.cleared>=st.required?'#95ffa8':white)
 text(n,111,narrow?81:92,String(Math.round(v)).padStart(3,'0'))
 text(n,150,30,'M / S',aqua)
 text(b,48,28,combat?(heat?'冷 却':emitters[st.setup.weapon].name+' '+st.setup.weaponRank+'级'):'能 量',warning?orange:emitters[st.setup.weapon].color)
 text(b,117,narrow?51:61,combat?(heat?combat.vent.toFixed(1)+' s':Math.round(combat.heat*100)+'%'):Math.round(st.charge)+'%',warning?orange:white)
 bar(w*.707,137,w*.244,16,combat?combat.heat:st.charge/100,warning?'#ff6644':combat?orange:aqua)
 if(combat&&narrow){
  text(w*.05,196,26,'推进',aqua,'left')
  bar(w*.17,175,w*.795,22,st.charge/100,aqua,22)
 }else{
  for(let i=0;i<12;i++){
   const gate=st.path.gates[i]
   rect(w*(.039+i*.077),176,w*.068,19,gate.got?accent:gate.passed?'#ff624e':i===st.lastGate+1?white:'#254355')
  }
 }
}
function leftScreen(map,st){
 const {c,w,h,text,rect,line}=paint(map),g=st.path.gates[st.lastGate+1]
 const x=114,y=105
 for(const r of [39,77]){
  c.strokeStyle='#417080';c.lineWidth=3;c.beginPath();c.arc(x,y,r,0,TAU);c.stroke()
 }
 line(x-92,y,x+92,y,'#5690a8');line(x,y-91,x,y+91,'#5690a8')
 if(g){
  const dx=clamp((g.x-st.x)*3,-76,76),dy=clamp((st.y-g.y)*3,-76,76)
  c.strokeStyle=aqua;c.lineWidth=6;c.beginPath();c.arc(x+dx,y+dy,12,0,TAU);c.stroke()
 }
 if(st.combat)for(const e of st.combat.enemies){
  rect(x+clamp((e.x-st.x)*3,-74,74)-6,y+clamp((st.y-e.y)*3,-74,74)-6,13,13,'#ff7454')
 }
 text(314,64,32,'NEXT',aqua)
 text(314,129,54,g?Math.max(0,Math.round(g.s-st.s))+' m':'—')
 text(314,174,26,st.escort?'LEG '+(st.leg+1)+' / '+st.path.spec.legs:'SECTOR 0'+(st.zone+1),orange)
}
function rightScreen(map,st){
 const {c,text,bar,line}=paint(map)
 const amount=st.escort?st.charge/100:clamp(st.hot+st.warp)
 text(114,56,29,st.escort?'POWER':'BOOST',aqua);text(114,121,55,Math.round(amount*100)+'%')
 bar(25,150,180,24,amount,st.escort?aqua:orange,10)
 c.save();c.translate(325,101);c.rotate(st.bank*.8+st.angle)
 c.strokeStyle='#427485';c.lineWidth=5;c.beginPath();c.arc(0,0,78,0,TAU);c.stroke()
 for(let j=-4;j<=4;j++)line(-56,j*13,56,j*13,j===0?aqua:'#315476',j===0?5:1.8)
 c.restore()
 line(290,101,313,101,orange,8);line(337,101,360,101,orange,8);line(325,88,325,114,white,5)
}
export function cockpitRig(parent){
 const root=group(parent)
 let wide=null,compact=null,last=-100,current=null,kind=''
 function update(st,cam){
  root.visible=st.inside
  if(!root.visible){last=-100;return}
  const t=st.t,narrow=cam.aspect<1.18
  const set=narrow?(compact??=buildDeck(root,true)):(wide??=buildDeck(root,false))
  if(current!==set){
   if(current)current.deck.visible=false
   current=set;set.deck.visible=true;last=-100
  }
  root.position.copy(cam.position);root.quaternion.copy(cam.quaternion)
  const f=Math.tan(cam.fov*PI/360)
  root.scale.set(f*cam.aspect,f,1)
  // The entire console is attached to the camera; the inner assembly moves
  // subtly under acceleration, without ever moving the sight or pilot controls.
  const kick=st.combat?.kick||0
  set.deck.position.set(-st.bank*.007,st.tilt*.016-kick*.004,-st.hot*.012)
  set.deck.rotation.z=-st.bank*.012+st.damage*.008*sin(37*t)
  const id=st.zone+':'+st.escort+':'+st.cleared+':'+st.setup.frame+':'+st.setup.paint+':'+st.setup.weapon
  if(kind!==id){
   copper.color.set(colors[st.setup.paint||0][1]||fleet[st.setup.frame].paint)
   light.color.set(emitters[st.setup.weapon].color).multiplyScalar(1.62)
  }
  if(t-last>=.044||t<last||kind!==id){
   last=t;kind=id;centerScreen(set.map,st)
   if(!narrow){leftScreen(set.sides[0],st);rightScreen(set.sides[1],st)}
  }
 }
 return {root,update}
}
