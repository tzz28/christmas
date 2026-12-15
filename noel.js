'use strict';
(()=>{
const $=id=>document.getElementById(id);
const town=$('town'),hero=$('hero'),lightUp=$('lightUp'),dialog=$('dialog'),prefersStill=matchMedia('(prefers-reduced-motion: reduce)');
const rand=(lo,hi)=>lo+Math.random()*(hi-lo), pick=list=>list[Math.floor(Math.random()*list.length)], tau=2*Math.PI;
const label=(btn,s)=>{btn.title=s;btn.setAttribute('aria-label',s)};
let infoTimer;
function notify(s){
 const toast=dialog.open?$('paperNotice'):$('notice');
 clearTimeout(infoTimer);
 for(const n of document.querySelectorAll('.notice'))n.classList.remove('on');
 toast.textContent=s;toast.classList.add('on');
 infoTimer=setTimeout(()=>toast.classList.remove('on'),2900);
}
const digits=[...$('counter').querySelectorAll('em')], counterHTML=$('counter').innerHTML;
function clock(){
 const now=new Date(),year=now.getFullYear();
 if(now.getMonth()===11 && now.getDate()===25){
  if(!$('counter').classList.contains('xmas')){
   $('clockTitle').textContent='12 月 25 日';$('counter').textContent='圣诞快乐';$('counter').classList.add('xmas');
  }
  return;
 }
 if($('counter').classList.contains('xmas')){
  $('counter').classList.remove('xmas');$('counter').innerHTML=counterHTML;
  digits.splice(0,4,...$('counter').querySelectorAll('em'));$('clockTitle').textContent='距离圣诞节还有';
 }
 let end=new Date(year,11,25);
 if(now>=end)end=new Date(year+1,11,25);
 let t=Math.ceil((end-now)/1000);
 [86400,3600,60,1].forEach((n,i)=>{
  const val=String(Math.floor(t/n)).padStart(2,'0');t%=n;
  if(digits[i].textContent!==val)digits[i].textContent=val;
 });
}
clock();setInterval(clock,1000);
const screenBtn=$('screenBtn');
if(!document.fullscreenEnabled&&!document.webkitFullscreenEnabled)screenBtn.hidden=true;
function screenChanged(){
 const on=!!(document.fullscreenElement||document.webkitFullscreenElement);
 screenBtn.querySelector('use').setAttribute('href',on?'#shrink':'#expand');label(screenBtn,on?'退出全屏':'全屏欣赏');
}
for(const event of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(event,screenChanged);
screenBtn.onclick=async()=>{
 try{
  const el=document.documentElement;
  if(document.fullscreenElement||document.webkitFullscreenElement)await (document.exitFullscreen||document.webkitExitFullscreen).call(document);
  else await (el.requestFullscreen||el.webkitRequestFullscreen).call(el);
 }catch{notify('当前浏览器暂不支持全屏')}
};
// A tiny music box. Three decaying partials per note with a soft stereo echo.
let audio,volume,echo,musicTimer,melodyStart,bar=0,playing=false;
const music=$('music');
const score=[
 [48,[[67,1.5],[69,.5],[67,1],[64,2.8]]],
 [48,[[67,1.5],[69,.5],[67,1],[64,2.8]]],
 [43,[[74,2],[74,1],[71,2.9]]],
 [48,[[72,2],[72,1],[67,2.8]]],
 [41,[[69,2],[69,1],[72,1.5],[71,.5],[69,1]]],
 [48,[[67,1.5],[69,.5],[67,1],[64,2.8]]],
 [41,[[69,2],[69,1],[72,1.5],[71,.5],[69,1]]],
 [48,[[67,1.5],[69,.5],[67,1],[64,2.8]]],
 [43,[[74,2],[74,1],[77,1.5],[74,.5],[71,1]]],
 [48,[[72,4.8]]],
 [48,[[76,3],[72,1],[67,1],[64,1]]],
 [43,[[67,1.5],[65,.5],[62,1]]],
 [48,[[60,4.5]]],
 [48,[]]
];
function sound(n,t,d,v){
 const f=440*Math.pow(2,(n-69)/12);
 for(const [mult,level,decay] of [[1,1,1],[2.008,.18,.61],[4.012,.068,.26]]){
  const osc=audio.createOscillator(),g=audio.createGain(),end=t+Math.max(.08,d*decay);
  osc.frequency.value=f*mult;
  g.gain.setValueAtTime(.00001,t);g.gain.exponentialRampToValueAtTime(v*level,t+.013);
  g.gain.exponentialRampToValueAtTime(.00001,end);
  osc.connect(g);g.connect(volume);osc.start(t);osc.stop(end+.04);
 }
}
function tune(){
 if(!playing)return;
 const beat=.39;
 if(melodyStart<audio.currentTime-.4)melodyStart=audio.currentTime+.025;
 if(melodyStart-audio.currentTime<.25){
  const [bass,notes]=score[bar];let time=melodyStart;
  for(const [n,len] of notes){
   sound(n+12,time,1.6+len*.37,.098);time+=beat*len;
  }
  if(bar!==13){
   [0,7,16,12,16,7].forEach((interval,j)=>sound(bass+interval,melodyStart+j*beat,2.6,j===0?.052:.024));
  }
  if(bar===13)[72,76,79,84,88,91].forEach((n,j)=>sound(n,melodyStart+j*beat*.55,1.6,.025));
  melodyStart+=beat*6;bar=(bar+1)%score.length;
 }
}
function chime(){
 if(!playing)return;
 [79,84,88,91,96].forEach((note,i)=>sound(note,audio.currentTime+.12*i,2.5,.044));
}
music.onclick=async()=>{
 try{
  if(!audio){
   audio=new (window.AudioContext||window.webkitAudioContext)();
   volume=audio.createGain();volume.gain.value=.0001;volume.connect(audio.destination);
   const feedback=audio.createGain();feedback.gain.value=.19;
   echo=audio.createDelay();echo.delayTime.value=.29;
   volume.connect(echo);echo.connect(feedback);feedback.connect(echo);feedback.connect(audio.destination);
  }
  if(playing){
   playing=false;clearInterval(musicTimer);volume.gain.setTargetAtTime(.00001,audio.currentTime,.045);
   setTimeout(()=>{if(!playing)audio.suspend().catch(()=>{})},480);
  }else{
   await audio.resume();playing=true;
   volume.gain.cancelScheduledValues(audio.currentTime);volume.gain.setTargetAtTime(.67,audio.currentTime,.06);
   if(!melodyStart)melodyStart=audio.currentTime+.02;
   tune();musicTimer=setInterval(tune,100);
  }
  music.setAttribute('aria-pressed',playing);label(music,playing?'暂停八音盒':'播放八音盒');$('musicLabel').textContent=playing?'暂停':'音乐';
 }catch{notify('这里暂时无法播放音乐')}
};
const lights=$('lights').getContext('2d'),snow=$('flakes').getContext('2d'),painting=$('painting');
let W,H,X,Y,pw,ph,scale,mobile,flakes,stars,bulbs,lamps,star,moon,tree,showStart=0,fireIndex=0,showing=false;
let snowing=!prefersStill.matches,wind=0,targetWind=0,fireworks=[],sparkles=[],shooting=[];
const pos=(x,y)=>[X+x*pw/(mobile?864:1672),Y+y*ph/(mobile?1824:941)];
function setup(){
 W=town.clientWidth;H=town.clientHeight;
 mobile=W<=H;town.classList.toggle('tall',mobile);
 const dpr=Math.min(window.devicePixelRatio||1,2);
 for(const ctx of [lights,snow]){
  ctx.canvas.width=Math.round(W*dpr);ctx.canvas.height=Math.round(H*dpr);
  ctx.setTransform(dpr,0,0,dpr,0,0);
 }
 if(mobile){
  pw=Math.max(W,Math.min(W*1.16,H*.455));ph=Math.max(H,Math.min(W*1.72,H*1.22));
  X=(W-pw)*.5;Y=(H-ph)*.32;scale=Math.min(pw/864,ph/1824);
 }else{
  pw=Math.max(W,Math.min(W*1.245,H*1.54));ph=Math.max(H,Math.min(W/2.03,H*1.27));
  X=(W-pw)*.5;Y=(H-ph)*.46;scale=Math.min(pw/1672,ph/941);
 }
 Object.assign(painting.style,{left:X+'px',top:Y+'px',width:pw+'px',height:ph+'px'});
 // The points below follow the strings of lights in each painting.
 const rows=mobile?[
  [711,1060,771,1041],[684,1143,777,1095],[671,1182,767,1130],[642,1245,800,1185],
  [620,1313,829,1245],[594,1350,813,1282],[575,1418,864,1332],[545,1461,812,1376],
  [541,1532,708,1437],[84,1265,156,1158],[160,1158,238,1287],[24,1348,190,1358]
 ]:[
  [1338,287,1407,261],[1316,345,1435,303],[1307,367,1464,401],[1261,421,1438,357],
  [1238,486,1470,425],[1216,519,1481,587],[1195,606,1513,477],[1171,692,1538,568],
  [1133,806,1435,620],[30,557,216,362],[217,367,346,601],[8,580,315,613],[420,653,473,573],[474,570,516,659]
 ];
 bulbs=[];
 rows.forEach(([x1,y1,x2,y2],row)=>{
  const count=Math.round(Math.hypot(x2-x1,y2-y1)/17);
  for(let i=0;i<=count;i++){
   const t=i/count;
   const [x,y]=pos(x1+t*(x2-x1),y1+t*(y2-y1)+(row<9?Math.sin(t*Math.PI)*9:0));
   bulbs.push({x,y,phase:rand(0,tau),v:rand(1.3,3.4),r:rand(.72,1.16)});
  }
 });
 star=mobile?pos(716,970):pos(1372,188);moon=mobile?pos(185,287):pos(269,212);
 tree=mobile?pos(715,1310):pos(1365,522);
 lamps=(mobile?[[268,1334,91],[154,1274,65],[45,1405,58],[322,1409,48],[430,1440,46]]:[[394,599,93],[194,499,82],[45,681,88],[303,687,51],[458,659,50],[540,731,50],[856,745,77]]).map(([x,y,r])=>[...pos(x,y),r]);
 const count=Math.min(320,Math.max(88,Math.round(W*H/5650)));
 flakes=Array.from({length:count},()=>makeFlake(true));
 stars=Array.from({length:Math.round(count*.67)},()=>({x:Math.random()*W,y:Math.random()*H*.645,size:rand(.35,1.35),phase:rand(0,tau),freq:rand(.4,1.85)}));
}
function makeFlake(first){
 const layer=Math.random()**2;
 return {x:rand(-20,W+20),y:first?rand(0,H):rand(-28,-4),depth:layer,r:rand(.58,1.55)+layer**2*2.25,alpha:rand(.27,.94),phase:rand(0,tau),speed:rand(12,26)+layer*46};
}
setup();
window.addEventListener('resize',setup);
function snowState(){
 $('snow').setAttribute('aria-pressed',snowing);
 label($('snow'),snowing?'暂停飘雪':'开启飘雪');
 if(!snowing)snow.clearRect(0,0,W,H);
}
snowState();
$('snow').onclick=()=>{snowing=!snowing;snowState()};
document.addEventListener('pointermove',e=>{targetWind=(e.clientX/W-.5)*24},{passive:true});
function sprite(stops){
 const c=document.createElement('canvas');c.width=c.height=128;
 const ctx=c.getContext('2d'),grad=ctx.createRadialGradient(64,64,0,64,64,64);
 for(const [p,color] of stops)grad.addColorStop(p,color);
 ctx.fillStyle=grad;ctx.fillRect(0,0,128,128);return c;
}
const glow=sprite([[0,'#fffadf'],[.08,'#ffdd8fd2'],[.22,'#ffae4669'],[.55,'#ff802022'],[1,'#ffaa3300']]);
const soft=sprite([[0,'#ffffffdd'],[.4,'#fffefbc0'],[.72,'#f6faff69'],[1,'#f2f8ff00']]);
function halo(x,y,r,a){
 lights.globalAlpha=Math.max(0,Math.min(1,a));lights.drawImage(glow,x-r,y-r,r*2,r*2);
}
function sparkle(x,y,size,a,color='#fff0c0'){
 lights.globalAlpha=Math.min(1,Math.max(0,a));lights.fillStyle=color;lights.beginPath();
 lights.moveTo(x-size,y);lights.quadraticCurveTo(x,y,x,y-size*1.44);
 lights.quadraticCurveTo(x,y,x+size,y);lights.quadraticCurveTo(x,y,x,y+size*1.44);
 lights.quadraticCurveTo(x,y,x-size,y);lights.fill();
}
function drift(t,dt){
 if(!snowing)return;
 snow.clearRect(0,0,W,H);snow.fillStyle='#fff';
 wind+=(targetWind-wind)*dt*.95;targetWind*=1-.25*dt;
 for(let i=0;i<flakes.length;i++){
  let p=flakes[i];p.y+=dt*p.speed;
  p.x+=dt*((wind-5+10*Math.cos(.37*t)+14*Math.sin(p.phase+t*.68))*(.55+p.depth));
  if(p.x>W+12)p.x=-10;else if(p.x<-12)p.x=W+10;
  if(p.y>H+10){flakes[i]=makeFlake(false);continue}
  snow.globalAlpha=p.alpha*(.83+.17*Math.cos(t*1.4+p.phase));
  const r=p.r*(mobile?.81:1);
  if(p.depth>.56)snow.drawImage(soft,p.x-r*1.6,p.y-r*1.6,r*3.2,r*3.2);
  else{snow.beginPath();snow.arc(p.x,p.y,r,0,tau);snow.fill()}
 }
}


const colors=[['#ffb34e','#ffe4a4','#fff5d2'],['#ff557b','#ffbb93','#fff0ce'],['#8bcdff','#fff3ff','#e4deff'],['#6be4ce','#fff2bf','#fff9dc']];
const schedule=[[.05,.51,.18,0],[.9,.32,.32,2],[1.37,.68,.26,1],[2.07,.48,.37,0],[2.94,.21,.14,1],[3.25,.73,.17,2],[4.14,.51,.22,3],[4.61,.36,.34,0],[5.23,.59,.25,1],[6,.28,.25,2],[6.2,.69,.29,1],[6.42,.49,.16,0],[6.84,.46,.37,0],[7,.58,.33,2]];
function burst(x,y,palette,mini=false){
 const size=mini?rand(18,46):rand(.124,.20)*Math.min(W,H);
 const count=mini?25:Math.round(Math.min(160,Math.max(82,size*1.18)));
 for(let j=0;j<count;j++){
  const a=j*tau/count+rand(-.05,.05),v=(j%4===0?rand(.34,.85):rand(.9,1.09))*size*1.76;
  const life=mini?rand(.4,.88):rand(1.65,2.55);
  sparkles.push({x,y,dx:v*Math.cos(a),dy:v*Math.sin(a),life,left:life,color:pick(palette),width:rand(.8,1.95),tiny:mini});
 }
 if(!mini&&playing)sound(pick([72,76,79,84,88,91]),audio.currentTime,1.8,.054);
}
function drawShow(t,dt){
 const elapsed=t-showStart,still=prefersStill.matches;
 if(showing){
  if(!still)while(fireIndex<schedule.length && elapsed>=schedule[fireIndex][0]){
   const [,x,y,i]=schedule[fireIndex++];
   fireworks.push({x:x*W,y:y*H,origin:W*(x*.74+.13),start:H*.79,time:0,tint:colors[i]});
  }
  if(elapsed>(still?5.5:10))endShow();
 }
 lights.lineCap='round';
 for(let i=fireworks.length-1;i>=0;i--){
  const f=fireworks[i];f.time+=dt;
  const u=Math.min(1,f.time/.89),q=u*(2-u),x=f.origin+(f.x-f.origin)*q,y=f.start+(f.y-f.start)*q;
  halo(x,y,14,.9);sparkle(x,y,3,1);
  sparkles.push({x,y,dx:rand(-7,7),dy:rand(-6,6),life:.52,left:.52,color:'#ffda88',width:1.2,tiny:true});
  if(u>=1){burst(x,y,f.tint);fireworks.splice(i,1)}
 }
 for(let i=sparkles.length-1;i>=0;i--){
  let p=sparkles[i];p.left-=dt;
  if(p.left<=0){sparkles.splice(i,1);continue}
  const drag=Math.exp(-dt*(p.tiny?2.7:1.42)),u=p.left/p.life;
  p.dx*=drag;p.dy=p.dy*drag+(p.tiny?32:51)*dt;
  p.x+=p.dx*dt;p.y+=p.dy*dt;
  const tail=u*.064+.019;
  lights.globalAlpha=Math.min(1,u*1.55)*(u<.55?rand(.35,1):1);
  lights.strokeStyle=p.color;lights.lineWidth=p.width;lights.beginPath();
  lights.moveTo(p.x,p.y);lights.lineTo(p.x-p.dx*tail+.05,p.y-p.dy*tail+.05);lights.stroke();
  if(!p.tiny&&i%5===0)halo(p.x,p.y,8,u*.46);
 }
}
function endShow(){
 showing=false;town.classList.remove('showtime');hero.inert=false;lightUp.lastElementChild.textContent='点亮小镇';lightUp.setAttribute('aria-pressed','false');
 fireworks.length=0;for(const p of sparkles)p.left=Math.min(.35,p.left);
}
function switchShow(){
 if(showing){endShow();return}
 showing=true;showStart=performance.now()/1000;fireIndex=0;chime();
 if(!prefersStill.matches){town.classList.add('showtime');hero.inert=true}
 lightUp.lastElementChild.textContent='结束点灯';lightUp.setAttribute('aria-pressed','true');
}
lightUp.onclick=switchShow;
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&showing&&!dialog.open)endShow()});
const wishes=[
 '愿平安夜的雪，替我轻轻落在你的肩上。愿你走过长长的冬天，回家时总有一盏灯亮着。圣诞快乐！',
 '想把这一年的好消息都攒起来，装进红袜子，挂在你的床头。明早醒来，记得收下我的想念。',
 '愿你新的一年，能多睡几个自然醒的早晨，多见几次想见的人，也多做几件只为自己开心的事。',
 '如果圣诞老人问我想要什么，我会说，想和你一起踩响冬天的第一场雪。'
];
let gift=0;
function hit(x,y){
 if(Math.abs(x-tree[0])<pw*(mobile?.176:.111)&&y>star[1]-34&&y<tree[1]+ph*(mobile?.085:.245))return 'tree';
 if(Math.hypot(x-moon[0],y-moon[1])<scale*102)return 'moon';
 if(y>Y+ph*(mobile?.795:.78)&&y<Y+ph*.91&&x>X+pw*(mobile?.55:.67))return 'gift';
 return '';
}
town.addEventListener('pointermove',e=>{
 if(e.target===town)town.style.cursor=hit(e.clientX,e.clientY)?'pointer':'default';
});
town.addEventListener('click',e=>{
 if(inSpace||e.target.closest('button,header,footer'))return;
 const x=e.clientX,y=e.clientY,what=hit(x,y);
 if(what==='tree'&&!showing){switchShow();return}
 if(!prefersStill.matches)burst(x,y,pick(colors),!showing);
 if(showing)return;
 if(what==='moon'){chime();notify('驯鹿捎来口信，今晚记得早点睡。')}
 if(what==='gift'){chime();notify(['送你一双踩雪时会唱歌的袜子。','送你一杯永远不会凉的热可可。','送你一个不用闹钟的早晨。','送你一张开往春天的车票。'][gift++%4])}
});
let last=0,nextMeteor=3,inSpace=false,particles;
function scene(){
 inSpace=(location.hash.slice(1)||document.body.dataset.start)==='particles';
 if(showing)endShow();
 if(dialog.open)dialog.close();
 $('universe').hidden=!inSpace;
 town.classList.toggle('spaceMode',inSpace);
 $('swap').href=inSpace?'#village':'#particles';
 $('swap').querySelector('use').setAttribute('href',inSpace?'#cabin':'#sparkles');
 $('swap').lastElementChild.textContent=inSpace?'雪夜小镇':'粒子圣诞树';
 document.title=inSpace?'送你一棵会发光的圣诞树 🎄':'雪夜来信 · Merry Christmas';
 if(inSpace){
  document.querySelector('#particleIntro img').src=$('greeting').src;
  if(!particles)particles=window.makeTree(chime);
  particles.enter();
 }
}
window.addEventListener('hashchange',scene);
scene();
function frame(now){
 requestAnimationFrame(frame);
 const still=prefersStill.matches;
 const t=now/1000;
 if(t-last<(still&&!snowing&&!showing?.10:.014))return;
 const dt=Math.min(.055,t-last);last=t;
 if(dialog.open&&document.hidden)return;
 const time=still?0:t;
 if(inSpace){
  particles.render(t,dt,still);
  if(snowing){snow.globalAlpha=1;drift(t,dt)}
  return;
 }
 lights.clearRect(0,0,W,H);lights.globalCompositeOperation='lighter';lights.fillStyle='#fff';
 for(const s of stars){
  const pulse=.56+.44*Math.sin(s.phase+s.freq*time);
  if(s.size>1.2) sparkle(s.x,s.y,s.size*(.86+2.3*pulse),pulse*.91);
  else{lights.globalAlpha=pulse*.87;lights.fillStyle='#ffeecf';lights.beginPath();lights.arc(s.x,s.y,s.size,0,tau);lights.fill()}
 }
 if(!still&&t>=nextMeteor&&!showing&&!dialog.open){
  nextMeteor=t+rand(8,17);shooting.push([rand(.42,.9)*W,rand(0,.18)*H,0]);
 }
 shooting=shooting.filter(s=>{
  s[2]+=dt;const u=s[2]/1.16;
  if(u>1)return false;
  let x=s[0]-u*Math.min(W*.36,424),y=s[1]+u*Math.min(H*.2,162);
  const tail=Math.min(128,W*.18),g=lights.createLinearGradient(x,y,x+tail,y-.39*tail);
  g.addColorStop(0,'#fff0c6');g.addColorStop(1,'#e7f8ff00');
  lights.globalAlpha=Math.sin(tau*.5*u);lights.strokeStyle=g;lights.lineWidth=1.55;
  lights.beginPath();lights.moveTo(x,y);lights.lineTo(x+tail,y-.39*tail);lights.stroke();
  sparkle(x,y,4,Math.sin(tau*.5*u));return true;
 });
 const age=t-showStart;
 const power=showing?Math.max(0,Math.min(1,age*1.35,still?5.5-age:10-age)):0;
 for(const b of bulbs){
  const pulse=(.5+.5*Math.sin(b.phase+time*b.v))**3;
  const wave=power*(.69+.31*Math.sin(b.y*.028-time*5));
  const brightness=.035+.47*pulse+wave;
  if(brightness>.08)halo(b.x,b.y,(11+7*pulse+13*wave)*b.r*scale,brightness);
  if(pulse>.95||wave>.92)sparkle(b.x,b.y,scale*(4+pulse*2),brightness);
 }
 for(const [x,y,r] of lamps)halo(x,y,r*scale,.21+.06*Math.sin(time*2+x)+power*.67);
 halo(star[0],star[1],(87+19*Math.sin(time*1.8)+45*power)*scale,.7+.21*Math.sin(time*1.8)+.4*power);
 if(power>0)sparkle(star[0],star[1],(36+10*Math.sin(time*3))*scale,power*.92);
 drawShow(t,dt);
 drift(t,dt);
}
requestAnimationFrame(frame);


const form=$('form'),paper=dialog.querySelector('.paper'),msg=$('message');
let restore,choice=0;
function page(mode){
 paper.hidden=mode==='preview';
 $('read').hidden=mode!=='read';form.hidden=mode!=='write';$('preview').hidden=mode!=='preview';
 $('paperTitle').textContent=mode==='write'?'写张圣诞贺卡':mode==='preview'?'贺卡预览':'来自北极的信';
 if(!dialog.open){
  if(showing)endShow();
  restore=document.activeElement;dialog.showModal();
 }
 dialog.scrollTop=0;
 (mode==='preview'?$('closePreview'):$('close')).focus({preventScroll:true});
}
$('recipient').textContent='亲爱的你，';
$('letterText').textContent='读到这封信时，我的雪橇刚刚飞过你窗前。怕铃铛吵醒你，我用手捂了一路。\n\n今年的礼物有点特别。我把你这一年里，咬咬牙走完的那些日子，都换成了树上的小灯。\n\n去窗边看看吧。那一整棵树，都是你亲手点亮的。';
$('signature').textContent='圣诞快乐！  圣诞老人';
$('openLetter').onclick=()=>{chime();page('read')};
$('compose').onclick=$('reply').onclick=$('edit').onclick=()=>page('write');
$('close').onclick=$('closePreview').onclick=()=>dialog.close();
dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
dialog.addEventListener('close',()=>{
 $('paperNotice').classList.remove('on');restore?.focus({preventScroll:true});
});
function count(){msg.setCustomValidity('');$('length').textContent=msg.value.length+' / 100'}
msg.oninput=count;msg.value=wishes[0];count();
$('shuffle').onclick=()=>{choice=(choice+1)%wishes.length;msg.value=wishes[choice];count()};
function cardArt(to,body,from){
 const c=document.createElement('canvas'),ctx=c.getContext('2d');
 const width=1200,photoHeight=675,serif='"Songti SC", "STSong", "Noto Serif SC", "SimSun", serif';
 const paragraphs=body.replace(/\n\s*\n\s*\n/g,'\n\n').split('\n');
 function wrap(font){
  ctx.font=font+'px '+serif;
  const lines=[];
  for(const row of paragraphs){
   let line='';
   for(const ch of Array.from(row)){
    if(ctx.measureText(line+ch).width>906&&line&&!/[。，？！、：；”）』」]/.test(ch)){
     lines.push(line);line='';
    }
    line+=ch;
   }
   lines.push(line);
  }
  return lines;
 }
 const fs=46,lines=wrap(fs),spacing=78;
 const height=Math.max(1640,1216+spacing*lines.length);
 c.width=width;c.height=height;
 const bg=ctx.createLinearGradient(0,photoHeight,0,height);
 bg.addColorStop(0,'#f5e7c9');bg.addColorStop(.2,'#fffaeb');bg.addColorStop(.7,'#fffcef');bg.addColorStop(1,'#f7ebcf');
 ctx.fillStyle=bg;ctx.fillRect(0,0,width,height);
 ctx.drawImage($('village'),0,0,width,photoHeight);
 ctx.drawImage($('greeting'),324,75,552,246);
 const gold='#cc9e5d',crimson='#992929';
 const line=(x1,y1,x2,y2,color,w=2)=>{
  ctx.strokeStyle=color;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();
 };
 function star(x,y,r,col){
  ctx.beginPath();for(let i=0;i<8;i++){
   const a=tau*i/8,rad=i%2?r*.25:r;
   ctx.lineTo(x+Math.cos(a)*rad,y+Math.sin(a)*rad);
  }ctx.closePath();ctx.fillStyle=col;ctx.fill();
 }
 function drawText(s,x,y,font,color,align='left'){
  ctx.font=font;ctx.textAlign=align;ctx.fillStyle=color;ctx.fillText(s,x,y,945);
 }
 for(let i=0;i<145;i++){
  let x=rand(0,width),y=rand(0,photoHeight);
  if(x>311&&x<889&&y<365)continue;
  ctx.beginPath();ctx.arc(x,y,rand(.8,3.6),0,tau);ctx.fillStyle='rgba(255,254,240,.76)';ctx.fill();
 }
 drawText('圣  诞  快  乐',600,391,'36px '+serif,'#ffefc2','center');
 star(422,378,10,'#ffdf91');star(778,378,10,'#ffdf91');
 line(0,photoHeight,width,photoHeight,gold,5);
 for(const margin of [27,39]){
  ctx.strokeStyle=gold;ctx.lineWidth=margin===27?3:1.2;ctx.strokeRect(margin,margin,width-2*margin,height-2*margin);
 }
 const mid=height-117;
 line(314,mid,425,mid,gold);line(775,mid,886,mid,gold);
 star(305,mid,12,gold);star(895,mid,12,gold);
 drawText('25   D E C E M B E R',600,mid+10,'31px Georgia,serif','#936932','center');
 drawText('致  '+to,135,835,'bold 52px '+serif,crimson);
 const top=835+(height-835-305-spacing*(lines.length-1))*.48;
 for(let i=0;i<lines.length;i++)drawText(lines[i],135,top+i*spacing,fs+'px '+serif,'#413221');
 drawText('—  '+from,1065,height-240,'bold 44px '+serif,crimson,'right');
 return c.toDataURL('image/png');
}
form.onsubmit=async e=>{
 e.preventDefault();
 if(!msg.value.trim()){msg.setCustomValidity('请先写下一句祝福');msg.reportValidity();return}
 if(msg.value.trim().split('\n').length>10){msg.setCustomValidity('贺卡最多可写 10 行，请减少换行');msg.reportValidity();return}
 try{
  const images=[$('village'),$('greeting')];
  await Promise.all(images.map(i=>i.decode()));
  if(!dialog.open)return;
  const to=$('to').value.trim()||'亲爱的你',from=$('from').value.trim()||'想念你的人';
  const url=cardArt(to,msg.value.trim(),from);
  $('card').src=url;$('save').href=url;$('save').download='圣诞贺卡 '+to+'.png';
  page('preview');chime();
 }catch{notify('贺卡还没准备好，请稍后再试')}
};
})();
