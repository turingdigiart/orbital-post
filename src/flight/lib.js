import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
export {T}
export const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z), Q=()=>new T.Quaternion(),col=x=>new T.Color(x),TAU=Math.PI*2
export const {sin,cos,abs,sqrt,max,min,pow,atan2,PI}=Math
export const mix=(a,b,t)=>a+(b-a)*t,clamp=(a,lo=0,hi=1)=>Math.min(hi,Math.max(lo,a))
export const smooth=(a,b,t)=>(t=clamp((t-a)/(b-a)),t*t*(3-2*t))
export const approach=(a,b,rate,dt)=>mix(a,b,1-Math.exp(-rate*dt))
export const fill=(n,cb)=>Array.from({length:n},(_,i)=>cb(i))
export function rng(s){return ()=>{s=(s+0x6d2b79f5)|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}}
export function group(parent,x=0,y=0,z=0){
 const g=new T.Group();parent?.add(g);g.position.set(x,y,z);return g
}
export function mesh(parent,geo,mat,x=0,y=0,z=0){
 const m=new T.Mesh(geo,mat);parent?.add(m);m.position.set(x,y,z);return m
}
export const basic=(color,params={})=>new T.MeshBasicMaterial({color,...params})
export const metal=(color,roughness=.5,metalness=.52,other={})=>new T.MeshStandardMaterial({color,roughness,metalness,...other})
export const glowing=(color,strength=1)=>basic(col(color).multiplyScalar(strength))
export function box(parent,mat,x,y,z,w,h,d,rx=0,ry=0,rz=0){
 let b=mesh(parent,new T.BoxGeometry(w,h,d),mat,x,y,z);b.rotation.set(rx,ry,rz);return b
}
export function tube(parent,material,x,y,z,rt,rb,h,sides=18,rotX=Math.PI/2,open=false){
 let g=mesh(parent,new T.CylinderGeometry(rt,rb,h,sides,1,open),material,x,y,z);g.rotation.x=rotX;return g
}
export function torus(parent,mat,x,y,z,r,section,n=68,m=8,arc=TAU){
 return mesh(parent,new T.TorusGeometry(r,section,m,n,arc),mat,x,y,z)
}
export function beam(parent,material,a,b,r,n=6){
 let d=b.clone().sub(a),p=a.clone().lerp(b,.5);const o=mesh(parent,new T.CylinderGeometry(r,r,d.length(),n),material,p.x,p.y,p.z);o.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());return o
}
export function canvasMap(w,h,paint){
 // The CPU-only replay harness exercises the same flight core without a DOM.
 if(typeof document==='undefined')return new T.Texture()
 let canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;paint(canvas.getContext('2d'),w,h);
 const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t
}
export function flatMerge(g,dispose=true){
 const buckets=new Map();g.updateWorldMatrix(true,true);let inv=g.matrixWorld.clone().invert(),leaves=[];
 g.traverse(child=>{
   if(!child.isMesh||child.isInstancedMesh||child.userData.dynamic)return
   if(!buckets.has(child.material))buckets.set(child.material,[]);
   const a=child.geometry.index?child.geometry.toNonIndexed():child.geometry.clone();
   for(const name in a.attributes)if(!['position','normal','uv'].includes(name))a.deleteAttribute(name)
   if(!a.attributes.normal)a.computeVertexNormals();
   if(!a.attributes.uv)a.setAttribute('uv',new T.BufferAttribute(new Float32Array(a.attributes.position.count*2),2));
   a.applyMatrix4(new T.Matrix4().multiplyMatrices(inv,child.matrixWorld));
   buckets.get(child.material).push(a);leaves.push(child)
 });
 for(const child of leaves){if(dispose)child.geometry.dispose();child.removeFromParent()}
 for(const [m,arr] of buckets){let o=mesh(g,mergeGeometries(arr),m);arr.forEach(a=>a.dispose());o.frustumCulled=true}
 for(let child of [...g.children])if(child.isGroup&&!child.children.length)child.removeFromParent()
 return g
}
export function poly3(parent,material,list,faces){
 const g=new T.BufferGeometry();let indices=[];
 for(let f of faces)for(let j=1;j<f.length-1;j++)indices.push(f[0],f[j],f[j+1]);
 g.setAttribute('position',new T.Float32BufferAttribute(list.flat(),3));
 g.setIndex(indices);let geo=g.toNonIndexed();geo.computeVertexNormals();
 return mesh(parent,geo,material)
}
export function wing(parent,material,outline,y,height,bevel=.026,slant=0){
 // x,z hull outlines with true thickness and chamfered edges
 let path=new T.Shape();
 outline.forEach(([x,z],i)=>{if(!i)path.moveTo(x,-z);else path.lineTo(x,-z)});path.closePath();
 const geo=new T.ExtrudeGeometry(path,{depth:Math.max(.003,height-2*bevel),bevelEnabled:bevel>0,bevelSegments:1,bevelThickness:bevel,bevelSize:bevel,steps:1});
 geo.rotateX(-PI/2);geo.translate(0,y-height/2+bevel,0);
 const pos=geo.attributes.position;
 if(slant){for(let i=0;i<pos.count;i++)pos.setY(i,pos.getY(i)+abs(pos.getX(i))*slant);geo.computeVertexNormals()}
 return mesh(parent,geo,material)
}
export function loft(parent,mat,sections,shape){
 // each cross-section is [z, center height, half-width, half-height, center-x]
 const list=[],faces=[],form=shape||[[-.7,1],[-1,.25],[-.92,-.58],[-.6,-1],[.6,-1],[.92,-.58],[1,.25],[.7,1]];
 let len=form.length;
 sections.forEach(([z,y,w,h,x=0],i)=>{
   for(let j=0;j<len;j++){
     list.push([x+form[j][0]*w,y+form[j][1]*h,z]);
     let id=i*len+j,next=i*len+(j+1)%len;
     if(i>0)faces.push([id-len,next-len,next,id])
   }
 });
 faces.push(fill(len,j=>len-1-j),fill(len,j=>(sections.length-1)*len+j));
 return poly3(parent,mat,list,faces)
}
export function labelPlane(parent,texture,w,h,x,y,z,rx=-PI/2,ry=0,rz=0){
 const mat=basic(0xffffff,{map:texture,transparent:true,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1});
 let plane=mesh(parent,new T.PlaneGeometry(w,h),mat,x,y,z);plane.rotation.set(rx,ry,rz);
 return plane
}
export function lightMap(size=128,sharp=2){
 return canvasMap(size,size,(c,w,h)=>{
  const g=c.createRadialGradient(w*.5,h*.5,0,w*.5,h*.5,w*.5);
  for(let j=0;j<=20;j++){const f=j/20;g.addColorStop(f,'rgba(255,255,255,'+Math.pow(1-f,sharp)+')')}
  c.fillStyle=g;c.fillRect(0,0,w,h)
 })
}
export const glowMap=lightMap(128,2.65)
export function flare(parent,color,size,pos,strength=.7,map=glowMap){
 let sp=new T.Sprite(new T.SpriteMaterial({map,color,opacity:strength,depthWrite:false,blending:T.AdditiveBlending}));
 sp.position.copy(pos);sp.scale.setScalar(size);parent.add(sp);return sp
}
export function noiseTexture(n=512){
 const data=new Uint8Array(n*n*4),r=rng(27731);
 for(let i=0;i<data.length;i++)data[i]=Math.floor(r()*256);
 const tex=new T.DataTexture(data,n,n,T.RGBAFormat,T.UnsignedByteType);
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.needsUpdate=true;
 return tex
}
export const noise=noiseTexture()
export const shader=(vert,frag,uniforms={},opts={})=>new T.ShaderMaterial({
 vertexShader:vert,fragmentShader:frag,
 uniforms:Object.fromEntries(Object.entries(uniforms).map(([k,value])=>[k,{value}])),...opts
})
export const uvVert=`varying vec2 vUv;
 void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`
export const noiseFn=`
 uniform sampler2D noiseTex;
 float n21(vec2 p){
  vec2 ij=floor(p),fr=fract(p);fr=fr*fr*(3.-2.*fr);
  return texture2D(noiseTex,(ij+fr+.5)/512.,-16.).r;
 }
 float fb(vec2 p){
  float a=0.;float b=.5;
  for(int i=0;i<6;i++){a+=b*n21(p);p=mat2(1.73,1.14,-1.14,1.73)*p+3.34;b*=.535;}
  return a;
 }
`
export function disposeTree(obj,exclude=new Set()){
 let geos=new Set(),mats=new Set();
 obj.traverse(o=>{if(o.geometry)geos.add(o.geometry);if(o.material)mats.add(o.material);if(o.isInstancedMesh)o.dispose()});
 for(let g of geos)if(!exclude.has(g))g.dispose();
 for(let m of mats)if(!exclude.has(m))m.dispose();
 obj.removeFromParent()
}
