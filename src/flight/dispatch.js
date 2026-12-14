import {T,V,Q,PI,TAU,fill,group,mesh,poly3,flatMerge,metal,box,beam,torus,tube,glowing,flare,clamp,mix,smooth,sin,cos,rng,shader} from './lib.js'
// An actual hinged envelope and a flock of folded paper gliders.
export function mailFlight(scene){
 const root=group(scene),letter=group(root),pocket=group(letter),flap=group(letter,0,2.06,.19)
 const paper=(color,f=.26)=>metal(color,.62,.106,{side:T.DoubleSide,emissive:color,emissiveIntensity:f})
 const white=paper(0xffedbf,.5),bright=paper(0xfff7e0,.59),cream=paper(0xd5ae69,.34),coral=paper(0xff4a12,.59),plum=paper(0xae2f19,.55),teal=paper(0x0b5d89,.55),gold=glowing(0xffab26,2.63),lit=glowing(0xffefd2,2.37)
 const polygon=(where,mat,pts)=>poly3(where,mat,pts,[pts.map((_,i)=>i)])
 box(pocket,cream,0,0,-.17,6.64,4.14,.134)
 box(pocket,coral,0,.105,-.052,6.48,3.725,.088)
 for(let i=0;i<3;i++)box(pocket,i===1?teal:bright,(i-1)*.085,.28-.14*i,.031+.041*i,5.94-i*.25,3.14,.046,0,0,(1-i)*.046)
 for(let d of [-1,1]){
  polygon(pocket,white,[[d*3.32,-2.07,.189],[d*3.32,2.07,.189],[0,-.325,.189]])
  beam(pocket,cream,V(d*3.32,2.07,.201),V(0,-.325,.201),.045,4)
  box(pocket,gold,d*3.312,0,.034,.042,4.14,.369)
  for(let i=0;i<9;i++){
   box(pocket,i%2?coral:teal,d*3.156,1.68-i*.421,.21,.123,.227,.026,0,0,-d*.5)
  }
 }
 polygon(pocket,bright,[[-3.32,-2.072,.228],[0,.292,.23],[3.32,-2.072,.228]])
 for(let d of [-1,1])beam(pocket,cream,V(d*3.319,-2.065,.239),V(0,.298,.239),.023,4)
 for(let j=0;j<15;j++)box(pocket,j%2?teal:coral,-2.88+j*.413,-1.919,.25,.224,.121,.024,0,0,.38)
 polygon(flap,cream,[[-3.32,0,.12],[0,-2.72,.12],[3.32,0,.12]])
 polygon(flap,bright,[[-3.32,0,.151],[0,-2.61,.151],[3.32,0,.151]])
 for(let d of [-1,1])beam(flap,gold,V(d*3.29,-.01,.19),V(0,-2.71,.19),.052,6)
 tube(flap,plum,0,-2.38,.24,.625,.625,.126,32)
 tube(flap,coral,0,-2.38,.327,.534,.543,.096,32)
 torus(flap,lit,0,-2.38,.401,.497,.029,43,6)
 polygon(flap,lit,[[-.32,-2.39,.411],[.28,-2.144,.411],[.077,-2.634,.411],[-.03,-2.473,.411],[.118,-2.312,.411],[-.098,-2.441,.411]])
 flatMerge(pocket);flatMerge(flap)
 const shine=flare(root,0xff8b1d,3.8,V(),1),glint=flare(root,0xffefc8,1.5,V(),1)
 const body=group(),parts=[]
 for(const d of [-1,1]){
  const wing=group(body);parts.push(wing)
  polygon(wing,d<0?white:bright,[[0,0,-2.3],[d*2.08,0,1.38],[d*.087,0,.839]])
  polygon(wing,coral,[[0,.009,-2.3],[d*2.08,.009,1.38],[d*1.39,.009,1.193]])
  polygon(wing,teal,[[d*.147,.01,-1.571],[d*.383,.01,.923],[d*.181,.01,.87]])
  polygon(wing,coral,[[d*.46,.012,.152],[d*.78,.012,1.036],[d*.546,.012,.963]])
  polygon(wing,d===1?coral:plum,[[0,0,-2.3],[d*.106,0,.882],[0,-.56,1.17]])
  polygon(wing,white,[[0,-.011,-2.3],[d*2.08,-.011,1.38],[d*.083,-.011,.847]])
  beam(wing,gold,V(0,.04,-2.296),V(d*2.08,.04,1.38),.028,5)
 }
 const rand=rng(2716)
 const fleet=fill(17,j=>{
  let obj=j?body.clone():body;root.add(obj)
  return {obj,phase:rand()*TAU,span:6+rand()*12,delay:j?.069+j*.032:0}
 })
 const count=1536,geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(fill(count,()=>[rand(),rand(),rand()]).flat(),3))
 const mat=shader(`
  uniform float time,scale;varying vec3 tail;
  void main(){
    float a=position.x*6.283185;
    float v=smoothstep(.13,1.66,time-position.z*.47);
    float flight=max(0.,time-2.24-position.y*.67);
    float fl=flight*flight;
    float r=(3.8+1.8*position.y)*v;
    vec3 p=vec3(cos(a+time)*r*1.37,.69+sin(a+time)*r*.75+v*4.91,1.-v*(6.+position.z*3.66));
    p.x+=cos(a)*fl*(1.35+6.*position.z);
    p.y+=sin(a)*fl*3.3+flight*2.76;
    p.z-=fl*(6.+position.y*22.);
    p.xy+=vec2(sin(time*2.4+position.x*61.),cos(time*1.44+a*3.))*.571*v;
    vec4 eye=modelViewMatrix*vec4(p,1.);
    tail=mix(vec3(1.88,.63,.07),vec3(1.92,1.33,.55),position.z);
    if(position.z>.893)tail=vec3(.148,1.068,1.38);
    tail*=smoothstep(.02,.43,v)*(1.-smoothstep(1.27,2.1,flight))*(1.+.6*sin(a*81.+time*5.));
    gl_Position=projectionMatrix*eye;
    gl_PointSize=clamp(scale*(.053+.21*position.y*position.y)/max(1.,-eye.z),1.,42.);
  }`,`varying vec3 tail;
  void main(){
    vec2 uv=gl_PointCoord-.5;float a=exp(-dot(uv,uv)*38.)+.23*exp(-abs(uv.x)*84.-abs(uv.y)*7.)+.23*exp(-abs(uv.y)*84.-abs(uv.x)*7.);
    gl_FragColor=vec4(tail*a,1.);
  }`,{time:0,scale:810},{transparent:true,blending:T.AdditiveBlending,depthWrite:false})
 let stars=new T.Points(geo,mat);stars.frustumCulled=false;root.add(stars);root.visible=false
 function update(t,p,q,height,ratio){
  root.visible=t>=0&&t<5.1;if(!root.visible)return
  root.position.copy(p);root.quaternion.copy(q)
  let rise=smooth(.071,1.18,t),release=smooth(1.51,2.31,t),fall=smooth(2.45,3.18,t);
  const open=clamp(t/.12)
  letter.position.set(.176*sin(t*1.39),.68+rise*5.04+.147*sin(t*3.8)-fall*1.3,1.02-rise*8.15-fall*6.46);
  letter.scale.setScalar(.059*open+rise*1.28*(1-fall));
  letter.rotation.set(.21+.09*sin(t*1.13),-1.71*(1-rise)+.196*sin(2.4*t)+fall*1.24,-.31*(1-rise)+.078*sin(t*2.63)+.34*fall)
  letter.visible=t<3.18;flap.rotation.x=-2.93*release
  for(const [j,a] of fleet.entries()){
   const u=t-a.delay-1.91,g=a.obj
   if(!(g.visible=u>0&&u<3.04))continue
   const lift=smooth(0,.89,u),depart=Math.max(0,u-.92),k=smooth(.09,1.27,u)
   let spread=j?k*a.span:0
   g.position.set((j?cos(a.phase)*spread:0)+.73*sin(3.04*u)-.72*depart*depart,4.81+lift*4.84+sin(a.phase)*spread*.49+depart*1.12+depart*depart*2.31,-7.06+lift*3.27-6.1*depart-22.8*depart**3-(j?spread*.83:0))
   g.scale.setScalar((j?.232+.125*sin(a.phase):1.16)*smooth(.07,.821,u)*(1-smooth(2.39,3.04,u)))
   g.rotation.set(1.43-lift*.67-smooth(.9,1.66,u)*.37,.39*sin(a.phase)*k*(j?1:.31),j?cos(a.phase+u)*.573:-.39*cos(4.17*u),'YXZ')
   g.children.forEach((wing,k)=>wing.rotation.z=(k?1:-1)*(.14+(1-smooth(.23,.92,u))*1.34+.04*sin(u*6.04)))
  }
  const spark=smooth(.095,.76,t)*(1-smooth(1.12,1.42,t))+smooth(1.66,2.37,t)*(1-smooth(2.37,3.18,t))
  shine.position.copy(letter.position);shine.position.z-=.82;shine.material.opacity=spark*.99;shine.scale.setScalar(4+rise*14.7)
  glint.position.copy(letter.position);glint.position.z+=.68;glint.material.opacity=2.35*spark;glint.scale.setScalar(1.2+5.26*release)
  mat.uniforms.time.value=t;mat.uniforms.scale.value=height
 }
 return {root,update}
}

