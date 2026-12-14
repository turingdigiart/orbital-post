'use strict'
const assert=require('node:assert/strict'),{routes,simulate,search,DT}=require('../src/classic/orbit.js');
function rk4(m,deg,speed){
 const dt=1/1920,g=m.goal,k=m.mark;
 let x=m.start.x,y=m.start.y,vx=speed*Math.cos(-deg*Math.PI/180),vy=speed*Math.sin(-deg*Math.PI/180);
 let nearest=Infinity,closestT=-1,dK=Infinity,got=!k,hit=false,state='time';
 let E0,err=0;
 function a(x,y){
   let xx=0,yy=0;
   for(let planet of m.planets){
     const dx=planet.x-x,dy=planet.y-y,r=Math.hypot(dx,dy);
     xx+=dx*planet.mu/r**3; yy+=dy*planet.mu/r**3;
   }
   return [xx,yy]
 }
 for(let i=0;i<23040;i++){
   if(x>1200||x<0||y>540||y<0){state='out';break;}
   if(m.planets.some(b=>Math.hypot(x-b.x,y-b.y)<=b.r)){state='crash';break}
   const D=Math.hypot(x-g.x,y-g.y);
   const E=.5*(vx*vx+vy*vy)-m.planets.reduce((s,b)=>s+b.mu/Math.hypot(x-b.x,y-b.y),0);
   if(i===0)E0=E;
   err=Math.max(err,Math.abs(E-E0));
   if(D<nearest){nearest=D;closestT=i*dt}
   if(k){
    dK=Math.min(dK,Math.hypot(x-k.x,y-k.y));
    if(dK<=k.r)got=true
   }
   if(got&&D<=g.r)hit=true;
   if(hit&&D>nearest+.001){state='arrive';break}
   let [ax1,ay1]=a(x,y),[ax2,ay2]=a(x+vx*dt/2,y+vy*dt/2);
   let vx2=vx+ax1*dt/2,vy2=vy+ay1*dt/2;
   let [ax3,ay3]=a(x+vx2*dt/2,y+vy2*dt/2);
   let vx3=vx+ax2*dt/2,vy3=vy+ay2*dt/2;
   let [ax4,ay4]=a(x+vx3*dt,y+vy3*dt);
   let vx4=vx+ax3*dt,vy4=vy+ay3*dt;
   x+=(vx+2*vx2+2*vx3+vx4)*dt/6;y+=(vy+2*vy2+2*vy3+vy4)*dt/6;
   vx+=(ax1+2*ax2+2*ax3+ax4)*dt/6;vy+=(ay1+2*ay2+2*ay3+ay4)*dt/6;
 }
 return {state,nearest,dK,closestT,err}
}
function solve(m,variant=0,last=null){const it=search(m,variant,last);let step;do{step=it.next()}while(!step.done);return step.value}
const summary=[];
function check(m,a,v){
 const engine=simulate(m,a,v,DT,true),gold=rk4(m,a,v);
 const {state,nearest,dK,closestT}=gold;
 assert.equal(engine.kind,state);
 assert.ok(Math.abs(engine.d-nearest)<1.5);
 if(state==='arrive'){
   assert.ok(engine.d<=m.goal.r);
   if(m.mark){assert.ok(dK<m.mark.r);assert.ok(engine.stamp<engine.entry)}
   assert.ok(Math.abs(engine.t-closestT)<.020)
 }
 summary.push({route:m.name,a,v,verdict:state,gameT:engine.t.toFixed(3),gameD:engine.d.toFixed(4),indD:nearest.toFixed(4),margin:(m.goal.r-nearest).toFixed(4),indT:closestT.toFixed(3)});
}
check(routes[0],38.5,194);check(routes[0],38.6,194);
for(let m of routes){
 let result=solve(m);assert.ok(result.solution);check(m,result.solution.a,result.solution.v);
}
for(const xy of [[481,215],[720,390],[651,227],[481,348],[637,313]]){
 let m=structuredClone(routes[0]);m.planets[0].x=xy[0];m.planets[0].y=xy[1];m.name=xy.join(',');
 let r=solve(m);assert.ok(r.solution);check(m,r.solution.a,r.solution.v);
}
console.table(summary);
let seq=149;function random(){seq=(Math.imul(seq,1664525)+1013904223)>>>0;return seq/4294967296}
const stats=[];
for(let i=0;i<routes.length;i++){
 let n=0,found=0;
 while(n<13){
  let m=structuredClone(routes[i]);let b=m.planets[Math.floor(random()*m.planets.length)];
  b.x=Math.round(b.x+(random()-.5)*215);b.y=Math.round(b.y+(random()-.5)*170);
  const collides=[m.goal,{...m.start,r:50},...m.planets.filter(o=>o!==b),...(m.mark?[m.mark]:[])].some(o=>Math.hypot(b.x-o.x,b.y-o.y)<b.r+o.r+12);
  if(b.y<b.r+12||b.y>540-b.r-12||collides)continue;
  n++;
  const r=solve(m);
  if(!r.solution)continue;
  let s=r.solution;
  assert.equal(simulate(m,s.a,s.v,DT).kind,'arrive');
  const highRes=rk4(m,s.a,s.v);
  assert.equal(highRes.state,'arrive','route '+i+' failed on '+b.x+','+b.y);
  found++;
 }
 stats.push({route:routes[i].name,found,tests:n});
}
console.table(stats);
