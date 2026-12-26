import {stage} from './stage';
import cove from '../assets/cove.mp3';

const $=sel=>document.querySelector(sel);
const canvas=$('canvas'),info=$('dialog'),nav=[...document.querySelectorAll('[data-view]')];
const timeline=$('#timeline'), play=$('#toggle');
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const smooth=x=>x*x*(3-2*x);
const lerp=(a,b,t)=>a+(b-a)*t;
const TAU=Math.PI*2;
const prefersStill=matchMedia('(prefers-reduced-motion: reduce)').matches;
const mobile=matchMedia('(pointer: coarse)');
const timeString=seconds=>[Math.floor(seconds/60),Math.floor(seconds%60)].map(t=>('0'+t).slice(-2)).join(':');
let noticeTimer;
function notice(message,delay=2600){
  const panel=$('.notice');
  panel.textContent=message;
  panel.hidden=false;
  clearTimeout(noticeTimer);
  if(delay)noticeTimer=setTimeout(()=>panel.hidden=true,delay);
}
function nameButton(el,title){
  el.ariaLabel=title;
  if(el.dataset.tip)el.dataset.tip=title;
}
const audio=new Audio();
audio.loop=true;audio.volume=.68;
$('#audio').onclick=async()=>{
  if(!audio.src)audio.src=cove;
  try{
    if(audio.paused)await audio.play();
    else audio.pause();
    $('#audio').setAttribute('aria-pressed',String(!audio.paused));
    nameButton($('#audio'),audio.paused?'开启环境音':'关闭环境音');
  }catch{notice('环境音未能播放，请检查浏览器的音频设置。')}
};
const fullscreen=$('#screen');
function syncFullscreen(){
  const active=!!(document.fullscreenElement||document.webkitFullscreenElement);
  nameButton(fullscreen,active?'退出全屏':'进入全屏');
  fullscreen.querySelector('use').setAttribute('href',active?'#shrink':'#expand');
}
fullscreen.onclick=async()=>{
  try{
    if(document.fullscreenElement||document.webkitFullscreenElement){
      await (document.exitFullscreen||document.webkitExitFullscreen).call(document);
    }else{
      const root=document.documentElement;
      if(!root.requestFullscreen&&!root.webkitRequestFullscreen){
        document.body.classList.add('clean');
        notice('轻触画面可恢复界面');return;
      }
      await (root.requestFullscreen||root.webkitRequestFullscreen).call(root);
    }
  }catch{notice('当前窗口无法全屏。按 H 可隐藏界面。')}
};
document.addEventListener('fullscreenchange',syncFullscreen);
document.addEventListener('webkitfullscreenchange',syncFullscreen);
$('#about').onclick=()=>info.showModal();
$('#dismiss').onclick=()=>info.close();
info.onclick=e=>{if(e.target===info){
  const box=info.getBoundingClientRect();
  if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)info.close();
}};
if(mobile.matches){
  $('.hints b').textContent='双指缩放';
  $('.keys').innerHTML='<span>旋转 / 缩放</span><span>单指拖动 / 双指捏合</span><span>隐藏或显示界面</span><span>轻触画面</span>';
}

const home={a:0,d:43.19,e:-.0937,h:7.46,x:-1.94,z:17.2,yaw:-.59};
const above={...home,a:.71,d:56.5,e:1.16,h:1.25};
const length={boat:24,orbit:60};
function poseAt(mode,f){
  if(mode==='above')return above;
  if(mode==='orbit'){
    return {...home,a:f*TAU,d:46.6+Math.sin(2*TAU*f)*1.6,e:.158+.134*Math.sin(TAU*f*2-.53),h:7.65};
  }
  if(mode==='boat'){
    const p=smooth(f),s=Math.sin(Math.PI*f);
    return {a:.115*p-.185*s,d:43.19-26.25*p,e:lerp(home.e,.096,p)+.05*s,h:lerp(home.h,1.07,p)-1.45*s,
      x:-1.94+1.5*(1-(1-p)**3.6),z:17.2-10.01*p,yaw:-.59*(1-p)**4-.011};
  }
  return home;
}
const mixPose=(a,b,t)=>{
  const pose={};
  for(const key of Object.keys(home)){
    pose[key]=lerp(a[key],b[key],t);
  }
  const delta=b.a-a.a;
  pose.a=a.a+(delta-Math.round(delta/TAU)*TAU)*t;
  return pose;
};
let view='home', pose={...home}, transition=null;
let playing=false, progress=0, scrubbing=false;
let needsRender=true,resizing=false,interacting=0;
function showPlayback(){
  $('.tour').hidden=!length[view];
  if(!length[view])return;
  $('#duration').textContent=timeString(length[view]);
  $('#elapsed').textContent=timeString(progress*length[view]);
  timeline.value=Math.round(progress*1000);
  play.querySelector('use').setAttribute('href',playing?'#pause':progress===1?'#return':'#play');
  nameButton(play,playing?'暂停':progress===1?'重新播放':'继续播放');
}
function choose(mode){
  const atHome=!transition&&view==='home'&&pose.a===0;
  const animate=!prefersStill&&!reduced&&!(atHome&&mode==='boat');
  transition=animate?{from:{...pose},elapsed:0,duration:mode==='above'||view==='above'?1.85:1.24}:null;
  view=mode;progress=0;
  playing=!!length[view];
  scrubbing=false;
  if(!transition)pose={...poseAt(view,0)};
  interacting=0;
  nav.forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.view===mode)));
  showPlayback();
  needsRender=true;
}
function pausePlay(){
  if(!length[view])return;
  if(progress>=1){choose(view);return;}
  playing=!playing;
  showPlayback();needsRender=true;
}
function seek(){
  transition=null;
  progress=timeline.value/1000;
  if(progress===1)playing=false;
  pose={...poseAt(view,progress)};
  showPlayback();needsRender=true;
}
nav.forEach(el=>el.onclick=()=>choose(el.dataset.view));
play.onclick=pausePlay;
timeline.onpointerdown=()=>scrubbing=true;
timeline.oninput=seek;
window.addEventListener('pointerup',()=>scrubbing=false);
window.addEventListener('pointercancel',()=>scrubbing=false);
$('#reset').onclick=()=>choose('home');
function orbitBy(dx,dy,zoom=1){
  transition=null;
  if(view!=='free'){
    view='free';playing=false;
    nav.forEach(b=>b.setAttribute('aria-pressed','false'));
    showPlayback();
  }
  const {d,e}=pose;
  pose.a-=dx;
  pose.d=clamp(d*zoom,17,79);
  if(zoom!==1)pose.h=clamp(pose.h+(pose.d-d)*.105,1.45,8.1);
  pose.e=clamp(e+dy,Math.asin((1.16-pose.h)/pose.d),1.483);
  needsRender=true;
  interacting=performance.now();
}
$('#out').onclick=()=>orbitBy(0,0,1.19);
$('#in').onclick=()=>orbitBy(0,0,1/1.19);
canvas.addEventListener('wheel',ev=>{
  ev.preventDefault();
  orbitBy(0,0,Math.exp(clamp(ev.deltaY*(ev.deltaMode===1?.034:.00122),-.24,.24)));
},{passive:false});

const pointers=new Map();
let start,wasDragged;
function pinch(){
  const [a,b]=pointers.values();return Math.max(2,Math.hypot(a.x-b.x,a.y-b.y));
}
canvas.onpointerdown=e=>{
  if(e.button!==0)return;
  canvas.setPointerCapture(e.pointerId);
  start={x:e.clientX,y:e.clientY};
  pointers.set(e.pointerId,start);wasDragged=pointers.size>1;
};
canvas.onpointermove=e=>{
  const prev=pointers.get(e.pointerId);
  if(!prev)return;
  const pt={x:e.clientX,y:e.clientY};
  if(pointers.size>1){
    const span=pinch();
    pointers.set(e.pointerId,pt);orbitBy(0,0,span/pinch());return;
  }
  if(!wasDragged && Math.hypot(pt.x-start.x,pt.y-start.y)<3)return;
  wasDragged=true;
  pointers.set(e.pointerId,pt);
  const factor=3.65/Math.max(550,Math.min(innerWidth,innerHeight)*1.15);
  orbitBy((pt.x-prev.x)*factor,(pt.y-prev.y)*factor*.65);
};
canvas.onpointerup=e=>{
  if(!wasDragged&&pointers.has(e.pointerId)&&(mobile.matches||document.body.classList.contains('clean'))){
    document.body.classList.toggle('clean');
  }
  pointers.delete(e.pointerId);
};
canvas.onpointercancel=canvas.onlostpointercapture=e=>pointers.delete(e.pointerId);
addEventListener('keydown',e=>{
  if(info.open||e.altKey||e.ctrlKey||e.metaKey)return;
  if(e.code==='Space'&&length[view]&&!(e.target instanceof HTMLButtonElement&&e.target.matches(':focus-visible'))){
    e.preventDefault();pausePlay();return;
  }
  if(e.target===timeline&&e.key.startsWith('Arrow'))return;
  const key=e.key.toLowerCase();
  const actions={
    'h':()=>document.body.classList.toggle('clean'),
    'escape':()=>document.body.classList.remove('clean'),
    'arrowleft':()=>orbitBy(.093,0),'arrowright':()=>orbitBy(-.093,0),
    'arrowup':()=>orbitBy(0,.059),'arrowdown':()=>orbitBy(0,-.059),
    '+':()=>orbitBy(0,0,.86),'=':()=>orbitBy(0,0,.86),'-':()=>orbitBy(0,0,1/.86),
    'r':()=>choose('home')
  };
  if('1234'.includes(key)&&key.length===1){choose(nav[Number(key)-1].dataset.view);return;}
  if(actions[key]){e.preventDefault();actions[key]();}
});
let reduced=false;
async function run(){
  const {render,camera,boat,resize,lite}=await stage(canvas);
  reduced=lite;
  let last=0,clock=0,frameScale=1,frames=0,slow=0;
  const motionless=prefersStill||lite;
  const draw=(moving=false)=>{
    const scale=lite&&moving?Math.min(.62,Math.sqrt(193600/(innerWidth*innerHeight))):1;
    if(scale!==frameScale||resizing){
      frameScale=scale;
      resize(scale*quality);resizing=false;
    }
    const radius=pose.d*Math.cos(pose.e);
    camera.position.set(radius*Math.sin(pose.a),pose.h+pose.d*Math.sin(pose.e),radius*Math.cos(pose.a));
    camera.lookAt(0,pose.h,0);
    boat.position.x=pose.x;boat.position.z=pose.z;
    boat.rotation.y=pose.yaw;
    const activity=view==='boat'?Math.min(1,progress*8,(1-progress)*8):0;
    render(clock,activity,lite&&moving);
  };
  let quality=1;
  function tick(now){
    const delta=last===0?0:(now-last)*.001;
    last=now;
    if(document.hidden||info.open){requestAnimationFrame(tick);return;}
    const dt=Math.min(lite?2.6:.25,delta);
    if(transition){
      transition.elapsed+=dt;
      const k=clamp(transition.elapsed/transition.duration,0,1);
      pose=mixPose(transition.from,poseAt(view,0),smooth(k));
      if(k===1)transition=null;
      needsRender=true;
    }else if(playing&&!scrubbing){
      progress=Math.min(1,progress+dt/length[view]);
      pose={...poseAt(view,progress)};
      timeline.value=Math.round(progress*1000);
      $('#elapsed').textContent=timeString(progress*length[view]);
      if(progress>=1){
        if(view==='orbit'){progress=0;}
        else{playing=false;showPlayback();}
      }
      needsRender=true;
    }
    if((!motionless&&!length[view])||playing)clock+=dt;
    if(!lite&&frames<82&&frames++>14&&delta>.046&&++slow===20){
      quality=.78;resizing=true;
    }
    const moving=playing||scrubbing||(interacting>0&&now-interacting<295)||!!transition;
    if((!motionless&&!length[view])||needsRender||resizing||transition||(lite&&!moving&&frameScale!==1)){
      draw(moving);
      needsRender=false;
    }
    requestAnimationFrame(tick);
  }
  addEventListener('resize',()=>{resizing=true;needsRender=true;});
  document.addEventListener('visibilitychange',()=>{last=0;needsRender=true;});
  draw();
  document.body.classList.add('loaded');
  needsRender=false;
  requestAnimationFrame(tick);
}
canvas.addEventListener('webglcontextlost',e=>{
  e.preventDefault();document.body.classList.remove('loaded');
  notice('三维渲染暂时中断，正在等待浏览器恢复。',0);
});
canvas.addEventListener('webglcontextrestored',()=>location.reload());
run().catch(err=>{
  console.error(err);
  notice('当前无法启动 WebGL 2，已展示场景静帧。请开启浏览器图形加速后重新加载。',0);
  document.querySelectorAll('nav,.adjust,.hints,.tour').forEach(b=>b.hidden=true);
});
