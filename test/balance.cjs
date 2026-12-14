'use strict'

const assert=require('node:assert/strict')
const {trial,profiles,session,game:g}=require('./simulation.cjs')
const {campaign}=require('./career.cjs')
const runs=Number(process.argv[2]||2)
assert.ok(Number.isInteger(runs)&&runs>0)
const engine=session(),table=[]

for(let index=0;index<3;index++){
 const sequence=campaign({index})
 console.table(sequence.log.map(({rewards,funds,...row})=>row))
 assert.equal(sequence.legs,75)
 assert.equal(sequence.bosses,3)
 assert.ok(sequence.log.every(a=>a.peak<=64))
}
for(let level=0;level<15;level++){
 const rank=g.missions[level].recommended,setup=g.outfit(0,rank,0,rank)
 const row={level:level+1,rank}
 for(const profile of Object.keys(profiles)){
  const n=profiles[profile]?runs:1
  const data=Array.from({length:n},(_,i)=>trial(level,profile,(i+1)*47513+8247,{engine,setup}))
  assert.ok(data.every(s=>s.end&&s.hits<=s.shots&&s.hull>=0&&s.peak<=64))
  row[profile]=data.reduce((s,a)=>s+a.win,0)+'/'+n
  if(['silent','idle','fireOnly'].includes(profile))assert.ok(data.every(a=>!a.win))
  if(profile==='steady')assert.ok(data.every(a=>a.win))
 }
 const base=trial(level,'steady',5230+level*131,{engine})
 row.starter=base.win?'clear':base.reason
 if([9,14].includes(level))assert.equal(base.win,0)
 table.push(row)
}
console.table(table)
console.log('The samples model fixed control errors and lag, not observed player completion rates.')
