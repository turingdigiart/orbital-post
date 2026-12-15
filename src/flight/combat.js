import {clamp,mix,smooth,sin,cos,rng,fill} from './lib.js'
import {hitRadius,rollCover,intercept} from './defense.js'
import {createPath} from './path.js'
import {missions,starter} from './career.js'
export {missions}

// The flight corridor has fixed geometry. Every relay varies its gate line,
// obstacle seed, scenery, objective and the spacing of approaching groups.
export function escortRoute(level,leg){
 const m=missions[level].sections[leg],random=rng(1337+level*997+leg*479)
 const phase=random()*6.28,amplitude=12.3+level*.35,twist=(level+2*leg)%3
 const line=fill(12,j=>{
  if(!j)return [0,0]
  let a=j*(.85+twist*.26)+phase,b=j*(1.42-twist*.22)-phase
  const x=amplitude*sin(a)+cos(b)*3.6,y=amplitude*.68*cos(b)+sin(a*.71)*2.1
  return [Math.round(x),Math.round(y)]
 })
 const radius=11.7-level*.202-(leg%2)*.31
 const waves=[],chief=m.boss>=0
 const n=m.size-Number(chief)
 for(let j=0;j<n;j++){
   const progress=n===1?0:j/(n-1)
   let t=50+progress*1630+(random()-.5)*78
   if(leg%3===1&&j%2===1)t-=Math.min(140,1080/n)
   if(leg%3===2&&j>0)t+=78*sin(progress*6.28)
   const kind=m.task==='salvage'&&j%2===0||(j+leg)%4===1||level>=5&&(j+leg)%4===3||level>=10&&j%5===2?'kite':'dart'
   if(m.task==='collect')t=t*.71+446
   if(m.task==='sweep')t=t*.88
   waves.push([Math.max(18,Math.round(t)),kind,(j+leg)%2?1:-1])
 }
 if(chief)waves.push([115,['halo','mirror','crown'][m.boss],1])
 waves.sort((a,b)=>a[0]-b[0])
 return createPath(m.zone,{...m,radius,line,waves,seed:level*907+leg*503})
}
export const drones={
 dart:{name:'掠星机',hp:43,r:2.55,reload:2.19,delay:.72,value:320},
 kite:{name:'菱翼机',hp:62,r:3.42,reload:2.43,delay:.82,value:560},
 halo:{name:'日轮守钟人',hp:930,r:6.2,reload:2.07,delay:.92,value:2400,chief:true},
 mirror:{name:'冰镜织者',hp:1730,r:6.3,reload:1.95,delay:.86,value:3000,chief:true},
 crown:{name:'暮潮之眼',hp:2010,r:6.1,reload:1.81,delay:.82,value:3600,chief:true}
}
const collectionKeys=['enemies','bolts','bursts']
export function copyCombat(c){
 if(!c)return null
 const out={...c}
 for(const key of collectionKeys)out[key]=c[key].map(o=>({...o}))
 return out
}
export function startCombat(setup=starter){
 return {setup,wave:0,kills:0,kites:0,bossDown:false,hull:setup.hull,shots:0,hits:0,taken:0,dodged:0,
  lock:-1,heat:0,cooldown:0,vent:0,kick:0,hitFlash:0,danger:0,close:0,
  enemies:[],bolts:[],bursts:[]}
}
export function progress(st){
 const c=st.combat,task=st.path.spec.task
 if(task==='chief')return Number(c.bossDown)
 if(task==='collect')return st.mail
 if(task==='precision')return c.kills+Math.floor(st.perfect/3)
 if(task==='salvage')return c.kites
 return c.kills
}
export function clearCombat(c){
 c.enemies.length=c.bolts.length=c.bursts.length=0
 c.lock=-1;c.danger=c.kick=c.hitFlash=c.cooldown=c.vent=c.heat=0
}
function spawn(c,[start,type,side],level,leg){
 const p=drones[type],id=c.wave++,chief=!!p.chief
 const introductory=!level&&leg<2&&id%2||level<3&&id%3===1
 const hp=chief?p.hp:Math.round(p.hp*(1+level*.087+level*level*.0125))
 c.enemies.push({id,type,chief,side,age:0,hp,maxHp:hp,r:p.r,flash:0,guard:false,breach:0,
  x:0,y:0,d:155,bank:0,wind:0,next:chief?1.11:introductory?1.51:type==='kite'?.59:.36,px:0,py:0,volley:0})
}
function move(e,guide){
 const t=e.age,id=e.id,side=e.side,master=e.chief,heavy=e.type==='kite'
 const arrive=smooth(0,master?1.7:1.18,t)
 const escape=master?0:smooth(5.7,6.9,t)
 const arc=heavy?sin(t*1.19+id)*4.3:sin(t*(master?.99:2.31)+id)*(master?7.6:6.3)
 const offset=master?0:side*(heavy?6.7:4.2)
 e.x=guide.x+offset+arc+side*((1-arrive)*21+escape*43)
 e.y=guide.y+(master?5+cos(t*1.42)*3.6:heavy?cos(t*1.93+id)*5.7:sin(t*1.43+id)*3.7)+escape*28
 e.d=mix(145,master?65:heavy?49:36,arrive)+4.9*sin(t*1.77+id)-escape*16
 e.bank=(heavy?.27:.47)*cos(t*(heavy?1.19:2.31)+id)+side*(.7*(1-arrive)+escape)
 e.guard=e.breach<=0&&e.type==='crown'&&e.age>3&&e.age%5.5<.82
}
function launch(st,c,e){
 const master=e.chief,heavy=e.type==='kite'
 const shots=e.type==='mirror'?[-2,-1,0,1,2]:e.type==='crown'?[-1.6,-.8,0,.8,1.6]:master?[-1,0,1]:heavy?[-.55,0,.55]:[0]
 const crossing=(master?.82:heavy?.91:.96)-st.level*.008
 const commit=master?.43:Math.max(.43,.61-.012*st.level)
 const token=e.id*128+e.volley
 const a=e.type==='mirror'?Math.PI*(e.volley%2?.75:.25):e.type==='crown'?e.volley*1.14:master&&e.volley%2===1?Math.PI/2:0
 for(const k of shots){
  const targetX=e.px+cos(a)*k*6.9,targetY=e.py+sin(a)*k*6.9
  c.bolts.push({hostile:true,x:e.x,y:e.y,d:e.d,dx:(targetX-e.x)/crossing,dy:(targetY-e.y)/crossing,
    dz:-e.d/crossing,age:0,side:k,tx:targetX,ty:targetY,source:e.id,token,
    ox:targetX-e.px,oy:targetY-e.py,master,commit,eta:crossing})
 }
 e.volley++
}
// Follow a moving pilot during the charge and the first part of flight.
// At commitment the impact point is frozen; last-second changes in direction
// work. Every projectile in a fan has the same expiry, with its own offset.
function pursue(st,b){
 const t=b.eta
 if(t<=b.commit)return
 const gain=(b.master?.36:.21)+.008*st.level
 b.tx=st.x+b.ox+clamp(st.dx,-18,18)*t*gain
 b.ty=st.y+b.oy+clamp(st.dy,-18,18)*t*gain
 b.dx=(b.tx-b.x)/t;b.dy=(b.ty-b.y)/t
}
function aim(st,c){
 let best=null,rank=Infinity
 for(const e of c.enemies){
  const distance=Math.hypot(e.x-st.x,e.y-st.y)
  const cone=e.r+Math.min(12,e.d*.192)
  if(distance>cone+(e.id===c.lock?1.5:0)||e.d>112)continue
  const cost=distance*.48+e.d*.029-(e.id===c.lock?4:0)-(e.chief&&!e.guard?6:e.type==='kite'?1:0)+(e.guard?12:0)
  if(cost<rank){best=e;rank=cost}
 }
 c.lock=best?best.id:-1
 return best
}
function fire(st,c,lock){
 const kit=c.setup,w=kit.weapon
 const others=w===1&&lock?c.enemies.filter(e=>e!==lock&&e.d<112&&Math.hypot(e.x-st.x,e.y-st.y)<21):[]
 for(let k=0;k<kit.count;k++){
  const enemy=k?others[k-1]||lock:lock
  const side=w===1?[0,-1,1][k]:c.shots%2?-1:1
  const x=st.x+1.85*side,y=st.y-.28,d=1.9,dz=w===2?323:258
  const duration=Math.max(.05,((enemy?.d||74)-d)/dz)
  const scatter=k&&enemy===lock?side*(lock?2.12:6.2):0
  const tx=enemy?enemy.x+clamp(enemy.vx,-16,16)*duration*.68:st.x+st.dx*.083
  const ty=enemy?enemy.y+clamp(enemy.vy,-16,16)*duration*.68:st.y+st.dy*.083
  c.bolts.push({hostile:false,w,x,y,d,dx:(tx+scatter-x)/duration,dy:(ty-y)/duration,dz,age:0,side,
    damage:kit.damage,hitMask:0,left:w===2?3:1})
  c.shots++
 }
 c.kick=1;c.cooldown+=kit.period;c.heat=clamp(c.heat+kit.heat)
 if(c.heat>=.999)c.vent=kit.vent
}
function retaliate(st,b,notify){
 const c=st.combat
 const e=c.enemies.find(o=>o.id===b.source&&o.hp>0)||c.enemies.find(o=>o.hp>0)
 if(!e)return
 const damage=e.chief?Math.min(Math.round(e.maxHp*.056),st.setup.damage*2):Math.min(e.maxHp,st.setup.damage*4)
 e.breach=1.15;e.guard=false
 // Resolve the pulse immediately. The luminous arc is visual only.
 c.bursts.push({id:e.id,d:e.d,x:e.x,y:e.y,r:e.r,age:0,reflected:true})
 resolveHit(st,c,e,{damage,counter:true},notify)
}
function resolveHit(st,c,e,b,notify){
 if(e.guard)return
 e.hp=Math.max(0,e.hp-b.damage);e.flash=1;if(!b.counter)c.hits++;c.hitFlash=1
 if(e.hp>0){notify('spark',e);return}
 c.kills++
 if(e.type==='kite')c.kites++
 if(e.chief)c.bossDown=true
 const points=drones[e.type].value
 st.score+=points
 if(c.lock===e.id)c.lock=-1
 c.bursts.push({id:e.id,d:e.d,x:e.x,y:e.y,r:e.r,age:0})
 notify('destroy',e,points)
}
// A relay has at most nine spawns. One bit per enemy keeps a piercing ring
// from hitting the same craft twice during consecutive simulation steps.
export function stepCombat(st,held,dt,notify,hurt){
 const c=st.combat,m=st.path.spec
 while(c.wave<m.waves.length&&m.waves[c.wave][0]<=st.s)spawn(c,m.waves[c.wave],st.level,st.leg)
 c.cooldown=Math.max(0,c.cooldown-dt);c.kick=Math.max(0,c.kick-dt*7.2)
 c.hitFlash=Math.max(0,c.hitFlash-dt*6.7)
 c.heat=Math.max(0,c.heat-dt*(c.vent>0?1.1/c.setup.vent:held?.094:.59))
 c.vent=Math.max(0,c.vent-dt);c.danger=0
 for(const b of c.bursts){b.age+=dt;b.d-=dt*st.speed*.41}
 while(c.bursts.length&&c.bursts[0].age>.78)c.bursts.shift()
 const guide=st.path.guide(st.s+35)
 for(let i=c.enemies.length-1;i>=0;i--){
  const e=c.enemies[i],p=drones[e.type],boss=e.chief
  if(!boss&&e.age>6.9){c.enemies.splice(i,1);continue}
  const lastX=e.x,lastY=e.y
  e.age+=dt;e.flash=Math.max(0,e.flash-7*dt)
  e.breach=Math.max(0,e.breach-dt);move(e,guide);e.vx=(e.x-lastX)/dt;e.vy=(e.y-lastY)/dt
  if(e.wind>0){
   e.px=st.x;e.py=st.y;e.wind=Math.max(0,e.wind-dt)
   if(!e.wind){
    launch(st,c,e);notify('incoming',e);e.next=e.age+p.reload-(boss?.3+(e.hp<p.hp/2?.41:0):.024*st.level)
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
  if(b.hostile){pursue(st,b);b.eta=Math.max(0,b.eta-dt)}
  b.x+=b.dx*dt;b.y+=b.dy*dt;b.d+=b.dz*dt;b.age+=dt
  let remove=b.age>2.4||b.d>159
  if(b.hostile){
   if(Math.hypot(st.x-b.tx,st.y-b.ty)<4.4)c.close=Math.max(c.close,1-b.d/80)
   if(b.d<=0){
    remove=true
    const hit=Math.hypot(st.x-b.tx,st.y-b.ty)<hitRadius
    if(!intercept(st,b,hit,notify,o=>retaliate(st,o,notify))&&hit){
     if(st.t-st.rollTime<rollCover){
      if(st.t-st.lastDodge>.3){c.dodged++;st.score+=100;st.lastDodge=st.t;notify('evade',b,100)}
     }else if(st.t-st.impactTime>=1.14){
      hurt(b);if(st.ended)return
     }
    }
   }
  }else{
   for(const e of c.enemies){
    if(e.hp<=0||b.hitMask&1<<e.id||e.d<d0-e.r-1||e.d>b.d+e.r+1)continue
    const backward=clamp((b.d-e.d)/b.dz,0,dt)
    const dx=b.x-backward*b.dx-e.x,dy=b.y-backward*b.dy-e.y,dz=b.d-backward*b.dz-e.d
    if(dx*dx+dy*dy+dz*dz<(e.r+(b.w===2?.92:0))**2){
     resolveHit(st,c,e,b,notify)
     b.hitMask|=1<<e.id
     if(--b.left<=0){remove=true;break}
    }
   }
  }
  if(remove)c.bolts.splice(i,1)
 }
 for(let i=c.enemies.length-1;i>=0;i--)if(c.enemies[i].hp<=0)c.enemies.splice(i,1)
}
