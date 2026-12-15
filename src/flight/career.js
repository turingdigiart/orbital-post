// Mission, pilot and inventory rules are independent of rendering and storage.
export const families=['巡航型','竞速型','重载型']
export const colors=[
 ['原厂',null],['潮汐','#02bfdb'],['朱雀','#ff492b'],['鸢尾','#a978ff'],['萤火','#d8fe40'],['曜金','#ffbd35']
]
export const fields=[['冰蓝','#52eeff'],['金橙','#ffb344'],['紫电','#d687ff'],['极光','#64ffad']]
export const fleet=[
 {name:'信燕',code:'OP–07',className:'双翼邮船',paint:'#ff8137',speed:0,turn:1,hull:3,boost:.74,desc:'转向平稳，适合连续穿门。'},
 {name:'游隼',code:'OP–12',className:'前掠快艇',paint:'#52edff',speed:3,turn:1.17,hull:2,boost:.86,desc:'转向快，提速猛。机体偏薄，小心光弹。'},
 {name:'鲸舟',code:'OP–23',className:'重型运输船',paint:'#ffca59',speed:-3,turn:.91,hull:5,boost:.65,desc:'船身结实，飞得慢。过弯要早些转向。'},
 {name:'星环',code:'OP–31',className:'环翼客邮船',paint:'#10b6ce',speed:1,turn:1.04,hull:3,boost:.68,desc:'环翼绕着座舱转。过弯灵活，直道上提速稍慢。'},
 {name:'鹿角',code:'OP–32',className:'双叉信使',paint:'#ff552a',speed:-1,turn:1.08,hull:3,boost:.71,desc:'看着机头的双叉，入弯时对准下一座星门。'},
 {name:'归雁',code:'OP–33',className:'双脊邮船',paint:'#2f89fd',speed:0,turn:.98,hull:4,boost:.69,desc:'双尾梁夹住货舱。机体厚一格，提速要慢一点。'},
 {name:'夜鳐',code:'OP–34',className:'飞翼邮船',paint:'#8662ed',speed:2,turn:.99,hull:3,boost:.73,desc:'座舱埋在宽翼里，巡航快，转向平缓。'},
 {name:'十字星',code:'OP–35',className:'四臂信使',paint:'#6ec21f',speed:-2,turn:1.1,hull:3,boost:.79,desc:'四臂围着座舱。先微调方向，再加速穿门。'},
 {name:'风帆',code:'OP–36',className:'帆翼邮艇',paint:'#e84974',speed:1,turn:1.01,hull:3,boost:.8,desc:'双帆高高竖起。冲直道有余力，弯前要松开加速。'},
 {name:'穿云',code:'OP–41',className:'长针快艇',paint:'#fa3442',speed:5,turn:1.12,hull:2,boost:.91,desc:'长鼻尖指向航线。直道最快，急弯提前收油。'},
 {name:'新月',code:'OP–42',className:'镰翼快艇',paint:'#1eb398',speed:2,turn:1.23,hull:2,boost:.8,desc:'弧翼向前包住机头。转弯很快，别把方向按太久。'},
 {name:'连星',code:'OP–43',className:'双体快艇',paint:'#de8d14',speed:4,turn:1.13,hull:2,boost:.85,desc:'两条细长船身共用一座驾驶舱。适合沿长弧加速。'},
 {name:'剪影',code:'OP–44',className:'剪翼快艇',paint:'#c243ec',speed:3,turn:1.2,hull:2,boost:.82,desc:'加速时尾翼收拢。轻点方向就能切回门心。'},
 {name:'流矢',code:'OP–45',className:'箭翼快艇',paint:'#39bdea',speed:4,turn:1.15,hull:2,boost:.89,desc:'三角翼贴着机身。斜穿门心后还能再冲一段。'},
 {name:'蜂鸟',code:'OP–46',className:'旋翼飞梭',paint:'#cee813',speed:1,turn:1.27,hull:2,boost:.76,desc:'两侧的涵道风扇一直在转。连过反向急弯最灵活。'},
 {name:'方舟',code:'OP–51',className:'平甲驳船',paint:'#da723a',speed:-4,turn:.89,hull:6,boost:.6,desc:'平甲板下有六格机体。转向慢，适合稳稳穿门。'},
 {name:'铁幕',code:'OP–52',className:'盾首运输船',paint:'#32a5cd',speed:-5,turn:.88,hull:6,boost:.67,desc:'船首的厚甲能多扛几下。巡航慢，过弯要提早转向。'},
 {name:'白鲸',code:'OP–53',className:'肋架货船',paint:'#5e72e2',speed:-2,turn:.94,hull:5,boost:.62,desc:'弧形肋架护住中舱。重载船里转向较快。'},
 {name:'远征',code:'OP–54',className:'履带推进船',paint:'#ed382c',speed:-3,turn:.87,hull:6,boost:.61,desc:'两排推进舱夹住座舱。急转时用闪避横移。'},
 {name:'驼队',code:'OP–55',className:'六舱货船',paint:'#ae6b31',speed:-4,turn:.92,hull:5,boost:.72,desc:'两侧各挂着三只货舱。重载船里，它的加速幅度最大。'},
 {name:'穹顶',code:'OP–56',className:'穹堡邮轮',paint:'#51877a',speed:-1,turn:.96,hull:4,boost:.7,desc:'圆顶下围着一圈舷窗。机体比鲸舟少一格，转向更快。'}
].map((model,id)=>({...model,id,family:id<3?id:Math.floor((id-3)/6)}))
export const manifest=families.map((_,family)=>fleet.filter(ship=>ship.family===family))
export const emitters=[
 {name:'星脉',shape:'连续脉冲',color:'#6befff',base:12,period:.15,heat:.087,vent:.78,count:1,desc:'两侧交替发出蓝色脉冲，适合追着同一架敌机连射。'},
 {name:'棱光',shape:'三束分光',color:'#ff87e6',base:10,period:.29,heat:.184,vent:.97,count:3,desc:'最多同时瞄准三架敌机。目标只有一架时，三束光会向它靠拢。'},
 {name:'日珥',shape:'贯穿光环',color:'#ffc761',base:36,period:.41,heat:.183,vent:.63,count:1,desc:'金色光环最多能穿过三架敌机。射速慢，等它们排成一线再开火。'}
]
export const parts=['合金','晶片','星核']
export const cap=6
export function systems(dash=1,guard=1){
 return {dash,guard,cooldown:+(1.15-.07*(dash-1)).toFixed(2),cost:17-dash,range:+(8+.35*(dash-1)).toFixed(2),
  capacity:100+(guard-1)*9,regen:23+(guard-1)*2,repair:+(2.3-(guard-1)*.14).toFixed(2)}
}
export function outfit(frame,frameRank,weapon,weaponRank,{dash=1,guard=1,paint=0,field=0}={}){
 const h=fleet[frame],w=emitters[weapon]
 return {frame,frameRank,weapon,weaponRank,paint,field,...systems(dash,guard),hull:h.hull+Math.floor(frameRank/2),
  turn:+(h.turn+.025*(frameRank-1)).toFixed(3),boost:h.boost+.018*(frameRank-1),speed:h.speed,
  damage:Math.round(w.base*[0,1,1.36,1.82,2.39,3.08,3.9][weaponRank]),
  period:w.period,heat:+(w.heat*(1-.026*(weaponRank-1))).toFixed(4),count:w.count,vent:w.vent}
}
export function equipped(p){return outfit(p.frame,p.ships[p.frame],p.weapon,p.gear[p.weapon],p)}
export const starter=outfit(0,1,0,1)
export const rankName=['见习','投递员','领航员','星桥使者','星海信使','首席邮航员']
const names=['落日哨站','晨雾栈桥','双星信标','灼风回廊','熔金钟楼','极光渡口','银鲸水道','折光冰峡','镜海灯舟','霜潮穹顶','余晖群岛','星尘回廊','暗潮邮路','最后灯塔','暮潮之眼']
const letters=[
 '你捎来的向日葵今天开了。我得踮起脚，才能从窗沿上看见花。','雾还没散。我听见隔壁船舱也在拆信。','我和妹妹在两颗星上，今晚却收到了同一天寄出的信。','风停了。拆信的时候，掌心沾了点封口的金粉。','钟楼又响了。听见最后那一声了吗？那是我替你敲的。',
 '明早渡船靠岸，我在蓝灯下等你。','我刚翻到你画小鱼的那一页，一头鲸从窗前游过。','冰壁把你的笔迹映了四遍。我也读了四遍。','照着你的星图，我把灯转了半圈。远处有艘船闪了两下。','冰层裂开一条缝，底下的海还亮着。我们可以回去了。',
 '岛上的孩子把回信叠成了小船。请替我们捎去第一艘。','抖开信纸，桌上多了一片星尘。','你问黑洞那边还有人收信吗？有啊。昨晚我们还争着给你写回信。','灯油只剩一点了。我想把它留到你返航的时候。','你寄来的第一封信，绕了好大一圈才到。下次，换我们去给你送信。'
]
export const bosses=['日轮守钟人','冰镜织者','暮潮之眼']
export const bossNotes=['日轮交替发出横排和竖排光弹。','冰镜发出斜向光弹，蓄能时横移。','暮潮会短暂合拢护环。等护环张开再连射。']
export const relayNames=['外港','星桥','碎石带','偏航湾','回声塔','投递站']
function createMission(_,level){
 const legs=4+Math.floor(level/5),count=20+2*level,world=Math.floor(level/5)
 const chief=(level+1)%5===0?world:-1
 const sections=Array.from({length:legs},(_,leg)=>{
  const final=leg===legs-1,boss=final?chief:-1
  const zone=final?world:(level+leg+Math.floor(leg/3))%3
  const size=Math.floor(count*(leg+1)/legs)-Math.floor(count*leg/legs)
  const speed=69+level*.34+[-1,2,-2,1,0,1][leg]
  const gates=6+Math.floor(level/4)+(leg%3===2&&level<12?1:0)
  let target=boss>=0?1:Math.max(2,Math.round(size*(.48+level*.013)))
  const name=names[level],relay=final?'投递站':relayNames[leg]
  const task=boss>=0?'chief':leg===0?'patrol':['sweep','collect','precision','salvage'][(level+leg-1)%4]
  if(task==='collect')target=level<9?3:4
  if(task==='salvage')target=1+Math.floor(level/5)
  const objective=boss>=0?'击破'+bosses[boss]:task==='collect'?'收取 '+target+' 封金色信件':
   task==='precision'?'拦截 '+target+' 架，每完美穿门 3 次可抵 1 架':
   task==='salvage'?'击落 '+target+' 架紫色菱翼机':'击落 '+target+' 架敌机'
  return {level,leg,legs,zone,boss,size,gates,target,speed,name,relay,final,
   task,objective}
 })
 return {level,name:names[level],legs,count,world,chief,sections,letter:letters[level],
  recommended:[1,1,1,2,2,2,3,3,3,4,4,4,5,5,6][level]}
}
export const missions=Array.from({length:15},createMission)
export const numbers=i=>String(i).padStart(2,'0')
function oldRun(level){
 return {level,leg:0,score:0,mail:0,gates:0,kills:0,kites:0,bosses:0,elapsed:0,bestCombo:0}
}
export function baseRun(level){
 return {...oldRun(level),parries:0,evades:0,blocks:0,defensePoints:0,bestChain:0}
}
export function totals(s){
 const p=s.checkpoint,c=s.combat,d=s.defense
 return {level:s.level,leg:s.leg+1,score:s.score,mail:p.mail+s.mail,gates:p.gates+s.cleared,
  kills:p.kills+c.kills,kites:p.kites+c.kites,bosses:p.bosses+Number(c.bossDown),
  elapsed:Math.round(s.elapsed*1000),bestCombo:s.bestCombo,
  parries:p.parries+d.parries,evades:p.evades+d.evades,blocks:p.blocks+d.blocks,
  defensePoints:p.defensePoints+d.points,bestChain:Math.max(p.bestChain,d.best)}
}
export function quote(type,index,rank){
 if(rank>=cap)return null
 if(type==='ships'&&index>=3&&!rank){
  const slot=(index-3)%6,group=fleet[index].family
  return [285+100*slot+35*group,4+slot+group,1+Math.floor(slot/2),0]
 }
 if(!rank)return [type==='gear'?(index===1?340:540):(index===1?400:550),index===1?6:9,index===1?1:2,0]
 const factor=type==='gear'?1:type==='ships'?.68:.5
 return [Math.round([0,390,740,1280,2040,2800][rank]*factor),Math.ceil([0,7,13,21,33,48][rank]*factor),[0,1,3,6,9,13][rank],rank===5?1:0]
}
export const symbols=['星币',...parts]
function oldPilot(){
 return {version:3,revision:0,credits:0,alloy:0,prism:0,core:0,frame:0,weapon:0,
  ships:[1,0,0],gear:[1,0,0],cleared:0,bests:Array(15).fill(0),wins:Array(15).fill(0),checkpoints:Array(15).fill(null)}
}
function upgrade(p){
 return {...p,version:4,ships:[...p.ships,...Array(fleet.length-3).fill(0)],dash:1,guard:1,paint:0,field:0,
  checkpoints:p.checkpoints.map(r=>r&&{...baseRun(r.level),...r})}
}
export function freshPilot(){return upgrade(oldPilot())}
export function repaint(p,key,id){
 const values=key==='paint'?colors:key==='field'?fields:null
 if(!values||!Number.isInteger(id)||id<0||id>=values.length||p[key]===id)return false
 p[key]=id;return true
}
const wallet=['credits','alloy','prism','core']
export const funds=p=>wallet.map(k=>p[k])
const clone=p=>JSON.parse(JSON.stringify(p))
export function purchase(p,type,index,oldRank){
 const module=type==='dash'||type==='guard'
 if(module?index!==0||p[type]!==oldRank:
   !['gear','ships'].includes(type)||!Number.isInteger(index)||index<0||index>=p[type].length||p[type][index]!==oldRank)return false
 const cost=quote(type,index,oldRank)
 if(!cost||cost.some((n,i)=>p[wallet[i]]<n))return false
 cost.forEach((n,i)=>p[wallet[i]]-=n)
 if(module){p[type]++;return true}
 p[type][index]++
 p[type==='gear'?'weapon':'frame']=index
 return true
}
export function selectPart(p,type,index){
 if(!['gear','ships'].includes(type)||!Number.isInteger(index)||index<0||index>=p[type].length||!p[type][index])return false
 p[type==='gear'?'weapon':'frame']=index
 return true
}
const max=99999999,maxRevision=Number.MAX_SAFE_INTEGER-2
export function reward(p,r){
 const first=!p.wins[r.level],extra=first?210+r.level*18:0
 const base=Math.floor(r.score/(first?68:125)),grade=r.score>=r.leg*8400?'S':r.score>=r.leg*6000?'A':'B'
 const items=[base+extra,r.kills-r.kites-r.bosses,r.kites,r.bosses]
 return {first,base,extra,grade,items}
}
export function bank(p,r){
 if(!Number.isInteger(r.level)||r.level<0||r.level>p.cleared||r.level>14)return false
 const checkpoint=p.checkpoints[r.level]||baseRun(r.level)
 if(checkpoint.leg+1!==r.leg||r.score<=checkpoint.score||r.leg>missions[r.level].legs)return false
 if(r.leg<missions[r.level].legs){p.checkpoints[r.level]=clone(r);return {relay:true}}
 const result=reward(p,r)
 p.checkpoints[r.level]=null
 p.bests[r.level]=Math.max(p.bests[r.level],r.score)
 p.wins[r.level]=Math.min(max,p.wins[r.level]+1)
 p.cleared=Math.max(r.level+1,p.cleared)
 result.items.forEach((value,i)=>{
  result.items[i]=Math.min(value,max-p[wallet[i]])
  p[wallet[i]]+=result.items[i]
 })
 return result
}
// Only exact numeric data with a matching schema is accepted. Imported values
// never reach HTML, script evaluation, object merging or property dispatch.
const uint=(n,limit=max)=>Number.isSafeInteger(n)&&n>=0&&n<=limit
const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)
const exact=(x,y)=>obj(x)&&Object.keys(x).sort().join('|')===Object.keys(y).sort().join('|')&&Object.keys(y).every(k=>Object.hasOwn(x,k))
const array=(a,n,fn)=>Array.isArray(a)&&a.length===n&&a.every(fn)
function validate(p,old){
 if(!exact(p,old?oldPilot():freshPilot())||p.version!==(old?3:4)||!uint(p.revision,maxRevision)||!wallet.every(k=>uint(p[k]))||
   !uint(p.frame,old?2:fleet.length-1)||!uint(p.weapon,2)||!uint(p.cleared,15))return false
 if(!old&&(!uint(p.paint,colors.length-1)||!uint(p.field,fields.length-1)||!['guard','dash'].every(k=>uint(p[k],cap)&&p[k]>0)))return false
 if(!['ships','gear'].every(k=>array(p[k],old||k==='gear'?3:fleet.length,x=>uint(x,cap))&&p[k][0]>0)||!p.gear[p.weapon]||!p.ships[p.frame])return false
 if(!['bests','wins'].every(k=>array(p[k],15,(x,i)=>uint(x)&&Boolean(x)===(i<p.cleared))))return false
 return array(p.checkpoints,15,(r,i)=>{
  if(r===null)return true
  const m=missions[i]
  if(i>p.cleared||!exact(r,old?oldRun(0):baseRun(0))||r.level!==i||!Object.values(r).every(n=>uint(n))||!r.leg||r.leg>=m.legs)return false
  const past=m.sections.slice(0,r.leg),sum=k=>past.reduce((n,v)=>n+v[k],0)
  const minFor=task=>past.filter(x=>x.task===task).reduce((n,x)=>n+x.target,0)
  if(!old){
   const perfect=r.evades+r.parries
   if(r.blocks<r.parries||r.bestChain>Math.min(5,perfect)||Boolean(perfect)!==Boolean(r.bestChain)||
    r.blocks+r.evades>40*r.leg||r.defensePoints<perfect*300||r.defensePoints>perfect*660||r.score<r.defensePoints)return false
  }
  return r.bosses===0&&r.mail>=minFor('collect')&&r.kites>=minFor('salvage')&&r.mail<=12*r.leg&&r.gates>=sum('gates')&&r.gates<=12*r.leg&&
   r.kills>=past.reduce((n,x)=>n+(['sweep','patrol','salvage'].includes(x.task)?x.target:0),0)&&r.kills<=sum('size')&&r.kites<=r.kills&&r.bestCombo<=12&&
   r.score>=r.kills*320+r.gates*120+r.mail*175+(old?0:r.defensePoints)&&r.score<=24000*r.leg+(old?0:r.defensePoints)&&r.elapsed>=11000*r.leg&&r.elapsed<=55000*r.leg
 })
}
export function validPilot(p){return validate(p,false)}
function checksum(input){
 let a=2166136261
 for(let i=0;i<input.length;i++)a=Math.imul(a^input.charCodeAt(i),16777619)
 return (a>>>0).toString(16).padStart(8,'0')
}
export function pack(pilot){
 if(!validPilot(pilot))throw Error('schema')
 return JSON.stringify({format:'ORBITAL-POST-4',pilot,check:checksum(JSON.stringify(pilot))})
}
export function unpack(raw){
 if(typeof raw!=='string'||raw.length>16384)throw Error('length')
 const v=JSON.parse(raw)
 const old=v?.format==='ORBITAL-POST-3'
 if(!exact(v,{format:0,pilot:0,check:0})||!old&&v.format!=='ORBITAL-POST-4'||!validate(v.pilot,old)||v.check!==checksum(JSON.stringify(v.pilot)))throw Error('format')
 return old?upgrade(v.pilot):v.pilot
}
// Reject stale tabs before a mutation. A quota or privacy error falls back
// to the in-memory pilot, who can still export and finish the campaign.
export const oldKey='orbital-post.career.v3',saveKey='orbital-post.career.v4'
export function openStore(storage){
 let p=freshPilot(),raw=null,legacy=null,mode='local',warning=''
 const read=()=>storage.getItem(saveKey)
 try{
  raw=read()
  if(raw===null)legacy=storage.getItem(oldKey)
  if((raw??legacy)!==null){
   try{p=unpack(raw??legacy)}catch{mode='invalid';warning='本地存档读不出来。原存档已保留，请导入备份。'}
  }
  if(mode==='local'){
   const temp=saveKey+'.probe'
   storage.setItem(temp,'1');storage.removeItem(temp)
  }
 }catch{mode='memory';warning='这个窗口无法保存进度。离开前请先导出存档。'}
 function changed(){
  if(mode==='conflict')return true
  if(mode==='memory')return false
  try{
   if(read()!==raw||raw===null&&storage.getItem(oldKey)!==legacy){mode='conflict';warning='另一个窗口更新了存档。请刷新本页，再继续远征。';return true}
  }catch{mode='memory';warning='存档暂存于本页。离开前请导出。'}
  return false
 }
 function mutate(fn,replacement=null){
  if(changed())return false
  const next=clone(replacement||p),result=fn(next)
  if(!result)return false
  next.revision=p.revision>=maxRevision?0:p.revision+1
  if(!validPilot(next))return false
  if(mode==='local'||replacement&&mode==='invalid'){
   const encoded=pack(next)
   try{
    if(changed())return false
    storage.setItem(saveKey,encoded)
    raw=encoded
    if(read()!==raw){mode='conflict';warning='存档已经更新，请刷新后继续。';return false}
    mode='local';warning=''
   }catch{mode='memory';warning='存储空间不足。进度暂存于本页，离开前请导出。'}
  }
  p=next;return result
 }
 return {get pilot(){return p},get mode(){return mode},get warning(){return warning},mutate,changed,
  exportData:()=>pack(p),importData:text=>{try{return mutate(()=>true,unpack(text))}catch{return false}}}
}
