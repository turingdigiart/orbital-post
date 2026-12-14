import {hangarScene} from './hangar.js'
import {fleet,emitters,quote,cap,symbols,funds,outfit,purchase,selectPart,missions,bosses,bossNotes,numbers,unpack,saveKey} from './career.js'
const $=id=>document.getElementById(id),all=s=>Array.from(document.querySelectorAll(s))
const put=(id,v)=>{$(id).textContent=v}
const slug=i=>numbers(i+1)
const badge=(i,value,dim=false)=>'<span class="walletToken'+(dim?' poor':'')+'" title="'+symbols[i]+'"><i class="partIcon p'+i+'"></i><b>'+value+'</b><small>'+symbols[i]+'</small></span>'
const owns=(p,t)=>t==='ships'?p.frame:p.weapon
const levelTitle=i=>slug(i)+'　'+missions[i].name
function stats(type,index,rank){
 const frame=type==='ships',n=Math.max(1,rank)
 const k=frame?outfit(index,n,0,1):outfit(0,1,index,n)
 return frame?[['机体',k.hull,' 格'],['机动',Math.round(k.turn*100),'%'],['加速增幅',Math.round(k.boost*100),'%']]:
  [['单束伤害',k.damage,k.count===3?' × 3':''],['发射间隔',k.period,' s'],['单次热量',+(k.heat*100).toFixed(1),'%']]
}
function overview(type,index,rank){
 const old=stats(type,index,rank),next=stats(type,index,Math.min(cap,rank+1))
 const label=rank===cap?'已满级':rank?'升级后':'解锁后'
 const detail=old.map(([k,v,unit],i)=>{
  const change=rank>0&&rank<cap&&next[i][1]!==v
  return '<div><small>'+k+'</small><b>'+v+unit+(change?'<em> → '+next[i][1]+unit+'</em>':'')+'</b></div>'
 }).join('')
 return '<div class="specGrid" aria-label="'+label+'">'+detail+'</div>'
}
export function starport(eng,store,callbacks){
 const port=$('port'),preview=$('preview'),pane=$('portScroll')
 let stage,tab='ships',index=0,level=0,show=false,drag=null,waiting=null,requestId=0
 const pilot=()=>store.pilot
 function message(value=''){
  put('portNote',store.warning||value)
  $('portNote').classList.toggle('alert',!!store.warning)
  $('portNote').hidden=!$('portNote').textContent
  const alert=$('storageNote')
  alert.hidden=!store.warning
  alert.textContent=store.warning
  put('statusLine',store.warning?(store.mode==='conflict'?'存档冲突 · 请暂停':store.mode==='invalid'?'存档异常 · 请暂停':'临时存档 · 离开前导出'):'ORBITAL POST')
  $('statusLine').classList.toggle('warning',!!store.warning)
  $('signature').title=store.warning
 }
 function closeDialog(){
  waiting=null
  $('portConfirm').hidden=true
  $('portPanel').inert=preview.inert=$('portClose').inert=$('portMix').inert=false
 }
 function confirm(title,info,fn,importing=false){
  eng.sound.effect('confirm')
  put('decisionTitle',title);put('decisionInfo',info)
  $('confirmImport').hidden=!importing;$('confirmBuy').hidden=importing
  $('portConfirm').hidden=false
  $('portPanel').inert=preview.inert=$('portClose').inert=$('portMix').inert=true
  waiting=fn;$('decline').focus({preventScroll:true})
 }
 function accept(){
  if(!waiting)return
  const submit=waiting
  closeDialog();submit()
 }
 function header(){
  const p=pilot(),f=tab==='ships'?index:p.frame,w=tab==='gear'?index:p.weapon
  const model=fleet[f],rank=p.ships[f]
  port.style.setProperty('--ship',model.paint)
  $('funds').innerHTML=funds(p).map((n,i)=>badge(i,n)).join('')
  put('frameCode',model.code+'　 /　'+model.className)
  put('frameName',model.name)
  put('frameTag',(!rank?'机体预览':rank+' 级机体')+'　·　'+emitters[w].name+'　'+(p.gear[w]?p.gear[w]+' 级':'预览'))
  stage.select(f,w)
  const m=missions[level],cp=p.checkpoints[level]
  put('loadout','已装　'+fleet[p.frame].name+' '+p.ships[p.frame]+' 级　·　'+emitters[p.weapon].name+' '+p.gear[p.weapon]+' 级')
  put('goText',(level>p.cleared?'尚未解锁':cp?'续飞第 '+(cp.leg+1)+' 段':p.wins[level]?'再次投递':'出发')+'　'+levelTitle(level))
  $('launch').disabled=level>p.cleared||store.mode==='conflict'
  all('#portTabs button').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.tab===tab)))
  port.dataset.tab=tab
 }
 function equipment(){
  const p=pilot(),frame=tab==='ships',list=frame?fleet:emitters,entry=list[index],label=frame?'机体':'武器'
  const rank=p[tab][index],active=owns(p,tab),cost=quote(tab,index,rank),balance=funds(p)
  const tiles=list.map((o,i)=>{
   const status=active===i?'已装备':p[tab][i]?p[tab][i]+' 级':'未解锁'
   return '<button data-item="'+i+'" aria-pressed="'+(index===i)+'" style="--tone:'+(o.paint||o.color)+'"><span class="cutIcon shape'+(frame?i:i+3)+'"></span><b>'+o.name+'</b><small>'+status+'</small></button>'
  }).join('')
  const missing=cost?.map((n,i)=>n>balance[i]?symbols[i]+' '+(n-balance[i]):'').filter(Boolean)||[]
  const extra=frame?'巡航速度 '+(entry.speed===0?'标准':(entry.speed>0?'+':'')+entry.speed+' m/s'):'冷却 '+entry.vent+' 秒'
  const action=rank===cap?'已满级':rank?'升至 '+(rank+1)+' 级':'解锁'+label
  pane.innerHTML='<div class="catalog">'+tiles+'</div>'+
   '<div class="itemTitle"><h3>'+entry.name+'<span> / '+(frame?entry.className:entry.shape)+'</span></h3><b>'+(rank?rank+' 级':'预览')+'</b></div>'+
   '<p class="productText">'+entry.desc+'<span> '+extra+'</span></p>'+overview(tab,index,rank)+
   (cost?'<div class="cost"><span>'+action+'</span>'+cost.map((v,i)=>v?badge(i,v,v>balance[i]):'').join('')+'</div>':'')+
   (missing.length?'<p class="missing">还差 '+missing.join('、')+'</p>':'')+
   '<div class="itemActions"><button id="equip" '+(!rank||active===index?'disabled':'')+'>'+(active===index?'已装备':'装备')+'</button>'+
   '<button id="buy" '+(missing.length||!cost?'disabled':'')+'>'+action+(cost?'并装备':'')+'</button></div>'
  $('equip').onclick=()=>{
   if(store.mutate(q=>selectPart(q,tab,index))){eng.sound.effect('equip');stage.rotate(.47,0);render('已装备 '+entry.name)}
   else message('当前无法装备，请检查存档。')
  }
  $('buy').onclick=()=>{
   if(!cost||missing.length)return
   const fee=cost.map((v,i)=>v?v+' '+symbols[i]:'').filter(Boolean).join('、')
   const changes=stats(tab,index,Math.min(cap,rank+1)).map(([k,v,u])=>k+' '+v+u).join('　')
   const spend=()=>{
    if(store.mutate(q=>purchase(q,tab,index,rank))){
     eng.sound.effect('upgrade');stage.rotate(.47,0)
     render('已装备 '+entry.name+' '+(rank+1)+' 级')
    }else message('资源已变动，未扣费。')
   }
   confirm(entry.name+' · '+action,'花费 '+fee+'。\n'+changes+'\n完成后会自动装备。',spend)
  }
 }
 function map(){
  const p=pilot(),m=missions[level],cp=p.checkpoints[level],at=cp?.leg||0,section=m.sections[at],locked=level>p.cleared
  let html='<div class="atlasHeading"><span>战役航图</span><b>'+numbers(p.cleared)+' / 15 送达</b></div>'
  const regions=['熔金星环','冰海天桥','引力深渊']
  for(let region=0;region<3;region++){
   html+='<div class="routeRow band'+region+'"><small>'+regions[region]+'</small><div>'
   for(let j=0;j<5;j++){
    const i=5*region+j,lock=i>p.cleared
    const state=lock?'未解锁':p.checkpoints[i]?'中继':p.wins[i]?'已送达':'新航线'
    html+='<button data-level="'+i+'" title="'+levelTitle(i)+' · '+state+'" aria-label="'+levelTitle(i)+' '+state+'" aria-pressed="'+(level===i)+'" class="'+(lock?'locked':p.wins[i]?'won':'ready')+(j===4?' chief':'')+'">'+slug(i)+'<small>'+(p.checkpoints[i]?'续':j===4?(p.wins[i]?'首领 ✓':'首领'):lock?'◇':p.wins[i]?'✓':'▶')+'</small></button>'
   }
   html+='</div></div>'
  }
  const phase=cp?'从第 '+(at+1)+' 段继续':'第 1 段'
  const first=section.objective+'，穿过 '+section.gates+' 座星门'
  html+='<div class="mapDesc"><h3>'+levelTitle(level)+'</h3>'+
   '<p>'+m.legs+' 段　'+m.count+' 架敌机　约 '+[2,2.5,3][m.world]+' 分钟　建议武器 '+m.recommended+' 级</p>'+
   '<p>'+(locked?'送达第 '+numbers(level)+' 关后解锁。':phase+' · '+first+'。')+'</p>'+
   (m.chief>=0?'<p class="chiefText">末段 · '+bosses[m.chief]+'　'+bossNotes[m.chief]+'松开加速。</p>':'')+
   (cp?'<p>已保存 '+cp.gates+' 门、'+cp.kills+' 架、'+cp.score+' 分。飞完整关后入库。</p>':'')+
   (p.wins[level]?'<p>最佳 '+p.bests[level]+' 分　已投递 '+p.wins[level]+' 次</p>':'')+'</div>'
  pane.innerHTML=html
 }
 function saves(){
  const p=pilot()
  pane.innerHTML='<div class="pilotInfo"><small>FLIGHT LOG　 /　 V003</small><h3>远征存档</h3>'+
   '<p>已送达 '+p.cleared+' 关　·　中继存档 '+p.checkpoints.filter(Boolean).length+' 个</p>'+
   '<p>飞完一段，得分和材料就会存到中继站。中途回机库，只会丢掉当前这段的进度。续飞时会补满机体、能量和护盾。</p>'+
   '<p>击落掠星机得合金，菱翼机得晶片，首领得星核。整关送达后，材料才会入库。首通每 68 分换 1 星币，另有一笔奖励。复飞每 125 分换 1 星币。</p>'+
   '<p>进度存在当前浏览器里。换文件、换设备或关闭隐私窗口前，请先导出 JSON 备份。导入会替换本页的进度。</p>'+
   '<div class="itemActions"><button id="exportPilot">导出存档</button><button id="choosePilot">导入存档</button></div>'+
   '<input type="file" id="importPilot" accept=".json,application/json" hidden></div>'
  $('exportPilot').onclick=()=>{
   eng.sound.effect('save')
   const link=document.createElement('a'),url=URL.createObjectURL(new Blob([store.exportData()],{type:'application/json'}))
   link.href=url;link.download='orbital-post-v003-'+Date.now()+'.json'
   document.body.append(link);link.click();link.remove()
   setTimeout(()=>URL.revokeObjectURL(url),5000)
  }
  $('choosePilot').onclick=()=>$('importPilot').click()
  $('importPilot').onchange=async e=>{
   const input=e.target,file=input.files?.[0],request=++requestId
   input.value=''
   if(!file)return
   try{
    if(file.size>16384)throw Error('length')
    const raw=await file.text()
    if(!show||request!==requestId||tab!=='save'||waiting)return
    const q=unpack(raw)
    confirm('替换当前存档？','当前已送达 '+p.cleared+' 关，持有 '+p.credits+' 星币。\n导入后已送达 '+q.cleared+' 关，持有 '+q.credits+' 星币。\n这会替换当前机库和全部中继进度。',()=>{
     if(store.importData(raw)){
      eng.sound.effect('equip')
      level=Math.min(14,pilot().cleared);callbacks.choose(level)
      render('已恢复机库和中继进度。')
     }else message('导入失败，现有存档未变。')
    },true)
   }catch{message('这份存档读不出来。请选择本版导出的 JSON 文件。')}
  }
 }
 function render(note='',scroll=false){
  requestId++
  header()
  if(tab==='map')map()
  else if(tab==='save')saves()
  else equipment()
  message(note)
  if(scroll)pane.scrollTop=0
  updateOverflow()
 }
 function updateOverflow(){port.classList.toggle('more',pane.scrollHeight-pane.scrollTop>pane.clientHeight+6)}
 pane.onscroll=updateOverflow
 new ResizeObserver(updateOverflow).observe(pane)
 function switchTab(next){
  tab=next;index=owns(pilot(),tab)
  eng.sound.effect('tab',{id:['ships','gear','map','save'].indexOf(tab)})
  render('',true)
 }
 function open(route='ships',mission=Math.min(14,pilot().cleared)){
  if(show)return
  level=mission;store.changed();callbacks.enter()
  show=true;port.hidden=false
  $('shell').classList.add('docked')
  stage??=hangarScene(eng.post)
  stage.reset()
  switchTab(route)
  $('portClose').focus({preventScroll:true})
 }
 function close(){
  if(!show)return
  show=false;drag=null;closeDialog();requestId++
  port.hidden=true;$('shell').classList.remove('docked');message()
  callbacks.exit()
 }
 function launch(){
  if(level>pilot().cleared||store.changed()){message();return}
  close();callbacks.start(level)
 }
 function chooseButton(e){
  const el=e.target.closest('button')
  if(!el||el.disabled||waiting)return
  if(el.dataset.tab)switchTab(el.dataset.tab)
  else if(el.dataset.item!=null){
   index=+el.dataset.item;render('',true)
   eng.sound.effect('preview',{...soundScene(),gear:tab==='gear'})
  }
  else if(el.dataset.level!=null){
   level=+el.dataset.level
   eng.sound.effect('select',{pan:(level%5-2)*.27})
   if(level<=pilot().cleared)callbacks.choose(level)
   render()
  }
 }
 port.addEventListener('click',chooseButton)
 $('launch').onclick=launch
 $('portClose').onclick=close
 $('decline').onclick=closeDialog
 $('confirmBuy').onclick=$('confirmImport').onclick=accept
 $('turnL').onclick=()=>{stage.rotate(-.77,0);eng.sound.effect('rotate',{pan:-.56})}
 $('turnR').onclick=()=>{stage.rotate(.77,0);eng.sound.effect('rotate',{pan:.56})}
 $('resetView').onclick=()=>{stage.reset();eng.sound.effect('select')}
 preview.onpointerdown=e=>{
  if(e.target.closest('button')||drag||waiting)return
  drag={id:e.pointerId,x:e.clientX,y:e.clientY}
  preview.setPointerCapture(e.pointerId);e.preventDefault()
 }
 preview.onpointermove=e=>{
  if(drag?.id!==e.pointerId)return
  stage.rotate((drag.x-e.clientX)*5.5/preview.clientWidth,(drag.y-e.clientY)*1.71/preview.clientHeight)
  drag.x=e.clientX;drag.y=e.clientY
 }
 preview.onpointerup=preview.onpointercancel=preview.onlostpointercapture=e=>{if(drag?.id===e.pointerId)drag=null}
 function key(e){
  if(e.code==='Escape'){e.preventDefault();waiting?closeDialog():close();return}
  if(waiting)return
  if(e.code==='KeyB'&&!e.repeat){e.preventDefault();launch()}
  if(e.code==='ArrowLeft'||e.code==='ArrowRight'){e.preventDefault();stage.rotate(e.code==='ArrowLeft'?-.29:.29,0)}
  if(e.code==='ArrowUp'||e.code==='ArrowDown'){
   if(e.target===preview){e.preventDefault();stage.rotate(0,e.code==='ArrowUp'?.088:-.088)}
  }
 }
 window.addEventListener('storage',e=>{
  if(e.key!==saveKey&&e.key!==null)return
  if(store.changed()){closeDialog();message();if(show)header()}
 })
 message()
 function soundScene(){
  return {mode:'hangar',frame:tab==='ships'?index:pilot().frame,weapon:tab==='gear'?index:pilot().weapon}
 }
 function draw(dt){
  stage.draw(dt,preview.getBoundingClientRect())
  if(!$('mixPanel')?.open)eng.sound.frame(soundScene())
 }
 return {open,close,key,draw,message,soundScene,
  get active(){return show},get scene(){return stage},get selected(){return level},get tab(){return tab}}
}
