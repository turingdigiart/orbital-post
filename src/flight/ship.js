import {T,V,Q,PI,TAU,rng,fill,group,mesh,metal,basic,glowing,col,wing,loft,box,tube,torus,beam,canvasMap,labelPlane,flatMerge,flare,shader,noiseFn,noise,clamp,mix,sin,cos} from './lib.js'
function insignia(text,small,accent='#fc5823'){
 return canvasMap(512,216,(c,w,h)=>{
  c.save();c.fillStyle='#122532';c.font='900 italic 139px Bahnschrift,Arial';c.fillText(text,14,138,397);
  c.fillStyle=accent;c.fillRect(15,156,459,6);
  c.fillStyle='#142d42';c.font='bold 32px Bahnschrift,Arial';c.fillText(small,18,202,459);c.restore()
 })
}
const numbers=insignia('07','ORBITAL   /   POST'),brand=insignia('OP','EXPRESS      07')
const caution=canvasMap(512,92,c=>{
 c.fillStyle='#ffd074';c.fillRect(0,0,512,92);c.fillStyle='#222732';
 for(let i=-40;i<580;i+=56){c.beginPath();c.moveTo(i,0);c.lineTo(i+30,0);c.lineTo(i-14,92);c.lineTo(i-44,92);c.fill()}
})
const air=canvasMap(512,112,c=>{
 for(let i=-50;i<600;i+=50){c.fillStyle=i%100?'#ef4923':'#1d4258';c.beginPath();c.moveTo(i,0);c.lineTo(i+31,0);c.lineTo(i-23,112);c.lineTo(i-54,112);c.fill()}
})
export function makeShip(parent){
 const root=group(parent),staticBody=group(root),pulses=[],wings=[],engines=[],fins=[],lights=[];
 const ivory=metal(0xd6d8cf,.49,.37),snow=metal(0xe8e4d5,.54,.3),ice=metal(0xa8b5bb,.56,.43);
 const coral=metal(0xff4c12,.3,.32),edge=metal(0xff982c,.38,.55),copper=metal(0x9f471e,.49,.75);
 const trim=metal(0x405468,.34,.83),dark=metal(0x101d2c,.48,.73),rubber=metal(0x070e16,.57,.32),silver=metal(0xa3c1c9,.25,.84);
 const glass=metal(0x0d3351,.115,.88,{emissive:0x082334,emissiveIntensity:.47});
 const iceLit=glowing(0x78eeff,4.2),cyan=glowing(0x15baff,2.9),white=glowing(0xfff8d5,4.1),hot=glowing(0xff4d1c,3.3);
 const frame=staticBody;
 // Central double-keel pressure hull with stepped ceramic armour.
 loft(frame,dark,[[-4.52,-.06,.11,.075],[-3.25,-.06,.45,.27],[-1.39,0,.81,.43],[.8,-.03,.99,.54],[2.21,-.15,.7,.42],[2.57,-.16,.5,.27]]);
 loft(frame,ice,[[-4.57,-.12,.1,.055],[-3.24,-.18,.45,.16],[-1,-.28,.71,.25],[1.4,-.36,.65,.24],[2.19,-.31,.44,.2]]);
 loft(frame,snow,[[-4.55,-.035,.088,.06],[-3.23,.054,.444,.194],[-2.35,.13,.59,.247],[-1.52,.17,.72,.31]]);
 loft(frame,coral,[[-4.59,-.023,.098,.072],[-4.08,.01,.257,.13],[-3.71,.033,.34,.161]]);
 loft(frame,coral,[[-3.26,.236,.052,.016],[-2.29,.36,.115,.031],[-1.8,.45,.157,.025]]);
 loft(frame,ivory,[[-1.47,.13,.73,.32],[-.72,.14,.855,.416],[.61,.18,.795,.35],[1.74,.1,.59,.39]]);
 loft(frame,trim,[[-2.62,.319,.207,.067],[-1.77,.439,.449,.262],[-.64,.48,.517,.41],[-.08,.48,.48,.298],[.25,.47,.377,.08]]);
 loft(frame,glass,[[-2.58,.342,.18,.047],[-1.74,.475,.408,.231],[-.64,.5,.47,.429],[-.13,.49,.442,.294],[.17,.49,.35,.072]],
 [[-.42,1],[-.84,.69],[-1,.18],[-1,-.42],[-.62,-.78],[.62,-.78],[1,-.42],[1,.18],[.84,.69],[.42,1]]);
 loft(frame,coral,[[-.155,.522,.441,.29],[.16,.52,.473,.198],[.67,.516,.43,.121]]);
 for(let z of [-1.74,-.64]){
   let w=z< -1?.416:.481,h=z< -1?.713:.936;
   for(let s of [-1,1]){
     beam(frame,trim,V(0,h,z),V(s*w*.5,h-.01,z),.024);
     beam(frame,trim,V(s*w*.5,h-.01,z),V(s*w,.508,z+.07),.023)
   }
 }
 // Top-mounted mail capsule, rear status lenses and serial number.
 loft(frame,rubber,[[.37,.51,.415,.113],[1.91,.404,.44,.181],[2.36,.25,.416,.12]]);
 loft(frame,coral,[[.44,.536,.371,.12],[1.67,.49,.386,.13],[2.14,.397,.343,.145]]);
 loft(frame,snow,[[1.58,.488,.391,.141],[1.91,.415,.388,.178],[2.27,.322,.344,.151]]);
 labelPlane(frame,air,.605,.11,0,.64,1.645,-PI/2+.079);
 labelPlane(frame,brand,.551,.245,0,.655,.99,-PI/2+.039);
 for(let j=0;j<7;j++){
   let x=(j-3)*.092;box(frame,j===3?white:hot,x,.34,2.277,.055,.078,.026)
 }
 for(let z of [2.28,2.34,2.41])box(frame,trim,0,.07,z,.67,.136,.044);
 for(let s of [-1,1]){
  // Intake trunks and articulated double-delta wing roots.
  const mirror=list=>list.map(([x,z])=>[x*s,z]);
  wing(frame,dark,mirror([[.28,-3.18],[.64,-2.27],[1.6,-.64],[1.79,2.21],[.64,1.94],[.48,.71]]),-.08,.405,.04)
  wing(frame,ivory,mirror([[.31,-3.24],[.537,-2.82],[1.316,-1.091],[1.04,-.51],[.603,-.919],[.42,-1.83]]),.148,.14,.026)
  wing(frame,coral,mirror([[.47,-2.806],[.573,-2.679],[1.27,-1.086],[1.14,-1.11]]),.229,.02,.005)
  const x=s*1.122;
  loft(frame,trim,[[-1.969,-.112,.167,.154,s*.846],[-1.02,-.114,.419,.369,x],[1.65,-.067,.542,.514,x],[2.07,-.095,.527,.476,x]]);
  loft(frame,rubber,[[-1.973,-.095,.144,.112,s*.846],[-1.66,-.138,.277,.199,s*.939]]);
  loft(frame,ivory,[[-1.54,.1,.265,.118,s*.966],[-.646,.132,.436,.237,x],[.391,.18,.453,.264,x],[.92,.153,.471,.289,x]]);
  loft(frame,coral,[[.949,.151,.471,.29,x],[1.28,.14,.486,.333,x],[1.726,.12,.468,.329,x]]);
  loft(frame,ice,[[1.76,.111,.47,.324,x],[2.012,.046,.465,.304,x]]);
  for(let j=0;j<7;j++)box(frame,j%4?trim:dark,x,.442-j*.006,.755-j*.103,.482,.04,.063,-.061,0,-s*.014)
  box(frame,iceLit,x,.45,.885,.355,.019,.03);
  for(let z of [-.43,-.68,-.93]){
    box(frame,trim,x+s*.305,.298+(z+.6)*.14,z,.124,.06,.123,-.18,-s*.3,0)
  }
  for(let j=0;j<4;j++){
   let ox=s*(.65+j*.081);
   box(frame,j%2?silver:copper,ox,.27,1.273,.047,.116,1.055)
  }
  wing(frame,trim,mirror([[1.27,-.772],[2.05,.156],[2.351,1.34],[1.68,1.91],[1.18,1.14]]),-.058,.286);
  box(frame,dark,s*1.684,.139,.812,.208,.188,1.79);
  for(let j=0;j<6;j++)box(frame,j===2?white:ice,s*1.683,.216,.196+j*.22,.196,.054,.128)
  // The panels hinge around their longitudinal axes during banking and warp.
  const g=group(root,s*1.538,-.055,.042);
  const shape=a=>a.map(([x,z])=>[x*s,z]);
  wing(g,dark,shape([[-.32,-.968],[.199,-.844],[3.092,1.371],[3.616,2.499],[3.532,2.731],[2.418,2.213],[.15,1.52],[-.28,.982]]),-.031,.179,.023,.032);
  wing(g,silver,shape([[.039,-.87],[.211,-.802],[3.063,1.411],[3.357,2.076],[2.547,1.71],[.053,.129]]),.035,.117,.019,.035);
  wing(g,snow,shape([[.086,-.76],[.634,-.387],[2.862,1.36],[3.045,1.816],[.388,.394],[.059,.017]]),.112,.057,.012,.033);
  wing(g,coral,shape([[.52,-.432],[.86,-.186],[2.918,1.385],[3.056,1.661],[2.958,1.593],[1.402,.568]]),.153,.023,.007,.034);
  wing(g,ivory,shape([[.12,.118],[2.078,1.332],[2.22,1.779],[.195,1.16]]),.089,.116,.018,.032)
  wing(g,ice,shape([[.253,1.219],[1.793,1.667],[2.087,2.023],[.213,1.484]]),.075,.083,.012,.032)
  wing(g,coral,shape([[2.199,1.417],[3.117,1.861],[3.49,2.54],[2.295,1.903]]),.118,.071,.014,.032);
  wing(g,snow,shape([[2.27,1.51],[2.421,1.578],[2.588,2.014],[2.396,1.936]]),.164,.026,.01,.032);
  wing(g,coral,shape([[.214,.335],[.55,.55],[.694,1.278],[.389,1.201]]),.154,.037,.008,.032)
  const panel=labelPlane(g,s===-1?numbers:brand,.714,.338,s*1.114,.202,1.143,-PI/2,0,s*-.412);
  panel.rotateY(s*.03);
  for(let j=0;j<8;j++){
    const a=.259+j*.182;
    box(g,j===1||j===6?cyan:trim,s*a,.079+.034*a,1.563+.256*a,.142,.084,.138,.1,-s*.235,0);
    box(g,j%2?dark:trim,s*(a+.245),.17+.034*a,.56+.615*a,.034,.02,.119,0,s*.332,0)
  }
  const wingtip=group(g,s*3.033,.093,1.777);
  loft(wingtip,trim,[[-.563,.054,.049,.052],[-.304,.047,.132,.164],[.638,.046,.169,.203],[.87,.033,.119,.121]]);
  loft(wingtip,coral,[[-.245,.153,.086,.097],[.578,.148,.138,.136],[.803,.13,.09,.073]]);
  box(wingtip,s<0?hot:iceLit,s*.142,.069,.34,.065,.119,.348);
  box(wingtip,iceLit,0,.046,.882,.18,.104,.058);
  let lamp=flare(root,s===-1?0xff3812:0x39eeff,.85,V(s*4.64,.146,2.222),.85);
  lights.push(lamp);
  flatMerge(g);wings.push({g,s});
  // Canted vertical stabilisers with cutout trailing sections.
  const fin=group(root,s*1.423,.337,.44);
  let spine=group(fin);spine.rotation.z=s*PI/2;
  wing(spine,trim,shape([[0,-.309],[.25,-.105],[1.09,1.3],[1.07,1.75],[.68,1.564],[.18,1.451],[0,1.163]]),0,.14,.019);
  wing(spine,ivory,shape([[.084,-.135],[.36,.238],[1.048,1.32],[1.024,1.668],[.708,1.486],[.186,1.301]]),0,.168,.014)
  wing(spine,coral,shape([[.667,.853],[1.067,1.283],[1.045,1.684],[.678,1.49]]),0,.185,.009);
  wing(spine,iceLit,shape([[.96,1.131],[1.071,1.277],[1.072,1.352],[.961,1.24]]),0,.194,.006)
  flatMerge(fin);fins.push({g:fin,s});
  // Stacked ceramic turbofan shrouds, recessed magnetic nozzles.
  const eng=group(frame,x,-.087,2.049);
  tube(eng,rubber,0,0,.186,.555,.505,.774,28)
  for(let j=0;j<5;j++)tube(eng,[trim,copper,silver,rubber,trim][j],0,0,-.098+j*.113,.588-j*.014,.59-j*.014,.075,32)
  tube(eng,trim,0,0,.464,.484,.529,.281,32)
  for(let j=0;j<18;j++){
    let a=TAU*j/18;box(eng,j%3?dark:ice,cos(a)*.493,sin(a)*.493,.458,.076,.132,.338,0,0,a)
  }
  torus(eng,silver,0,0,.613,.47,.027,36);
  torus(eng,cyan,0,0,.627,.433,.028,36);
  tube(eng,rubber,0,0,.611,.399,.438,.022,32);
  torus(eng,iceLit,0,0,.632,.351,.033,36);
  tube(eng,cyan,0,0,.633,.302,.307,.026,32);
  tube(eng,white,0,0,.65,.177,.203,.025,32);
  for(let j=0;j<10;j++){
    let a=TAU*j/10;box(eng,cyan,cos(a)*.418,sin(a)*.418,.665,.111,.041,.056,0,0,a)
  }
  engines.push(V(x,-.088,2.692));
  tube(frame,trim,s*.469,-.303,2.248,.164,.202,.51);
  tube(frame,hot,s*.469,-.303,2.511,.142,.137,.037);
  box(frame,white,s*.725,.146,-1.697,.162,.09,.173);
  const beacon=flare(root,0x75dfff,.99,V(s*.731,.176,-1.787),.4);pulses.push(beacon)
 }
 flatMerge(frame);
 // Translucent turbulent exhaust volumes, heat-core layers and corona.
 const thrusters=[];
 for(const e of engines){
   const mount=group(root,e.x,e.y,e.z);
   const flameShader=shader(
    `varying vec2 vUv;varying vec3 vNorm;uniform float t;
     void main(){vec3 p=position;vUv=uv;vNorm=normal;
       float w=uv.y;float q=1.-.3*w-.63*w*w;
       p.xz*=q*(1.+.064*sin(14.*w-t*28.)+.02*cos(32.*w-t*7.));
       p.x+=sin(25.*w-t*21.)*.065*w*w;
       gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
     }`,
    `varying vec2 vUv; varying vec3 vNorm; uniform float t;uniform float hot;`+noiseFn+`
      void main(){
        float d=vUv.y;float f=texture2D(noiseTex,vec2(vUv.x*.06,d*.04-t*.017)).r;
        float pulse=.32*pow(.5+.5*cos(d*27.-t*11.),3.);
        vec3 cold=mix(vec3(.04,1.05,2.8),vec3(.037,.183,1.38),smoothstep(.01,.67,d));
        vec3 boost=mix(vec3(.155,1.76,3.5),vec3(.11,.18,2.54),smoothstep(.16,.73,d));
        vec3 c=mix(cold,boost,hot)+vec3(1.34,1.64,1.23)*exp(-20.*d)+pulse*vec3(.1,.35,.92);
        float alpha=pow(max(0.,1.-d),1.52)*(.32+.27*f+.17*hot);
        gl_FragColor=vec4(c,alpha);
      }`,{noiseTex:noise,t:0,hot:0},{transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide});
   const plume=mesh(mount,new T.CylinderGeometry(.299,.299,1,24,23,true).translate(0,.5,0),flameShader);plume.rotation.x=PI/2;
   let glow=flare(mount,0x24cfff,2.47,V(0,0,.162),1.28),hot=flare(mount,0xeaffff,1.19,V(0,0,.214),1.7)
   let star=flare(mount,0x26acff,1,V(0,0,.188),.72);star.scale.set(3.2,.16,1)
   thrusters.push({plume,glow,hot,star})
 }
 const red=flare(root,0xff451e,.9,V(0,.342,2.328),.88);
 const vertex=wings.map(item=>item.g);
 const port=[V(-4.57,.1,2.57),V(4.57,.1,2.57)]
 return {root,engines,port,wings,paint:[coral,edge],update(t,boost,turn,speed,warp){
   const f=clamp(boost+.85*warp);
   wings.forEach(({g,s})=>{
     g.rotation.z=s*(.008+.185*f+sin(t*2+s)*.012)-turn*.071;
     g.rotation.y=-s*(.035+.325*f);
     g.rotation.x=turn*s*.035;
   })
   fins.forEach(({g,s})=>g.rotation.z=-s*(.444+.55*f+.053*sin(t*2)))
   lights.forEach((s,i)=>{s.material.opacity=.45+.83*Math.pow(.5+.5*sin(t*5.01),21);s.position.y=.154+.612*f;s.position.x=(i?1:-1)*(4.63-.852*f);s.position.z=2.36+.94*f})
   red.material.opacity=.52+.36*sin(t*7.8);pulses.forEach(s=>s.material.opacity=.41+.1*sin(t*13.4))
   thrusters.forEach(({plume,glow,hot,star},j)=>{
     plume.material.uniforms.t.value=t+j*4.2;plume.material.uniforms.hot.value=f;
     plume.scale.y=(1.79+speed*.48+f*3.46)*(.955+.065*sin(t*40+j));glow.scale.setScalar(2.3+f*1.45+.08*sin(t*23));
     star.scale.x=3.02+f*2.2;hot.material.opacity=1.57+.33*sin(t*35+j);
   })
 }}
}
