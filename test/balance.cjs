'use strict'
const assert=require('node:assert/strict')
const {trial,profiles,session}=require('./simulation.cjs')
const runs=Number(process.argv[2]||32)
assert.ok(Number.isInteger(runs)&&runs>0)
const engine=session(),table=[]
for(let level=0;level<3;level++){
 for(const profile of Object.keys(profiles)){
  const n=profiles[profile]?runs:1
  const data=Array.from({length:n},(_,i)=>trial(level,profile,(i+1)*47513+8247,{engine}))
  const mean=key=>Number((data.reduce((s,a)=>s+a[key],0)/n).toFixed(2))
  assert.ok(data.every(s=>s.end&&s.hits<=s.shots&&s.hull>=0))
  if(['silent','idle','fireOnly'].includes(profile))assert.equal(mean('win'),0)
  const row={level:level+1,profile,runs:n,wins:data.reduce((s,a)=>s+a.win,0)}
  for(const k of ['gates','kills','kites','boss','damage','hull','shield','seconds'])row[k]=mean(k)
  table.push(row)
 }
}
console.table(table)
