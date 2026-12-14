let ready=false,dirty=true,index=0,map,angle,speed,flight,mode='aim',travel=0,flightAt=0,endAt=0,ticket=0;
let sweeps=[],hover=null,grab=null,autoLast=null,solveNo=0,changed=false,hasStamp=false,soundOn=false,audioCtx,prevTick=-1;
const clone=m=>JSON.parse(JSON.stringify(m));
const storageKey='gravity.post.local.v1';
const delivered=Array(routes.length).fill(null);
const icon=name=>'<svg class="icon" aria-hidden="true"><use href="#i-'+name+'"/></svg>';
function restore(){
 try{
  const data=JSON.parse(localStorage.getItem(storageKey));
  if(!Array.isArray(data))return;
  for(let i=0;i<routes.length;i++){
   let rec=data[i],m=clone(routes[i]);
   if(!rec||!Number.isFinite(rec.a)||rec.a<AMIN||rec.a>AMAX||!Number.isFinite(rec.v)||rec.v<VMIN||rec.v>VMAX||!Array.isArray(rec.pos)||rec.pos.length!==m.planets.length)continue;
   let valid=rec.pos.every(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)&&p[0]>0&&p[0]<W&&p[1]>0&&p[1]<H);
   if(!valid)continue;rec.pos.forEach(([x,y],j)=>{m.planets[j].x=x;m.planets[j].y=y});
   if(simulate(m,rec.a,rec.v).kind==='arrive')delivered[i]=rec;
  }
 }catch(e){}
}
function updateProgress(){
 $('progress').textContent=delivered.filter(Boolean).length+' / 6';redrawStamp();
}
function storeTrip(){
 delivered[index]={a:angle,v:speed,pos:map.planets.map(p=>[p.x,p.y])};
 try{localStorage.setItem(storageKey,JSON.stringify(delivered))}catch(e){}
 updateProgress();
}
function tone(freq,delay=0,len=.22,power=.042,type='sine',end=null){
 if(!soundOn||!audioCtx)return;
 const t=audioCtx.currentTime+delay,osc=audioCtx.createOscillator(),gain=audioCtx.createGain();
 osc.type=type;osc.frequency.setValueAtTime(freq,t);if(end)osc.frequency.exponentialRampToValueAtTime(end,t+len);
 gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(power,t+.019);gain.gain.exponentialRampToValueAtTime(.0001,t+len);
 osc.connect(gain);gain.connect(audioCtx.destination);osc.start(t);osc.stop(t+len+.1);
}
function music(notes,len=.48,gap=.09){notes.forEach((f,i)=>tone(f,i*gap,len,.044))}
function toggleSound(){
 const btn=$('sound');
 try{
  if(!audioCtx)audioCtx=new (window.AudioContext||window.webkitAudioContext)();
  if(soundOn){audioCtx.suspend();soundOn=false}else{audioCtx.resume();soundOn=true;music([392,523.25,659.25])}
  btn.querySelector('use').setAttribute('href',soundOn?'#i-on':'#i-off');
  btn.setAttribute('aria-pressed',String(soundOn));btn.title=soundOn?'关闭声音':'开启声音';btn.setAttribute('aria-label',btn.title);
 }catch(e){note('当前浏览器不支持音效','warn')}
}
function note(str,state='',sym='aim'){
 let b=$('report');b.dataset.state=state;
 $('note').textContent=str;b.querySelector('use').setAttribute('href','#i-'+sym);
}
function forecast(){
 let r=flight;
 if(r.kind==='arrive'){note('航线可达 · 预计 '+r.t.toFixed(2)+' 秒送达','ok','check');return;}
 if(r.kind==='crash'){note('预计撞上行星，试试改变角度','warn');return;}
 if(r.kind==='skip'){note('还差一枚邮戳，先穿过金色四角星','');return;}
 if(map.mark&&r.stamp<0){note('预计错过邮戳 · 先飞向金色四角星','');return;}
 if(r.kind==='time'){note('预计航行超时，试试提高初速','warn');return;}
 const miss=r.d-map.goal.r;
 note(miss<5?'从环外擦过 · 还差 '+(miss<.01?'不到 0.01':miss.toFixed(2))+' 格':'预计偏离收信环 '+Math.round(miss)+' 格','');
}
function syncSliders(){
 $('angle').value=angle;$('speed').value=speed;
 $('degrees').textContent=angle.toFixed(1)+'°';$('velocity').textContent=String(speed);
 for(let id of ['angle','speed']){
  const el=$(id);el.style.setProperty('--fill',(+el.value- +el.min)/(+el.max- +el.min)*100+'%');
 }
}
function changeButton(id,sym,str,title){
 const b=$(id);b.querySelector('use').setAttribute('href','#i-'+sym);b.querySelector('span').textContent=str;b.title=title;
}
function syncUI(){
 const busy=mode==='fly'||mode==='hold',scan=mode==='scan',arrive=mode==='landed'&&flight.kind==='arrive';
 for(let b of document.querySelectorAll('.setting button,.setting input'))b.disabled=busy||scan;
 $('auto').disabled=scan;$('launch').disabled=scan;
 changeButton('auto',busy?'reset':'search',busy?'重新瞄准':scan?'寻路中…':autoLast?'换条路线':'自动寻路',busy?'停止本次飞行':'搜索当前航线（A）');
 changeButton('launch',mode==='fly'?'pause':mode==='hold'?'play':arrive?'mail':'send',mode==='fly'?'暂停':mode==='hold'?'继续':arrive?'读信':'发射',mode==='fly'?'暂停飞行（空格）':mode==='hold'?'继续飞行（空格）':arrive?'再读明信片':'发射飞船（空格）');
 $('tip').innerHTML=icon(busy?'speed':'move')+(busy?'空格键可暂停或继续':'拖动行星可改变航线');
 field.style.cursor=busy||scan?'default':'';
 dirty=true;
}
function newAim(manual=true){
 ticket++;mode='aim';travel=0;hover=null;hasStamp=false;
 if(manual){autoLast=null;solveNo=0}
 flight=simulate(map,angle,speed,DT,true);forecast();syncSliders();syncUI();
}
const briefs=['借行星引力，把信送进青色光环。','绕过蓝色行星，避开它身旁的卫星。','先穿过双星间的金色邮戳，再送信。','穿过金色邮戳，从三颗行星间借道。','试试先往远离邮戳的方向起飞。','去行星背面盖邮戳，再绕回收信环。'];
function selectRoute(n){
 index=(n+routes.length)%routes.length;map=clone(routes[index]);angle=map.a;speed=map.v;
 grab=null;changed=false;
 $('routeLabel').textContent='航线 '+pad(index+1)+' / 06';$('level').textContent=map.name;
 $('brief').textContent=briefs[index];
 field.setAttribute('aria-label','第'+(index+1)+'关，'+map.name+'。'+briefs[index]+'可用下方滑块调整发射角度和初速。');
 newAim();updateProgress();arrange();tone(391.99,0,.2,.026);
}
function setInputs(a,v){
 if(!ready||mode==='fly'||mode==='hold'||mode==='scan')return;
 angle=Math.round(clamp(a,AMIN,AMAX)*10)/10;speed=Math.round(clamp(v,VMIN,VMAX));
 newAim();if(grab)field.style.cursor='grabbing';
}
function nudge(id,n){
 if(id==='angle')setInputs(angle+n/10,speed);
 else setInputs(angle,speed+n);
}
function sineFan(){
 sweeps=[];let dir=autoLast?autoLast.a:angle;
 for(let i=0;i<26;i++){const a=clamp(dir+(i-13)*3.6,AMIN,AMAX);sweeps.push(simulate(map,a,speed,1/40,true).pts)}
}
function autoPilot(){
 if(!ready||mode==='scan')return;
 if(mode==='fly'||mode==='hold'){newAim(false);return}
 const id=++ticket;mode='scan';travel=0;hover=null;grab=null;syncUI();sineFan();
 const variant=[0,2,1,3][solveNo++%4],it=search(map,variant,autoLast);
 note('正在试算航线…','fly','search');tone(330,0,.24,.023);
 let started=performance.now(),last=0;
 function advanceScan(){
  if(id!==ticket)return;
  let item=it.next(),r=item.value;
  if(!item.done){
    if(r.best) {
      const line=simulate(map,r.best.a,r.best.v,1/48,true);
      sweeps.shift();sweeps.push(line.pts);
    }
    if(performance.now()-last>120){$('note').textContent='已试算 '+r.count.toLocaleString('en-US')+' 条轨迹';last=performance.now()}
    requestAnimationFrame(advanceScan);return;
  }
  const finish=()=>{
   if(id!==ticket)return;
   sweeps=[];mode='aim';
   if(r.solution){
    const again=autoLast&&Math.abs(autoLast.a-r.solution.a)<.25&&Math.abs(autoLast.v-r.solution.v)<2;
    flight=r.solution;angle=flight.a;speed=flight.v;autoLast={a:angle,v:speed};
    note((again?'相近解':('试算 '+r.count.toLocaleString('en-US')+' 条'))+' · 预计 '+flight.t.toFixed(2)+' 秒送达','ok','check');
    music([493.88,659.26],.4,.095);
   }else{
    autoLast=null;note('未找到可达航线，试试移动行星或重置','warn','search');tone(246,0,.4,.05,'sine',165);
   }
   syncSliders();syncUI();
  };
  const wait=pref.matches?0:Math.max(0,510-(performance.now()-started));setTimeout(finish,wait);
 }
 requestAnimationFrame(advanceScan);
}
function launch(){
 if(!ready||mode==='scan'||grab)return;
 if(mode==='fly'){pauseFlight();return}
 if(mode==='hold'){mode='fly';flightAt=performance.now()-travel*1000;prevTick=-1;syncUI();return}
 if(mode==='landed'&&flight.kind==='arrive'){showReceipt(index);return}
 ticket++;flight=simulate(map,angle,speed,DT,true);
 travel=0;prevTick=-1;mode='fly';hasStamp=false;hover=null;flightAt=performance.now();
 note('飞行中 · 0.00 秒','fly','send');syncUI();
 tone(115,0,.9,.048,'triangle',453);tone(150,.02,.65,.052,'sine',72);
}
function pauseFlight(){
 if(mode!=='fly')return;
 mode='hold';note('已暂停 · '+travel.toFixed(2)+' 秒','fly','pause');syncUI();
}
function advance(now){
 travel=clamp((now-flightAt)/1000,0,flight.t);
 let tick=Math.floor(travel*10);
 if(map.mark&&flight.stamp>=0&&travel>=flight.stamp&&!hasStamp){hasStamp=true;music([523.25,783.99],.44,.08)}
 if(tick!==prevTick){
  let point=flight.pts[Math.min(Math.floor(travel/DT),flight.pts.length-1)];
  $('note').textContent=(hasStamp?'已盖邮戳':'飞行中')+' · '+travel.toFixed(1)+' 秒  /  速度 '+Math.round(point.v);
  prevTick=tick;
 }
 if(travel<flight.t)return;
 mode='landed';endAt=now;travel=flight.t;syncUI();
 if(flight.kind==='arrive'){
  storeTrip();note('投递成功 · 用时 '+flight.t.toFixed(2)+' 秒','ok','check');
  music([392,493.88,587.33,783.99,987.77],.88,.112);
  let id=++ticket;setTimeout(()=>{if(ticket===id)showReceipt(index)},pref.matches?90:1020);
 }else{
  const what={skip:'漏盖邮戳，先穿过金色四角星',out:'飞船飞出星图，换个角度再试',time:'飞行超时，试试提高初速',crash:'撞上行星了，再调一下角度'};
  note(what[flight.kind]||'航行中止','warn','reset');tone(214,0,.53,.051,'triangle',68);
  const id=++ticket;setTimeout(()=>{if(ticket===id){mode='aim';syncUI()}},840);
 }
}
function target(p){
 let reach=clamp(22/frame.s,18,60);
 if(dist(p,aimEnd())<reach||dist(p,map.start)<Math.max(reach,39))return 'aim';
 for(let b of map.planets)if(dist(b,p)<=b.r+Math.min(reach*.21,7))return b;
 const a=aimEnd(),d=dist(a,p)+dist(map.start,p)-dist(map.start,a);
 if(d<reach*.39)return 'aim';
 return null;
}
function dragStart(e){
 if(!ready||mode==='fly'||mode==='hold'||mode==='scan'||grab||e.button!==0)return;
 let p=toWorld(e),pick=target(p);
 if(!pick)return;
 e.preventDefault();field.setPointerCapture(e.pointerId);
 grab={id:e.pointerId,mode:pick==='aim'?'aim':'body',p:pick,x:p.x,y:p.y,dx:pick.x-p.x,dy:pick.y-p.y,
       fromX:e.clientX,fromY:e.clientY,moved:false};
 hover=pick;dirty=true;field.style.cursor='grabbing';
}
function dragMove(e){
 if(!ready||mode==='fly'||mode==='hold'||mode==='scan')return;
 let p=toWorld(e);
 if(!grab){
   hover=e.pointerType!=='touch'?target(p):null;
   field.style.cursor=hover?'grab':'default';dirty=true;return;
 }
 if(e.pointerId!==grab.id)return;
 if(!grab.moved&&Math.hypot(e.clientX-grab.fromX,e.clientY-grab.fromY)<2.5)return;
 grab.moved=true;
 if(grab.mode==='aim'){
  let x=p.x-map.start.x,y=map.start.y-p.y,len=Math.hypot(x,y);
  if(len<14)return;
  setInputs(Math.atan2(y,x)/rad,VMIN+(len-72)/.35);hover='aim';
 }else{
  const b=grab.p,r=b.r;
  let x=Math.round(clamp(p.x+grab.dx,r+14,W-r-14)),y=Math.round(clamp(p.y+grab.dy,r+12,H-r-12));
  let obstacles=[...map.planets.filter(o=>o!==b),{...map.start,r:51},{...map.goal,r:map.goal.r+17}];
  if(map.mark)obstacles.push(map.mark);
  const q={x,y};
  if(obstacles.some(o=>dist(o,q)<r+o.r+12))return;
  b.x=x;b.y=y;changed=true;
  newAim();hover=b;field.style.cursor='grabbing';
  $('brief').textContent='星图已改变，可以重新自动寻路。';arrange();
 }
}
function dragEnd(e){
 if(!grab||e.pointerId!==grab.id)return;
 if(e.type==='pointerup'&&grab.moved)dragMove(e);
 grab=null;hover=null;dirty=true;
 if(field.hasPointerCapture(e.pointerId))field.releasePointerCapture(e.pointerId);
 field.style.cursor='default';
}
function bind(){
 $('angle').oninput=()=>setInputs(+$('angle').value,speed);
 $('speed').oninput=()=>setInputs(angle,+$('speed').value);
 for(let b of document.querySelectorAll('.nudge'))b.onclick=()=>nudge(b.dataset.for,+b.dataset.dir);
 $('reset').onclick=()=>selectRoute(index);$('auto').onclick=autoPilot;$('launch').onclick=launch;
 $('prev').onclick=()=>selectRoute(index-1);$('next').onclick=()=>selectRoute(index+1);
 $('sound').onclick=toggleSound;
 $('guide').onclick=()=>{pauseFlight();$('guideBox').showModal()};
 $('book').onclick=$('stamp').onclick=openAlbum;
 $('save').onclick=saveCard;
 $('edit').onclick=()=>{
   let p=$('personal');p.hidden=!p.hidden;
   $('edit').querySelector('span').textContent=p.hidden?'写寄语':'完成';
   if(!p.hidden)$('words').focus();
 };
 $('words').oninput=()=>{$('chars').textContent=$('words').value.length+' / 42';drawPostcard()};
 $('onward').onclick=()=>{
   $('receipt').close();if(inAlbum||cardIndex===5)openAlbum();else selectRoute(cardIndex+1);
 };
 for(let b of document.querySelectorAll('.close,.dismiss'))b.onclick=()=>b.closest('dialog').close();
 for(let d of document.querySelectorAll('dialog'))d.addEventListener('click',e=>{
   if(e.target!==d)return;const r=d.getBoundingClientRect();
   if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close();
 });
 field.addEventListener('pointerdown',dragStart);field.addEventListener('pointermove',dragMove);
 for(let name of ['pointerup','pointercancel','lostpointercapture'])field.addEventListener(name,dragEnd);
 field.addEventListener('pointerleave',()=>{if(!grab){hover=null;dirty=true}});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseFlight();dirty=true});
 window.addEventListener('keydown',e=>{
   if(e.altKey||e.ctrlKey||e.metaKey||document.querySelector('dialog[open]')||grab)return;
   if(e.code==='Space'){
     if(e.target.tagName==='BUTTON'&&e.target.matches(':focus-visible')&&e.target.id!=='launch')return;
     e.preventDefault();if(!e.repeat)launch();return;
   }
   const s=e.shiftKey?10:1;
   const dir={ArrowUp:['speed',s],ArrowDown:['speed',-s],ArrowLeft:['angle',-s],ArrowRight:['angle',s]};
   if(dir[e.code]){
     e.preventDefault();
     if(e.target.tagName==='INPUT'&&e.target.type==='range'){
       nudge(e.target.id,(['ArrowLeft','ArrowDown'].includes(e.code)?-1:1)*s)
     }else nudge(...dir[e.code]);
     return;
   }
   if(e.repeat)return;
   switch(e.code){
    case 'KeyA':autoPilot();break;
    case 'KeyR':selectRoute(index);break;
    case 'KeyM':toggleSound();break;
    case 'Escape':if(mode==='fly'||mode==='hold'||mode==='scan')newAim(false);break;
   }
 });
 new ResizeObserver(fit).observe(field);window.addEventListener('resize',fit);
}
const art={};
async function init(){
 const resources=/*--pictures--*/{};
 resources.sky=getComputedStyle($('sky')).backgroundImage.slice(5,-2);
 resources.paper=getComputedStyle($('deck')).backgroundImage.slice(5,-2);
 await Promise.all(Object.entries(resources).map(([key,src])=>new Promise((resolve,reject)=>{
   let img=new Image();art[key]=img;img.onload=resolve;img.onerror=()=>reject(new Error('无法加载 '+key));img.src=src;
 })));
 restore();bind();selectRoute(0);ready=true;fit();requestAnimationFrame(animate);
}
init().catch(e=>{$('note').textContent='加载未完成，请用新版浏览器重试';console.error(e)});

