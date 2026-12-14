const messages=[
 '今天的晚霞很长。我折了一小段，夹在这封信里。',
 '海水退下去的时候，整片星空都留在了沙滩上。',
 '两颗星轮流升起。想你的时候，我就有了两个黄昏。',
 '灯塔每七秒眨一次眼。我数到第九下，看见你了。',
 '离家最远的那一刻，我在舷窗上写下了回程的日期。',
 '我先朝相反的方向出发，才把这封信送回你手上。'
];
const names=['SUNSET','TIDAL','BINARY','BEACON','DRIFT','RETURN'];
const pad=n=>String(n).padStart(2,'0');
function cancelInk(c,x,y,r,i,col,waves=3){
 c.save();c.translate(x,y);c.rotate(-.11);
 ring(c,0,0,r,col,2.5);ring(c,0,0,r*.89,col,1.3);ring(c,0,0,r*.6,col,1.5);
 c.fillStyle=col;c.textAlign='center';c.textBaseline='middle';
 c.font='600 '+r*.19+'px '+digits;
 function arcWord(word,dir){
  const step=Math.min(.36,2.5/word.length);
  for(let j=0;j<word.length;j++){
    c.save();c.rotate((j-(word.length-1)/2)*step*dir);c.fillText(word[j],0,-dir*r*.742);c.restore();
  }
 }
 arcWord('ORBITAL POST',1);arcWord('ROUTE '+pad(i+1),-1);
 c.font='600 '+r*.39+'px '+digits;c.fillText(pad(i+1),0,1);
 for(let side of [-1,1])spark(c,side*r*.748,0,r*.093,col);
 for(let j=-1;j<=1;j++){
   c.beginPath();c.moveTo(-r*.7,j*r*.3);
   for(let n=0;n<waves;n++){
    const p=-r*.7-r*n*.88;
    c.bezierCurveTo(p-.3*r,j*r*.3+.31*r,p-.57*r,j*r*.3-.31*r,p-.88*r,j*r*.3);
   }
   c.lineWidth=2.3;c.strokeStyle=col;c.stroke();
 }c.restore();
}
function stampPicture(c,i,x,y,size,posted=false){
 c.save();c.translate(x,y);c.scale(size/210,size/210);
 const n=18,s=210/n;
 c.beginPath();
 for(let i=0;i<n;i++){let a=i*s;c.lineTo(a+1,0);c.arc(a+s/2,0,s*.32,Math.PI,0,true)}
 for(let i=0;i<n;i++){let a=i*s;c.lineTo(210,a+1);c.arc(210,a+s/2,s*.32,-Math.PI/2,Math.PI/2,true)}
 for(let i=n-1;i>=0;i--){let a=i*s;c.lineTo(a+s-1,210);c.arc(a+s/2,210,s*.32,0,Math.PI,true)}
 for(let i=n-1;i>=0;i--){let a=i*s;c.lineTo(0,a+s-1);c.arc(0,a+s/2,s*.32,Math.PI/2,1.5*Math.PI,true)}
 c.closePath();c.fillStyle=cream;c.fill();
 c.beginPath();c.rect(12,12,186,186);c.clip();
 const bg=c.createLinearGradient(0,9,0,168);
 const palette=[['#092c45','#276678','#ffa552'],['#082344','#117c9c','#a7dfcc'],['#35193c','#ac4b5b','#fab66d'],['#091f42','#4762ad','#69d3d5'],['#331b48','#9d4767','#ff985c'],['#190e3b','#644894','#f8b290']][i];
 palette.forEach((p,j)=>bg.addColorStop(j/2,p));c.fillStyle=bg;c.fillRect(10,10,190,190);
 const rand=rnd(7042+i);
 for(let n=0;n<103;n++)dot(c,12+rand()*186,12+rand()*117,rand()*1.08+.28,'#ffefc4ce');
 spark(c,170,37,7,cream);spark(c,44,88,4,cream);
 const b={...routes[i].planets[i===3?1:i===4?1:0],r:i===2?43:46,x:i===2?94:114,y:91};
 planetImage(c,b);
 if(i===2)planetImage(c,{...routes[i].planets[1],x:150,y:60,r:20});
 if(i===1)planetImage(c,{...routes[i].planets[1],x:54,y:106,r:16});
 for(let layer=0;layer<3;layer++){
   let v=141+layer*15,amp=12+rand()*17;
   c.beginPath();c.moveTo(9,204);
   for(let x=10;x<=203;x+=3){
    const y=v+Math.cos(x*.031+i+layer*.84)*amp*.47+Math.sin(x*.09+i*4+layer)*amp*.29+(rand()-.5)*7+(Math.abs(x-105)-35)*-.14;
    c.lineTo(x,y);
   }
   c.lineTo(203,204);c.closePath();c.fillStyle=['#384764b3','#14324de6','#0b2639'][layer];c.fill();
 }
 c.fillStyle=cream;c.textAlign='left';c.textBaseline='alphabetic';c.font='600 32px '+digits;c.fillText(pad(i+1),22,48);
 c.textAlign='center';c.font='600 15px '+digits;c.fillText('ORBITAL  POST',105,187);
 if(posted){c.restore();return}c.restore();
}
function redrawStamp(){
 const c=$('artStamp').getContext('2d');c.clearRect(0,0,420,260);
 c.save();c.translate(293,127);c.rotate(.127);stampPicture(c,index,-102,-102,204);c.restore();
 cancelInk(c,191,154,68,index,delivered[index]?'#87f1d8e6':'#f6e9caad');
}
function albumPage(c,i){
 const m=routes[i],w=c.canvas.width,h=c.canvas.height;
 c.drawImage(art.sky,0,0,w,h);
 c.save();c.translate(w*.51,h*.5);c.rotate((i%2?-.085:.07));stampPicture(c,i,-101,-101,202);c.restore();
 if(delivered[i])cancelInk(c,w*.737,h*.675,69,i,'#dcf7dbde');
}
function openAlbum(){
 if(mode==='fly')pauseFlight();
 $('completeCount').textContent='已投递 '+delivered.filter(Boolean).length+' / 6';
 const wrap=$('collection');wrap.replaceChildren();
 routes.forEach((m,i)=>{
  const box=document.createElement('div');box.className='leaf';
  const button=document.createElement('button');button.className='page'+(index===i?' current':'');
  const art=makeCanvas(392,239);
  art.setAttribute('aria-hidden','true');button.append(art);albumPage(art.getContext('2d'),i);
  const label=document.createElement('span');
  label.innerHTML='<small>'+pad(i+1)+'</small>　'+m.name;button.append(label);
  button.onclick=()=>{$('album').close();selectRoute(i);};
  box.append(button);
  if(delivered[i]){
   const read=document.createElement('button');read.className='reread';read.innerHTML=icon('mail')+'重读明信片';
   read.onclick=()=>{$('album').close();showReceipt(i,true)};box.append(read);
  }else{const tag=document.createElement('span');tag.className='unclaimed';tag.textContent='待投递';box.append(tag)}
  wrap.append(box);
 });
 $('album').showModal();classicSound.effect('album');
}
let cardIndex=0,inAlbum=false;
function drawPostcard(){
 const i=cardIndex,record=delivered[i],m=clone(routes[i]),c=$('postcard').getContext('2d');
 record.pos.forEach(([x,y],j)=>{m.planets[j].x=x;m.planets[j].y=y});
 const r=simulate(m,record.a,record.v,DT,true);
 let txt=$('words').value.trim()||messages[i];
 $('postcard').setAttribute('aria-label','第 '+(i+1)+' 关 '+m.name+'，投递成功。'+txt);
 c.fillStyle=c.createPattern(art.paper,'repeat');c.fillRect(0,0,1600,1050);
 c.save();c.beginPath();c.rect(0,0,1600,673);c.clip();
 c.drawImage(art.sky,0,-139,1600,974);
 const fade=c.createLinearGradient(0,0,0,670);fade.addColorStop(0,'#06162699');fade.addColorStop(.35,'#06162600');fade.addColorStop(.7,'#06162600');fade.addColorStop(1,'#071624cc');
 c.fillStyle=fade;c.fillRect(0,0,1600,675);
 c.save();c.translate(800,345);c.scale(1.12,1.12);c.translate(-600,-270);
 for(const b of m.planets)planetImage(c,b);
 trail(c,r.pts,0,r.pts.length-1,'#ff902342',8,null);
 trail(c,r.pts,0,r.pts.length-1,'#ffe6ab',2.5,[4,8]);
 if(m.mark)postmark(c,m.mark,0,true);
 portal(c,m.goal,.7,true,false);
 dot(c,m.start.x,m.start.y,5,cream);ring(c,m.start.x,m.start.y,12,'#ffe5a5',1.8);
 const n=Math.floor(r.pts.length*(i===5?.34:.27)),p=r.pts[n],p1=r.pts[n+1];
 ship(c,p.x,p.y,Math.atan2(p1.y-p.y,p1.x-p.x),1.33,1,true);
 c.restore();
 c.textAlign='left';c.fillStyle='#ffc488';c.font='600 27px '+digits;
 c.fillText('ORBITAL  POST     /     No. '+pad(i+1),76,80);
 c.fillStyle=cream;c.font='700 56px '+face;c.fillText(m.name,74,159);
 c.textAlign='right';c.font='600 24px '+digits;c.fillStyle='#ffe9be';
 c.fillText(names[i]+'     /     '+r.a.toFixed(1)+'°     ·     '+r.v+' u/s     ·     '+r.t.toFixed(2)+' s',1525,619);
 c.restore();
 c.save();
 for(let x=-16,n=0;x<1650;x+=55,n++)path(c,[x,673,x+32,673,x+24,688,x-8,688],n%2?'#20445c':'#ce5431');
 c.fillStyle='#a04124';c.font='bold 26px '+face;c.fillText('引 力 邮 局     /     投 递 成 功',75,764);
 let words=[],row='';
 c.font='500 42px '+face;
 for(let char of Array.from(txt)){
   if(c.measureText(row+char).width>984){words.push(row);row=''}
   row+=char;
 }
 if(row)words.push(row);
 c.fillStyle='#173144';c.textAlign='left';
 if(words.length===2&&Array.from(words[1]).length<=5){
   const chars=Array.from(txt),half=Math.ceil(chars.length/2);
   let split=chars.findIndex((ch,i)=>i>=half-6&&i<half+6&&'。，、！？, .!?'.includes(ch));
   const n=split===-1?half:split+1;
   words=[chars.slice(0,n).join(''),chars.slice(n).join('')];
 }
 words.forEach((line,j)=>c.fillText(line,74,words.length===1?884:851+j*69,985));
 c.strokeStyle='#1d3a4d47';c.setLineDash([8,7]);c.lineWidth=2;c.beginPath();c.moveTo(76,964);c.lineTo(1120,964);c.stroke();c.setLineDash([]);
 c.save();c.translate(1385,863);c.rotate(.095);stampPicture(c,i,-120,-120,240);c.restore();
 cancelInk(c,1296,893,83,i,'#163b4cc9',2);c.restore();
}
function showReceipt(i,archived=false){
 if(!delivered[i]||document.querySelector('dialog[open]'))return;
 cardIndex=i;inAlbum=archived;$('personal').hidden=true;$('words').value='';$('chars').textContent='0 / 42';
 $('edit').querySelector('span').textContent='写寄语';
 $('onward').querySelector('span').textContent=archived||i===5?'航线册':'下一站';
 drawPostcard();$('receipt').showModal();classicSound.effect('letter');
}
function saveCard(){
 classicSound.effect('save');
 const link=document.createElement('a');link.download='引力邮局-'+pad(cardIndex+1)+'-'+routes[cardIndex].name+'.png';
 link.href=$('postcard').toDataURL('image/png');document.body.append(link);link.click();link.remove();
}
