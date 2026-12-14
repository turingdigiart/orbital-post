'use strict'
const assert=require('node:assert/strict')
const {session,trial}=require('./simulation.cjs')

for(let level=0;level<3;level++){
 const e=session(),s=e.state
 const good=trial(level,'skilled',71143,{engine:e})
 assert.equal(good.win,1)
 assert.equal(s.reason,'delivery')
 assert.equal(s.stageDone,1)
 assert.ok(s.combat.kills&&s.cleared>=s.required)
 assert.equal(s.combat.bolts.length+s.combat.enemies.length,0)
 assert.equal(e.canRewind(),false)
 const silent=trial(level,'silent',71143,{engine:e})
 assert.equal(silent.win,0)
 assert.equal(silent.shots,0)
 assert.ok(silent.gates>=s.required)
 assert.equal(s.reason,'escort')
 const idle=trial(level,'idle',41,{engine:e})
 assert.equal(idle.win,0)
 assert.ok(idle.damage>=6)
 assert.equal(idle.reason,'hull')
 assert.equal(trial(level,'fireOnly',41,{engine:e}).win,0)
 for(const dt of [1/24,1/60]){
  const shots=trial(level,'skilled',81621,{engine:e,dt})
  assert.equal(shots.win,1)
  assert.ok(shots.hits>0)
 }
 console.log('Escort',level+1,'successful delivery, no-fire failure, inactive failure, 24/60 Hz checks')
}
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
