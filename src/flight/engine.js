import {T,V,Q,PI,TAU,rng,fill,group,mesh,clamp,mix,smooth,approach,sin,cos,col,abs} from './lib.js'
import {routes,BIOMES,coord,center,basis,bounds,end,first,gateCount,lengthPerGate,laneSpeed,express,orbitAt,updateOrbit,deadlines} from './path.js'
import {makePost} from './post.js'
import {makeLights} from './light.js'
import {makeFleet} from './spacecraft.js'
import {makeUniverse} from './universe.js'
import {makeGates} from './gates.js'
import {createDebris} from './debris.js'
import {makeEffects} from './effects.js'
import {cockpitRig} from './cockpit.js'
import {soundStudio} from './audio.js'
import {flightHistory} from './history.js'
import {defenseState,releaseField,updateDefense,startDash,intercept,rollCover,dashTime} from './defense.js'
import {mailFlight} from './dispatch.js'
import {escortRoute,missions,startCombat,clearCombat,stepCombat,progress} from './combat.js'
import {makePatrol} from './patrol.js'
import {starter,baseRun,totals} from './career.js'
const bankQ=Q(),tmpQ=Q(),tmpV=V(),spare=V(),eye=V(),focus=V(),yaxis=V(0,1,0),xaxis=V(1,0,0),zaxis=V(0,0,1)
const laneFog=[0x1a2637,0x0c2b42,0x1f1429];
const maxPitch=1.31
export const cameras=['追尾','驾驶舱','环绕','电影']
function graphics(canvas){
 const post=makePost(canvas),{renderer}=post;
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(58,innerWidth/innerHeight,.077,20000)
 scene.fog=new T.FogExp2(laneFog[0],.00162)
 const lights=makeLights(scene,renderer),universe=makeUniverse(scene),ship=makeFleet(scene),gates=makeGates(scene),debris=createDebris(scene),cockpit=cockpitRig(scene),fx=makeEffects(scene,ship),sound=soundStudio()
 const patrol=makePatrol(scene)
 return {post,scene,cam,lights,universe,ship,gates,debris,cockpit,fx,sound,patrol,makeDelivery:mailFlight}
}
export function makeEngine(canvas,events,display=graphics){
 const {post,scene,cam,lights,universe,ship,gates,debris,cockpit,fx,sound,patrol,makeDelivery}=display(canvas)
 const control={keys:new Set(),fire:false,guard:false,ptr:false,steerX:0,steerY:0,boost:false,orbit:false,az:0,el:.34,zoom:1,returnCam:0,autoSpin:true}
 const st={auto:true,practice:false,defense:null,escort:false,level:0,leg:0,setup:starter,checkpoint:null,nextCheckpoint:null,combat:null,lastDodge:-3,zone:0,path:routes[0],s:0,t:0,elapsed:0,total:0,speed:76,angle:0,x:0,y:0,dx:0,dy:0,tx:0,ty:0,
   hot:0,charge:100,empty:false,shield:3,rollTime:-20,rollDir:1,recover:0,throttle:0,warp:0,warpTime:-1,targetZone:0,
   jump:false,flash:0,aberr:0,damage:0,shock:1,pulse:0,thump:0,impactTime:-3,
   score:0,startScore:0,combo:0,bestCombo:0,cleared:0,perfect:0,mail:0,lastGate:-1,lastCargo:-1,chain:0,stageDone:0,
   camera:3,camTheta:0,camElev:.29,camRad:14.4,camLean:0,camFov:58,camFocus:0,viewAge:0,director:0,tilt:0,bank:0,freeTime:0,
   intro:true,paused:false,ended:false,inside:false,chapter:0,reach:false,assist:0,justMiss:0,near:false,courseTime:0,
   fps:60,quality:1,cameraStable:0,shake:0,skip:false}
 const orientation=Q(),rotation=Q(),lastPos=V(),pred=V(),goal=V(),demand=V(),target=V(),aim=V(),up=V(),pitch=V()
 const viewport={w:1,h:1,dpr:1,ratio:1,base:1}
 const previous={x:0,y:0,s:0},history=flightHistory(st,events)
 let delivery=null
 let ready=false,trailClock=0,usingFast=false,readySnap=false
 function resize(w=innerWidth,h=innerHeight,q=st.quality){
   if(!w||!h)return
   viewport.w=w;viewport.h=h;viewport.ratio=w/h;cam.aspect=w/h;
   const base=Math.min(1.6,window.devicePixelRatio||1,Math.sqrt(3050000/(w*h)))
   st.quality=q;viewport.base=base;viewport.dpr=base*q;
   cam.updateProjectionMatrix();post.resize(w,h,viewport.dpr)
 }
 function resetControls(){
   control.keys.clear();control.guard=false;control.fire=false;control.ptr=false;control.boost=false;control.orbit=false;control.autoSpin=true;control.steerX=control.steerY=0
 }
 function terrain(i,keep=false){
   st.zone=i;st.path=st.escort?escortRoute(st.level,st.leg):(st.expert?express:routes)[i];st.s=0;st.x=st.y=st.dx=st.dy=st.bank=st.tilt=0;st.courseTime=0;
   st.limit=deadlines[i];st.required=st.escort?st.path.spec.gates:st.expert?10:8
   st.combat=st.escort?startCombat(st.setup):null;st.defense=st.escort?defenseState(st.setup):null;st.lastDodge=st.t-2;st.reason=''
   st.rewindAge=0
   if(st.expert)updateOrbit(st.path,0)
   st.charge=100;st.shield=3;st.empty=false;st.combo=st.cleared=st.perfect=st.mail=0;st.lastGate=-1;st.lastCargo=-1;st.rollTime=st.t-6;st.pulse=st.damage=0;st.shock=1;
   history.reset();st.impactTime=st.t-4;st.justMiss=0;st.angle=0;st.rollDir=1
   st.path.gates.forEach(g=>g.got=g.passed=false);
   st.path.cargo.forEach(c=>c.taken=c.passed=false);st.path.hazards.forEach(h=>h.passed=false);
   gates.set(st.path);debris.set(st.path);fx.reset();st.startScore=st.score;st.viewAge=0;
   scene.fog.color.setHex(laneFog[i]);scene.fog.density=i===2?.00186:.00145;
   lights.key.color.setHex(st.path.spec.key);
   lights.key.position.set(i===1?-5:5,4,-6);lights.rim.position.set(i===1?5:-5,1.2,-4);
   lights.rim.color.setHex(i===2?0xff594e:0x78caff);
   lights.hemi.color.setHex(i===2?0xccdbff:0xf2f4ff)
   lights.under.color.setHex(0x56d7ff)
   lights.key.intensity=i===1?1.64:1.76;lights.back.intensity=.39;
   if(!keep){st.speed=st.auto?57:68;st.hot=0;st.warp=0;st.warpTime=-1;st.flash=0;st.shake=0;st.jump=false;st.director=0;st.total=0}
   previous.s=previous.x=previous.y=0;trailClock=0;st.freeTime=0;
   events('chapter',i)
 }
 function reset(auto,chapter=0,startCam=false,expert=st.expert,escort=false){
  resetControls();sound.clear?.()
  if(!escort)st.practice=false
  st.escort=!auto&&!!escort;st.expert=!st.escort&&!auto&&!!expert;st.dispatch=-1
  st.auto=auto;st.ended=false;st.paused=false;st.startScore=0;st.score=0;st.bestCombo=0;st.chapter=chapter;st.stageDone=0;
  st.camera=auto?3:(st.camera===1?1:0);st.elapsed=0;st.reach=false;st.chain=0;st.assist=auto?0:3.5;st.intro=auto;st.thump=0;control.zoom=1;
  st.nextCheckpoint=null
  if(st.escort){
   const cp=st.checkpoint
   st.elapsed=cp.elapsed/1000;st.score=cp.score;st.bestCombo=cp.bestCombo;st.stageDone=cp.leg
  }else{st.leg=0;st.checkpoint=null}
  ship?.select?.(st.setup.frame,st.setup.weapon,st.setup)
  terrain(chapter)
  if(startCam)st.camera=0;
  st.camTheta=auto&&st.camera===3?-.675:0;st.camElev=auto?.446:.302;st.camRad=auto?12.87:14.7;
  st.camFocus=auto?-.6:.36;st.camLean=0;st.camFov=auto?52:58;
  readySnap=true;
  events('mode',auto)
  if(!auto)sound.effect('launch')
 }
 function escort(level=0,setup=starter,checkpoint=null,practice=false){
  const m=missions[level]
  if(!m||!Number.isInteger(level))return false
  const cp=checkpoint||baseRun(level)
  if(cp.level!==level||!m.sections[cp.leg])return false
  st.practice=!!practice;st.level=level;st.leg=cp.leg;st.checkpoint={...cp};st.setup=setup
  reset(false,m.sections[cp.leg].zone,false,false,true)
  return true
 }
 function setCamera(id){
   if(id===st.camera)return;
   st.camTheta=Math.atan2(Math.sin(st.camTheta),Math.cos(st.camTheta))
   st.camLean=Math.atan2(Math.sin(st.camLean),Math.cos(st.camLean))
   if(st.camera===1&&id!==1){st.camRad=11.9;st.camElev=.264;st.camTheta=0}
   if(id===2){control.az=st.camTheta-.39;control.el=clamp(st.camElev,.19,.78);control.autoSpin=true}
   st.camera=(id+4)%4;st.viewAge=0;control.zoom=1;st.aberr=.31;sound.effect('camera',{id:st.camera});events('camera',st.camera)
 }
 function dash(x=0,y=0){
   if(!x&&!y){
    const keys=control.keys
    x=Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'))
    y=Number(keys.has('KeyW')||keys.has('ArrowUp'))-Number(keys.has('KeyS')||keys.has('ArrowDown'))
    if(control.ptr&&!x&&!y){x=control.steerX-st.x;y=control.steerY-st.y}
   }
   const ok=startDash(st,x,y,combatEvent)
   if(ok){st.aberr=.28;st.shake=.052}
   return ok
 }
 function roll(dir=0){
   if(st.defense&&(st.defense.active||st.defense.age<dashTime))return false
   if(st.ended||st.paused||st.rewinding||st.warpTime>=0||st.t-st.rollTime<1.37||st.charge<10&&!st.auto)return false
   st.rollTime=st.t;st.rollDir=dir||((st.dx>=0)?-1:1);if(!st.auto)st.charge=Math.max(0,st.charge-10)
   st.aberr=.31;sound.effect('roll',{pan:st.rollDir*.92});events('roll',st.rollDir);return true
 }
 function warpTo(i,skip=false){
  if(st.warpTime>=0||st.ended)return
  releaseField(st.defense);st.warpTime=0;st.targetZone=(i+3)%3;st.jump=false;st.skip=skip;st.impactTime=st.t;
  st.rollTime=st.t-4;st.shake=.147;sound.effect('warp');events('warp',st.targetZone)
 }
 function takeOver(atStart=false){
  if(!st.auto&&atStart)return reset(false,st.zone)
  if(!st.auto)return
  if(atStart||st.warpTime>=0||st.lastGate>1||st.shield<=0){
   const camid=st.camera;reset(false,st.zone);if(camid===1)st.camera=1;return
  }
  st.auto=false;st.intro=false;st.viewAge=0;st.camera=st.camera===1?1:0;st.assist=2.5;
  st.chapter=st.zone;st.score=0;st.bestCombo=0;st.combo=0;st.startScore=0;events('mode',false);
 }
 function pause(value,quiet=value){st.paused=value;resetControls();sound.freeze(quiet)}
 function rewind(){
   if(st.paused||!history.start())return false
   resetControls();fx.reset();lights.impulse.intensity=0
   sound.effect('rewind');return true
 }
 function signal(hue,pos,power,range=30){
   lights.impulse.color.setHex(hue);lights.impulse.position.copy(pos);lights.impulse.distance=range;lights.impulse.intensity=power
 }
 function cue(kind,p,n=0){events(kind,p,n)}
 function finish(success,reason){
  st.reason=reason;releaseField(st.defense)
  if(st.combat)clearCombat(st.combat)
  st.ended=true;st.reach=success;st.hot=0;st.warpTime=-1;st.warp=0;st.flash=0;
  if(success){
   st.dispatch=0
   if(!delivery)delivery=makeDelivery(scene)
   if(st.camera===1){st.camRad=12.6;st.camElev=.23}
   st.camera=0;control.zoom=1;st.camTheta=0;st.camLean=0
  }
  sound.effect(success?'clear':'lost');resetControls();cue('finish',success,reason)
 }
 function register(g,d){
   g.passed=true;st.lastGate=g.id;
   if(d<g.r){
    g.got=true;st.cleared++;st.combo++;st.bestCombo=Math.max(st.combo,st.bestCombo)
    const precise=d<g.r*.38,shieldBefore=st.shield;
    st.perfect+=precise?1:0;
    const amount=(precise?240:120)*Math.min(5,1+Math.floor((st.combo-1)/3))+(st.hot>.55?50:0)
    if(!st.auto){st.score+=amount;if(st.combo%5===0)st.shield=Math.min(3,st.shield+1)}
    st.charge=clamp(st.charge+(precise?24:16),0,100)
    st.shock=0;st.pulse=.94;st.aberr=.42;st.thump=1.07;st.shake=.06;
    fx.burst(g.pos,g.rot,st.path.spec.accent,147,8,16,.99,st.speed*.82)
    signal(st.path.spec.accent,g.pos.clone().addScaledVector(V(0,1,-.58).applyQuaternion(g.rot),3),144,26)
    sound.effect('gate',{combo:st.combo,precise,pan:(g.x-st.x)/g.r})
    if(st.shield>shieldBefore)sound.effect('restore')
    cue('pass',precise,amount)
   }else{
    st.combo=0;st.justMiss=1.06;st.charge=clamp(st.charge-5,0,100);sound.effect('miss',{pan:(g.x-st.x)/7});cue('miss',d);
   }
 }
 function combatEvent(type,e,points=0){
   if(type==='spark'||type==='destroy'){
    const death=type==='destroy',hue=death?0xff7730:0x87faff
    const pos=coord(st.zone,st.s+e.d,e.x,e.y),q=basis(st.zone,st.s+e.d)
    fx.burst(pos,q,hue,death?168:14,death?e.r:1,death?19:6,death?.75:.21,st.speed*.84)
    if(death){signal(hue,pos,160,22);st.shake=Math.max(st.shake,e.type==='crown'?.28:.11)}
   }
   if(type==='shot')sound.effect(type,{id:e,weapon:st.setup.weapon,heat:st.combat.heat})
   else sound.effect(type,{type:e?.type,chief:e?.chief?e.type:undefined,pan:type==='block'||type==='parries'?st.defense.bearingX:type==='dash'?st.defense.dx/10:((e?.x??st.x)-st.x)/16})
   cue(type,e,points)
 }
 function hurt(pos){
   const hull=st.escort&&st.shield<=0
   if(st.shield>0)st.shield--
   else if(st.escort)st.combat.hull--
   if(st.escort){st.combat.taken++;st.defense.chain=st.defense.chainTime=0}
   st.damage=1;st.shake=st.escort?.46:.62;st.combo=0;st.impactTime=st.t;st.speed*=st.escort?.78:.57;st.charge=Math.max(0,st.charge-8)
   fx.burst(pos,orientation,0xff5b19,112,4,12,.74,st.speed*.96)
   sound.effect('hit',{hull});cue('hit',st.shield)
   if(st.escort?st.combat.hull<=0:st.shield<=0)finish(false,st.escort?'hull':'shield')
 }
 function collide(dt){
   const route=st.path
   const distAt=g=>{
     const f=clamp((g.s-previous.s)/Math.max(.00001,st.s-previous.s))
     return Math.hypot(mix(previous.x,st.x,f)-g.x,mix(previous.y,st.y,f)-g.y)
   }
   for(const g of route.gates){
    if(!g.passed&&g.s<=st.s){register(g,distAt(g))}
   }
   for(const packet of route.cargo){
    if(!packet.passed&&packet.s<=st.s){
      packet.passed=true;st.lastCargo++;
      if(distAt(packet)<=packet.r){
       st.mail++;packet.taken=true;
       if(!st.auto)st.score+=175;
       st.charge=clamp(st.charge+13,0,100);
       st.pulse=.31;signal(0xffbb36,packet.pos,137,17)
       fx.burst(packet.pos,packet.rot,0xffbb29,74,2.42,8,.75,st.speed*.76)
       sound.effect('bonus',{pan:(packet.x-st.x)/packet.r});cue('card',st.mail)
      }
    }
   }
   for(const d of route.hazards){
    if(!d.passed&&st.s>=d.s){
     d.passed=true;const gap=distAt(d)-d.r;
     if(gap<1.21&&!st.auto){
      if(st.escort&&intercept(st,{x:d.x,y:d.y,tx:d.x,ty:d.y},true,combatEvent))continue
      const rolling=st.t-st.rollTime<=(st.escort?rollCover:.773)
      if(rolling||st.t-st.impactTime<1.14){
       if(rolling){st.score+=250;sound.effect('evade',{pan:(d.x-st.x)/7});cue('dodge',250)}
      }else{
       hurt(d.pos);if(st.ended)return
      }
     }else if(gap>=1.21&&gap<3&&!st.auto){st.score+=65;sound.effect('edge',{pan:(d.x-st.x)/7});cue('edge',65)}
    }
   }
   if(st.escort){
    stepCombat(st,control.fire||control.keys.has('KeyJ'),dt,combatEvent,()=>hurt(coord(st.zone,st.s,st.x,st.y)))
    if(st.ended)return
   }
   if(st.expert&&st.courseTime>=st.limit&&st.s<end){finish(false,'time');return}
   if(st.s>=end){
    if(!st.auto&&st.cleared<st.required)finish(false,'gates')
    else if(st.escort){
     if(progress(st)<st.path.spec.target)finish(false,'escort')
     else{
      st.stageDone++
      if(st.path.spec.final)finish(true,'delivery')
      else{
       st.nextCheckpoint=totals(st)
       sound.effect('relay');cue('relay',st.nextCheckpoint)
       warpTo(missions[st.level].sections[st.leg+1].zone)
      }
     }
    }
    else if(!st.auto&&st.zone===2){st.stageDone++;finish(true,'all')}
    else{st.stageDone++;warpTo(st.zone+1)}
   }
 }
 function advance(dt){
   if(st.ended){
    st.t+=dt*.37
    if(st.reach){
     const last=st.dispatch;st.dispatch+=dt
     if(last<2.13&&st.dispatch>=2.13)sound.effect('dispatch')
     st.shake=approach(st.shake,0,7,dt);st.damage=approach(st.damage,0,7,dt)
     st.pulse=approach(st.pulse,0,7,dt);st.shock=1;st.aberr=approach(st.aberr,0,6,dt)
     st.tilt=approach(st.tilt,0,5,dt);st.bank=approach(st.bank,0,5,dt)
     st.dx=approach(st.dx,0,6,dt);st.angle=TAU*st.rollDir;st.rollTime=st.t-2
     st.speed=approach(st.speed,9,2.46,dt);st.total+=st.speed*dt
    }
    return
   }
   st.t+=dt;st.viewAge+=dt;st.elapsed+=dt;const t=st.t,route=st.path,keys=control.keys;
   st.assist=Math.max(0,st.assist-dt);st.justMiss=Math.max(0,st.justMiss-dt)
   st.aberr=approach(st.aberr,0,6.2,dt);st.shake=approach(st.shake,0,4.83,dt);st.damage=approach(st.damage,0,4.74,dt)
   st.thump=approach(st.thump,0,4.9,dt);st.shock=Math.min(1,st.shock+dt*1.46);st.pulse=approach(st.pulse,0,6,dt)
   lights.impulse.intensity=approach(lights.impulse.intensity,0,7,dt)
   const teleport=st.warpTime>=0;
   if(teleport){
     st.warpTime+=dt;let w=st.warpTime;
     st.warp=smooth(0,.81,w)*(1-smooth(1.59,2.67,w))
     st.flash=smooth(.88,1.202,w)*(1-smooth(1.3,1.85,w))
     st.shake=Math.max(st.shake,.098*st.warp)
     if(w>1.222&&!st.jump){
       st.jump=true
       if(st.escort&&st.nextCheckpoint){
        st.checkpoint=st.nextCheckpoint;st.nextCheckpoint=null;st.leg=st.checkpoint.leg
       }
       terrain(st.targetZone,true);st.intro=false
       st.score=st.auto?0:st.score;
     }
     if(w>=2.69){st.warpTime=-1;st.warp=0;st.flash=0;st.jump=false;st.skip=false;sound.effect('emerge');cue('emerge',st.zone)}
   }
   previous.x=st.x;previous.y=st.y;previous.s=st.s
   let wantsBoost=false;
   if(st.auto){
     let u=st.courseTime;
     wantsBoost=(u>4.31&&u<7.15)||(u>11.5&&u<14.9)||(u>19&&u<22.4)
     if(!teleport&&((u<8.5&&u+dt>=8.5)||(u<17.19&&u+dt>=17.19)))roll(u<10?-1:1)
   }else wantsBoost=control.boost||keys.has('ShiftLeft')||keys.has('ShiftRight')
   if(st.charge<=0)st.empty=true;
   if(st.charge>=18)st.empty=false;
   const fast=wantsBoost&&!st.empty&&!teleport;
   if(fast!==usingFast){sound.effect(fast?'boost':'glide',{frame:st.setup.frame});usingFast=fast}
   if(!teleport)st.charge=clamp(st.charge+(fast?-24.5:8.33)*dt,0,100)
   st.hot=approach(st.hot,fast?1:0,fast?3.41:2.62,dt);
   let cruise=st.escort?st.path.spec.speed+st.setup.speed:(st.auto?73:laneSpeed)+st.zone*4;
   let desired=cruise*(1+st.hot*(st.escort?st.setup.boost:.742))+st.thump*9;
   st.speed=approach(st.speed,desired,3.46,dt);
   let jumpV=teleport?(st.jump?1-smooth(0,1,st.warp):1-st.warp):1;
   let dx=st.speed*dt*(teleport?.16*jumpV:1);
   st.s+=dx;st.total+=st.speed*dt*(1+st.warp*2.71);if(!teleport)st.courseTime+=dt;
   if(st.auto||teleport){
    st.path.guide(st.s,demand)
    let q=st.path.guide(st.s+1.7),u=st.path.guide(st.s-1.7)
    st.dx=(q.x-u.x)*st.speed/3.4;st.dy=(q.y-u.y)*st.speed/3.4;
    st.x=approach(st.x,demand.x+.4*sin(.93*t),teleport?2:31,dt)
    st.y=approach(st.y,demand.y+.27*cos(1.86*t),teleport?2:31,dt)
   }else if(!st.escort||!updateDefense(st,control.guard||keys.has('KeyU'),dt,combatEvent)){
     let mx=Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'))
     let my=Number(keys.has('KeyW')||keys.has('ArrowUp'))-Number(keys.has('KeyS')||keys.has('ArrowDown'))
     let maxSpeed=29.94*(1+.28*st.hot+.11*st.zone)*(st.escort?st.setup.turn:1);
     if(control.ptr&&!mx&&!my){mx=clamp((control.steerX-st.x)/5.2,-1,1);my=clamp((control.steerY-st.y)/4.5,-1,1)}
     let norm=Math.max(1,Math.hypot(mx,my));
     st.dx=approach(st.dx,mx*maxSpeed/norm,mx?9.6:11.42,dt);st.dy=approach(st.dy,my*maxSpeed/norm,my?9.6:11.42,dt)
     st.x=clamp(st.x+st.dx*dt,-bounds[0],bounds[0]);st.y=clamp(st.y+st.dy*dt,-bounds[1],bounds[1])
     if(abs(st.x)===bounds[0])st.dx=0;if(abs(st.y)===bounds[1])st.dy=0
   }
   if(st.expert&&!teleport)updateOrbit(st.path,st.courseTime)
   if(!teleport)collide(dt)
   const dash=st.defense,dashPower=dash&&dash.age<.39?sin(PI*dash.age/.39):0
   st.bank=approach(st.bank,clamp(-st.dx*.022-dashPower*(dash?.dx||0)*.105,-.93,.93),dashPower?16:6.87,dt)
   st.tilt=approach(st.tilt,clamp(st.dy*.009,-.365,.365),7.71,dt);
   const rollT=clamp((st.t-st.rollTime)/.784);st.angle=TAU*st.rollDir*smooth(0,1,rollT)
   history.record()
 }
 function place(dt){
   const t=st.t,i=st.zone,s=st.s,auto=st.auto,base=ship.root;
   const rolling=clamp((st.t-st.rollTime)/.784),torque=sin(PI*rolling);
   basis(i,s,orientation);coord(i,s,st.x,st.y,base.position);
   st.inside=st.camera===1;
   rotation.setFromEuler(new T.Euler(st.tilt,clamp(-st.dx*.0073,-.352,.352),st.bank+st.angle+.022*sin(2.26*t)+st.warp*.143*sin(t*5),'YXZ'))
   base.quaternion.copy(orientation).multiply(rotation)
   base.visible=!st.inside
   const intensity=clamp(st.hot+st.warp);
   ship.update(t,intensity,st.bank,st.speed/122,st.warp,st.defense,st.inside)
   let ratio=viewport.ratio,short=ratio<1,scale=clamp(1.42/ratio,1,2.38)
   let yaw=0,el=.295,dst=14.97,lean=st.bank*.21-rotationDecay(t)*.022,forward=17,elevation=1.14,horizontal=0
   let angle=57.8+st.hot*12+st.warp*30+st.thump*2.72
   const j=st.courseTime,v=st.viewAge;
   if(st.camera===3){
    const q=sin(.457*j+.34),swoop=1-smooth(0,3.14,j)
    yaw=-.67*swoop+.17*sin(j*.62)*smooth(2.4,4.93,j);
    el=.302+.168*swoop+.05*sin(.724*j)
    dst=12.7+smooth(0,3,j)*2.03+.48*sin(.51*j)
    elevation=.53+.35*cos(.36*j)
    forward=4.58+10.6*(1-swoop)
    angle-=3.87*swoop;
    const side=smooth(9.6,11.51,j)*(1-smooth(12.5,14.67,j));
    yaw+=side*1.18;el+=.096*side;dst-=2.3*side;forward=mix(forward,1.07,side)
    const front=smooth(16.7,18.42,j)*(1-smooth(18.42,21.89,j))
    yaw-=front*2.68;el=mix(el,.217,front);dst-=2.1*front;forward=mix(forward,.51,Math.min(1,front*2.8));
    lean+=.083*sin(j*.48);
    horizontal=-.46*swoop
    if(i===1){
     const rise=1-smooth(1.66,3.48,j)
     el-=.156*rise;yaw+=.327*rise;elevation+=1.76*rise;
     dst+=.53*rise
    }
    if(short){yaw*=(i===0&&j<3.14?-.68:.61);el-=.074*swoop;if(i===1)yaw-=.196*(1-smooth(1.51,2.88,j))}
   }else if(st.camera===2){
     if(!control.orbit&&control.autoSpin)control.az+=dt*.314;
     yaw=control.az;el=control.el;dst=12.11;forward=.076;elevation=.021;
     lean=0;angle=54+st.hot*4.12+st.warp*18
   }else if(st.inside){
    yaw=0;el=0;dst=0;lean=st.bank*.71+st.angle;forward=20;elevation=.84;angle=64+st.hot*11+st.warp*28
   }
   if(st.warp>.058){yaw*=1-st.warp;el=mix(el,.15,st.warp);lean+=st.warp*.42*sin(2.84*st.warpTime);forward=mix(forward,17,st.warp)}
   if(short&&st.camera!==2&&!st.inside)scale=clamp(1.28/ratio,1,1.96)
   if(st.ended&&!st.inside){yaw+=.24;dst+=1.3}
   if(st.reach){
    let k=st.dispatch,u=smooth(.1,1.5,k),f=smooth(2.4,4.55,k)
    yaw=.179*sin(1.41*k)*(1-.7*f);el=.171+.05*f
    angle=53.4-u*4.81+f*6.07;forward=7.14;elevation=3.85+1.08*f
    dst=16.5-u*1.45+f*2.6;lean=0
    if(short){scale=1.58;angle+=3.5}
   }
   angle+=short?8.5:0;dst*=scale*control.zoom;
   if(!st.inside)dst=Math.max(dst,8.64);
   const camGain=readySnap?1:1-Math.exp(-dt*(st.camera===2?7.53:5.18));
   st.camTheta=mix(st.camTheta,yaw,camGain);st.camElev=mix(st.camElev,el,camGain);st.camRad=mix(st.camRad,dst,camGain)
   st.camFov=mix(st.camFov,angle,camGain);st.camLean=mix(st.camLean,lean,camGain);
   let rot=st.camTheta,dist=st.camRad,phi=st.camElev;
   eye.set(dist*sin(rot)*cos(phi),dist*sin(phi),dist*cos(rot)*cos(phi))
   let wide=st.camera===2?0:1;
   if(st.inside){
    eye.set(0,.804,-1.08).applyQuaternion(base.quaternion).add(base.position)
    focus.set(-st.dx*.079,.98+st.dy*.071,-23).applyQuaternion(orientation).add(base.position);
   }else{
    eye.x+=wide*st.bank*.94;eye.y+=wide*(-st.tilt*1.76+.049*sin(t*4));
    eye.applyQuaternion(orientation).add(base.position)
    // Orbit around a point just behind the canopy, including when changing view.
    const bias=st.camera===2?0:1-smooth(.4,1.22,abs(rot));
    focus.set(horizontal*bias-st.bank*1.08*bias,elevation*bias+st.tilt*2.74*bias,-forward*bias-.28)
    focus.applyQuaternion(orientation).add(base.position)
   }
   const noise=st.shake+intensity*.021;
   eye.x+=noise*sin(t*75.3);eye.y+=noise*cos(t*63.2)
   cam.position.copy(eye);cam.up.set(0,1,0).applyQuaternion(orientation);cam.lookAt(focus)
   cam.rotateZ(st.inside?lean:st.camLean);
   cam.fov=st.camFov;cam.updateProjectionMatrix();cam.updateMatrixWorld(true)
   lights.under.position.set(0,.27,3.55).applyQuaternion(base.quaternion).add(base.position)
   lights.under.intensity=1.2+intensity*1.53;
   universe.update(i,t,cam,post.base.height)
   patrol.update(st,cam)
   const lock=st.escort&&st.camera<2&&st.combat.lock>=0?patrol.target:null
   gates.update(t,s,st.camera===2,st.escort?cam:null,lock);debris.update(t,s)
   cockpit.update(st,cam,viewport)
   delivery?.update(st.dispatch,base.position,orientation,post.base.height,ratio)
   fx.update(t,dt,cam,orientation,st.total,st.speed,clamp(st.hot+1.11*st.warp),torque,st.pulse,st.warp,post.base.height,st.inside,ratio)
   st.visibleSpeed=st.speed*(1+st.warp*6.77)
   readySnap=false
 }
 function rotationDecay(t){return Math.sin(t*.84)+.22*Math.cos(.43*t)}
 function draw(dt=0){
   place(dt);
   post.draw(scene,cam,{tick:st.t,pulse:st.pulse,hit:st.damage,warp:st.warp,shock:st.shock,boost:st.hot,flash:st.flash,aberration:st.aberr,luma:.91,rewind:st.rewindGlow})
 }
 function simulate(dt){
   if(st.paused)return
   if(st.rewinding){
    history.restore(dt)
    if(st.expert)updateOrbit(st.path,st.courseTime)
    if(!st.rewinding){fx.reset();usingFast=st.hot>.5;st.aberr=.38}
   }else{
    let t=dt;while(t>.00001){let d=Math.min(1/100,t);advance(d);t-=d}
   }
 }
 function tick(dt){
   if(st.paused)return
   simulate(dt)
   draw(dt);
   sound.frame(st)
 }
 function aimInfo(){
   let g=st.path.gates[st.lastGate+1];if(!g)return null
   let dist=g.s-st.s;
   let f=Math.min(.095,dist/st.speed),x=st.x+f*st.dx,y=st.y+f*st.dy;
   const future=st.expert?orbitAt(g,st.courseTime+dist/st.speed,tmpV):g;
   const err=Math.hypot(future.x-x,future.y-y);
   coord(st.zone,g.s,x,y,pred);goal.copy(g.pos);let z=pred.clone().applyMatrix4(cam.matrixWorldInverse).z
   pred.project(cam);goal.project(cam)
   if(st.expert)coord(st.zone,g.s,future.x,future.y,aim).project(cam)
   return {x:(pred.x+1)*.5,y:(1-pred.y)*.5,gx:(goal.x+1)*.5,gy:(1-goal.y)*.5,ax:(aim.x+1)*.5,ay:(1-aim.y)*.5,dist,err,aligned:err<g.r,perfect:err<g.r*.38,visible:z<-.5,gate:g}
 }
 return {state:st,control,post,escort,simulate,patrol,scene,cam,viewport,ship,lights,universe,gates,debris,fx,sound,resize,reset,pause,terrain,warpTo,takeOver,setCamera,roll,dash,tick,draw,aimInfo,resetControls,rewind,canRewind:history.available}
}
