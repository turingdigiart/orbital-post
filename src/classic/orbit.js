/* Gravity Post · all coordinates and times are in game units.
   A point-sized courier flies through the fixed fields of circular planets.
   Previews, flight and route search all use the same velocity-Verlet equations.
   A shorter step is used for checking the best candidates. */
const W=1200,H=540, DT=1/120, LIMIT=12;
const AMIN=-72,AMAX=78,VMIN=88,VMAX=324;
const rad=Math.PI/180,clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const body=(x,y,r,mu,kind,ring=0,tilt=-.27)=>({x,y,r,mu:mu*1e6,kind,ring,tilt});
function route(name,sx,sy,gx,gy,gr,planets,a,v,mark=null) {
  return {name,start:{x:sx,y:sy},goal:{x:gx,y:gy,r:gr},planets,a,v,mark};
}
const routes=[
  route("落日来信",132,365,1060,248,32,[body(590,297,115,4.8,0,1.99,-.285)],36,194),
  route("蓝潮汐",137,205,1060,365,28,[body(542,252,100,5.1,1),body(824,123,45,1.75,2)],-27,172),
  route("双星之间",130,392,1064,123,26,[body(472,201,90,4,3),body(723,375,84,3.9,1,1.66,.33)],9,237,{x:587,y:288,r:34}),
  route("长夜灯塔",116,357,1063,217,25,[body(469,360,79,3.9,2),body(775,155,76,3.8,5,1.72,-.42),body(905,415,50,1.9,3)],29,198,{x:420,y:199,r:26}),
  route("远岸拾光",133,264,1058,292,26,[body(417,187,84,4.5,1),body(690,330,106,5.3,0,1.64,-.38),body(930,111,47,2.5,4)],-21,254,{x:800,y:56,r:26}),
  route("宇宙回信",350,385,350,155,29,[body(646,270,103,7.3,4,1.55,.24)],-54,135,{x:822,y:270,r:34})
];
function simulate(m,a,v,h=DT,record=false) {
  const ps=m.planets,g=m.goal,k=m.mark;
  let x=m.start.x,y=m.start.y,vx=v*Math.cos(a*rad),vy=-v*Math.sin(a*rad);
  let ax=0,ay=0,hit=-1,min2=1e9,mdx=0,mdy=0,tm=0,far=0,near=1e9,mi=1e9,
      minStamp=k?1e9:0,stamp=k?-1:0,tt=0,used=0,peak=v,entry=-1,kind='time',side=0;
  const pts=record?[{x,y,v,t:0}]:null;
  const steps=Math.round(LIMIT/h);
  for(let n=0;n<=steps;n++) {
    if(n) {
      x+=h*(vx+.5*h*ax);y+=h*(vy+.5*h*ay);
      vx+=.5*h*ax;vy+=.5*h*ay;
    }
    tt=n*h;ax=0;ay=0;
    for(let j=0;j<ps.length;j++) {
      const p=ps[j],dx=p.x-x,dy=p.y-y,dd=dx*dx+dy*dy,d=Math.sqrt(dd);
      if(d<=p.r){hit=j;break;}
      near=Math.min(near,d-p.r);
      const q=p.mu/(d*dd);ax+=q*dx;ay+=q*dy;
    }
    if(n){vx+=.5*h*ax;vy+=.5*h*ay;}
    if(record&&n){const speed=Math.sqrt(vx*vx+vy*vy);peak=Math.max(peak,speed);pts.push({x,y,t:tt,v:speed});}
    if(hit!==-1) {kind='crash';break;}
    if(x<0||x>W||y<0||y>H) {kind='out';break;}
    if(k) {
      const f=(x-k.x)**2+(y-k.y)**2;
      if(f<minStamp)minStamp=f;
      if(stamp<0&&f<=k.r*k.r)stamp=tt;
    }
    const dx=x-g.x,dy=y-g.y,d2=dx*dx+dy*dy;
    if(d2<min2) {min2=d2;mdx=dx;mdy=dy;tm=tt;side=dx*vy-dy*vx;}
    if(d2<=g.r*g.r&&stamp>=0&&entry<0)entry=tt;
    if(entry>=0&&(d2>mi||d2<.12)){kind='arrive';break;}
    if(entry>=0)mi=d2;
    far=Math.max(far,Math.abs((y-m.start.y)*(g.x-m.start.x)-(x-m.start.x)*(g.y-m.start.y)));
  }
  if(entry>=0)kind='arrive';
  if(kind!=='arrive'&&k&&stamp<0&&min2<=g.r*g.r)kind='skip';
  return {a,v,pts,kind,t:tt,entry,x,y,near,hit,d:Math.sqrt(min2),mdx,mdy,tm,side,stamp,
    ds:Math.sqrt(minStamp),peak,bend:far/dist(m.start,g)};
}
function score(r,m,variant=0) {
  const g=m.goal.r,s=m.mark?m.mark.r:1;
  let miss=Math.max(0,r.d-g*.25)+Math.max(0,r.ds-s*.52)*1.35;
  if(r.kind==='arrive')miss-=110;
  if(r.kind==='crash')miss+=14;
  let cost=Math.abs(r.v-186)*.095+Math.max(0,18-r.near)*.85+
      Math.max(0,r.t-6)*4+Math.max(0,120-r.bend)*.08+Math.max(0,Math.abs(r.a)-55)*.2;
  if(variant===1)cost=r.v*.26+Math.max(0,9-r.near);
  if(variant===2)cost=r.t*15+Math.max(0,15-r.near);
  if(variant===3)cost=-Math.min(r.bend,385)*.09+Math.max(0,5-r.near);
  return miss+.24*r.d+.13*r.ds+cost;
}
/* Coarse sweep, diverse low-error seeds, then quantised local refinement.
   There are no stored solution angles. Each run consumes the current map. */
function* search(m,variant=0,last=null) {
  const visited=new Set(),pool=[],good=[];let count=0,best=null;
  function attempt(a,v,h){
    a=Math.round(a*10)/10;v=Math.round(v);
    if(a<AMIN||a>AMAX||v<VMIN||v>VMAX)return;
    const key=(Math.round(a*10)+800)*1000+v+(h===DT?2e6:0);
    if(visited.has(key))return;
    visited.add(key);
    const r=simulate(m,a,v,h);count++;
    r.score=score(r,m,variant);
    if(last&&Math.abs(a-last.a)<6&&Math.abs(v-last.v)<30)r.score+=26;
    pool.push(r);if(!best||r.score<best.score)best=r;
    if(r.kind==='arrive'&&h===DT)good.push(r);
  }
  for(let i=0;i<=26;i++){
    let v=VMIN+Math.round((VMAX-VMIN)*i/26);
    for(let a=AMIN;a<=AMAX;a+=2)attempt(a,v,1/34);
    if(i%4===2)yield {count,best};
  }
  function seeds(n,delta){
    const selected=[];pool.sort((l,r)=>l.score-r.score);
    for(let j=0;j<pool.length&&selected.length<n;j++) {
      const r=pool[j];
      if(selected.every(q=>Math.abs(q.a-r.a)+Math.abs(q.v-r.v)*.19>delta))selected.push(r);
    }
    return selected;
  }
  for(const [n,delta,da,dv,h] of [[26,4,.6,3,1/55],[18,1.45,.2,1,1/90],[16,.6,.1,1,DT]]){
    const batch=seeds(n,delta);
    for(let j=0;j<batch.length;j++){
      let r=batch[j];
      for(let i=-3;i<=3;i++)for(let b=-2;b<=2;b++)attempt(r.a+i*da,r.v+b*dv,h);
      if(j===Math.floor(batch.length/2))yield {count,best};
    }
  }
  for(const r of seeds(90,.1))attempt(r.a,r.v,DT);
  if(!good.length) {
    for(let v=VMIN+2;v<=VMAX;v+=5){
      for(let a=AMIN+1;a<AMAX;a+=2)attempt(a,v,1/45);
      if(v%30===0)yield {count,best};
    }
    for(const r of seeds(46,1.4)){
      for(let i=-7;i<=7;i++)for(let b=-2;b<=2;b++)attempt(r.a+i*.2,r.v+b,DT);
    }
  }
  good.sort((l,r)=>l.score-r.score);
  const chosen=good[0];
  return {count,solution:chosen?simulate(m,chosen.a,chosen.v,DT,true):null,best};
}
if(typeof module!=='undefined')module.exports={routes,simulate,score,search,DT};
