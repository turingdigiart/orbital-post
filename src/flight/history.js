import {clamp, mix,smooth,fill} from './lib.js'
import {copyCombat} from './combat.js'
// Store position, momentum and adjudicated game state, with no dependence on rendered FPS.
// Each entry is a reusable numeric snapshot for one section. 12 gates and 12 letters fit in two bit masks.
const floats='t elapsed courseTime s total x y dx dy angle speed hot charge tilt bank shake pulse thump aberr shock damage justMiss assist'.split(' ')
const discrete='shield score combo bestCombo cleared perfect mail lastGate lastCargo rollTime rollDir impactTime lastDodge empty'.split(' ')
const fields=floats.concat(discrete)
const slots=460,step=1/144,limit=3
export function flightHistory(st,events){
 const combatFrames=new Array(slots),defenses=new Array(slots)
 const items=fill(slots,()=>new Float64Array(fields.length+2))
 let head=-1,count=0,clock=0,from=0,to=0,span=0,cursor=0
 const at=(offset)=>items[(head-offset+slots)%slots]
 function reset(){
  combatFrames.fill(null);defenses.fill(null);head=-1;count=0;st.rewindLeft=1;st.rewinding=false;st.rewindGlow=st.rewindAge=st.rewindLength=0
 }
 function record(force=false){
  if(st.auto||!st.rewindLeft||st.rewinding||st.warpTime>=0||st.ended)return
  if(!force&&count&&st.t-at(0)[0]<step-1e-6)return
  head=(head+1)%slots;let a=items[head]
  count=Math.min(slots,count+1)
  if(st.escort){combatFrames[head]=copyCombat(st.combat);defenses[head]={...st.defense}}
  for(let j=0;j<fields.length;j++)a[j]=st[fields[j]]
  let gate=0,mail=0
  for(let j=0;j<12;j++){
   gate|=Number(st.path.gates[j].got)<<j
   mail|=Number(st.path.cargo[j].taken)<<j
  }
  a[fields.length]=gate;a[fields.length+1]=mail
  st.rewindLength=Math.min(limit,st.t-at(count-1)[0])
 }
 function available(){
   return !st.auto&&!st.reach&&!st.rewinding&&st.warpTime<0&&!!st.rewindLeft&&count>1&&st.rewindLength>=.65
 }
 function start(){
  if(!available())return false
  if(!st.ended&&st.t-at(0)[0]>1e-7)record(true)
  from=at(0)[0];cursor=0
  const target=from-limit
  let last=0;while(last<count-1&&at(last+1)[0]>=target-1e-7)last++
  to=at(last)[0];span=Math.max(.72,(from-to)*.548);clock=0
  st.rewindLeft=0;st.rewindAge=0;st.ended=false;st.reach=false;st.rewinding=true
  events('rewind',true,from-to)
  return true
 }
 function restore(dt){
  clock+=dt;const u=clamp(clock/span)
  const timestamp=mix(from,to,smooth(0,1,u))
  while(cursor<count-1&&at(cursor)[0]>timestamp+1e-8)cursor++
  let prev=at(cursor),next=at(Math.max(0,cursor-1))
  const f=clamp((timestamp-prev[0])/Math.max(1e-7,next[0]-prev[0]))
  for(let j=0;j<fields.length;j++)st[fields[j]]=j<floats.length?mix(prev[j],next[j],f):prev[j]
  st.empty=!!st.empty
  if(st.escort){const i=(head-cursor+slots)%slots;st.combat=copyCombat(combatFrames[i]);st.defense={...defenses[i]}}
  const mask=prev[fields.length],bag=prev[fields.length+1]
  for(let k=0;k<12;k++){
   const g=st.path.gates[k],c=st.path.cargo[k];
   g.got=!!(mask&(1<<k));g.passed=k<=st.lastGate
   c.taken=!!(bag&(1<<k));c.passed=k<=st.lastCargo
  }
  for(const z of st.path.hazards)z.passed=z.s<=st.s
  st.rewindGlow=smooth(0,.14,u)*(1-smooth(.77,1,u))
  st.rewindAge=from-st.t
  if(u>=1){
   st.rewinding=false;st.rewindGlow=0;st.rewindLength=0;
   st.rewindAge=0;count=0;
   events('rewind',false,from-to)
  }
 }
 return {available,reset,start,restore,record}
}
