import {clamp,mix,smooth,sin,cos} from './lib.js'
import {createPath} from './path.js'

// Distances use the flight corridor's local frame. Waves are triggered by
// distance, while maneuvering, warnings and projectiles use simulation seconds.
export const missions=[
 {name:'落日哨站',tag:'SUNSET RELAY',color:'#8ff5ff',accent:0x54dfff,radius:11.3,speed:68,
  target:4,gates:7,objective:'击落 4 架无人机',
  receiver:'致哨站值班员',letter:'太阳还没落山，你的信先到了。窗边那盆向日葵今天开了，信里夹了一片花瓣，送给你。',
  line:[[0,0],[10,4],[17,8],[5,8],[-10,3],[-16,-5],[-7,-11],[7,-8],[17,1],[10,10],[-4,8],[-12,-2]],
  waves:[[35,'dart',1],[339,'dart',-1],[635,'kite',1],[938,'dart',-1],[1200,'dart',1],[1450,'kite',-1],[1705,'dart',1]]},
 {name:'极光渡口',tag:'AURORA FERRY',color:'#9bfbd0',accent:0x59ffc9,radius:10.2,speed:72,
  target:4,gates:8,objective:'击落 4 架紫色菱翼机',
  receiver:'致冰海观测船',letter:'冰面轻轻响了三声，跟你小时候敲窗的暗号一样。明早渡船靠岸，我在蓝灯下等你。',
  line:[[0,0],[-12,7],[-17,-3],[-6,-12],[7,-7],[13,8],[0,13],[-15,6],[-12,-9],[5,-10],[17,3],[6,12]],
  waves:[[42,'kite',1],[210,'dart',-1],[381,'kite',-1],[665,'dart',1],[802,'kite',-1],[1050,'dart',1],[1190,'kite',1],[1480,'dart',-1],[1640,'kite',-1]]},
 {name:'暮潮之眼',tag:'EYE OF DUSK',color:'#ffc57e',accent:0xff9f43,radius:9.8,speed:75,
  target:1,gates:9,objective:'击破首领「暮潮之眼」',
  receiver:'致最后一班邮船',letter:'你问，黑洞那边还有人收信吗？这封回信绕了好大一圈才到你手里。我们一直都在。',
  line:[[0,0],[12,-7],[3,-13],[-14,-6],[-11,10],[6,13],[18,2],[9,-12],[-8,-9],[-16,6],[0,12],[14,3]],
  waves:[[33,'dart',-1],[155,'kite',1],[372,'dart',1],[532,'kite',-1],[743,'dart',1],[920,'crown',1],[1166,'dart',-1],[1488,'dart',1]]}
]
export const escortPaths=missions.map((m,i)=>createPath(i,m))
export const drones={
 dart:{name:'掠星机',hp:5,r:2.55,reload:2.02,delay:.68,value:320},
 kite:{name:'菱翼机',hp:9,r:3.42,reload:2.28,delay:.76,value:560},
 crown:{name:'暮潮之眼',hp:46,r:5.64,reload:1.83,delay:.82,value:2400}
}
const collectionKeys=['enemies','bolts','bursts']
export function copyCombat(c){
 if(!c)return null
 const out={...c}
 for(const key of collectionKeys)out[key]=c[key].map(o=>({...o}))
 return out
}
export function startCombat(){
 return {wave:0,kills:0,kites:0,bossDown:false,hull:3,shots:0,hits:0,taken:0,dodged:0,
  lock:-1,heat:0,cooldown:0,vent:0,kick:0,hitFlash:0,danger:0,close:0,
  enemies:[],bolts:[],bursts:[]}
}
export function progress(st){
 const c=st.combat
 return st.zone===0?c.kills:st.zone===1?c.kites:Number(c.bossDown)
}
export function clearCombat(c){
 c.enemies.length=c.bolts.length=c.bursts.length=0
 c.lock=-1;c.danger=c.kick=c.hitFlash=c.cooldown=c.vent=c.heat=0
}
function spawn(c,[start,type,side]){
 const p=drones[type],id=c.wave++
 c.enemies.push({id,type,side,age:0,hp:p.hp,maxHp:p.hp,r:p.r,flash:0,
  x:0,y:0,d:155,bank:0,wind:0,next:type==='crown'?1.47:type==='kite'?1.21:.88,px:0,py:0,volley:0})
}
function move(e,guide){
 const t=e.age,id=e.id,side=e.side,master=e.type==='crown',heavy=e.type==='kite'
 const arrive=smooth(0,master?2.1:1.24,t)
 const escape=master?0:smooth(5.6,6.8,t)
 const arc=heavy?sin(t*1.19+id)*4.3:sin(t*(master?.99:2.31)+id)*(master?7.6:6.3)
 const offset=master?0:side*(heavy?6.7:4.2)
 e.x=guide.x+offset+arc+side*((1-arrive)*21+escape*43)
 e.y=guide.y+(master?6+cos(t*1.42)*4:heavy?cos(t*1.93+id)*5.7:sin(t*1.43+id)*3.7)+escape*28
 e.d=mix(145,master?65:heavy?49:36,arrive)+4.9*sin(t*1.77+id)-escape*16
 e.bank=(heavy?.27:.47)*cos(t*(heavy?1.19:2.31)+id)+side*(.7*(1-arrive)+escape)
}
function launch(c,e){
 const master=e.type==='crown',heavy=e.type==='kite'
 const shots=master?[-1,0,1]:heavy?[-.55,0,.55]:[0]
 const crossing=master?.84:heavy?.87:1.02
 const vertical=master&&e.volley%2===1
 for(const k of shots){
  const targetX=e.px+(vertical?0:k*7.3),targetY=e.py+(vertical?k*7.3:0)
  c.bolts.push({hostile:true,x:e.x,y:e.y,d:e.d,dx:(targetX-e.x)/crossing,dy:(targetY-e.y)/crossing,
    dz:-e.d/crossing,age:0,side:k,tx:targetX,ty:targetY,source:e.id})
 }
 e.volley++
}
function aim(st,c){
 let best=null,rank=Infinity
 for(const e of c.enemies){
  const distance=Math.hypot(e.x-st.x,e.y-st.y)
  const cone=e.r+Math.min(12,e.d*.184)
  if(distance>cone+(e.id===c.lock?1.5:0)||e.d>112)continue
  const cost=distance*.48+e.d*.029-(e.id===c.lock?4:0)-(e.type==='crown'?3.5:e.type==='kite'&&st.zone===1?1.9:0)
  if(cost<rank){best=e;rank=cost}
 }
 c.lock=best?best.id:-1
 return best
}
function fire(st,c,enemy){
 // A small lead compensates for ordinary lateral drift. The pulse then flies
 // independently of the lock, so a fast turn or evasive move can still miss.
 const side=c.shots%2?-1:1, x=st.x+1.85*side, y=st.y-.28, d=1.9, dz=258
 const duration=((enemy?.d||74)-d)/dz
 const tx=enemy?enemy.x+clamp(enemy.vx,-16,16)*duration*.68:st.x+st.dx*.083
 const ty=enemy?enemy.y+clamp(enemy.vy,-16,16)*duration*.68:st.y+st.dy*.083
 c.bolts.push({hostile:false,x,y,d,dx:(tx-x)/duration,dy:(ty-y)/duration,dz,age:0,side})
 c.shots++;c.kick=1;c.cooldown+=.142;c.heat=clamp(c.heat+.083)
 if(c.heat>=.999)c.vent=.81
}
function resolveHit(st,c,e,notify){
 e.hp--;e.flash=1;c.hits++;c.hitFlash=1
 if(e.hp>0){notify('spark',e);return}
 c.kills++
 if(e.type==='kite')c.kites++
 if(e.type==='crown')c.bossDown=true
 const points=drones[e.type].value
 st.score+=points
 if(c.lock===e.id)c.lock=-1
 c.bursts.push({id:e.id,d:e.d,x:e.x,y:e.y,r:e.r,age:0})
 notify('destroy',e,points)
}
// Fixed 10 ms maximum steps. Collision tests use swept depth and interpolate
// at a crossing rather than relying on a projectile landing inside one frame.
export function stepCombat(st,held,dt,notify,hurt){
 const c=st.combat,m=missions[st.zone]
 while(c.wave<m.waves.length&&m.waves[c.wave][0]<=st.s)spawn(c,m.waves[c.wave])
 c.cooldown=Math.max(0,c.cooldown-dt);c.kick=Math.max(0,c.kick-dt*7.2)
 c.hitFlash=Math.max(0,c.hitFlash-dt*6.7)
 c.heat=Math.max(0,c.heat-dt*(c.vent>0?1.38:held?.094:.59))
 c.vent=Math.max(0,c.vent-dt);c.danger=0
 for(const b of c.bursts){b.age+=dt;b.d-=dt*st.speed*.41}
 while(c.bursts.length&&c.bursts[0].age>.78)c.bursts.shift()
 const guide=st.path.guide(st.s+35)
 for(let i=c.enemies.length-1;i>=0;i--){
  const e=c.enemies[i],p=drones[e.type],boss=e.type==='crown'
  if(!boss&&e.age>6.8){c.enemies.splice(i,1);continue}
  const lastX=e.x,lastY=e.y
  e.age+=dt;e.flash=Math.max(0,e.flash-7*dt)
  move(e,guide);e.vx=(e.x-lastX)/dt;e.vy=(e.y-lastY)/dt
  if(e.wind>0){
   e.wind=Math.max(0,e.wind-dt)
   if(!e.wind){
    launch(c,e);notify('incoming',e);e.next=e.age+p.reload-(boss&&e.hp<p.hp/2?.62:0)
   }
  }else if(e.age>=e.next&&(boss||e.age<5.03)){
   e.wind=p.delay;e.px=st.x;e.py=st.y
   notify('warn',e)
  }
  if(e.wind>0)c.danger=Math.max(c.danger,1-e.wind/p.delay)
 }
 const target=aim(st,c)
 if(held&&c.cooldown<=0&&c.vent<=0){fire(st,c,target);notify('shot',c.shots)}
 c.close=0
 for(let i=c.bolts.length-1;i>=0;i--){
  const b=c.bolts[i],d0=b.d
  b.x+=b.dx*dt;b.y+=b.dy*dt;b.d+=b.dz*dt;b.age+=dt
  let remove=b.age>2.4||b.d>159
  if(b.hostile){
   if(Math.hypot(st.x-b.tx,st.y-b.ty)<4.4)c.close=Math.max(c.close,1-b.d/80)
   if(b.d<=0){
    remove=true
    if(Math.hypot(st.x-b.tx,st.y-b.ty)<2.65){
     if(st.t-st.rollTime<.773){
      if(st.t-st.lastDodge>.3){c.dodged++;st.score+=100;st.lastDodge=st.t;notify('evade',b,100)}
     }else if(st.t-st.impactTime>=1.14){
      hurt(b)
      if(st.ended)return
     }
    }
   }
  }else{
   for(const e of c.enemies){
    if(e.hp<=0||e.d<d0-e.r||e.d>b.d+e.r)continue
    const backward=clamp((b.d-e.d)/b.dz,0,dt)
    const dx=b.x-backward*b.dx-e.x,dy=b.y-backward*b.dy-e.y,dz=b.d-backward*b.dz-e.d
    if(dx*dx+dy*dy+dz*dz<e.r*e.r){
     resolveHit(st,c,e,notify);remove=true;break
    }
   }
  }
  if(remove)c.bolts.splice(i,1)
 }
 for(let i=c.enemies.length-1;i>=0;i--)if(c.enemies[i].hp<=0)c.enemies.splice(i,1)
}
