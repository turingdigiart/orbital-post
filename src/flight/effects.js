import {T,V,Q,PI,TAU,rng,group,mesh,col,flare,noise,noiseFn,shader,uvVert,clamp,smooth,mix,glowMap,fill,sin,cos} from './lib.js'
function ribbon(parent,color,width,span=44){
 const array=new Float32Array(span*6),geometry=new T.BufferGeometry(),pos=new T.BufferAttribute(array,3)
 const uvs=[],indices=[]
 for(let j=0;j<span;j++){
   uvs.push(0,j/(span-1),1,j/(span-1))
   if(j>0){let o=2*j;indices.push(o-2,o-1,o,o-1,o+1,o)}
 }
 geometry.setAttribute('position',pos);geometry.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));geometry.setIndex(indices);pos.setUsage(T.DynamicDrawUsage)
 const mat=shader(uvVert,`
  varying vec2 vUv; uniform vec3 hue;uniform float k;uniform float rate;
  void main(){
    float w=pow(max(0.,1.-abs(2.*vUv.x-1.)),2.65);
    float sp=pow(clamp(1.-vUv.y,0.,1.),1.98);
    vec3 tint=mix(hue,vec3(1.04,1.8,2.),.52*pow(w,1.35)+.1*sp);
    float band=1.+.1*cos(vUv.y*35.-rate*9.);
    gl_FragColor=vec4(tint,(w+.036)*k*sp*band);
  }`,{hue:col(color),k:.68,rate:0},{blending:T.AdditiveBlending,transparent:true,depthWrite:false,side:T.DoubleSide})
 mat.forceSinglePass=true;
 const m=mesh(parent,geometry,mat);m.frustumCulled=false;m.renderOrder=5
 let last=false,head=0;
 const history=fill(span,()=>V()),tangent=V(),axis=V(),v=V(),up=V();
 function reset(){last=false}
 function step(p,dt,clock,cam,gain,scale){
   if(!last||history[0].distanceToSquared(p)>180){
     history.forEach(t=>t.copy(p));last=true
   }
   let amount=clamp(dt*79,0,1);
   for(let j=span-1;j>0;j--)history[j].lerp(history[j-1],amount);
   history[0].copy(p);
   mat.uniforms.k.value=gain;mat.uniforms.rate.value=clock;
   for(let i=0;i<span;i++){
     const a=history[i],j=i/(span-1)
     tangent.subVectors(history[Math.max(0,i-1)],history[Math.min(span-1,i+1)]).normalize()
     axis.subVectors(cam.position,a);up.crossVectors(tangent,axis)
     if(up.lengthSq()<1e-8)up.set(1,0,0);else up.normalize()
     up.multiplyScalar(width*(1-j*.58)*scale)
     v.copy(a).sub(up);pos.setXYZ(i*2,v.x,v.y,v.z);
     v.copy(a).add(up);pos.setXYZ(i*2+1,v.x,v.y,v.z)
   }
   pos.needsUpdate=true;
 }
 return {step,reset,m}
}
function scattering(parent){
 const N=1280,rand=rng(8161),geo=new T.BufferGeometry(),xyz=new Float32Array(N*3),colors=new Float32Array(N*3),p=new T.BufferAttribute(xyz,3),cs=new T.BufferAttribute(colors,3),size=new T.BufferAttribute(new Float32Array(N),1);
 const particles=fill(N,()=>({age:99,ttl:0,pos:V(),v:V(),col:col(0),r:0}))
 geo.setAttribute('position',p);geo.setAttribute('tint',cs);geo.setAttribute('size',size)
 const mat=shader(`
  attribute float size;attribute vec3 tint;varying vec3 vc;uniform float scale;
  void main(){vc=tint;vec4 p=modelViewMatrix*vec4(position,1.);
  gl_PointSize=clamp(size*scale/max(.35,-p.z),0.,85.);gl_Position=projectionMatrix*p;}`,
  `varying vec3 vc;
  void main(){
    vec2 d=gl_PointCoord-.5;float r=length(d);
    float f=exp(-r*r*23.)+.39*exp(-abs(d.x)*137.-abs(d.y)*7.)+.39*exp(-abs(d.y)*137.-abs(d.x)*7.);
    gl_FragColor=vec4(vc*f,1.);
  }`,{scale:740},{depthWrite:false,transparent:true,blending:T.AdditiveBlending})
 const points=new T.Points(geo,mat);points.frustumCulled=false;points.renderOrder=6;parent.add(points);
 let index=0;
 function burst(center,rot,color,amount=80,radius=3,force=11,life=.65,speed=0){
  const axis=V(0,0,-1).applyQuaternion(rot)
  for(let j=0;j<amount;j++){
   const a=rand()*TAU,dir=V(cos(a),sin(a),0).applyQuaternion(rot)
   const b=particles[index++%N];b.age=0;b.ttl=life*(rand()*.63+.47);
   b.pos.copy(center).addScaledVector(dir,radius*(.15+.88*rand()));b.pos.addScaledVector(axis,rand()*.6-1.5);
   b.v.copy(dir).multiplyScalar((.18+.91*rand())*force).addScaledVector(axis,speed+(rand()-.5)*force)
   b.col.copy(rand()<.36?col(0xfff6d7):col(color)).multiplyScalar(1.4+rand()*3);
   b.r=.06+rand()**2*.475
  }
 }
 function update(dt,h){
  let n=0;
  for(const b of particles){
    b.age+=dt;if(b.age>=b.ttl)continue;
    b.pos.addScaledVector(b.v,dt);
    let amt=1-b.age/b.ttl;p.setXYZ(n,b.pos.x,b.pos.y,b.pos.z);
    cs.setXYZ(n,b.col.r*amt,b.col.g*amt,b.col.b*amt);
    size.setX(n,b.r*(.5+amt*.5));n++
  }
  geo.setDrawRange(0,n);p.needsUpdate=true;cs.needsUpdate=true;size.needsUpdate=true;mat.uniforms.scale.value=h*.84
 }
 return {burst,update,reset:()=>particles.forEach(p=>p.age=99)}
}
function speedLines(parent){
 const N=1350,rand=rng(37177),lines=new T.BufferGeometry();
 let data=[],weights=[];
 for(let i=0;i<N;i++){
  const z=rand(),a=TAU*rand(),r=5+rand()**1.5*102,x=cos(a)*r,y=sin(a)*r;
  const m=.14+rand()**2*.87;
  data.push(x,y,z,x,y,z);weights.push(m,-m)
 }
 lines.setAttribute('position',new T.Float32BufferAttribute(data,3));lines.setAttribute('weight',new T.Float32BufferAttribute(weights,1));
 const mat=shader(`
   attribute float weight;uniform float progress,boost,shock;varying vec3 vc;
   void main(){
    float f=fract(position.z+progress*.004);
    float k=abs(weight);
    vec3 p=position;p.z=-218.+f*250.;
    float len=(.7+boost*11.+shock*4.5)*(.55+2.56*k);
    if(weight<0.)p.z-=len;
    float fade=smoothstep(.0,.34,f)*(1.-smoothstep(.847,.99,f));
    vec3 color=mix(vec3(.65,.86,1.1),vec3(.16,.61,1.38),boost);
    vc=color*(weight>0.?1.:.21)*fade*(.075+.68*k*k+.45*boost);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
   }`,`varying vec3 vc;void main(){gl_FragColor=vec4(vc,1.);}`,
   {progress:0,boost:0,shock:0},{transparent:true,depthWrite:false,blending:T.AdditiveBlending});
 const obj=new T.LineSegments(lines,mat);obj.frustumCulled=false;parent.add(obj)
 return {obj,mat}
}
function tunnel(parent){
 const flag=shader(uvVert,`
 varying vec2 vUv;uniform float time,force;uniform vec3 hue;
 `+noiseFn+`
 void main(){
  float rad=1.-vUv.y;
  float a=vUv.x*6.2831853;
  float spin=a+rad*1.26+sin(rad*6.7+time*1.9)*.41+time*.45;
  float z=rad*7.9+time*7.1;
  vec2 polar=vec2(sin(spin),cos(spin));
  float flow=fb(polar*3.4+vec2(z*.16,-z*.083));
  float speed=fb(vec2(spin*25.+flow*.39,z*.56));
  float bar=pow(.5+.5*sin(rad*71.+time*27.+flow*5.7),9.);
  float fil=pow(.5+.5*cos(spin*108.+2.43*flow+time*1.5),18.)*pow(speed*1.46,6.);
  float shine=flow*.49+speed*.34+bar*.4+fil;
  vec3 color=mix(hue,vec3(.09,.059,.94),smoothstep(.21,.64,flow));
  color+=vec3(.27,.48,1.)*bar*.84;
  color+=vec3(.55,.39,.81)*smoothstep(.37,.98,rad);
  gl_FragColor=vec4(color*(shine+.42*fil)*1.48,force);
 }`,{time:0,force:0,noiseTex:noise,hue:col(0x00dfff)},{transparent:true,depthWrite:false,side:T.DoubleSide})
 flag.forceSinglePass=true
 const geo=new T.CylinderGeometry(28,4,485,142,4,true);
 geo.rotateX(PI/2);geo.translate(0,0,-227.5)
 const shell=mesh(parent,geo,flag);shell.frustumCulled=false;shell.renderOrder=1;
 return shell
}
export function makeEffects(parent,ship){
 let g=group(parent);
 const p=scattering(g),trails=fill(4,j=>ribbon(g,j<2?0x088fff:0x69eaff,j<2?.57:.154,j<2?35:47)),streak=speedLines(g),warp=tunnel(g)
 let sTransform=V(),location=V(),zero=V()
 function update(t,dt,camera,attitude,distance,pace,hot,roll,pulse,flash,h,inside,ratio){
  ship.root.updateMatrixWorld(true)
  p.update(dt,h)
  const s=ship.root
  for(let j=0;j<4;j++){
   const e=trails[j],inner=j<2
   if(inner)sTransform.copy(ship.engines[j]);else{
     const {g:panel,s:sign,tip}=ship.wings[j-2]
     if(tip)sTransform.copy(tip)
     else sTransform.set(sign*3.034,.039,.847+1.776)
     sTransform.applyQuaternion(panel.quaternion).add(panel.position)
   }
   e.m.material.uniforms.hue.value.setHex(ship.family===2?inner?0xff5319:0xffbc46:inner?0x088fff:0x69eaff)
   location.copy(sTransform).applyMatrix4(s.matrixWorld)
   e.step(location,dt,t,camera,inner?.79+hot*.61:.22+hot*.93+roll*.76,1+.57*hot)
   e.m.visible=!inside;
  }
  streak.obj.quaternion.copy(attitude);streak.obj.position.copy(s.position)
  streak.mat.uniforms.progress.value=distance;streak.mat.uniforms.boost.value=hot
  streak.mat.uniforms.shock.value=pulse;
  warp.visible=flash>.003;
  if(warp.visible){
   warp.quaternion.copy(attitude);warp.position.copy(s.position);
   warp.material.uniforms.time.value=t;warp.material.uniforms.force.value=smooth(.0,.57,flash)
  }
 }
 function reset(){trails.forEach(tr=>tr.reset());p.reset()}
 return {g,burst:p.burst,reset,update}
}
