function draw(now){
 if(!ready||!flight||frame.w<=0)return;
 const {s,ratio,w,h,turn}=frame,small=Math.min(w,h)<410,co=ctx;
 const clock=pref.matches?0:now/1000;
 co.setTransform(ratio,0,0,ratio,0,0);co.clearRect(0,0,w,h);stars(co,clock);
 const q=flight.pts,total=q.length-1,isFlying=(mode==='fly'||mode==='hold'),active=isFlying||mode==='landed',
       finish=mode==='landed',good=flight.kind==='arrive',k=map.mark,stamped=k&&active&&flight.stamp>=0&&travel>=flight.stamp;
 const enlarge=clamp(1/s**.72,1,1.74),lineUnit=clamp(1/s**.9,.9,2.25);
 co.save();worldView(co);co.lineCap='round';co.lineJoin='round';
 if(grab?.mode==='body'){
   co.save();co.strokeStyle='#afd8eb3b';co.lineWidth=lineUnit;co.setLineDash([4,8]);
   co.strokeRect(0,0,W,H);co.restore();
 }
 for(let b of map.planets){
  if(hover===b||grab?.p===b) {
   co.save();co.setLineDash([4,6]);ring(co,b.x,b.y,b.r+10,'#fff2c28f',1.4*lineUnit);co.restore();
  }
  planetImage(co,b,turn);
  if(hover===b||grab?.p===b) {
    co.save();co.translate(b.x,b.y);const size=15*enlarge;
    dot(co,0,0,1.4*size,'#0a172ba1');
    for(let i=0;i<4;i++){co.rotate(TAU/4);path(co,[0,0,0,size,-.3*size,.72*size,0,size,.3*size,.72*size],null,cream,1.8*lineUnit,false)}
    co.restore();
  }
 }
 if(mode==='scan'){
   for(let i=0;i<sweeps.length;i++){
     let p=sweeps[i];trail(co,p,0,p.length-1,'rgba(145,234,248,'+(.025+.24*(i/sweeps.length)**3)+')',1.5*lineUnit,null,0,4);
   }
 }
 let at=active?clamp(Math.floor(travel/DT),0,total):0;
 if(mode!=='scan'&&at<total){
   const col=good?mint:'#fff1cd';
   trail(co,q,at,total,'#08172c88',3.1*lineUnit,[4*lineUnit,9*lineUnit],-clock*9);
   trail(co,q,at,total,col,2.1*lineUnit,[4*lineUnit,9*lineUnit],-clock*9);
   if(!active&&flight.kind==='crash'){
     const end=q[total],d=8*enlarge;
     dot(co,end.x,end.y,14*enlarge,'#6d1808c4');
     path(co,[end.x-d,end.y-d,end.x+d,end.y+d],null,'#ffb18c',2*lineUnit,false);
     path(co,[end.x+d,end.y-d,end.x-d,end.y+d],null,'#ffb18c',2*lineUnit,false);
   }
 }
 if(active){
   trail(co,q,0,at,'#ff813a24',8*lineUnit,null);
   trail(co,q,0,at,'#ffae5b',2.1*lineUnit,null);
   const start=Math.max(0,at-52),leg=at-start;
   for(let i=0;i<leg;i+=4)trail(co,q,start+i,Math.min(at,start+i+4),'rgba(255,242,182,'+(i/leg)**2+')',(2+4*i/leg)*lineUnit,null,0,1);
   dot(co,map.start.x,map.start.y,5*lineUnit,cream);ring(co,map.start.x,map.start.y,11*lineUnit,'#ffd0849f',2*lineUnit);
 }
 if(k)postmark(co,k,clock,stamped);
 portal(co,map.goal,clock,true,finish&&good,turn);
 if(!active){
   vector(co,clock,enlarge);
 }else if(!finish){
   const p=q[at],p1=q[Math.min(at+1,total)],d=travel/DT-at,p0=q[Math.max(0,at-1)];
   ship(co,p.x+d*(p1.x-p.x),p.y+d*(p1.y-p.y),Math.atan2(p1.y-p0.y,p1.x-p0.x),enlarge*.91,clock,true);
 }else if(!pref.matches)burst(co,good?map.goal:q[total],(now-endAt)/1000,good);
 co.restore();
 if(!active&&mode!=='scan'&&h>270){
  const ls=clamp(s*13,11,16),a=screenFor(map.start),b=screenFor(map.goal);
  let dv=41*(1+(enlarge-1)*.7)*s+ls*1.02;
  let dy=turn?dv:Math.sin(-angle*rad)>.39?-dv:dv;
  if(a.x<frame.title.x+24&&a.y+dy<frame.title.y+23)dy=dv;
  const leftShift=dy>0&&!turn&&angle<-40?ls*1.48:0;
  if(a.y+dy<h-32&&a.y+dy>18)label(co,Math.max(40,a.x-leftShift),a.y+dy,grab?.mode==='aim'?angle.toFixed(1)+'°  /  '+speed:'拖动瞄准','#ffe3b6',ls);
  const by=b.y+(turn?-1:1)*(map.goal.r*1.51*s+ls*1.05);
  if(by<h-18&&index!==5&&(!turn||by>frame.title.y+14))label(co,b.x,by,'收信环',mint,ls);
  if(k&&!small&&k.y>92&&index!==2){
    let v=screenFor(k);
    if(!turn)label(co,v.x,v.y-(k.r+24)*s,'邮戳','#ffd681',ls-1);
  }
 }
}
let lastFrame=0;
function animate(now){
 if(ready&&!document.hidden&&!document.querySelector('dialog[open]')){
   if(mode==='fly')advance(now);
   if(classicSound.enabled){
    const point=mode==='fly'?flight.pts[Math.min(Math.floor(travel/DT),flight.pts.length-1)]:null;
    const x=point?clamp(point.x/W*2-1,-1,1):0;
    const near=point?1-clamp(Math.min(...map.planets.map(p=>dist(point,p)-p.r))/170,0,1):0;
    classicSound.frame({mode,index,travel,x,near,speed:point?point.v:speed});
   }
   const live=mode==='fly'||mode==='scan'||grab||mode==='landed'&&now<endAt+1400;
   if(live||dirty||(!pref.matches&&now-lastFrame>1000/28)){draw(now);lastFrame=now;dirty=false;}
 }
 requestAnimationFrame(animate);
}
