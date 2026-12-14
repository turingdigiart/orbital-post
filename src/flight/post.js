import {T,mesh,shader,clamp,PI,noise} from './lib.js'
const quadVertex=`varying vec2 uv0;void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}`
const downFrag=`
varying vec2 uv0;uniform sampler2D source;uniform vec2 px;uniform float thresh;
void main(){
  vec2 t=px*.83;
  vec3 k=texture2D(source,uv0).rgb*4.;
  k+=texture2D(source,uv0+t).rgb;
  k+=texture2D(source,uv0-t).rgb;
  k+=texture2D(source,uv0+vec2(t.x,-t.y)).rgb;
  k+=texture2D(source,uv0+vec2(-t.x,t.y)).rgb;
  k*=.125;
  float high=max(k.r,max(k.g,k.b));
  k*=mix(1.,smoothstep(.66,1.75,high),thresh);
  gl_FragColor=vec4(min(k,vec3(12.)),1.);
}`
const compositeFrag=`
varying vec2 uv0;
uniform sampler2D base,blur1,blur2,blur3,blur4,blur5,grains;
uniform float tick,shock,boost,hit,warp,flash,pulse,aberration,luma,rewind;
uniform vec2 pixel;
vec3 filterBloom(sampler2D tex,vec2 p,vec2 off){
 return .25*(texture2D(tex,p+off).rgb+texture2D(tex,p-off).rgb+texture2D(tex,p+vec2(off.x,-off.y)).rgb+texture2D(tex,p-vec2(off.x,-off.y)).rgb);
}
vec3 film(vec3 v){
 v=clamp(v,vec3(0.),vec3(48.))*1.03;
 return clamp((v*(2.51*v+.033))/(v*(2.43*v+.59)+.14),0.,1.);
}
void main(){
 vec2 offset=uv0-.5;
 float r=dot(offset,offset);
 float wave=(length(offset*vec2(pixel.y/pixel.x,1.))-shock*1.27);
 float ripple=exp(-wave*wave*149.)*(1.-shock)*step(.001,shock);
 vec2 coord=uv0-offset*(r*(.031*boost+.16*warp)+ripple*.045);
 vec2 fringe=offset*r*(.0025+boost*.009+warp*.04+hit*.024+aberration*.023+ripple*.041);
 if(rewind>.001){
   float d=length(offset*vec2(pixel.y/pixel.x,1.));
   float beat=sin(23.*d-5.6*tick);
   coord+=offset*(.052+.027*beat)*rewind*r;
   fringe-=offset*(.008+.039*r)*rewind;
 }
 vec3 c=texture2D(base,coord).rgb;
 c.r=texture2D(base,coord+fringe).r;c.b=texture2D(base,coord-fringe).b;
 vec3 sum=filterBloom(blur1,coord,pixel*1.4)*.183;
 sum+=filterBloom(blur2,coord,pixel*3.4)*.197;
 sum+=filterBloom(blur3,coord,pixel*7.)*.213;
 sum+=filterBloom(blur4,coord,pixel*14.)*.201;
 sum+=filterBloom(blur5,coord,pixel*29.)*.247;
 c+=sum*(.51+.185*boost+warp*.14);
 c+=vec3(.02,.21,.24)*ripple*.33;
 c+=vec3(.16,.73,.92)*pulse*.14;
 c+=vec3(.88,.098,.032)*hit*(r*1.43+.04);
 c+=vec3(.91,.991,1.)*flash*2.23;
 if(rewind>.001){
   float d=length(offset*vec2(pixel.y/pixel.x,1.));
   float rate=.5+.5*sin(23.*d-5.6*tick);
   float v=dot(c,vec3(.233,.647,.12));
   c=mix(c,vec3(.39,.71,1.26)*v+vec3(.012,.002,.038),rewind*.78);
   c+=mix(vec3(.38,.076,.92),vec3(.042,.72,1.04),rate)*rewind*r*(.38+pow(rate,8.)*.53);
   c*=1.-.055*rewind*(1.+sin(gl_FragCoord.y*1.37+tick*21.));
 }
 c*=1.02-r*.86;
 c=film(max(c*luma,vec3(0.)));
 c=pow(c,vec3(.454545));
 float luminance=dot(c,vec3(.2126,.7152,.0722));
 c=mix(vec3(luminance),c,1.035);
 c+=vec3(.006,.009,.018);
 c+=(texture2D(grains,gl_FragCoord.xy/512.+floor(tick*24.)*vec2(.151,.023)).g-.5)*.014;
 gl_FragColor=vec4(c,1.);
}`
export function makePost(canvas){
 const renderer=new T.WebGLRenderer({canvas,alpha:false,antialias:false,powerPreference:'high-performance',preserveDrawingBuffer:false,stencil:false});
 renderer.autoClear=false;renderer.info.autoReset=false;
 const float=renderer.extensions.has('EXT_color_buffer_float'),type=float?T.HalfFloatType:T.UnsignedByteType;
 const base=new T.WebGLRenderTarget(4,4,{type,samples:0,depthBuffer:true,stencilBuffer:false});
 const chain=Array.from({length:5},()=>new T.WebGLRenderTarget(4,4,{type,depthBuffer:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter}));
 const down=shader(quadVertex,downFrag,{source:null,px:new T.Vector2(),thresh:0},{depthTest:false,depthWrite:false});
 const comp=shader(quadVertex,compositeFrag,{base:base.texture,blur1:chain[0].texture,blur2:chain[1].texture,blur3:chain[2].texture,blur4:chain[3].texture,blur5:chain[4].texture,grains:noise,tick:0,shock:1,boost:0,hit:0,warp:0,pulse:0,aberration:0,flash:0,rewind:0,pixel:new T.Vector2(),luma:1},{depthTest:false,depthWrite:false});
 const screen=new T.Scene(),ortho=new T.OrthographicCamera(-1,1,1,-1,.01,2),quad=mesh(screen,new T.PlaneGeometry(2,2),down);
 quad.frustumCulled=false;ortho.position.z=1;
 function resize(width,height,q=1){
   let w=Math.max(2,Math.floor(width*q/2)*2),h=Math.max(2,Math.floor(height*q/2)*2);
   renderer.setSize(w,h,false);base.samples=(float&&w*h<3000000&&q>=.82)?Math.min(2,renderer.capabilities.maxSamples):0;
   base.setSize(w,h);comp.uniforms.pixel.value.set(1/w,1/h);
   chain.forEach((t,j)=>t.setSize(Math.max(2,w>>(j+1)),Math.max(2,h>>(j+1))));
 }
 function draw(scene,cam,values={}){
   renderer.info.reset();renderer.setRenderTarget(base);renderer.clear(true,true,true);renderer.render(scene,cam);
   quad.material=down;let prev=base;
   chain.forEach((target,i)=>{
     down.uniforms.source.value=prev.texture;down.uniforms.px.value.set(1/prev.width,1/prev.height);
     down.uniforms.thresh.value=i===0?1:0;renderer.setRenderTarget(target);renderer.render(screen,ortho);prev=target
   });
   quad.material=comp;
   for(const [key,v] of Object.entries(values))if(comp.uniforms[key])comp.uniforms[key].value=v;
   renderer.setRenderTarget(null);renderer.render(screen,ortho)
 }
 return {renderer,draw,resize,base}
}

