import {T,V,PI,TAU,rng,fill,group,mesh,metal,basic,box,tube,torus,glowing,col,flatMerge,beam,flare,cos,sin,mix,clamp,noise,shader,noiseFn,uvVert} from './lib.js'
import {coord,center,basis,routes,BIOMES,end} from './path.js'
import {shoal} from './rays.js'
function stone(seed,grade,icy=false){
 let geom=new T.IcosahedronGeometry(1,grade),p=geom.attributes.position;
 let rr=rng(seed),color=[],ratios=[.7+rr()*.51,.89+rr()*.45,.86+rr()*.51],m1=rr()*10,m2=rr()*27;
 for(let j=0;j<p.count;j++){
  let x=p.getX(j),y=p.getY(j),z=p.getZ(j)
  let noise=.17*sin(3.77*x+5.34*y+2.3*z+seed)+.112*sin(y*7.8-z*4.9+m1)+.076*cos(x*9.3+y*16.7+z*4.3+m2)+.054*sin(37*x-58*y+19*z+m2);
  let r=.94+noise*.71
  if(icy){
    const a=Math.round(Math.atan2(z,x)*3/PI)*PI/3;
    let q=Math.max(0,1-Math.abs(y)*.94)*.67;
    x=cos(a)*q+.26*y+.162*x;y*=2.15;z=sin(a)*q+.176*z;
    r=1+noise*.27
  }
  p.setXYZ(j,x*r*ratios[0],y*r*ratios[1],z*r*ratios[2]);
  let c=clamp(.78+noise,.28,1.16);color.push(c,c,c)
 }
 geom.computeVertexNormals();
 if(!icy){let norm=geom.attributes.normal,tmp=V();for(let j=0;j<p.count;j++){tmp.fromBufferAttribute(p,j).normalize().multiplyScalar(.73).add(V().fromBufferAttribute(norm,j)).normalize();norm.setXYZ(j,tmp.x,tmp.y,tmp.z)}}
 geom.setAttribute('color',new T.Float32BufferAttribute(color,3));return geom
}
function stoneMaterial(icy=false){
 const m=metal(0x9d8e80,icy?.19:.88,icy?.34:.15,{vertexColors:true})
 m.onBeforeCompile=sh=>{
  sh.uniforms.gravel={value:noise};
  sh.vertexShader='varying vec3 rockL;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n rockL=position;')
  sh.fragmentShader='uniform sampler2D gravel;varying vec3 rockL;\n'+sh.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec2 p=rockL.xy+rockL.z*vec2(.75,.43);
   float a=texture2D(gravel, p*.029).r*.54+texture2D(gravel,p*.084).b*.34+texture2D(gravel,p*.26).g*.23;
   float v=texture2D(gravel,p*.047+vec2(.37,.12)).r;
   diffuseColor.rgb*=.6+a*.75;
   diffuseColor.rgb*=mix(vec3(.45,.49,.54),vec3(1.),smoothstep(.13,.55,v+a*.13));
  `)
 }
 return m
}
function makeStation(blue){
 const main=group(),hull=group(main),twirl=group(main);
 const metalD=metal(0x263950,.59,.7),moon=metal(0xa4b4ba,.42,.58),dark=metal(0x101e2d,.52,.6),orange=metal(0xe27126,.35,.48),glass=metal(0x172f53,.41,.7)
 const lit=glowing(blue?0x3ff6ff:0xffc87e,2.6),flame=glowing(0xff714a,2.07),white=glowing(0xefffee,2.45)
 const r=rng(8729);
 const radius=63
 torus(twirl,dark,0,0,0,radius,4.19,116,8);torus(twirl,moon,0,0,2.67,radius,1.86,116,6);
 torus(twirl,lit,0,0,4.313,radius,.239,132,5);
 torus(twirl,metalD,0,0,0,56.,1.87,99,6);
 torus(twirl,lit,0,0,.1,54.23,.31,99,3);
 for(let j=0;j<48;j++){
   const a=j*TAU/48,g=group(twirl);g.rotation.z=a;
   box(g,metalD,radius,0,0,8.14,2.61,11.41);
   box(g,j%4===0?orange:moon,radius,0,5.71,6.58,2.12,1.237);
   box(g,lit,radius-.2,0,6.45,2.4,1.01,.285);
   if(j%2===0){
    let d=2+r()*3.5;
    box(g,dark,radius+3.66,1,0,6,4.82,d*2);
    box(g,moon,radius+6.84,1,0,1.,4.,d*1.68)
   }
   if(j%6===0){
     for(let s of [-1,1]){
      beam(g,metalD,V(7,0,s*5),V(59,6*s,0),1.69);
      beam(g,moon,V(15,s*6,3*s),V(51,-.3,0),.87)
     }
     box(g,glass,36,0,.2,34,4.1,1.34);
     for(let k=0;k<5;k++)box(g,k===4?white:metalD,24+6*k,0,.46,.62,6.77,1.64)
     box(g,flame,72,0,0,.56,3.4,.54)
   }
 }
 // Central habitation spine and tiered radiator arrays.
 tube(hull,dark,0,0,0,8.6,8.6,172,18)
 for(let j=0;j<18;j++){
   let z=-75+j*8.8,r=11+cos(j*1.31)*1.3;
   tube(hull,j%3===1?moon:metalD,0,0,z,r,r+.8,5.76,12);
   torus(hull,j%4?lit:flame,0,0,z+2.97,r*.967,.33,24,4);
   if(j%5===0){
    tube(hull,moon,0,0,z+1,16.,15.,1.48,12);
    torus(hull,white,0,0,z+1,16.5,.4,24,5);
   }
 }
 for(let sign of [-1,1])for(let y of [-1,1]){
    const x=sign*30;
    box(hull,moon,x,y*3,-55,52,1.21,1.38);
    box(hull,glass,sign*37,y*11,-54,42,14,1.11);
    for(let j=0;j<9;j++)box(hull,metalD,(16+5.2*j)*sign,y*11,-53.29,.41,14,.34);
    box(hull,lit,sign*56.74,y*11,-53.9,.51,14,1.45)
 }
 flatMerge(twirl);flatMerge(hull)
 return {main,twirl}
}
function createArcades(parent){
 const material=metal(0x273748,.48,.64),white=metal(0x8ba7b9,.37,.72),frozen=glowing(0x38c9fa,1.95),nav=glowing(0xff9833,2.96);
 const base=group()
 for(let i=-1;i<=1;i++){
  let z=i*9.76;
  torus(base,material,0,0,z,48.4,1.89,12,5,TAU);
  torus(base,frozen,0,0,z,46.577,.31,12,3,TAU)
 }
 for(let k=0;k<12;k++){
   let a=k*TAU/12;const pod=group(base);pod.rotation.z=a;
   box(pod,material,47.68,.22,0,3.66,3.2,24.771);
   box(pod,white,46.1,0,0,1.83,2.53,19.9);
   box(pod,nav,45.1,0,.1,.47,.566,14.75)
   box(pod,frozen,46.84,0,12.571,.71,1.76,.39)
   if(k%3===0)box(pod,material,119.,0,0,140,6.21,13.)
 }
 flatMerge(base)
 return fill(7,j=>{
  let o=base.clone(),s=394+j*184
  parent.add(o);o.position.copy(center(1,s));o.quaternion.copy(basis(1,s));o.rotateZ(.27*j+.14)
  return {o,s}
 })
}
export function createDebris(scene){
 const root=group(scene),rand=rng(614341)
 const d=new T.Object3D(),mat=stoneMaterial(false),ice=stoneMaterial(true);
 const pool=fill(6,k=>{
  const count=[730,520,212,131,80,65][k],
        geo=stone(k*1923+4,[0,1,2,5,7,3][k],k===5);
  const rock=new T.InstancedMesh(geo,k===5?ice:mat,count)
  rock.frustumCulled=false;rock.instanceMatrix.setUsage(T.DynamicDrawUsage);root.add(rock)
  return {rock,count,k,loc:[]}
 })
 const baseMat=stoneMaterial(),pulse=glowing(0xff4e24,3.4)
 const dangers=fill(32,j=>{
   let obj=group(root),b=mesh(obj,stone(712+j*1333,5),baseMat);
   const tag=group(obj)
   for(let k=0;k<4;k++){
    let a=TAU*k/4;let f=torus(tag,pulse,0,0,.18,1.41,.024,7,4,.51);f.rotation.z=a+.485
   }
   flatMerge(tag);
   return {obj,b,tag}
 })
 const station=makeStation(false),harbor=makeStation(true);root.add(station.main,harbor.main);
 const arcades=createArcades(root),migrants=shoal(root)
 let path,sector,backgrounds=[]
 function set(route){
   path=route;sector=route.i;
   mat.color.setHex(route.spec.rock);ice.color.setHex(0x80d6fb);ice.emissive.setHex(0x08192f)
   baseMat.color.setHex(sector===1?0x629aac:0x857567);
   mat.emissive.setHex(sector===2?0x110712:0x020308)
   station.main.position.set(-289,62,-1161);station.main.scale.setScalar(1.67);station.main.rotation.set(.14,.97,.73);
   harbor.main.position.set(324,197,sector===1?-987:-1657);
   if(sector===1)harbor.main.position.set(914,137,-1181);
   harbor.main.scale.setScalar(sector===1?2.62:1.47);harbor.main.rotation.set(-.3,-.55,-.54)
   station.main.visible=sector!==2;harbor.main.visible=sector!==2;
   const r=rng(7171+sector*3001);
   for(const entry of pool){
    const {k,count,rock}=entry;
    const positions=entry.loc=[];
    for(let j=0;j<count;j++){
     let z=r()*(end+1250)-275,ang=r()*TAU;
     let u=k===5?36+r()*115:k===4?47+r()*45:k===3?65+r()*94:91+r()**1.5*698;
     let size=k===5?2.42+r()*6.75:k===4?2.4+r()*5.5:k===3?1.4+r()**2*13:k===2?2+r()**3*23:.56+r()**3*7.44;
     if(sector===2&&k!==4)size*=.71;
     let x=cos(ang)*(u+size),y=sin(ang)*(u+size);
     if(k<3){y*=.19;y+=x*(sector===0?.421:sector===1?-.43:-.18)}
     if(Math.hypot(x,y)<61+size*1.34){x+=(x<0?-1:1)*(56+size)}
     if(sector===1&&k===5)y+=y<0?-13:13;
     if(k===5&&sector!==1){size*=.086;x*=.78}
     let p=coord(sector,z,x,y);let a=r()*TAU,b=r()*TAU,c=r()*TAU;
     const item={p,size,a,b,c,turn:r()-.5,s:z}
     positions.push(item);d.position.copy(p);d.rotation.set(a,b,c);d.scale.setScalar(size);d.updateMatrix();rock.setMatrixAt(j,d.matrix)
    }
    rock.instanceMatrix.needsUpdate=true;rock.visible=k!==5||sector===1
   }
   dangers.forEach((x,j)=>{x.obj.visible=false;let a=path.hazards[j];if(a){x.obj.position.copy(a.pos);x.obj.scale.setScalar(a.r);x.tag.quaternion.copy(basis(sector,a.s))}})
   for(let e of arcades)e.o.visible=sector===1
 }
 function update(t,s){
   migrants.update(sector,t,s)
   station.twirl.rotation.z=.108*t;harbor.twirl.rotation.z=-.151*t;
   for(let {o,s:z} of arcades)o.visible=sector===1&&(z-s)<850&&(z-s)>-112;
   for(const {k,loc,rock} of pool){
    if(k<2||!rock.visible)continue
    let num=0;
    for(const item of loc){
      if(item.s-s<-160||item.s-s>(k===2?1240:825))continue;
      const delta=item.s-s,roll=t*item.turn*(k===2?.21:.63);
      d.position.copy(item.p);d.rotation.set(item.a+roll,item.b+roll*.44,item.c-roll*.73);
      d.scale.setScalar(item.size*clamp(((k===2?1240:825)-delta)/143))
      d.updateMatrix();rock.setMatrixAt(num++,d.matrix)
    }
    rock.count=num;rock.instanceMatrix.needsUpdate=true
   }
   for(let j=0;j<path.hazards.length;j++){
    const a=path.hazards[j],d=dangers[j]
    d.obj.visible=a.s-s<420&&a.s-s>-52
    if(d.obj.visible){
     d.b.rotation.set(t*.29+a.twist*3,t*a.twist,t*.27+j);
     d.tag.rotation.z=t*.64+a.twist*11;d.tag.visible=a.s-s<217
     d.obj.scale.setScalar(a.r*clamp((420-a.s+s)/74))
    }
   }
 }
 return {root,set,update}
}

