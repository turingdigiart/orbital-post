import {T,V,PI,TAU,col,group,mesh,tube,box,beam,torus,metal,glowing,basic,canvasMap,flatMerge,fill,clamp,mix,sin,cos} from './lib.js'
export function cockpitRig(parent){
 const root=group(parent),base=group(root),ink=metal(0x0e192a,.51,.73),steel=metal(0x273447,.36,.85),rubber=metal(0x070f1c,.55,.49),trim=metal(0x98422c,.48,.47),cyan=glowing(0x33e4ff,1.65),orange=glowing(0xff7738,1.83),verte=glowing(0x83f5e1,1.1)
 const blue=metal(0x28374f,.46,.42)
 const map=canvasMap(776,244,(c,w,h)=>{c.fillStyle='#01141c';c.fillRect(0,0,w,h)})
 const scope=mesh(root,new T.PlaneGeometry(1.307,.411),basic(0xffffff,{map}),0,-.913,-1.877);scope.rotation.x=-.26;
 const viewport=group(root)
 for(let side of [-1,1]){
   const pts=[[.386,-.956,-2.37],[1.46,-.852,-2.22],[2.03,-.41,-1.96],[2.1,.39,-1.94],[1.616,1.03,-2.15],[.93,1.314,-2.33],[0,1.45,-2.4]].map(([x,y,z])=>V(side*x,y,z))
   for(let j=0;j<pts.length-1;j++){
     const a=pts[j],b=pts[j+1];beam(viewport,steel,a,b,.102,8);
     beam(viewport,rubber,V(a.x,a.y,a.z+.071),V(b.x,b.y,b.z+.071),.087,9)
     beam(viewport,cyan,V(a.x*.963,a.y*.965,a.z+.024),V(b.x*.963,b.y*.965,b.z+.024),.013,5)
     beam(viewport,trim,V(a.x*.939,a.y*.928,a.z-.042),V(b.x*.939,b.y*.928,b.z-.042),.019,5)
   }
   box(viewport,ink,side*1.413,-1.133,-2.14,1.4,.643,.54,-.11,-side*.11,side*.125)
   for(let j=0;j<10;j++)box(viewport,j<3?orange:j===4?steel:cyan,side*(.928+.069*j),-.783+j*.011,-1.86,.041,.089,.018,-.26,0,side*.137);
   for(let j=0;j<4;j++)box(viewport,trim,side*(1.72+.075*j),-.631+j*.036,-1.97,.038,.122,.135,0,0,side*.35)
 }
 box(base,rubber,0,-1.21,-2.46,1.93,.76,.647,-.24);
 box(base,ink,0,-1.094,-2.4,1.71,.611,.289,-.27);
 box(base,steel,0,-.795,-2.333,1.56,.059,.197,-.28);
 for(let x of [-.71,-.44,-.23,.23,.44,.71])box(base,x>0?cyan:orange,x,-.786,-2.222,.113,.021,.052)
 flatMerge(base);flatMerge(viewport)
 let last=-1
 function update(t,cam,visible,speed,charge,hit,n,i,s){
  root.visible=visible;if(!visible)return
  root.position.copy(cam.position);root.quaternion.copy(cam.quaternion);
  const f=Math.tan(cam.fov*PI/360)/.604;
  root.scale.set(f,f,1);viewport.scale.x=clamp(cam.aspect/1.777,.42,1.55)
  const narrow=clamp((1.21-cam.aspect)/.64)
  scope.scale.set(1-.307*narrow,1-.298*narrow,1)
  scope.position.y=-.913-.046*narrow;scope.position.z=-1.877+.016*narrow
  // When the window narrows, keep the illuminated arch clear of the central display.
  viewport.position.y=narrow*.069
  if(t-last>.058||t<last){
   last=t;let c=map.image.getContext('2d');c.fillStyle='#031422';c.fillRect(0,0,776,244)
   c.textAlign='center';c.fillStyle='#f7fff1';c.font='bold 90px Bahnschrift,Arial';c.fillText(Math.round(speed),388,105)
   c.fillStyle='#5adbe7';c.font='24px Bahnschrift,Arial';c.fillText('M / S',388,142)
   c.fillText('E N E R G Y',142,56);c.fillText('G A T E S',634,56)
   for(let j=0;j<16;j++){c.fillStyle=j<charge*.16?'#69fbdf':'#173846';c.fillRect(39+13*j,79,8,35)}
   c.fillStyle='#ffac67';c.font='bold 48px Bahnschrift,Arial';c.fillText(String(n).padStart(2,'0')+' / 12',634,112)
   c.lineWidth=2.2;c.strokeStyle='#37d5e6';c.beginPath();
   for(let j=0;j<690;j++)c.lineTo(43+j,183+sin(j*.106+t*9.)*(14+5*sin(j*.04+t*5.)));c.stroke()
   map.needsUpdate=true
  }
 }
 return {root,update}
}
