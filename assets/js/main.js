/* Christoph Habersam — home page interactions */
(() => {
  const body = document.body;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Print formats (size, price factor) ---------- */
  const FORMATS = [
    { size: '30×40', factor: 1 },
    { size: '40×50', factor: 1.45 },
    { size: '50×70', factor: 2.1 },
    { size: '70×100', factor: 3.2 },
  ];
  const euro = (n) => '€ ' + new Intl.NumberFormat('de-AT').format(Math.round(n / 10) * 10);
  const pad = (n) => String(n).padStart(2, '0');

  /* ---------- Build works + album thumbs from data attributes ---------- */
  let works = [...document.querySelectorAll('.work')];
  const track = document.querySelector('.js-track');

  works.forEach((w, i) => {
    const { title, price, img, meta } = w.dataset;
    const base = Number(price);
    const id = `work-${i + 1}`;
    w.id = id;
    const [place, year] = (meta || '').split('·').map((s) => s.trim());

    w.innerHTML = `<div class="work__inner">
      <div class="work__meta"><span>No. ${pad(i + 1)}</span><span>${place || ''}</span><span>${year || ''}</span></div>
      <div class="work__frame">
        <img class="work__img" src="${img}" alt="${title} — photograph by Christoph Habersam" decoding="async">
      </div>
      <div class="work__head">
        <h2 class="work__title">${title}</h2>
        <span class="work__price" aria-live="polite"><span>${euro(base)}</span></span>
      </div>
      <fieldset class="work__formats">
        <legend>Print format for ${title}</legend>
        ${FORMATS.map((f, k) => `
          <label class="fmt">
            <input type="radio" name="${id}-fmt" value="${k}" ${k === 0 ? 'checked' : ''}>
            <span>${f.size}<small>cm</small></span>
          </label>`).join('')}
      </fieldset>
      <a class="work__order" href="mailto:hello@christophhabersam.com?subject=${encodeURIComponent('Print order: ' + title)}">Order print <i>→</i></a></div>`;

    const priceEl = w.querySelector('.work__price span');
    const order = w.querySelector('.work__order');
    w.querySelectorAll('input').forEach((inp) => inp.addEventListener('change', () => {
      const f = FORMATS[inp.value];
      priceEl.textContent = euro(base * f.factor);
      priceEl.classList.remove('roll'); void priceEl.offsetWidth; priceEl.classList.add('roll');
      order.href = `mailto:hello@christophhabersam.com?subject=${encodeURIComponent(`Print order: ${title} — ${f.size} cm`)}`;
    }));

    const a = document.createElement('a');
    a.className = 'album__thumb';
    a.href = '#' + id;
    a.setAttribute('aria-label', `${pad(i + 1)} ${title}`);
    a.innerHTML = `<img class="thumb__base" src="${img}" alt="" decoding="async"><img class="thumb__focus" src="${img}" alt="" decoding="async">`;
    a.addEventListener('mousemove', (e) => {
      const r = a.getBoundingClientRect();
      a.style.setProperty('--fx', `${((e.clientX - r.left) / r.width * 100).toFixed(1)}%`);
      a.style.setProperty('--fy', `${((e.clientY - r.top) / r.height * 100).toFixed(1)}%`);
    });
    a.addEventListener('click', (e) => {
      e.preventDefault();
      scrollToWork(works.indexOf(w));
    });
    track.appendChild(a);

    // Frame takes the photo's own proportions; a missing file removes the work.
    const im = w.querySelector('.work__img');
    const setRatio = () => { if (im.naturalWidth) w.style.setProperty('--ratio', (im.naturalWidth / im.naturalHeight).toFixed(4)); };
    if (im.complete && im.naturalWidth) setRatio(); else im.addEventListener('load', setRatio);
    im.addEventListener('error', () => removeWork(w, a));
  });
  let thumbs = [...track.children];
  const totalEl = document.querySelector('.js-total');

  function renumber() {
    works.forEach((w, k) => {
      w.querySelector('.work__meta span').textContent = `No. ${pad(k + 1)}`;
    });
    if (totalEl) totalEl.textContent = pad(works.length);
  }
  function removeWork(w, a) {
    works = works.filter((x) => x !== w);
    thumbs = thumbs.filter((x) => x !== a);
    w.remove(); a.remove();
    active = -1;
    renumber();
    if (typeof measure === 'function') measure();
    if (typeof buildDial === 'function' && dialTrack) { buildDial(); }
  }
  renumber();

  /* ---------- Split nav text into letters ---------- */
  document.querySelectorAll('.split').forEach((el) => {
    el.setAttribute('aria-label', el.textContent);
    el.innerHTML = [...el.textContent].map((c, i) =>
      `<span class="ch" aria-hidden="true" style="--i:${i}">${c === ' ' ? '&nbsp;' : c}</span>`).join('');
  });

  /* ---------- Loader: nav text starts big inside the dark loader ---------- */
  const flyPairs = [
    [document.querySelector('.nav__brand'), document.querySelector('.loader__ph--brand')],
  ];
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

  const countEl = document.querySelector('.js-count');
  const barEl = document.querySelector('.js-bar');
  const firstImgs = works.slice(0, 2).map((w) => w.querySelector('img'));
  let loaded = 0;
  const onImg = () => { loaded++; };
  firstImgs.forEach((im) => (im.complete ? onImg() : (im.addEventListener('load', onImg), im.addEventListener('error', onImg))));

  const MIN_TIME = reduced ? 200 : 2200;
  const start = performance.now();
  let shown = 0;
  (function tick(now) {
    const timeP = Math.min(1, (now - start) / MIN_TIME);
    const loadP = loaded / firstImgs.length;
    const target = Math.min(timeP, 0.15 + loadP * 0.85) * 100;
    shown += (target - shown) * 0.12;
    if (target >= 100 && shown > 99.5) shown = 100;
    countEl.textContent = Math.floor(shown);
    barEl.style.transform = `scaleX(${shown / 100})`;
    if (shown < 100) requestAnimationFrame(tick);
    else setTimeout(finishLoading, reduced ? 0 : 250);
  })(start);

  // Safety net: never keep visitors behind the loader for long
  setTimeout(() => { if (body.classList.contains('is-loading')) { loaded = firstImgs.length; } }, 6000);

  function finishLoading() {
    placeInLoader();
    leaving = true;
    body.classList.add('is-leaving');
    // 1) the big text flies into the navbar
    void document.body.offsetWidth;
    flyPairs.forEach(([el], k) => {
      el.style.transition = reduced ? 'none' : `transform 1.15s cubic-bezier(.77,0,.175,1) ${k * 0.06}s`;
      el.style.transform = 'none';
    });
    // 2) the dark panel lifts away, the page appears
    setTimeout(() => {
      body.classList.remove('is-loading', 'is-leaving');
      body.classList.add('is-ready');
      if (location.hash === '') window.scrollTo(0, 0);
      observeWorks();
      flyPairs.forEach(([el]) => { el.style.transition = ''; el.style.transform = ''; });
    }, reduced ? 0 : 1000);
  }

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
  document.querySelector('.js-top').addEventListener('click', (e) => {
    e.preventDefault(); snapTo(0);
  });
  document.querySelector('.nav__brand').addEventListener('click', (e) => {
    e.preventDefault(); setMenu(false); snapTo(0);
  });
  document.querySelector('.js-year').textContent = new Date().getFullYear();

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

    const pick = (el) => (el && el.closest ? el.closest(SEL) : null);
    addEventListener('mousemove', (e) => { x = e.clientX; y = e.clientY; tc.classList.add('is-on'); }, { passive: true });
    document.addEventListener('mouseover', (e) => { target = pick(e.target); });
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
        const px = BW + (small ? 14 : 6);
        const py = BW + (small ? 10 : 6);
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

  /* ---------- Reveal on enter ---------- */
  function observeWorks() {
    const io = new IntersectionObserver((entries) => entries.forEach((en) => {
      if (en.isIntersecting) {
        const t = en.target;
        t.classList.add('is-in'); io.unobserve(t);
        setTimeout(() => t.classList.add('is-settled'), 1600);
      }
    }), { rootMargin: '0px 0px -12% 0px' });
    works.forEach((w) => io.observe(w));
    io.observe(document.querySelector('.footer'));
  }

  /* ---------- Scroll-driven: parallax, active work, album strip ---------- */
  const album = document.querySelector('.album');
  const footer = document.querySelector('.footer');
  let centers = [];
  let step = 0;
  let current = 0;   // smoothed fractional index for the strip
  let active = -1;
  let focusY = null;
  let mouseX = 0, mouseY = 0, mx = 0, my = 0;

  function measure() {
    centers = works.map((w) => {
      const r = w.getBoundingClientRect();
      return r.top + window.scrollY + r.height / 2;
    });
    if (thumbs.length > 1) step = thumbs[1].offsetTop - thumbs[0].offsetTop;
  }

  function fractionalIndex() {
    const c = window.scrollY + window.innerHeight / 2;
    if (c <= centers[0]) return 0;
    for (let i = 0; i < centers.length - 1; i++) {
      if (c < centers[i + 1]) {
        // hold on each photo, then glide to the next (snappy album feel)
        const t = (c - centers[i]) / (centers[i + 1] - centers[i]);
        const k = Math.min(1, Math.max(0, (t - 0.25) / 0.5));
        return i + k * k * (3 - 2 * k);
      }
    }
    return centers.length - 1;
  }

  function scrollToWork(i) { snapTo(i); }

  /* ---------- Camera dial: focus-scale ticks, red needle marks the active photo ---------- */
  const dial = document.querySelector('.dial');
  const dialTrack = document.querySelector('.js-dial');
  const dialExif = document.querySelector('.js-dial-exif');
  const MINOR = 5;                                   // ticks per photo
  let dialTicks = [], dialLabels = [], tickGap = 14, dialMouseY = null;
  function buildDial() {
    dialTrack.innerHTML = '';
    dialTicks = []; dialLabels = [];
    const pad = 3 * MINOR;
    for (let t = -pad; t <= (works.length - 1) * MINOR + pad; t++) {
      const el = document.createElement('span');
      const major = t % MINOR === 0 && t >= 0 && t <= (works.length - 1) * MINOR;
      el.className = 'dial__tick' + (major ? ' is-major' : '');
      el.style.top = `${t * tickGap}px`;
      dialTrack.appendChild(el);
      dialTicks.push({ el, t, major });
      if (major) {
        const k = t / MINOR;
        const lb = document.createElement('button');
        lb.type = 'button';
        lb.tabIndex = -1;
        lb.className = 'dial__label';
        lb.style.top = `${t * tickGap}px`;
        lb.innerHTML = `${pad2(k + 1)}<b>${works[k].dataset.title}</b>`;
        lb.addEventListener('click', (e) => { if (dialDragged) { e.preventDefault(); return; } scrollToWork(k); });
        dialTrack.appendChild(lb);
        dialLabels.push(lb);
      }
    }
  }
  function pad2(n) { return String(n).padStart(2, '0'); }
  buildDial();
  dial.addEventListener('mousemove', (e) => {
    const r = dial.querySelector('.dial__window').getBoundingClientRect();
    dialMouseY = e.clientY - r.top - r.height / 2;
  });
  dial.addEventListener('mouseleave', () => { dialMouseY = null; });

  // Drag the dial like a focus ring: the scale follows the pointer, the page scrubs with it
  let dialDrag = null, dialDragged = false;
  const dialWin = dial.querySelector('.dial__window');
  dialWin.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    dialDrag = { y: e.clientY, from: current, id: e.pointerId };
    dialDragged = false;
  });
  dialWin.addEventListener('pointermove', (e) => {
    if (!dialDrag) return;
    const dy = e.clientY - dialDrag.y;
    if (!dialDragged && Math.abs(dy) > 4) {
      dialDragged = true;
      dialWin.setPointerCapture(dialDrag.id);   // capture only once it is a real drag, so label clicks still work
      cancelAnimationFrame(anim); animating = false;
      dial.classList.add('is-dragging');
    }
    if (!dialDragged) return;
    const f = Math.max(0, Math.min(works.length - 1, dialDrag.from - dy / (MINOR * tickGap)));
    const i = Math.min(works.length - 2, Math.floor(f));
    const a = sectionTop(works[Math.max(0, i)]);
    const b = works.length > 1 ? sectionTop(works[i + 1]) : a;
    window.scrollTo(0, a + (b - a) * (f - i));
  });
  const endDialDrag = () => {
    if (!dialDrag) return;
    dialDrag = null;
    dial.classList.remove('is-dragging');
    if (dialDragged) {
      snapTo(Math.round(fractionalIndex()));
      setTimeout(() => { dialDragged = false; }, 0);
    }
  };
  dialWin.addEventListener('pointerup', endDialDrag);
  dialWin.addEventListener('pointercancel', endDialDrag);

  function updateDial() {
    const offset = -current * MINOR * tickGap;
    dialTrack.style.transform = `translate3d(0, ${offset}px, 0)`;
    dialTicks.forEach(({ el, t, major }) => {
      const y = t * tickGap + offset;                // distance from the needle
      let g = Math.exp(-Math.pow(y / 60, 2));        // lens-like magnification near the needle
      if (dialMouseY !== null) g = Math.max(g, 0.8 * Math.exp(-Math.pow((y - dialMouseY) / 34, 2)));
      const w = (major ? 16 : 8) + g * 26;
      el.style.width = `${w}px`;
      el.style.opacity = (0.35 + g * 0.65).toFixed(3);
      el.style.background = g > 0.5 ? '#1b1b1b' : '';
    });
  }

  function setActive(i) {
    if (i === active) return;
    active = i;
    works.forEach((w, k) => w.classList.toggle('is-active', k === i));
    thumbs.forEach((t, k) => t.classList.toggle('is-active', k === i));
    dialLabels.forEach((l, k) => l.classList.toggle('is-active', k === i));
    dialExif.textContent = `FRAME ${pad2(i + 1)}/${pad2(works.length)}`;

  }

  window.addEventListener('mousemove', (e) => {
    mouseX = e.clientX / window.innerWidth - 0.5;
    mouseY = e.clientY / window.innerHeight - 0.5;
  }, { passive: true });

  function frame() {
    const vh = window.innerHeight;
    const target = fractionalIndex();
    current += (target - current) * (reduced ? 1 : 0.1);
    if (Math.abs(target - current) < 0.0005) current = target;
    track.style.transform = `translate3d(0, ${-current * step}px, 0)`;
    setActive(Math.round(target));
    updateDial();

    // keep dial needle, photo centre and active thumbnail on one horizontal line
    const aw = works[Math.round(target)];
    if (aw) {
      const fr = aw.querySelector('.work__frame').getBoundingClientRect();
      const br = aw.getBoundingClientRect();
      const goalY = vh / 2 + (fr.top + fr.height / 2) - (br.top + br.height / 2);
      focusY = focusY === null ? goalY : focusY + (goalY - focusY) * 0.15;
      document.documentElement.style.setProperty('--focus-y', `${focusY.toFixed(1)}px`);
    }

    mx += (mouseX - mx) * 0.06;
    my += (mouseY - my) * 0.06;

    works.forEach((w, k) => {
      if (!w.classList.contains('is-in')) return;
      const r = w.querySelector('.work__frame').getBoundingClientRect();
      if (r.bottom < -100 || r.top > vh + 100) return;
      const p = (r.top + r.height / 2 - vh / 2) / vh; // -1 .. 1 around centre
      const img = w.querySelector('.work__img');
      if (reduced) { img.style.transform = 'scale(1.04)'; return; }
      const isA = k === active;
      const ty = p * -6;                       // % scroll parallax
      const tx = isA ? mx * -3 : 0;            // % pointer parallax on active image
      const tyM = isA ? my * -3 : 0;
      const s = isA ? 1.06 : 1.1;
      img.style.transform = `translate3d(${tx}%, ${ty + tyM}%, 0) scale(${s})`;
    });

    // hide the side columns once the footer arrives
    const fTop = footer.getBoundingClientRect().top;
    const hide = fTop < vh * 0.85;
    album.classList.toggle('is-hidden', hide);
    dial.classList.toggle('is-hidden', hide);

    requestAnimationFrame(frame);
  }

  window.addEventListener('resize', measure);
  if ('ResizeObserver' in window) new ResizeObserver(measure).observe(document.querySelector('.works'));
  window.addEventListener('load', measure);
  measure();
  current = fractionalIndex();
  requestAnimationFrame(frame);

  /* ---------- Magnetic paging: one swipe / wheel gesture = one photo block ---------- */
  function sections() { return [...works, footer]; }
  function sectionTop(el) {
    if (el === footer) return document.documentElement.scrollHeight - window.innerHeight;
    const r = el.getBoundingClientRect();
    return window.scrollY + r.top + r.height / 2 - window.innerHeight / 2;
  }
  function nearestIndex() {
    const list = sections();
    let best = 0, dist = Infinity;
    list.forEach((el, i) => {
      const d = Math.abs(sectionTop(el) - window.scrollY);
      if (d < dist) { dist = d; best = i; }
    });
    return best;
  }

  let animating = false, anim = 0, snapStart = 0, snapEnd = 0;
  function snapTo(i) {
    const list = sections();
    i = Math.max(0, Math.min(list.length - 1, i));
    anchor = i;
    const from = window.scrollY;
    const to = Math.round(sectionTop(list[i]));
    cancelAnimationFrame(anim);
    if (reduced || Math.abs(to - from) < 2) { window.scrollTo(0, to); return; }
    const dur = Math.min(900, 480 + Math.abs(to - from) * 0.3);
    const t0 = performance.now();
    snapStart = t0;
    animating = true;
    const ease = (t) => 1 - Math.pow(1 - t, 3);
    (function step(now) {
      const t = Math.min(1, (now - t0) / dur);
      window.scrollTo(0, from + (to - from) * ease(t));
      if (t < 1) anim = requestAnimationFrame(step);
      else { animating = false; snapEnd = performance.now(); }
    })(t0);
  }
  const blocked = () => (dialDrag !== null) || body.classList.contains('is-loading') || body.classList.contains('is-leaving') || body.classList.contains('menu-open');
  const pageStep = (dir) => snapTo(anchor + dir);

  // Soft magnet: native scrolling stays free; when it stops, settle on a block.
  // Any deliberate push (one wheel notch, a short swipe) moves to the next photo.
  let anchor = 0;                                  // block we were resting on
  // only a fresh gesture (not trackpad inertia) may interrupt a running snap
  const interrupt = () => { if (animating && performance.now() - snapStart > 450) { cancelAnimationFrame(anim); animating = false; } };
  window.addEventListener('wheel', interrupt, { passive: true });
  window.addEventListener('touchstart', interrupt, { passive: true });

  // Keyboard
  window.addEventListener('keydown', (e) => {
    if (blocked() || e.target.closest('input, textarea, select')) return;
    const down = ['ArrowDown', 'PageDown', ' '].includes(e.key);
    const up = ['ArrowUp', 'PageUp'].includes(e.key);
    if (e.key === 'Home') { e.preventDefault(); snapTo(0); }
    else if (e.key === 'End') { e.preventDefault(); snapTo(sections().length - 1); }
    else if (down || up) { e.preventDefault(); pageStep(down ? 1 : -1); }
  });

  let settleT = 0;
  window.addEventListener('scroll', () => {
    if (animating || blocked()) return;
    clearTimeout(settleT);
    settleT = setTimeout(() => {
      if (animating) return;
      const list = sections();
      const delta = window.scrollY - sectionTop(list[anchor] || list[0]);
      let to = nearestIndex();
      if (to === anchor && Math.abs(delta) > 50) to = anchor + Math.sign(delta);
      // one photo per gesture; inertia right after a snap just returns to the same photo
      to = Math.max(anchor - 1, Math.min(anchor + 1, to));
      if (performance.now() - snapEnd < 350) to = anchor;
      snapTo(to);
    }, 90);
  }, { passive: true });
})();
