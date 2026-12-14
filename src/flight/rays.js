import {T,V,TAU,group,mesh,shader,clamp,mix,smooth,cos,sin} from './lib.js'
import {coord,basis} from './path.js'
// A pelagic kite. The pectoral discs share a continuous centreline with the torso.
// A stroke travels from the shoulders to the trailing corners and down the tail.
function shape(){
 const xyz=[],iv=[],idx=[]
 function surface(nx,ny,tag,fn){
  const base=xyz.length/3
  for(let i=0;i<=nx;i++)for(let j=0;j<=ny;j++){
   let u=i/nx,v=j/ny,a=fn(u,v)
   xyz.push(...a);iv.push(u,v,tag)
   if(i&&j){let k=base+i*(ny+1)+j;idx.push(k-ny-2,k-1,k,k-ny-2,k,k-ny-1)}
  }
 }
 surface(80,40,0,(u,v)=>{
  const x=2*u-1,r=Math.abs(x),q=v*TAU;
  const ceph=.096*Math.exp(-((r-.125)**2)*140)
  const z0=-.405-.096*(1-r)-ceph+.812*r**1.33
  const z1=.54-.096*r+.16*Math.exp(-r*r*100)-.147*sin(r*3.08)
  let f=(1-cos(q))*.5
  const z=mix(z0,z1,f)
  let y=(.096*Math.exp(-28*r*r)+.043*(1-r)**.741)*sin(q)*(1.14-.565*f)
  y+=.048*(1-r**2)*sin(f*3.14)
  return [x,y,z]
 })
 function tendril(fn,tag,n=30){
  surface(n,10,tag,(u,v)=>{
   let [x,y,z,rx,ry]=fn(u),q=TAU*v
   return [x+rx*cos(q),y+ry*sin(q),z]
  })
 }
 tendril(u=>[0,-.017,.48+1.65*u,.037*(1-u)**5+.009*(1-u),.026*(1-u)**3+.009*(1-u)],1,58)
 for(let side of [-1,1]){
  tendril(u=>[side*(.116+.068*u-.064*u*u),-.014-.096*sin(u*3.08),-.399-.309*u,.058*(1.06-u**1.7),.05*(1-u**2)],2)
  tendril(u=>[side*(.181+.041*sin(u*3.14)),-.004,-.38-.146*u,.035*sin(3.14*u),.035*sin(3.14*u)],3,15)
  tendril(u=>[side*(.11+.022*sin(u*8)),.001,.38+.99*u,.013*(1-u),.01*(1-u)],4,45)
 }
 surface(12,16,5,(u,v)=>[(v-.5)*.029*(1-u),.028+.16*u,.149+.227*u+.36*v*(1-u)])
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 geo.setAttribute('body',new T.Float32BufferAttribute(iv,3))
 geo.setIndex(idx);geo.computeBoundingSphere();geo.boundingSphere.radius+=.57
 return geo
}
const vertex=`
 attribute vec3 body;
 uniform float clock,phase;
 varying vec3 eye,local,id;
 void main(){
  vec3 p=position;
  local=p;id=body;
  float x=abs(p.x),t=phase+clock*2.03;
  float tip=pow(x,1.57);
  float wave=sin(t-x*2.52-p.z*2.16);
  float amp=.48*tip+.05;
  p.y+=amp*wave+.061*tip*sin(t*2.-x*4.+p.z*5.);
  p.x*=1.-tip*(.017+wave*wave*.131);
  float tail=max(0.,p.z-.24);
  p.y+=.135*tail*sin(t-p.z*3.99+.9);
  p.x+=.092*tail*sin(t*1.21-p.z*3.67);
  p.z+=.05*tip*sin(t-2.7*x);
  vec4 point=modelViewMatrix*vec4(p,1.);
  eye=point.xyz;
  gl_Position=projectionMatrix*point;
 }`
const fragment=`
 uniform float clock,phase,alpha;
 varying vec3 eye,local,id;
 float stripe(float x,float w){return 1.-smoothstep(w*.44,w+fwidth(x)*.69,abs(x));}
 void main(){
   float x=abs(local.x),z=local.z,t=clock*2.03+phase;
   float f=(1.-cos(6.2831853*id.y))*.5;
   vec3 n=normalize(cross(dFdx(eye),dFdy(eye))),view=-normalize(eye);
   float sun=max(.0,dot(n,normalize(vec3(-.19,1.,.56))));
   float edge=pow(1.-clamp(dot(n,view),0.,1.),2.);
   float pulse=pow(.5+.5*sin(x*13.+z*5.-t*1.41),3.);
   vec3 blue=vec3(.013,.091,.343),violet=vec3(.273,.045,.49);
   vec3 c=mix(blue,violet,smoothstep(.13,.88,x)*.91+.06*sin(18.*z+2.*x));
   c*=.48+sun*.65;
   vec3 ink=mix(vec3(.025,1.21,1.35),vec3(.59,.24,2.),x*.91);
   if(id.z<.5){
    float line=x+.071*sin(z*5.+x*3.)+.3*z;
    float vein=sin(line*34.);
    float ribs=stripe(vein,.17)*smoothstep(.12,.36,x)*(1.-smoothstep(.45,.86,f));
    float border=stripe(f-.057-.044*sin(5.*x),.014)+stripe(f,.031)+stripe(1.-f,.038);
    float angle=(x-.2+z*.144)*5.6;
    float stamp=stripe(f-.49-.27*sin(angle),.015)*smoothstep(.12,.29,x);
    float spots=0.;
    for(int j=0;j<3;j++){
     float a=float(j)*.051;
     vec2 q=vec2((x+z*.122+a)*21.,(f-.195-a*3.3+.101*sin(7.*x+a*30.))*6.);
     q.x=fract(q.x)-.5;
     spots+=1.-smoothstep(.025,.138+fwidth(q.y)*.3,length(q));
    }
    float gills=pow(max(0.,cos((z+.063*cos(x*17.))*115.)),5.)*smoothstep(.04,.121,x)*(1.-smoothstep(.137,.195,x))*(1.-smoothstep(.081,.17,abs(z+.22)));
    float spine=stripe(x,.019)*(1.-smoothstep(.07,.37,z))*.29;
    c+=ink*(.28*ribs + stamp*.56+border*.95+smoothstep(.105,.24,x)*spots*.99+gills*.84+spine)*(.61+pulse*1.8);
    c+=ink*(.066+.94*edge);
    c+=vec3(.17,.56,.6)*smoothstep(.38,.94,f)*(.28+sun*.61);
   }else{
    c+=ink*(.31+edge*.7);
    if(abs(id.z-3.)<.2)c=vec3(1.9,2.55,1.21);
    if(abs(id.z-1.)<.2||abs(id.z-4.)<.2)c+=ink*(.42+pow(.5+.5*cos(z*21.-t*3.3),3.));
   }
   c*=mix(.33,1.,alpha);
   float fog=smoothstep(118.,514.,length(eye));
   gl_FragColor=vec4(mix(c,vec3(.028,.079,.123),fog),1.);
 }`
export function shoal(parent){
 const root=group(parent),geo=shape()
 const flock=[]
 function school(at,depth,side,lead,high,tier){
  const forms=[[0,0,0,1,0],[1.37,.36,.18,.55,1.23],[1.94,-.029,-.43,.37,2.52],[2.31,.723,.071,.29,3.7],[2.76,.31,-.59,.33,1.41]]
  for(let k=0;k<forms.length;k++){
   let [x,y,z,size,phase]=forms[k]
   const mat=shader(vertex,fragment,{clock:0,phase:phase+tier*.55,alpha:1},{side:T.DoubleSide})
   const fish=mesh(root,geo,mat)
   flock.push({fish,at,depth,side,lead,high,x,y,z,size,k,tier})
  }
 }
 school(151,106,1,33,21,0)
 school(576,158,-1,23,31,1)
 school(1510,153,-1,39,25,2)
 school(1784,115,1,19,28,3)
 function update(stage,t,s){
  root.visible=stage===1;if(!root.visible)return
  for(let a of flock){
   const {fish,at,depth,side,lead,high,x,y,z,size,k,tier}=a;
   const d=s-at
   if(!(fish.visible=d>-575&&d<405))continue
   const fade=smooth(-575,-319,d)*(1-smooth(278,405,d));
   const offset=side*(x*lead-d*.515-7+8*cos(tier*.95+d*.008))
   const altitude=high+y*lead+8*sin(.0091*d+tier*.64)+1.74*sin(2.03*t+k)
   const loc=at+depth+d*.324+z*lead+1.3*sin(t*.64+k)
   fish.position.copy(coord(1,loc,offset,altitude))
   fish.quaternion.copy(basis(1,loc));fish.rotateY(side*(1.04+.17*sin(.008*d+tier+.19*k)))
   fish.rotateX(.085*cos(d*.019+tier)+.058*sin(2.03*t))
   fish.rotateZ(-side*(.57+.21*sin(d*.015+1.34*tier)+.061*cos(t*1.41+k)))
   fish.scale.setScalar(size*lead*fade)
   fish.material.uniforms.clock.value=t;fish.material.uniforms.alpha.value=fade;
  }
 }
 return {root,update}
}

