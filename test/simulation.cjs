'use strict'
// Run the same fixed-step engine as the client. Only drawing and audio are stubbed.
const path=require('node:path')
const vm=require('node:vm')
const {buildSync}=require('esbuild')
const three=path.resolve(path.dirname(require.resolve('three')),'../..')
const folder=path.resolve(__dirname,'../src/flight')
const source=buildSync({
 absWorkingDir:folder,
 stdin:{contents:"export {makeEngine} from '../src/flight/engine.js'; export * from '../src/flight/career.js'; export * from '../src/flight/combat.js'; export * from '../src/flight/defense.js'",resolveDir:__dirname},
 bundle:true,write:false,format:'cjs',platform:'node',nodePaths:[three]
}).outputFiles[0].text
const moduleProxy={exports:{}}
vm.runInNewContext(source,{module:moduleProxy,exports:moduleProxy.exports,console,require,process,performance,URL,Math,JSON,Object,Number,Array,String,Set,Map})
const game=moduleProxy.exports
function blank(){}
const light=()=>({position:{set:blank,copy:blank},color:{setHex:blank}})
function display(){
 const lights={}
 for(const key of ['hemi','key','back','under','rim','impulse'])lights[key]=light()
 return {lights,scene:{fog:light()},gates:{set:blank},debris:{set:blank},
  fx:{reset:blank,burst:blank},sound:{effect:blank,frame:blank,freeze:blank},makeDelivery:blank}
}
function session(events=blank){return game.makeEngine(null,events,display)}
function random(seed){return ()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}}
const profiles={
 novice:{lag:.51,error:8.2,hold:.67,roll:.19,drift:.31},
 regular:{lag:.31,error:5.6,hold:.81,roll:.46,drift:.26},
 skilled:{lag:.165,error:2.5,hold:.95,roll:.83,drift:.095},
 steady:{lag:.23,error:1.2,hold:1,roll:.88,drift:0},
 silent:{lag:.165,error:2.5,hold:0,roll:.83,drift:.095},
 idle:null,fireOnly:null
}
function trial(level,profile,seed=1,options={}){
 const e=options.engine||session(),s=e.state,p=e.control,r=random(seed),kit=options.setup||game.starter
 const settings=profiles[profile],dt=options.dt||1/30
 let cmd=0,nextUpdate=0,leg=-1,seen=0,taken=0,shots=0,hits=0,spawned=0
 const rows=[]
 const response=random(seed+1221)
 let delayed=-1,token=-1,release=0
 const method=options.tactics||(settings?'timing':'none')
 const accuracy={novice:.38,regular:.64,skilled:.89,steady:1}[profile]||0
 if(!e.escort(level,kit,options.checkpoint))throw Error('invalid trial')
 const report=()=>{
  if(leg!==s.leg||rows.at(-1)?.leg===leg)return
  const c=s.combat,m=s.path.spec
  rows.push({leg,zone:s.zone,task:m.task,blocks:s.defense.blocks,parries:s.defense.parries,evades:s.defense.evades,points:s.defense.points,gates:s.cleared,kills:c.kills,progress:game.progress(s),
   target:m.target,hull:c.hull,damage:c.taken,shots:c.shots,hits:c.hits,boss:c.bossDown,spawned:c.wave,seconds:s.courseTime})
  taken+=c.taken;shots+=c.shots;hits+=c.hits;spawned+=c.wave
 }
 while(!s.ended&&s.elapsed<280){
  const battle=s.combat
  if(leg!==s.leg){leg=s.leg;cmd=0;nextUpdate=0;delayed=token=-1;release=0}
  seen=Math.max(seen,battle.enemies.length+battle.bolts.length)
  if(settings&&s.courseTime>=nextUpdate){
   const {lag,error,hold,roll,drift}=settings,g=s.path.gates[Math.min(11,s.lastGate+1)]
   const nx=(r()*2-1)*error,ny=(r()*2-1)*error*.86
   if(!cmd||r()>=drift){p.ptr=true;p.steerX=g.x+nx;p.steerY=g.y+ny}
   if(method==='readRoll'&&battle.close>.18&&response()<roll)e.roll()
   p.fire=r()<hold
   cmd++;nextUpdate=s.courseTime+lag*(.66+r()*.68)
  }else if(!settings)p.fire=profile==='fireOnly'
  if(method==='spamRoll')e.roll()
  if(method==='hold')p.guard=true
  if(method==='timing'&&s.warpTime<0){
   // Use only the HUD signal, at a finite sample rate, without changing the flight.
   const b=game.threat(s),d=s.defense,g=s.path.gates[s.lastGate+1]
   if(s.t>=release)p.guard=false
   if(b&&b.token!==token){
    token=b.token;delayed=profile==='silent'?.285:response()<accuracy?.086+response()*.063:.014+response()*.37
   }
   if(b&&b.eta<=delayed&&!p.guard){
    const stepAside=b.token%3===0&&g&&(g.s-s.s)/s.speed>.58
    const moved=(stepAside||d.lock||d.energy<16)&&e.dash(g?g.x-s.x:1,g?g.y-s.y:0)
    if(!moved){
     if(!d.lock&&d.energy>=16){p.guard=true;release=s.t+b.eta+.056}
     else e.roll()
    }
    delayed=-1
   }
  }
  p.boost=!!options.boost
  e.simulate(dt)
  if(s.warpTime>=0&&!s.jump||s.ended)report()
  if(options.stopAtRelay&&s.warpTime>=0)break
 }
 const a=game.totals(s)
 return {level:level+1,win:+s.reach,leg:s.leg+1,reason:s.reason,score:s.score,shots,hits,
  kills:a.kills,kites:a.kites,boss:a.bosses,gates:a.gates,damage:taken,hull:s.combat.hull,shield:s.shield,
  seconds:+s.elapsed.toFixed(2),end:s.ended,spawned,peak:seen,rows,receipt:a}
}
module.exports={session,trial,profiles,game}
