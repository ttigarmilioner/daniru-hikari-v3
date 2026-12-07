(() => {
  if (!('IntersectionObserver' in window)) return;
  const materials = document.querySelectorAll('.client-letter, .work-album, .book-formats, .book-contact');
  const near = new IntersectionObserver(entries => {
    for (const {target, isIntersecting} of entries) {
      if (!isIntersecting) continue;
      target.classList.add('material-ready');
      near.unobserve(target);
    }
  }, {rootMargin:'900px 0px'});
  materials.forEach(section => near.observe(section));

  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  if (reducedMotion.matches || !Element.prototype.animate) return;
  // Reserve the bottom edge for approaching content. Use pixels because
  // IntersectionObserver resolves percentage margins against viewport width.
  const bottomInset = Math.round(Math.min(128, innerHeight * .14));
  const entranceOptions = {rootMargin:`0px 0px -${bottomInset}px 0px`, threshold:.16};
  const spreads = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.intersectionRatio < entranceOptions.threshold) continue;
      entry.target.classList.add('spread-in-view');
      spreads.unobserve(entry.target);
    }
  }, entranceOptions);
  for (const block of document.querySelectorAll('.case-pair,.case-notes>div:first-child,.case-summary>p,.book-tabs,.letter-address')) spreads.observe(block);
  const targets = document.querySelectorAll(
    '.letter-heading h2, .review-paper:first-child .note-seal, .bound-cover>div>h2, .book-index h2, .letter-desk h2, '+
    '.story-copy, .study-fragment, .detail .intro, .plates figure, footer>div:has(h2)'
  );
  const observer = new IntersectionObserver(entries => {
    for (const {target, intersectionRatio} of entries) {
      if (intersectionRatio < entranceOptions.threshold) continue;
      observer.unobserve(target);
      if (reducedMotion.matches || target.matches(':focus-within')) continue;
      const seal = target.classList.contains('note-seal');
      target.animate(seal ? [
        {opacity:.55, scale:'1.15'}, {opacity:1, scale:'1'}
      ] : [
        {opacity:.66, translate:'0 10px'}, {opacity:1, translate:'0 0'}
      ],{id:'section-entrance',duration:seal?280:360,easing:'cubic-bezier(.18,.72,.25,1)'});
    }
  }, entranceOptions);
  for (const target of targets) {
    const rect = target.getBoundingClientRect();
    if (rect.bottom <= 0 || rect.top >= innerHeight - bottomInset || !rect.height) observer.observe(target);
  }
  reducedMotion.addEventListener('change',event => {
    if (!event.matches) return;
    spreads.disconnect();
    observer.disconnect();
    for (const target of targets) {
      for (const motion of target.getAnimations()) if(motion.id === 'section-entrance')motion.cancel();
    }
  });
})();
