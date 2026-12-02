/* Christoph Habersam — single photograph page. Shared chrome lives in common.js (window.CH). */
(() => {
  const { reduced, euro, FORMATS, startLoader } = window.CH;
  const body = document.body;
  const TITLE = document.querySelector('.pd-title').textContent.trim();
  const BASE = 320; // price of the smallest format, EUR

  /* ---------- Print formats ---------- */
  const fs = document.querySelector('.pd-formats');
  const priceEl = document.querySelector('.js-price');
  const order = document.querySelector('.js-order');
  const mail = (f) => `mailto:hello@christophhabersam.com?subject=${encodeURIComponent(`Print order: ${TITLE} — ${f.size} cm`)}`;
  FORMATS.forEach((f, k) => {
    const l = document.createElement('label');
    l.className = 'fmt';
    l.innerHTML = `<input type="radio" name="pd-fmt" value="${k}" ${k === 0 ? 'checked' : ''}><span>${f.size}<small>cm</small></span>`;
    l.querySelector('input').addEventListener('change', () => {
      priceEl.textContent = euro(BASE * f.factor);
      priceEl.classList.remove('roll'); void priceEl.offsetWidth; priceEl.classList.add('roll');
      order.href = mail(f);
    });
    fs.appendChild(l);
  });
  priceEl.textContent = euro(BASE);
  order.href = mail(FORMATS[0]);

  /* ---------- Loader → reveal ---------- */
  const hero = document.querySelector('.js-hero');
  startLoader([hero], () => {
    const io = new IntersectionObserver((entries) => entries.forEach((en) => {
      if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
    }), { rootMargin: '0px 0px -10% 0px' });
    document.querySelectorAll('.pd-sv, .pd-next, .footer').forEach((el) => io.observe(el));
  });

  document.querySelector('.js-top').addEventListener('click', (e) => {
    e.preventDefault(); window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
  });

  /* ---------- Parallax: hero (scroll + pointer) and detail crops ---------- */
  const heroFrame = document.querySelector('.pd-frame');
  const crops = [...document.querySelectorAll('.pd-crop')];
  let mx = 0, my = 0, tx = 0, ty = 0;
  window.addEventListener('mousemove', (e) => {
    mx = e.clientX / innerWidth - 0.5;
    my = e.clientY / innerHeight - 0.5;
  }, { passive: true });

  (function frame() {
    if (!reduced) {
      tx += (mx - tx) * 0.06;
      ty += (my - ty) * 0.06;
      const r = heroFrame.getBoundingClientRect();
      const p = (r.top + r.height / 2 - innerHeight / 2) / innerHeight;
      hero.style.transform = `translate3d(${tx * -2.5}%, ${p * -8 + ty * -2.5}%, 0) scale(1.08)`;
      crops.forEach((c) => {
        const cr = c.getBoundingClientRect();
        if (cr.bottom < 0 || cr.top > innerHeight) return;
        const cp = (cr.top + cr.height / 2 - innerHeight / 2) / innerHeight;
        c.querySelector('img').style.translate = `0 ${cp * -10}%`;
      });
    }
    requestAnimationFrame(frame);
  })();
})();
