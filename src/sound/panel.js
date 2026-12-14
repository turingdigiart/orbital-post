// Native modal focus trapping and range controls work with touch and keyboard.
export function mountMixer(studio,{classic=false,begin,end,readScene}){
 const labels={
  "open": "调音量",
  "dock": "试听",
  "title": "声音设置",
  "active": "声音已开启",
  "on": "开启声音",
  "off": "关闭声音",
  "muted": "已静音",
  "blocked": "声音未能播放，请再点一次“开启声音”。",
  "frozen": "暂停中，继续飞行后恢复声音。",
  "pending": "正在开启声音…",
  "master": "总音量",
  "music": "配乐",
  "engine": "引擎",
  "effects": "音效",
  "ships": "听引擎",
  "gear": "听装备",
  "classic": "试听",
  "mutegroup": "这组声音已静音，调高音量就能听到。",
  "help": "点下方按钮试听，按 M 切换静音。",
  "close": "完成",
  "sample": [
   "信燕",
   "游隼",
   "鲸舟",
   "星脉",
   "棱光",
   "日珥",
   "发射",
   "盖邮戳",
   "拆信"
  ]
 }
 const $=id=>document.getElementById(id)
 const quick=$(classic?'sound':'audio')
 const knobs=['master','music','engine','effects']
 const slider=k=>'mix'+k[0].toUpperCase()+k.slice(1)
 const icon='<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 4v7m0 5v4M12 4v2m0 5v9M20 4v9m0 5v2M1.5 13.5h5m3-5h5m3 7h5"/></svg>'
 const open=document.createElement('button')
 open.id='mixOpen';open.className=classic?'tool':''
 open.title=labels.open;open.setAttribute('aria-label',labels.open)
 open.innerHTML=icon
 quick.after(open)
 const panel=document.createElement('dialog')
 panel.id='mixPanel'
 panel.className=classic?'paperMix':'spaceMix'
 panel.setAttribute('aria-labelledby','mixTitle')
 const samples=(heading,n)=>'<fieldset><legend>'+heading+'</legend><div>'+
  labels.sample.slice(n,n+3).map((name,i)=>'<button data-listen="'+(n+i)+'">'+name+'</button>').join('')+
  '</div></fieldset>'
 panel.innerHTML='<div class="mixHead"><div><small>ORBITAL POST　/　AUDIO</small><h2 id="mixTitle">'+labels.title+'</h2></div><button id="mixToggle"></button></div>'+
  '<div id="mixStatus" role="status"></div>'+
  '<section class="mixTracks">'+knobs.map(k=>'<label><span>'+labels[k]+'</span><input type="range" id="'+slider(k)+'" min="0" max="100" step="1" aria-label="'+labels[k]+'"><output for="'+slider(k)+'"></output></label>').join('')+'</section>'+
  '<p>'+labels.help+'</p>'+
  (classic?samples(labels.classic,6):samples(labels.ships,0)+samples(labels.gear,3))+
  '<button id="mixDone">'+labels.close+'</button>'
 document.body.append(panel)
 const port=$('portMix')
 if(port){port.innerHTML=icon+'<span>'+labels.dock+'</span>';port.title=labels.title}
 const toggle=$('mixToggle'),status=$('mixStatus')
 let current,blurred=false,raf=0
 function update(){
  const st=studio.stats(),on=st.enabled
  const action=on?labels.off:labels.on
  quick.title=action+'（M）'
  quick.querySelector('use').setAttribute('href',classic?(on?'#i-on':'#i-off'):(on?'#ic-sound':'#ic-mute'))
  quick.setAttribute('aria-pressed',String(on))
  quick.setAttribute('aria-label',action)
  toggle.setAttribute('aria-pressed',String(on))
  toggle.textContent=action
  status.textContent=st.error?labels.blocked:!on?labels.muted:st.pending?labels.pending:
   st.asleep||st.frozen?labels.frozen:labels.active
  for(const k of knobs){
   const input=$(slider(k)),n=Math.round(st.levels[k]*100)
   input.value=n
   input.nextElementSibling.textContent=n+'%'
   input.style.setProperty('--fill',n+'%')
  }
 }
 studio.onChange(update)
 function switchSound(){
  if(studio.toggle())studio.effect('on')
  else if(studio.stats().error&&!panel.open)show(quick)
 }
 function pump(){
  if(!panel.open)return
  studio.frame(readScene())
  raf=requestAnimationFrame(pump)
 }
 function show(from){
  if(panel.open)return
  current=from
  studio.preview(true)
  begin()
  panel.showModal()
  update()
  pump()
 }
 function close(){
  if(!current)return
  const from=current
  current=null
  cancelAnimationFrame(raf)
  studio.preview(false)
  end()
  if(from.isConnected)from.focus({preventScroll:true})
 }
 function finish(){
  if(panel.open)panel.close()
  close()
 }
 panel.addEventListener('cancel',e=>{e.preventDefault();finish()})
 panel.addEventListener('close',()=>{if(!panel.open)close()})
 $('mixDone').onclick=finish
 open.onclick=()=>show(open)
 if(port)port.onclick=()=>show(port)
 quick.onclick=()=>{switchSound();quick.blur()}
 toggle.onclick=switchSound
 for(const k of knobs){
  const input=$(slider(k))
  input.oninput=()=>studio.setLevel(k,+input.value/100)
 }
 panel.addEventListener('click',e=>{
  const button=e.target.closest('[data-listen]')
  if(!button)return
  const id=+button.dataset.listen
  if(!studio.enabled&&!studio.toggle(true))return
  const group=id<3||id===6?'engine':'effects'
  if(!studio.stats().levels[group]){status.textContent=labels.mutegroup;return}
  update()
  if(id<6)studio.effect('preview',{gear:id>=3,frame:id%3,weapon:id%3})
  else studio.effect(['launch','stamp','letter'][id-6],{preview:true})
 })
 function activation(e){
  if(e.target.closest?.('#audio,#sound,#mixToggle'))return
  studio.activate()
 }
 window.addEventListener('pointerdown',activation,true)
 window.addEventListener('keydown',e=>{
  const editable=e.target.matches?.('textarea,input:not([type=range]),[contenteditable=true]')
  const home=!e.metaKey&&!e.ctrlKey&&!e.altKey&&!e.isComposing&&e.keyCode!==229&&!editable
  if(home&&e.code==='KeyM'){
   e.preventDefault();e.stopImmediatePropagation()
   if(!e.repeat)switchSound()
   return
  }
  if(home&&!e.repeat)activation(e)
  if(panel.open)e.stopImmediatePropagation()
 },true)
 window.addEventListener('keyup',e=>{if(panel.open)e.stopImmediatePropagation()},true)
 const focus=()=>studio.sleep(document.hidden||blurred)
 window.addEventListener('blur',()=>{blurred=true;focus()})
 window.addEventListener('focus',()=>{blurred=false;focus()})
 window.addEventListener('pagehide',()=>studio.sleep(true))
 window.addEventListener('pageshow',focus)
 document.addEventListener('visibilitychange',focus)
 focus()
 return panel
}
