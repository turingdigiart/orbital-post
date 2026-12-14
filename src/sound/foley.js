// Postmarks, envelopes, airlocks and passage cues share the four-note call.
// Each call uses the player's current scene and hull. Repeated sounds have a
// minimum spacing, a small pitch spread and lower priority than urgent cues.
export function makeFoley(r,classic){
 const {now,note,clamp,dice,duck}=r
 const hz=m=>440*2**((m-69)/12)
 const gap={shot:.084,spark:.089,warn:.29,incoming:.17,lock:.34,boost:.33,
  evade:.16,edge:.19,select:.09,adjust:.105,drag:.136,rotate:.14,
  camera:.12,guard:.34,vent:.35,ready:.35,restore:.15,miss:.2,confirm:.1}
 const last=new Map()
 function effect(kind,info={},state={}){
  const t=now()
  if(last.has(kind)&&t-last.get(kind)<(gap[kind]||0))return false
  last.set(kind,t)
  const w=info.weapon??state.setup?.weapon??state.weapon??0
  const f=info.frame??state.setup?.frame??state.frame??0
  const z=state.zone||0
  const pan=clamp(info.pan||0,-.89,.89)
  const root=classic?[43,41,45,40,48,43][state.index||0]:[50,52,45][z]
  const loose=1+.054*(dice()-.5),reach=state.camera===1?.72:1
  const body=info.chief||info.type
  const priority=['warn','hit','vent','ready','boss','dispatch','clear','lost','stamp','arrive','rewind'].includes(kind)?4:2
  const family=info.preview?'preview':'event'
  const play=(voice,freq,len,amp,opts={})=>{
   const outside=opts.bus==='exterior'
   note(voice,freq,len,amp*(outside?reach:1),{priority,pan,family,...opts})
  }
  const sweep=(voice,a,b,l,v,opts={})=>play(voice,a,l,v,{to:b,...opts})
  const air=(a,b,l,v,opts={})=>sweep('air',a,b,l,v,{q:.84,...opts})
  const chord=(steps,voice='felt',vol=.088,len=.66,gap=.081,extra=0)=>{
   steps.forEach((n,j)=>play(voice,hz(root+n),len,vol*(1-j*.062),
    {delay:extra+j*gap,attack:.011,pan:pan*.5+(j%2?-.29:.26),cut:3280}))
  }
  function paper(open){
   air(open?720:3200,open?3000:950,.32,.094,{attack:.057,pan:-.46,toPan:.45})
   air(4130,1700,.145,.044,{delay:.116,pan:.36,toPan:-.21})
  }
  function stamp(){
   sweep('felt',231,87,.165,.158,{sweep:.23,attack:.002})
   air(1920,710,.139,.152,{delay:.009})
   play('bell',655,.28,.023,{delay:.047,cut:2800})
  }
  function shot(){
   const bus='exterior',s=(info.id||1)%2?.39:-.39
   const heat=clamp(info.heat||0),v=loose*(1-heat*.082)
   if(w===0){
    sweep('pulse',535*v,101,.182,.097,{pan:s,toPan:s*.2,sweep:.55,cut:2460,bus})
    air(3300,970,.09,.079,{pan:s,bus})
   }else if(w===1){
    const spread=(info.id||1)%2?1:-1
    for(const side of [0,-1,1]){
     const start=side===0?0:side<0?.029:.059
     const a=side===0?386:side<0?244:334
     const b=side===0?170:side<0?416:631
     sweep(side?'felt':'reed',a*v,b*v,side?.161:.21,side?.038:.061,
      {delay:start,pan:side*spread*.19,toPan:side*spread*.89,sweep:.61,cut:2280,bus})
    }
    air(2380,620,.133,.061,{bus})
   }else{
    sweep('freight',136*v,54,.426,.157,{sweep:.47,cut:1610,bus})
    sweep('bell',258*v,777,.363,.071,{pan:-.21,toPan:.52,attack:.063,sustain:.62,hold:.51,cut:3090,bus})
    sweep('string',187*v,517,.32,.043,{pan:.25,toPan:-.4,attack:.046,bus})
    air(946,210,.29,.129,{bus})
   }
  }
  switch(kind){
   case 'on':
    chord(classic?[12,19]:[7,14],'felt',.073,.48)
    break
   case 'tab':case 'select':case 'confirm':
    sweep('felt',kind==='confirm'?287:205,138,.136,.075)
    air(1760,910,.074,.034)
    if(kind==='tab')play('string',hz(root+12+((info.id||0)%4)*2),.28,.041,{delay:.039})
    break
   case 'preview':{
    if(info.gear){shot();break}
    const freq=[67,95,48][f]
    const opt={attack:.098,sustain:.82,hold:.59,sweep:.65,bus:'engine'}
    sweep(['turbine','whine','freight'][f],freq*.84,freq*1.88,1.41,.141,{...opt,pan:-.21,toPan:.31})
    sweep('reed',freq*1.32,freq*[3,3.75,2.31][f],1.29,.051,{...opt,pan:.26,toPan:-.34})
    air(160,[990,1770,567][f],1.4,.19,{...opt,pan:-.39,toPan:.57})
    break
   }
   case 'rotate':air(1130,479,.24,.051,{toPan:-pan});break
   case 'equip':
    stamp();chord([7,12],'reed',.062,.47,.083,.07);break
   case 'upgrade':
    duck(.62,.3);stamp();chord([7,14,19,24],'string',.082,.83,.104,.08);break
   case 'route':
    chord([7,12+(info.id||0)%3*2],'felt',.068,.52);paper(false);break
   case 'adjust':
    play('felt',(195+clamp(info.value||0)*305)*loose,.095,.037,{attack:.004})
    air(1800,1280,.057,.019);break
   case 'grab':case 'release':
    sweep('reed',kind==='grab'?158:287,kind==='grab'?276:147,.204,.044);break
   case 'drag':
    air(930,1510,.166,.031)
    play('felt',(115+75*(info.value||0))*loose,.27,.03);break
   case 'scan':
    sweep('felt',167,649,.56,.066,{pan:-.6,toPan:.61,attack:.052})
    air(600,3300,.45,.043,{pan:-.5,toPan:.43});break
   case 'found':
    chord([14,19,24],'felt',.067,.65,.097);break
   case 'launch':
    duck(.6,.32)
    sweep(classic?'string':'turbine',classic?103:74,classic?315:204,.95,.109,
     {bus:'engine',pan:classic?-.49:-.18,toPan:.27,attack:.075,hold:.43,sustain:.7})
    air(180,1680,.84,.137,{bus:'engine',attack:.09,pan:-.32,toPan:.29})
    break
   case 'camera':
    air(info.id===1?2210:366,info.id===1?428:1740,.33,.094,{attack:.034})
    sweep('felt',info.id===1?187:114,info.id===1?88:210,.24,.075,{delay:.043})
    break
   case 'boost':
    sweep(['turbine','whine','freight'][f],[73,99,55][f],[215,390,152][f],.86,.104,
     {bus:'engine',sustain:.69,hold:.48,attack:.059})
    air(220,1740,.77,.19,{bus:'engine',attack:.088,pan:-.38,toPan:.43})
    break
   case 'glide':
    air(2010,440,.41,.081,{bus:'engine',pan:.29,toPan:-.31});break
   case 'roll':case 'evade':case 'edge':{
    const roll=kind==='roll',l=roll?.76:.346,v=roll?.19:.096
    const side=pan||.78
    air(359,3160,l,v,{bus:'exterior',pan:-side,toPan:side,attack:l*.25,sustain:.76,hold:.51})
    sweep('sine',roll?410:775,roll?77:255,l,v*.54,{pan:side,toPan:-side,attack:l*.19,bus:'exterior'})
    break
   }
   case 'gate':{
    const combo=info.combo||1
    const n=[0,7,12,14,19,14,15,12][(combo-1)%8]
    const m=root+n
    const v=info.precise?.092:.07
    air(970,326,.38,.091,{bus:'exterior',attack:.04,pan:-.44,toPan:.52})
    play('felt',hz(m),.77,v,{attack:.012,cut:2770})
    if(info.precise)play('bell',hz(m+12),.64,.029,{delay:.061,pan:-pan,cut:2940})
    break
   }
   case 'restore':
    chord([12,19],'string',.051,.49,.083,.138);break
   case 'miss':case 'skip':
    sweep('felt',284,145,.39,.072,{pan,toPan:-pan})
    air(760,480,.28,.078);break
   case 'bonus':
    paper(true);chord([19,26],'felt',.055,.59,.099);break
   case 'rewind':
    r.stop('event')
    duck(.21,.9)
    for(let j=0;j<4;j++){
     const side=j%2?-.87:.87
     const l=.64+j*.16
     sweep(j%2?'reed':'string',991/2**(j*.46),91/2**(j*.14),l,.094,
      {delay:j*.139,pan:side,toPan:-side,attack:l*.45,sustain:.76,hold:.76,cut:2290})
    }
    air(4690,213,1.41,.23,{attack:.33,hold:.73,sustain:.79,pan:.79,toPan:-.84})
    break
   case 'return':
    stamp();sweep('felt',139,349,.39,.076,{pan:-.29,toPan:.18});break
   case 'relay':
    chord([0,7,14,19],'brass',.068,.94,.115);break
   case 'warp':
    duck(.34,1.17)
    for(const side of [-1,1]){
     sweep('string',68+side*1.1,786+side*23,1.39,.088,
      {pan:.7*side,toPan:-.7*side,attack:.593,sustain:.76,hold:.804,cut:2860})
     air(217,4150,1.55,.148,{pan:side*.73,attack:.65,hold:.71,sustain:.96})
    }
    sweep('bass',218,51,1.14,.18,{delay:1.205,sweep:.21})
    air(2300,259,1.22,.212,{delay:1.206})
    break
   case 'emerge':
    chord([0,7,14],'reed',.048,.82,.1);break
   case 'shot':shot();break
   case 'spark':
    air(2860*loose,940,.085,.082,{bus:'exterior',priority:1})
    sweep('felt',521*loose,199,.124,.044,{bus:'exterior',priority:1})
    break
   case 'lock':
    sweep('felt',261,349,.136,.033);break
   case 'warn':
    duck(.59,.17)
    sweep('reed',info.chief?277:350,info.chief?415:492,.224,.078,{attack:.018,cut:2010})
    if(info.chief)play('felt',415,.209,.06,{delay:.176})
    break
   case 'incoming':
    air(1740,468,.44,.121,{bus:'exterior',pan,toPan:-pan*.5,attack:.061})
    sweep('pulse',271,98,.317,.052,{bus:'exterior',pan,toPan:-pan*.5,cut:1830});break
   case 'vent':
    duck(.54,.29);air(3670,497,.684,.105,{pan:-.29,toPan:.41,attack:.036,sustain:.66,hold:.37})
    sweep('reed',248,111,.38,.076,{cut:2110});break
   case 'ready':
    sweep('felt',206,412,.246,.081,{attack:.026})
    air(710,1220,.119,.045);break
   case 'guard':
    sweep('bell',info.on?490:271,info.on?192:544,.394,.062,{bus:'exterior',cut:2520})
    break
   case 'boss':{
    duck(.38,.55)
    const glass=body==='mirror',heavy=body==='crown'
    chord(glass?[19,18,12]:heavy?[0,1,-2]:[7,12,19],glass?'bell':'brass',.103,1.31,.234)
    sweep('bass',heavy?155:220,heavy?44:73,.99,.145,{attack:.079})
    air(198,glass?3140:790,.94,.139,{attack:.29,pan:-.52,toPan:.46})
    break
   }
   case 'destroy':{
    const chief=!!info.chief,crystal=info.type==='kite'
    if(chief)duck(.38,.58)
    const length=chief?1.32:crystal?.62:.49
    sweep('bass',chief?164:195,chief?43:63,length,chief?.192:.129,{sweep:.31,bus:'exterior'})
    air(1810,219,length,chief?.234:.162,{bus:'exterior',toPan:-pan*.3})
    if(chief)air(975,130,.96,.181,{delay:.175,pan:-pan,bus:'exterior'})
    if(chief)chord([0,7,12,19],'string',.084,1.17,.13,.27)
    else if(crystal)chord([19,24],'bell',.044,.58,.073,.139)
    else play('felt',hz(root+12),.31,.053,{delay:.122})
    break
   }
   case 'hit':case 'crash':{
    duck(.29,.38)
    const heavy=info.hull||kind==='crash'
    sweep(heavy?'freight':'pulse',heavy?156:332,heavy?47:82,.561,.19,{sweep:.294,cut:2370})
    air(2150,197,.491,.191,{pan:.49,toPan:-.4})
    if(heavy)air(863,173,.46,.118,{delay:.1,pan:-.52})
    else sweep('bell',595,315,.267,.063,{pan:-.38,cut:2540})
    break
   }
   case 'lost':case 'time':case 'out':
    duck(.46,.41);chord([12,7,3,0],'felt',.103,.91,.162)
    air(995,116,.61,.089,{pan:.29,toPan:-.37});break
   case 'clear':case 'arrive':
    duck(.53,.54)
    chord([0,7,14,19,24],'string',.104,1.27,.142)
    chord([12,16,19],'felt',.074,1.56,.094,.667)
    if(!classic){
     for(const [j,n] of [0,7,16,19].entries())play('string',hz(root+n),2.96,.052-j*.005,
      {delay:j*.092,attack:.46,sustain:.69,hold:.61,pan:j%2?-.49:.43,cut:1760})
    }
    break
   case 'stamp':stamp();chord([12,19],'bell',.046,.63,.079,.073);break
   case 'dispatch':
    paper(true);stamp();chord([12,19,26,31],'felt',.081,1.03,.121,.09)
    play('reed',hz(root+7),3.23,.054,{attack:.43,hold:.74,sustain:.58,pan:.34,cut:1100})
    play('string',hz(root+16),3.05,.049,{attack:.36,hold:.73,sustain:.53,pan:-.42,cut:1890})
    play('bell',hz(root+24),1.75,.046,{delay:1.05,attack:.047,cut:2390});break
   case 'report':case 'letter':case 'album':
    paper(kind!=='report')
    if(kind!=='album')chord([7,14,19],'felt',.062,.86,.134,.06)
    if(kind==='report'){
     for(const [j,n] of [0,7,12,16,24].entries())play(j===4?'bell':'felt',hz(root+n),3.02-j*.21,.051-j*.003,
      {delay:j*.238,attack:.163,sustain:.61,hold:.55,pan:j%2?-.32:.34,cut:1850})
    }
    break
   case 'save':paper(false);stamp();break
   default:return false
  }
  return true
 }
 return {effect,reset:()=>last.clear()}
}
