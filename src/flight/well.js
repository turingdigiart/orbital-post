import {T,V,PI,TAU,col,group,mesh,shader,noise,noiseFn,uvVert,sin,cos} from './lib.js'
// Stylised lens. Integrate a bent ray and sample a rotating, inclined accretion disc at plane crossings.
export function makeWell(parent,volume){
 const material=shader(uvVert,noiseFn+`
  varying vec2 vUv;
  uniform float t,inc,tilt;
  precision highp sampler3D; uniform sampler3D spaceMap;
  mat2 turn(float a){return mat2(cos(a),-sin(a),sin(a),cos(a));}
  vec4 disk(vec3 at,vec3 vel,float radius){
    float r=radius;
    vec2 lp=vec2(at.x,dot(at,vec3(0.,-sin(inc),cos(inc))));
    vec2 norm=normalize(lp);
    float a=atan(lp.y,lp.x);
    float m=pow(1.9/max(1.1,r),1.56);
    float spin=a+.52*t*m-2.15*r;
    float fil=fb(vec2(r*7.5+sin(spin*3.)*.096,cos(spin)*1.61+sin(spin)*1.32));
    float line=n21(vec2(r*79.+fil*.68,sin(spin*6.67)*2.));
    float detail=fb(vec2(r*26.+sin(spin*5.)*.131,cos(spin)*3.+sin(spin)*1.5));
    float edge=smoothstep(1.04,1.28,r)*(1.-smoothstep(1.73,4.67,r));
    float k=.29+1.06*fil+.33*line+.47*detail;
    float hot=5.3*exp(-(r-1.075)*1.66)+.25;
    float boost=clamp(1.-norm.x*.62,.3,1.7);
    float f=clamp((r-1.)*.38+.23*detail,0.,1.);
    vec3 c=mix(vec3(1.78,.552,.15),vec3(.85,.058,.044),smoothstep(.14,.77,f));
    c=mix(c,vec3(.62,.065,.57),smoothstep(.45,1.,f));
    c+=vec3(.46,.44,.62)*pow(max(0.,1.69-r),2.)*4.1;
    float emission=pow(max(0.,k*.71),3.7)*hot*boost;
    return vec4(c*emission*edge,edge*clamp(k*.66,.1,1.));
  }
  void main(){
   vec2 q=turn(tilt)*(vUv-.5)*10.2;
   float rg=length(q);
   if(rg>5.05)discard;
   vec3 p=vec3(q,6.35),v=vec3(0.,0.,-1.);
   vec3 nor=vec3(0.,cos(inc),sin(inc));
   float d=dot(nor,p);
   vec3 acc=vec3(0.);float transmission=1.;float glow=0.;float captured=0.;float near=12.;
   for(int j=0;j<59;j++){
    float r=length(p);near=min(near,r);
    if(r<.654){captured=1.;break;}
    if(r>10.5)break;
    float stepS=.135*r;
    vec3 prev=p;
    v=normalize(v-.386*p*stepS/(r*r*r));
    p+=v*stepS;
    float n=dot(nor,p);
    if(n*d<0.){
     vec3 crossPoint=mix(prev,p,d/(d-n));
     float radius=length(crossPoint);
     if(radius>1.04&&radius<4.62){
       vec4 val=disk(crossPoint,v,radius);
       acc+=transmission*val.rgb;
       transmission*=1.-val.a;
     }
    }
    glow+=.008*stepS*exp(-abs(n)*4.1)*smoothstep(.95,1.52,r)*exp(-.57*max(0.,r-1.53));
    d=n;
   }
   if(captured<.5){
    vec3 dir=v;
    float cloud=texture(spaceMap,dir*1.8).r*.39+texture(spaceMap,dir*.91).r*.62;
    float stars=pow(texture(spaceMap,dir*39.).r,16.);
    acc+=transmission*(vec3(.011,.009,.028)*pow(cloud*1.91,1.67)+vec3(.57,.495,.78)*stars*1.9);
   }else acc+=vec3(.0007,.0006,.0012);
   float photon=exp(-abs(near-.67)*29.)*smoothstep(1.02,1.24,rg);
   acc+=vec3(1.,.28,.07)*glow*2.6;
   acc+=vec3(1.,.594,.17)*photon*1.6*transmission;
   float a=(1.-smoothstep(2.6,5.04,rg));
   gl_FragColor=vec4(acc,a);
  }`,{noiseTex:noise,spaceMap:volume,t:0,inc:.182,tilt:-.24},{transparent:true,depthWrite:false});
 let obj=mesh(parent,new T.PlaneGeometry(5200,5200),material,465,505,-2610);obj.renderOrder=-16;
 let v=V()
 return {obj,update(t,cam){
   obj.lookAt(cam.position);
   material.uniforms.inc.value=.139+.086*sin(.16*t)+cam.position.y*.00014;
   material.uniforms.tilt.value=-.246+sin(t*.094)*.092;
   material.uniforms.t.value=t;
 }}
}
