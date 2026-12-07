const studyServices = document.getElementById('services');
const studyTerms = [...document.querySelectorAll('#terms dd')];
const serviceTerms = {
  landing: studyTerms.map(field => field.textContent),
  store: ['Каталог, карточка товара, корзина и оформление заказа.','Список товаров с ценами, фото и условиями доставки.','Магазин и панель, где можно обновлять цены и товары.','По числу типов товаров, способам оплаты и доставки.'],
  company: ['Структура разделов, страницы услуг и проектов, формы связи.','Список направлений, примеры проектов и материалы о команде.','Сайт компании с разделами, которые можно пополнять.','По числу уникальных страниц, языкам и интеграциям.'],
  profile: ['Авторская страница с услугами, избранными работами и контактами.','Короткий рассказ о себе, портрет и несколько работ.','Персональная страница, ссылку на которую можно дать клиенту.','По объёму портфолио и способу записи на встречу.']
};
function updateStudyTerms() {
  const terms = serviceTerms[studyServices.dataset.print];
  studyTerms.forEach((field, index) => { field.textContent = terms[index]; });
}
new MutationObserver(updateStudyTerms).observe(studyServices, {attributes:true, attributeFilter:['data-print']});

function initReviewSlider() {
  const slider = document.querySelector('.letter-slider');
  const stack = slider.querySelector('.letter-stack');
  const papers = [...stack.querySelectorAll('.review-paper')];
  const counter = slider.querySelector('.review-position');
  const quiet = matchMedia('(prefers-reduced-motion: reduce)');
  let current = 0;
  let swipe = null;
  const selectors = [...slider.closest('.client-letter').querySelectorAll('.review-prints button')];
  selectors.forEach((button,i) => button.addEventListener('click', () => { if(i !== current) move(i-current); }));

  function move(step) {
    const previous = papers[current];
    current = (current + step + papers.length) % papers.length;
    const incoming = papers[current];
    selectors.forEach((button,i) => button.setAttribute('aria-pressed',String(i === current)));
    step = Math.sign(step);
    papers.forEach(paper => {
      paper.getAnimations().forEach(animation => animation.cancel());
      paper.style.zIndex = paper === incoming ? '2' : '0';
      paper.inert = paper !== incoming;
      paper.setAttribute('aria-hidden', String(paper !== incoming));
    });
    counter.textContent = (current + 1) + ' из ' + papers.length;
    if (quiet.matches) return;
    previous.animate([
      {visibility:'visible', opacity:1},
      {visibility:'visible', opacity:0, transform:'translateX('+(-step*7)+'%) rotate('+(-step*3)+'deg)'}
    ], {duration:280, easing:'ease-out'});
    incoming.animate([
      {opacity:0, transform:'translate('+step*15+'%, -5%) rotate('+step*5+'deg)'},
      {opacity:1, transform:'translate(0,0) rotate(-1.3deg)'}
    ], {duration:470, easing:'cubic-bezier(.2,.7,.2,1)'});
  }

  slider.querySelectorAll('[data-review-step]').forEach(button => {
    button.addEventListener('click', () => move(Number(button.dataset.reviewStep)));
  });
  slider.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    move(event.key === 'ArrowLeft' ? -1 : 1);
  });
  stack.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    swipe = {id:event.pointerId, x:event.clientX, y:event.clientY};
    stack.setPointerCapture(event.pointerId);
  });
  stack.addEventListener('pointerup', event => {
    if (!swipe || event.pointerId !== swipe.id) return;
    const dx = event.clientX - swipe.x, dy = event.clientY - swipe.y;
    swipe = null;
    if (Math.abs(dx) > 38 && Math.abs(dx) > Math.abs(dy)*1.3) move(dx < 0 ? 1 : -1);
  });
  stack.addEventListener('lostpointercapture', () => { swipe = null; });
}
initReviewSlider();
