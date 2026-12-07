// Объединённая версия: активный пункт верхнего меню, цена выбранного формата и переход к блоку вопросов.
// Подключается после scene.js и пользуется его функциями travelTo и closeMenu.
(() => {
  const find = selector => document.querySelector(selector);

  // Цена и срок меняются вместе с форматом в книге «Что вы запускаете?».
  const services = find('#services'), price = find('.format-price');
  if (services && price) {
    const words = JSON.parse(price.dataset.prices);
    const show = () => {
      const [sum, term] = words[services.dataset.print] || words.landing;
      price.querySelector('b').textContent = sum;
      price.querySelector('span').textContent = term;
    };
    new MutationObserver(show).observe(services, {attributes: true, attributeFilter: ['data-print']});
    show();
  }

  // Переход к вопросам из шапки, подвала и меню.
  const faq = find('#faq');
  for (const link of document.querySelectorAll('[data-faq]')) link.addEventListener('click', event => {
    event.preventDefault();
    closeMenu();
    find('#faq-title').focus({preventScroll: true});
    travelTo(scrollY + faq.getBoundingClientRect().top);
  });

  // Пункт шапки, соответствующий разделу на экране.
  const items = [...document.querySelectorAll('.top-nav [data-spot]')];
  if (!items.length) return;
  const spots = [['services', '.closing-edition'], ['faq', '#faq'], ['approach', '#approach'], ['reviews', '#client-note'], ['work', '#works']]
    .map(([name, selector]) => [name, find(selector)]).filter(([, section]) => section);
  let waiting = false, current = '';
  function mark() {
    waiting = false;
    const here = spots.find(([, section]) => section.getBoundingClientRect().top < innerHeight * .5)?.[0] || '';
    if (here === current) return;
    current = here;
    for (const item of items) {
      if (item.dataset.spot === here) item.setAttribute('aria-current', 'true');
      else item.removeAttribute('aria-current');
    }
  }
  addEventListener('scroll', () => { if (!waiting) { waiting = true; requestAnimationFrame(mark); } }, {passive: true});
  mark();
})();
