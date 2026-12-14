import {T,V,PI,TAU,col,group,mesh,shader,glowing,canvasMap,noise,noiseFn,uvVert,flare,lightMap,rng,clamp,mix,sin,cos} from './lib.js'

const sphereVert=`
 varying vec3 vP; varying vec3 vN; varying vec3 wP;
 void main(){
  vP=position; vN=normalize(mat3(modelMatrix)*normal);
  wP=(modelMatrix*vec4(position,1.)).xyz;
  gl_Position=projectionMatrix*viewMatrix*vec4(wP,1.);
 }`
const spaceFn=`
 precision highp sampler3D;
 uniform sampler3D field;
 float n3(vec3 p){return texture(field, p/64.).r;}
 float swirl(vec3 p){
  float s=0.,k=.545;
  for(int i=0;i<6;i++){s+=k*(n3(p)-.5);p=p.yzx*2.07+vec3(18.37,27.5,3.41);k*=.555;}
  return s;
 }
`
function createVolume(){
 const r=rng(12278),data=new Uint8Array(64**3);
 for(let i=0;i<data.length;i++)data[i]=r()*256|0;
 let t=new T.Data3DTexture(data,64,64,64);t.format=T.RedFormat;t.type=T.UnsignedByteType;
 t.minFilter=t.magFilter=T.LinearFilter;t.wrapS=t.wrapT=t.wrapR=T.RepeatWrapping;t.unpackAlignment=1;t.needsUpdate=true;return t
}
const volume=createVolume()
export {newPlanet,volume,sphereVert,backgroundFrag,backgroundStars,sunDisc}
const backgroundFrag=spaceFn+`
 varying vec3 vP;
 uniform vec3 lamp;uniform vec3 ink,blue,flame;
 uniform float epoch;
 void main(){
  vec3 d=normalize(vP);
  vec3 p=d.zxy*3.65+vec3(14.8,27.83,16.9)+epoch*7.;
  float a=swirl(p+13.68),b=swirl(p.zyx+25.7);
  float c=swirl(p*2.53+vec3(a,b,a*b)*3.36);
  float m=swirl(p*5.23+vec3(a,c,b)*4.1);
  float lane=dot(d,normalize(vec3(-.37,1.,.063)))+.38*a+.16*c;
  float mist=exp(-lane*lane*5.);
  float neb=exp(-lane*lane*12.)*.74+.26*exp(-lane*lane*1.42);
  float core=pow(clamp((.41+a*.36+b*.29+c*.91+m*.473),0.,1.),3.3);
  float cuts=1.-.69*pow(clamp(1.-abs(c*2.15-m+b+.12),0.,1.),6.);
  float dust=neb*(.021+core*1.93)*(.7+.44*m)*cuts;
  float relic=pow(max(.0,.49-a+.55*b+.53*c),3.)*mist;
  float e=dot(d,lamp);
  vec3 color=ink*(.62+.74*a+1.48*mist*.4);
  color+=blue*(dust+.036*mist)+flame*relic*.29*cuts;
  color+=vec3(.25,.25,.27)*pow(max(0.,dust),1.58);
  color+=pow(max(0.,e),33.)*vec3(.205,.115,.058)*(.64+1.45*m+.5*b);
  gl_FragColor=vec4(max(vec3(.0007),color),1.);
 }`
const worldFrag=spaceFn+noiseFn+`
 varying vec3 vP;varying vec3 vN;varying vec3 wP;
 uniform float kind,time;uniform vec3 sun,atmos;
 const vec3 up=vec3(0.,1.,0.);
 void main(){
   vec3 n=normalize(vN),v=normalize(cameraPosition-wP),p=normalize(vP);
   float face=max(0.,dot(n,v)),nl=dot(n,sun);
   float rim=pow(1.-face,3.),thin=pow(1.-face,9.);
   float light=smoothstep(-.25,.29,nl)*.36+pow(max(0.,nl),.69)*.67;
   float a=swirl(p*4.55+1.7),b=swirl(p*8.83+vec3(a*.9,1.63,2.35));
   float c=swirl(28.*p+vec3(3.6*a,1.7*b,a*b*1.6));
   float micro=swirl(p*114.);
   vec3 albedo=vec3(.0);vec3 extra=vec3(.0);
   if(kind<.5){
     float lat=asin(p.y);
     float calm=swirl(p*vec3(7.,34.,7.)+b*2.);
     float bands=lat+.037*a+.047*b+.021*c+.0034*micro+calm*.023;
     vec2 cyclone=vec2(p.x-.28,lat+.224)*vec2(3.98,11.);
     float storm=dot(cyclone,cyclone);
     bands+=.078*exp(-storm)*sin(cyclone.x*2.5+cyclone.y*1.9+calm);
     float f1=fb(vec2(bands*11.7+5.7,p.x*.87+.56+p.z*.5));
     float f2=fb(vec2(bands*51.+1.6,p.x*1.9+p.z*1.1+.6));
     float f3=n21(vec2(bands*483.,p.x*6.+p.z*2.));
     float val=.52+(f1-.52)*.84+(f2-.5)*.35+(f3-.5)*.071+a*.105+c*.108+sin(bands*16.-1.52)*.145;
     val+=.139*exp(-pow(abs(bands-.18)*19.,2.))-.123*exp(-pow(abs(bands+.23)*26.,2.));
     val+=exp(-storm)*(.19*sin(storm*10.+c)-.05);
     vec3 hot=mix(vec3(.138,.027,.018),vec3(.816,.207,.032),smoothstep(.12,.54,val));
     albedo=mix(hot,vec3(1.26,.844,.491),smoothstep(.45,.87,val));
     albedo*=.81+.38*calm+.16*micro;albedo+=.086*max(0.,a+b)*vec3(.7,.7,.8);
     float bandsShadow=smoothstep(-.43,-.37,p.y)*(1.-smoothstep(-.27,-.25,p.y));
     light*=1.-.34*bandsShadow*max(0.,p.z);
   }else if(kind<1.5){
     float sea=swirl(p*3.9+.72*b+14.5)+.24*c+.054*micro;
     float continent=smoothstep(.064,.089,sea);
     float archipelago=smoothstep(.045,.064,sea)*(1.-smoothstep(.064,.105,sea));
     vec3 ocean=mix(vec3(.005,.045,.147),vec3(.019,.34,.39),smoothstep(-.19,.062,sea));
     vec3 ground=mix(vec3(.063,.145,.158),vec3(.405,.568,.57),smoothstep(.16,.32,sea+micro*.39));
     albedo=mix(ocean,ground,continent);
     vec3 clouds=vec3(.83,.92,1.);
     float wp=swirl(p*vec3(12.5,24.,12.6)+vec3(a,c,b)*2.47+vec3(time*.006,1.,0.));
     float cover=smoothstep(.079,.267,wp+.4*b+abs(latent(p.y))*.072+c*.24);
     albedo=mix(albedo,clouds,cover*(.78+.24*micro));
     albedo=mix(albedo,vec3(.66,.93,1.),smoothstep(.59,.86,abs(p.y)+c*.25));
     float lamps=pow(n3(p*898.),6.)*smoothstep(.40,.57,n3(p*161.));
     extra+=vec3(1.,.59,.18)*lamps*archipelago*(1.-light)*2.5;
     extra+=pow(max(0.,dot(reflect(-sun,n),v)),47.)*vec3(.16,.32,.57)*(1.-continent);
   }else{
     float h=swirl(p*12.+b)+.33*c+.17*micro;
     float crack=pow(1.-abs(sin(43.*h+7.*micro)),8.);
     albedo=mix(vec3(.045,.064,.092),vec3(.61,.69,.73),clamp(.53+1.34*a+.37*c+.72*h+.44*micro,0.,1.));
     albedo*=.8+.55*h-.086*crack;
     if(kind>2.5){albedo*=vec3(.93,.35,.17);extra+=vec3(.72,.091,.04)*crack*smoothstep(.12,.24,h);}
   }
   vec3 dark=vec3(.003,.007,.017)+albedo*.028+atmos*.014;
   vec3 outC=mix(dark,albedo,light)+extra;
   outC+=atmos*(rim*.25+thin*.89)*(.29+.96*light);
   outC+=pow(max(dot(-v,sun),0.),12.)*rim*atmos*1.1;
   gl_FragColor=vec4(outC,1.);
 }`.replace('abs(latent(p.y))','abs(p.y)')
const haloFrag=`
 varying vec3 vN;varying vec3 wP;uniform vec3 sun,atmos;uniform float expansion;
 void main(){
  vec3 v=normalize(cameraPosition-wP),n=normalize(vN);
  float k=abs(dot(v,n));
  float density=pow(smoothstep(.01,sqrt(1.-1./(expansion*expansion)),k),3.);
  float sunlit=.19+.98*smoothstep(-.47,.74,dot(n,sun));
  gl_FragColor=vec4(atmos*sunlit,density*.44);
 }`
const ringFrag=noiseFn+`
 varying vec3 vP;varying vec3 wP;uniform vec3 sun,center,c1,c2;
 void main(){
  float radius=length(vP.xz);float u=(radius-1.162)/1.075;
  float a=fb(vec2(u*18.,2.59)),b=n21(vec2(u*391.,12.));
  float f=.063+.59*a+.42*b+.14*sin(u*173.)+.063*sin(1311.*u);
  f*=smoothstep(.0,.16,u)*(1.-smoothstep(.86,1.,u));
  f*=mix(1.,.052,smoothstep(.621,.626,u)*(1.-smoothstep(.657,.661,u)));
  f*=mix(1.,.19,smoothstep(.291,.295,u)*(1.-smoothstep(.301,.307,u)));
  f*=mix(1.,.44,smoothstep(.81,.823,u)*(1.-smoothstep(.87,.89,u)));
  vec3 delta=wP-center;
  float proj=dot(delta,sun);
  float light=mix(.14,1.,smoothstep(.94,1.,length(delta-min(proj,0.)*sun)/(length(delta)/radius)));
  vec3 color=mix(c1,c2,clamp(a*1.134+b*.2,0.,1.))*(.5+.83*b)*light;
  gl_FragColor=vec4(color*.8,clamp(f,0.,1.)*.67);
 }`
function newPlanet(parent,kind,r,pos,tilt,axis,sun,atmos,hasRing){
 const g=group(parent);g.position.copy(pos);g.rotation.set(axis,0,tilt,'ZXY');g.scale.setScalar(r)
 const m=shader(sphereVert,worldFrag,{field:volume,noiseTex:noise,sun,kind,time:0,atmos});
 const orb=mesh(g,new T.SphereGeometry(1,144,96),m);
 const expansion=kind<1.5?1.057:1.024;
 let haze=mesh(g,new T.SphereGeometry(expansion,122,80),shader(sphereVert,haloFrag,{sun,atmos,expansion},{transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.BackSide}));
 let ring=null;
 if(hasRing){
  let geom=new T.RingGeometry(1.161,2.245,240,1);geom.rotateX(-PI/2);
  const rm=shader(sphereVert,ringFrag,{noiseTex:noise,sun,center:pos.clone(),c1:col(0x6c422f),c2:col(0xffdea2)},{transparent:true,depthWrite:false,side:T.DoubleSide});
  rm.forceSinglePass=true;ring=mesh(g,geom,rm);ring.renderOrder=2
 }
 return {g,orb,update(t){
   orb.rotation.y=.25+t*(kind>1.5?.017:.0048);m.uniforms.time.value=t;
   if(ring)g.getWorldPosition(ring.material.uniforms.center.value)
 }}
}
function backgroundStars(parent,count=23500){
 let geo=new T.BufferGeometry(),p=[],mags=[],color=[],r=rng(158472);
 for(let i=0;i<count;i++){
   let a=r()*TAU,y=2*r()-1,q=Math.sqrt(1-y*y);let x=cos(a)*q,z=sin(a)*q;
   let mag=.24+Math.pow(r(),8)*1.44+(i%97===0?2.25:0);
   p.push(x*9e3,y*9e3,z*9e3);mags.push(mag)
   let k=r();color.push(...(k<.5?[.49,.701,1.]:k<.81?[.98,.92,.85]:[1.,.6,.265]))
 }
 geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('tint',new T.Float32BufferAttribute(color,3));geo.setAttribute('mag',new T.Float32BufferAttribute(mags,1));
 const mat=shader(`
  attribute float mag; attribute vec3 tint;varying vec3 vC;varying float size;uniform float t,scale;
  void main(){
   vC=tint*(.81+.19*sin(t*2.1+position.x));size=mag;
   gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   gl_PointSize=clamp((mag>2.?mag*6.1:mag*2.45)*scale,1.,26.);
  }`,`varying vec3 vC;varying float size;
  void main(){vec2 p=gl_PointCoord-.5;float r=length(p);
    float w=exp(-r*r*23.);
    if(size>2.) w=exp(-r*r*533.)*2.35+.18*exp(-r*r*24.)+.34*(exp(-abs(p.x)*66.-abs(p.y)*6.)+exp(-abs(p.y)*119.-abs(p.x)*7.));
    gl_FragColor=vec4(vC*w*size*.73,1.);
  }`,{t:0,scale:1},{blending:T.AdditiveBlending,transparent:true,depthWrite:false});
 const stars=new T.Points(geo,mat);parent.add(stars);stars.renderOrder=-19;stars.frustumCulled=false;
 return mat
}
function sunDisc(parent,pos){
 const light=group(parent);light.position.copy(pos);
 const m=shader(uvVert,`
  varying vec2 vUv;uniform float t;
  void main(){
    vec2 d=vUv*2.-1.;float r=length(d);float a=atan(d.y,d.x);
    float rays=pow(max(.0,.5+.23*sin(a*43.+t*.53)+.27*sin(a*79.-t*.34)),3.);
    float glow=exp(-r*5.1)*.59+exp(-r*11.)*1.38+exp(-r*40.)*4.1;
    vec3 c=vec3(1.82,.831,.32)*glow;
    c+=vec3(1.48,.94,.55)*rays*exp(-r*8.)*.77;
    c+=vec3(6.,5.,4.)*(1.-smoothstep(.033,.043,r));
    c+=vec3(.68,.34,.19)*exp(-abs(d.y)*208.-abs(d.x)*3.5);
    gl_FragColor=vec4(c*(1.-smoothstep(.69,1.,r)),1.);
  }`,{t:0},{transparent:true,depthWrite:false,blending:T.AdditiveBlending});
 const obj=mesh(light,new T.PlaneGeometry(4550,4550),m);obj.renderOrder=3;
 return {light,update(t,camera){m.uniforms.t.value=t;obj.quaternion.copy(camera.quaternion)}}
}

