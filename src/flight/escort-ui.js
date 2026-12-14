import {clamp,PI} from './lib.js'
import {drones,missions,progress} from './combat.js'

const $=id=>document.getElementById(id)
function write(id,text){
 if($(id).textContent!==text)$(id).textContent=text
}
export function missionLine(state){
 const m=missions[state.zone]
 return m.objective+'，穿过 '+m.gates+' 座星门'
}
export function showBattle(st,eng){
 const c=st.combat,lock=$('targetLock'),alarm=$('alarm')
 lock.hidden=true;alarm.hidden=true
 if(!c||st.ended)return
 const m=missions[st.zone],done=progress(st),cleared=done>=m.target
 write('missionName',m.name)
 write('taskGates',st.cleared>=m.gates?'星门达标':'还差 '+(m.gates-st.cleared)+' 门')
 const text=st.zone===2?(cleared?'首领已击破':'击破暮潮之眼'):(st.zone===1?'紫色菱翼机':'击落敌机')+'　'+(cleared?done+' ✓':done+' / '+m.target)
 write('taskText',text)
 $('taskText').classList.toggle('complete',cleared)
 $('taskGates').classList.toggle('complete',st.cleared>=m.gates)
 $('hull').querySelectorAll('i').forEach((el,i)=>el.classList.toggle('dead',i>=c.hull))
 write('fireLabel',c.vent>0?'冷却 '+c.vent.toFixed(1)+' s':'热量 '+Math.round(c.heat*100)+'%')
 $('fireState').classList.toggle('vent',c.vent>0||c.heat>.78)
 $('fireState').querySelector('b').style.transform='scaleX('+c.heat+')'
 $('fire').classList.toggle('vent',c.vent>0)
 if(st.rewinding)return
 const boss=c.enemies.find(e=>e.type==='crown')
 const warning=c.close>.3?'光弹来袭 · 翻滚':c.danger>.04?'敌机蓄能 · 横移躲避':boss&&st.hot>.25?'松开加速，先击破首领':boss&&boss.age<2.38?'首领出现 · 按住开火':''
 if(warning){
  alarm.hidden=false
  write('alarm',warning)
  alarm.classList.toggle('advice',c.close<=.3&&c.danger<=.04)
 }
 const e=c.enemies.find(e=>e.id===c.lock)
 if(!e||st.camera>=2)return
 const point=eng.patrol.target,x=(point.x+1)*innerWidth*.5,y=(1-point.y)*innerHeight*.5
 if(point.z>1||x<14||x>innerWidth-14||y<46||y>innerHeight*.86)return
 const span=e.r*innerHeight/(Math.tan(eng.cam.fov*PI/360)*(e.d+(st.inside?0:st.camRad)))
 const size=clamp(span*(e.type==='crown'?1.8:1.39),42,Math.min(196,innerHeight*.28,innerWidth*.34))
 lock.hidden=false
 lock.style.transform='translate3d('+x.toFixed(1)+'px,'+y.toFixed(1)+'px,0)'
 lock.style.setProperty('--lock',size.toFixed(1)+'px')
 const top=y-size*.5,bottom=y+size*.5
 const compact=innerHeight<560
 const dangerZone=top<innerHeight*(compact?.28:.26)+19
 const freeBelow=bottom<innerHeight*(st.inside?.65:.75)
 lock.classList.toggle('below',dangerZone&&freeBelow)
 $('targetLabel').hidden=(dangerZone&&!freeBelow)||(compact&&!!warning)
 lock.classList.toggle('strike',e.flash>.1)
 lock.classList.toggle('violet',e.type==='kite')
 $('targetBar').firstElementChild.style.transform='scaleX('+(e.hp/e.maxHp)+')'
 write('targetLabel',drones[e.type].name+' '+e.hp)
}
export function report(st,reason,best){
 const m=missions[st.zone],c=st.combat,box=$('finishText'),final=st.zone===2
 const add=(tag,value)=>{const el=document.createElement(tag);el.textContent=value;box.append(el);return el}
 add('strong',String(st.score).padStart(6,'0'))
 add('p','星门 '+st.cleared+' 座　击落 '+c.kills+' 架　收信 '+st.mail+' 封　最佳 '+best)
 if(st.reach){
  const letter=add('blockquote','')
  const to=document.createElement('b')
  to.textContent=m.receiver
  letter.append(to,document.createTextNode(m.letter))
  if(!final)add('p','下一关 · '+missions[st.zone+1].name+'　'+missions[st.zone+1].objective+'，穿过 '+missions[st.zone+1].gates+' 座星门。')
 }else{
  add('p','本关要'+missionLine(st)+'。')
  if(st.zone===1&&c.kites<m.target)add('p','击落紫色菱翼机 '+c.kites+' / '+m.target+' 架。靠近紫色目标，按住开火。')
  if(final&&!c.bossDown)add('p','首领现身后松开加速。保持锁定，按住开火。')
  if(reason==='hull')add('p','光弹靠近时翻滚，连续穿过 5 座星门可恢复一格护盾。')
 }
 const headline=st.reach?m.name+' · 信已送达':reason==='hull'?'机体损毁，护航中止':reason==='gates'?'星门不足':'拦截任务未完成'
 return {headline,overline:'ORBITAL POST   /   ESCORT 0'+(st.zone+1),
  primary:!st.reach?'重试本关':final?'从头护航':'下一关',alt:'自动驾驶'}
}
