/* ==========================================================================
   Paradise Kaggalipura — motion layer
   GSAP 3 (ScrollTrigger, SplitText, Draggable, Inertia, CustomEase) + Lenis
   --------------------------------------------------------------------------
   1. setup & helpers          6. residences + detail sheet
   2. smooth scroll + HUD      7. amenities
   3. cursor + magnetic        8. gallery, viewer, masterplan zoom
   4. preloader + hero         9. architecture, figures, closing
   5. reasons, location        10. boot
   ========================================================================== */
(function () {
  'use strict';

  /* ---------------------------------------------------------------- 1. setup */
  const root = document.documentElement;
  const $ = (s, c) => (c || document).querySelector(s);
  const $$ = (s, c) => Array.prototype.slice.call((c || document).querySelectorAll(s));
  const pad = (n) => (n < 10 ? '0' : '') + n;
  const clamp01 = (v) => Math.min(1, Math.max(0, v));

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mobileMQ = matchMedia('(max-width: 820px)');
  const mobile = mobileMQ.matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const vstack = mobile || reduce;      // location chapter stacks vertically
  const D = reduce ? 0 : 1;             // duration multiplier for user-triggered motion

  const forceReady = () => {
    root.classList.add('ready');
    const p = $('.pre'); if (p) p.style.display = 'none';
  };
  if (!window.gsap || !window.ScrollTrigger) { forceReady(); return; }

  gsap.registerPlugin(ScrollTrigger, SplitText, Draggable, InertiaPlugin, CustomEase);
  ScrollTrigger.config({ ignoreMobileResize: true });
  CustomEase.create('io', '.76,0,.24,1');
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  // a viewport change across the phone breakpoint rebuilds the layout cleanly
  mobileMQ.addEventListener('change', () => location.reload());

  /* word-mask splitter: wraps every word of an element in .w > i (skips script, sup, br) */
  function splitWords(el) {
    if (el._words) return el._words;
    const out = [];
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach((n) => {
        if (n.nodeType === 3) {
          if (!/\S/.test(n.textContent)) return;
          const f = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach((t) => {
            if (!t) return;
            if (/^\s+$/.test(t)) { f.appendChild(document.createTextNode(' ')); return; }
            const w = document.createElement('span'); w.className = 'w';
            const i = document.createElement('i'); i.textContent = t;
            w.appendChild(i); f.appendChild(w); out.push(i);
          });
          node.replaceChild(f, n);
        } else if (n.nodeType === 1 && !/^(BR|SUP|svg)$/i.test(n.tagName) && !n.classList.contains('sc')) {
          walk(n);
        }
      });
    })(el);
    el._words = out;
    return out;
  }

  const SC0 = 'inset(-20% 100% -20% -10%)';
  const SC1 = 'inset(-20% -10% -20% -10%)';

  /* ------------------------------------------------- 2. scroll, HUD, anchors */
  let lenis = null;
  if (!reduce && window.Lenis) {
    lenis = new Lenis({ lerp: 0.085, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  let locks = 0;
  const stopScroll = () => { locks++; if (lenis) lenis.stop(); else root.style.overflow = 'hidden'; };
  const startScroll = () => { locks = Math.max(0, locks - 1); if (locks) return; if (lenis) lenis.start(); else root.style.overflow = ''; };
  const easeInOutQuart = (x) => (x < 0.5 ? 8 * x * x * x * x : 1 - Math.pow(-2 * x + 2, 4) / 2);
  function go(target, dur) {
    const y = typeof target === 'number' ? target : target.getBoundingClientRect().top + window.scrollY;
    if (lenis) lenis.scrollTo(y, { duration: dur || 1.8, easing: easeInOutQuart });
    else window.scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
  }
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]'); if (!a) return;
    const id = a.getAttribute('href').slice(1); if (!id) return;
    const t = document.getElementById(id); if (!t) return;
    e.preventDefault();
    id === 'top' ? go(0) : go(t);
  });

  /* HUD: progress number + line, and tone switch (plain over hero, blended elsewhere) */
  (function hud() {
    const spn = $('#spn'), line = $('.ui-scroll .track i');
    gsap.set(line, { scaleY: 0 });
    ScrollTrigger.create({
      start: 0, end: 'max',
      onUpdate: (s) => { spn.textContent = pad(Math.round(s.progress * 99)); gsap.set(line, { scaleY: s.progress }); }
    });
    const heroW = $('.hero-wrap'), dome = $('.dome-shape'), uis = $$('.ui');
    gsap.ticker.add(() => {
      const hb = heroW.getBoundingClientRect().bottom, dt = dome.getBoundingClientRect().top;
      uis.forEach((el) => {
        const r = el.getBoundingClientRect(), y = r.top + r.height / 2, plain = hb > y && dt > y;
        if (el._plain !== plain) { el._plain = plain; el.classList.toggle('plain', plain); }
      });
    });
  })();

  /* ------------------------------------------- 3. cursor + magnetic controls */
  (function cursor() {
    if (!fine || reduce) return;
    const cur = $('.cursor'), dot = $('.cursor-dot'), ring = $('.cursor-ring'), lab = $('.cursor-label');
    const dx = gsap.quickTo(dot, 'x', { duration: 0.12, ease: 'power3' }), dy = gsap.quickTo(dot, 'y', { duration: 0.12, ease: 'power3' });
    const rx = gsap.quickTo(ring, 'x', { duration: 0.55, ease: 'power3' }), ry = gsap.quickTo(ring, 'y', { duration: 0.55, ease: 'power3' });
    let shown = false, over = null;
    const rem = () => parseFloat(getComputedStyle(root).fontSize);
    function size(rems) {
      const s = rems * rem();
      gsap.to(ring, { width: s, height: s, marginLeft: -s / 2, marginTop: -s / 2, duration: 0.6, ease: 'expo.out' });
    }
    window.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') return;
      if (!shown) {
        shown = true; root.classList.add('has-cursor');
        gsap.set([dot, ring], { x: e.clientX, y: e.clientY });
      }
      dx(e.clientX); dy(e.clientY); rx(e.clientX); ry(e.clientY);
    }, { passive: true });
    document.addEventListener('pointerover', (e) => {
      const t = e.target.closest ? e.target.closest('[data-cursor],a,button,[tabindex="0"]') : null;
      if (t === over) return; over = t;
      const label = t && t.getAttribute('data-cursor');
      if (label) {
        lab.textContent = label; cur.classList.add('is-label'); size(5.2);
        gsap.to(lab, { opacity: 1, duration: 0.3, delay: 0.1 });
      } else {
        cur.classList.remove('is-label'); gsap.to(lab, { opacity: 0, duration: 0.15 });
        size(t ? 4.4 : 3);
      }
    });
    document.documentElement.addEventListener('mouseleave', () => gsap.to(cur, { opacity: 0, duration: 0.3 }));
    document.documentElement.addEventListener('mouseenter', () => gsap.to(cur, { opacity: 1, duration: 0.3 }));
    document.addEventListener('pointerdown', () => gsap.to(ring, { scale: 0.85, duration: 0.25 }));
    document.addEventListener('pointerup', () => gsap.to(ring, { scale: 1, duration: 0.5, ease: 'expo.out' }));

    /* magnetic round + pill buttons */
    $$('.round, .pill').forEach((el) => {
      const inner = $('span', el);
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect(), x = e.clientX - (r.left + r.width / 2), y = e.clientY - (r.top + r.height / 2);
        gsap.to(el, { x: x * 0.28, y: y * 0.28, duration: 0.6, ease: 'power3.out' });
        if (inner) gsap.to(inner, { x: x * 0.16, y: y * 0.16, duration: 0.6, ease: 'power3.out' });
      });
      el.addEventListener('pointerleave', () => {
        gsap.to(inner ? [el, inner] : el, { x: 0, y: 0, duration: 1.2, ease: 'elastic.out(1,.4)' });
      });
    });
  })();

  /* --------------------------------------------- generic scroll-driven reveals */
  function initReveals() {
    if (reduce) return;
    const skip = (el) => el.closest('.hero, .pre, .rs-titles, .res-names, .amen-info') || (!vstack && el.closest('.hz'));

    /* headline words rise through a mask */
    $$('[data-words]').forEach((el) => {
      if (skip(el)) return;
      const w = splitWords(el);
      gsap.set(w, { yPercent: 115 });
      gsap.to(w, { yPercent: 0, duration: 1.3, ease: 'expo.out', stagger: 0.05, scrollTrigger: { trigger: el, start: 'top 88%', once: true } });
    });

    /* script words are written on, left to right */
    $$('[data-script]').forEach((el) => {
      if (skip(el)) return;
      gsap.fromTo(el, { clipPath: SC0 }, { clipPath: SC1, duration: 1.6, ease: 'power2.inOut', scrollTrigger: { trigger: el, start: 'top 90%', once: true } });
    });

    /* body copy: line by line */
    $$('.p1[data-fadeup]').forEach((el) => {
      if (skip(el)) return;
      SplitText.create(el, {
        type: 'lines', mask: 'lines', autoSplit: true,
        onSplit: (self) => gsap.from(self.lines, { yPercent: 105, duration: 1.25, ease: 'expo.out', stagger: 0.09, scrollTrigger: { trigger: el, start: 'top 92%', once: true } })
      });
    });

    /* labels and small blocks: soft rise */
    $$('[data-fadeup]:not(.p1)').forEach((el) => {
      if (skip(el)) return;
      gsap.from(el, { y: 28, opacity: 0, duration: 1.3, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 92%', once: true } });
    });

    /* long paragraph: words light up as you read */
    $$('[data-scrub]').forEach((el) => {
      const st = SplitText.create(el, { type: 'words' });
      gsap.fromTo(st.words, { opacity: 0.14 }, {
        opacity: 1, ease: 'none', stagger: 0.1,
        scrollTrigger: { trigger: el, start: 'top 82%', end: 'bottom 55%', scrub: true }
      });
    });

    /* image curtains */
    $$('[data-reveal]').forEach((el) => {
      const img = $('img', el);
      const st = { trigger: el, start: 'top 90%', once: true };
      gsap.fromTo(el, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.6, ease: 'io', scrollTrigger: st });
      if (img && !img.hasAttribute('data-parallax')) gsap.fromTo(img, { scale: 1.3 }, { scale: 1, duration: 2.2, ease: 'expo.out', scrollTrigger: st });
    });

    /* round call-to-actions bloom in */
    $$('.round').forEach((el) => {
      if (skip(el)) return;
      gsap.from(el, { scale: 0.5, opacity: 0, duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 92%', once: true } });
    });

    /* masterplan key lights the matching pin on the plan */
    const pins = $$('.mp-pin'), keys = $$('.mp ol li');
    keys.forEach((li, i) => {
      const on = () => pins[i] && pins[i].classList.add('on'), off = () => pins[i] && pins[i].classList.remove('on');
      li.addEventListener('mouseenter', on); li.addEventListener('mouseleave', off);
    });

    /* masterplan key */
    gsap.from($$('.mp li'), { opacity: 0, x: -16, duration: 1, ease: 'expo.out', stagger: 0.06, scrollTrigger: { trigger: '.mp ol', start: 'top 88%', once: true } });
  }

  /* parallax images */
  function initParallax() {
    if (reduce) return;
    $$('[data-parallax]').forEach((img) => {
      const par = parseFloat(img.getAttribute('data-parallax')) || 8, k = par / 100, yp = (k / (1 + 2 * k)) * 100;
      img.style.height = 100 + 2 * par + '%'; img.style.top = -par + '%';
      gsap.fromTo(img, { yPercent: -yp }, { yPercent: yp, ease: 'none', scrollTrigger: { trigger: img.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } });
    });
  }

  /* optional drone clips: loaded only if the files exist, played only while on screen */
  function initVideos() {
    $$('[data-video-d]').forEach((box) => {
      const src = box.getAttribute(mobile ? 'data-video-m' : 'data-video-d'); if (!src) return;
      const host = $('.aerial-bg', box) || box;
      let v = null, failed = false;
      const make = () => {
        v = document.createElement('video');
        v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'auto';
        v.setAttribute('playsinline', ''); v.setAttribute('aria-hidden', 'true');
        v.addEventListener('canplay', () => v.classList.add('on'));
        v.addEventListener('error', () => { failed = true; v.remove(); });
        v.src = src; host.appendChild(v);
      };
      const play = () => { if (failed || reduce) return; if (!v) make(); const p = v.play(); if (p && p.catch) p.catch(() => {}); };
      const stop = () => { if (v) v.pause(); };
      ScrollTrigger.create({ trigger: box, start: 'top bottom+=40%', end: 'bottom top-=40%', onEnter: play, onEnterBack: play, onLeave: stop, onLeaveBack: stop });
    });
  }

  /* ----------------------------------------------- stepper (shared by sliders) */
  function Stepper(n, apply) {
    let cur = 0;
    return {
      get cur() { return cur; },
      go(i, dir) {
        i = Math.max(0, Math.min(n - 1, i));
        if (i === cur) return;
        const prev = cur; cur = i;
        apply(i, prev, dir || (i >= prev ? 1 : -1));
      }
    };
  }
  /* pointer swipe helper */
  function swipe(el, cb) {
    let x0 = null, y0 = 0;
    el.addEventListener('pointerdown', (e) => { x0 = e.clientX; y0 = e.clientY; });
    window.addEventListener('pointerup', (e) => {
      if (x0 === null) return;
      const dx = e.clientX - x0, dy = e.clientY - y0; x0 = null;
      if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) cb(dx < 0 ? 1 : -1);
    });
  }

  /* ============================================================ 4. hero + intro */
  const heroW = $('.hero-wrap'), heroMedia = $('.hero-media'), heroLayer = $('.hero-layer');
  const heroA = $('.hero-img.a'), heroB = $('.hero-img.b'), heroAimg = $('img', heroA), heroBimg = $('img', heroB);
  const heroCopy = $('.hero-copy'), heroH1 = $('.hero-copy h1'), heroWord = $('.hero-word'), heroS = $('.hero-copy h1 .sc');
  const heroSides = $('.hero-sides'), sideSpans = $$('.hero-sides span'), heroFoot = $('.hero-foot');
  let heroChars = [];

  function initHeroScroll() {
    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: heroW, start: 'top top', end: 'bottom bottom', scrub: true }
    });
    tl.fromTo([heroAimg, heroBimg], { scale: 1.14 }, { scale: 1, duration: 1 }, 0)
      .fromTo(heroB, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.3, ease: 'power1.inOut' }, 0.3)
      .fromTo(heroCopy, { y: 0 }, { y: '-46vh', duration: 1 }, 0)
      .fromTo(heroCopy, { opacity: 1 }, { opacity: 0, duration: 0.29 }, 0)
      .fromTo(sideSpans[0], { x: 0 }, { x: '-14vw', duration: 0.4 }, 0.12)
      .fromTo(sideSpans[1], { x: 0 }, { x: '14vw', duration: 0.4 }, 0.12)
      .fromTo(heroSides, { opacity: 1 }, { opacity: 0, duration: 0.125 }, 0.2)
      .fromTo(heroFoot, { opacity: 1 }, { opacity: 0, duration: 0.17 }, 0.6);

    if (fine) {
      const qx = gsap.quickTo(heroLayer, 'x', { duration: 1.4, ease: 'power3' }), qy = gsap.quickTo(heroLayer, 'y', { duration: 1.4, ease: 'power3' });
      const tx = gsap.quickTo(heroH1, 'x', { duration: 1.6, ease: 'power3' }), ty = gsap.quickTo(heroH1, 'y', { duration: 1.6, ease: 'power3' });
      window.addEventListener('pointermove', (e) => {
        if (window.scrollY > innerHeight) return;
        const nx = e.clientX / innerWidth - 0.5, ny = e.clientY / innerHeight - 0.5;
        qx(nx * -34); qy(ny * -22); tx(nx * 14); ty(ny * 9);
      }, { passive: true });
    }
  }

  function intro() {
    const pre = $('.pre'), prn = $('#prn'), preW = $('.pre-word'), preS = $('.pre .sc'), preM = $('.pre .mark'), preF = $('.pre-foot');
    if (reduce) { forceReady(); prn.textContent = '100'; return; }

    const A0 = mobile ? 'inset(38% 12% 38% 12% round 16px)' : 'inset(40% 26% 40% 26% round 20px)';
    const FULL = 'inset(0% 0% 0% 0% round 0px)';

    gsap.set([preW, preS, preF, preM], { opacity: 0 });
    gsap.set(heroS, { clipPath: SC0 });
    gsap.set(sideSpans, { yPercent: 115 });
    gsap.set(heroFoot, { opacity: 0 });
    gsap.set(heroMedia, { clipPath: A0 });
    gsap.set([heroAimg, heroBimg], { scale: 1.28 });
    stopScroll(); window.scrollTo(0, 0);

    const readyFonts = document.fonts ? Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 300))]) : Promise.resolve();
    readyFonts.then(() => {
      const preChars = SplitText.create(preW, { type: 'chars', mask: 'chars' }).chars;
      heroChars = SplitText.create(heroWord, { type: 'chars', mask: 'chars' }).chars;
      const strokes = $$('path,circle', preM);
      strokes.forEach((p) => { const L = p.getTotalLength(); p.style.strokeDasharray = L; p.style.strokeDashoffset = L; });

      gsap.set(preChars, { yPercent: 115 });
      gsap.set(preS, { clipPath: SC0 });
      gsap.set([preW, preS, preF, preM], { opacity: 1 });
      gsap.set(heroChars, { yPercent: 115 });

      const prog = { v: 0 };
      const tl = gsap.timeline({
        onComplete: () => {
          forceReady();
          gsap.set(heroMedia, { clearProps: 'clipPath' });
          startScroll();
          initHeroScroll();
          ScrollTrigger.refresh();
        }
      });
      tl.to(strokes, { strokeDashoffset: 0, duration: 0.9, ease: 'power2.inOut', stagger: 0.08 }, 0)
        .to(preChars, { yPercent: 0, duration: 0.95, ease: 'expo.out', stagger: 0.035 }, 0.15)
        .to(preS, { clipPath: SC1, duration: 1.0, ease: 'power2.inOut' }, 0.45)
        .to(prog, { v: 1, duration: 1.45, ease: 'power2.inOut', onUpdate: () => { prn.textContent = pad(Math.round(prog.v * 100)); } }, 0)
        .addLabel('open', 1.45)
        .to(preChars, { yPercent: -115, duration: 0.55, ease: 'power3.in', stagger: 0.02 }, 'open')
        .to([preS, preF, preM], { opacity: 0, duration: 0.45, ease: 'power2.out' }, 'open')
        .to(pre, { opacity: 0, duration: 0.5, ease: 'power2.inOut' }, 'open+=0.2')
        .fromTo(heroMedia, { clipPath: A0 }, { clipPath: FULL, duration: 1.35, ease: 'power3.inOut' }, 'open+=0.2')
        .fromTo(heroAimg, { scale: 1.28 }, { scale: 1.14, duration: 1.35, ease: 'power3.inOut' }, 'open+=0.2')
        .to(heroBimg, { scale: 1.14, duration: 0.01 }, 'open+=0.2')
        .call(() => root.classList.add('ready'), null, 'open+=0.7')
        .to(heroChars, { yPercent: 0, duration: 1.25, ease: 'expo.out', stagger: 0.045 }, 'open+=0.75')
        .to(heroS, { clipPath: SC1, duration: 1.15, ease: 'power2.inOut' }, 'open+=1.05')
        .to(sideSpans, { yPercent: 0, duration: 1.05, ease: 'expo.out', stagger: 0.12 }, 'open+=1.1')
        .to(heroFoot, { opacity: 1, duration: 0.85, ease: 'power2.out' }, 'open+=1.3');
    });
  }

  /* ========================================================= 5. three reasons */
  function initReasons() {
    const rs = $('#rs'), wrap = $('#rs-w');
    const pills = $$('.rs-pills button', rs), titles = $$('.rs-titles h3', rs), imgs = $$('.rs-imgs img', rs), txts = $$('.rs-txt p', rs), bar = $('.bar i', rs);
    const tw = titles.map(splitWords), n = titles.length;
    tw.forEach((w, i) => gsap.set(w, { yPercent: i ? 115 : 0 }));
    gsap.set(bar, { scaleX: 1 / n, transformOrigin: 'left' });
    gsap.set(imgs[0], { zIndex: 1 });
    let z = 1;

    if (!reduce) {
      gsap.fromTo('.dome-shape textPath', { attr: { startOffset: '44%' } }, {
        attr: { startOffset: '50%' }, ease: 'none',
        scrollTrigger: { trigger: '.dome', start: 'top bottom', end: 'center center', scrub: true }
      });
    }

    const step = Stepper(n, (i, prev, d) => {
      pills.forEach((p, k) => { p.classList.toggle('on', k === i); p.setAttribute('aria-selected', k === i); });
      titles.forEach((t, k) => t.classList.toggle('on', k === i));
      gsap.to(tw[prev], { yPercent: -115 * d, duration: 0.75 * D, ease: 'power3.in', stagger: 0.03, overwrite: true });
      gsap.fromTo(tw[i], { yPercent: 115 * d }, { yPercent: 0, duration: 1.3 * D, ease: 'expo.out', stagger: 0.05, delay: 0.4 * D, overwrite: true });
      gsap.set(imgs[i], { zIndex: ++z, opacity: 1 });
      gsap.fromTo(imgs[i], { clipPath: d > 0 ? 'inset(100% 0% 0% 0%)' : 'inset(0% 0% 100% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.25 * D, ease: 'io' });
      gsap.fromTo(imgs[i], { scale: 1.25 }, { scale: 1, duration: 2 * D, ease: 'expo.out' });
      gsap.to(txts[prev], { opacity: 0, y: -14 * d, duration: 0.4 * D, overwrite: true });
      gsap.fromTo(txts[i], { opacity: 0, y: 18 * d }, { opacity: 1, y: 0, duration: 0.9 * D, delay: 0.5 * D, ease: 'power3.out', overwrite: true });
      gsap.to(bar, { scaleX: (i + 1) / n, duration: 1 * D, ease: 'expo.out' });
    });

    let st = null;
    if (!reduce) {
      st = ScrollTrigger.create({
        trigger: wrap, start: 'top top', end: 'bottom bottom',
        onUpdate: (s) => step.go(Math.min(n - 1, Math.floor(s.progress * n)))
      });
    }
    const stepY = (i) => st.start + (st.end - st.start) * ((i + 0.5) / n);
    function nav(d) {
      const i = step.cur + d;
      if (reduce) { step.go((i + n) % n, d); return; }
      if (i < 0) return;
      if (i >= n) { go(st.end + innerHeight * 0.4, 1.4); return; }
      go(stepY(i), 1.3);
    }
    $('[data-prev]', rs).addEventListener('click', () => nav(-1));
    $('[data-next]', rs).addEventListener('click', () => nav(1));
    pills.forEach((p, i) => p.addEventListener('click', () => {
      if (reduce) { step.go(i, i >= step.cur ? 1 : -1); return; }
      go(stepY(i), 1.3);
    }));
  }

  /* ============================================== 5b. location (horizontal) */
  function initLocation() {
    const hz = $('[data-hz]'), track = $('.hz-track', hz), route = $('.route', hz);
    const path = $('path', route), lis = $$('li', route);
    const km = $$('small', route);
    const fmt = (v, dec) => v.toFixed(dec) + ' km';

    /* the stop dots follow the drawn line */
    const dots = lis.map(() => { const d = document.createElement('i'); d.className = 'dot'; route.appendChild(d); return d; });
    function placeDots() {
      if (vstack) return;
      const svg = $('svg', route), L = path.getTotalLength(), b = route.getBoundingClientRect(), v = svg.getBoundingClientRect();
      dots.forEach((d, i) => {
        const fx = (i + 0.5) / lis.length; let lo = 0, hi = L, pt;
        for (let k = 0; k < 24; k++) { const mid = (lo + hi) / 2; pt = path.getPointAtLength(mid); if (pt.x < fx * 1200) lo = mid; else hi = mid; }
        d.style.left = fx * 100 + '%'; d.style.top = v.top - b.top + (pt.y / 80) * v.height + 'px';
      });
    }

    /* ---- stacked layout (phones, reduced motion): plain reveals ---- */
    if (vstack) {
      dots.forEach((d) => d.remove());
      lis.forEach((li) => {
        if (reduce) { li.classList.add('in'); return; }
        ScrollTrigger.create({ trigger: li, start: 'top 88%', once: true, onEnter: () => li.classList.add('in') });
      });
      return;
    }

    /* ---- horizontal pinned chapter ---- */
    const dist = () => Math.max(0, track.scrollWidth - innerWidth);
    const size = () => { hz.style.height = dist() + innerHeight + 'px'; };
    size();
    ScrollTrigger.addEventListener('refreshInit', size);
    ScrollTrigger.addEventListener('refresh', placeDots);
    const hzT = gsap.to(track, {
      x: () => -dist(), ease: 'none',
      scrollTrigger: { trigger: hz, start: 'top top', end: () => '+=' + dist(), scrub: true, invalidateOnRefresh: true }
    });
    const inPanel = (panel, start, extra) => Object.assign({ trigger: panel, containerAnimation: hzT, start: start || 'left 78%', once: true }, extra || {});

    /* concept: plays as the chapter locks in */
    const concept = $('.hz-concept', hz);
    const cw = splitWords($('h2', concept)); gsap.set(cw, { yPercent: 115 });
    const cTrig = { trigger: hz, start: 'top 62%', once: true };
    gsap.to(cw, { yPercent: 0, duration: 1.4, ease: 'expo.out', stagger: 0.045, scrollTrigger: cTrig });
    gsap.from($('.l1', concept), { opacity: 0, y: 16, duration: 1.2, ease: 'expo.out', delay: 0.2, scrollTrigger: cTrig });
    gsap.from($('.p1', concept), { opacity: 0, y: 24, duration: 1.4, ease: 'expo.out', delay: 0.9, scrollTrigger: cTrig });

    /* title */
    const title = $('.hz-title', hz);
    $$('[data-words]', title).forEach((el, i) => {
      const w = splitWords(el); gsap.set(w, { yPercent: 115 });
      gsap.to(w, { yPercent: 0, duration: 1.5, ease: 'expo.out', delay: i * 0.14, scrollTrigger: inPanel(title, 'left 82%') });
    });
    gsap.from($('.c1', title), { opacity: 0, y: 16, duration: 1.4, ease: 'expo.out', delay: 0.5, scrollTrigger: inPanel(title, 'left 82%') });

    /* image: curtain + inner drift */
    const imgPanel = $('.hz-img', hz), frame = $('.hz-frame', imgPanel), pimg = $('img', frame);
    gsap.fromTo(frame, { clipPath: 'inset(0% 100% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.6, ease: 'io', scrollTrigger: inPanel(imgPanel, 'left 96%') });
    gsap.fromTo(pimg, { xPercent: -11 }, { xPercent: 11, ease: 'none', scrollTrigger: { trigger: imgPanel, containerAnimation: hzT, start: 'left right', end: 'right left', scrub: true } });

    /* info */
    const info = $('.hz-info', hz);
    const iw = splitWords($('h3', info)); gsap.set(iw, { yPercent: 115 });
    gsap.to(iw, { yPercent: 0, duration: 1.3, ease: 'expo.out', stagger: 0.06, scrollTrigger: inPanel(info, 'left 80%') });
    gsap.from($('.p1', info), { opacity: 0, y: 26, duration: 1.4, ease: 'expo.out', delay: 0.35, scrollTrigger: inPanel(info, 'left 80%') });
    gsap.from($('.round', info), { scale: 0.4, opacity: 0, duration: 1.5, ease: 'expo.out', delay: 0.5, scrollTrigger: inPanel(info, 'left 70%') });

    /* path: headline, then the route draws itself and each stop lights up */
    const pp = $('.hz-path', hz);
    $$('[data-words]', pp).forEach((el, i) => {
      const w = splitWords(el); gsap.set(w, { yPercent: 115 });
      gsap.to(w, { yPercent: 0, duration: 1.4, ease: 'expo.out', stagger: 0.05, delay: i * 0.35, scrollTrigger: inPanel(pp, 'left 70%') });
    });
    gsap.fromTo($('[data-script]', pp), { clipPath: SC0 }, { clipPath: SC1, duration: 1.5, ease: 'power2.inOut', delay: 0.55, scrollTrigger: inPanel(pp, 'left 70%') });
    gsap.from($('.hz-note', pp), { opacity: 0, duration: 1.4, scrollTrigger: inPanel(pp, 'left 20%') });

    const rt = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: pp, containerAnimation: hzT, start: 'left 74%', end: 'left 2%', scrub: true } });
    rt.fromTo(path, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1 }, 0);
    lis.forEach((li, i) => {
      const t = (i + 0.5) / lis.length, target = parseFloat(km[i].getAttribute('data-km')), dec = (String(target).split('.')[1] || '').length, o = { v: 0 };
      km[i].textContent = fmt(0, dec);
      rt.fromTo(li, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.09 }, Math.max(0, t - 0.07))
        .fromTo(dots[i], { scale: 0 }, { scale: 1, duration: 0.05, ease: 'back.out(3)' }, Math.max(0, t - 0.03))
        .to(o, { v: target, duration: 0.14, onUpdate: () => { km[i].textContent = fmt(o.v, dec); } }, Math.max(0, t - 0.06));
    });
  }

  /* ============================================================ 6. residences */
  const SHEET = {
    earth: {
      t: 'Earth<span class="sc">Villa</span>',
      p: 'A 3 BHK duplex on the ground and first floors, with an independent threshold, a private garden and a deck. Forty homes across the west, north and east facing wings.',
      f: [['Type', '3 BHK Duplex'], ['Floors', 'Ground + First'], ['Outdoor', 'Private garden & deck'], ['Car parks', '2 covered'], ['Count', '40 homes'], ['Vastu', '100%']],
      r: [['Carpet area (RERA)', '1,716.46', '2,049.54', '1,934.38'], ['Balcony area', '285.46', '313.05', '304.10'], ['Total carpet area', '2,173.03', '2,426.26', '2,361.43'], ['Super built-up area', '3,054.79', '3,273.76', '3,299.24']]
    },
    sky: {
      t: 'Sky<span class="sc">Villa</span>',
      p: 'A 4 BHK triplex on the second, third and fourth floors with a terrace above. Elevated balconies, a private sky terrace and views over the neighbourhood. Forty homes across the three wings.',
      f: [['Type', '4 BHK Triplex'], ['Floors', 'Second to Fourth + Terrace'], ['Outdoor', 'Balconies & sky terrace'], ['Car parks', '2 covered'], ['Count', '40 homes'], ['Vastu', '100%']],
      r: [['Carpet area (RERA)', '2,374.65', '2,901.77', '2,555.86'], ['Balcony area', '607.46', '478.69', '624.43'], ['Total carpet area', '3,059.19', '3,507.80', '3,412.15'], ['Super built-up area', '4,390.56', '4,865.10', '4,864.75']]
    }
  };

  function initResidences() {
    const res = $('.res'), L = $$('.res-side.l>div', res), R = $$('.res-side.r>div', res), imgs = $$('.res-img img', res);
    const names = $$('.res-names h3', res), nw = names.map(splitWords), tabs = $$('.res-tabs button', res), bar = $('.res-ctl .bar i', res);
    const n = imgs.length; let z = 1;
    nw.forEach((w, i) => gsap.set(w, { yPercent: i ? 115 : 0 }));
    gsap.set(bar, { scaleX: 1 / n, transformOrigin: 'left' });
    gsap.set(imgs[0], { zIndex: 1 });
    const kids = (p) => $$('dl>div, p, button', p);

    const step = Stepper(n, (i, prev, d) => {
      tabs.forEach((t, k) => { t.classList.toggle('on', k === i); t.setAttribute('aria-pressed', k === i); });
      [[L, 0], [R, 0.12]].forEach((g) => {
        const set = g[0], extra = g[1];
        gsap.to(set[prev], { opacity: 0, duration: 0.4 * D, overwrite: true, onComplete: () => gsap.set(set[prev], { visibility: 'hidden' }) });
        gsap.set(set[i], { visibility: 'visible', opacity: 1 });
        gsap.fromTo(kids(set[i]), { opacity: 0, y: 22 }, { opacity: 1, y: 0, duration: 1 * D, ease: 'expo.out', stagger: 0.08, delay: (0.45 + extra) * D, overwrite: true });
      });
      gsap.set(imgs[i], { zIndex: ++z, opacity: 1 });
      gsap.fromTo(imgs[i], { clipPath: d > 0 ? 'inset(0% 0% 0% 100%)' : 'inset(0% 100% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.3 * D, ease: 'io' });
      gsap.fromTo(imgs[i], { scale: 1.18 }, { scale: 1, duration: 1.9 * D, ease: 'expo.out' });
      gsap.to(nw[prev], { yPercent: -115 * d, duration: 0.7 * D, ease: 'power3.in', stagger: 0.03, overwrite: true });
      gsap.fromTo(nw[i], { yPercent: 115 * d }, { yPercent: 0, duration: 1.3 * D, ease: 'expo.out', stagger: 0.05, delay: 0.4 * D, overwrite: true });
      gsap.to(bar, { scaleX: (i + 1) / n, duration: 1 * D, ease: 'expo.out' });
    });
    const next = (d) => step.go((step.cur + d + n) % n, d);
    $('.res-ctl [data-prev]', res).addEventListener('click', () => next(-1));
    $('.res-ctl [data-next]', res).addEventListener('click', () => next(1));
    tabs.forEach((t, k) => t.addEventListener('click', () => step.go(k)));
    swipe($('.res-img', res), next);
  }

  /* residence detail sheet */
  function initSheet() {
    const sheet = $('#sheet'), bg = $('.sheet-bg', sheet), pan = $('.sheet-in', sheet), closeBtn = $('.sheet-top button', sheet);
    let last = null, isOpen = false;
    function open(k, from) {
      const d = SHEET[k]; last = from; isOpen = true;
      $('#sheet-h').innerHTML = d.t; $('#sheet-p').textContent = d.p;
      $('#sheet-f').innerHTML = d.f.map((x) => '<div><dt>' + x[0] + '</dt><dd>' + x[1] + '</dd></div>').join('');
      $('#sheet-t').innerHTML = d.r.map((x) => '<tr><td>' + x[0] + '</td><td>' + x[1] + '</td><td>' + x[2] + '</td><td>' + x[3] + '</td></tr>').join('');
      sheet.hidden = false; stopScroll(); document.body.classList.add('has-modal'); pan.scrollTop = 0;
      gsap.fromTo(bg, { opacity: 0 }, { opacity: 1, duration: 0.7 * D, ease: 'power2.out' });
      gsap.fromTo(pan, { xPercent: 100 }, { xPercent: 0, duration: 1 * D, ease: 'io' });
      gsap.fromTo($$('.sheet-top, h2, .p1, .facts>div, tbody tr, .price, .sheet-note', pan), { opacity: 0, y: 26 },
        { opacity: 1, y: 0, duration: 1 * D, ease: 'expo.out', stagger: 0.05, delay: 0.5 * D });
      const sc = $('#sheet-h .sc', pan); if (sc && !reduce) gsap.fromTo(sc, { clipPath: SC0 }, { clipPath: SC1, duration: 1.3, ease: 'power2.inOut', delay: 0.7 });
      closeBtn.focus({ preventScroll: true });
    }
    function close() {
      if (!isOpen) return; isOpen = false;
      gsap.to(pan, { xPercent: 100, duration: 0.8 * D, ease: 'io' });
      gsap.to(bg, { opacity: 0, duration: 0.7 * D, delay: 0.1 * D, onComplete: () => { sheet.hidden = true; document.body.classList.remove('has-modal'); startScroll(); if (last) last.focus({ preventScroll: true }); } });
    }
    $$('[data-open]').forEach((b) => b.addEventListener('click', () => open(b.getAttribute('data-open'), b)));
    $$('[data-close]', sheet).forEach((b) => b.addEventListener('click', close));
    sheet.addEventListener('keydown', (e) => { if (e.key === 'Tab') { e.preventDefault(); closeBtn.focus(); } });
    return { close, get open() { return isOpen; } };
  }

  /* ============================================================ 7. amenities */
  function initAmenities() {
    const am = $('#amen'), wrap = am.parentElement;
    const btns = $$('.amen-list button', am), imgs = $$('.amen-bg img', am), txt = $$('.amen-info .stack p', am), mark = $('.amen-mark', am), count = $('#amen-count');
    const tw = txt.map(splitWords), n = btns.length; let z = 1;
    tw.forEach((w, i) => gsap.set(w, { yPercent: i ? 115 : 0 }));
    gsap.set(imgs[0], { zIndex: 1 });
    const place = (immediate) => { const b = btns[step.cur]; gsap.to(mark, { y: b.offsetTop, height: b.offsetHeight, duration: immediate ? 0 : 0.8 * D, ease: 'expo.out', overwrite: true }); };

    const step = Stepper(n, (i, prev, d) => {
      btns.forEach((b, k) => { b.classList.toggle('on', k === i); b.setAttribute('aria-pressed', k === i); });
      txt.forEach((p, k) => p.classList.toggle('on', k === i));
      if (count) count.textContent = pad(i + 1) + ' / ' + pad(n);
      gsap.set(imgs[i], { zIndex: ++z });
      gsap.fromTo(imgs[i], { opacity: 0, scale: 1.14 }, { opacity: 1, scale: 1, duration: 1.5 * D, ease: 'power2.out' });
      gsap.to(tw[prev], { yPercent: -115 * d, duration: 0.6 * D, ease: 'power3.in', stagger: 0.015, overwrite: true });
      gsap.fromTo(tw[i], { yPercent: 115 * d }, { yPercent: 0, duration: 1.2 * D, ease: 'expo.out', stagger: 0.02, delay: 0.35 * D, overwrite: true });
      place(false);
    });
    place(true);
    ScrollTrigger.addEventListener('refresh', () => place(true));

    let st = null;
    const pinned = !mobile && !reduce;
    if (pinned) {
      st = ScrollTrigger.create({
        trigger: wrap, start: 'top top', end: 'bottom bottom',
        onUpdate: (s) => step.go(Math.min(n - 1, Math.floor((Math.min(1, s.progress / 0.62)) * n)))
      });
    }
    const stepY = (i) => st.start + (st.end - st.start) * 0.62 * ((i + 0.5) / n);
    let timer = null;
    const auto = () => {
      clearInterval(timer);
      if (pinned || reduce) return;
      timer = setInterval(() => { const r = am.getBoundingClientRect(); if (r.top < innerHeight * 0.7 && r.bottom > innerHeight * 0.3) step.go((step.cur + 1) % n, 1); }, 4800);
    };
    auto();
    btns.forEach((b, i) => b.addEventListener('click', () => { if (pinned) go(stepY(i), 1.4); else { step.go(i); auto(); } }));
  }

  /* ================================================ 8. gallery, viewers, zoom */
  const lbApi = (function () {
    const lb = $('#lb'), img = $('.lb-img', lb), count = $('.lb-count', lb), bg = $('.lb-bg', lb), bar = $('.lb-bar', lb);
    let set = [], i = 0, isOpen = false, busy = false;
    const show = (idx, dir, first) => {
      i = (idx + set.length) % set.length;
      const src = set[i].currentSrc || set[i].src, alt = set[i].alt;
      count.textContent = pad(i + 1) + ' / ' + pad(set.length);
      const swap = () => {
        img.src = src; img.alt = alt;
        (img.decode ? img.decode() : Promise.resolve()).catch(() => {}).then(() => {
          gsap.fromTo(img, { opacity: 0, x: 60 * dir, scale: first ? 0.92 : 0.98, clipPath: first ? 'inset(8% 8% 8% 8%)' : 'inset(0% 0% 0% 0%)' },
            { opacity: 1, x: 0, scale: 1, clipPath: 'inset(0% 0% 0% 0%)', duration: (first ? 1.3 : 0.9) * D, ease: first ? 'expo.out' : 'power3.out', onComplete: () => { busy = false; } });
        });
      };
      if (first) swap(); else { busy = true; gsap.to(img, { opacity: 0, x: -60 * dir, duration: 0.35 * D, ease: 'power2.in', onComplete: swap }); }
    };
    const open = (list, idx) => {
      set = list; isOpen = true; lb.hidden = false; stopScroll(); document.body.classList.add('has-modal');
      gsap.fromTo(bg, { opacity: 0 }, { opacity: 1, duration: 0.7 * D });
      gsap.fromTo(bar, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.9 * D, delay: 0.3 * D, ease: 'expo.out' });
      show(idx, 0, true);
      $('.lb-bar .pill', lb).focus({ preventScroll: true });
    };
    const close = () => {
      if (!isOpen) return; isOpen = false;
      gsap.to([img, bar], { opacity: 0, duration: 0.4 * D });
      gsap.to(bg, { opacity: 0, duration: 0.6 * D, delay: 0.1 * D, onComplete: () => { lb.hidden = true; document.body.classList.remove('has-modal'); startScroll(); } });
    };
    const move = (d) => { if (!isOpen || busy) return; show(i + d, d); };
    $('[data-lb-prev]', lb).addEventListener('click', () => move(-1));
    $('[data-lb-next]', lb).addEventListener('click', () => move(1));
    $$('[data-lb-close]', lb).forEach((b) => b.addEventListener('click', close));
    swipe($('.lb-stage', lb), (d) => move(d));
    window.addEventListener('keydown', (e) => { if (!isOpen) return; if (e.key === 'ArrowRight') move(1); if (e.key === 'ArrowLeft') move(-1); });
    return { open, close, get isOpen() { return isOpen; } };
  })();

  function initGallery() {
    const vp = $('#gal'), track = $('.gal-track', vp), figs = $$('figure', track), imgs = figs.map((f) => $('img', f));
    const lab = $('#galn'), bar = $('.gal-bar i'), n = figs.length;
    let snaps = [], cur = 0, minX = 0;
    gsap.set(bar, { scaleX: 1 / n, transformOrigin: 'left' });

    function measure() {
      const vw = vp.clientWidth, tw = track.scrollWidth; minX = -(tw - vw);
      snaps = figs.map((f) => Math.max(minX, Math.min(0, -(f.offsetLeft + f.offsetWidth / 2 - vw / 2))));
    }
    function paint() {
      const vw = vp.clientWidth, x = gsap.getProperty(track, 'x');
      let best = 0, bd = 1e9;
      figs.forEach((f, i) => {
        const c = f.offsetLeft + f.offsetWidth / 2 + x - vw / 2;
        gsap.set(imgs[i], { xPercent: gsap.utils.clamp(-5.2, 5.2, -(c / vw) * 6.4) });
        if (Math.abs(c) < bd) { bd = Math.abs(c); best = i; }
      });
      if (best !== cur) {
        cur = best; lab.textContent = pad(cur + 1) + ' / ' + pad(n);
        gsap.to(bar, { scaleX: (cur + 1) / n, duration: 0.7, ease: 'expo.out', overwrite: true });
      }
    }
    measure(); paint();
    const drag = Draggable.create(track, {
      type: 'x', trigger: vp, inertia: true, edgeResistance: 0.85, bounds: { minX: minX, maxX: 0 },
      snap: { x: (v) => gsap.utils.snap(snaps, v) },
      onPress: () => gsap.killTweensOf(track),
      onDrag: paint, onThrowUpdate: paint, onThrowComplete: paint,
      onClick: (e) => { const f = e.target.closest && e.target.closest('figure'); if (f) lbApi.open(imgs, figs.indexOf(f)); }
    })[0];
    ScrollTrigger.addEventListener('refresh', () => { measure(); drag.applyBounds({ minX: minX, maxX: 0 }); paint(); });

    const to = (i) => {
      cur = Math.max(0, Math.min(n - 1, i));
      gsap.to(track, { x: snaps[cur], duration: 1.2 * D, ease: 'expo.out', onUpdate: () => { drag.update(); paint(); }, onComplete: paint });
    };
    $('#galp').addEventListener('click', () => to(cur - 1));
    $('#galx').addEventListener('click', () => to(cur + 1));
    vp.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') { e.preventDefault(); to(cur + 1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); to(cur - 1); }
      if (e.key === 'Enter') { e.preventDefault(); lbApi.open(imgs, cur); }
    });
    if (!reduce) gsap.from(figs, { opacity: 0, y: 70, duration: 1.5, ease: 'expo.out', stagger: 0.1, scrollTrigger: { trigger: vp, start: 'top 85%', once: true } });

    /* site stills share the viewer */
    const stills = $$('.site-stills figure'), simgs = stills.map((f) => $('img', f));
    stills.forEach((f, i) => f.addEventListener('click', () => lbApi.open(simgs, i)));
  }

  /* masterplan zoom viewer */
  const pvApi = (function () {
    const pv = $('#pv'), stage = $('.pv-stage', pv), img = $('.pv-img', pv), openBtn = $('.mp-open');
    const T = { k: 1, x: 0, y: 0 }, S = { k: 1, x: 0, y: 0 };
    let iw = 1800, ih = 783, kMin = 1, kMax = 6, isOpen = false;
    const apply = () => { img.style.transform = 'translate3d(' + S.x + 'px,' + S.y + 'px,0) scale(' + S.k + ')'; };
    function dims() { iw = img.naturalWidth || 1800; ih = img.naturalHeight || 783; img.style.width = iw + 'px'; img.style.height = ih + 'px'; }
    function clampT() {
      const cw = stage.clientWidth, ch = stage.clientHeight, w = iw * T.k, h = ih * T.k;
      T.x = w <= cw ? (cw - w) / 2 : Math.min(0, Math.max(cw - w, T.x));
      T.y = h <= ch ? (ch - h) / 2 : Math.min(0, Math.max(ch - h, T.y));
    }
    function sync(dur) { gsap.to(S, { k: T.k, x: T.x, y: T.y, duration: dur * D, ease: 'power3.out', overwrite: true, onUpdate: apply }); }
    function zoomAt(f, cx, cy, dur) {
      const nk = Math.min(kMax, Math.max(kMin, T.k * f)), r = nk / T.k;
      T.x = cx - (cx - T.x) * r; T.y = cy - (cy - T.y) * r; T.k = nk; clampT(); sync(dur === undefined ? 0.6 : dur);
    }
    function fit() {
      dims(); const cw = stage.clientWidth, ch = stage.clientHeight;
      kMin = Math.min((cw * 0.94) / iw, (ch * 0.78) / ih); kMax = kMin * 6;
      T.k = S.k = kMin; clampT(); S.x = T.x; S.y = T.y; apply();
    }
    function open() {
      isOpen = true; pv.hidden = false; stopScroll(); document.body.classList.add('has-modal'); fit();
      gsap.fromTo(pv, { opacity: 0 }, { opacity: 1, duration: 0.7 * D });
      gsap.fromTo(img, { scale: S.k * 0.9, opacity: 0 }, { scale: S.k, opacity: 1, duration: 1.2 * D, ease: 'expo.out', onUpdate: undefined, clearProps: 'scale,opacity' });
      gsap.fromTo($('.pv-bar', pv), { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.9 * D, delay: 0.3 * D, ease: 'expo.out' });
      $('[data-pv-close]', pv).focus({ preventScroll: true });
    }
    function close() {
      if (!isOpen) return; isOpen = false;
      gsap.to(pv, { opacity: 0, duration: 0.6 * D, onComplete: () => { pv.hidden = true; document.body.classList.remove('has-modal'); startScroll(); gsap.set(pv, { clearProps: 'opacity' }); if (openBtn) openBtn.focus({ preventScroll: true }); } });
    }
    openBtn.addEventListener('click', open);
    $('[data-pv-close]', pv).addEventListener('click', close);
    $('[data-pv-in]', pv).addEventListener('click', () => zoomAt(1.6, stage.clientWidth / 2, stage.clientHeight / 2));
    $('[data-pv-out]', pv).addEventListener('click', () => zoomAt(1 / 1.6, stage.clientWidth / 2, stage.clientHeight / 2));
    stage.addEventListener('wheel', (e) => { e.preventDefault(); const r = stage.getBoundingClientRect(); zoomAt(Math.exp(-e.deltaY * 0.0016), e.clientX - r.left, e.clientY - r.top, 0.45); }, { passive: false });
    stage.addEventListener('dblclick', (e) => { const r = stage.getBoundingClientRect(); zoomAt(T.k > kMin * 1.5 ? kMin / T.k : 2.6, e.clientX - r.left, e.clientY - r.top, 0.8); });
    const ptrs = new Map(); let pinch = 0;
    stage.addEventListener('pointerdown', (e) => { stage.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (ptrs.size === 2) { const a = Array.from(ptrs.values()); pinch = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y); } });
    stage.addEventListener('pointermove', (e) => {
      const p = ptrs.get(e.pointerId); if (!p) return;
      const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
      if (ptrs.size === 1) { T.x += dx; T.y += dy; clampT(); S.x = T.x; S.y = T.y; gsap.killTweensOf(S); apply(); }
      else if (ptrs.size === 2) {
        const a = Array.from(ptrs.values()), d = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y), r = stage.getBoundingClientRect();
        if (pinch) { zoomAt(d / pinch, (a[0].x + a[1].x) / 2 - r.left, (a[0].y + a[1].y) / 2 - r.top, 0.05); S.k = T.k; S.x = T.x; S.y = T.y; apply(); }
        pinch = d;
      }
    });
    const up = (e) => { ptrs.delete(e.pointerId); pinch = 0; };
    stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
    window.addEventListener('keydown', (e) => { if (!isOpen) return; if (e.key === '+' || e.key === '=') zoomAt(1.4, stage.clientWidth / 2, stage.clientHeight / 2); if (e.key === '-') zoomAt(1 / 1.4, stage.clientWidth / 2, stage.clientHeight / 2); });
    window.addEventListener('resize', () => { if (isOpen) fit(); });
    return { close, get isOpen() { return isOpen; } };
  })();

  /* ============================================ 9. architecture, figures, close */
  function initArchitecture() {
    if (reduce) { $('.arch-gap').style.display = 'none'; return; }
    const aw = $('.arch-w'), clip = $('.arch-img', aw), im = $('.arch-img>img', aw), gap = $('.arch-gap', aw), word = $('.arch-word', aw), shade = $('.arch-shade', aw), txt = $('.arch-txt', aw);
    const c0 = mobile ? 'inset(22% 8% 22% 8%)' : 'inset(16% 21% 16% 21%)';
    gsap.set(word, { yPercent: -58 });
    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: aw, start: 'top 60%', end: 'bottom bottom', scrub: true, invalidateOnRefresh: true }
    });
    tl.fromTo(clip, { clipPath: c0 }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.588, ease: 'power1.inOut' }, 0)
      .fromTo(im, { scale: 1.25 }, { scale: 1, duration: 0.588, ease: 'power1.inOut' }, 0)
      .fromTo(gap, { scaleX: 1 }, { scaleX: 0, duration: 0.294 }, 0)
      .fromTo(word, { x: mobile ? '110vw' : '70vw' }, { x: mobile ? '-330vw' : '-165vw', duration: 1 }, 0)
      .fromTo(shade, { opacity: 0 }, { opacity: 1, duration: 0.2 }, 0.68)
      .fromTo(txt, { opacity: 0, y: 36 }, { opacity: 1, y: 0, duration: 0.167 }, 0.72);
  }

  function initFigures() {
    if (reduce) return;
    $$('.fig .fl').forEach((fl) => {
      const words = splitWords(fl), n = $('.n', fl), cell = $('i', n), sup = $('sup', fl);
      const target = parseFloat(n.getAttribute('data-count')), suffix = n.getAttribute('data-suffix') || '';
      /* lock the number's width so the line does not jitter while it counts */
      requestAnimationFrame(() => { n.style.minWidth = n.getBoundingClientRect().width + 'px'; n.style.textAlign = 'right'; });
      gsap.set(words, { yPercent: 115 }); gsap.set(sup, { opacity: 0, y: 10 });
      cell.textContent = '0' + suffix;
      const o = { v: 0 };
      const tl = gsap.timeline({ scrollTrigger: { trigger: fl, start: 'top 88%', once: true } });
      tl.to(words, { yPercent: 0, duration: 1.4, ease: 'expo.out', stagger: 0.08 }, 0)
        .to(o, { v: target, duration: 1.9, ease: 'power3.out', onUpdate: () => { cell.textContent = Math.round(o.v) + suffix; } }, 0)
        .to(sup, { opacity: 1, y: 0, duration: 1, ease: 'expo.out' }, 0.9);
    });
    gsap.from($$('.fig li'), { opacity: 0, y: 30, duration: 1.3, ease: 'expo.out', stagger: 0.12, scrollTrigger: { trigger: '.fig ol', start: 'top 90%', once: true } });
    gsap.fromTo($$('.vline'), { scaleY: 0 }, { scaleY: 1, duration: 1.6, ease: 'io', scrollTrigger: { trigger: '.fig .vline', start: 'top 92%', once: true } });
  }

  /* footer enquiry form */
  function initFooterForm() {
    const form = $('#foot-form'), thanks = $('#foot-thanks'), resetBtn = $('#foot-reset');
    if (!form || !thanks) return;
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!reduce) {
        gsap.to(form, {
          opacity: 0, y: -10, duration: 0.35, ease: 'power2.in',
          onComplete: () => {
            form.hidden = true; thanks.hidden = false;
            gsap.fromTo(thanks, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.55, ease: 'expo.out' });
          }
        });
      } else {
        form.hidden = true; thanks.hidden = false;
      }
    });
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        form.reset(); thanks.hidden = true; form.hidden = false;
        if (!reduce) gsap.fromTo(form, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.45, ease: 'expo.out' });
      });
    }
  }

  /* bottom-right circular enquire button & editorial modal */
  function initEnquireModal() {
    const trigger = $('#enquire-btn'), modal = $('#enquire-modal');
    if (!trigger || !modal) return { open: false, close: () => {} };
    const bg = $('.enq-bg', modal), card = $('.enq-card', modal);
    const asideImg = $('.enq-aside img', modal), asideIn = $('.enq-aside-in', modal);
    const animItems = $$('.enq-anim', modal), form = $('#enq-form'), thanks = $('#enq-thanks'), resetBtn = $('#enq-reset');
    let isOpen = false, last = null;

    if (fine && !reduce) {
      const fx = gsap.quickTo(trigger, 'x', { duration: 0.45, ease: 'power3.out' });
      const fy = gsap.quickTo(trigger, 'y', { duration: 0.45, ease: 'power3.out' });
      trigger.addEventListener('pointermove', (e) => {
        const r = trigger.getBoundingClientRect();
        fx((e.clientX - (r.left + r.width / 2)) * 0.28);
        fy((e.clientY - (r.top + r.height / 2)) * 0.28);
      });
      trigger.addEventListener('pointerleave', () => { fx(0); fy(0); });
    }

    function open(from) {
      if (isOpen) return;
      last = from || trigger; isOpen = true; modal.hidden = false;
      stopScroll(); document.body.classList.add('has-modal');
      if (!reduce) {
        gsap.killTweensOf([bg, card, asideImg, asideIn, ...animItems]);
        gsap.fromTo(bg, { opacity: 0 }, { opacity: 1, duration: 0.55 * D, ease: 'power2.out' });
        gsap.fromTo(card, { clipPath: 'inset(100% 0% 0% 0% round 14px)' }, { clipPath: 'inset(0% 0% 0% 0% round 14px)', duration: 0.85 * D, ease: 'io' });
        if (asideImg) gsap.fromTo(asideImg, { scale: 1.16 }, { scale: 1, duration: 1.3 * D, ease: 'expo.out', delay: 0.1 * D });
        if (asideIn) gsap.fromTo(asideIn, { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.7 * D, ease: 'expo.out', delay: 0.25 * D });
        gsap.fromTo(animItems, { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.6 * D, stagger: 0.055, delay: 0.28 * D, ease: 'expo.out' });
      } else {
        bg.style.opacity = '1'; card.style.clipPath = 'inset(0% 0% 0% 0% round 14px)';
      }
      const firstInput = $('input[name="name"]', modal);
      if (firstInput && !form.hidden) firstInput.focus({ preventScroll: true });
      else $('[data-enq-close]', modal)?.focus({ preventScroll: true });
    }

    function close() {
      if (!isOpen) return;
      isOpen = false;
      const done = () => {
        modal.hidden = true; document.body.classList.remove('has-modal');
        startScroll();
        if (last) last.focus({ preventScroll: true });
      };
      if (!reduce) {
        gsap.killTweensOf([bg, card]);
        gsap.to(card, { clipPath: 'inset(0% 0% 100% 0% round 14px)', duration: 0.55 * D, ease: 'io' });
        gsap.to(bg, { opacity: 0, duration: 0.45 * D, delay: 0.08 * D, ease: 'power2.in', onComplete: done });
      } else {
        done();
      }
    }

    trigger.addEventListener('click', () => open(trigger));
    $$('[data-enq-close]', modal).forEach((el) => el.addEventListener('click', close));

    if (form && thanks) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        if (!reduce) {
          gsap.to(form, {
            opacity: 0, y: -10, duration: 0.32, ease: 'power2.in',
            onComplete: () => {
              form.hidden = true; thanks.hidden = false;
              gsap.fromTo(thanks, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.55, ease: 'expo.out' });
            }
          });
        } else {
          form.hidden = true; thanks.hidden = false;
        }
      });
    }

    if (resetBtn && form && thanks) {
      resetBtn.addEventListener('click', () => {
        form.reset(); thanks.hidden = true; form.hidden = false;
        if (!reduce) gsap.fromTo(form, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.45, ease: 'expo.out' });
        $('input[name="name"]', form)?.focus();
      });
    }

    return { close, get open() { return isOpen; } };
  }

  /* ================================================================= 10. boot */
  function boot() {
    initReveals();
    initParallax();
    initVideos();
    initReasons();
    initLocation();
    initResidences();
    const sheet = initSheet();
    initAmenities();
    initGallery();
    initArchitecture();
    initFigures();
    initFooterForm();
    const enqApi = initEnquireModal();

    window.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      if (enqApi.open) enqApi.close(); else if (lbApi.isOpen) lbApi.close(); else if (pvApi.isOpen) pvApi.close(); else if (sheet.open) sheet.close();
    });

    intro();
    if (reduce) { ScrollTrigger.refresh(); }

    const refresh = () => ScrollTrigger.refresh();
    window.addEventListener('load', refresh);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(refresh);
    setTimeout(() => { if (!root.classList.contains('ready')) { forceReady(); startScroll(); } }, 9000);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
