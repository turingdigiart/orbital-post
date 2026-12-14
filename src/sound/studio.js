import {makeRack} from './rack.js'
import {makeDrive} from './drive.js'
import {makeScore} from './score.js'
import {makeFoley} from './foley.js'

// The two games keep their own mix preferences, separately from progress.
// A remembered request to play still waits for a gesture on this page.
export function createStudio(edition='flight',contextFactory){
 const classic=edition==='classic',key='orbital-post.mix.'+edition+'.v1'
 const defaults={master:.78,music:.8,engine:.75,effects:.91}
 const levels={...defaults}
 let requested=false,permitted=false,frozen=false,asleep=false,error=false
 let ct,rack,drive,score,foley,timer,lastSink=false,revision=0,update=()=>{}
 let scene={},prior={},mode='',pending=false,snapshot=null
 const valid=x=>Number.isFinite(x)&&x>=0&&x<=1
 if(!contextFactory)try{
  const saved=JSON.parse(localStorage.getItem(key))
  if(typeof saved?.on==='boolean'&&Object.keys(levels).every(k=>valid(saved[k]))){
   requested=saved.on
   for(const k of Object.keys(levels))levels[k]=saved[k]
  }
 }catch{}
 function remember(){
  if(!contextFactory)try{localStorage.setItem(key,JSON.stringify({on:requested,...levels}))}catch{}
 }
 const volume=()=>levels.master>0&&(levels.music>0||levels.engine>0||levels.effects>0)
 const enabled=()=>requested&&permitted&&!error&&volume()
 const playing=()=>enabled()&&!frozen&&!asleep
 function clear(){
  prior={}
  mode=''
  if(!rack)return
  drive.stop();score.stop();foley.reset();rack.reset()
 }
 function preview(open){
  if(open){
   snapshot={prior,scene,mode}
   clear()
  }else if(snapshot){
   clear()
   ;({prior,scene,mode}=snapshot)
   snapshot=null
  }
 }
 function fail(){
  error=true;permitted=false;pending=false;lastSink=false
  if(rack){rack.mute(true);clear()}
  update()
 }
 function ensure(){
  if(ct&&rack&&ct.state!=='closed')return true
  ct=rack=drive=score=foley=undefined
  try{
   ct=contextFactory?contextFactory():new (window.AudioContext||window.webkitAudioContext)()
   rack=makeRack(ct,levels)
   drive=makeDrive(rack,classic)
   score=makeScore(rack,classic)
   foley=makeFoley(rack,classic)
   const source=ct
   if(ct.addEventListener)ct.addEventListener('statechange',()=>{
    if(source!==ct)return
    if(ct.state==='closed'||playing()&&!pending&&ct.state!=='running')fail()
    else update()
   })
   return true
  }catch{
   const partial=ct
   ct=rack=drive=score=foley=undefined
   if(!contextFactory&&partial?.close)partial.close().catch(()=>{})
   fail();return false
  }
 }
 function sync(){
  const live=playing(),seq=++revision
  clearTimeout(timer)
  if(live){
   if(!ensure())return false
   if(!lastSink){
    try{
     if(ct.state!=='running'){
      pending=true
      Promise.resolve(ct.resume()).then(()=>{
       if(seq!==revision)return
       pending=false
       if(ct.state!=='running')fail()
       else update()
      },()=>{if(seq===revision)fail()})
     }
     rack.mute(false)
    }catch{fail();return false}
   }
  }else if(rack){
   pending=false
   if(lastSink){
    const restore={prior,mode}
    clear();rack.mute(true)
    if(frozen||asleep){prior=restore.prior;mode=restore.mode}
   }
   if(!contextFactory)timer=setTimeout(()=>{
    if(seq===revision&&!playing()&&ct.state==='running')ct.suspend().catch(()=>{})
   },240)
  }
  lastSink=live
  update()
  return live
 }
 function toggle(on=!enabled()){
  if(on&&enabled()&&pending)return true
  requested=!!on;permitted=!!on;error=false
  if(on&&!volume()){
   if(!levels.master)levels.master=defaults.master
   if(!levels.music&&!levels.engine&&!levels.effects)
    for(const k of ['music','engine','effects'])levels[k]=defaults[k]
   if(rack)for(const k in levels)rack.setLevel(k,levels[k])
  }
  remember()
  sync()
  return enabled()
 }
 function activate(){
  if(requested&&!permitted&&!error&&volume()){
   permitted=true;sync()
  }
 }
 function freeze(value){
  if(frozen===!!value)return
  frozen=!!value
  sync()
 }
 function sleep(value){
  if(asleep===!!value)return
  asleep=!!value
  sync()
 }
 function setLevel(group,value){
  if(!Object.prototype.hasOwnProperty.call(levels,group)||!valid(value))return false
  const before=playing()
  levels[group]=value
  if(rack)rack.setLevel(group,value)
  remember()
  if(before!==playing())sync()
  else update()
  return true
 }
 function effect(kind,info={}){
  if(!playing()||!rack)return false
  if(typeof info==='number')info={combo:info}
  if(kind==='preview')info={...info,preview:true}
  if(snapshot&&!info.preview&&kind!=='on')return false
  const propulsion=kind==='boost'||kind==='glide'||kind==='launch'||kind==='preview'&&!info.gear
  if(info.preview)rack.stop('preview')
  if(!levels[propulsion?'engine':'effects'])return false
  return foley.effect(kind,info,scene)
 }
 function frame(s){
  scene=s
  if(!playing()||!rack)return
  const dock=s.mode==='hangar'
  const next=dock?'hangar':classic?'classic':s.ended?'end':'flight'
  if(next!==mode){
   if(mode==='hangar')rack.stop('preview')
   prior={}
   mode=next
  }
  const c=s.combat
  const chief=c?.enemies?.find(e=>e.chief)
  const data=chief?{...s,chief:chief.type}:s
  if(!classic&&!dock&&!s.ended&&!s.rewinding&&s.warpTime!==0){
   if(prior.back)effect('return')
   else if(c){
    if(chief&&prior.boss!==chief.type)effect('boss',{chief:chief.type})
    if(chief&&prior.boss===chief.type&&!!chief.guard!==prior.guard)effect('guard',{on:chief.guard})
    if(c.vent>0&&!prior.vent)effect('vent')
    if(c.vent<=0&&prior.vent)effect('ready')
    if(c.lock>=0&&prior.lock!==c.lock)effect('lock')
   }
  }
  prior={back:s.rewinding,vent:c?.vent>0,lock:c?.lock,boss:chief?.type,guard:!!chief?.guard}
  drive.frame(s)
  score.frame(data)
 }
 function stats(){
  return {enabled:enabled(),audible:playing()&&ct?.state==='running',requested,
   frozen,asleep,pending,error,levels:{...levels},state:ct?.state||'idle',
   loops:drive?.count||0,mode,active:0,...rack?.stats(),...score?.stats()}
 }
 return {toggle,activate,freeze,preview,sleep,frame,effect,setLevel,stats,clear,
  onChange(fn){update=fn;update()},get enabled(){return enabled()}}
}
