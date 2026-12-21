const canvas = document.querySelector('canvas');
const ctx = canvas.getContext('2d');
const profile = document.querySelector('.profile');
const clip = profile.querySelector('video');
const kick = document.querySelector('.kick');
const subtitle = kick.querySelector('small');
const offline = subtitle.textContent;
const still = matchMedia('(prefers-reduced-motion: reduce)');

// RMS of the final 3.3s AAC track in 1/30s windows, scaled from -32 to -12 dB.
// Index from the media clock so pause, replay and buffering stay in sync.
const speech = [13,18,46,74,73,56,17,62,88,74,77,87,93,98,98,58,70,68,74,86,89,92,77,56,56,25,0,0,0,60,76,74,66,48,31,32,4,0,0,0,0,0,0,0,0,65,93,83,55,33,90,100,84,80,86,95,74,18,44,23,84,93,97,82,60,56,55,58,63,65,73,59,62,57,0,0,1,42,73,71,72,66,59,36,31,0,0,0,0,0,0,0,0,0,0,0,0,0,0];
const palettes = {
  lab: [177, 91, 255], kick: [56, 255, 115],
  social: [33, 131, 255], brevmont: [18, 247, 180]
};
const {sin, cos, PI} = Math;
const lerp = (a,b,f) => a + (b-a)*f;
let w,h,thin;
let seed=71;
function rand(){
  seed=seed*16807%2147483647;
  return seed/2147483647;
}
const dust = Array.from({length:510},()=>({
  x:rand(), y:rand(), radius:.32+rand()**4*1.04, phase:rand()*PI*2, speed:.002+rand()*.006
}));
let x=.5,y=.5,aimX=.5,aimY=.5,glow=0,hover=null,focused=null,level=0,live=0;
const tint=[93,170,255];
let stream=false, statusTimer, generation=0;

async function checkChannel(){
  const id=++generation;
  let online=false;
  try{
    const r=await fetch('/api/kick-status',{cache:'no-store',signal:AbortSignal.timeout(7500)});
    online=r.ok && (await r.json()).live===true;
  }catch{}
  if(id!==generation || document.hidden) return;
  stream=online;
  kick.classList.toggle('live',online);
  subtitle.textContent=online?'Live now on Kick':offline;
  if(still.matches) draw(0);
  statusTimer=setTimeout(checkChannel,60000);
}

function point(event){
  aimX=event.clientX/innerWidth;
  aimY=event.clientY/innerHeight;
  hover=event.target.closest('nav a');
  if(hover){
    // Give a quick tap visible feedback without delaying navigation.
    if(event.type==='pointerdown' && event.pointerType==='touch' && !still.matches){
      x=aimX; y=aimY;
      glow=.82;
      tint.splice(0,3,...palettes[hover.classList[0]]);
      draw(0);
    }
    const box=hover.getBoundingClientRect();
    hover.style.setProperty('--x',(event.clientX-box.left)+'px');
    hover.style.setProperty('--y',(event.clientY-box.top)+'px');
  }
}
function reset(){hover=null;aimX=aimY=.5}
document.addEventListener('pointermove',point,{passive:true});
document.addEventListener('pointerdown',point,{passive:true});
document.addEventListener('pointerup',e=>{if(e.pointerType!=='mouse') reset()});
document.addEventListener('pointercancel',reset);
document.documentElement.addEventListener('pointerleave',reset);
document.addEventListener('focusin',e=>{
  focused=e.target.closest('nav a:focus-visible');
  if(focused){
    const r=focused.getBoundingClientRect();
    aimX=.5;aimY=(r.top+r.height/2)/innerHeight;
  }
});
document.addEventListener('focusout',()=>{focused=null});
window.addEventListener('pageshow',reset);

function wash(cx,cy,radius,color){
  const g=ctx.createRadialGradient(cx*w,cy*h,0,cx*w,cy*h,radius);
  g.addColorStop(0,color);
  g.addColorStop(1,'transparent');
  ctx.fillStyle=g;
  ctx.fillRect(cx*w-radius,cy*h-radius,2*radius,2*radius);
}
const rgb=(color,alpha)=>'rgba('+color.join(',')+','+alpha+')';

// Each pair of Bezier curves describes the two edges of a translucent fold.
// Interpolating between them keeps the fine contours attached through a twist.
function ribbon(a,b,colors,strength,phase){
  const g=ctx.createLinearGradient(0,0,w,0);
  colors.forEach((c,i)=>{
    const mix=glow*.82 + live*(1-glow)*.29*(i===0||i===4?1:.42);
    const result=c.map((channel,k)=>Math.round(lerp(channel,lerp(palettes.kick[k],tint[k],glow),mix)));
    g.addColorStop(i/4,rgb(result,1));
  });
  ctx.strokeStyle=g;
  const count=thin?76:106;
  const p=new Array(a.length);
  for(let i=0;i<=count;i++){
    const t=i/count;
    for(let j=0;j<a.length;j++)p[j]=lerp(a[j],b[j],t)*(j%2?h:w);
    ctx.beginPath();
    ctx.moveTo(p[0],p[1]);
    ctx.bezierCurveTo(p[2],p[3],p[4],p[5],p[6],p[7]);
    if(p.length>8)ctx.bezierCurveTo(p[8],p[9],p[10],p[11],p[12],p[13]);
    const edge=(1-t)**18+.33*t**18;
    const sheen=cos(t*13+phase)**18;
    const thread=i%7===0;
    ctx.globalAlpha=Math.min(.88,strength*(.043+edge*.23+sheen*.117+(thread ? .109:0))*(1+.46*level));
    ctx.lineWidth=thread ? .95:Math.min(5.2,Math.max(2.5,h/195));
    ctx.stroke();
  }
  ctx.globalAlpha=1;
}

const ice=[[54,155,255],[58,69,204],[34,53,150],[53,68,220],[33,186,255]];
const blue=[[82,222,255],[52,90,252],[20,21,99],[35,98,223],[82,215,255]];
const violet=[[64,124,255],[81,85,238],[57,35,130],[65,51,191],[67,116,255]];
let elapsed=0, last=0, frame;
function draw(dt){
  elapsed+=dt;
  const t=elapsed;
  const f=1-Math.exp(-dt*6);
  x=lerp(x,aimX,f); y=lerp(y,aimY,f);
  const link=hover||focused;
  const color=link && palettes[link.classList[0]];
  if(color)color.forEach((value,k)=>tint[k]=lerp(tint[k],value,1-Math.exp(-dt*12)));
  glow=lerp(glow,color?1:0,1-Math.exp(-dt*(color?10:4)));
  live=still.matches?Number(stream):lerp(live,Number(stream),f);
  const volume=clip.paused || clip.muted || still.matches ? 0 : (speech[Math.floor(clip.currentTime*30)]||0)/100;
  level=still.matches?0:lerp(level,volume,1-Math.exp(-dt*(volume>level?19:8)));
  if(level<.002)level=0;
  const intensity=String(+level.toFixed(2));
  if(profile.style.getPropertyValue('--level')!==intensity)profile.style.setProperty('--level',intensity);
  ctx.clearRect(0,0,w,h);
  ctx.globalCompositeOperation='lighter';
  const drift=(x-.5)*.055, lift=(y-.5)*.07;
  const swell=.04*sin(t*.52)+lift;
  const bend=.05*sin(t*.39)+drift;
  wash(.87+bend,.25,.53*h,'#1757ba55');
  wash(.1,.76+swell,.52*h,'#1641bf65');
  wash(.68,.99,.44*h,'#4e29bb44');
  if(live>.01)wash(.18+.1*sin(t*.6),.64,.48*h,rgb([0,225,116],.12*live));
  if(glow>.01)wash(x,y,Math.min(w*.72,h*.57),rgb(tint,glow*.26));
  if(level)wash(.5,.27,Math.min(w*.87,h*.68),rgb([67,151,255],level*.33));
  const count=Math.min(dust.length,Math.floor(w*h/1900));
  for(let i=0;i<count;i++){
    const s=dust[i];
    ctx.fillStyle=rgb([189,223,255],.26+.18*sin(t*.7+s.phase)+.18*level);
    ctx.beginPath();
    ctx.arc((s.x+.012*sin(t*.28+s.phase)+drift*.5)*w,((s.y-t*s.speed+1)%1+1)%1*h,s.radius,0,PI*2);
    ctx.fill();
  }
  const voice=.069*level;
  ribbon([-.12,(thin ? .33:.19)+swell,.22+bend,(thin ? .46:.21)+swell,.42,.94-voice,1.13,.50+swell],
    [-.12,(thin ? .14:-.25)-bend,.16,.6-swell,.63,.91+voice,1.13,.29-bend],ice,.35,t*.19);
  ribbon([-.12,.99-bend,.19,.90+swell,.06+bend,.45-voice,.54+drift,.52+swell-voice*.45,.90,.57+voice,.92-swell,.19+bend,1.14,.04],
    [-.12,.53+swell,.04,.95+voice,.25,.22+bend,.58+drift,.60-swell+voice,.90,.95-voice,.92+bend,.05,1.14,.37+swell],
    blue,.82,.45*sin(t*.56));
  ribbon([-.16,1.15+swell,.22,.49+bend-voice,.60,1.15-swell,1.13,.50+voice],
    [-.16,.72-bend,.20,.60+swell,.69,1.46+voice,1.13,.18-swell],violet,.69,-t*.21);
}
function animate(now){
  const dt=now-last;
  if(dt>=31){
    draw(Math.min(dt/1000,.09));
    last=now;
  }
  frame=requestAnimationFrame(animate);
}
function size(){
  w=canvas.clientWidth;h=canvas.clientHeight;
  thin=w<720;
  const ratio=Math.min(devicePixelRatio,thin?1.8:1.25,1800/Math.max(w,h));
  canvas.width=w*ratio;canvas.height=h*ratio;
  ctx.scale(ratio,ratio);
  draw(0);
}
function visibility(){
  cancelAnimationFrame(frame);
  clearTimeout(statusTimer);
  generation++;
  if(document.hidden)return;
  checkChannel();
  if(still.matches){
    elapsed=0;x=y=.5;glow=0;
    draw(0);
  }else{
    last=performance.now();
    frame=requestAnimationFrame(animate);
  }
}
new ResizeObserver(size).observe(canvas);
document.addEventListener('visibilitychange',visibility);
still.addEventListener('change',visibility);
size();
visibility();
