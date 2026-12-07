const opener = document.querySelector('.inner-burger');
const menu = document.querySelector('.inner-menu');
if (opener && menu) {
  opener.addEventListener('click', () => {
    menu.showModal();
    opener.setAttribute('aria-expanded','true');
  });
  menu.addEventListener('close', () => {
    opener.setAttribute('aria-expanded','false');
    opener.focus({preventScroll:true});
  });
  matchMedia('(min-width:1024px)').addEventListener('change', event => {
    if (event.matches && menu.open) menu.close();
  });
}
