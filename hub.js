import {episodes} from './episodes.js';
import {sets,getOption} from './options.js';

const $ = s => document.querySelector(s);
const icon = id => '<svg aria-hidden="true"><use href="#'+id+'"/></svg>';
$('.mark').src='media/cant-sleep'+(document.body.classList.contains('film')?'-film':'')+'.png';
const editorial=document.body.classList.contains('editorial');
const montage=document.body.classList.contains('montage');
const stillHero=editorial && !montage;
if(stillHero){
  const portrait=new Image();
  portrait.className='cover-photo';
  portrait.fetchPriority='high';
  portrait.alt='Yancy Garcia in sunglasses and a black jacket, seated in a leather chair';
  portrait.src='media/hero-'+(document.body.classList.contains('mono')?'mono':'color')+'.webp';
  $('header').prepend(portrait);
  $('.reel').loop=false;
  $('.reel').removeAttribute('poster');
}
if(editorial){
  $('.sleep .photo').src='media/IMG_1535.webp';
  $('.labs .photo').src='media/IMG_8604.webp';
  if(!montage)$('.sa .photo').src='media/session.jpg';
  $('.gallery h2').textContent='Off camera';
  $('.lounge p').textContent='Monthly in-person podcast club. DM “LOUNGE” to join.';
  $('.lab p').textContent='Free AI tools, courses, prompts & playbooks.';
}
const profiles = [
  ['instagram','Instagram','https://www.instagram.com/yancycloses/','shades'],
  ['linkedin','LinkedIn','https://www.linkedin.com/in/yancy-garcia-0212b921a/','studio-day'],
  ['facebook','Facebook','https://www.facebook.com/yancygarcia24/',''],
  ['kick','Kick',$('.status').href,'stream'],
  ['tiktok','TikTok','https://www.tiktok.com/@toxicodewyoming','flash'],
  ['discord','Discord',$('.lab').href,'snow'],
  ['x','X','https://x.com/yancyngarcia','drive']
];
const socialImages={instagram:'may.webp',kick:'IMG_0389.webp',tiktok:'flash.jpg',x:'drive.jpg'};
for(const [id,label,href,photo] of profiles){
  const a = document.createElement('a');
  Object.assign(a,{href,target:'_blank',rel:'noopener'});
  a.setAttribute('aria-label',label);
  a.innerHTML = icon(id);
  $('nav').append(a);
  if(!photo || (editorial && !socialImages[id])) continue;
  const card = a.cloneNode();
  card.className = 'scene '+id;
  // The montage page swaps these cards for the picked art, so skip the photo it would throw away.
  const src=montage && Object.hasOwn(sets,id)?'':' src="media/'+(editorial?socialImages[id]:photo+'.jpg')+'"';
  card.innerHTML = '<img class="photo" alt=""'+src+'>'+ icon(id)+'<strong>'+label+'</strong>'+icon('out');
  $('.platforms').append(card);
}

const reel=$('.reel'), toggle=$('#toggle'), modal=$('dialog'), stage=$('.stage');
if(!stillHero){
  reel.autoplay=true;
  reel.setAttribute('webkit-playsinline','');
}
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let wanted=!stillHero && !reduced.matches && !navigator.connection?.saveData;
let visible=true;
const cards=new Set();
const watchCards=new IntersectionObserver(entries=>{
 for(const {target,isIntersecting} of entries){
   target.inFrame=isIntersecting;
   syncCard(target);
 }
});
function syncCard(v){
 if(!v.isConnected || !v.inFrame || document.hidden || modal.open || !wanted || reduced.matches || navigator.connection?.saveData){
   v.pause();
   return;
 }
 if(!v.src)v.src=v.dataset.source;
 v.play().catch(()=>{});
}
function setArt(key,id){
 if(!Object.hasOwn(sets,key))return;
 const asset=getOption(key,id);
 const card=$('.'+key);
 const prev=card.querySelector('.photo');
 if(prev.tagName==='VIDEO'){
   watchCards.unobserve(prev);cards.delete(prev);prev.pause();prev.removeAttribute('src');prev.load();
 }
 const visual=document.createElement(asset.video?'video':'img');
 visual.className='photo';
 visual.setAttribute('aria-hidden','true');
 visual.style.objectPosition=asset.pos;
 card.dataset.choice=asset.id;
 if(asset.video){
   Object.assign(visual,{muted:true,loop:true,playsInline:true,preload:'none',poster:asset.src});
   visual.dataset.source=asset.video;
 }else{
   visual.alt='';visual.loading=['lab','lounge'].includes(key)?'lazy':'eager';
   visual.src=asset.src;
 }
 prev.replaceWith(visual);
 if(asset.video){cards.add(visual);watchCards.observe(visual)}
}
if(montage){
 // Card choices in the address only apply in the local picker, never on the live site.
 const params=new URLSearchParams(['127.0.0.1','localhost'].includes(location.hostname)?location.search:'');
 for(const key of Object.keys(sets))setArt(key,params.get(key));
 window.addEventListener('choose-card',e=>{
   const {key,id}=e.detail;
   setArt(key,id);
   $('.'+key).scrollIntoView({block:'center',behavior:reduced.matches?'instant':'smooth'});
 });
}
function sync(){
  cards.forEach(syncCard);
  if(!wanted || !visible || document.hidden || modal.open) return reel.pause();
  if(!reel.src) reel.src='media/reel.mp4';
  reel.play().catch(e=>{ if(e.name!=='AbortError') wanted=false; });
}
function reflect(){
  toggle.setAttribute('aria-label',reel.paused?'Play montage':stillHero?'Return to portrait':'Pause montage');
  toggle.innerHTML=reel.paused?icon('play'):stillHero?'×':icon('pause');
}
function restorePhoto(){
  if(!stillHero)return;
  wanted=false;
  document.body.classList.remove('running');
  reel.pause();
  reel.currentTime=0;
  reflect();
}
reel.onended=restorePhoto;
reel.onerror=restorePhoto;
reel.onplaying=()=>{if(stillHero && wanted)document.body.classList.add('running')};
toggle.onclick=()=>{
  if(stillHero && wanted){restorePhoto();return}
  wanted=reel.paused;sync();
};
reel.onplay=reel.onpause=reflect;
reduced.onchange=()=>{if(stillHero){restorePhoto();return} wanted=!reduced.matches;sync()};
new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()}).observe(reel);
sync();

// Same endpoint, positive signal and refresh interval as the live home page.
let timer, generation=0;
async function checkChannel(){
  clearTimeout(timer);
  const id=++generation;
  if(document.hidden)return;
  let live=false;
  try {
    const r=await fetch('/api/kick-status',{cache:'no-store',signal:AbortSignal.timeout(7500)});
    live=r.ok && (await r.json()).live===true;
  }catch{}
  if(id!==generation || document.hidden)return;
  document.body.classList.toggle('live',live);
  const status=live?'Live now on Kick':'Watch on Kick';
  if($('.status span').textContent!==status) $('.status span').textContent=status;
  timer=setTimeout(checkChannel,60000);
}
document.addEventListener('visibilitychange',()=>{sync();checkChannel()});
checkChannel();

function show(el,photos=false){
  stage.replaceChildren(el);
  $('.step').hidden=!photos;
  if(!modal.open)modal.showModal();
  sync();
}
modal.onclose=()=>{stage.replaceChildren();sync()};
$('.close').onclick=()=>modal.close();
modal.onclick=e=>{if(e.target===modal)modal.close()};
$('#voice').onclick=()=>{
  const video=document.createElement('video');
  Object.assign(video,{src:'assets/yancy-information.mp4',controls:true,playsInline:true});
  video.setAttribute('aria-label',$('#voice').textContent);
  show(video);
  video.play().catch(()=>{});
};

const gallery=[
  ['../founder-yancy.webp','With my dog by the truck'],
  ['car.jpg','Under the overpass'],
  ['gym.jpg','Pull-ups at the gym'],
  ['road.jpg','Driving through the mountains'],
  ['portrait.jpg','In the restaurant'],
  ['shore.jpg','Sun on the horizon'],
  ['truck.jpg','Through the snow'],
  ['smoke.jpg','Smoke rising in the lounge'],
  ['shades.jpg','Above the rooftops']
];
if(editorial){
  gallery.unshift(['february.webp','In the snow'],['archie.webp','Archie on the tailgate']);
  gallery.push(['may.webp','Under the timber canopy']);
}
let current=0;
function photo(i){
  current=(i+gallery.length)%gallery.length;
  const [file,alt]=gallery[current];
  const img=new Image();
  img.src='media/'+file;img.alt=alt;
  show(img,true);
}
gallery.forEach(([file,alt],i)=>{
  const b=document.createElement('button');
  const img=new Image();
  img.loading='lazy';img.alt=alt;img.src='media/'+file;
  b.append(img); b.onclick=()=>photo(i);
  if(editorial && i<2){
    const label=document.createElement('strong');
    label.textContent=i===0?'Off camera':'Archie';
    b.append(label);
    b.insertAdjacentHTML('beforeend','<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M3 10V3h7m4 0h7v7m0 4v7h-7m-4 0H3v-7" stroke="currentColor" stroke-width="2" fill="none"/></svg>');
  }
  $('.roll').append(b);
});
$('.step button').onclick=()=>photo(current-1);
$('.step button:last-child').onclick=()=>photo(current+1);
modal.onkeydown=e=>{
  if($('.step').hidden)return;
  if(e.key==='ArrowLeft')photo(current-1);
  if(e.key==='ArrowRight')photo(current+1);
};
let start;
stage.ontouchstart=e=>{start=e.touches[0].clientX};
stage.ontouchend=e=>{
  const dx=start-e.changedTouches[0].clientX;
  if(!$('.step').hidden && Math.abs(dx)>45) photo(current+Math.sign(dx));
};

for(const {section,title,youtubeId,published} of episodes){
  if(published!==true || !['films','interviews'].includes(section) ||
    typeof title!=='string' || !title.trim() || !/^[\w-]{11}$/.test(youtubeId)) continue;
  const container=document.getElementById(section);
  const b=document.createElement('button');
  b.innerHTML=icon('play');
  b.append(document.createTextNode(title));
  b.onclick=()=>{
    const frame=document.createElement('iframe');
    frame.title=title;
    frame.src='https://www.youtube-nocookie.com/embed/'+youtubeId+'?autoplay=1';
    frame.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';
    frame.allowFullscreen=true;
    frame.referrerPolicy='strict-origin-when-cross-origin';
    show(frame);
  };
  container.append(b);container.hidden=false;
}
