import {T,V,PI,TAU,mesh,group,glowing,metal,torus,tube,box,col,clamp,sin,cos,shader,uvVert} from './lib.js'
import {colors,fields} from './career.js'

// A hex lattice is evaluated in angular coordinates on a real, depth-tested
// ellipsoid. The impact ring propagates along its surface, not on a HUD card.
const cell=`
 float lattice(vec2 p){
   vec2 size=vec2(1.,1.73205);
   vec2 a=mod(p,size)-size*.5;
   vec2 b=mod(p+size*.5,size)-size*.5;
   vec2 d=abs(dot(a,a)<dot(b,b)?a:b);
   float edge=max(dot(d,vec2(.5,.866025)),d.x);
   float px=max(fwidth(edge),.008);
   return smoothstep(.467-px,.493+px,edge);
 }
`
const bubbleVertex=`
 varying vec3 nrm,eye,local;
 void main(){
  vec4 pos=modelViewMatrix*vec4(position,1.);
  nrm=normalMatrix*normal;
  eye=-pos.xyz;
  local=position;
  gl_Position=projectionMatrix*pos;
 }
`
const bubbleFragment=cell+`
 varying vec3 nrm,eye,local;
 uniform float t,force,pulse,broken,capacity;
 uniform vec3 hue,bearing;
 void main(){
  vec3 d=normalize(local);
  float view=abs(dot(normalize(nrm),normalize(eye)));
  float fres=pow(1.-view,2.42);
  float u=atan(d.x,d.z);
  vec2 xy=vec2(u*5.092958,asin(clamp(d.y,-.999,.999))*4.5);
  float tiles=lattice(xy)*(1.-smoothstep(.88,.985,abs(d.y)));
  float scan=pow(.5+.5*cos(10.*d.y-2.1*t),12.);
  float dist=acos(clamp(dot(d,normalize(bearing)),-1.,1.));
  float wave=exp(-abs(dist-3.45*(1.-pulse))*11.)*pulse;
  float flash=pulse*pulse*(1.-smoothstep(.0,.73,dist));
  float damage=broken*smoothstep(.53,.98,fract(sin(floor(xy.x)*31.+floor(xy.y)*11.)*3137.));
  vec3 glow=mix(hue,vec3(1.,.135,.026),.7*(1.-smoothstep(.0,.28,capacity)));
  float edge=.032+fres*1.88+tiles*(.17+.53*fres+.13*scan)+.046*scan;
  vec3 light=glow*(edge*force+1.7*flash+wave*2.);
  light+=vec3(.57,.96,1.)*(.15*fres*force+1.2*wave);
  light+=vec3(1.,.22,.049)*damage*(.27+tiles);
  gl_FragColor=vec4(light,1.);
 }`
const cockpitFragment=cell+`
 varying vec2 vUv;
 uniform float t,force,pulse,broken,aspect,painted;
 uniform vec3 hue,bearing,paint;
 void main(){
  vec2 q=2.*vUv-1.;
  vec2 pos=q*vec2(aspect,1.);
  float edge=max(abs(q.x),abs(q.y)*.91);
  float frame=smoothstep(.64,1.,edge);
  float hex=lattice(pos*6.4+pos*.38*dot(pos,pos));
  float wave=exp(-abs(length(pos-bearing.xy)-2.4*(1.-pulse))*16.)*pulse;
  float arc=exp(-abs(length(q*vec2(1.,.63))-.932)*126.);
  float band=exp(-abs(edge-.955)*139.);
  float spark=frame*pulse*max(0.,dot(normalize(q+.0001),normalize(bearing.xy+.0001)));
  vec3 linearLight=hue*(frame*(.29+.57*hex+.07*cos(pos.y*21.+t*3.))*force+1.12*arc*force+wave*(.12+.68*frame)+1.44*spark);
  linearLight+=vec3(1.,.17,.04)*frame*broken*(.37+hex);
  linearLight+=paint*.72*band*painted*smoothstep(.23,.89,-q.y);
  gl_FragColor=vec4(linearLight,1.);
 }`
const add={transparent:true,blending:T.AdditiveBlending,depthWrite:false}
export function aegis(parent,root){
 const outer=group(parent)
 const common={t:0,force:0,pulse:0,broken:0,capacity:1,hue:col(0),bearing:V(0,0,-1)}
 const surface=shader(bubbleVertex,bubbleFragment,common,{...add,side:T.DoubleSide})
 const shell=mesh(outer,new T.SphereGeometry(1,60,32),surface)
 shell.renderOrder=5
 const inner=shader(uvVert,cockpitFragment,{...common,aspect:1,paint:col(0),painted:0},{...add,depthTest:false})
 const screen=mesh(parent,new T.PlaneGeometry(2,2),inner)
 screen.frustumCulled=false;screen.renderOrder=45
 screen.material.vertexShader='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}'
 const corona=group(outer),sparks=group(outer)
 const filaments=[]
 for(let j=0;j<6;j++){
  const mat=glowing(0xffffff,1)
  Object.assign(mat,add)
  const arc=torus(corona,mat,0,j>=3?.43:0,0,j>=3?5.9:6.08,.031,43,5,1.67)
  arc.rotation.x=-PI/2;arc.rotateZ(TAU*j/3+(j>=3?.59:0))
 }
 const residuals=[]
 for(let j=0;j<12;j++){
  const mat=glowing(0xffffff)
  Object.assign(mat,add)
  const line=mesh(sparks,new T.CylinderGeometry(.008,.059,1,5),mat)
  filaments.push(line)
  const shard=mesh(outer,new T.TetrahedronGeometry(.2),mat.clone())
  residuals.push(shard)
 }
 let kit={}
 function select(setup={}){
  kit=setup
  corona.children.forEach((arc,j)=>arc.visible=j<3+Math.floor((kit.guard||1)/2))
  filaments.forEach((line,j)=>line.visible=j%2===0||j<2*(kit.dash||1))
  common.hue.set(fields[kit.field||0][1])
  inner.uniforms.paint.value.set(colors[kit.paint||0][1]||'#ff911f')
  inner.uniforms.painted.value=kit.paint?1:0
 }
 function update(t,d,inside){
  const raised=d?Math.max(d.flash,d.active?.22:0):0
  const hit=d&&d.show>0&&d.reward==='evades'&&d.spent?0:d?.spark||0
  const broken=d?.fracture||0,dash=d?clamp(1-d.age/.42):0
  const visible=raised+hit+broken>0
  screen.visible=inside&&(visible||dash>0||!!kit.paint)
  outer.visible=!inside&&(visible||dash>0)
  if(!screen.visible&&!outer.visible)return
  const u=inside?inner.uniforms:surface.uniforms
  u.t.value=t;u.force.value=raised;u.pulse.value=hit;u.broken.value=broken
  u.capacity.value=(d?.energy||0)/(kit.capacity||100)
  u.bearing.value.set(d?.bearingX||0,d?.bearingY||0,-.74)
  if(inside){
   u.aspect.value=innerWidth/Math.max(1,innerHeight)
   if(dash>0){u.bearing.value.set(d.dx,d.dy,-1).normalize();u.pulse.value=dash}
   return
  }
  outer.position.copy(root.position);outer.quaternion.copy(root.quaternion)
  shell.visible=visible
  const f=.935+.065*raised+.045*hit+.09*broken
  shell.scale.set(6.5*f,3.95*f,6.82*f)
  shell.position.set(0,.16,-.17)
  corona.visible=raised>0
  corona.rotation.y=-.43*t
  corona.rotation.z=.08*sin(t)
  for(const segment of corona.children){
   segment.material.opacity=.54*raised
   segment.material.color.copy(common.hue).multiplyScalar(1.77)
  }
  sparks.visible=dash>0
  if(dash>0){
   const angle=Math.atan2(d.dy,d.dx)
   sparks.rotation.z=angle
   for(let j=0;j<filaments.length;j++){
    const line=filaments[j],a=TAU*j/filaments.length
    line.position.set(-4*(1-dash)-j%3,1.38*cos(a),3.82*sin(a))
    line.rotation.z=1.57;line.scale.y=(1-dash)*13.2+1.17
    line.material.color.copy(common.hue).multiplyScalar(2.84)
    line.material.opacity=dash*.88
   }
  }
  residuals.forEach((o,i)=>{
   o.visible=broken>0
   if(!o.visible)return
   const a=i*2.399,z=6.28+2.82*(1-broken)
   o.position.set(cos(a)*z,sin(i*1.41)*3,sin(a)*z)
   o.scale.set(.57,broken*.84,broken*2.31)
   o.rotation.set(i+t,3*t,a);o.material.color.setHex(0xff6534);o.material.opacity=broken
  })
 }
 return {select,update}
}
// Fittings are individual rank markers. They sit above the hardpoints rather
// than changing the size of the collision envelope.
export function fittings(root){
 const pairs=[]
 for(let j=0;j<3;j++){
  const item=group(root)
  for(const s of [-1,1]){
   const p=group(item,s*(1.09+j*.32),.51,.11+j*.28)
   box(p,metal(0x243847),0,0,0,.224,.39,1.07)
   tube(p,glowing(0xffd563),0,.21,.03,.076,.076,.86,8)
   box(p,metal(0xede9df),0,-.34,0,.23,.77,.68)
   box(p,glowing(0x65ffff,2.7),0,.08,.551,.17,.18,.035)
   box(p,metal(0x556278),0,.09,-.53,.234,.22,.21)
  }
  pairs.push(item)
 }
 return (rank,model)=>pairs.forEach((p,i)=>{
  p.visible=rank>=(i+1)*2
  if(!p.visible)return
  const heavy=model.family===2
  p.position.set(0,model.id===20?1.12:heavy?.71:.12,model.id===20?.84:heavy?.65:0)
  p.rotation.x=heavy?-.11:0
  p.scale.y=heavy?1.6:1.2
 })
}
