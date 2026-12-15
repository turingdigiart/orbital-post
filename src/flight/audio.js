import {createStudio} from '../sound/studio.js'
import {fleet} from './career.js'
const family=id=>fleet[id]?.family??0
const cues={dash:'roll',raise:'guard',block:'spark',parries:'restore',evades:'evade',shatter:'vent'}
export function soundStudio(){
 const studio=createStudio('flight'),frame=studio.frame,effect=studio.effect
 // The original flight rack has three independent propulsion voices. Project
 // only the input of the mixer, not the actual ship selected in the hangar.
 studio.frame=s=>{
  const id=s.setup?.frame??s.frame??0
  if(id<3)return frame(s)
  const f=family(id)
  if(!s.setup)return frame({...s,frame:f})
  return frame({...s,setup:{...s.setup,frame:f}})
 }
 studio.effect=(kind,info={})=>{
  if(info?.frame>=3)info={...info,frame:family(info.frame)}
  if(kind==='raise'){info={...info,on:true};effect('grab',info)}
  if(kind==='block')effect('guard',{...info,on:false})
  if(kind==='shatter')effect('miss',info)
  if(kind==='parries')effect('ready',info)
  if(kind==='dash')effect('edge',info)
  return effect(cues[kind]||kind,info)
 }
 return studio
}
