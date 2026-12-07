const motionEase='cubic-bezier(.22,.7,.18,1)';
const cover=document.querySelector('#overture');
let travelFrame=0;
function stopTravel(){cancelAnimationFrame(travelFrame);travelFrame=0}
function travelTo(position){
  stopTravel();
  const target=Math.max(0,Math.min(position,document.documentElement.scrollHeight-innerHeight));
  const start=scrollY, distance=target-start;
  if(reduced.matches||Math.abs(distance)<5){scrollTo({top:target,behavior:'instant'});return}
  if(touchLayout.matches){scrollTo({top:target,behavior:'smooth'});return}
  const duration=Math.min(1020,390+Math.sqrt(Math.abs(distance))*11);
  const began=performance.now();
  function tick(time){
    const t=Math.min(1,(time-began)/duration);
    const ease=t*t*t*(10+t*(-15+6*t));
    scrollTo({top:start+distance*ease,behavior:'instant'});
    if(t<1)travelFrame=requestAnimationFrame(tick);
    else travelFrame=0;
  }
  travelFrame=requestAnimationFrame(tick);
}
for(const type of ['wheel','touchstart','pointerdown'])window.addEventListener(type,stopTravel,{passive:true,capture:true});
window.addEventListener('keydown',e=>{if(['ArrowUp','ArrowDown','PageUp','PageDown','Home','End',' ','Escape','Tab'].includes(e.key))stopTravel()});
window.addEventListener('pagehide',stopTravel);
function soften(element,offset=8,duration=420){
  if(!element||reduced.matches||!element.animate)return;
  for(const motion of element.getAnimations())if(motion.id==='hikari-reveal')motion.cancel();
  element.animate([{opacity:.15,translate:'0 '+offset+'px'},{opacity:1,translate:'0 0'}],
    {id:'hikari-reveal',duration,easing:motionEase});
}
function sectionEntrances(){
  if(!('IntersectionObserver' in window))return;
  const observer=new IntersectionObserver(entries=>{
    for(const entry of entries)if(entry.isIntersecting){
      soften(entry.target,14,610);observer.unobserve(entry.target);
    }
  },{threshold:.1});
  for(const element of document.querySelectorAll('.process-copy,.bench,.folio-head,.folio-display,.folio-copy'))observer.observe(element);
}
function washRenderer(picture){
  const canvas=cover.querySelector('.wash-surface'), context=canvas.getContext('2d');
  if(!context)return null;
  const mask=document.createElement('canvas'), paint=mask.getContext('2d');
  const paper=document.createElement('canvas');paper.width=paper.height=48;
  paper.getContext('2d').drawImage(picture,0,0,36,36,0,0,48,48);
  const grain=context.createPattern(paper,'repeat');
  let spread,openings,pixels,drawWidth,drawHeight,screenWidth,screenHeight;
  function prepare(){
    screenWidth=cover.clientWidth;screenHeight=cover.clientHeight;
    const scale=Math.min(1.25,1500/Math.max(screenWidth,screenHeight));
    canvas.width=Math.max(1,Math.round(screenWidth*scale));
    canvas.height=Math.max(1,Math.round(screenHeight*scale));
    mask.width=Math.max(2,Math.round(canvas.width*.34));mask.height=Math.max(2,Math.round(canvas.height*.34));
    drawWidth=Math.max(canvas.width,Math.min(canvas.height*picture.naturalWidth/picture.naturalHeight,canvas.width*1.18));
    drawHeight=Math.max(canvas.height,drawWidth*picture.naturalHeight/picture.naturalWidth);
    pixels=paint.createImageData(mask.width,mask.height);
    spread=new Float32Array(mask.width*mask.height);openings=new Float32Array(spread.length);
    // Each drop wets neighbouring paper fibres at a different time.
    const drops=[[.19,.35,0],[.47,.49,.12],[.77,.84,.14],[.79,.18,.19],[.08,.7,.22],[.89,.56,.24]];
    const aspect=Math.min(1.6,Math.max(.75,canvas.width/canvas.height));
    let lastSpread=0,lastOpening=0;
    for(let y=0;y<mask.height;y++)for(let x=0;x<mask.width;x++){
      const u=x/(mask.width-1),v=y/(mask.height-1),i=y*mask.width+x;
      const ripple=.026*Math.sin(u*23+Math.sin(v*15)*2.3)+.019*Math.cos(v*32+u*19)
        +.009*Math.sin(u*83-v*69)+.004*Math.cos(v*201+u*178);
      let arrival=2;
      for(const [cx,cy,delay] of drops)arrival=Math.min(arrival,delay+Math.hypot((u-cx)*aspect,v-cy));
      spread[i]=Math.max(.012,arrival+ripple);
      openings[i]=Math.max(.015,Math.min(Math.hypot((u-.49)*aspect,v-.51),
        .13+Math.hypot((u-.35)*aspect,v-.67),.19+Math.hypot((u-.68)*aspect,v-.35))+ripple*1.65);
      lastSpread=Math.max(lastSpread,spread[i]);lastOpening=Math.max(lastOpening,openings[i]);
    }
    for(let i=0;i<spread.length;i++){spread[i]/=lastSpread;openings[i]/=lastOpening}
  }
  return function draw(progress,revealing){
    if(screenWidth!==cover.clientWidth||screenHeight!==cover.clientHeight)prepare();
    const w=canvas.width,h=canvas.height;
    context.clearRect(0,0,w,h);
    context.drawImage(picture,(w-drawWidth)/2,(h-drawHeight)/2,drawWidth,drawHeight);
    const field=revealing?openings:spread;
    for(let i=0;i<field.length;i++)pixels.data[4*i+3]=255*clamp((progress*1.045-field[i])/.041);
    paint.putImageData(pixels,0,0);
    context.globalCompositeOperation=revealing?'destination-out':'destination-in';
    context.drawImage(mask,0,0,w,h);
    if(!revealing){
      context.globalCompositeOperation='destination-over';
      context.fillStyle=grain;context.fillRect(0,0,w,h);
    }
    context.globalCompositeOperation='source-over';
  };
}
async function finishCover(){
  if(!cover.open)return;
  const source=cover.querySelector('.wash-source'),mark=cover.querySelector('.overture-center');
  const heroAssets=[...document.querySelectorAll('.overture-seal,.brand img,.guide img,.sheet .art')];
  let ready=false;
  Promise.allSettled([...heroAssets.map(img=>img.decode()),document.fonts?.ready]).then(()=>{ready=true});
  try{await source.decode()}catch{cover.close();return}
  if(!cover.open)return;
  const draw=washRenderer(source);
  if(!draw){cover.close();return}
  const compact=matchMedia('(max-width:740px)').matches;
  const inkDuration=compact?490:940, releaseDuration=compact?360:740;
  const start=performance.now();let exitStart=null,frame=0,wasHeld=false;
  function tick(now){
    if(!cover.open||reduced.matches)return;
    const age=now-start;
    if(exitStart===null && ready && age>=(compact?570:1200))exitStart=now;
    const release=exitStart===null?0:clamp((now-exitStart)/releaseDuration);
    const uptake=clamp(age/inkDuration);
    if(!wasHeld || release>0)draw(release>0?phase(release,0,1):1-(1-uptake)**1.65,release>0);
    wasHeld=uptake===1;
    mark.style.opacity=phase(age,compact?140:320,compact?390:690)*(1-phase(release,0,.3));
    cover.querySelector('.overture-skip').style.opacity=1-phase(release,.2,.76);
    cover.classList.add('painting');
    if(release===1){cover.close();return}
    frame=requestAnimationFrame(tick);
  }
  cover.addEventListener('close',()=>cancelAnimationFrame(frame),{once:true});
  tick(start);
}
reduced.addEventListener('change',()=>{
  stopTravel();
  if(reduced.matches && cover.open)cover.close();
});
sectionEntrances();
finishCover();

const deskByline = document.querySelector('.desk-byline');
if (deskByline && 'IntersectionObserver' in window) {
  const bookEntrance = new IntersectionObserver(([entry], observer) => {
    if (entry.isIntersecting) {
      entry.target.classList.add('in-view');
      observer.unobserve(entry.target);
    }
  });
  bookEntrance.observe(deskByline);
}

if ('IntersectionObserver' in window) {
  const letter = document.querySelector('.project-letter');
  const postageEntrance = new IntersectionObserver(([entry], observer) => {
    if (entry.isIntersecting) {
      letter.classList.add('is-visible');
      observer.disconnect();
    }
  }, {threshold: .25});
  if(letter)postageEntrance.observe(letter);
}
