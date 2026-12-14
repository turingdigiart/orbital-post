// Persistent engine layers are bounded. Crossfade between hulls instead of
// rebuilding a graph whenever the player moves between tiles or cameras.
export function makeDrive(r,classic) {
 const {panner,gain,filter,source,clamp,ramp,engine,exterior,now}=r
 const speaker=filter('lowpass',10000,.1,engine)
 const oscillators=[]
 function bed(type,air=false){
  const p=panner(),g=gain(0,p),src=source(type)
  p.connect(speaker)
  const bp=air?filter('bandpass',270,.94,g):null
  src.connect(bp||g)
  if(air)src.start(0,r.dice()*2)
  else src.start()
  const pitch=air?bp.frequency:src.frequency
  let started=false
  function play(freq,vol,pan=0,tau=.09){
   const t=now()
   if(started)ramp(pitch,freq,t,tau)
   else{pitch.setValueAtTime(freq,t);started=true}
   ramp(g.gain,vol,t,tau)
   ramp(p.pan,clamp(pan,-1,1),t,tau)
  }
  play.quiet=()=>ramp(g.gain,0,now(),.024)
  oscillators.push(play)
  return play
 }
 const thrust=classic?[bed('felt')]:[bed('turbine'),bed('whine'),bed('freight')]
 const vane=bed(classic?'sine':'reed'),wake=bed('air',true),breeze=bed('air',true)
 const wall=bed('bass'),overtone=bed(classic?'bell':'string')
 const canopy=classic?null:bed('felt')
 let last=-1,stopped=true
 function stop(){
  for(const voice of oscillators)voice.quiet()
  stopped=true
  last=-1
 }
 function frame(s){
  const t=now()
  if(t-last<.021)return
  last=t
  const sin=Math.sin
  if(s.ended||s.mode==='hold'){
   if(!stopped)stop()
   return
  }
  stopped=false
  if(classic){
   const fly=s.mode==='fly',scan=s.mode==='scan'
   const u=clamp(((s.speed||180)-74)/360),x=clamp(s.x||0,-1,1)
   const near=fly?clamp(s.near||0):0
   const f=fly?102+85*u+53*near:scan?158+sin(t*6)*22:115
   thrust[0](f,fly?.034:scan?.018:0,x*.61)
   vane(f*1.505,fly?.017+near*.015:0,x*.67)
   wake(310+850*u,fly?.041+.07*near:0,x*.8)
   breeze(1880+460*sin(t*1.2),scan?.017:0,sin(t*3.1)*.47)
   const hz=[98,87.31,110,82.41,130.81,98][s.index||0]
   wall(hz,.008+near*.023,-.18)
   overtone(hz*3+.21,.004+.006*near,.33)
   return
  }
  const dock=s.mode==='hangar',id=s.setup?.frame??s.frame??0
  const speed=clamp((s.speed||0)/150),boost=s.hot||0,warp=s.warp||0
  const back=s.rewinding?1:0,zone=dock?0:s.zone||0
  const osc=sin(t*1.43+.5*sin(t*.07))
  const pitch=dock?.79+.015*osc:.71+.6*speed+.15*boost+.24*warp-.26*back
  const pan=clamp(-(s.bank||0)*.45-.2*sin(s.camTheta||0),-.8,.8)
  const inside=!dock&&s.camera===1
  const body=inside?.84:1,active=dock?.24:1-.58*back
  const hz=[69,92,48][id]*pitch*(1+.006*osc)
  ramp(speaker.frequency,inside?1150:9800,t,.075)
  ramp(exterior.frequency,inside?1480:14000,t,.075)
  for(let k=0;k<3;k++)thrust[k](hz,k===id?active*body*(.044+.028*boost):0,pan)
  vane(hz*[2.011,1.498,2.992][id]+.53*sin(t*1.8),(.018+.019*boost)*active,-.39*pan+.11)
  const drift=.73+.21*sin(t*.97)+.06*sin(t*2.4)
  wake(165+speed*343+boost*301+warp*725,(.083+.077*boost+.18*warp)*active,pan-.11)
  breeze(850+speed*920+boost*450,active*(.021+.041*boost)*drift,pan+.17)
  canopy(hz*2.007,inside?.038:0,pan*.17,.076)
  const base=[73.416,82.407,55][zone]
  const swell=zone===2?.55+.45*sin(t*1.91):.63+.37*sin(t*.46)
  wall(base+.42*sin(t*.21),dock?.013:.009+(.015+.016*zone)*swell,-.24)
  overtone(base*[3.001,4.006,1.502][zone],dock?.004:[.009,.012,.022][zone]*drift,.31+.28*sin(t*.8))
 }
 return {frame,stop,count:oscillators.length}
}
