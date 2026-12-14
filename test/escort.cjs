'use strict'
const assert=require('node:assert/strict')
const {session,trial,game:g}=require('./simulation.cjs')

const paths=new Set(),types=new Set()
for(const m of g.missions){
 assert.equal(m.count,20+m.level*2)
 assert.equal(m.legs,4+Math.floor(m.level/5))
 let enemies=0
 for(const leg of m.sections){
  const route=g.escortRoute(m.level,leg.leg),spec=route.spec
  assert.equal(route.gates.length,12)
  assert.equal(spec.waves.length,leg.size)
  assert.equal(spec.waves.filter(([,t])=>g.drones[t].chief).length,Number(leg.boss>=0))
  if(leg.boss>=0){
   assert.ok(leg.final)
   const type=spec.waves.find(([,t])=>g.drones[t].chief)[1]
   assert.equal(g.drones[type].name,g.bosses[m.chief])
   assert.equal(m.level,4+leg.boss*5)
  }
  types.add(leg.task)
  paths.add(JSON.stringify(spec.line))
  enemies+=leg.size
 }
 assert.equal(enemies,m.count)
}
assert.equal(paths.size,75)
assert.deepEqual([...types].sort(),['chief','collect','patrol','precision','salvage','sweep'])
for(const level of [0,4,9,14]){
 const e=session(),s=e.state,m=g.missions[level],rank=m.recommended,setup=g.outfit(0,rank,0,rank)
 const run=(profile,dt=1/30)=>trial(level,profile,71143,{engine:e,setup,dt})
 const good=run('steady')
 assert.equal(good.win,1)
 assert.equal(s.reason,'delivery')
 assert.equal(s.stageDone,m.legs)
 assert.equal(good.boss,Number(m.chief>=0))
 assert.equal(good.spawned,m.count)
 assert.ok(s.combat.kills&&s.cleared>=s.required)
 assert.equal(s.combat.bolts.length+s.combat.enemies.length,0)
 assert.equal(e.canRewind(),false)
 const silent=run('silent')
 assert.equal(silent.win,0)
 assert.equal(silent.shots,0)
 assert.ok(silent.gates>=s.required)
 assert.equal(s.reason,'escort')
 const idle=run('idle')
 assert.equal(idle.win,0)
 assert.ok(idle.damage>=setup.hull+3)
 assert.equal(idle.reason,'hull')
 assert.equal(run('fireOnly').win,0)
 for(const dt of [1/24,1/60]){
  const shots=run('steady',dt)
  assert.equal(shots.win,1)
  assert.ok(shots.hits>0)
 }
 console.log('Escort',level+1,'successful delivery, no-fire failure, inactive failure, 24/60 Hz checks')
}
const pilot=g.freshPilot()
const relay=session((key,r)=>{if(key==='relay')assert.ok(g.bank(pilot,r))})
trial(0,'steady',139,{engine:relay,stopAtRelay:true})
const checkpoint=pilot.checkpoints[0]
assert.equal(checkpoint.leg,1)
const before=g.pack(pilot)
assert.equal(trial(0,'idle',193,{engine:relay,checkpoint}).win,0)
assert.equal(g.pack(pilot),before)
assert.equal(relay.escort(1,g.starter,checkpoint),false)
assert.equal(relay.escort(-1),false)
assert.ok(relay.escort(0,g.starter,checkpoint))
assert.equal(relay.state.shield,3)
assert.equal(relay.state.combat.hull,g.starter.hull)
assert.equal(relay.state.charge,100)
assert.equal(relay.state.rewindLeft,1)
assert.equal(relay.state.score,checkpoint.score)
const retry=trial(0,'steady',139,{engine:relay,checkpoint})
assert.equal(retry.win,1)
assert.equal(retry.rows.length,3)
assert.equal(retry.gates,checkpoint.gates+retry.rows.reduce((n,v)=>n+v.gates,0))
assert.equal(retry.kills,checkpoint.kills+retry.rows.reduce((n,v)=>n+v.kills,0))
assert.ok(g.bank(pilot,retry.receipt).first)
const rerun=trial(0,'steady',257,{engine:relay})
assert.equal(rerun.win,1)
const second=g.bank(pilot,rerun.receipt)
assert.equal(second.first,false)
assert.equal(second.base,Math.floor(rerun.score/125))
assert.equal(second.extra,0)
assert.equal(pilot.cleared,1)
assert.equal(pilot.wins[0],2)
console.log('Checkpoint restoration, single settlement and replay rewards passed')

const e=session(),s=e.state,p=e.control
const frame=()=>e.simulate(.01)
e.escort(0)
p.fire=true
for(let i=0;i<123;i++)frame()
const freeze=JSON.stringify(s.combat),t=s.t
e.pause(true);e.simulate(.91)
assert.equal(s.t,t);assert.equal(JSON.stringify(s.combat),freeze);assert.equal(p.fire,false)
e.pause(false);p.fire=true
let vented=false
for(let i=0;i<300;i++){
 frame()
 if(s.combat.vent>.26){
  const count=s.combat.shots
  frame();i++
  assert.equal(s.combat.shots,count);vented=true
 }
}
assert.ok(vented)
const points=s.score,battle=s.combat,shots=battle.shots,kills=battle.kills,damage=battle.taken
assert.ok(points>0&&kills>0)
assert.equal(e.rewind(),true)
assert.equal(p.fire,false)
e.simulate(2)
assert.ok(Math.abs(s.t-t)<.00001)
assert.equal(JSON.stringify(s.combat),freeze)
assert.equal(e.rewind(),false)
p.fire=true
for(let i=0;i<300;i++)frame()
assert.equal(s.score,points)
assert.equal(s.combat.shots,shots)
assert.equal(s.combat.kills,kills)
assert.equal(s.combat.taken,damage)
console.log('Combat rewind restored all projectiles, cooldowns, enemies and adjudicated rewards')
e.escort(1)
assert.equal(p.fire,false)
assert.equal(s.score,0)
assert.equal(s.combat.enemies.length+s.combat.bolts.length,0)
assert.equal(s.combat.hull+s.shield,6)
assert.equal(s.rewindLeft,1)
e.simulate(20)
assert.ok(s.ended&&!s.reach)
assert.equal(e.rewind(),true)
e.simulate(2)
assert.ok(!s.ended&&s.combat.hull>0&&!s.rewinding)
e.reset(true,0)
assert.equal(s.combat,null)
assert.equal(s.escort,false)
assert.equal(e.canRewind(),false)
e.reset(false,0,false,true)
assert.equal(s.expert,true)
assert.equal(s.combat,null)
console.log('Retry, rescue after failure, and isolation from automatic / express routes passed')
