/* Christoph Habersam — shared chrome: loader, navbar, About overlay, target cursor, page transitions.
   Exposes window.CH for page scripts (main.js on the home page, photo.js on photo pages). */
(() => {
  const body = document.body;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pad = (n) => String(n).padStart(2, '0');
  const euro = (n) => '€ ' + new Intl.NumberFormat('de-AT').format(Math.round(n / 10) * 10);
  const FORMATS = [
    { size: '30×40', factor: 1 },
    { size: '40×50', factor: 1.45 },
    { size: '50×70', factor: 2.1 },
    { size: '70×100', factor: 3.2 },
  ];

  /* ---------- Split nav text into letters ---------- */
  document.querySelectorAll('.split').forEach((el) => {
    el.setAttribute('aria-label', el.textContent);
    el.innerHTML = [...el.textContent].map((c, i) =>
      `<span class="ch" aria-hidden="true" style="--i:${i}">${c === ' ' ? '&nbsp;' : c}</span>`).join('');
  });

  /* ---------- Loader: the name starts big inside the dark loader, then flies into the navbar ---------- */
  const loaderEl = document.querySelector('.loader');           // only the home page has a loader
  const flyPairs = loaderEl ? [
    [document.querySelector('.nav__brand'), document.querySelector('.loader__ph--brand')],
  ] : [];
  let leaving = false;
  function placeInLoader() {
    if (leaving) return;
    flyPairs.forEach(([el, ph]) => {
      el.style.transition = 'none';
      el.style.transform = 'none';
      const a = el.getBoundingClientRect();
      const b = ph.getBoundingClientRect();
      const sc = b.width / a.width;
      el.style.transform = `translate(${b.left - a.left}px, ${b.top - a.top}px) scale(${sc})`;
    });
  }
  placeInLoader();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(placeInLoader);
  window.addEventListener('resize', placeInLoader);

  /** Run the loader until `imgs` are loaded (and a minimum time has passed), then call onReady. */
  function startLoader(imgs, onReady) {
    if (loaderEl && arrival === 'curtain') {
      // came back from a photo page: no loader, the curtain simply lifts (faster than the first visit)
      leaving = true;
      flyPairs.forEach(([el]) => { el.style.transition = 'none'; el.style.transform = 'none'; });
      body.classList.remove('is-loading');
      body.classList.add('is-ready');
      if (location.hash === '') window.scrollTo(0, 0);
      requestAnimationFrame(() => requestAnimationFrame(() => {
        body.classList.add('curtain-out');
        html.classList.remove('arrive-curtain');
        flyPairs.forEach(([el]) => { el.style.transition = ''; el.style.transform = ''; });
        if (onReady) onReady();
      }));
      setTimeout(() => body.classList.remove('curtain-out'), 900);
      return;
    }
    if (!loaderEl) {
      // no loader on this page: just play the page's own entrance animations
      body.classList.remove('is-loading');
      requestAnimationFrame(() => requestAnimationFrame(() => {
        body.classList.add('is-ready');
        if (arrival === 'curtain') {                // came from another photo page: lift the curtain
          body.classList.add('curtain-out');
          html.classList.remove('arrive-curtain');
          setTimeout(() => body.classList.remove('curtain-out'), 900);
        }
        if (onReady) onReady();
      }));
      return;
    }
    const countEl = document.querySelector('.js-count');
    const barEl = document.querySelector('.js-bar');
    let loaded = 0;
    const onImg = () => { loaded++; };
    imgs.forEach((im) => (im.complete ? onImg() : (im.addEventListener('load', onImg), im.addEventListener('error', onImg))));
    const total = Math.max(1, imgs.length);
    if (!imgs.length) loaded = 1;

    const MIN_TIME = reduced ? 200 : 2200;
    const start = performance.now();
    let shown = 0;
    (function tick(now) {
      const timeP = Math.min(1, (now - start) / MIN_TIME);
      const loadP = loaded / total;
      const target = Math.min(timeP, 0.15 + loadP * 0.85) * 100;
      shown += (target - shown) * 0.12;
      if (target >= 100 && shown > 99.5) shown = 100;
      countEl.textContent = Math.floor(shown);
      barEl.style.transform = `scaleX(${shown / 100})`;
      if (shown < 100) requestAnimationFrame(tick);
      else setTimeout(finish, reduced ? 0 : 250);
    })(start);

    // Safety net: never keep visitors behind the loader for long
    setTimeout(() => { if (body.classList.contains('is-loading')) loaded = total; }, 6000);

    function finish() {
      placeInLoader();
      leaving = true;
      body.classList.add('is-leaving');
      void document.body.offsetWidth;
      flyPairs.forEach(([el], k) => {
        el.style.transition = reduced ? 'none' : `transform 1.15s cubic-bezier(.77,0,.175,1) ${k * 0.06}s`;
        el.style.transform = 'none';
      });
      setTimeout(() => {
        body.classList.remove('is-loading', 'is-leaving');
        body.classList.add('is-ready');
        if (location.hash === '') window.scrollTo(0, 0);
        flyPairs.forEach(([el]) => { el.style.transition = ''; el.style.transform = ''; });
        if (onReady) onReady();
      }, reduced ? 0 : 1000);
    }
  }

  /* ---------- Page transitions ---------- */
  const store = {
    set(k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} },
    get(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
    del(k) { try { sessionStorage.removeItem(k); } catch (e) {} },
  };
  const html = document.documentElement;
  const arrival = store.get('ch-arrive');          // read once; the flag is single-use
  store.del('ch-arrive');

  // back to the gallery: a dark curtain rises from the bottom, then the next page lifts it away
  function goCurtain(href) {
    if (reduced) { location.href = href; return; }
    store.set('ch-arrive', 'curtain');
    body.classList.add('curtain-in');
    setTimeout(() => { location.href = href; }, 600);
  }
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[data-transition="curtain"]');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    goCurtain(a.getAttribute('href'));
  });
  // returning with the back button from bfcache: make sure the page is visible again
  window.addEventListener('pageshow', (e) => {
    if (!e.persisted) return;
    body.classList.remove('curtain-in', 'is-flipping');
    document.querySelectorAll('.flip-clone').forEach((c) => c.remove());
  });

  /* ---------- About overlay ---------- */
  const aboutBtn = document.querySelector('.nav__about');
  const panel = document.getElementById('about-panel');
  const setMenu = (open) => {
    body.classList.toggle('menu-open', open);
    aboutBtn.setAttribute('aria-expanded', String(open));
    panel.setAttribute('aria-hidden', String(!open));
  };
  aboutBtn.addEventListener('click', () => setMenu(!body.classList.contains('menu-open')));
  panel.querySelector('.menu__bg').addEventListener('click', () => setMenu(false));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });
  const yearEl = document.querySelector('.js-year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  /* ---------- Language (EN / DE) ---------- */
  const DICT = window.CH_I18N || { en: {} };
  let lang = 'en';
  try { const saved = localStorage.getItem('ch-lang'); if (saved && DICT[saved]) lang = saved; } catch (e) {}
  const t = (key) => (DICT[lang] && DICT[lang][key] != null ? DICT[lang][key] : (DICT.en[key] != null ? DICT.en[key] : null));
  const switcher = document.querySelector('.lang');
  function applyLang() {
    document.documentElement.lang = lang;
    document.querySelectorAll('[data-i18n]').forEach((el) => { const v = t(el.dataset.i18n); if (v != null && el.innerHTML !== v) el.innerHTML = v; });
    document.querySelectorAll('[data-i18n-title]').forEach((el) => { const v = t(el.dataset.i18nTitle); if (v != null) el.title = v; });
    document.querySelectorAll('[data-i18n-aria]').forEach((el) => { const v = t(el.dataset.i18nAria); if (v != null) el.setAttribute('aria-label', v); });
    if (switcher) {
      switcher.dataset.active = lang;

    }
  }
  function setLang(next) {
    if (!DICT[next] || next === lang) return;
    lang = next;
    try { localStorage.setItem('ch-lang', lang); } catch (e) {}
    if (reduced) { applyLang(); document.dispatchEvent(new CustomEvent('ch:lang')); return; }
    body.classList.add('lang-fade');                 // texts dip out, swap, and come back
    setTimeout(() => {
      applyLang();
      document.dispatchEvent(new CustomEvent('ch:lang'));
      requestAnimationFrame(() => body.classList.remove('lang-fade'));
    }, 220);
  }
  if (switcher) switcher.addEventListener('click', () => setLang(lang === 'en' ? 'de' : 'en'));
  applyLang();
  if (yearEl) document.querySelectorAll('.js-year').forEach((el) => { el.textContent = new Date().getFullYear(); });

  // "Back to top" inside the About panel scrolls the panel
  document.querySelectorAll('.js-panel-top').forEach((el) => el.addEventListener('click', (e) => {
    e.preventDefault();
    document.querySelector('.menu__panel').scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
  }));

  /* ---------- Footer name: always exactly as wide as the footer content ---------- */
  (function fitFooterName() {
    const boxes = [...document.querySelectorAll('.footer__name')];
    const fitOne = (box) => {
      const txt = box.querySelector('span');
      const cs = getComputedStyle(box);
      const avail = box.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      if (!txt || !avail) return;
      let size = 100;
      box.style.fontSize = size + 'px';
      for (let k = 0; k < 3; k++) {                 // converge (kerning/letter-spacing do not scale perfectly linearly)
        const w = txt.getBoundingClientRect().width;
        if (!w) return;
        size = size * avail / w;
        box.style.fontSize = size.toFixed(2) + 'px';
      }
    };
    const fit = () => boxes.forEach(fitOne);
    fit();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
    window.addEventListener('resize', fit);
    document.querySelector('.nav__about')?.addEventListener('click', () => requestAnimationFrame(fit));
  })();

  /* ---------- About portrait parallax ---------- */
  (function aboutParallax() {
    const panelEl = document.querySelector('.menu__panel');
    const img = document.querySelector('.about__portrait img');
    if (!panelEl || !img || reduced) return;
    let px = 0, py = 0, cx = 0, cy = 0;
    panelEl.addEventListener('mousemove', (e) => { px = e.clientX / innerWidth - 0.5; py = e.clientY / innerHeight - 0.5; });
    (function loop() {
      if (body.classList.contains('menu-open')) {
        cx += (px - cx) * 0.06; cy += (py - cy) * 0.06;
        const r = img.parentElement.getBoundingClientRect();
        const p = (r.top + r.height / 2 - innerHeight / 2) / innerHeight;   // scroll position of the portrait
        img.style.transform = `translate3d(0, ${Math.max(-10, Math.min(10, p * -18)).toFixed(2)}%, 0) scale(1.24)`;
      }
      requestAnimationFrame(loop);
    })();
  })();

  /* ---------- Target cursor (corners lock onto hovered elements) ---------- */
  (function targetCursor() {
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    const SEL = 'a, button, label.fmt, .album__thumb, .work__frame, .cursor-target';
    const CS = 12, BW = 3;                       // corner size, border width
    const SPIN = 360 / 2000;                     // deg per ms
    const tc = document.querySelector('.tc');
    const corners = [...tc.querySelectorAll('.tc__c')];
    const base = [[-CS * 1.5, -CS * 1.5], [CS * 0.5, -CS * 1.5], [CS * 0.5, CS * 0.5], [-CS * 1.5, CS * 0.5]];
    const pos = base.map((p) => [...p]);          // rendered offset from the cursor
    const abs = base.map(() => [0, 0]);            // absolute screen position while locked
    let x = innerWidth / 2, y = innerHeight / 2, angle = 0, scale = 1, target = null, wasLocked = false, last = performance.now();
    document.documentElement.classList.add('has-tc');

    const pick = (el) => {
      const t = el && el.closest ? el.closest(SEL) : null;
      // an element can ask the cursor to frame one of its children instead (data-cursor-focus=".selector")
      const focus = t && t.dataset.cursorFocus ? t.querySelector(t.dataset.cursorFocus) : null;
      return focus || t;
    };
    addEventListener('mousemove', (e) => { x = e.clientX; y = e.clientY; tc.classList.add('is-on'); }, { passive: true });
    document.addEventListener('mouseover', (e) => {
      // elements marked data-cursor="native" (e.g. the draggable dial) hide the target cursor and show the system hand
      const native = e.target.closest && e.target.closest('[data-cursor="native"]');
      tc.classList.toggle('is-native', !!native);
      target = native ? null : pick(e.target);
    });
    document.addEventListener('mouseleave', () => tc.classList.remove('is-on'));
    addEventListener('scroll', () => { target = pick(document.elementFromPoint(x, y)); }, { passive: true });
    addEventListener('mousedown', () => tc.classList.add('is-down'));
    addEventListener('mouseup', () => tc.classList.remove('is-down'));

    (function loop(now) {
      const dt = Math.min(64, now - last); last = now;
      const locked = target && target.isConnected;
      if (locked) {
        const r = target.getBoundingClientRect();
        // breathing room around the element: generous for text links/buttons, tight for images
        const small = r.height < 80;
        const tight = target.matches('label.fmt');   // print formats: frame = chip size, never overlaps neighbours
        const px = tight ? 0 : BW + (small ? 14 : 6);
        const py = tight ? 0 : BW + (small ? 10 : 6);
        const goal = [
          [r.left - px, r.top - py],
          [r.right + px - CS, r.top - py],
          [r.right + px - CS, r.bottom + py - CS],
          [r.left - px, r.bottom + py - CS],
        ];
        // settle rotation to the nearest quarter turn (corners are symmetric)
        angle = ((angle % 90) + 135) % 90 - 45;
        angle += (0 - angle) * 0.25;
        if (Math.abs(angle) < 0.05) angle = 0;
        // corners move in screen space, so the frame stays still while the pointer moves inside it
        pos.forEach((p, i) => {
          if (!wasLocked) { abs[i][0] = p[0] + x; abs[i][1] = p[1] + y; }
          abs[i][0] += (goal[i][0] - abs[i][0]) * 0.3;
          abs[i][1] += (goal[i][1] - abs[i][1]) * 0.3;
          p[0] = abs[i][0] - x;
          p[1] = abs[i][1] - y;
        });
      } else {
        angle = (angle + SPIN * dt) % 360;
        pos.forEach((p, i) => {
          p[0] += (base[i][0] - p[0]) * 0.18;
          p[1] += (base[i][1] - p[1]) * 0.18;
        });
      }
      wasLocked = locked;
      pos.forEach((p, i) => { corners[i].style.transform = `translate3d(${p[0]}px, ${p[1]}px, 0)`; });
      scale += ((tc.classList.contains('is-down') && !wasLocked ? 0.9 : 1) - scale) * 0.3;
      tc.style.transform = `translate3d(${x}px, ${y}px, 0) rotate(${angle}deg) scale(${scale})`;
      requestAnimationFrame(loop);
    })(last);
  })();

  window.CH = { reduced, pad, euro, FORMATS, startLoader, setMenu, goCurtain, store, arrival, t, applyLang, setLang, get lang() { return lang; } };
})();
