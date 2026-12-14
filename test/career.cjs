'use strict'

const assert=require('node:assert/strict')
const {session,trial,game:g}=require('./simulation.cjs')
const snapshot=p=>JSON.parse(g.pack(p)).pilot
const values=p=>[...g.funds(p)]
const add=(a,b)=>a.map((v,i)=>v+b[i])
const spend=(a,b)=>a.map((v,i)=>v-b[i])
const same=(x,y)=>assert.deepEqual(JSON.parse(JSON.stringify(x)),JSON.parse(JSON.stringify(y)))
function memory(){
 const data=new Map()
 return {getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)}
}
// Follow one unbroken route. No materials, access, kills or scores are granted
// by the harness. Only normal steering and the game's shop API may advance it.
function campaign({index=0,profile='steady',seed=5230,until=15,onRelay=()=>{}}={}){
 const db=memory(),log=[],shop=g.openStore(db)
 let legs=0,bosses=0,enemies=0,best=0
 const engine=session((key,r)=>{
  if(key!=='relay')return
  const funds=values(shop.pilot)
  assert.ok(shop.mutate(p=>g.bank(p,r)).relay)
  assert.equal(shop.mutate(p=>g.bank(p,r)),false,'repeated relay')
  assert.deepEqual(values(shop.pilot),funds)
  same(g.openStore(db).pilot,shop.pilot)
  onRelay(shop.exportData(),r)
 })
 function buy(type,desired){
  while(shop.pilot[type][index]<desired){
   const before=shop.pilot,rank=before[type][index],cost=g.quote(type,index,rank)
   if(!shop.mutate(q=>g.purchase(q,type,index,rank)))break
   assert.deepEqual(values(shop.pilot),spend(values(before),cost))
   assert.equal(shop.pilot[type][index],rank+1)
   assert.equal(shop.pilot[type==='gear'?'weapon':'frame'],index)
   assert.equal(shop.mutate(q=>g.purchase(q,type,index,rank)),false)
  }
 }
 for(let level=0;level<until;level++){
  const mission=g.missions[level]
  assert.equal(shop.pilot.cleared,level)
  buy('gear',mission.recommended)
  buy('ships',level>=11?4:level>=8?3:level>=4?2:1)
  const p=shop.pilot,setup=g.equipped(p),before=values(p)
  const a=trial(level,profile,seed+level*131,{engine,setup})
  assert.equal(a.win,1,'route '+index+' at '+(level+1)+' / '+a.leg+' failed: '+a.reason)
  assert.equal(a.reason,'delivery')
  assert.equal(a.spawned,mission.count)
  assert.equal(a.rows.length,mission.legs)
  assert.equal(a.boss,Number(mission.chief>=0))
  for(const row of a.rows){
   const spec=mission.sections[row.leg]
   assert.equal(row.spawned,spec.size)
   assert.ok(row.gates>=spec.gates&&row.gates<=12&&row.progress>=spec.target&&row.hull>0)
  }
  assert.ok(a.seconds>=110+mission.world*23&&a.seconds<=140+mission.world*30)
  assert.ok(a.hits<=a.shots*(setup.weapon===2?3:1))
  const result=shop.mutate(q=>g.bank(q,a.receipt))
  assert.ok(result.first)
  assert.equal(result.base,Math.floor(a.score/68))
  assert.equal(result.extra,210+18*level)
  assert.equal(result.items[1]+result.items[2]+result.items[3],a.kills)
  assert.equal(result.items[2],a.kites)
  assert.equal(result.items[3],a.boss)
  assert.deepEqual(values(shop.pilot),add(before,result.items))
  assert.equal(shop.pilot.checkpoints[level],null)
  assert.equal(shop.pilot.wins[level],1)
  assert.equal(shop.pilot.bests[level],a.score)
  assert.equal(shop.mutate(q=>g.bank(q,a.receipt)),false,'repeated delivery')
  same(g.openStore(db).pilot,shop.pilot)
  log.push({level:level+1,airframe:setup.frame,rank:setup.frameRank,weapon:setup.weapon,power:setup.weaponRank,
   seconds:a.seconds,kills:a.kills,enemies:a.spawned,gates:a.gates,score:a.score,peak:a.peak,
   rewards:[...result.items],funds:values(shop.pilot)})
  best=Math.max(best,a.peak);legs+=a.rows.length;enemies+=a.spawned;bosses+=a.boss
 }
 assert.equal(shop.pilot.cleared,until)
 if(until===15){
  assert.equal(legs,75);assert.equal(enemies,510);assert.equal(bosses,3)
  assert.equal(shop.pilot.weapon,index);assert.equal(shop.pilot.frame,index)
  assert.equal(shop.pilot.gear[index],g.cap)
 }
 return {log,legs,enemies,bosses,peak:best,pilot:snapshot(shop.pilot),raw:shop.exportData()}
}

function validate(){
 const p=g.freshPilot(),db=memory(),first=g.openStore(db),other=g.openStore(db)
 assert.equal(first.mode,'local')
 assert.equal(g.purchase(p,'ships',0,1),false)
 assert.equal(g.selectPart(p,'gear',2),false)
 assert.equal(g.purchase(p,'unknown',0,1),false)
 assert.equal(g.bank(p,{level:1,leg:1,score:10}),false)
 assert.equal(g.bank(p,{level:0,leg:2,score:10}),false)
 assert.equal(first.mutate(q=>g.selectPart(q,'ships',0)),true)
 assert.equal(other.mutate(q=>g.selectPart(q,'gear',0)),false)
 assert.equal(other.mode,'conflict')
 const unchanged=first.exportData()
 for(const input of ['','{}','x'.repeat(16385),unchanged.replace('"credits":0','"credits":1'),unchanged.replace('"pilot":','"x":0,"pilot":')]){
  assert.equal(first.importData(input),false)
  assert.equal(first.exportData(),unchanged)
 }
 for(const patch of [{ships:[0,1,1]},{gear:[1,7,0]},{credits:1.5},{alloy:-1},{frame:1},
   {version:2},{wins:[1]},{unexpected:true},{cleared:15},{revision:Number.MAX_SAFE_INTEGER}]){
  assert.throws(()=>g.pack({...p,...patch}))
 }
 const edge=memory()
 edge.setItem(g.saveKey,g.pack({...p,revision:Number.MAX_SAFE_INTEGER-2}))
 const edgeStore=g.openStore(edge)
 assert.equal(edgeStore.mutate(q=>g.selectPart(q,'gear',0)),true)
 assert.equal(edgeStore.pilot.revision,0)
 assert.equal(edgeStore.mode,'local')
 db.setItem(g.saveKey,'invalid')
 const recover=g.openStore(db)
 assert.equal(recover.mode,'invalid')
 assert.ok(recover.mutate(q=>g.selectPart(q,'gear',0)))
 assert.equal(db.getItem(g.saveKey),'invalid')
 assert.ok(recover.importData(unchanged))
 assert.equal(recover.mode,'local')
 const denied=g.openStore({getItem(){throw Error('private mode')}})
 assert.equal(denied.mode,'memory')
 assert.ok(denied.mutate(q=>g.selectPart(q,'ships',0)))
 assert.equal(g.unpack(denied.exportData()).revision,1)
 for(const type of ['ships','gear']){
  for(let i=0;i<3;i++){
   const wealthy={...g.freshPilot(),credits:50000,alloy:2000,prism:2000,core:20}
   let old=g.equipped(wealthy)
   while(wealthy[type][i]<g.cap){
    const rank=wealthy[type][i]
    assert.ok(g.purchase(wealthy,type,i,rank))
    const now=g.equipped(wealthy)
    if(rank&&type==='gear')assert.ok(now.damage>old.damage&&now.heat<old.heat)
    if(rank&&type==='ships')assert.ok(now.hull>=old.hull&&now.turn>old.turn&&now.boost>old.boost)
    old=now
   }
   assert.equal(g.purchase(wealthy,type,i,g.cap),false)
   assert.equal(g.quote(type,i,g.cap),null)
   assert.equal(g.validPilot(wealthy),true)
  }
 }
 console.log('Progression: shop caps, debits, import validation, stale-tab protection and storage fallback passed')
}

if(require.main===module){
 validate()
 const a=campaign()
 console.log('Full career: '+a.legs+' legs, '+a.enemies+' opponents, '+a.bosses+' bosses, '+a.peak+' simultaneous combat objects')
}
module.exports={campaign,memory}
