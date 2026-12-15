import {clamp,PI} from './lib.js'
import {drones,missions,progress} from './combat.js'
import {threat} from './defense.js'
import {fields,totals,symbols,numbers,bossNotes} from './career.js'

const $=id=>document.getElementById(id)
function write(id,text){
 if($(id).textContent!==text)$(id).textContent=text
}
export function missionLine(state){
 const m=state.path.spec
 return m.objective+'，穿过 '+m.gates+' 座星门'
}
export function showBattle(st,eng){
 const c=st.combat,lock=$('targetLock'),alarm=$('alarm')
 lock.hidden=true;alarm.hidden=true;$('reward').hidden=true
 if(!c||st.ended)return
 const m=st.path.spec,done=progress(st),cleared=done>=m.target
 write('missionName',st.practice?'试飞 · 不存档':numbers(st.level+1)+' · '+m.name)
 write('legInfo','第 '+(st.leg+1)+' / '+m.legs+' 段　'+m.relay)
 $('bossTip').hidden=m.boss<0||cleared
 if(m.boss>=0){
  const tip=innerWidth<760?['光弹横竖交替','斜向光弹 · 横移','护环张开再连射'][m.boss]:bossNotes[m.boss]
  write('bossTip',st.hot>.2||st.courseTime<4?(innerWidth<380?'松开加速再交战':'松开加速，留出交战时间'):tip)
 }
 write('taskGates',st.cleared>=m.gates?'星门达标':'还差 '+(m.gates-st.cleared)+' 门')
 const title={patrol:'击落',sweep:'追击',collect:'收信',precision:'精准拦截',salvage:'紫色菱翼机'}
 const text=m.boss>=0?(cleared?'首领已击破':'击破'+drones[['halo','mirror','crown'][m.boss]].name):title[m.task]+'　'+(cleared?done+' ✓':done+' / '+m.target)
 write('taskText',text)
 $('taskText').classList.toggle('complete',cleared)
 $('taskGates').classList.toggle('complete',st.cleared>=m.gates)
 $('hull').querySelectorAll('i').forEach((el,i)=>el.classList.toggle('dead',i>=c.hull))
 write('fireLabel',c.vent>0?'冷却 '+c.vent.toFixed(1)+' s':'热量 '+Math.round(c.heat*100)+'%')
 $('fireState').classList.toggle('vent',c.vent>0||c.heat>.78)
 $('fireState').querySelector('b').style.transform='scaleX('+c.heat+')'
 $('fire').classList.toggle('vent',c.vent>0)
 const d=st.defense,k=st.setup,sys=$('defenseBar')
 const touch=innerWidth<=740||matchMedia('(pointer:coarse)').matches
 sys.style.setProperty('--field',fields[k.field][1])
 const recovering=d.lock>0||d.energy<15&&!d.active
 const textDash=d.cooldown>0?d.cooldown.toFixed(1)+' s':st.charge<k.cost?'能量低':'就绪'
 const guard=d.lock>0?'破罩 '+d.lock.toFixed(1)+' s':(d.active?'开罩 ':'护罩 ')+Math.floor(100*d.energy/k.capacity)+'%'
 write('dashState',(touch?'闪避 ':'I 闪避 ')+textDash);write('guardState',(touch?'':'U ')+guard)
 sys.classList.toggle('open',d.active);sys.classList.toggle('depleted',recovering)
 sys.querySelector('b').style.transform='scaleX('+d.energy/k.capacity+')'
 $('guard').classList.toggle('engaged',d.active)
 $('dash').classList.toggle('engaged',d.age<.39)
 $('dash').classList.toggle('spent',d.cooldown>0&&d.age>=.39||st.charge<k.cost||d.active)
 $('guard').classList.toggle('spent',recovering)
 if(st.rewinding||st.warpTime>=0)return
 if(d.show>0){
  const panel=$('reward')
  panel.hidden=false
  panel.querySelector('b').textContent=(d.reward==='parries'?'精准格挡':'精准闪避')+'　+'+d.amount
  panel.querySelector('small').textContent='连击 ×'+Math.max(1,d.chain)+'　回充能量 · 武器降温'
  panel.style.opacity=clamp(d.show*4)
 }
 const boss=c.enemies.find(e=>e.chief)
 const b=threat(st)
 const direction=b?['→','↗','↑','↖','←','↙','↓','↘'][(Math.round(Math.atan2(-b.dy,-b.dx)*4/PI)+8)%8]:''
 const warning=b?direction+'　'+(b.eta>b.commit?'追踪':'来袭')+' '+b.eta.toFixed(2)+' s　'+(d.active?'护罩开启':b.eta<=.16?'精准时机':touch?'闪避 · 按住护罩':'I 闪避 · U 护罩'):
  c.danger>.04?'敌机蓄能 · 准备横移':boss?.guard?'护环合拢 · 格挡反击':boss&&boss.age<2.38?'首领出现 · 按住开火':''
 alarm.classList.toggle('now',!!b&&b.eta<=.4)
 if(warning){
  alarm.hidden=false
  write('alarm',warning)
  alarm.classList.toggle('advice',!b)
 }
 const e=c.enemies.find(e=>e.id===c.lock)
 if(!e||st.camera>=2)return
 const point=eng.patrol.target,x=(point.x+1)*innerWidth*.5,y=(1-point.y)*innerHeight*.5
 if(point.z>1||x<14||x>innerWidth-14||y<46||y>innerHeight*.86)return
 const span=e.r*innerHeight/(Math.tan(eng.cam.fov*PI/360)*(e.d+(st.inside?0:st.camRad)))
 const size=clamp(span*(e.chief?1.8:1.39),42,Math.min(196,innerHeight*.28,innerWidth*.34))
 lock.hidden=false
 lock.style.transform='translate3d('+x.toFixed(1)+'px,'+y.toFixed(1)+'px,0)'
 lock.style.setProperty('--lock',size.toFixed(1)+'px')
 const top=y-size*.5,bottom=y+size*.5
 const compact=innerHeight<560
 const narrow=innerWidth<=740&&innerHeight>=innerWidth
 const dangerZone=top<Math.max(innerHeight*(compact?.28:.26)+19,narrow?228:innerHeight>=530?181:95)
 const freeBelow=bottom<innerHeight*(st.inside?.65:.75)
 lock.classList.toggle('below',dangerZone&&freeBelow)
 $('targetLabel').hidden=(dangerZone&&!freeBelow)||(compact&&!!warning)
 lock.classList.toggle('strike',e.flash>.1)
 lock.classList.toggle('violet',e.type==='kite')
 $('targetBar').firstElementChild.style.transform='scaleX('+(e.hp/e.maxHp)+')'
 write('targetLabel',drones[e.type].name+' '+e.hp)
}
export function report(st,reason,p,receipt){
 const m=missions[st.level],c=st.combat,box=$('finishText'),final=st.level===14
 const add=(tag,value)=>{const el=document.createElement(tag);el.textContent=value;box.append(el);return el}
 add('strong',String(st.score).padStart(6,'0'))
 const r=totals(st),summary='穿门 '+r.gates+'　击落 '+r.kills+'　收信 '+r.mail
 add('p',summary+(st.practice?'':'　最佳 '+p.bests[st.level]))
 add('p','精准闪避 '+r.evades+'　精准格挡 '+r.parries+'　最高 '+r.bestChain+' 连击　+'+r.defensePoints+' 分')
 if(st.practice){
  add('p','这次试飞的分数和材料不计入远征存档。')
  return {headline:st.reach?'试飞完成':'试飞结束',overline:'ORBITAL POST   /   TEST FLIGHT',primary:st.reach?'返回机库':'重试本段',alt:'自动驾驶'}
 }
 if(st.reach){
  if(receipt){
   const total=receipt.items[0],limit=total!==receipt.base+receipt.extra
   const units=(items,cls)=>{
    const row=add('p','')
    row.className=cls
    for(const value of items){
     const part=document.createElement('span')
     part.textContent=value
     row.append(part)
    }
   }
   units([receipt.grade+' 级 · '+(receipt.first?'首通':'复飞'),'得分换 '+receipt.base,
    ...(receipt.first?['+ 首通 '+receipt.extra]:[]),'= '+(receipt.base+receipt.extra)+' 星币'],'tallyRow')
   units(['已入库',...receipt.items.map((v,i)=>symbols[i]+' +'+v)],'earned')
   if(limit||receipt.items[1]+receipt.items[2]+receipt.items[3]<r.kills)add('p','部分资源已达上限，超出部分无法入库。')
  }else add('p','本次未入库，请查看存档提示。')
  const letter=add('blockquote','')
  const to=document.createElement('b')
  to.textContent='第 '+numbers(st.level+1)+' 封回信　·　'+m.name
  letter.append(to,document.createTextNode(m.letter))
  if(!final&&receipt)add('p','下一关 · '+missions[st.level+1].name+'　建议武器 '+missions[st.level+1].recommended+' 级')
 }else{
  add('p','第 '+(st.leg+1)+' 段要'+missionLine(st)+'。')
  if(st.path.spec.boss>=0&&!c.bossDown)add('p',bossNotes[st.path.spec.boss]+'松开加速，给首领战留出时间。')
  if(reason==='hull')add('p','光弹靠近时闪避或开护罩。连续穿过 5 座星门可恢复一格护盾。')
  add('p','重试本段会补满机体和护盾。之前的中继进度保留，本段掉落不入库。')
 }
 const headline=st.reach?m.name+' · 信已送达':reason==='hull'?'机体损毁':reason==='gates'?'星门不足':'未达到本段目标'
 return {headline,overline:'ORBITAL POST   /   '+numbers(st.level+1)+' – '+(st.leg+1),
  primary:!st.reach?'重试本段':final||!receipt?'查看航图':'下一关',alt:'自动驾驶'}
}
