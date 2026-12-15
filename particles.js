'use strict';
window.makeTree=function(chime){
 const $=s=>document.querySelector(s),sky=$('#depth').getContext('2d'),fx=$('#flare').getContext('2d');
 const field=$('#space'),morph=$('#morph'),scatter=$('#scatter'),swatches=[...document.querySelectorAll('.palette button')];
 const {sin,cos,max,min,pow,abs,PI,sqrt}=Math, TAU=2*PI;
 const random=(a,b)=>a+(b-a)*Math.random(), choose=a=>a[(Math.random()*a.length)|0],clamp=x=>max(0,min(x,1));
 const ease=x=>x*x*(3-2*x),gauss=()=>Math.random()+Math.random()+Math.random()-1.5;
 const themes=[
  {bg:'#01090d',fog:'#106158',pool:'#2a9c85',air:'#629e83',hot:'#ffd982',c:['#049b77','#16d197','#82f8ae','#ffb63c','#ffdc82','#fffac6','#ff1d2e','#ffbe50','#ff7750']},
  {bg:'#030720',fog:'#163b9f',pool:'#47a2ff',air:'#7657e2',hot:'#a1eeff',c:['#2467ff','#439bff','#8bdeff','#41bfff','#adfaff','#feffff','#c35aff','#38dbff','#9a95ff']},
  {bg:'#130617',fog:'#83204e',pool:'#ff5e91',air:'#ad4899',hot:'#ffceae',c:['#c22151','#fa4577','#ffa0b9','#ff8c7a','#ffd1ac','#fff5e7','#ff155b','#ffbc60','#f58fff']}
 ];
 let index=0,palette=themes[0],W,H,dpr,unit,cx,cy,wide,entered=-9,exploded=-9,theta=-.66,extraYaw=0,tilt=0,impulse=0,heart=false,mix=0,drag=null,clock=0;
 const data=[],floor=[],flares=[];
 const canvas=$('#pixels');
 let gl=canvas.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false,depth:false,preserveDrawingBuffer:false});
 let gpu=null;
 if(gl){
  try{
   const program=gl.createProgram();
   function shader(type,s){
    const part=gl.createShader(type);gl.shaderSource(part,s);gl.compileShader(part);
    if(!gl.getShaderParameter(part,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(part));
    gl.attachShader(program,part);
   }
   shader(gl.VERTEX_SHADER,`
    attribute vec4 xySizeKind;
    attribute vec4 tint;
    uniform vec3 res;
    varying vec4 col;
    varying float kind;
    void main(){
      gl_Position=vec4(xySizeKind.xy/res.xy*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
      gl_PointSize=max(1.,xySizeKind.z*res.z);
      kind=xySizeKind.w;col=tint;
    }`);
   shader(gl.FRAGMENT_SHADER,`
    precision mediump float;
    varying vec4 col;
    varying float kind;
    void main(){
      vec2 q=gl_PointCoord*2.-1.;
      float d=dot(q,q);
      if(d>1.)discard;
      vec3 rgb=col.rgb;
      float a;
      if(kind<.5){a=(1.-smoothstep(.06,1.,d));}
      else if(kind<1.5){
        a=.96*exp(-35.*d)+.32*exp(-6.*d)+.065*(1.-d);
        rgb=mix(rgb,vec3(1.,.96,.82),.42*exp(-55.*d));
      }else{
        float r=sqrt(d);
        float shine=exp(-50.*dot(q+vec2(.27,.32),q+vec2(.27,.32)));
        a=(1.-smoothstep(.84,1.,r));
        rgb=rgb*(.38+.57*sqrt(1.-d)+.29*q.x-.18*q.y)+vec3(1.,.82,.6)*shine;
      }
      gl_FragColor=vec4(rgb*col.a*a,min(1.,col.a*a));
    }`);
   gl.linkProgram(program);
   if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
   gl.useProgram(program);
   const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
   ['xySizeKind','tint'].forEach((key,i)=>{
    const loc=gl.getAttribLocation(program,key);
    gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,4,gl.FLOAT,false,32,i*16);
   });
   gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.clearColor(0,0,0,0);
   const res=gl.getUniformLocation(program,'res');
   gpu=(points,num)=>{
    gl.viewport(0,0,canvas.width,canvas.height);gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform3f(res,W,H,dpr);
    gl.bufferData(gl.ARRAY_BUFFER,points.subarray(0,num),gl.DYNAMIC_DRAW);gl.drawArrays(gl.POINTS,0,num/8);
   };
  }catch(e){console.warn('Particle renderer using Canvas',e.message);gl=null}
 }
 const fallback=gpu?null:canvas.cloneNode();
 let ctx;
 if(fallback){canvas.replaceWith(fallback);ctx=fallback.getContext('2d')}
 const particles=new Float32Array(50000*8);
 let colors,cache=[],n=0;
 function prepareColors(){
  colors=palette.c.map(c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)/255));
  if(ctx)cache=palette.c.map(c=>[0,1,2].map(style=>{
   const img=document.createElement('canvas');img.width=img.height=48;
   const g=img.getContext('2d'),grad=g.createRadialGradient(24,24,0,24,24,24);
   if(style===1){
    for(const [a,b] of [[0,'#fff6d9'],[.1,c+'ff'],[.27,c+'69'],[.56,c+'20'],[1,c+'00']])grad.addColorStop(a,b);
   }else{
    grad.addColorStop(0,c);grad.addColorStop(.55,c+'ed');grad.addColorStop(1,c+'00');
   }
   g.fillStyle=grad;g.fillRect(0,0,48,48);
   if(style===2){g.fillStyle='#fff5d1ee';g.beginPath();g.arc(18,17,5,0,TAU);g.fill()}
   return img;
  }));
 }
 function dot(x,y,d,k,a,type){
  if(a<.014||x<-d||y<-d||x>W+d||y>H+d)return;
  if(ctx){
   ctx.globalAlpha=min(1,a);
   if(type===0&&d<2.3){ctx.fillStyle=palette.c[k];ctx.fillRect(x-d*.43,y-d*.43,d*.86,d*.86)}
   else ctx.drawImage(cache[k][type],x-d*.5,y-d*.5,d,d);
   return;
  }
  const c=colors[k];
  particles[n++]=x;particles[n++]=y;particles[n++]=d;particles[n++]=type;
  particles[n++]=c[0];particles[n++]=c[1];particles[n++]=c[2];particles[n++]=a;
 }
 function add(r,y,a,k,d,br,kind=0){
  // Sample both a point on a bough and a rounded 3D heart for continuous morphing.
  let v=random(0,TAU);
  if(abs(sin(v))<.205&&Math.random()<.65)v=random(0,TAU);
  const z=random(-1,1),h=kind===2?1:1-abs(gauss())*.53;
  const f=h*(1-z*z*.4),u=sin(v);
  const hx=.432*u*u*u*f,hy=-.0265*(13*cos(v)-5*cos(2*v)-2*cos(3*v)-cos(4*v))*f;
  const az=random(0,TAU),el=random(-1,1),amp=random(.52,1.51);
  data.push({x:r*cos(a),y:y-.5,z:r*sin(a),hx,hy,hz:z*(.25-h*.14),
   dx:amp*cos(az)*sqrt(1-el*el),dy:amp*el,dz:amp*sin(az)*sqrt(1-el*el),
   k,d,br,kind,phase:random(0,TAU),freq:random(.78,2.3),j:Math.random()});
 }
 const density=gpu?1:.52;
 for(let tier=0;tier<14;tier++){
  const end=.1+.88*pow(tier/13,1.16),R=.397*pow(end,.94);
  const count=Math.round(8+end*18),length=min(end,.085+.149*end);
  for(let j=0;j<count;j++){
   const az=(j+random(-.28,.28))*TAU/count+tier*2.4,reach=R*random(.83,1.055);
   const tip=end+random(-.018,.021),bend=random(-.09,.09);
   const points=(49+76*end+50*end**4)*density;
   for(let i=0;i<points;i++){
    const u=pow(Math.random(),.66),side=gauss()*(1.23-u);
    const ang=az+side*4.8/count+bend*u;
    const r=reach*(.08+.92*u)+gauss()*.011;
    const y=tip-length*(1-u*u*.56-u*.44)-abs(side)*.041+gauss()*.026;
    const k=Math.random()>.925?choose([3,4,5]):u>.87?choose([1,1,2,2,0]):choose([0,0,0,1,1,2]);
    add(r,y,ang,k,random(.0016,.0052)*(u+.94),(.27+.67*u)*random(.46,1.1));
   }
   if(Math.random()>.34)add(reach,tip-.01,az+bend,choose([3,4,5]),random(.019,.048),.89,1);
  }
 }
 // The golden ribbon has a dense inner thread and a diffuse outer spray.
 for(let i=0;i<6400*density;i++){
  const u=Math.random(),a=TAU*(4.34*u+.065),width=i%3===0?.004:.020;
  const r=(.037+.412*u)*(1+.039*sin(3*a))+gauss()*width*1.37;
  const y=.066+.905*u+.013*sin(a*3.0)+gauss()*width;
  const glow=i%16===0;
  add(r,y,a,choose([3,3,4,4,4,5]),glow?random(.015,.042):random(.0015,.0068),glow?.83:random(.4,1.08),glow?1:0);
 }
 for(let i=0;i<185;i++){
  const u=.06+.905*sqrt(Math.random()),a=i*2.39996;
  const r=.4*u*random(.76,1.06),k=choose([6,6,6,6,7,7,8]),size=random(.008,.027)*(.61+u*.62);
  add(r,u,a,k,size,.98,2);
 }
 for(let i=0;i<1550*density;i++){
  const y=random(.04,1),a=random(0,TAU);
  add((.095+y*.38)*random(.56,1.34),y,a,choose([2,3,4,5]),random(.0015,.0042),random(.25,.94));
 }
 for(let i=0;i<4500*density;i++){
  const r=i%4===0?choose([.385,.472,.61])+.008*gauss():random(.15,.9);
  floor.push({x:cos(i*2.4)*r,z:sin(i*2.4)*r,y:.56+gauss()*.016,k:choose([0,1,1,2,3,4,4,5]),r,d:random(.001,.005),a:random(0,TAU)});
 }
 function haze(g,x,y,w,h,color,opacity){
  g.save();g.translate(x,y);g.scale(w,h);
  const gradient=g.createRadialGradient(0,0,0,0,0,1);
  gradient.addColorStop(0,color);gradient.addColorStop(.43,color+'57');gradient.addColorStop(1,color+'00');
  g.globalAlpha=opacity;g.fillStyle=gradient;g.fillRect(-1,-1,2,2);g.restore();
 }
 function backdrop(){
  const p=palette,g=sky;
  g.globalCompositeOperation='source-over';g.fillStyle=p.bg;g.fillRect(0,0,W,H);
  g.globalCompositeOperation='lighter';
  haze(g,cx,cy,unit*1.06,unit*1.15,p.fog,.53);
  haze(g,0,H*.58,W*.56,H*.62,p.fog,.16);
  haze(g,cx,cy+unit*.56,unit*.87,unit*.135,p.pool,.27);
  haze(g,cx,cy+unit*.54,unit*.37,unit*.067,p.hot,.16);
  haze(g,cx,cy-unit*.52,unit*.24,unit*.24,p.hot,.12);
  for(let i=0;i<46;i++){
   const u=i/46, y=cy+unit*(.34+.13*sin(6*u)-.19*u)+random(-.08,.08)*unit;
   haze(g,W*u,y,random(.11,.23)*W,random(.05,.215)*H,p.air,.013);
  }
  for(let i=0;i<max(330,W*H/870);i++){
   const x=random(0,W),y=random(0,H),r=pow(Math.random(),5)*1.24+.28;
   const c=choose([p.air,p.hot,'#ffefc6','#ffffff']);
   g.fillStyle=c;g.globalAlpha=random(.14,.82);g.beginPath();g.arc(x,y,r,0,TAU);g.fill();
   if(r>1.23)haze(g,x,y,7,7,c,.23);
  }
  for(let i=0;i<64;i++){
   const x=random(0,W),y=random(0,H),r=random(1,15);
   const c=choose([p.hot,p.air,p.air,'#ffbc67']);
   if(x<W*.47&&x>W*.06&&y>H*.16&&y<H*.75)continue;
   haze(g,x,y,2*r,2*r,c,.045);
   g.fillStyle=c;g.globalAlpha=random(.01,.061);g.beginPath();g.arc(x,y,r,0,TAU);g.fill();
  }
  g.globalAlpha=1;
 }
 function resize(){
  W=field.clientWidth;H=field.clientHeight;wide=W/H>1.1;
  dpr=min(devicePixelRatio||1,2);
  for(const c of [sky.canvas,fx.canvas,fallback||canvas]){
   c.width=Math.round(W*dpr);c.height=Math.round(H*dpr);
  }
  for(const g of [sky,fx,ctx])if(g)g.setTransform(dpr,0,0,dpr,0,0);
  unit=wide?min(H*.69,W*.455):min(H*.461,W*.835);
  cx=W*(wide?.694:.5);cy=H*(wide?.49:.503);
  backdrop();
 }


 function twinkle(x,y,r,alpha,color){
  if(r<.4)return;
  fx.globalAlpha=min(1,alpha);
  fx.fillStyle=color;fx.beginPath();
  fx.moveTo(x-r,y);fx.quadraticCurveTo(x,y,x,y-1.35*r);fx.quadraticCurveTo(x,y,x+r,y);fx.quadraticCurveTo(x,y,x,y+1.35*r);fx.quadraticCurveTo(x,y,x-r,y);fx.fill();
 }
 function crown(x,y,size,t,amount){
  if(amount<.02)return;
  const p=palette,shine=.8+.19*sin(t*1.71);
  fx.save();fx.globalCompositeOperation='lighter';
  fx.translate(x,y);fx.rotate(sin(t*.74)*.053);
  haze(fx,0,0,size*4,size*4,p.hot,.45*shine*amount);
  haze(fx,0,0,size*4.2,size*.12,p.hot,.83*amount);
  haze(fx,0,0,size*.12,size*3,p.hot,.73*amount);
  for(let i=0;i<40;i++){
   fx.rotate(TAU/40);
   haze(fx,0,0,size*.021,size*(1.47+.66*sin(i*31.2+t)),p.hot,.34*amount);
  }
  fx.globalCompositeOperation='source-over';fx.globalAlpha=amount;
  const hue=[p.hot,'#fffde0',p.c[3],'#fff8c7'];
  for(let i=0;i<10;i++){
   fx.beginPath();fx.moveTo(0,0);
   for(let j=i;j<=i+1;j++){
    const a=j*PI/5-PI*.5,r=size*(j%2?.435:1.08);
    fx.lineTo(cos(a)*r,sin(a)*r);
   }
   fx.closePath();fx.fillStyle=hue[i%4];fx.fill();fx.lineWidth=.78;fx.strokeStyle='#fffad4';fx.stroke();
  }
  fx.globalCompositeOperation='lighter';haze(fx,0,0,size*.72,size*.75,p.hot,.93*amount);
  twinkle(0,0,size*.59,shine*amount,'#fffced');
  fx.restore();
 }
 function render(t,dt,still){
  if(W!==field.clientWidth||H!==field.clientHeight)resize();
  if(!still)clock+=dt;
  if(!drag&&!still){
   theta+=(.183+impulse)*dt;
   extraYaw+=impulse*dt;impulse*=Math.exp(-dt*3.6);
   tilt*=Math.exp(-dt*2.3);extraYaw*=Math.exp(-dt*2.1);
  }
  const T=clock,goal=heart?1:0;
  mix=still?goal:mix+max(-dt*.76,min(dt*.76,goal-mix));
  const m=ease(mix),transition=sin(PI*m);
  const arrival=still?0:1-ease(clamp((t-entered)/1.8));
  const age=t-exploded;
  const boom=still||age<0||age>2.9?0:age<.72?1-pow(1-age/.72,3):1-ease((age-.72)/2.18);
  const disperse=arrival*.62+boom*.71+transition*.25;
  const angle=theta+arrival*3.36+boom*1.72;
  const ca=cos(angle),sa=sin(angle);
  const heartAngle=.29*sin(.72*T)+extraYaw;
  const ch=cos(heartAngle),sh=sin(heartAngle);
  const pitch=.145+tilt+.024*sin(.83*T),ct=cos(pitch),st=sin(pitch);
  const pulse=1+.072*pow(max(0,sin(T*4.78)),6)+.026*pow(max(0,sin(T*4.78-1.37)),12);
  const res=max(.78,unit/620),densityBoost=ctx?1.32:1;
  const a1=.87-min(.65,disperse*.54);
  n=0;flares.length=0;
  if(ctx){ctx.clearRect(0,0,W,H);ctx.globalCompositeOperation='lighter'}
  fx.clearRect(0,0,W,H);fx.globalCompositeOperation='lighter';fx.globalAlpha=1;
  const floorPhase=clock*.061,cosF=cos(floorPhase),sinF=sin(floorPhase);
  for(const p of floor){
   const x=p.x*cosF-p.z*sinF,z=p.x*sinF+p.z*cosF;
   const a=(.65+.35*sin(T+p.a))*clamp((.93-p.r)*1.84);
   dot(cx+x*unit,cy+(p.y+z*.13)*unit,p.d*unit+.34,p.k,a*.73,0);
  }
  for(let l=0;l<4;l++){
   const r=unit*(.385+.086*l);
   fx.lineWidth=l%2?.8:1.12;fx.strokeStyle=l===1?palette.hot:palette.pool;fx.globalAlpha=.23-l*.032;
   fx.beginPath();fx.ellipse(cx,cy+unit*.56,r,r*.127,0,0,TAU);fx.stroke();
   const spin=T*(.38+.11*l)+l*2.2;
   haze(fx,cx+r*cos(spin),cy+unit*.56+r*sin(spin)*.127,res*28,res*4,palette.hot,.75);
  }
  for(let i=0;i<data.length;i++){
   const p=data[i];
   let x=(p.x*ca-p.z*sa)*(1-m),y=p.y*(1-m),z=(p.x*sa+p.z*ca)*(1-m);
   if(m>0){
    x+=(p.hx*ch-p.hz*sh)*m*pulse;
    y+=p.hy*m*pulse;z+=(p.hz*ch+p.hx*sh)*m;
   }
   if(disperse>.0001){
    const w=disperse*(.85+.44*p.j);
    x+=p.dx*w;y+=p.dy*w;z+=p.dz*w;
   }
   const depth=z*ct-y*st,proj=3.5/(3.5-depth);
   const px=cx+unit*(x*proj),py=cy+unit*((y*ct+z*st)*proj);
   const blink=.5+.5*sin(T*p.freq+p.phase);
   const front=clamp(.59+depth*1.8);
   let k=p.k,kind=p.kind;
   if(m>p.j)k=k===3||k===4||k===5?k:chooseHeart(p);
   let a=p.br*(.36+.86*front)*(.53+.53*blink)*a1*densityBoost;
   if(kind===0){
    const d=(p.d*unit+.34)*proj;
    dot(px,py,d,k,a,0);
    if(i%178===0&&blink>.75&&front>.55)flares.push(px,py,4*res+3,clamp((blink-.75)*4));
   }else if(kind===1){
    const b=(.7+.43*blink)*p.d*unit*proj;
    dot(px,py,b,k,a*1.45,1);
    if(blink>.925&&front>.53&&i%3===0)flares.push(px,py,b*.47,(blink-.925)*12);
   }else if(kind===2){
    const size=p.d*unit*proj;
    dot(px,py,size*3.9,k,a*.58,1);
    dot(px,py,size,k,a*(1.23+.16*blink),2);
    if(front>.6&&blink>.87)flares.push(px-size*.18,py-size*.21,size*.75,(blink-.87)*6);
   }
  }
  if(gpu)gpu(particles,n);
  for(let i=0;i<flares.length;i+=4){
   const x=flares[i],y=flares[i+1],r=flares[i+2],a=flares[i+3];
   haze(fx,x,y,r*1.58,r*1.58,palette.hot,a*.32);twinkle(x,y,r,a,'#fff9d6');
  }
  crown(cx,cy-unit*(.495*ct)/(1-.495*st/3.5),unit*.064,T,(1-m)*(1-boom)*(1-arrival));
  if(m>.8)haze(fx,cx,cy,unit*.48,unit*.43,palette.c[6],.14*m*pulse);
  for(let i=0;i<24;i++){
   const x=W*(.5+.49*sin(i*723.35)),y=H*(.5+.49*cos(i*311.35));
   const a=pow(.5+.5*sin(i*543+T),3);
   twinkle(x,y,3.5*res,a*.89,palette.hot);
  }
 }
 function chooseHeart(p){return p.j<.37?6:p.j<.73?8:4}
 function burst(){
  exploded=performance.now()/1000;chime();
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){
   field.animate([{filter:'brightness(1)'},{filter:'brightness(1.8)'},{filter:'brightness(1)'}],{duration:700});
  }
 }
 function updateMorph(){
  morph.querySelector('span').textContent=heart?'重聚成树':'化作爱心';
  morph.querySelector('use').setAttribute('href',heart?'#spruce':'#heart');
 }
 morph.onclick=()=>{heart=!heart;updateMorph();chime()};
 scatter.onclick=burst;
 field.onpointerdown=e=>{
  if(drag||e.button!==0)return;
  field.setPointerCapture(e.pointerId);
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,t:e.timeStamp,travel:0};impulse=0;
 };
 field.onpointermove=e=>{
  if(!drag||e.pointerId!==drag.id)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  drag.travel+=Math.hypot(dx,dy);
  const angle=dx*4.9/unit;
  theta+=angle;extraYaw+=angle;
  tilt=min(.37,max(-.37,tilt+dy*1.72/unit));
  impulse=max(-4,min(4,angle*710/max(10,e.timeStamp-drag.t)));
  drag.x=e.clientX;drag.y=e.clientY;drag.t=e.timeStamp;
 };
 field.onpointerup=e=>{if(drag&&drag.id===e.pointerId){if(drag.travel<6)burst();drag=null}};
 field.onlostpointercapture=()=>{drag=null};
 swatches.forEach((b,i)=>b.onclick=()=>{
  if(i===index)return;
  index=i;palette=themes[index];
  swatches.forEach((s,j)=>s.setAttribute('aria-pressed',i===j));
  $('.palette span').textContent=b.title;
  prepareColors();backdrop();chime();
 });
 prepareColors();
 return {enter(){resize();drag=null;heart=false;mix=0;exploded=-9;entered=performance.now()/1000-.36;updateMorph()},render};
};

