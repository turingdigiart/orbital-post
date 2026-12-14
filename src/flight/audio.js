import {clamp,mix} from './lib.js'
// Synthesised motor, bell, pad and radio chimes. No network or media files.
export function soundStudio(){
 let ctx=null,out,engine,sub,air,gate,pan,enabled=false,saved=false,sequence=0,beat=0,sector=0,rhythm
 const Hz=m=>440*Math.pow(2,(m-69)/12)
 function setup(){
  if(ctx)return
  ctx=new (window.AudioContext||window.webkitAudioContext)()
  out=ctx.createGain();out.gain.value=.56
  let comp=ctx.createDynamicsCompressor();comp.threshold.value=-18;comp.ratio.value=7;out.connect(comp);comp.connect(ctx.destination)
  function oscillator(shape,hz,level){
   let o=ctx.createOscillator(),g=ctx.createGain();o.type=shape;o.frequency.value=hz;g.gain.value=level;o.connect(g);g.connect(out);o.start();return {o,g}
  }
  engine=oscillator('triangle',65,.105);sub=oscillator('sine',36,.064)
  const buffer=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate),data=buffer.getChannelData(0)
  for(let j=0;j<data.length;j++)data[j]=Math.random()*2-1
  let src=ctx.createBufferSource();src.buffer=buffer;src.loop=true
  air=ctx.createBiquadFilter();air.type='lowpass';air.frequency.value=420
  gate=ctx.createGain();gate.gain.value=.084;pan=ctx.createStereoPanner?ctx.createStereoPanner():ctx.createGain();
  src.connect(air);air.connect(gate);gate.connect(pan);pan.connect(out);src.start()
  beat=ctx.currentTime+.07;
 }
 function play(hz,len=.3,g=.055,delay=0,type='sine',target=0,attack=.009){
  if(!enabled||!ctx)return
  let o=ctx.createOscillator(),v=ctx.createGain(),t=ctx.currentTime+delay
  o.type=type;o.frequency.setValueAtTime(hz,t);if(target)o.frequency.exponentialRampToValueAtTime(target,t+len)
  v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(g,t+attack);v.gain.exponentialRampToValueAtTime(.0001,t+len)
  o.connect(v);v.connect(out);o.start(t);o.stop(t+len+.025);
 }
 function motif(a,vol=.096,step=.093){a.forEach((k,j)=>play(Hz(k),.81,vol,j*step))}
 function toggle(b=!enabled){
  try{setup();enabled=b;if(b){ctx.resume();beat=ctx.currentTime+.01;motif([57,64,69],.055)}else ctx.suspend();return enabled}catch{return false}
 }
 function effect(name,v=0){
  if(!enabled||!ctx)return
  if(name==='shot'){play(760,.136,.063,0,'triangle',114,.003);play(158,.091,.07,0,'sine',80)}
  if(name==='spark')play(1480,.084,.036,0,'sine',670,.002)
  if(name==='destroy'){play(128,.48,.16,0,'sawtooth',26);play(97,.61,.26,.01,'sine',31);motif([72,79],.056,.04)}
  if(name==='warn'){play(487,.12,.052);play(487,.12,.052,.167)}
  if(name==='incoming')play(302,.22,.073,0,'triangle',69)
  if(name==='evade')play(298,.31,.073,0,'sine',790)
  if(name==='gate'){motif([62+(v%4)*2,69+(v%4)*2,74+(v%4)*2],.07,.047);play(245,.34,.101,0,'triangle',63)}
  if(name==='bonus'){motif([81,85,88],.07,.055)}
  if(name==='hit'){play(124,.58,.31,0,'sawtooth',23);play(95,.9,.37,0,'sine',28);play(284,.24,.15,.03,'triangle',68)}
  if(name==='roll'){play(225,.54,.098,0,'sine',48);play(68,.46,.086,.25,'triangle',416)}
  if(name==='boost')play(56,.83,.126,0,'triangle',182)
  if(name==='rewind'){
   play(681,1.23,.092,0,'sine',56,.252);play(198,1.68,.095,.045,'triangle',39,.531)
   ;[81,76,74,69,64,62,57,52].forEach((m,j)=>play(Hz(m),.46,.059,.095*j,'sine',Hz(m-1),.096))
  }
  if(name==='warp'){play(104,1.82,.14,0,'triangle',912,.46);play(53,2.11,.32,.25,'sine',102,.58);play(440,.89,.163,1.21,'triangle',44);motif([50,57,62,64,69,74],.061,.135)}
  if(name==='clear')motif([57,62,66,69,74,76,81],.108,.128)
  if(name==='dispatch'){
    motif([62,69,74,78,81,86],.097,.129)
    play(98,1.9,.061,0,'sine',392,.42);play(294,2.07,.081,.35,'sine',293,.43)
  }
  if(name==='lost')motif([62,57,52,50],.106,.176)
 }
 const chords=[[38,50,57,61,64,69],[35,47,54,57,62,66],[31,43,50,54,57,62],[33,45,52,57,62,64]]
 function frame(speed,turn,surge,warp,stage){
  if(!enabled||!ctx||ctx.state!=='running')return;
  const t=ctx.currentTime
  engine.o.frequency.setTargetAtTime(46+speed*.255+warp*68,t,.113)
  sub.o.frequency.setTargetAtTime(28+speed*.084,t,.135)
  engine.g.gain.setTargetAtTime(.074+.035*surge+.046*warp,t,.05)
  air.frequency.setTargetAtTime(350+surge*1280+warp*3120,t,.124);
  gate.gain.setTargetAtTime(.104+.132*surge+.238*warp,t,.087);
  if(pan.pan)pan.pan.setTargetAtTime(clamp(turn*.6,-1,1),t,.12)
  if(beat<t-.44)beat=t+.02
  while(beat<t+.09){
    let chord=chords[(Math.floor(sequence/16)+stage)%4],n=sequence%16,delay=Math.max(0,beat-t)
    if(n===0)chord.slice(1).forEach((v,j)=>play(Hz(v),5.1,.034-j*.003,delay,'sine',0,.631))
    if(n%4===0){
     play(Hz(chord[0]),.87,.123,delay,'triangle',0,.048)
     play(112,.252,.113,delay,'sine',36)
    }
    if(n%2===0||surge>.43){
     let idx=[1,3,2,3,4,2,3,5,2,4,5,3,4,3,2,3][n];
     play(Hz(chord[idx]+(stage===1?12:0)),.812,n%2?.021:.042,delay)
    }
    if(n===3||n===11)play(Hz(chord[4]+12),1.41,.034,delay,'sine')
    sequence++;beat+=.1795
  }
 }
 function freeze(v){if(enabled&&ctx){if(v)ctx.suspend();else{ctx.resume();beat=ctx.currentTime+.04}}}
 return {effect,toggle,frame,freeze,get enabled(){return enabled}}
}
