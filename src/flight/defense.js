import {clamp,smooth} from './lib.js'
import {bounds} from './path.js'

// Every live value here is a primitive. A rewind snapshot must never refer to
// the current flight or to pointer events in a different timeline.
export const rollCover=.39,perfectDash=.17,perfectGuard=.16,dashTime=.22,hitRadius=2.65
export function defenseState(setup){
 return {energy:setup.capacity,lock:0,delay:0,active:false,held:false,armed:false,raise:0,age:4,
  cooldown:0,spent:false,fromX:0,fromY:0,toX:0,toY:0,dx:0,dy:0,flash:0,spark:0,fracture:0,
  bearingX:0,bearingY:0,chain:0,best:0,chainTime:0,parries:0,evades:0,blocks:0,points:0,
  reward:'',amount:0,show:0}
}
export function releaseField(d){
 if(!d)return
 if(d.active)d.delay=1.1
 d.active=d.armed=d.held=false
}
export function threat(st){
 const c=st.combat
 let nearest=null,best=Infinity
 if(!c)return null
 for(const b of c.bolts){
  if(!b.hostile||b.eta<=0)continue
  const t=Math.min(b.eta,.17)
  const dist=Math.hypot(b.tx-st.x-st.dx*t,b.ty-st.y-st.dy*t)
  if(dist>hitRadius+Math.max(.31,b.eta*3.6))continue
  if(b.eta>=best)continue
  best=b.eta;nearest=b
 }
 return nearest
}
export function startDash(st,x,y,notify){
 const d=st.defense,k=st.setup
 if(!d||st.auto||st.ended||st.paused||st.rewinding||st.warpTime>=0||st.t-st.rollTime<rollCover||
    d.active||d.cooldown>0||st.charge<k.cost||!Number.isFinite(x+y))return false
 let length=Math.hypot(x,y)
 if(length<.12){
  const b=threat(st)
  x=b?st.x-b.tx:0;y=b?st.y-b.ty:0
  if(Math.hypot(x,y)<.4){
   const g=st.path.gates[st.lastGate+1]
   x=g?g.x-st.x:-st.x;y=g?g.y-st.y:-st.y
  }
  if(Math.hypot(x,y)<.35){x=st.x<=0?1:-1;y=0}
  length=Math.hypot(x,y)
 }
 const delta=(start,sign,max)=>clamp(start+sign*k.range/length,-max,max)-start
 const dx=delta(st.x,x,bounds[0]),dy=delta(st.y,y,bounds[1])
 if(Math.hypot(dx,dy)<1)return false
 d.age=0;d.spent=false;d.fromX=st.x;d.fromY=st.y;d.toX=st.x+dx;d.toY=st.y+dy
 d.dx=dx;d.dy=dy;d.cooldown=k.cooldown;st.charge-=k.cost
 // Award only when an actual inbound round would have intersected the
 // pre-dash course. New rounds from the same emitter have their own token.
 for(const b of st.combat.bolts){
  if(b.hostile&&b.eta>0&&b.eta<=perfectDash+1e-6){
   b.evading=Math.hypot(st.x+st.dx*b.eta-b.tx,st.y+st.dy*b.eta-b.ty)<hitRadius
  }
 }
 st.dx=st.dy=0
 notify('dash',{x:st.x+dx,y:st.y+dy})
 return true
}
function breakField(st,notify){
 const d=st.defense
 d.energy=0;d.lock=st.setup.repair;d.active=d.armed=false;d.delay=0;d.fracture=1
 notify('shatter')
}
export function updateDefense(st,held,dt,notify){
 const d=st.defense,k=st.setup
 const old=d.age
 d.age+=dt
 for(const key of ['lock','delay','cooldown','chainTime','show'])d[key]=Math.max(0,d[key]-dt)
 if(!d.chainTime)d.chain=0
 d.spark=Math.max(0,d.spark-dt*2.7)
 d.fracture=Math.max(0,d.fracture-dt*1.6)
 d.flash=clamp(d.flash+(d.active?10:-5)*dt)
 if(!held)releaseField(d)
 else if(!d.held){
  d.held=true
  if(d.lock<=0&&d.energy>=15&&old>=dashTime&&st.t-st.rollTime>=rollCover){
   d.energy-=9;d.active=true;d.raise=0;d.armed=true
   notify('raise')
  }
 }
 if(d.active){
  d.raise+=dt;d.energy-=20*dt
  if(d.energy<=0)breakField(st,notify)
 }else if(!d.lock&&!d.delay)d.energy=Math.min(k.capacity,d.energy+dt*k.regen)
 // Fixed endpoints preserve dash distance at both low and high render rates.
 if(old>=dashTime)return false
 const p=smooth(0,1,d.age/dashTime)
 st.x=d.fromX+d.dx*p;st.y=d.fromY+d.dy*p
 return true
}
function reward(st,key,b,notify){
 const d=st.defense
 d[key]++;d.chain=Math.min(5,d.chain+1);d.chainTime=3
 d.best=Math.max(d.best,d.chain)
 const points=300+90*(d.chain-1)
 d.points+=points;st.score+=points
 d.reward=key;d.amount=points;d.show=1.38
 st.charge=Math.min(100,st.charge+14)
 st.combat.heat=Math.max(0,st.combat.heat-.48)
 st.combat.vent=0
 notify(key,b,points)
}
// Return true when the current impact was intercepted. Each token can debit
// the field or grant a perfect action only once, even inside a fan of bolts.
export function intercept(st,b,hit,notify,counter){
 const d=st.defense
 if(!d)return false
 if(b.stopped)return true
 const stopVolley=()=>{
  if(b.token===undefined)return
  for(const o of st.combat.bolts)if(o.hostile&&o.token===b.token)o.stopped=true
 }
 if(d.age<=dashTime+1e-6){
  if(!d.spent&&b.evading&&d.age<=perfectDash+1e-6){
   stopVolley();d.spent=true;d.spark=1;reward(st,'evades',b,notify)
  }
  return true
 }
 if(!hit||!d.active)return false
 stopVolley()
 d.spark=1;d.blocks++
 const rate=Math.max(1,Math.abs(b.dz||0))
 d.bearingX=clamp((b.tx-st.x)*.21-(b.dx||0)/rate*2.6,-.94,.94)
 d.bearingY=clamp((b.ty-st.y)*.21-(b.dy||0)/rate*2.6,-.9,.9)
 const precise=b.hostile&&d.armed&&d.raise<=perfectGuard+1e-6
 d.armed=false
 if(precise){
  d.energy=Math.min(st.setup.capacity,d.energy+11)
  counter?.(b)
  reward(st,'parries',b,notify)
 }else{
  d.energy-=31;notify('block',b)
  if(d.energy<=0)breakField(st,notify)
 }
 return true
}
