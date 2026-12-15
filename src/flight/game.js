import {T,V,PI,TAU,clamp,smooth,mix,col} from './lib.js'
import {BIOMES,gateCount,bounds,routes,end} from './path.js'
import {makeEngine,cameras} from './engine.js'
import {showBattle,missionLine,report} from './escort-ui.js'
import {missions,drones} from './combat.js'
import {openStore,equipped,totals,bank,numbers} from './career.js'
import {starport} from './port.js'
import {mountMixer} from '../sound/panel.js'
const $=s=>document.getElementById(s),sel=s=>document.querySelector(s),all=s=>Array.from(document.querySelectorAll(s))
const shell=$('shell'),space=$('space'),digits=(v,n=2)=>String(Math.round(v)).padStart(n,'0')
let eng,st,pad,frameId,last=0,prevTime=0,nFrames=0,low=0,fast=0,idleTimer=0,menuKind='',drag=null,starting=true,active=true,hide=false,shotHint=0,gameOverAt=-1
const allChapters=all('#chapters button'),shields=all('.shields i')
const parts=Array.from({length:gateCount},()=>{let o=document.createElement('i');$('flightTrack').append(o);return o})
const mobile=()=>matchMedia('(pointer:coarse)').matches||innerWidth<=740;
let firePointer=null,boostPointer=null,guardPointer=null,selectedEscort=0,port,receipt=null
let storage
try{storage=window.localStorage}catch{}
const store=openStore(storage)
function syncSelection(){
 put('mapProgress',numbers(store.pilot.cleared)+' / 15')
 put('escortStage',numbers(selectedEscort+1)+' '+missions[selectedEscort].name)
 $('escort').title='继续远征 · '+missions[selectedEscort].name+'（B）'
}
function enterPort(){
 closeMenu()
 releaseInputs()
 eng.pause(true,false)
 $('ui').inert=true
}
function leavePort(){
 st.setup=equipped(store.pilot)
 eng.pause(false)
 eng.reset(true,st.zone)
 syncSelection()
 last=performance.now()
}
function visitPort(tab='ships'){
 if(port.active)return
 port.open(tab,selectedEscort)
}
function saveFlight(r){
 if(st.practice)return false
 const result=store.mutate(p=>bank(p,r))
 port?.message()
 return result
}
function selectEscort(index){
 if(!Number.isInteger(index)||index<0||index>Math.min(14,store.pilot.cleared))return false
 selectedEscort=index;syncSelection();return true
}
function releaseInputs(){
 drag=null;firePointer=boostPointer=guardPointer=null
 pad.fire=pad.boost=pad.ptr=pad.orbit=pad.guard=false
 $('guard').classList.remove('engaged')
 $('fire').classList.remove('engaged');$('turbo').classList.remove('engaged')
 $('dragRing').classList.remove('dragging')
}
function put(id,text){let e=$(id);text=String(text);if(e.textContent!==text)e.textContent=text}
function speak(message,sub='',color='var(--tint)'){
 if(hide||menuKind||st?.warpTime>=0)return
 const m=$('message')
 m.style.color=color;m.firstElementChild.textContent=message;m.lastElementChild.textContent=sub;
 m.classList.remove('live');void m.offsetWidth;m.classList.add('live')
}
function cameraHint(txt){
 if(!hide){put('cameraHint',txt);$('cameraHint').classList.add('seen');clearTimeout(shotHint);shotHint=setTimeout(()=>$('cameraHint').classList.remove('seen'),1380)}
}
function chapter(n){
 let zone=st.path.spec
 shell.style.setProperty('--tint',zone.color)
 put('region',zone.tag);put('zoneName',zone.name);put('sectorName',digits(n+1)+'　'+zone.name)
 allChapters.forEach((b,i)=>{b.setAttribute('aria-current',i===n?'true':'false');b.setAttribute('aria-pressed',String(i===n))})
 if(st.escort)put('sectorName',numbers(st.level+1)+'　'+zone.name+'　'+(st.leg+1)+' / '+zone.legs)
 for(let k of parts)k.className=''
}
function uiMode(){
 releaseInputs()
 shell.classList.remove('signing');$('report').hidden=true
 shell.classList.toggle('escorting',st.escort)
 if(st.escort){
  const el=$('hull')
  el.replaceChildren(el.firstElementChild)
  for(let i=0;i<st.setup.hull;i++)el.append(document.createElement('i'))
 }
 $('ui').inert=hide
 $('targetLock').hidden=$('alarm').hidden=true
 shell.dataset.cam=String(st.camera)
 shell.dataset.mode=st.auto?'auto':'drive';put('camText',cameras[st.camera]);shell.classList.toggle('jumping',st.warpTime>=0);
 $('remaining').hidden=!st.expert
 if(!st.auto)put('hint',st.expert?(mobile()?'对准白色菱形，加速穿过 10 座星门':'对准白色菱形，按住 Shift 加速，限时穿过 10 座星门'):(mobile()?'拖动星空调整位置，穿过 8 座星门':'让准星落到光环内，穿过 8 座星门'))
 if(st.escort)put('hint',mobile()?'拖动驾驶，按住开火。倒计时变红时闪避或开护罩。':'J 连射　方向键 + I 闪避　按住 U 开护罩')
 shell.classList.toggle('trial',st.practice)
 $('message').classList.remove('live');$('dragRing').classList.remove('dragging')
}
function events(k,a,b){
 switch(k){
 case 'mode':uiMode();break
 case 'chapter':chapter(a);break
 case 'camera':shell.dataset.cam=String(a);put('camText',cameras[a]);cameraHint(cameras[a]+'视角');break
 case 'pass':
  parts[st.lastGate].className='yes'
  if(!st.auto)speak(a?'完美穿越':'穿越成功','+'+b+(st.combo>=5&&st.combo%5===0?'   护盾修复':''),a?'#ffe099':'var(--tint)')
  break
 case 'dodge':speak('翻滚闪避','+'+a);break
 case 'edge':speak('贴身掠过','+'+a);break
 case 'miss':
  parts[st.lastGate].className='no'
  if(!st.auto)speak('错过星门','对准下一道光环','#ffab7a')
  break
 case 'shatter':speak('护罩破裂','等护罩恢复，再按一次','#ff9264');break
 case 'block':speak('挡住光弹','松开护罩，等它回充','#91fdff');break
 case 'destroy':speak(a.chief?'首领已击破':'击落'+drones[a.type].name,st.practice?'+'+b+'　试飞':'+'+b+'　'+(a.chief?'星核':a.type==='kite'?'晶片':'合金')+' +1','#ffcc8e');break
 case 'evade':speak('避开光弹','+'+b);break
 case 'hit':
  if(!st.auto){
   const hull=st.escort&&a===0&&st.combat.hull<st.setup.hull
   speak(hull?'机体受损':'护盾受损','剩余 '+(hull?st.combat.hull:a)+' 格','#ff8761')
  }
  break
 case 'card':if(!st.auto)speak('收取信件','+175','#ffd476');break
 case 'relay':saveFlight(a);break
 case 'warp':put('jumpName',st.escort?'中继补给 · '+(st.leg+2)+' / '+st.path.spec.legs:BIOMES[a].name);shell.classList.add('jumping');$('message').classList.remove('live');break
 case 'emerge':
  shell.classList.remove('jumping')
  if(st.escort)speak(st.path.spec.relay+' · 已补满',missionLine(st))
  break
 case 'rewind':
  if(a){$('message').classList.remove('live');releaseInputs()}
  else{
   for(const g of st.path.gates)parts[g.id].className=g.passed?g.got?'yes':'no':''
   if(!hide)cameraHint('已恢复驾驶')
  }
  break
 case 'finish':
  if(st.escort&&a&&!st.practice){
   receipt=saveFlight(totals(st))
   if(receipt)selectEscort(Math.min(14,st.level+1))
  }
  gameOverAt=performance.now();releaseInputs();$('message').classList.remove('live')
  if(a){shell.classList.add('signing');$('report').hidden=true;$('ui').inert=true}
  else{
   const endedAt=gameOverAt
   setTimeout(()=>{if(gameOverAt===endedAt&&st.ended&&!st.reach&&!menuKind)openMenu('finish',b)},480)
  }
  break
 }
}
function syncMarkers(){
 let info=(!st.auto&&st.camera<2&&!st.ended&&!st.rewinding&&st.warpTime<0)?eng.aimInfo():null;
 const sight=$('reticle'),gate=$('waypoint'),pin=$('heading');
 sight.hidden=!info||info.dist<8||!info.visible;pin.hidden=true;gate.hidden=true;$('lead').hidden=true
 if(!info||sight.hidden)return
 const {x,y,gx,gy,dist,aligned,gate:g}=info,px=x*innerWidth,py=y*innerHeight,tx=gx*innerWidth,ty=gy*innerHeight
 sight.style.transform='translate3d('+px.toFixed(1)+'px,'+py.toFixed(1)+'px,0)';sight.classList.toggle('locked',aligned)
 if(st.expert&&dist>12&&info.ax>.018&&info.ax<.982&&info.ay>.05&&info.ay<.95){
   const lead=$('lead');lead.hidden=false
   lead.style.transform='translate3d('+(info.ax*innerWidth).toFixed(1)+'px,'+(info.ay*innerHeight).toFixed(1)+'px,0)'
 }
 const projected=g.r*innerHeight/(2*Math.tan(eng.cam.fov*PI/360)*(dist+eng.state.camRad))
 if(tx>41&&tx<innerWidth-41&&ty>60&&ty<innerHeight-29){
  if(dist>25&&ty-projected>80){
    gate.hidden=false;gate.style.transform='translate3d('+tx.toFixed(1)+'px,'+Math.round(ty-projected-17)+'px,0)'
    gate.firstElementChild.textContent=Math.round(dist)+' m'
  }
 }else{
   pin.hidden=false;pin.style.transform='translate3d('+clamp(tx,45,innerWidth-58)+'px,'+clamp(ty,85,innerHeight-72)+'px,0) rotate('+Math.atan2(gy-.5,gx-.5)+'rad)'
 }
}
function hud(){
 if(st.reach)$('report').hidden=!!menuKind||hide||st.dispatch<.43
 if(st.reach&&st.dispatch>=4.96&&!menuKind){openMenu('finish','all');return}
 if(hide)return
 put('speed',digits(st.visibleSpeed||st.speed,3));put('percent',Math.round(st.charge)+'%')
 let w=st.warpTime
 $('jump').style.opacity=w<0?0:1*(smooth(.23,.72,w)*(1-smooth(.97,1.2,w))+.97*smooth(1.49,1.83,w)*(1-smooth(2.14,2.59,w)))
 const energy=$('energy').firstElementChild;energy.style.transform='scaleX('+st.charge*.01+')';energy.style.background=st.empty?'#ff8652':st.hot>.4?'#ffd582':'var(--tint)'
 put('accelerating',st.empty?'能量恢复':st.warp>.3?'星际跃迁':st.hot>.23?'脉冲加速':'推进能量')
 $('chrono').hidden=!st.rewinding
 if(!st.auto){
   if(st.expert){
    const secs=Math.max(0,st.limit-st.courseTime)
    put('seconds',secs.toFixed(1));$('remaining').classList.toggle('urgent',secs<5)
   }
   $('rewind').disabled=!eng.canRewind()
   put('rewindName',st.rewindLeft?'时间回溯':st.rewinding?'回溯中':'回溯已用')
   if(st.rewinding){
    put('backSeconds','−'+st.rewindAge.toFixed(1)+' s')
    for(const g of st.path.gates)parts[g.id].className=g.passed?g.got?'yes':'no':''
   }
   put('tally',digits(st.cleared));put('delivered',st.mail);put('score',digits(st.score,6));put('combo',st.combo>1?'× '+st.combo:'')
   shields.forEach((el,j)=>el.classList.toggle('dead',j>=st.shield))
   $('hint').style.opacity=st.rewinding?'0':String(smooth(.04,.42,st.assist))
   $('roll').style.opacity=st.t-st.rollTime<1.37||st.charge<10?.5:1
 }
 showBattle(st,eng)
 syncMarkers()
}
function openMenu(type='pause',reason=''){
 if(!eng||starting||port?.active)return
 if(st.ended&&type!=='finish')type='finish';
 if(hide)toggleHud(false);
 eng.pause(true,type!=='finish');releaseInputs();menuKind=type;$('veil').classList.add('show');$('ui').inert=true
 $('menuHangar').hidden=!st.escort
 put('menuHangar',st.reach||st.ended?'返回机库':'放弃本段，回机库')
 $('manualText').hidden=type!=='help';$('close').hidden=type==='finish';$('finishText').replaceChildren();
 $('rescue').hidden=type!=='finish'||!eng.canRewind()
 if(!$('rescue').hidden)sel('#rescue span').textContent='回到 '+Number(st.rewindLength.toFixed(1))+' 秒前'
 const para=s=>{const p=document.createElement('p');p.textContent=s;$('finishText').append(p)}
 let primary='继续飞行',alt=st.auto?'开始挑战':'重新挑战',headline='飞行暂停',overline='ORBITAL POST   /   PAUSED'
 if(type==='help'){headline='飞行指南';overline='ORBITAL POST   /   GUIDE';primary='返回飞行';alt=st.auto?'开始挑战':'自动驾驶'}
 if(type==='pause'){
  para(st.auto?'正在自动穿越'+st.path.spec.name+'。拖动画面可绕飞船环视，也可以切换驾驶舱视角。':'本段已穿过 '+st.cleared+' 座星门，收取 '+st.mail+' 封信。'+(st.cleared>=st.required?'星门数量已达标，继续飞抵终点。':'再穿过 '+(st.required-st.cleared)+' 座星门即可达标。'))
  if(st.escort){
   para('第 '+(st.leg+1)+' / '+st.path.spec.legs+' 段 · '+missionLine(st)+'。')
   const r=totals(st)
   if(st.practice)para('试飞不花材料，远征进度保持不变。')
   else para('本关暂存　合金 '+(r.kills-r.kites-r.bosses)+'　晶片 '+r.kites+'　星核 '+r.bosses+'。整关送达后入库。')
   if(!st.practice)para('中途离开会回到本段起点。续飞时会补满机体和护盾。')
  }
  if(st.expert)para('极限航线还剩 '+Math.max(0,st.limit-st.courseTime).toFixed(1)+' 秒。白色菱形是星门中心的预计位置。')
 }
 if(type==='finish'){
   $('report').hidden=true
   if(st.reach)eng.sound.effect('report')
   let best=st.score;
   if(!st.escort)try{
    const id='op3d.circuit.'+st.chapter+(st.escort?'.escort':st.expert?'.express':'');best=Math.max(st.score,parseInt(localStorage.getItem(id)||'0',10)||0);localStorage.setItem(id,String(best))
   }catch{}
   if(st.escort){
    const summary=report(st,st.reason||reason,store.pilot,receipt)
    headline=summary.headline;overline=summary.overline;primary=summary.primary;alt=summary.alt
   }else{
   headline=st.reach?(st.expert?'极限投递完成':'深空投递完成'):reason==='shield'||!st.shield?'护盾耗尽':reason==='time'||st.expert&&st.courseTime>=st.limit?'投递超时':'未达到通行条件'
   overline='ORBITAL POST   /   '+(st.reach?'DELIVERED':'FLIGHT REPORT')
   const out=document.createElement('strong');out.textContent=digits(st.score,6);$('finishText').append(out);
   para('本段穿越 '+st.cleared+' / 12 座星门，完美穿越 '+st.perfect+' 次，收取 '+st.mail+' 封信。')
   para('本次完成 '+st.stageDone+' 段航程。最高连击 '+st.bestCombo+'，同起点最佳成绩 '+best+'。')
   if(!st.reach)para(st.shield===0?'遇到红色警示圈时按空格翻滚，或提前调整航线避开。':st.expert?'在 '+st.limit+' 秒内穿过至少 10 座移动星门并飞抵终点。长按加速，利用穿门补足能量。':'每段穿过 8 座星门即可晋级。先对准光环中央，路线稳定后再加速。')
   primary=st.reach?'全程再飞':'重试本段';alt='自动驾驶'
   }
 }
 put('menuTitle',headline);put('subhead',overline);sel('#menuMain span').textContent=primary;put('menuAlt',alt)
 $('menu').scrollTop=0;$('menuMain').focus({preventScroll:true})
}
function closeMenu(){
 if(!menuKind)return
 menuKind='';$('veil').classList.remove('show');$('ui').inert=false;
 eng.pause(false);last=performance.now();$('menuMain').blur();
}
function startEscort(level=selectedEscort){
 if(!selectEscort(level)||store.changed()){port.message();return}
 receipt=null;closeMenu();releaseInputs();eng.escort(level,equipped(store.pilot),store.pilot.checkpoints[level])
 speak(missions[level].name,missionLine(st))
}
function practice(setup,level=0,checkpoint=null){
 receipt=null;closeMenu();releaseInputs()
 eng.escort(level,setup,checkpoint,true)
 speak('自由试飞',mobile()?'按住开火　·　点闪避或按住护罩':'试飞不存档　·　从暂停菜单回机库')
}
function retry(from=st.zone){
 if(st.practice)return practice(st.setup,st.level,st.checkpoint)
 if(st.escort)return startEscort(st.level)
 closeMenu();eng.reset(false,from);drag=null;speak(st.path.spec.name,'穿过至少 '+st.required+' 座星门')
}
function turnBack(){
 if(!eng.canRewind()||menuKind&&menuKind!=='finish')return
 closeMenu();drag=null;eng.rewind()
}
function demo(){
 closeMenu();drag=null;st.setup=equipped(store.pilot);eng.reset(true,st.zone)
}
function primaryMenu(){
 if(menuKind==='finish'){
  if(st.practice&&st.reach)return visitPort()
  if(st.escort&&st.reach)return st.level===14||!receipt?visitPort('map'):startEscort(st.level+1)
  retry(st.reach?0:st.zone)
 }else closeMenu()
}
function secondaryMenu(){
 if(menuKind==='finish'||menuKind==='help'&&!st.auto)demo();else retry()
}
function jumpTo(i){
 if(!st.auto||st.ended)return
 if(st.warpTime>=0){eng.reset(true,i);return}
 if(i===st.zone){eng.reset(true,i);return}
 eng.warpTo(i,true)
}
function toggleHud(force=!hide){
 hide=force;$('ui').classList.toggle('clean',hide);$('ui').inert=hide
 $('showUI').hidden=true;
 if(hide){space.style.cursor='none';clearTimeout(idleTimer)}else space.style.cursor=''
}
function showGhost(){
 if(!hide)return;
 $('showUI').hidden=false;clearTimeout(idleTimer)
 idleTimer=setTimeout(()=>$('showUI').hidden=true,1550)
}
async function fullscreen(){
 try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
 catch(e){cameraHint('当前窗口不支持全屏')}
}
function photo(){
 const cn=eng.post.renderer.domElement
 try{
  const dim=eng.viewport,q=Math.min(2,Math.max(st.quality,Math.sqrt(3250000/(dim.w*dim.h))/dim.base))
  const old=st.quality;
  if(q>old)eng.resize(dim.w,dim.h,q)
  eng.draw(0)
  const url=cn.toDataURL('image/png');
  if(q>old)eng.resize(dim.w,dim.h,old)
  const link=document.createElement('a');link.download='引力邮局-'+st.path.spec.name+'-'+Date.now()+'.png';link.href=url;document.body.append(link);link.click();link.remove()
  cameraHint('飞行照片已生成')
 }catch(e){cameraHint('拍照失败，请重试')}
}
function driver(expert=false){
 if(st.ended)return
 if(st.auto){
  eng.reset(false,st.warpTime>=0?st.targetZone:st.zone,false,expert)
  speak(st.expert?'极限 · '+st.path.spec.name:st.path.spec.name,st.expert?st.limit+' 秒内穿过 10 座星门并抵达终点':'穿过至少 8 座星门')
 }
}
function cycleCamera(){
 let id=st.auto?[3,2,0,1][st.camera]:[1,2,0,0][st.camera];
 eng.setCamera(id)
}
function pointerStart(e){
 if(menuKind||st.ended||st.rewinding||drag||starting)return
 if(hide)showGhost()
 if(e.button!==0&&e.button!==2)return
 let orbit=st.auto||e.button===2||st.camera===2;
 if(orbit){
  if(st.camera!==2){
   let theta=st.camTheta,phi=st.camElev;
   eng.setCamera(2);pad.az=theta;pad.el=phi;
  }
  pad.orbit=true;pad.autoSpin=false
 }else{
  if(st.escort&&e.pointerType==='mouse')pad.fire=true
  pad.ptr=e.pointerType!=='mouse';pad.steerX=st.x;pad.steerY=st.y;
  $('dragRing').classList.add('dragging');$('dragRing').style.left=e.clientX+'px';$('dragRing').style.top=e.clientY+'px';
  $('dragRing').firstElementChild.style.transform='translate(0,0)'
 }
 space.setPointerCapture(e.pointerId);
 drag={id:e.pointerId,orbit,x:e.clientX,y:e.clientY,cx:e.clientX,cy:e.clientY,mouse:e.pointerType==='mouse',startX:st.x,startY:st.y,startA:pad.az,startE:pad.el,button:e.button,t:performance.now()};
 e.preventDefault()
}
function pointerMove(e){
 if(!drag||drag.id!==e.pointerId){if(hide&&!drag)showGhost();return}
 drag.cx=e.clientX;drag.cy=e.clientY
 let dx=e.clientX-drag.x,dy=e.clientY-drag.y;
 if(drag.orbit){
   pad.az=drag.startA-dx*5.78/innerWidth;pad.el=clamp(drag.startE+dy*2.68/innerHeight,-1.16,1.32)
 }else{
   if(drag.mouse){
    if([...pad.keys].some(k=>/^Arrow|^Key[WASD]$/.test(k))||!pad.ptr&&Math.hypot(dx,dy)<4)return
    pad.ptr=true
   }
   let factor=Math.min(innerWidth,innerHeight)*(e.pointerType==='touch'?.32:.29)
   pad.steerX=clamp(drag.startX+dx*33/factor,-bounds[0],bounds[0]);pad.steerY=clamp(drag.startY-dy*33/factor,-bounds[1],bounds[1]);
   const q=Math.max(1,Math.hypot(dx,dy)/36)
   $('dragRing').firstElementChild.style.transform='translate('+(dx/q)+'px,'+(dy/q)+'px)'
 }
}
function pointerEnd(e){
 if(!drag||drag.id!==e.pointerId)return
 if(drag.mouse)pad.fire=firePointer!==null
 pad.orbit=false;pad.ptr=false;$('dragRing').classList.remove('dragging')
 if(drag.orbit){
    if(!st.auto&&drag.button===2)eng.setCamera(0)
    else if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<4)pad.autoSpin=true;
 }
 drag=null
}
function setupInputs(){
 const bind=(s,f)=>{$(s).onclick=()=>{f();$(s).blur()}}
 bind('view',cycleCamera);bind('photo',photo);bind('full',fullscreen)
 let resume=false
 const mix=mountMixer(eng.sound,{
  begin(){
   resume=!st.paused
   releaseInputs()
   eng.pause(true,false)
  },
  end(){
   if(resume)eng.pause(false)
   else eng.sound.freeze(!!menuKind&&menuKind!=='finish')
   last=performance.now()
  },
  readScene:()=>port.active?port.soundScene():{mode:'hangar',frame:st.setup.frame,weapon:st.setup.weapon}
 })
 bind('watch',demo);bind('help',()=>openMenu('help'));bind('pause',()=>openMenu());bind('close',closeMenu);
 bind('take',driver);bind('menuMain',primaryMenu);bind('menuAlt',secondaryMenu);bind('showUI',()=>toggleHud(false));
 bind('rewind',turnBack);bind('rescue',turnBack)
 bind('expert',()=>driver(true))
 bind('escort',()=>startEscort())
 bind('modsOpen',()=>visitPort('mods'));bind('hangar',()=>visitPort());bind('menuHangar',()=>visitPort());bind('mapOpen',()=>visitPort('map'))
 bind('report',()=>openMenu('finish','all'))
 if(!document.fullscreenEnabled)$('full').hidden=true;
 allChapters.forEach((b,i)=>{b.onclick=()=>{jumpTo(i);b.blur()}})
 space.oncontextmenu=e=>e.preventDefault();space.onpointerdown=pointerStart;space.onpointermove=pointerMove;space.onpointerup=space.onpointercancel=space.onlostpointercapture=pointerEnd
 space.addEventListener('wheel',e=>{if(!menuKind){e.preventDefault();pad.zoom=clamp(pad.zoom*Math.exp(e.deltaY*.00079),.64,1.7)}},{passive:false})
 for(const name of ['turbo','fire']){
  const button=$(name),shoot=name==='fire'
  button.onpointerdown=e=>{
   e.preventDefault()
   if(st.paused||st.rewinding||st.ended||st.auto||(shoot?!st.escort||firePointer!==null:boostPointer!==null))return
   button.setPointerCapture(e.pointerId)
   if(shoot){firePointer=e.pointerId;pad.fire=true}else{boostPointer=e.pointerId;pad.boost=true}
   button.classList.add('engaged')
  }
  button.onpointerup=button.onpointercancel=button.onlostpointercapture=e=>{
   if((shoot?firePointer:boostPointer)!==e.pointerId)return
   if(shoot){firePointer=null;pad.fire=!!(drag?.mouse&&!drag.orbit)}else{boostPointer=null;pad.boost=false}
   button.classList.remove('engaged')
  }
 }
 const guard=$('guard')
 guard.onpointerdown=e=>{
  e.preventDefault()
  if(!st.escort||st.paused||st.ended||st.rewinding||st.warpTime>=0||guardPointer!==null)return
  guard.setPointerCapture(e.pointerId);guardPointer=e.pointerId;pad.guard=true;guard.classList.add('engaged')
 }
 guard.onpointerup=guard.onpointercancel=guard.onlostpointercapture=e=>{
  if(guardPointer!==e.pointerId)return
  guardPointer=null;pad.guard=false;guard.classList.remove('engaged')
 }
 $('dash').onpointerdown=e=>{e.preventDefault();eng.dash()}
 $('roll').onpointerdown=e=>{e.preventDefault();eng.roll()}
 const flyKeys=new Set(['KeyA','KeyD','KeyW','KeyS','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','ShiftLeft','ShiftRight','Space','KeyQ','KeyE'])
 window.addEventListener('keydown',e=>{
  if(e.metaKey||e.ctrlKey||e.altKey||!eng)return
  if(port.active){port.key(e);return}
  if(menuKind){
   if(e.key==='Escape'||e.code==='KeyP'){e.preventDefault();if(!st.ended)closeMenu()}
   if(e.code==='KeyR'&&!e.repeat)retry();
   if(e.code==='KeyT'&&!e.repeat)turnBack();
   return
  }
  if(e.key==='Tab')return
  if(st.reach&&!menuKind){
   if(e.code==='Enter'||e.code==='Space'||e.code==='Escape'){e.preventDefault();openMenu('finish','all')}
   else if(e.code==='KeyK')photo()
   return
  }
  if((e.code==='Enter'||e.code==='Space')&&e.target.tagName==='BUTTON'&&e.target.matches(':focus-visible'))return
  if(st.escort&&(e.code==='KeyI'||e.code==='KeyU')){
   e.preventDefault()
   if(e.repeat||st.paused||st.ended||st.rewinding||st.warpTime>=0)return
   if(e.code==='KeyI')eng.dash()
   else pad.keys.add(e.code)
   return
  }
  if(e.code==='KeyJ'&&st.escort){
   e.preventDefault()
   if(!e.repeat&&!st.paused&&!st.ended&&!st.rewinding)pad.keys.add('KeyJ')
   return
  }
  if(flyKeys.has(e.code)){
    e.preventDefault()
    if(st.ended||st.rewinding||st.paused)return
    if(st.auto)eng.takeOver(true)
    if(!e.repeat){
      if(drag?.mouse&&!drag.orbit&&/^Arrow|^Key[WASD]$/.test(e.code))pad.ptr=false
      pad.keys.add(e.code)
      if(e.code==='Space'||e.code==='KeyQ'||e.code==='KeyE')eng.roll(e.code==='KeyQ'?1:e.code==='KeyE'?-1:0)
    }
    return
  }
  if(e.repeat)return
  if(e.key==='?'){openMenu('help');return}
  switch(e.code){
   case 'KeyH':toggleHud();break
   case 'KeyT':turnBack();break
   case 'KeyX':driver(true);break
   case 'KeyB':if(st.auto)startEscort();break
   case 'KeyG':if(st.auto||st.practice)visitPort();break
   case 'KeyL':if(st.auto)visitPort('map');break
   case 'KeyF':fullscreen();break
   case 'KeyK':photo();break
   case 'KeyC':cycleCamera();break
   case 'Enter':if(st.auto)driver();break
   case 'KeyP':openMenu();break
   case 'Escape':if(hide)toggleHud(false);else openMenu();break
   case 'KeyR':retry();break
   case 'KeyV':st.auto?driver():demo();break
   case 'Digit1':case 'Digit2':case 'Digit3':jumpTo(Number(e.code.slice(-1))-1);break
   default:return
  }
  e.preventDefault()
 })
 window.addEventListener('keyup',e=>{
  pad.keys.delete(e.code)
  if(drag?.mouse&&!drag.orbit&&/^Arrow|^Key[WASD]$/.test(e.code)){
   pad.ptr=false;drag.x=drag.cx;drag.y=drag.cy;drag.startX=st.x;drag.startY=st.y
  }
 })
 document.addEventListener('visibilitychange',()=>{
   active=!document.hidden;last=performance.now();
   if(!active){eng.resetControls();releaseInputs();if(!mix.open&&!port.active&&!st.auto&&!menuKind&&!st.ended)openMenu()}
 })
 window.addEventListener('blur',()=>{eng.resetControls();releaseInputs()})
 let portrait=innerWidth<innerHeight
 window.addEventListener('resize',()=>{
  const next=innerWidth<innerHeight
  if(next!==portrait){
   portrait=next
   eng.resetControls();releaseInputs()
  }
  eng.resize();if(st.paused&&!port.active)eng.draw(0)
 })
 space.addEventListener('webglcontextlost',e=>{e.preventDefault();active=false;eng.sound.freeze(true);put('loader','正在恢复图形设备…');$('startScreen').classList.remove('done')})
 space.addEventListener('webglcontextrestored',()=>location.reload())
}
function loop(now){
 if(active&&eng&&port.active)port.draw(clamp((now-last)*.001,.0001,.073))
 else if(active&&eng&&!st.paused){
   let dt=last?clamp((now-last)*.001,.0001,.073):.0167
   eng.tick(dt);hud()
   nFrames++
   if(now-prevTime>1110){
    st.fps=nFrames*1000/(now-prevTime)
    if(st.fps<41&&st.t>1.7)low++;else low=0
    if(st.fps>56&&st.t>3)fast++;else fast=0
    if(low>=2&&st.quality>.53){eng.resize(innerWidth,innerHeight,Math.max(.51,st.quality*.798));low=0}
    if(fast>=9&&st.quality<.997){eng.resize(innerWidth,innerHeight,Math.min(1,st.quality*1.106));fast=0}
    prevTime=now;nFrames=0
   }
 }
 last=now;frameId=requestAnimationFrame(loop)
}
function boot(){
 try{
  eng=makeEngine(space,events);st=eng.state;pad=eng.control;eng.resize()
  port=starport(eng,store,{choose:selectEscort,enter:enterPort,exit:leavePort,start:startEscort,practice})
  st.setup=equipped(store.pilot)
  selectEscort(Math.min(14,store.pilot.cleared));eng.reset(true,0);eng.tick(.012);hud();setupInputs();
  document.title='引力邮局 3D · 星港远征'
  $('startScreen').classList.add('done');starting=false
  last=performance.now();prevTime=last;frameId=requestAnimationFrame(loop)
  /*DIAG*/
 }catch(e){console.error(e);put('loader','图形初始化失败。请使用支持 WebGL 2 的 Edge 或 Chrome 浏览器，并启用硬件加速。');$('loadMeter').hidden=true}
}
requestAnimationFrame(boot)
