/* Christoph Habersam — single photograph page. Shared chrome lives in common.js (window.CH). */
(() => {
  const { reduced, euro, FORMATS, startLoader } = window.CH;
  const body = document.body;
  const TITLE = document.querySelector('.pd-title').textContent.trim();
  const BASE = Number(document.querySelector('.pd').dataset.price) || 320; // price of the smallest format, EUR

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

  /* ---------- Entrance ---------- */
  const hero = document.querySelector('.js-hero');
  const heroFrame = document.querySelector('.pd-frame');
  let heroK = 0;                                   // parallax strength, eases in after the entrance
  const reveal = () => startLoader([hero], () => {
    const io = new IntersectionObserver((entries) => entries.forEach((en) => {
      if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
    }), { rootMargin: '0px 0px -10% 0px' });
    document.querySelectorAll('.pd-sv, .pd-next, .footer').forEach((el) => io.observe(el));
  });

  // Arriving from the gallery: the clicked photo grows from where it was into its place here
  let flip = null;
  try { flip = JSON.parse(window.CH.store.get('ch-flip') || 'null'); } catch (e) { flip = null; }
  window.CH.store.del('ch-flip');
  if (flip && document.documentElement.classList.contains('arrive-flip') && !reduced) {
    window.scrollTo(0, 0);
    const clone = document.createElement('div');
    clone.className = 'flip-clone';
    Object.assign(clone.style, { left: `${flip.x}px`, top: `${flip.y}px`, width: `${flip.w}px`, height: `${flip.h}px` });
    clone.innerHTML = `<img src="${flip.src}" alt="">`;
    body.appendChild(clone);
    requestAnimationFrame(() => requestAnimationFrame(() => {
      const t = heroFrame.getBoundingClientRect();
      const ease = 'cubic-bezier(.77,0,.175,1)';
      clone.style.transition = ['left', 'top', 'width', 'height'].map((p) => `${p} 1s ${ease}`).join(', ');
      Object.assign(clone.style, { left: `${t.left}px`, top: `${t.top}px`, width: `${t.width}px`, height: `${t.height}px` });
      reveal();                                    // text and the rest of the page come in meanwhile
      setTimeout(() => {
        heroFrame.classList.add('is-landed');
        requestAnimationFrame(() => { clone.remove(); document.documentElement.classList.remove('arrive-flip'); });
      }, 1020);
    }));
  } else {
    document.documentElement.classList.remove('arrive-flip');
    reveal();
  }

  document.querySelector('.js-top').addEventListener('click', (e) => {
    e.preventDefault(); window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
  });

  /* ---------- Parallax: hero (scroll + pointer) and detail crops ---------- */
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
      if (heroFrame.classList.contains('is-landed') || !document.documentElement.classList.contains('arrive-flip')) heroK += (1 - heroK) * 0.04;
      const r = heroFrame.getBoundingClientRect();
      const p = (r.top + r.height / 2 - innerHeight / 2) / innerHeight;
      // vertical-only parallax driven by how far the visitor has scrolled through the hero section
      const sec = heroFrame.closest('.pd-hero');
      const span = Math.max(1, sec.offsetHeight - innerHeight * 0.5);
      const prog = Math.max(0, Math.min(1, window.scrollY / span));
      hero.style.transform = `translate3d(0, ${((prog - 0.5) * -18 * heroK).toFixed(2)}%, 0)`;
      crops.forEach((c) => {
        const cr = c.getBoundingClientRect();
        if (cr.bottom < 0 || cr.top > innerHeight) return;
        const cp = (cr.top + cr.height / 2 - innerHeight / 2) / innerHeight;
        c.querySelector('img').style.translate = `0 ${(cp * -18).toFixed(2)}%`;
      });
    }
    requestAnimationFrame(frame);
  })();
})();
