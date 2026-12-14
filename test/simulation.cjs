'use strict'
// The same engine as the offline build, with presentation-only services replaced.
// No WebGL context, browser clock, frame scheduling, or game state overrides.
const path=require('node:path')
const vm=require('node:vm')
const {buildSync}=require('esbuild')
const three=path.resolve(path.dirname(require.resolve('three')),'../..')
const source=buildSync({
 absWorkingDir:path.resolve(__dirname,'../src/flight'),
 entryPoints:['engine.js'],bundle:true,write:false,format:'cjs',platform:'node',
 nodePaths:[three]
}).outputFiles[0].text
const moduleProxy={exports:{}}
vm.runInNewContext(source,{module:moduleProxy,exports:moduleProxy.exports,console,require,process,performance,URL})
const {makeEngine}=moduleProxy.exports
function blank(){}
const light=()=>({position:{set:blank,copy:blank},color:{setHex:blank}})
function display(){
 const lights={}
 for(const key of ['hemi','key','back','under','rim','impulse'])lights[key]=light()
 return {lights,scene:{fog:light()},gates:{set:blank},debris:{set:blank},
  fx:{reset:blank,burst:blank},sound:{effect:blank,frame:blank,freeze:blank},makeDelivery:blank}
}
function session(events=blank){
 return makeEngine(null,events,display)
}
function random(seed){
 return ()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
}
const profiles={
 novice:{lag:.55,error:9.2,hold:.63,roll:.15,drift:.43},
 regular:{lag:.315,error:5.6,hold:.81,roll:.46,drift:.26},
 skilled:{lag:.165,error:2.5,hold:.95,roll:.83,drift:.095},
 silent:{lag:.165,error:2.5,hold:0,roll:.83,drift:.095},
 idle:null,
 fireOnly:null
}
function trial(level,profile,seed=1,options={}){
 const e=options.engine||session(),s=e.state,p=e.control,r=random(seed)
 const settings=profiles[profile]
 let cmd=0,nextUpdate=0
 e.escort(level)
 const dt=options.dt||1/30
 while(!s.ended&&s.courseTime<60){
  const battle=s.combat
  if(settings&&s.courseTime>=nextUpdate){
   const {lag,error,hold,roll,drift}=settings,g=s.path.gates[Math.min(11,s.lastGate+1)]
   // A delayed pilot with imperfect positioning. Only steering, firing and
   // rolling inputs are applied, like a player dragging on the display.
   const nx=(r()*2-1)*error,ny=(r()*2-1)*error*.86
   if(!cmd||r()>=drift){
    p.ptr=true;p.steerX=g.x+nx;p.steerY=g.y+ny
   }
   if(battle.close>.18&&r()<roll)e.roll()
   p.fire=r()<hold
   cmd++
   nextUpdate=s.courseTime+lag*(.66+r()*.68)
  }else if(!settings)p.fire=profile==='fireOnly'
  e.simulate(dt)
 }
 const b=s.combat
 return {win:+s.reach,gates:s.cleared,reason:s.reason,score:s.score,shots:b.shots,hits:b.hits,
  kills:b.kills,kites:b.kites,boss:+b.bossDown,damage:b.taken,hull:b.hull,shield:s.shield,
  seconds:s.courseTime,end:s.ended}
}
module.exports={session,trial,profiles}
