import {T,V,PI,TAU,group,mesh,metal,basic,glowing,box,tube,torus,flatMerge,beam,flare,cos,sin,mix,clamp,rng,canvasMap,labelPlane,noise,noiseFn,shader} from './lib.js'
import {makeFleet} from './spacecraft.js'
const deep=metal(0x0a1523,.65,.31),alloy=metal(0x334759,.42,.54),pale=metal(0x647f8b,.34,.61),
 black=metal(0x080e17),white=glowing(0xc9efff,2.1),sky=glowing(0x15cbfc,2.03),
 brass=metal(0xf2923e,.39,.37),amber=glowing(0xff6821,2.26)
function windowView(scene){
 const seed=rng(7168),p=new Float32Array(2400*3)
 for(let i=0;i<p.length;i+=3){
   p[i]=(seed()-.5)*230;p[i+1]=(seed()-.4)*145;p[i+2]=45+seed()*50
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.BufferAttribute(p,3))
 scene.add(new T.Points(geo,new T.PointsMaterial({color:0xaedfff,size:.094,transparent:true,opacity:.76,fog:false})))
 // Cloud bands, sea and the lit limb of a planet fill the open bay.
 const horizon=shader(`
  varying vec3 n;
  void main(){n=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  noiseFn+`varying vec3 n;uniform float t;
  void main(){
   vec3 p=normalize(n),sun=normalize(vec3(.78,.49,-.76));
   float light=clamp(dot(p,sun),0.,1.),rim=pow(1.-abs(dot(normalize(vec3(.51,.42,-1.)),p)),2.);
   vec2 xy=vec2(p.x-p.z*.68,p.y-p.x*.11);
   float f=fb(xy*8.+vec2(t*.002,0.));
   float layer=fb(xy*vec2(16.,21.)+.98*f+vec2(t*.0005,t*.0008));
   vec3 sea=mix(vec3(.001,.014,.044),vec3(.025,.21,.48),f);
   vec3 cloud=mix(sea,vec3(.17,.47,.65),smoothstep(.51,.77,layer+.13*f));
   vec3 color=cloud*light*light*.65+vec3(.015,.31,.65)*rim+vec3(.001,.008,.027);
   gl_FragColor=vec4(color,1.);
  }`,{t:0,noiseTex:noise},{fog:false})
 mesh(scene,new T.SphereGeometry(33,64,48),horizon,-36,-24,38)
 const frame=group(scene)
 for(const side of [-1,1]){
  for(let i=0;i<4;i++){
   const pillar=group(frame,side*(10.55+i*2),1.3,6-i*4)
   pillar.rotation.z=-side*.14
   box(pillar,deep,0,2.67,0,1.04,27.7,1.93)
   for(let j=0;j<12;j++){
    box(pillar,alloy,0,j*2.1-8,-.3,1.47,.34,2.83)
    box(pillar,j%3===2?amber:sky,-side*.55,j*2.1-7.1,-.98,.114,1.31,.18)
   }
   beam(pillar,alloy,V(0,3,-.16),V(-side*3.5,7.32,-.16),.46)
  }
  const wall=group(frame,0,0,12.35)
  box(wall,alloy,side*13,5,0,3.7,18,2)
  for(let i=0;i<9;i++)box(wall,i===5?brass:pale,side*11.65,7-i*.72,-1.15,1,.57,.27)
  beam(wall,white,V(side*11.1,4,-1.15),V(side*11.1,-3,-1.15),.065)
  beam(wall,alloy,V(side*10.99,4,0),V(side*7.43,7,0),.89)
  beam(wall,sky,V(side*10.47,3.46,0),V(side*6.88,6.49,0),.071)
  for(let k=0;k<6;k++){
   const x=side*(6.97+k*.66)
   box(frame,black,x,-1.42,6.05,.56,1.88,.46)
   box(frame,k%2?white:brass,x,-.57,6.05,.54,.078,.61)
   box(frame,alloy,x,-1.36,5.82,.41,1.41,.1)
  }
 }
 for(let i=0;i<6;i++){
  const z=i*3.97-12
  // A 17.9 m orbit reaches 12.72 m at maximum elevation. Keep the roof
  // and all its service rails above the entire camera envelope.
  box(frame,deep,0,15.19,z,40,1.1,3.99)
  for(let side of [-1,1])box(frame,white,side*6.7,14.62,z,.31,.09,3.49)
  box(frame,alloy,0,14.54,z,35,.33,.47)
 }
 for(let j=0;j<4;j++)box(frame,j%2===1?alloy:deep,0,-2.26-j*.97,9+j*1.21,37,.71,1.01)
 flatMerge(frame)
 return horizon
}
function platform(scene){
 const deck=group(scene),dial=group(scene)
 const ring=(group,material,r,y,depth,arc=TAU,angle=0)=>{
  const m=torus(group,material,0,y,0,r,depth,Math.round(114*arc/TAU)+6,6,arc)
  m.rotation.x=-PI/2;m.rotateZ(angle)
 }
 box(deck,black,0,-3.01,0,44,.94,23)
 tube(deck,alloy,0,-2.29,0,6.98,7.69,.62,96,0)
 tube(deck,deep,0,-1.94,0,6.45,6.75,.22,96,0)
 for(const r of [1.8,2.73,3.23,4.87,5.44,5.61,6.15,6.32,6.97])ring(deck,r===5.61?sky:r===6.97?amber:alloy,r,-1.833,.026)
 for(let i=0;i<48;i++){
  const a=i*TAU/48,pivot=group(deck);pivot.rotation.y=a
  box(pivot,pale,0,-1.83,5.99,i%4?.045:.085,.03,i%4?.17:.34)
  box(pivot,i%3?alloy:brass,0,-2.052,6.63,.79,.16,.376)
  if(i%3===0){
   ring(dial,i%6?white:sky,4.92,-1.779,.033,.245,a)
   box(pivot,alloy,0,-1.852,4.01,.035,.054,2.9)
  }
  if(i%6===0){
   const y=-1.958
   box(pivot,deep,0,y,7.34,1.76,.75,1.13)
   box(pivot,brass,0,y+.39,7.33,1.52,.043,.69)
   for(let k=0;k<8;k++)box(pivot,black,(k-3.5)*.18,y+.423,7.33,.069,.022,.68,0,.36,0)
   box(pivot,amber,0,y+.17,6.751,1.22,.051,.064)
  }
 }
 const logo=canvasMap(1024,186,(ctx,w,h)=>{
  ctx.fillStyle='#b3d2dd';ctx.font='italic 900 132px Bahnschrift, Arial';ctx.fillText('ORBITAL   POST',8,150,w-16)
 })
 labelPlane(deck,logo,4.46,.81,0,-1.782,3.55)
 const smudge=canvasMap(256,256,c=>{
  const gradient=c.createRadialGradient(128,128,0,128,128,128)
  gradient.addColorStop(0,'rgba(0,0,0,.98)');gradient.addColorStop(.55,'rgba(0,0,0,.56)');gradient.addColorStop(1,'rgba(0,0,0,0)')
  c.fillStyle=gradient;c.fillRect(0,0,256,256)
 })
 labelPlane(deck,smudge,10,8.5,0,-1.756,0)
 flatMerge(deck);flatMerge(dial)
 return dial
}
export function hangarScene(post){
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(43,1,.07,225)
 scene.background=new T.Color(0x020914)
 scene.fog=new T.FogExp2(0x081422,.031)
 const skyMap=windowView(scene),dial=platform(scene),ship=makeFleet(scene)
 const hemi=new T.HemisphereLight(0xbadfff,0x305369,1.5)
 scene.add(hemi)
 const sun=(color,intensity,x,y,z)=>{
  const lamp=new T.DirectionalLight(color,intensity);lamp.position.set(x,y,z);scene.add(lamp);return lamp
 }
 sun(0xfaffff,2.54,-3,7,-4)
 sun(0x3ebeff,3.31,4,1,5)
 sun(0xffac58,1.32,4,.63,-5)
 const hotspots=[]
 for(const s of [-1,1]){
  const lamp=new T.PointLight(s<0?0xff9256:0x5adfff,45,11,2)
  lamp.position.set(s*4.8,.69,1.83);scene.add(lamp)
  hotspots.push(flare(scene,s<0?0xee7a39:0x19c2ff,4.1,V(6*s,-1.72,2.88),.56))
 }
 let yaw=.23,angle=.23,pitch=.363,tilt=.363,t=0,hold=0
 let live=false
 function select(a,b,kit,preview=false){ship.select(a,b,kit);live=preview;hold=1.15}
 function rotate(x,y){angle+=x;tilt=clamp(tilt+y,-.01,.79);hold=4}
 function reset(){angle=.23;tilt=.363;hold=1.53}
 function draw(dt,rect){
  const w=innerWidth,h=innerHeight
  t+=dt;hold-=dt
  if(hold<=0)angle+=dt*.117
  const k=1-Math.exp(-dt*10)
  yaw=mix(yaw,angle,k);pitch=mix(pitch,tilt,k)
  const viewW=Math.max(rect.width,1),viewH=Math.max(rect.height,1)
  const dist=17.9
  const vertical=8.9+3.24*clamp((pitch-.37)/.42)
  cam.fov=Math.atan(Math.max(14.8*h/viewW,vertical*h/viewH)/(2*dist))*360/PI
  cam.position.set(.542*dist*cos(pitch),dist*sin(pitch),-.84*dist*cos(pitch))
  cam.lookAt(0,-.29,0)
  cam.setViewOffset(w,h,(w-viewW)*.5-rect.x,(h-viewH)*.5-rect.y+viewH*.01,w,h)
  ship.root.rotation.y=yaw
  ship.root.position.y=.113*sin(t*1.49)
  ship.root.rotation.z=.011*cos(t*1.47)
  ship.update(t,.015,.03,0,0,live?{active:true,flash:.82,energy:100,age:1}:null)
  skyMap.uniforms.t.value=t
  dial.rotation.y=-t*.088
  hotspots.forEach((x,i)=>x.material.opacity=.53+.21*sin(t*1.42+i*3.14))
  post.draw(scene,cam,{tick:t,pulse:0,hit:0,warp:0,shock:1,boost:0,flash:0,aberration:0,luma:1.16,rewind:0})
 }
 return {draw,rotate,reset,select,scene,cam,ship}
}
