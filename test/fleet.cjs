'use strict'
const assert=require('node:assert/strict')
const {game:g,session,trial}=require('./simulation.cjs')
const {memory}=require('./career.cjs')
const same=(a,b)=>assert.deepEqual(JSON.parse(JSON.stringify(a)),JSON.parse(JSON.stringify(b)))
assert.equal(g.fleet.length,21)
for(const k of ['name','code','className'])assert.equal(new Set(g.fleet.map(f=>f[k])).size,21)
same(g.manifest.map(v=>v.length),[7,7,7])
same(g.fleet.slice(0,3).map(f=>f.family),[0,1,2])

// Construct a verifiable legacy backup from real gate and combat activity.
function legacy(data){
 const src={...data}
 for(const key of ['dash','guard','field','paint'])delete src[key]
 src.version=3;src.ships=src.ships.slice(0,3)
 src.checkpoints=src.checkpoints.map(r=>{
  if(!r)return null
  const {parries,evades,blocks,defensePoints,bestChain,...old}=r
  return {...old,score:old.score-defensePoints}
 })
 const raw=JSON.stringify(src)
 let n=2166136261
 for(let i=0;i<raw.length;i++)n=Math.imul(n^raw.charCodeAt(i),16777619)
 return JSON.stringify({format:'ORBITAL-POST-3',pilot:src,check:(n>>>0).toString(16).padStart(8,'0')})
}
const db=memory(),p=g.freshPilot(),relay=session((name,data)=>{if(name==='relay')assert.ok(g.bank(p,data))})
trial(0,'steady',2397,{engine:relay,stopAtRelay:true})
const prior=legacy(p)
assert.throws(()=>g.unpack(prior.replace('"version":3','"version":4')))
db.setItem(g.oldKey,prior)
const migrated=g.openStore(db),other=g.openStore(db)
assert.equal(db.getItem(g.saveKey),null)
assert.equal(migrated.pilot.checkpoints[0].leg,1)
assert.equal(migrated.pilot.checkpoints[0].parries,0)
same(migrated.pilot.ships.slice(0,3),[1,0,0])
assert.equal(migrated.pilot.ships.length,21)
assert.ok(migrated.mutate(q=>g.repaint(q,'paint',2)))
assert.equal(other.mutate(q=>g.repaint(q,'field',1)),false)
assert.equal(other.mode,'conflict')
assert.equal(db.getItem(g.oldKey),prior)
assert.equal(JSON.parse(db.getItem(g.saveKey)).format,'ORBITAL-POST-4')
assert.equal(g.openStore(db).pilot.paint,2)
const oldOnly=memory()
oldOnly.setItem(g.oldKey,prior)
const waiting=g.openStore(oldOnly)
oldOnly.setItem(g.oldKey,legacy({...p,revision:19}))
assert.equal(waiting.mutate(q=>g.repaint(q,'paint',3)),false)
assert.equal(waiting.mode,'conflict')
for(const patch of [{dash:0},{guard:7},{paint:-1},{field:4},{ships:p.ships.slice(1)},{frame:21}]){
 const before=migrated.exportData()
 assert.equal(migrated.mutate(q=>Object.assign(q,patch)),false)
 assert.equal(migrated.exportData(),before)
}
const resume=session((type,r)=>{if(type==='relay')assert.ok(migrated.mutate(q=>g.bank(q,r)))})
const result=trial(0,'steady',8127,{engine:resume,checkpoint:migrated.pilot.checkpoints[0]})
assert.ok(result.win&&migrated.mutate(q=>g.bank(q,result.receipt)))
const owned=migrated.pilot
for(const key of ['guard','dash']){
 const pilot=JSON.parse(JSON.stringify(owned))
 const fee=g.quote(key,0,1)
 const balance=g.funds(pilot)
 assert.ok(g.purchase(pilot,key,0,1))
 same(g.funds(pilot),balance.map((v,i)=>v-fee[i]))
 assert.equal(g.purchase(pilot,key,0,1),false)
 assert.ok(g.validPilot(pilot))
}
assert.ok(g.systems(6,6).capacity>g.systems().capacity&&g.systems(6,6).repair<g.systems().repair)
assert.ok(g.systems(6,6).cooldown<g.systems().cooldown&&g.systems(6,6).cost<g.systems().cost)
console.log('Old checkpoint, new format, stale writers, ranks and debit validation passed')

function rig(){
 const engine=session()
 engine.escort(0);return engine
}
for(const dt of [1/24,1/30,1/60,1/120]){
 const e=rig(),s=e.state
 assert.ok(e.dash(.6,.8));assert.equal(e.dash(1,0),false)
 assert.equal(e.roll(),false)
 for(let t=0;t<.23;t+=dt)e.simulate(dt)
 assert.ok(Math.abs(Math.hypot(s.x,s.y)-8)<.00001)
 assert.equal(s.defense.points,0)
 assert.equal(e.dash(1,0),false)
 e.control.guard=true;e.simulate(.05)
 assert.ok(s.defense.active);assert.equal(e.roll(),false)
 e.simulate(5);assert.ok(!s.defense.active&&s.defense.lock>0)
 e.simulate(4);assert.ok(!s.defense.active&&s.defense.energy>0)
 e.control.guard=false;e.simulate(.04)
 e.control.guard=true;e.simulate(.04)
 assert.ok(s.defense.active)
 e.pause(true);assert.ok(!e.control.guard)
 e.pause(false);e.simulate(.04);assert.ok(!s.defense.active)
}
const e=rig(),s=e.state
e.control.guard=true
for(let i=0;i<117;i++)e.simulate(.01)
const snapshot=JSON.stringify({d:s.defense,b:s.combat})
e.control.guard=false
for(let i=0;i<300;i++)e.simulate(.01)
assert.ok(e.rewind());e.simulate(2)
assert.equal(JSON.stringify({d:s.defense,b:s.combat}),snapshot)
assert.equal(e.control.guard,false)
e.simulate(.01)
assert.ok(!s.defense.active)
e.reset(false);assert.equal(s.defense,null);assert.equal(e.dash(),false)
console.log('Directional displacement, break, rearming, rewind and mode isolation passed')

for(const f of g.fleet){
 const setup=g.outfit(f.id,1,0,1)
 const pilot=trial(0,'steady',125,{engine:e,setup})
 assert.ok(pilot.win,'first route '+f.name)
 assert.ok(pilot.receipt.parries+pilot.receipt.evades>0)
 assert.ok(pilot.receipt.defensePoints>0)
}
const scores=[]
for(const level of [0,4,9,14]){
 const r=g.missions[level].recommended,setup=g.outfit(0,r,0,r)
 const run=tactics=>trial(level,'steady',71143,{engine:e,setup,tactics})
 const passive=run('none'),spam=run('spamRoll'),hold=run('hold'),active=run('timing')
 assert.ok(active.win)
 assert.ok(active.damage<passive.damage&&active.score>spam.score&&active.score>hold.score)
 assert.ok(active.receipt.parries>0&&active.receipt.evades>0)
 scores.push([level+1,passive.damage,spam.damage,hold.damage,active.damage,active.receipt.defensePoints])
}
console.log('All 21 test pilots completed route 1. Damage by fixed tactics, then precision reward:',scores)
