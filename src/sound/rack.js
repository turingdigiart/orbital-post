// Every excitation is made here. No decoded samples, impulse responses or worklet imports.
export function makeRack(ctx, levels) {
 const now=()=>ctx.currentTime, min=Math.min, max=Math.max
 const clamp=(x,a=0,b=1)=>min(b,max(a,x))
 const gain=(n,to)=>{
  const g=ctx.createGain()
  g.gain.value=n
  if(to)g.connect(to)
  return g
 }
 const filter=(type,f,q,to)=>{
  const node=ctx.createBiquadFilter()
  node.type=type
  node.frequency.value=f
  node.Q.value=q
  node.connect(to)
  return node
 }
 function panner(){
  if(ctx.createStereoPanner)return ctx.createStereoPanner()
  const mono=gain(1)
  mono.pan={setValueAtTime(){},linearRampToValueAtTime(){},setTargetAtTime(){}}
  return mono
 }
 const ramp=(param,n,t,tau=.018)=>param.setTargetAtTime(n,t,tau)
 const ceiling=ctx.createWaveShaper()
 const transfer=new Float32Array(2049)
 for(let i=0;i<transfer.length;i++)transfer[i]=.83*Math.tanh((i-1024)/644)
 ceiling.curve=transfer
 ceiling.oversample='2x'
 ceiling.connect(ctx.destination)
 const master=gain(levels.master,ceiling)
 // Release fades act on the dry path AND the two stereo returns.
 const fade=gain(0,master)
 const hp=filter('highpass',38,.15,fade)
 const glue=ctx.createDynamicsCompressor()
 glue.threshold.value=-15;glue.knee.value=13;glue.ratio.value=3
 glue.attack.value=.006;glue.release.value=.145;glue.connect(hp)
 const groups={}
 for(const k of ['music','engine','effects'])groups[k]=gain(levels[k],glue)
 const music=gain(1,groups.music),engine=gain(1,groups.engine),effects=groups.effects
 const exterior=filter('lowpass',14000,.12,effects)
 const channels={music,engine,effects,exterior}
 // A pair of dark, short reflections for depth. No feedback tail across re-entry.
 const returns=[]
 for(const [time,pan,vol] of [[.113,-.77,.147],[.177,.68,.109]]){
  for(const group of ['music','effects']){
   const p=panner()
   p.pan.value=pan
   const wet=gain(1,hp)
   p.connect(wet)
   returns.push({group,param:wet.gain})
   const tail=filter('lowpass',2650,.18,p)
   const d=ctx.createDelay(.22)
   d.delayTime.value=time
   d.connect(tail)
   groups[group].connect(gain(group==='music'?vol:vol*.55,d))
  }
 }
 // Partition noise generation from gameplay randomness.
 let seed=0x2b7e1516
 const dice=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
 const noise=ctx.createBuffer(1,Math.round(ctx.sampleRate*2.37),ctx.sampleRate)
 const a=noise.getChannelData(0)
 for(let i=0;i<a.length;i++)a[i]=2*dice()-1
 const partials={
  felt:[1,.46,.117,.07,.034,.085,.02,.018],
  string:[1,.31,.27,.09,.06,.096,.03,.014,.045],
  bell:[1,.07,.085,.029,.21,.04,.01,.01,.025,.08],
  brass:[1,.86,.58,.47,.28,.15,.21,.08,.07,.07,.04,.028],
  bass:[1,.61,.29,.16,.095,.04,.03],
  reed:[1,.06,.39,.05,.19,.034,.096,.009,.042],
  pulse:[.8,.13,.24,.49,.11,.33,.066,.09,.037,.09],
  turbine:[.57,.74,.45,.13,.19,.08,.26,.09,.21,.045,.04,.055,.015,.04],
  whine:[.37,.12,.61,.084,.2,.067,.16,.09,.056,.023,.076],
  freight:[1,.35,.66,.45,.1,.077,.43,.02,.07,.14,.11,.03,.04,.055,.074]
 }
 const waves={}
 for(const [name,values] of Object.entries(partials)){
  const real=new Float32Array(values.length+1), imag=real.slice()
  values.forEach((v,j)=>{
   const phase=j*j*.57
   real[j+1]=Math.cos(phase)*v
   imag[j+1]=Math.sin(phase)*v
  })
  waves[name]=ctx.createPeriodicWave(real,imag)
 }
 function source(type){
  if(type==='air'){
   const n=ctx.createBufferSource()
   n.buffer=noise
   n.loop=true
   return n
  }
  const osc=ctx.createOscillator()
  if(waves[type])osc.setPeriodicWave(waves[type])
  else osc.type=type
  return osc
 }
 // A note's release gain is independent of its envelope. This also cancels
 // future attacks exactly when focus is lost while rendering ahead of time.
 let notes=[],peak=0,planned=0,evicted=0,declined=0
 const cap=36
 function retire(n,t){
  if(n.done)return
  n.done=true
  const end=t+.016
  n.kill.gain.setValueAtTime(1,t)
  n.kill.gain.linearRampToValueAtTime(0,end)
  n.osc.stop(max(end,n.t+.001))
 }
 function trim(t){notes=notes.filter(n=>!n.done&&n.end>t)}
 function note(type,hz,len,vol,options={}){
  const {bus='effects',delay=0,at=now()+.004,pan=0,toPan=pan,to=hz,
    attack=.006,sustain=.42,hold=.24,sweep=.76,cut=0,q=.6,
    priority=bus==='music'?1:2,family=''}=options
  if(levels[bus==='exterior'?'effects':bus]===0)return
  const start=now(),t=max(start,at+delay),end=t+len
  trim(start)
  if(notes.length>=cap){
   let i=0
   for(let j=1;j<notes.length;j++){
    const x=notes[j],y=notes[i]
    if(x.priority<y.priority||x.priority===y.priority&&x.end<y.end)i=j
   }
   if(notes[i].priority>priority){declined++;return}
   retire(notes.splice(i,1)[0],start)
   evicted++
  }
  const side=panner()
  side.pan.setValueAtTime(clamp(pan,-1,1),t)
  if(toPan!==pan)side.pan.linearRampToValueAtTime(clamp(toPan,-1,1),end)
  side.connect(channels[bus])
  const kill=gain(1,side),env=gain(0,kill)
  const osc=source(type)
  const air=type==='air'
  const node=air?filter('bandpass',hz,q,env):cut?filter('lowpass',cut,.14,env):env
  osc.connect(node)
  const f=air?node.frequency:osc.frequency
  f.setValueAtTime(hz,t)
  if(to!==hz)f.exponentialRampToValueAtTime(to,t+len*sweep)
  const amp=env.gain
  const hit=t+min(len*.7,attack)
  const tail=max(hit+.0001,t+len*hold)
  amp.setValueAtTime(0,t)
  amp.linearRampToValueAtTime(vol,hit)
  amp.exponentialRampToValueAtTime(max(.00001,vol*sustain),tail)
  amp.exponentialRampToValueAtTime(.00001,end)
  amp.linearRampToValueAtTime(0,end+.004)
  const n={osc,kill,end:end+.005,t,priority,bus,family,done:false}
  notes.push(n)
  planned++
  peak=max(peak,notes.length)
  osc.onended=()=>{
   n.done=true
   osc.disconnect();env.disconnect();kill.disconnect();side.disconnect()
   if(node!==env)node.disconnect()
  }
  if(air)osc.start(t,dice()*2)
  else osc.start(t)
  osc.stop(n.end)
 }
 function stop(family=''){
  const t=now()
  for(const n of notes)if(!family||n.family===family)retire(n,t)
  trim(t)
 }
 function duck(depth=.5,length=.18){
  if(!levels.effects)return
  const t=now()
  for(const [node,n] of [[music,depth],[engine,Math.sqrt(depth)]]){
   const param=node.gain
   param.cancelScheduledValues(t)
   ramp(param,n,t,.017)
   ramp(param,1,t+length,.102)
  }
 }
 function resetDuck(t){
  for(const bus of [engine,music]){
   bus.gain.cancelScheduledValues(t)
   ramp(bus.gain,1,t,.023)
  }
 }
 function setLevel(key,n){
  const t=now()
  ramp(key==='master'?master.gain:groups[key].gain,n,t,.012)
  if(!n&&key!=='master'){
   if(key==='effects')resetDuck(t)
   for(const voice of notes){
    if(voice.bus===key||key==='effects'&&voice.bus==='exterior')retire(voice,t)
   }
   trim(t)
  }
  for(const {group,param} of returns)if(group===key){
   param.cancelScheduledValues(t)
   ramp(param,n?1:0,t,.016)
  }
 }
 function reset(){
  const t=now()
  stop();resetDuck(t)
  for(const {group,param} of returns){
   param.cancelScheduledValues(t)
   ramp(param,0,t,.004)
   if(levels[group])ramp(param,1,t+.18,.028)
  }
 }
 function mute(value){
  const t=now()
  ramp(fade.gain,value?0:1,t,value?.007:.023)
  for(const {group,param} of returns){
   param.cancelScheduledValues(t)
   if(value||!levels[group])ramp(param,0,t,.005)
   else ramp(param,1,t+.18,.035)
  }
  if(value){stop();resetDuck(t)}
 }
 function stats(){
  trim(now())
  return {active:notes.length,peak,cap,planned,evicted,declined}
 }
 return {source,reset,panner,filter,gain,ramp,note,clamp,dice,ctx,engine,exterior,now,duck,mute,setLevel,stats,stop}
}
