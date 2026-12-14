const TAU=Math.PI*2;
const $=id=>document.getElementById(id);
const cream='#fff5da',mint='#73ffdb',orange='#ff8147';
const field=$('field'),ctx=field.getContext('2d'),pref=matchMedia('(prefers-reduced-motion: reduce)');
const face='"Microsoft YaHei UI","PingFang SC","Noto Sans CJK SC",sans-serif',digits='Bahnschrift,"Arial Narrow",sans-serif';
let frame={w:0,h:0,s:1,cx:0,cy:0,turn:false,ratio:1},sprites=new Map();
function rnd(seed){return ()=>{seed=(seed+0x6D2B79F5)|0;let x=seed;x=Math.imul(x^x>>>15,1|x);x=x+Math.imul(x^x>>>7,61|x)^x;return ((x^x>>>14)>>>0)/4294967296}}
function makeCanvas(w,h=w){let el=document.createElement('canvas');el.width=w;el.height=h;return el}
function path(c,pts,fill,stroke,weight=1,closed=true){
 c.beginPath();for(let i=0;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);if(closed)c.closePath();
 if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.lineWidth=weight;c.strokeStyle=stroke;c.stroke()}
}
function ring(c,x,y,r,col,lw=1,start=0,end=TAU){
 c.beginPath();c.arc(x,y,r,start,end);c.strokeStyle=col;c.lineWidth=lw;c.stroke();
}
function dot(c,x,y,r,col){c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=col;c.fill()}
function glow(c,x,y,r,color,intensity=.25,falloff=.24){
 const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'rgba('+color+','+intensity+')');g.addColorStop(.44,'rgba('+color+','+intensity*falloff+')');g.addColorStop(1,'rgba('+color+',0)');
 c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
}
function spark(c,x,y,r,col){c.beginPath();for(let i=0;i<8;i++){let a=i*TAU/8,v=i%2?.245*r:r;c.lineTo(x+v*Math.cos(a),y+v*Math.sin(a))}c.closePath();c.fillStyle=col;c.fill()}
function fit(){
 const {width:w,height:h}=field.getBoundingClientRect();
 if(!w||!h)return;
 const ratio=Math.min(2.5,devicePixelRatio||1),turn=h>w*1.08;
 let top=turn?Math.min(112,h*.21):10,bottom=turn?49:14;
 if(!turn&&w<800&&h>430)top=65;
 let s=Math.min((w-(turn?22:28))/(turn?H:W),(h-top-bottom)/(turn?W:H));
 let cy=(h+top-bottom)*.5;
 if(!turn&&w>800)cy+=Math.min(h*.04,Math.max(0,(h-H*s)*.23));
 frame={w,h,s,ratio,cx:w/2,cy,turn};
 field.width=Math.round(w*ratio);field.height=Math.round(h*ratio);
 if(ready){arrange();draw(performance.now())}
}
function arrange(){
 if(!map||!frame.w)return;
 const {h,w,s,turn}=frame,stamp=$('stamp'),stage=$('stage').getBoundingClientRect();
 const titleRect=$('titlebox').getBoundingClientRect();
 frame.title={x:titleRect.right-stage.left,y:titleRect.bottom-stage.top};
 stamp.style.visibility='visible';
 stamp.classList.toggle('low',!turn&&index===2);
 const sr=stamp.getBoundingClientRect();
 let blocked=[...map.planets,map.goal].some(b=>{
   const p=screenFor(b),x=p.x+stage.left,y=p.y+stage.top,r=(b.r+22)*s;
   return x>sr.left-r&&x<sr.right+r&&y>sr.top-r&&y<sr.bottom+r;
 });
 if(blocked||(!turn&&h<354))stamp.style.visibility='hidden';
 const onLeft=map.planets.some(b=>{
  const p=screenFor(b);return p.x<frame.title.x+b.r*s&&p.y<frame.title.y+b.r*s;
 });
 $('titlebox').classList.toggle('recede',onLeft);
}
function screenFor(p){
 const f=frame;
 return {x:f.cx+(f.turn?p.y-H/2:p.x-W/2)*f.s,y:f.cy+(f.turn?W/2-p.x:p.y-H/2)*f.s};
}
function toWorld(e){
 const r=field.getBoundingClientRect(),f=frame,x=(e.clientX-r.left-f.cx)/f.s,y=(e.clientY-r.top-f.cy)/f.s;
 return {x:W/2+(f.turn?-y:x),y:H/2+(f.turn?x:y)};
}
function worldView(c,f=frame){
 c.translate(f.cx,f.cy);c.scale(f.s,f.s);if(f.turn)c.rotate(-Math.PI/2);c.translate(-W/2,-H/2);
}
const ringColor=[['255,205,137','253,166,83','255,226,177'],['105,222,228','144,236,221','215,241,209'],[],[],['231,169,221','255,193,161','224,172,245'],['124,192,221','216,241,255','154,193,245']];
function paintRing(c,b,front){
 const rand=rnd(b.kind*345+391),list=ringColor[b.kind],e=b.ring,inner=1.18,tilt=.226;
 c.save();c.rotate(b.tilt);
 c.scale(1,tilt);
 for(let i=0;i<=220;i++){
   let t=i/220,rr=inner+(e-inner)*t,alpha=.12+.4*rand()+.23*Math.sin(t*60)**2;
   if(t<.13)alpha*=t*4.3;
   if((t>.685&&t<.726)||(t>.294&&t<.313)||(t>.909&&t<.951))alpha*=.06;
   if(t>.82)alpha*=.6;
   const color=list[Math.floor(rand()*list.length)];
   const g=c.createLinearGradient(-rr,0,rr,0);
   g.addColorStop(0,'rgba('+color+','+(.9*alpha)+')');
   g.addColorStop(.26,'rgba('+color+','+alpha+')');
   g.addColorStop(.55,'rgba('+color+','+alpha*.81+')');
   g.addColorStop(.70,'rgba('+color+','+alpha*.58+')');
   g.addColorStop(.83,'rgba('+color+','+alpha*.36+')');
   g.addColorStop(1,'rgba('+color+','+alpha*.78+')');
   ring(c,0,0,rr,g,(e-inner)/140,front?0:Math.PI,front?Math.PI:TAU);
 }
 for(const [q,w,al] of [[inner-.041,.006,.38],[inner+.03,.006,.27],[inner+(e-inner)*.662,.013,.83],[e-.04,.006,.7],[e+.044,.006,.72],[e+.125,.0038,.31]]){
  ring(c,0,0,q,'rgba('+list[2]+','+al+')',w,front?0:Math.PI,front?Math.PI:TAU);
 }
 c.restore();
 c.save();c.rotate(b.tilt);
 for(let i=0;i<420;i++){
   let a=rand()*Math.PI+(front?0:Math.PI),k=e-.12+rand()*.35;
   dot(c,Math.cos(a)*k,Math.sin(a)*k*tilt+rand()*.03-.015,.001+rand()**3*.008,'rgba('+list[0]+','+(.15+rand()*.55)+')');
 }
 c.restore();
}
function sprite(b){
 const key=[b.kind,b.ring,b.tilt].join('_');
 if(sprites.has(key))return sprites.get(key);
 const envelope=Math.max(1.62,b.ring+.29),size=b.kind===0?305:b.r>92?245:194;
 const el=makeCanvas(Math.ceil(envelope*size*2),Math.ceil(1.7*size*2)),c=el.getContext('2d');
 c.translate(el.width/2,el.height/2);c.scale(size,size);
 const color=['255,157,69','60,232,255','188,205,232','255,114,93','217,152,248','153,218,255'][b.kind];
 glow(c,-.14,-.14,1.59,color,.44,.66);
 let g=c.createRadialGradient(0,0,.98,0,0,1.18);
 g.addColorStop(0,'rgba('+color+',.43)');g.addColorStop(.28,'rgba('+color+',.12)');g.addColorStop(1,'rgba('+color+',0)');dot(c,0,0,1.18,g);
 if(b.ring)paintRing(c,b,false);
 c.drawImage(art['world'+b.kind],-1.003,-1.003,2.006,2.006);
 if(b.ring)paintRing(c,b,true);
 const info={el,w:el.width/size,h:el.height/size};sprites.set(key,info);return info;
}
function planetImage(c,b,rotate=false){
 const item=sprite(b);c.save();c.translate(b.x,b.y);if(rotate)c.rotate(Math.PI*.5);
 c.drawImage(item.el,-item.w*b.r/2,-item.h*b.r/2,item.w*b.r,item.h*b.r);c.restore();
}
function ship(c,x,y,theta,scale,t=0,flying=false){
 c.save();c.translate(x,y);c.rotate(theta);c.scale(scale,scale);
 c.lineCap='round';c.lineJoin='round';
 const a=flying?1:.37,extra=flying?Math.sin(t*62)*5:Math.sin(t*3)*1.2;
 glow(c,-21,0,28,'255,112,35',flying?.66:.43,.43);
 const flame=c.createLinearGradient(-18,0,-18-50*a-extra,0);
 flame.addColorStop(0,'#fffbdc');flame.addColorStop(.22,'#ffd05c');flame.addColorStop(.54,'#ff7936ef');flame.addColorStop(1,'#ef422300');
 c.beginPath();c.moveTo(-18,-5);c.quadraticCurveTo(-26,-7,-25-48*a-extra,0);c.quadraticCurveTo(-24,7,-18,5);c.closePath();c.fillStyle=flame;c.fill();
 path(c,[-18,-3,-22-23*a-extra,0,-18,3],'#fffbcb');
 path(c,[-21,-5,-10,-7,-10,7,-21,5],'#618399','#092339',1.6);
 path(c,[-15,-5,-21,-16,-10,-14,4,-7,5,0,-9,7,-21,16,-16,4],'#ff6540','#122f43',1.3);
 const bodyColor=c.createLinearGradient(0,-9,0,9);
 bodyColor.addColorStop(0,'#fffce7');bodyColor.addColorStop(.42,'#fff8db');bodyColor.addColorStop(.77,'#d7d9ce');bodyColor.addColorStop(1,'#7e9a9f');
 c.beginPath();c.moveTo(-14,-6.5);c.bezierCurveTo(-2,-10.7,14,-10.6,28,0);c.bezierCurveTo(14,10.6,-2,10.7,-14,6.5);c.closePath();c.fillStyle=bodyColor;c.fill();c.lineWidth=1.2;c.strokeStyle='#102d40';c.stroke();
 c.beginPath();c.moveTo(12,-7.5);c.quadraticCurveTo(23,-5.4,29,0);c.quadraticCurveTo(21,6,12,7.3);c.quadraticCurveTo(14,0,12,-7.5);c.fillStyle='#ff5b36';c.fill();
 dot(c,4,0,5.5,'#102d41');dot(c,4,0,3.9,'#57bfce');dot(c,5,-1.5,1.55,'#dffffb');
 path(c,[-21,0,-14,-2.15,-4,0,-14,2.15],'#e54629','#a73b24',.6);
 c.restore();
}
function envelope(c,x,y,r,color){
 c.save();c.translate(x,y);c.scale(r/17,r/17);c.beginPath();c.roundRect(-16,-10.8,32,21.6,3);c.fillStyle=color;c.fill();
 path(c,[-16,-8,0,2.8,16,-8],null,'#0b5460',2.1,false);
 c.restore();
}
function portal(c,g,clock,rich=true,done=false,turn=false){
 const {x,y,r}=g;c.save();c.translate(x,y);
 const u=rich?1.1:1,step=clock*.36,tone=done?cream:mint;
 const fade=.5+.5*Math.cos(clock*2.7);
 c.globalCompositeOperation='lighter';glow(c,0,0,r*(rich?3.3:2.2),'38,252,205',.44+.12*fade,.39);
 c.globalCompositeOperation='source-over';
 dot(c,0,0,r*.96,'rgba(7,52,63,.79)');
 ring(c,0,0,r,tone,2.4*u);ring(c,0,0,r*.83,'#96ffea70',.9);
 ring(c,0,0,r*1.26,'#a9ffed60',1);
 for(let i=0;i<4;i++){
  const a=step+i*Math.PI*.5;ring(c,0,0,r*1.26,tone,2.65,a,a+.6);
  if(rich)ring(c,0,0,r*1.49,'#66e7cf9c',1,a+1,a+1.18);
  dot(c,Math.cos(a+.62)*r*1.26,Math.sin(a+.62)*r*1.26,1.7,tone);
 }
 if(rich)ring(c,0,0,r*(1.44+.21*fade),'rgba(153,255,221,'+(.28*(1-fade))+')',1.3);
 if(turn)c.rotate(Math.PI/2);
 if(done)path(c,[-12,0,-3,9,14,-10],null,cream,4,false);
 else envelope(c,0,0,r*.53,cream);
 c.restore();
}
function postmark(c,k,clock,taken=false){
 c.save();c.translate(k.x,k.y);const r=k.r,tone=taken?mint:'#ffce60';
 glow(c,0,0,r*1.9,taken?'80,255,210':'255,188,31',.48,.36);
 c.setLineDash([4,5]);c.lineDashOffset=-clock*9;ring(c,0,0,r,tone,1.75);c.setLineDash([]);
 dot(c,0,0,r*.71,'#162c3bdb');ring(c,0,0,r*.72,tone,1.5);
 if(taken)path(c,[-9,-2,-2,6,10,-8],null,mint,3,false);
 else spark(c,0,0,r*.55,tone);
 c.restore();
}
function trail(c,pts,from,to,line,width,dash,offset=0,stride=3){
 if(from>=to||!pts.length)return;
 c.save();c.beginPath();c.lineCap='round';c.lineJoin='round';c.moveTo(pts[from].x,pts[from].y);
 for(let i=from+stride;i<to;i+=stride)c.lineTo(pts[i].x,pts[i].y);
 c.lineTo(pts[to].x,pts[to].y);c.lineWidth=width;c.strokeStyle=line;
 if(dash){c.setLineDash(dash);c.lineDashOffset=offset}c.stroke();c.restore();
}
function aimLength(v){return 72+(v-VMIN)*.35}
function aimEnd(){
 let s=map.start,theta=-angle*rad,r=aimLength(speed);
 return {x:s.x+r*Math.cos(theta),y:s.y+r*Math.sin(theta)};
}
function vector(c,clock,enlarge){
 const s=map.start,theta=-angle*rad,r=aimLength(speed);
 c.save();c.translate(s.x,s.y);c.rotate(theta);
 let size=1+(enlarge-1)*.7;
 ring(c,0,0,41*size,'#e9f6ea80',1.2*size,.39,TAU-.39);
 for(let j=-8;j<=7;j++){
  const t=j*Math.PI/8;
  if(j&&j!==-8)ring(c,0,0,41*size,j%2?'#ffeece6e':'#fff1d8cc',(j%2?3.5:7)*size,t-.015,t+.015);
 }
 const col=hover==='aim'||grab?.mode==='aim'?cream:'#ff9454';
 path(c,[29*size,0,r-8,0],null,'#732e17',5*size,false);path(c,[29*size,0,r-8,0],null,col,3*size,false);
 c.translate(r,0);
 const hot=hover==='aim'||grab?.mode==='aim',f=hot?1.18:1+.036*Math.sin(clock*3);
 c.scale(size*f,size*f);glow(c,0,0,31,'255,120,45',.59,.52);
 dot(c,0,0,12.3,'#ff713b');ring(c,0,0,12.3,'#fff2c8',1.85);
 path(c,[-3.5,-6,5.2,0,-3.5,6],null,'#fffbea',2.9,false);c.restore();
 ship(c,s.x,s.y,theta,size*1.14,clock,false);
}
function label(c,x,y,str,color,size=14){
 c.save();c.font='500 '+size+'px '+face;c.textAlign='center';c.textBaseline='middle';
 c.shadowColor='#041220';c.shadowBlur=6;c.strokeStyle='#07182caa';c.lineWidth=3;c.lineJoin='round';c.strokeText(str,x,y);c.fillStyle=color;c.fillText(str,x,y);c.restore();
}
function stars(c,t){
 const {w,h}=frame;
 for(let i=0;i<21;i++){
   const x=(Math.sin(i*145+5)*.44+.50)*w,y=(Math.cos(i*80.4-1)*.46+.5)*h;
   let f=.5+.5*Math.sin(t*(.94+.5*Math.cos(i))+i*.9);
   c.globalAlpha=.22+.49*f;glow(c,x,y,9,i%2?'206,236,255':'255,221,178',.48);spark(c,x,y,1.5+f*2.5,i%2?'#dbf9ff':'#ffe5bd');
 }
 c.globalAlpha=1;
}
function burst(c,p,theta,done){
 if(theta<0||theta>1.35)return;
 let f=theta/1.35,rand=rnd(914);
 c.save();c.globalAlpha=1-f;
 for(let i=0;i<(done?70:36);i++){
   let a=i*2.4,r=(Math.pow(f,.66)*(.46+rand())+.12)*(done?126:65);
   let col=(done?[mint,'#ffca6a','#fffcd5']:['#ff7d40','#ffe896'])[i%(done?3:2)];
   let x=p.x+Math.cos(a)*r,y=p.y+Math.sin(a)*r;
   if(i%4)dot(c,x,y,rand()*2+1,col);else spark(c,x,y,rand()*4+3,col);
 }
 ring(c,p.x,p.y,26+f*125,done?mint:'#ffa35c',1.7);
 c.restore();
}

