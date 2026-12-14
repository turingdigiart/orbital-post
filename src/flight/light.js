import {T,V,col,mesh,group,box,PI,TAU,mix,clamp,sin,cos} from './lib.js'
export function makeLights(scene,renderer){
 // High-dynamic-range studio reflections. Bright slivers catch the hull bevels as it banks.
 const gen=new T.PMREMGenerator(renderer),env=new T.Scene()
 env.background=col(0x203658)
 const panel=(hex,lum,x,y,z,w,h)=>{
   let p=mesh(env,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:col(hex).multiplyScalar(lum),side:T.DoubleSide}),x,y,z)
   p.lookAt(0,0,0);return p
 }
 panel(0xbfdcff,.99,0,12,-4,33,16)
 panel(0xffcf92,1.34,-14,6,-12,14,5)
 panel(0x4ec0ff,2.4,12,-1,0,3.6,17)
 panel(0x538ddb,1.25,0,-7,3,21,8)
 panel(0x9fc0cd,.72,0,4,11,12,12)
 for(let j=-1;j<=1;j++)panel(0xdffbff,1.6,-3+j*2.1,7,2,.82,11)
 const target=gen.fromScene(env,.028,.1,80);scene.environment=target.texture;scene.environmentIntensity=.68
 gen.dispose();env.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})
 const hemi=new T.HemisphereLight(0xf2f6ff,0x5986bc,.79),key=new T.DirectionalLight(0xffd4a4,2.5),rim=new T.DirectionalLight(0x8edaff,2.05),back=new T.DirectionalLight(0xc8e5ff,.78)
 key.position.set(6,5,-6);rim.position.set(-4,1,-4);back.position.set(2,3,4)
 key.intensity=1.86;rim.intensity=1.19;back.intensity=.56
 scene.add(hemi,key,rim,back)
 const impulse=new T.PointLight(0x89ffff,0,33,1.9),under=new T.PointLight(0x33c5ff,0,9,2)
 scene.add(impulse,under)
 return {key,rim,hemi,back,impulse,under}
}
