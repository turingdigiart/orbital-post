// Two through-composed phrase sets. A 16th-note clock follows audio time,
// not display refresh. Chords and ornaments rotate over an eight-bar period.
export function makeScore(r,classic){
 const {note,now}=r,hz=m=>440*2**((m-69)/12)
 // root MIDI, transpositions of four chords, scale, tempo, melodic contour
 const charts=[
  [38,[0,-2,-5,-7],[0,2,3,5,7,9,10],106,[4,6,8,7,4,2,3,4,6,5,4,1,0,1,4,5]],
  [40,[0,3,-5,-2],[0,2,3,5,7,8,10],118,[7,4,5,9,8,7,5,2,4,7,9,11,7,8,4,1]],
  [33,[0,1,5,-2],[0,1,3,5,7,8,10],112,[2,1,4,0,5,4,7,8,4,2,1,0,4,7,6,4]],
  [38,[0,5,-2,7],[0,2,4,6,7,9,11],86,[4,6,7,8,5,4,2,1,4,3,4,0,2,4,6,5]]
 ]
 const paper=[
  [43,[0,-5,2,-2],[0,2,4,5,7,9,11],78,[0,2,4,6,5,4,2,1,2,0,3,2,5,7,4,1]],
  [41,[0,5,2,7],[0,2,4,6,7,9,11],82,[4,5,8,7,5,4,2,4,6,7,9,4,2,3,4,0]],
  [45,[0,-2,-5,-7],[0,2,3,5,7,9,10],87,[2,1,0,4,7,5,4,6,8,7,4,2,1,2,4,5]],
  [40,[0,5,3,-2],[0,2,3,5,7,8,10],74,[7,6,4,1,0,2,4,7,8,7,5,2,4,3,2,1]],
  [48,[0,-3,-5,-7],[0,2,4,5,7,9,11],91,[0,2,5,4,6,5,4,1,4,2,1,0,2,4,6,7]],
  [43,[0,-2,5,2],[0,2,4,5,7,9,11],81,[4,7,2,5,6,4,0,2,7,4,5,3,2,1,0,4]]
 ]
 const degree=(scale,n)=>scale[(n%7+7)%7]+12*Math.floor(n/7)
 function schedule(at,step,s,chart){
  const [root,shifts,scale]=chart
  const bar=Math.floor(step/16),i=step%16,phrase=bar%8
  const shift=shifts[Math.floor(phrase*.5)]
  const key=root+shift,dock=s.mode==='hangar'
  const boss=s.chief,threat=!!boss||s.combat?.enemies?.length>0
  const flying=s.mode==='fly',soft=dock||classic,hot=s.hot>.58
  const heavy=boss==='crown',glass=boss==='mirror',sun=boss==='halo'
  const tide=s.zone===2&&!soft
  const variant=classic||dock?0:((s.level||0)*3+(s.leg||0)+Math.floor(cursor/128))%4
  const base={at,bus:'music',priority:1,family:'score'}
  const play=(voice,m,len,vol,pan,opts={})=>note(voice,hz(m),len,vol,{...base,pan,...opts})
  const hit=(voice,f,len,vol,opts)=>note(voice,f,len,vol,{...base,...opts})
  if(i===0||i===8){
   const change=i===8&&bar%2===1
   const third=scale.includes((shift+16)%12)?4:3
   // Two moving upper parts, open fifths on the darker passages.
   const top=change?14:7
   const swell={attack:.22,sustain:.82,hold:.64,cut:1250}
   play('string',key+12+top,2.13,.027,-.48,swell)
   play('reed',key+12+(change?7:third),2.14,.024,.46,swell)
   if(soft)play('felt',key+(change?7:0),1.69,.078,-.036,{attack:.024,sustain:.49,hold:.51})
  }
  if(soft){
   if((i===0||i===6||i===10||i===14)||(flying&&i%4===0)){
    const pattern=i===0?0:i===6?1:i===10?2:i===14?3:2
    const n=chart[4][(pattern+4*(bar%4)+(bar>=4?5:0))%16]
    const melody=root+12+degree(scale,n)
    const vol=i===0?.079:i===14?.042:.061
    play(classic?'felt':'string',melody,1.24,vol,i===10?-.29:.23,{attack:.012,cut:2500})
    if((bar+i)%3===1)play('bell',melody+12,.87,.014,-.5,{delay:.016,cut:3500})
   }
   if((i===4||i===12)&&(bar%2||flying||dock)){
    play('reed',key+19,1.22,.031,-.38,{attack:.085,sustain:.57,hold:.47})
    hit('air',1170,.23,.019,{pan:.36,q:.7})
   }
   if(flying&&i%4===2)play('bell',key+24+(i===6?7:0),.47,.023,i===6?.58:-.54,{cut:3600})
   return
  }
  // Flight: syncopated low pulse, brush, rim and a varying, off-centre lead.
  // Solar uses a 3+3+2 accent. Mirror answers on the offbeat. The void
  // leaves a half-bar of space before its second, heavier downbeat.
  const accents=heavy?[0,8,11]:glass?[0,7,12]:sun?[0,6,12]:tide?[0,10]:[[0,6,10],[0,7,11],[0,5,10],[0,6,12]][variant]
  if(accents.includes(i)||!heavy&&(threat||hot)&&i===14){
   hit('sine',164,.31,i===0?.177:.127,{to:48,attack:.002,sustain:.63,hold:.33,sweep:.29,priority:2})
   hit('air',1175,.056,.075,{to:470,q:1.3})
  }
  if((heavy?i===8:glass?i===5||i===13:i===4||i===12)){
   hit('air',2330,.21,.079,{to:1120,pan:.16,q:.82})
   hit('felt',219,.151,.063,{to:145,attack:.003})
  }
  if((i%4===2||!heavy&&(hot||boss)&&i%4===3)&&(!tide||i>=8)){
   hit('air',i%4===2?5430:4020,.09,i%4===2?.024:.014,{pan:i%8===2?-.45:.54,q:1.24})
  }
  if(heavy?i===0||i===8||i===11:i===0||i===6||i===10||i===14||boss&&i===3){
   const add=i===6?7:i===14?12:0
   play('bass',key+add,i===0?.73:.39,i===0?.104:.077,.01,
    {attack:.014,sustain:.72,hold:.55,cut:boss?890:510,priority:2})
  }
  if((i===2||i===5||i===9||i===13||(i===15&&bar%2))&&(!tide||i!==5)&&(!heavy||i===13)){
   const j=i===2?0:i===5?1:i===9?2:i===13?3:4
   const n=chart[4][(j+4*(bar%4)+(phrase>=4?7:0)+3*variant)%16]
   const m=root+12+degree(scale,n)
   const v=(i===15?.037:.068)*(threat?.72:1)
   play(boss?'pulse':s.zone===1?'bell':'felt',m,.86,v,j%2?-.32:.33,
    {attack:.012,cut:boss?1650:3080,sustain:.49,hold:.27})
   if(i===2&&phrase%2===0)play('string',m+12,1.53,.021,-.44,{attack:.073,cut:2400})
  }
  if(heavy&&(i===0||i===8||i===11)){
   const n=i===0?0:i===8?1:-2
   play('freight',root+n,i===0?1.4:.73,.098,-.14,{attack:.104,sustain:.81,hold:.59,cut:803})
   play('brass',root+n+12,.92,.055,.22,{attack:.131,cut:1000})
  }else if(glass&&(i===2||i===5||i===9||i===14)){
   const n=i===2?19:i===5?18:i===9?12:14
   play('bell',root+12+n,.76,.064,.52,{attack:.009,cut:4100})
   play('felt',root+12+n,.54,.038,-.55,{delay:.147})
  }else if(sun&&(i===0||i===6||i===12)){
   const n=i===0?7:i===6?12:19
   play('brass',root+n,.78,.088,-.32,{attack:.049,cut:1710})
   play('bell',root+n+12,.67,.037,.36,{delay:.074,cut:2480})
  }
 }
 let next=-1,cursor=0,key=-1,tempo=0
 function stop(){
  next=-1;cursor=0;key=-1;tempo=0
  r.stop('score')
 }
 function frame(s){
  if(s.ended||s.rewinding||s.mode==='hold'){
   if(next!==-1)stop()
   return
  }
  const t=now(),id=classic?s.index||0:s.mode==='hangar'?3:s.zone||0
  const chart=(classic?paper:charts)[id]
  if(key!==id){
   if(key>=0)stop()
   next=t+.014;key=id
  }
  tempo=chart[3]+(s.chief?12:classic&&s.mode==='fly'?9:0)
  const length=15/tempo
  if(next<t-.035){
   const missed=Math.ceil((t-next)/length)
   next+=missed*length;cursor+=missed
  }
  while(next<t+.152){
   schedule(Math.max(t+.003,next)+(cursor%2?.012:0),cursor%128,s,chart)
   cursor++;next+=length
  }
 }
 return {frame,stop,stats:()=>({chart:key,step:cursor,tempo})}
}
