const $ = (selector) => document.querySelector(selector);
const scene = $('.scene'), sheet = $('.sheet'), guide = $('.guide'), intro = $('.intro');
const header = $('header'), footer = $('footer'), end = $('.case-end');
const dialog = $('#brief-dialog'), menu = $('#site-menu'), burger = $('.burger'), brief = $('#brief'), workLink = $('.work-link');
const bookClosing = $('.book-closing');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const touchLayout = matchMedia('(max-width:740px), (pointer:coarse) and (max-width:1024px)');
const posterArt = sheet.querySelector('.art');
const posterCopy = sheet.querySelector('.paper-content');
const clamp = n => Math.max(0, Math.min(1,n));
function phase(p,start,stop){const x=clamp((p-start)/(stop-start));return x*x*(3-2*x)}
let geometry, pending = false, finished = false, lastHeroProgress=-1, lastQuiet;
let canvasWidth=0,canvasHeight=0,resizeTimer;
function measure(){
  const w=scene.clientWidth,h=scene.clientHeight;
  sheet.style.width=''; sheet.style.height='';
  geometry={w,h,x:sheet.offsetLeft,y:sheet.offsetTop,sw:sheet.offsetWidth,sh:sheet.offsetHeight,travel:$('#journey').offsetHeight-h,
    gx:guide.offsetLeft,gw:guide.offsetWidth,gy:guide.offsetTop,gh:guide.offsetHeight};
  lastHeroProgress=-1;
  if(!touchLayout.matches){
    posterArt.style.transform='';posterCopy.style.transform='';
  }
  render();
}
function drawLandscape(w,h){
  const c=$('.landscape'), ratio=Math.min(devicePixelRatio||1,2);
  c.width=w*ratio;c.height=h*ratio;
  const ctx=c.getContext('2d');ctx.scale(ratio,ratio);
  let seed=77; const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
  for(let i=0;i<w*h/32;i++){ctx.fillStyle=rand()>.55?'#e8dac40b':'#00000019';ctx.fillRect(rand()*w,rand()*h,1,1)}
  for(let layer=0;layer<3;layer++){
    const base=h*(.89+layer*.045), peak=w*(.24-layer*.09), breadth=w*(.14+layer*.1);
    const ridge=x=>base-h*(.115-layer*.016)*Math.exp(-Math.pow(Math.abs(x-peak)/breadth,1.25)*2.4)+h*.011*Math.sin(x/w*39+layer)+h*.006*Math.sin(x/w*105);
    ctx.beginPath();for(let x=0;x<=w;x+=2){const y=ridge(x)+rand()*1.7;if(x===0)ctx.moveTo(x,y);else ctx.lineTo(x,y)}
    ctx.strokeStyle=['#a79470a6','#81735b85','#70624a88'][layer];ctx.lineWidth=.9;ctx.stroke();
    for(let i=0;i<Math.round(w*.32);i++){const x=rand()*w,y=ridge(x)+rand()*h*.03;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-(x<peak?1:-1)*rand()*12,y+rand()*6);ctx.strokeStyle='#a38d6436';ctx.stroke()}
  }
}
function render(){
  pending=false; if(!geometry)return;
  const {w,h,x,y,sw,sh,travel,gx,gw,gy,gh}=geometry;
  if(scrollY<travel+h && (canvasWidth!==w || canvasHeight!==h)){
    drawLandscape(w,h);canvasWidth=w;canvasHeight=h;
  }
  const p=clamp(scrollY/Math.max(1,travel)), quiet=reduced.matches;
  if(p===lastHeroProgress && quiet===lastQuiet)return;
  lastHeroProgress=p;lastQuiet=quiet;
  const arrival=quiet?1:phase(p,0,.24), zoom=quiet?(p>.68?1:0):phase(p,.4,.98);
  const away=quiet?zoom:phase(p,.43,.76);
  const margin=8+gh*.07;
  const point=Math.max(margin,x+sw*.065-gw);
  const rest=Math.max(margin,point-Math.min(28,w*.045));
  const shift=rest+(point-rest)*arrival-gx;
  guide.style.transform='translateX('+shift+'px) rotate('+((arrival-1)*4)+'deg)';
  guide.style.zIndex=zoom<.07?'5':'3';
  guide.style.opacity=1-phase(zoom,.01,.069);
  const finger=gy+.42*gh;
  workLink.style.position='absolute';
  workLink.style.top=(finger-y-sw*.023-17)+'px';
  const frameWidth=sw+(w-sw)*zoom,frameHeight=sh+(h-sh)*zoom;
  const placement='translate('+(-x*zoom)+'px,'+(-y*zoom)+'px) rotate('+(-3*(1-zoom))+'deg)';
  if(touchLayout.matches){
    // Grow the clipped print on its own layer. Keep the art proportional and the lettering at reading size.
    const sx=frameWidth/sw,sy=frameHeight/sh;
    const artHeight=sw*(posterArt.naturalHeight||1024)/(posterArt.naturalWidth||1536);
    const coverScale=Math.max(sx,frameHeight/artHeight);
    const dx=(frameWidth-sw*coverScale)*.55/sx,dy=(frameHeight-artHeight*coverScale)*.5/sy;
    sheet.style.transform=placement+' scale('+sx+','+sy+')';
    posterArt.style.transform='translate('+dx+'px,'+dy+'px) scale('+coverScale/sx+','+coverScale/sy+')';
    posterCopy.style.transform='scale('+1/sx+','+1/sy+')';
  }else{
    sheet.style.width=frameWidth+'px';sheet.style.height=frameHeight+'px';
    sheet.style.transform=placement;
  }
  intro.style.opacity=1-away;intro.style.transform='translateX('+(-away*4)+'%)';
  header.classList.toggle('compact',away>.2);
  footer.style.opacity=1-away;
  for(const el of [intro,footer]){el.inert=away>.9;el.style.visibility=away>=1?'hidden':''}
  $('.track i').style.transform='translateY('+Math.min(17,p*58)+'px)';
  workLink.style.textDecoration=arrival>.93?'underline':'none';workLink.style.textUnderlineOffset='5px';
  workLink.style.opacity=1-phase(zoom,.82,.96);
  const done=zoom>.96;
  if(done!==finished){
    const moveFocus=done && (document.activeElement===workLink||document.activeElement?.matches('header button[data-work]'));
    const backFocus=!done && document.activeElement===$('.return');
    finished=done;workLink.hidden=done;end.hidden=!done;
    if(moveFocus)$('.return').focus({preventScroll:true});
    if(backFocus)workLink.focus({preventScroll:true});
  }
}
function requestRender(){if(!pending){pending=true;requestAnimationFrame(render)}}
function go(fraction){travelTo(geometry.travel*fraction)}
addEventListener('scroll',requestRender,{passive:true});
addEventListener('resize',()=>{
  if(geometry && scene.clientWidth===geometry.w && scene.clientHeight===geometry.h)return;
  clearTimeout(resizeTimer);
  if(touchLayout.matches && geometry?.w===scene.clientWidth){
    resizeTimer=setTimeout(measure,150);return;
  }
  measure();
});
touchLayout.addEventListener('change',measure);
reduced.addEventListener('change',render);
const closeMenu=()=>{if(menu.open)menu.close()};
const menuRoutes=Array.from(menu.querySelectorAll('button[data-preview]'));
function previewRoute(route){
  menu.dataset.preview=route.dataset.preview;
  for(const item of menuRoutes)item.classList.toggle('is-preview',item===route);
}
for(const route of menuRoutes){
  route.addEventListener('pointerenter',e=>{if(e.pointerType!=='touch')previewRoute(route)});
  route.addEventListener('focus',()=>previewRoute(route));
}
burger.onclick=()=>{
  const activeSection=[$('#contact'),$('#services'),$('#approach'),$('#client-note'),$('#works')].find(section=>section.getBoundingClientRect().top<innerHeight*.5);
  const place=activeSection?.id==='works'?'work':activeSection?.id==='client-note'?'reviews':activeSection?.id || (finished?'work':'start');
  const current=menuRoutes.find(item=>item.dataset.preview===place);
  for(const item of menuRoutes){
    if(item===current)item.setAttribute('aria-current','location');
    else item.removeAttribute('aria-current');
  }
  previewRoute(current);menu.showModal();burger.setAttribute('aria-expanded','true');
};
menu.onclose=()=>burger.setAttribute('aria-expanded','false');
menu.onclick=e=>{if(e.target===menu){const r=menu.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeMenu()}};
document.querySelectorAll('[data-work]').forEach(button=>button.onclick=()=>{
  closeMenu();
  if(location.hash==='#works') $('#works').scrollIntoView();
  else location.hash='works';
});
$('.scroll').onclick=()=>go(scrollY/geometry.travel<.23?.28:1);
$('.brand').onclick=e=>{e.preventDefault();go(0)};
document.querySelectorAll('[data-start]').forEach(b=>b.onclick=()=>{closeMenu();go(0)});
for(const section of ['approach','services']){
  for(const b of document.querySelectorAll('[data-'+section+']'))b.onclick=()=>{
    closeMenu();$('#'+section+'-title').focus({preventScroll:true});
    travelTo(scrollY+$('#'+section).getBoundingClientRect().top);
  };
}
for(const b of document.querySelectorAll('[data-reviews]'))b.onclick=()=>{
  closeMenu();$('#client-note-title').focus({preventScroll:true});
  travelTo(scrollY+$('#client-note').getBoundingClientRect().top);
};
for(const b of document.querySelectorAll('[data-contact]'))b.onclick=()=>{
  closeMenu();panelExit?.cancel();setReview(false);
  if(dialog)dialog.showModal();
  if(b.dataset.kind){
    const caseTitle=b.closest('.portfolio-case')?.querySelector('h3');
    setReference(caseTitle ? caseTitle.textContent.trim() : '');
    projectForm.elements.kind.value=b.dataset.kind;
    if(bookClosing)projectForm.elements.kind.dispatchEvent(new Event('change'));
    projectForm.dispatchEvent(new Event('input'));
  }
  $('#brief-heading').focus({preventScroll:true});
  if(bookClosing)$('#contact').scrollIntoView({behavior:reduced.matches?'instant':'smooth'});
};
function initWorkAlbum() {
  const spread = $('#open-leaf');
  const comparison = spread.querySelector('.comparison-range');
  comparison?.addEventListener('input', () => {
    comparison.parentElement.style.setProperty('--boundary',comparison.value+'%');
    comparison.setAttribute('aria-valuetext','Схема занимает '+comparison.value+'%');
  });
  const tabs = [...spread.querySelectorAll('[data-album-page]')];
  const plates = [...spread.querySelectorAll('.album-plate')];
  const captions = [...spread.querySelectorAll('.album-copy')];
  const turn = spread.querySelector('.turn-leaf');
  const pencil = spread.querySelector('.album-pencil');
  function selectPage(index) {
    spread.dataset.sheet = String(index);
    tabs.forEach((tab, i) => {
      tab.setAttribute('aria-pressed', String(i === index));
      plates[i].hidden = captions[i].hidden = i !== index;
    });
    turn.textContent = index === tabs.length-1 ? 'Вернуться к первому листу' : 'Следующий лист';
  }
  tabs.forEach((tab, i) => tab.addEventListener('click', () => selectPage(i)));
  turn.addEventListener('click', () => selectPage((Number(spread.dataset.sheet)+1) % tabs.length));
  pencil.addEventListener('click', () => {
    const enabled = spread.dataset.notes !== 'true';
    spread.dataset.notes = String(enabled);
    pencil.setAttribute('aria-pressed', String(enabled));
  });
  $('[data-open-leaf]').addEventListener('click', () => {
    spread.focus({preventScroll:true});
    spread.scrollIntoView({behavior:reduced.matches?'instant':'smooth'});
  });
}
initWorkAlbum();
dialog?.addEventListener('click',e=>{if(e.target===dialog){const box=dialog.getBoundingClientRect();if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)dialog.close()}});
const projectForm=$('#project-form'), replyTo=$('#reply-to'), review=$('.brief-review');
function setReview(show){
  $('#request-receipt').hidden=true;projectForm.hidden=show;review.hidden=!show;$('.status').textContent='';
  if(bookClosing){
    $('#brief-heading').innerHTML=show?'Ваша <em>открытка.</em>':'Напишите <em>Даниру.</em>';
    const envelope = $('.outgoing-envelope b');
    if(envelope && show) envelope.textContent = projectForm.elements.kind.selectedOptions[0]?.text || '';
    return;
  }
  $('#brief-heading').innerHTML=show?'Ваша <em>заявка.</em>':'Расскажите <br>о <em>проекте.</em>';
  dialog.scrollTop=0;
}
let panelExit=null;
function changeBriefStep(show){
  panelExit?.cancel();
  function commit(){
    if(dialog && !dialog.open)return;
    setReview(show);
    (show?$('#send-request'):brief).focus({preventScroll:!bookClosing});
  }
  if(reduced.matches){commit();return}
  const old=show?projectForm:review;
  const fade=old.animate([{opacity:1},{opacity:0}],{duration:145,easing:'ease-in'});
  panelExit=fade;
  fade.finished.then(commit,()=>{}).finally(()=>{if(panelExit===fade)panelExit=null});
}
dialog?.addEventListener('close',()=>panelExit?.cancel());
const referenceBox=projectForm.querySelector('.brief-reference');
const referenceName=referenceBox.querySelector('strong');
function setReference(name){
  referenceName.textContent=name;
  referenceBox.hidden=!name;
}
referenceBox.querySelector('button').onclick=()=>{
  setReference('');
  projectForm.dispatchEvent(new Event('input'));
  brief.focus();
};
const letterDraft = $('#letter-draft');
function readDraft(){
  return {task:brief.value,reply:replyTo.value,kind:projectForm.elements.kind.value,reference:referenceName.textContent};
}
try{
  const draft=JSON.parse(sessionStorage.getItem('hikari-project')||'{}');
  brief.value=draft.task||sessionStorage.getItem('hikari-brief')||'';
  setReference(typeof draft.reference==='string'?draft.reference:'');
  replyTo.value=draft.reply||'';projectForm.elements.kind.value=draft.kind||(bookClosing?'Лендинг':'');
}catch{}
if(letterDraft)letterDraft.value = brief.value;
const mandatoryFields=[brief,replyTo];
const requiredMessage=new Map([
  [brief,'Опишите в двух словах, какой сайт нужен.'],
  [replyTo,'Укажите Telegram, email или телефон для ответа.']
]);
function validateField(field) {
  const error=field.value.trim()?'':requiredMessage.get(field);
  field.setCustomValidity(error);
  field.setAttribute('aria-invalid',String(Boolean(error)));
  const note=document.getElementById(field.id+'-error');
  if(note && note.textContent!==error)note.textContent=error;
  return !error;
}
function validateRequest() {
  const invalid=mandatoryFields.filter(field=>!validateField(field));
  if(invalid.length)invalid[0].focus();
  return invalid.length===0;
}
for(const field of mandatoryFields){
  field.addEventListener('blur',()=>validateField(field));
  field.addEventListener('input',()=>{
    if(field.getAttribute('aria-invalid')==='true')validateField(field);
  });
}
projectForm.noValidate=true;
letterDraft?.addEventListener('input', () => {
  brief.value = letterDraft.value;
  projectForm.dispatchEvent(new Event('input'));
});
projectForm.oninput=()=>{
  if(letterDraft)letterDraft.value = brief.value;
  try{sessionStorage.setItem('hikari-project',JSON.stringify(readDraft()))}catch{}
};
projectForm.onsubmit=e=>{
  e.preventDefault();
  if(!validateRequest())return;
  const {kind,task,reply,reference}=readDraft();
  $('#send-request').textContent=reply.trim() ? 'Оставить заявку' : 'Добавить контакт';
  $('.delivery-note').textContent=reply.trim() ? 'Заявку получу я, Даниру. Ответ отправлю на указанный вами контакт.' : 'Для заявки на сайте добавьте контакт для ответа. Также можно написать мне в Telegram.';
  const lines=['Здравствуйте! Хочу обсудить сайт.',kind?'Тип сайта: '+kind:'',reference?'Ориентир из портфолио: «'+reference+'»':'','',task.trim(),reply.trim()?'\nДля ответа: '+reply.trim():''];
  const message=lines.join('\n').replace(/\n{3,}/g,'\n\n').trim();
  $('.review-summary').textContent=message;
  if(staticHost)$('.delivery-note').textContent='Заявка откроется в Telegram с готовым текстом. Останется нажать «Отправить».';
  const telegram=new URL('https://t.me/bestysad');
  telegram.searchParams.set('text',message);$('#deliver').href=telegram.href;
  changeBriefStep(true);
};
const staticHost=/\.github\.io$/.test(location.hostname);
if(staticHost){
  $('#send-request').hidden=true;
  $('#deliver').classList.replace('text-action','brief-submit');$('#deliver').classList.add('btn-primary');
  $('#deliver').textContent='Отправить в Telegram';
}
let sendingRequest=false, attempt=null;
try {attempt=JSON.parse(sessionStorage.getItem('hikari-attempt'));} catch {}
$('#send-request').onclick=async()=>{
  if(sendingRequest)return;
  const draft=readDraft();
  if(!draft.task.trim() || !draft.reply.trim()){
    setReview(false);validateRequest();return;
  }
  const signature=JSON.stringify(draft);
  if(attempt?.signature!==signature){
    attempt={signature,id:crypto.randomUUID()};
    try{sessionStorage.setItem('hikari-attempt',JSON.stringify(attempt));}catch{}
  }
  const button=$('#send-request'),edit=$('#edit-brief');
  sendingRequest=true;button.disabled=edit.disabled=true;
  button.textContent='Отправляем…';$('.status').textContent='';
  try {
    const endpoint=location.protocol==='file:'?'https://daniru-hikari-scene.whimsicalmarch32.chatgpt.site/api/requests':'/api/requests';
    const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...draft,id:attempt.id}),signal:AbortSignal.timeout(20000)});
    if(!response.ok)throw Error('request');
    const result=await response.json();
    if(result.received!==true||result.id!==attempt.id)throw Error('receipt');
    review.hidden=true;
    $('#brief-heading').innerHTML='До <em>связи.</em>';
    const receipt=$('#request-receipt');
    receipt.querySelector('p').textContent='Спасибо за рассказ о проекте. Ваш контакт для ответа — '+draft.reply.trim()+'.';
    receipt.hidden=false;receipt.focus({preventScroll:true});
    projectForm.reset();brief.value='';replyTo.value='';setReference('');
    try{sessionStorage.removeItem('hikari-project');sessionStorage.removeItem('hikari-brief');sessionStorage.removeItem('hikari-attempt');}catch{}
    attempt=null;
  }catch{
    $('.status').textContent='Подтверждение пока не получено. Текст сохранён в форме. Попробуйте отправить ещё раз.';
  }finally{
    sendingRequest=false;button.disabled=edit.disabled=false;button.textContent='Оставить заявку';
  }
};
$('#new-request').onclick=()=>{setReview(false);projectForm.elements.kind.value=printWords[formatChoices[selectedPrint].value][0];projectForm.elements.kind.dispatchEvent(new Event('change'));brief.focus();};
$('#edit-brief').onclick=()=>changeBriefStep(false);
const formatChoices=Array.from(document.querySelectorAll('#format-picker input'));
const formatBrush = document.querySelector('.format-brush');
function placeFormatBrush() {
  if (!formatBrush) return;
  const row = formatChoices.find(input => input.checked)?.closest('label');
  if (row?.offsetHeight) formatBrush.style.setProperty('--brush-y', (row.offsetTop + row.offsetHeight / 2) + 'px');
}
if (formatBrush) {
  placeFormatBrush();
  if ('ResizeObserver' in window) new ResizeObserver(placeFormatBrush).observe(formatBrush.parentElement);
}
const prints=Array.from(document.querySelectorAll(bookClosing?'.book-proof':'.art-print'));
const printWords={
  landing:['Лендинг','Обсудить лендинг',$('.folio-description')?.textContent || ''],
  store:['Магазин','Обсудить магазин','Для ассортимента, который хочется рассмотреть. Покупатель сравнит товары, выберет нужный вариант и оформит заказ.'],
  company:['Сайт компании','Обсудить сайт компании','Для бизнеса с несколькими направлениями. Покажем услуги, команду и проекты так, чтобы клиент нашёл специалиста по своей задаче.'],
  profile:['Сайт-визитка','Обсудить визитку','Для личной практики. Соберём знакомство с вами, избранные работы и контакты на одной странице, которой легко поделиться.']
};
const visitorSteps={
  landing:['Увидеть афишу','Выбрать сеанс','Купить билет'],
  store:['Открыть каталог','Выбрать изделие','Оформить заказ'],
  company:['Найти услугу','Посмотреть проекты','Запросить встречу'],
  profile:['Узнать автора','Посмотреть серию','Написать фотографу']
};
const routeLabels = [...document.querySelectorAll('.client-route button')];
const routeNotes = {
  landing: [$('#route-detail').textContent,'Расписание помогает сравнить дни и выбрать подходящее время.','Выбранный сеанс переходит в заказ вместе с датой и временем.'],
  store: ['В каталоге видны форма изделия, глазурь и цена.','В карточке можно рассмотреть фактуру и сверить размеры.','В корзине покупатель проверяет количество и выбирает доставку.'],
  company: ['Названия услуг помогают найти нужное направление бюро.','У каждой услуги есть пример проекта с задачей и чертежами.','В форме запроса уже указана услуга, которой человек заинтересовался.'],
  profile: ['Портрет и короткое знакомство дают представление об авторе.','Фотографии собраны в серии, чтобы заказчик мог выбрать близкий стиль.','От понравившейся серии можно перейти к обсуждению съёмки.']
};
const routeSpecimens = {
  landing: [['Афиша','Вечер в театре'],['Сеансы','18:00  ·  20:00'],['Входной билет','Партер · ряд 3']],
  store: [['Коллекция','Керамика ручной работы'],['Карточка изделия','Кувшин · синяя глазурь'],['Корзина','1 изделие · доставка']],
  company: [['Услуги бюро','Частные дома'],['Проект','Дом у соснового леса'],['Запрос встречи','Обсудить проект дома']],
  profile: [['Фотограф','Портретная съёмка'],['Серия снимков','Свет у окна'],['Письмо автору','Хочу похожую съёмку']]
};
const routeSample = document.createElement('div');
if(bookClosing){
  routeSample.className = 'route-specimen';
  routeSample.innerHTML = '<i aria-hidden="true"></i><div><small></small><b></b></div>';
  $('#route-detail').before(routeSample);
}
let specimenMotion;
function showRouteStep(format, index) {
  routeLabels.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
  $('#route-detail').textContent = routeNotes[format][index];
  if(bookClosing){
    const [type,caption] = routeSpecimens[format][index];
    routeSample.dataset.step = String(index);
    routeSample.querySelector('small').textContent = type;
    routeSample.querySelector('b').textContent = caption;
    specimenMotion?.cancel();
    if(!reduced.matches)specimenMotion = routeSample.animate([
      {opacity:.55,transform:'translateY(7px) rotate(-1deg)'},{opacity:1,transform:'none'}
    ], {duration:330,easing:'ease-out'});
  }
}
if(bookClosing)showRouteStep($('#services').dataset.print,0);
routeLabels.forEach((button,index) => button.addEventListener('click', () => {
  showRouteStep($('#services').dataset.print, index);
}));
let selectedPrint=0, paperMotion=null;
function selectPrint(index,direction){
  const next=(index+prints.length)%prints.length;
  if(next===selectedPrint)return;
  if(paperMotion)paperMotion.cancel();
  const previous=prints[selectedPrint], active=prints[next];
  const name=formatChoices[next].value, [kind,action,description]=printWords[name];
  if(bookClosing){
    previous.hidden=true;active.hidden=false;
    selectedPrint=next;formatChoices[next].checked=true;
    placeFormatBrush();
    const label=$('.mobile-format-title');
    if(label){
      label.textContent=formatChoices[next].parentElement.textContent.trim();
      $('.mobile-format-count').textContent=(next+1)+' / '+prints.length;
      const tip = $('.format-brush-mini svg');
      if (tip?.getClientRects().length && !reduced.matches) {
        tip.getAnimations().forEach(animation => animation.cancel());
        tip.animate([{transform:'rotate(-30deg) translateY(-3px)'},{transform:'rotate(-17deg)'}],{duration:290,easing:'ease-out'});
      }
    }
    $('#services').dataset.print=name;
    routeLabels.forEach((label,i)=>{label.textContent=visitorSteps[name][i]});
    showRouteStep(name,0);
    $('.folio-order').dataset.kind=kind;
    $('.folio-order').textContent=action;
    return;
  }
  previous.classList.remove('active');previous.setAttribute('aria-hidden','true');
  active.classList.add('active');active.removeAttribute('aria-hidden');
  if(!reduced.matches){
    previous.classList.add('turning');
    const turn=previous.animate([
      {transform:'rotate(-3deg)',opacity:1},
      {transform:'translateX('+(-23*direction)+'%) rotate('+(-9*direction)+'deg) rotateY('+(32*direction)+'deg)',opacity:0}
    ],{duration:520,easing:'cubic-bezier(.32,.08,.18,1)'});
    paperMotion=turn;
    turn.finished.catch(()=>{}).then(()=>{previous.classList.remove('turning');if(paperMotion===turn)paperMotion=null});
  }
  selectedPrint=next;formatChoices[next].checked=true;
  $('#services').dataset.print=name;$('.folio-description').textContent=description;
  routeLabels.forEach((label,i)=>{label.textContent=visitorSteps[name][i]});
  showRouteStep(name, 0);
  $('.letter-button').dataset.kind=kind;
  $('.folio-order').dataset.kind=kind;$('.folio-order').textContent=action;
  $('.print-count').textContent=(next+1)+' / '+prints.length;
  soften($('.folio-description'),5);soften($('.client-route ol'),4);
}
formatChoices.forEach((choice,index)=>choice.onchange=()=>{
  selectPrint(index,Math.sign(index-selectedPrint));
  if(bookClosing){
    projectForm.elements.kind.value=printWords[choice.value][0];
    projectForm.dispatchEvent(new Event('input'));
    setReview(false);
  }
});
function enhanceFormatPicker(select) {
  const host = select.closest('.kind-picker');
  if (!host) return;
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'kind-toggle';
  button.id = 'letter-format-button';
  button.setAttribute('role', 'combobox');
  button.setAttribute('aria-haspopup', 'listbox');
  button.setAttribute('aria-expanded', 'false');
  button.setAttribute('aria-labelledby', 'letter-format-label letter-format-value');
  const value = document.createElement('span');
  value.id = 'letter-format-value';
  button.append(value);
  const list = document.createElement('div');
  list.className = 'kind-list';
  list.id = 'letter-format-options';
  list.hidden = true;
  list.setAttribute('role', 'listbox');
  list.setAttribute('aria-labelledby', 'letter-format-label');
  button.setAttribute('aria-controls', list.id);
  const options = Array.from(select.options, (option, index) => {
    const row = document.createElement('div');
    row.id = 'letter-option-' + index;
    row.tabIndex = -1;
    row.setAttribute('role','option');
    row.textContent = option.text;
    list.append(row);
    return row;
  });
  host.append(button,list);
  select.hidden = true;
  document.getElementById('letter-format-label').htmlFor = button.id;
  let active = 0;
  function sync() {
    value.textContent = select.selectedOptions[0]?.text || '';
    options.forEach((row,i) => row.setAttribute('aria-selected', String(i === select.selectedIndex)));
  }
  function highlight(index) {
    active = Math.max(0, Math.min(index, options.length-1));
    options.forEach((row,i) => row.classList.toggle('is-highlighted', i === active));
    button.setAttribute('aria-activedescendant', options[active].id);
    const row = options[active];
    if(row.offsetTop < list.scrollTop) list.scrollTop = row.offsetTop;
    if(row.offsetTop + row.offsetHeight > list.scrollTop + list.clientHeight)
      list.scrollTop = row.offsetTop + row.offsetHeight - list.clientHeight;
  }
  function positionList() {
    if(list.hidden) return;
    const rect = button.getBoundingClientRect();
    const above = Math.max(0,rect.top - 12);
    const below = Math.max(0,document.documentElement.clientHeight - rect.bottom - 12);
    const up = below < list.scrollHeight + 6 && above > below;
    host.classList.toggle('opens-up',up);
    list.style.maxHeight = Math.max(44,up ? above : below) + 'px';
  }
  let positionFrame=0;
  function schedulePosition() {
    if(!positionFrame)positionFrame=requestAnimationFrame(()=>{
      positionFrame=0;
      positionList();
    });
  }
  function close() {
    list.hidden = true;
    button.setAttribute('aria-expanded','false');
    button.removeAttribute('aria-activedescendant');
    window.removeEventListener('resize',schedulePosition);
    window.removeEventListener('scroll',schedulePosition);
    cancelAnimationFrame(positionFrame);
    positionFrame=0;
  }
  function open() {
    list.hidden = false;
    button.setAttribute('aria-expanded','true');
    positionList();
    highlight(select.selectedIndex);
    window.addEventListener('resize',schedulePosition);
    window.addEventListener('scroll',schedulePosition,{passive:true});
  }
  function choose(index) {
    select.selectedIndex = index;
    select.dispatchEvent(new Event('input',{bubbles:true}));
    select.dispatchEvent(new Event('change',{bubbles:true}));
    close();
    button.focus({preventScroll:true});
  }
  button.addEventListener('click',() => list.hidden ? open() : close());
  list.addEventListener('pointerdown',e => { if(e.pointerType === 'mouse') e.preventDefault(); });
  list.addEventListener('click', e => {
    const index = options.indexOf(e.target.closest('[role=option]'));
    if(index >= 0) choose(index);
  });
  document.addEventListener('pointerdown', e => {if(!list.hidden && !host.contains(e.target))close();});
  host.addEventListener('focusout',e => {if(!host.contains(e.relatedTarget))close();});
  button.addEventListener('keydown', e => {
    const expanded = !list.hidden;
    if(e.key === 'Tab') { close(); return; }
    if(e.key === 'Escape' && expanded) {e.preventDefault();close();return;}
    if(['Enter',' '].includes(e.key)) {e.preventDefault();expanded ? choose(active) : open();return;}
    const step = {ArrowDown:1,ArrowUp:-1}[e.key];
    if(step || e.key === 'Home' || e.key === 'End') {
      e.preventDefault();
      if(!expanded) open();
      if(e.key === 'Home') highlight(0);
      else if(e.key === 'End') highlight(options.length-1);
      else if(expanded) highlight(active+step);
    } else if(e.key.length === 1 && !e.ctrlKey && !e.altKey && !e.metaKey) {
      const i = options.findIndex(row => row.textContent.toLowerCase().startsWith(e.key.toLowerCase()));
      if(i >= 0) { e.preventDefault(); if(!expanded)open(); highlight(i); }
    }
  });
  projectForm.addEventListener('input',sync);
  select.addEventListener('change',sync);
  sync();
}
if(bookClosing){
  const stationery = projectForm.closest('.letter-paper');
  enhanceFormatPicker(projectForm.elements.kind);
  function updatePostage() {
    const selected = formatChoices.find(choice => printWords[choice.value][0] === projectForm.elements.kind.value);
    const format = selected?.value || 'undecided';
    if(stationery.dataset.format === format)return;
    stationery.dataset.format = format;
    if(!reduced.matches)stationery.querySelector('.project-stamp').animate([
      {transform:'translateY(-3px) rotate(0deg)',opacity:.65},
      {transform:'rotate(5deg)',opacity:1}
    ],{duration:320,easing:'ease-out'});
  }
  const syncTabs=()=>{
    const i=formatChoices.findIndex(choice=>printWords[choice.value][0]===projectForm.elements.kind.value);
    if(i>=0)selectPrint(i,Math.sign(i-selectedPrint));
    updatePostage();
  };
  projectForm.addEventListener('input',updatePostage);
  projectForm.elements.kind.addEventListener('change',syncTabs);
  syncTabs();
}
function turnFormat(step){
  selectPrint(selectedPrint+step,step);
  if(bookClosing){
    projectForm.elements.kind.value=printWords[formatChoices[selectedPrint].value][0];
    projectForm.dispatchEvent(new Event('input'));setReview(false);
  }
}
for(const button of document.querySelectorAll('[data-turn]'))button.onclick=()=>turnFormat(Number(button.dataset.turn));
$('.mobile-format-head')?.addEventListener('keydown',event=>{
  if(event.key!=='ArrowLeft' && event.key!=='ArrowRight')return;
  event.preventDefault();turnFormat(event.key==='ArrowLeft'?-1:1);
});
const stack=bookClosing?$('.book-proof').parentElement:$('.folio-stack');
let dragStart=null;
stack.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0||(bookClosing&&!e.target.closest('.book-proof')))return;
  dragStart={id:e.pointerId,x:e.clientX,y:e.clientY};stack.setPointerCapture(e.pointerId);
};
stack.onpointerup=e=>{
  if(!dragStart||dragStart.id!==e.pointerId)return;
  const dx=e.clientX-dragStart.x, dy=e.clientY-dragStart.y;dragStart=null;
  if(Math.abs(dx)>35 && Math.abs(dx)>Math.abs(dy)*1.4){
    turnFormat(dx<0?1:-1);
  }
};
stack.onlostpointercapture=stack.onpointercancel=()=>{dragStart=null};

// A short seal impression marks a mouse press on a page action.
const stampMotion = matchMedia('(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference) and (forced-colors:none)');
document.addEventListener('pointerdown', event => {
  if (!stampMotion.matches || event.pointerType !== 'mouse' || event.button !== 0) return;
  if (!event.target.closest('a,button,label') || event.target.closest('dialog')) return;
  const mark = document.createElement('i');
  mark.className = 'cursor-impression';
  mark.setAttribute('aria-hidden', 'true');
  mark.style.left = event.clientX + 'px';
  mark.style.top = event.clientY + 'px';
  document.body.append(mark);
  const impression = mark.animate([
    {transform:'translate(-50%,-50%) rotate(-12deg) scale(.65)', opacity:.9},
    {transform:'translate(-50%,-50%) rotate(-12deg) scale(1.18)', opacity:0}
  ], {duration:330, easing:'ease-out'});
  impression.onfinish = impression.oncancel = () => mark.remove();
}, {passive:true});
$('#copy-message').onclick=async()=>{
  const summary=$('.review-summary');
  try{await navigator.clipboard.writeText(summary.textContent);$('.status').textContent='Текст заявки скопирован.'}
  catch{const range=document.createRange();range.selectNodeContents(summary);const selection=getSelection();selection.removeAllRanges();selection.addRange(range);$('.status').textContent='Текст выделен. Выберите «Копировать».'}
};
measure();$('.guide img').addEventListener('load',measure);document.fonts.ready.then(measure);

function setupPortfolioAlbum(){
  const album=document.getElementById('works');
  const stage=album.querySelector('.portfolio-inner');
  const pages=[...album.querySelectorAll('.portfolio-case')];
  const controls=[...album.querySelectorAll('[data-album-step]')];
  const count=album.querySelector('.album-count');
  const anchors=pages.map(page=>{
    const marker=document.createElement('span');
    marker.className='album-anchor';
    marker.id=page.id;
    page.removeAttribute('id');
    marker.setAttribute('aria-hidden','true');
    album.insertBefore(marker,stage);
    return marker;
  });
  album.classList.add('is-album');
  /* Альбом листается столько раз, сколько в нём работ: каждый лист переворачивается на своём отрезке прокрутки. */
  const turns=Math.max(1,pages.length-1);
  album.style.setProperty('--turn-distance','calc('+turns+' * '+(turns>3?'64svh':turns>1?'82svh':'120svh')+')');
  pages.forEach((page,i)=>{page.style.zIndex=String(pages.length-i)});
  let active=-1, frame=0, previous=-1;
  let travel=1,spill=0;
  function paint(){
    frame=0;
    const offset=album.getBoundingClientRect().top;
    const position=clamp((-offset-spill)/Math.max(1,travel))*turns;
    const leaf=Math.min(turns-1,Math.floor(position));
    const t=(touchLayout.matches||reduced.matches)?Number(position-leaf>=.5):phase(position-leaf,.19,.79);
    if(leaf+t===previous)return;
    previous=leaf+t;
    pages.forEach((page,i)=>{
      if(touchLayout.matches){
        page.style.transform=page.style.filter='none';
        page.style.visibility='visible';
      }else if(i===leaf){
        const lift=Math.sin(t*Math.PI);
        page.style.transform='translate3d('+(-104*t)+'%,'+(-5*lift)+'%,0) rotateY('+(-35*lift)+'deg) rotate('+(-4*lift)+'deg)';
        page.style.filter='none';
        page.style.visibility=t>=1?'hidden':'visible';
      }else if(i===leaf+1){
        page.style.transform='translateY('+(1-t)*1.2+'%) scale('+(.968+.032*t)+')';
        page.style.filter=t===1?'none':'brightness('+(.78+.22*t)+')';
        page.style.visibility='visible';
      }else{
        page.style.transform='translateY(1.2%) scale(.968)';
        page.style.filter='brightness(.78)';
        page.style.visibility='hidden';
      }
    });
    const next=leaf+(t>=.5?1:0);
    if(next===active)return;
    if(active>=0&&pages[active].contains(document.activeElement))controls[next===pages.length-1?0:next===0?1:next>active?1:0].focus({preventScroll:true});
    active=next;
    pages.forEach((page,i)=>{page.inert=i!==active;page.setAttribute('aria-hidden',String(i!==active))});
    count.textContent=(active+1)+' / '+pages.length;
    controls.forEach(button=>button.setAttribute('aria-disabled',String(!pages[active+Number(button.dataset.albumStep)])));
  }
  function requestPaint(){if(!frame)frame=requestAnimationFrame(paint)}
  function measureAlbum(){
    const stageHeight=stage.offsetHeight;
    travel=album.offsetHeight-stageHeight;
    spill=Math.max(0,stageHeight-(touchLayout.matches?scene.clientHeight:innerHeight));
    album.style.setProperty('--album-spill',spill+'px');
    anchors.forEach((anchor,i)=>{anchor.style.top=i?(spill+travel*i/turns)+'px':'0'});
    previous=-1;requestPaint();
  }
  for(const button of controls)button.addEventListener('click',()=>{
    const target=anchors[active+Number(button.dataset.albumStep)];
    if(target)travelTo(scrollY+target.getBoundingClientRect().top);
  });
  window.addEventListener('scroll',requestPaint,{passive:true});
  window.addEventListener('resize',measureAlbum);
  if('ResizeObserver' in window)new ResizeObserver(measureAlbum).observe(stage);
  reduced.addEventListener('change',measureAlbum);
  measureAlbum();paint();
}
setupPortfolioAlbum();

const entryUrl = new URL(location.href);
const briefCase = entryUrl.searchParams.get('brief');
if (briefCase && /^[\w-]+$/.test(briefCase)) {
  let caseButton = document.querySelector(`[aria-labelledby="${briefCase}-title"] .case-enquiry`);
  // Работы нет в альбоме главной: её название и формат берём из списка у ссылки «Все работы».
  let listed = null;
  if (!caseButton) {
    try { listed = JSON.parse(document.querySelector('[data-brief-works]').dataset.briefWorks)[briefCase]; } catch {}
    if (listed) caseButton = document.querySelector('.case-enquiry');
  }
  if (caseButton) {
    caseButton.click();
    if (listed) {
      setReference(listed[0]);
      projectForm.elements.kind.value = listed[1];
      if(bookClosing)projectForm.elements.kind.dispatchEvent(new Event('change'));
      projectForm.dispatchEvent(new Event('input'));
    }
    entryUrl.searchParams.delete('brief');
    if(bookClosing)entryUrl.hash='contact';
    try { history.replaceState(history.state, '', entryUrl.href); } catch {}
  }
}
