const canvas = document.querySelector('#landscape');
const ctx = canvas.getContext('2d');
let w, h, dpr, running = !matchMedia('(prefers-reduced-motion: reduce)').matches, frame = 0, time = 0;
let seed = 42;
function random(){seed=(seed*16807)%2147483647;return(seed-1)/2147483646;}
function polygon(points, color){ctx.fillStyle=color;ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x*w,y*h):ctx.moveTo(x*w,y*h));ctx.closePath();ctx.fill();}
function terrain(points, bottom, colors, rows=3){
  const grid=[points];
  for(let r=1;r<=rows;r++)grid.push(points.map(([x,y],i)=>[x+(i>0&&i<points.length-1?(random()-.5)*.08:0),y+(bottom-y)*(r/rows)+(r<rows?(random()-.5)*.04:0)]));
  for(let r=0;r<rows;r++)for(let i=0;i<points.length-1;i++){
    const a=grid[r][i],b=grid[r][i+1],c=grid[r+1][i],d=grid[r+1][i+1];
    polygon([a,b,c],colors[Math.floor(random()*colors.length)]);polygon([b,d,c],colors[Math.floor(random()*colors.length)]);
  }
}
function draw(){
  seed=139;
  const sky=ctx.createLinearGradient(0,0,w*.5,h);sky.addColorStop(0,'#191c36');sky.addColorStop(.43,'#453451');sky.addColorStop(.72,'#a17b9e');sky.addColorStop(1,'#d2a4b2');ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);
  const glow=ctx.createRadialGradient(w*.73,h*.46,0,w*.73,h*.46,w*.43);glow.addColorStop(0,'#e7bcba55');glow.addColorStop(.45,'#b990b21c');glow.addColorStop(1,'#b990b200');ctx.fillStyle=glow;ctx.fillRect(0,0,w,h);
  for(let i=0;i<95;i++){const x=random()*w,y=random()*h*.58;ctx.globalAlpha=(.15+random()*.4)*( .8+.2*Math.sin(time*.5+i));ctx.fillStyle='#e3d3ef';ctx.beginPath();ctx.arc(x,y,random()<.08?1:.55,0,Math.PI*2);ctx.fill();}ctx.globalAlpha=1;
  ctx.save();ctx.translate(w*.735,h*.205);ctx.rotate(-.3);const moon=ctx.createLinearGradient(-15,-15,15,15);moon.addColorStop(0,'#e9d5d8');moon.addColorStop(1,'#b89aac');ctx.fillStyle=moon;ctx.beginPath();ctx.arc(0,0,Math.min(w,h)*.025,0,Math.PI*2);ctx.fill();ctx.restore();
  terrain([[-.1,.64],[.10,.58],[.23,.59],[.36,.49],[.45,.56],[.56,.40],[.63,.52],[.72,.47],[.83,.54],[.96,.43],[1.1,.55]],.89,['#786681','#806c89','#8a748f','#796783','#937d97'],2);
  terrain([[-.1,.77],[.05,.63],[.20,.70],[.35,.60],[.48,.71],[.61,.59],[.74,.65],[.89,.59],[1.1,.66]],1.05,['#65526e','#705c79','#7a6481','#836c8a','#6b5875'],3);
  // The luminous passage on the far ridge.
  const px=w*.724,py=h*.558,pw=Math.max(9,w*.009),ph=h*.087;
  const halo=ctx.createRadialGradient(px,py,0,px,py,ph*1.6);halo.addColorStop(0,'#e6c9ff50');halo.addColorStop(1,'#d7adff00');ctx.fillStyle=halo;ctx.fillRect(px-ph*2,py-ph*2,ph*4,ph*4);
  ctx.shadowColor='#e9c9ff';ctx.shadowBlur=18;ctx.fillStyle='#e9d1f9';ctx.fillRect(px-pw/2,py-ph,pw,ph);ctx.shadowBlur=0;ctx.fillStyle='#a988bf';ctx.fillRect(px+pw/2,py-ph,Math.max(2,pw*.3),ph);polygon([[.71,.56],[.728,.556],[.754,.62],[.702,.62]],'#cfb2d42b');
  terrain([[-.1,.69],[.06,.72],[.21,.80],[.37,.85],[.53,.81],[.68,.74],[.82,.73],[1.1,.81]],1.16,['#4c3b5e','#534063','#5e476d','#624a71','#6b5079'],3);
  // A pale ribbon of sand leads beyond the familiar.
  polygon([[.724,.565],[.719,.62],[.68,.686],[.631,.73],[.619,.776],[.67,.82],[.737,.86],[.72,.92],[.60,1],[.42,1],[.61,.91],[.64,.866],[.57,.806],[.57,.756],[.614,.705],[.674,.663]],'#a081a0');
  polygon([[.724,.565],[.68,.686],[.631,.73],[.619,.776],[.67,.82],[.737,.86],[.72,.92],[.60,1],[.54,1],[.68,.91],[.691,.865],[.601,.797],[.6,.75],[.651,.693]],'#b194b0');
  terrain([[-.1,.85],[.04,.81],[.18,.85],[.34,.95],[.49,1.02],[.60,1.10]],1.24,['#352b49','#3b2d4e','#433253','#493759','#3c2f4d'],2);
  terrain([[.78,1.08],[.87,.94],[.98,.84],[1.1,.82]],1.25,['#3d2f50','#453457','#4b385e','#513c64'],2);
  // A solitary traveler, with a scarf carried by the wind.
  const tx=w*.625,ty=h*.88,sz=Math.max(16,h*.032);ctx.fillStyle='#dac3d1';ctx.beginPath();ctx.arc(tx,ty-sz,sz*.12,0,Math.PI*2);ctx.fill();ctx.fillStyle='#cbb0c8';ctx.beginPath();ctx.moveTo(tx,ty-sz*.83);ctx.lineTo(tx-sz*.3,ty);ctx.lineTo(tx+sz*.31,ty);ctx.closePath();ctx.fill();ctx.fillStyle='#65516e';ctx.fillRect(tx-sz*.12,ty,sz*.07,sz*.14);ctx.fillRect(tx+sz*.07,ty,sz*.07,sz*.14);
  ctx.strokeStyle='#ddbed2';ctx.lineWidth=sz*.08;ctx.beginPath();ctx.moveTo(tx,ty-sz*.72);ctx.bezierCurveTo(tx+sz*.4,ty-sz*.85,tx+sz*.6,ty-sz*(.65+.13*Math.sin(time)),tx+sz*.95,ty-sz*.85);ctx.stroke();
  // Quiet windblown motes, confined to the landscape.
  for(let i=0;i<24;i++){const x=(random()*w+time*(5+random()*8))%(w+20),y=h*(.60+random()*.32);ctx.fillStyle=`rgba(230,203,234,${.12+random()*.35})`;ctx.fillRect(x,y,1.5+random(),.8);}
  const shade=ctx.createLinearGradient(0,0,w,0);shade.addColorStop(0,'#15152838');shade.addColorStop(.5,'#211b3300');shade.addColorStop(1,'#211b3310');ctx.fillStyle=shade;ctx.fillRect(0,0,w,h);
}
function resize(){w=innerWidth;h=innerHeight;dpr=Math.min(devicePixelRatio||1,2);canvas.width=w*dpr;canvas.height=h*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);draw();}
function animate(timestamp){if(!running)return;time=timestamp/1000;draw();frame=requestAnimationFrame(animate);}
function updateMotion(){document.querySelector('#motion-label').textContent=running?'风正在经过':'片刻宁静';document.querySelector('.pause-icon').textContent=running?'Ⅱ':'▷';document.querySelector('#pause').setAttribute('aria-label',running?'暂停场景动画':'播放场景动画');}
addEventListener('resize',resize);resize();if(running)frame=requestAnimationFrame(animate);updateMotion();
document.querySelector('#pause').addEventListener('click',()=>{running=!running;cancelAnimationFrame(frame);if(running)frame=requestAnimationFrame(animate);updateMotion();});
const dialog=document.querySelector('#about');
for(const id of ['about-open','explore'])document.getElementById(id).addEventListener('click',()=>dialog.showModal());
dialog.querySelector('.close').addEventListener('click',()=>dialog.close());dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}});
document.querySelector('#year').textContent=new Date().getFullYear();
