(() => {
  'use strict';

  const root = document.documentElement;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const pad = (n) => (n < 10 ? '0' : '') + n;

  const hasGSAP = Boolean(window.gsap && window.ScrollTrigger);
  if (hasGSAP) {
    gsap.registerPlugin(ScrollTrigger);
    ScrollTrigger.config({ ignoreMobileResize: true });
  }

  /* ============ 1. Word Splitting for Masked Editorial Reveals ============ */
  $$('[data-split]').forEach((el) => {
    let idx = 0;
    const walk = (node) => {
      Array.from(node.childNodes).forEach((n) => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach((t) => {
            if (!t) return;
            if (/^\s+$/.test(t)) {
              frag.appendChild(document.createTextNode(' '));
              return;
            }
            const w = document.createElement('span');
            w.className = 'w';
            const k = document.createElement('i');
            k.textContent = t;
            k.style.setProperty('--i', idx++);
            if (hasGSAP && !reduce) {
              gsap.set(k, { yPercent: 115, y: 0 });
            }
            w.appendChild(k);
            frag.appendChild(w);
          });
          node.replaceChild(frag, n);
        } else if (n.nodeType === 1) {
          if (n.tagName !== 'BR' && n.tagName !== 'SUP' && !n.classList.contains('sc')) {
            walk(n);
          }
        }
      });
    };
    walk(el);
    el.classList.add('split-ready');
  });

  /* ============ 2. Lenis Smooth Scroll + GSAP Ticker Sync ============ */
  let lenis = null;
  if (window.Lenis && !reduce) {
    try {
      lenis = new Lenis({
        lerp: 0.075,
        smoothWheel: true,
        wheelMultiplier: 0.95,
        syncTouch: false
      });
    } catch (e) {
      lenis = null;
    }
  }

  const easeInOutQuart = (t) => (t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2);

  function getTargetY(target, offset = 0) {
    if (typeof target === 'number') return target + offset;
    return target.getBoundingClientRect().top + window.scrollY + offset;
  }

  function scrollToTarget(target, opts = {}) {
    if (lenis) {
      const offset = opts.offset || 0;
      const dist = Math.abs(getTargetY(target, offset) - window.scrollY);
      const duration = opts.duration || Math.max(1.25, Math.min(2.6, 1.0 + dist / 3800));
      lenis.scrollTo(target, {
        duration,
        easing: easeInOutQuart,
        ...opts
      });
    } else if (typeof target === 'number') {
      window.scrollTo({ top: target, behavior: reduce ? 'auto' : 'smooth' });
    } else {
      target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
    }
  }

  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const id = a.getAttribute('href').slice(1);
    const target = document.getElementById(id);
    if (!target) return;
    e.preventDefault();
    scrollToTarget(target.id === 'top' ? 0 : target);
  });

  /* ============ 3. Topbar Theme, Chapter Counter & Scroll Progress ============ */
  const topbar = $('#topbar');
  const chapNum = $('#chap-num');
  const spn = $('#spn');
  const sections = $$('[data-ui]');

  function syncTopbar() {
    const vh = window.innerHeight;
    const max = root.scrollHeight - vh;
    const sp = max > 0 ? Math.max(0, Math.min(1, window.scrollY / max)) : 0;
    root.style.setProperty('--sp', sp.toFixed(4));
    if (spn) spn.textContent = `${pad(Math.round(sp * 99))}%`;

    const probeY = 80;
    let theme = 'dark';
    let chap = '01';
    for (let i = sections.length - 1; i >= 0; i--) {
      const r = sections[i].getBoundingClientRect();
      if (r.top <= probeY && r.bottom >= probeY) {
        theme = sections[i].getAttribute('data-ui') || 'dark';
        chap = sections[i].getAttribute('data-chap') || '01';
        break;
      }
    }
    if (topbar) topbar.classList.toggle('is-light', theme === 'light');
    if (chapNum) chapNum.textContent = chap;
  }

  if (lenis && hasGSAP) {
    lenis.on('scroll', () => {
      ScrollTrigger.update();
      syncTopbar();
    });
    gsap.ticker.add((time) => {
      lenis.raf(time * 1000);
    });
    gsap.ticker.lagSmoothing(0);
  } else {
    window.addEventListener('scroll', syncTopbar, { passive: true });
  }
  window.addEventListener('resize', syncTopbar);
  syncTopbar();

  if (hasGSAP) {
    let refreshTimer = null;
    const scheduleRefresh = () => {
      clearTimeout(refreshTimer);
      refreshTimer = setTimeout(() => ScrollTrigger.refresh(), 120);
    };
    window.addEventListener('load', scheduleRefresh);
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(scheduleRefresh);
    }
    $$('img[loading="lazy"]').forEach((img) => {
      if (!img.complete) img.addEventListener('load', scheduleRefresh, { once: true });
    });
  }

  /* ============ 4. Custom Magnetic Cursor + Magnetic Round Buttons ============ */
  if (hasGSAP && !reduce && finePointer) {
    const cursor = $('#cursor');
    if (cursor) {
      const label = $('span', cursor);
      const cx = gsap.quickTo(cursor, 'left', { duration: 0.22, ease: 'power3.out' });
      const cy = gsap.quickTo(cursor, 'top', { duration: 0.22, ease: 'power3.out' });

      window.addEventListener('mousemove', (e) => {
        cursor.classList.add('is-active');
        cx(e.clientX);
        cy(e.clientY);
      });

      document.addEventListener('mouseleave', () => {
        cursor.classList.remove('is-active');
      });

      $$('[data-cursor]').forEach((el) => {
        el.addEventListener('mouseenter', () => {
          if (label) label.textContent = el.getAttribute('data-cursor');
          cursor.classList.add('has-label');
        });
        el.addEventListener('mouseleave', () => {
          cursor.classList.remove('has-label');
        });
      });

      $$('.villa-card [data-open]').forEach((btn) => {
        btn.addEventListener('mouseenter', () => cursor.classList.remove('has-label'));
        btn.addEventListener('mouseleave', () => {
          if (label) label.textContent = 'View';
          cursor.classList.add('has-label');
        });
      });
    }

    $$('.round').forEach((btn) => {
      const span = $('span', btn);
      const bx = gsap.quickTo(btn, 'x', { duration: 0.45, ease: 'power3.out' });
      const by = gsap.quickTo(btn, 'y', { duration: 0.45, ease: 'power3.out' });
      const sx = span ? gsap.quickTo(span, 'x', { duration: 0.45, ease: 'power3.out' }) : null;
      const sy = span ? gsap.quickTo(span, 'y', { duration: 0.45, ease: 'power3.out' }) : null;

      btn.addEventListener('mousemove', (e) => {
        const r = btn.getBoundingClientRect();
        const dx = (e.clientX - (r.left + r.width / 2)) * 0.22;
        const dy = (e.clientY - (r.top + r.height / 2)) * 0.22;
        bx(dx);
        by(dy);
        if (sx && sy) {
          sx(dx * 0.4);
          sy(dy * 0.4);
        }
      });

      btn.addEventListener('mouseleave', () => {
        bx(0);
        by(0);
        if (sx && sy) {
          sx(0);
          sy(0);
        }
      });
    });
  }

  /* ============ 5. Split-Curtain Preloader & Hero Entrance ============ */
  (function initPreloader() {
    const pre = $('.pre');
    const preTop = $('.pre-curtain.top');
    const preBot = $('.pre-curtain.bot');
    const preCenter = $('.pre-center');
    const preBar = $('.pre-bar i');
    const prn = $('#prn');
    const heroWords = $$('.hero-left h1 .w > i');
    const heroScript = $('.hero-left h1 .sc');
    const heroLeftItems = $$('.hero-kicker, .hero-pair, .hero-scroll-cue');
    const heroPortal = $('.hero-portal');

    const instantReady = () => {
      root.classList.add('ready');
      root.style.overflow = '';
      if (pre) pre.style.display = 'none';
      if (hasGSAP) {
        gsap.set(heroWords, { yPercent: 0 });
        gsap.set([heroScript, heroLeftItems], { opacity: 1, y: 0 });
      }
      if (lenis) lenis.start();
    };

    if (reduce || !hasGSAP) {
      instantReady();
      return;
    }

    root.style.overflow = 'hidden';
    if (lenis) lenis.stop();
    window.scrollTo(0, 0);

    gsap.set(heroScript, { opacity: 0 });
    gsap.set(heroLeftItems, { opacity: 0, y: 18 });

    const counter = { val: 0 };
    const tl = gsap.timeline({
      onComplete: () => {
        if (pre) pre.style.display = 'none';
      }
    });

    tl.to(preBar, { scaleX: 1, duration: 1.35, ease: 'power3.inOut' }, 0)
      .to(
        counter,
        {
          val: 100,
          duration: 1.35,
          ease: 'power2.inOut',
          onUpdate: () => {
            if (prn) prn.textContent = pad(Math.round(counter.val));
          }
        },
        0
      )
      .to(preCenter, { opacity: 0, y: -16, duration: 0.45, ease: 'power2.in' })
      .to(preTop, { yPercent: -100, duration: 1.05, ease: 'expo.inOut' }, '-=0.15')
      .to(preBot, { yPercent: 100, duration: 1.05, ease: 'expo.inOut' }, '<')
      .fromTo(
        heroPortal,
        { scale: 1.06 },
        { scale: 1, duration: 1.15, ease: 'power3.out' },
        '-=0.8'
      )
      .add(() => {
        root.classList.add('ready');
        root.style.overflow = '';
        if (lenis) lenis.start();
        syncTopbar();
        ScrollTrigger.refresh();
      }, '-=0.75')
      .fromTo(
        heroWords,
        { yPercent: 115, y: 0 },
        { yPercent: 0, y: 0, duration: 0.95, ease: 'power3.out', stagger: 0.06 },
        '-=0.6'
      )
      .to(heroScript, { opacity: 1, duration: 0.85, ease: 'power2.out' }, '-=0.65')
      .to(heroLeftItems, { opacity: 1, y: 0, duration: 0.85, ease: 'power3.out', stagger: 0.09 }, '-=0.65');
  })();

  /* ============ 6. Global One-Shot Scroll Reveals ============ */
  if (hasGSAP && !reduce) {
    $$('[data-split]').forEach((el) => {
      if (el.closest('.hero-wrap')) return;
      const words = $$('.w > i', el);
      const sc = $('.sc', el);
      const trigger = { trigger: el, start: 'top 88%', once: true };

      if (words.length) {
        gsap.fromTo(
          words,
          { yPercent: 115, y: 0 },
          { yPercent: 0, y: 0, duration: 1.0, ease: 'power3.out', stagger: 0.03, scrollTrigger: trigger }
        );
      }
      if (sc) {
        gsap.to(sc, { opacity: 1, duration: 0.95, delay: 0.32, ease: 'power2.out', scrollTrigger: trigger });
      }
    });

    $$('[data-fade]').forEach((el) => {
      if (el.closest('.hero-wrap')) return;
      gsap.fromTo(
        el,
        { opacity: 0, y: 24 },
        {
          opacity: 1,
          y: 0,
          duration: 0.95,
          ease: 'power3.out',
          scrollTrigger: { trigger: el, start: 'top 88%', once: true }
        }
      );
    });
  } else {
    $$('[data-split] .w > i').forEach((i) => { i.style.transform = 'none'; });
    $$('[data-split] .sc').forEach((s) => { s.style.opacity = '1'; });
    $$('[data-fade]').forEach((f) => { f.style.opacity = '1'; f.style.transform = 'none'; });
  }

  /* ============ 7. Hero Scroll Choreography (Expanding Portal + Cross-Wipe) ============ */
  if (hasGSAP && !reduce) {
    const heroWrap = $('.hero-wrap');
    const mm = gsap.matchMedia();

    mm.add('(min-width: 821px)', () => {
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: heroWrap,
          start: 'top top',
          end: 'bottom bottom',
          scrub: 0.2,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            if (!heroWrap) return;
            heroWrap.setAttribute('data-ui', self.progress > 0.25 ? 'light' : 'dark');
            syncTopbar();
          }
        }
      });

      tl.to('.hero-left', { x: '-14vw', opacity: 0, ease: 'power2.in', duration: 0.34 }, 0)
        .to('.hero-badge', { opacity: 0, y: 16, duration: 0.2 }, 0.05)
        .fromTo(
          '.hero-portal',
          {
            clipPath: () => {
              const s = getComputedStyle($('.hero-stage'));
              return `inset(${s.paddingTop} ${s.paddingRight} ${s.paddingBottom} 46% round 20px)`;
            }
          },
          { clipPath: 'inset(0px 0px 0px 0% round 0px)', ease: 'power2.inOut', duration: 0.48 },
          0
        )
        .fromTo('.hero-portal .a', { scale: 1.12 }, { scale: 1.02, ease: 'none', duration: 1 }, 0)
        .fromTo(
          '.hero-portal .b',
          { clipPath: 'inset(100% 0% 0% 0%)', scale: 1.08 },
          { clipPath: 'inset(0% 0% 0% 0%)', scale: 1, ease: 'power1.inOut', duration: 0.45 },
          0.35
        )
        .fromTo('.hero-overlay-copy', { opacity: 0 }, { opacity: 1, duration: 0.18 }, 0.48)
        .fromTo('.hero-overlay-copy .ov-l', { x: '-4vw' }, { x: '0vw', duration: 0.35 }, 0.48)
        .fromTo('.hero-overlay-copy .ov-r', { x: '4vw' }, { x: '0vw', duration: 0.35 }, 0.48)
        .to('.hero-overlay-copy', { opacity: 0, y: '-4vh', duration: 0.18 }, 0.84);
    });

    mm.add('(max-width: 820px)', () => {
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: heroWrap,
          start: 'top top',
          end: 'bottom bottom',
          scrub: 0.2
        }
      });
      tl.to('.hero-left', { opacity: 0.25, y: -20, duration: 0.4 }, 0)
        .fromTo(
          '.hero-portal .b',
          { clipPath: 'inset(100% 0% 0% 0%)' },
          { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.6 },
          0.2
        );
    });
  }

  /* ============ 8. Three Reasons — Sticky Scrollytelling ============ */
  (function initReasons() {
    const btns = $$('.r-nav-btn');
    const descs = $$('.r-desc-box p');
    const cards = $$('.r-card');
    if (!btns.length || !cards.length) return;
    let active = 0;

    function setReason(idx) {
      if (idx === active) return;
      const old = active;
      active = idx;

      btns.forEach((b, k) => {
        b.classList.toggle('on', k === active);
        b.setAttribute('aria-selected', k === active ? 'true' : 'false');
      });

      if (!hasGSAP || reduce) {
        descs.forEach((d, k) => d.classList.toggle('on', k === active));
        return;
      }

      gsap.killTweensOf(descs);
      descs[old].classList.remove('on');
      gsap.to(descs[old], { opacity: 0, y: -8, duration: 0.25 });
      descs[active].classList.add('on');
      gsap.fromTo(descs[active], { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.55, delay: 0.1, ease: 'power3.out' });
    }

    btns.forEach((b, k) => {
      b.addEventListener('click', () => {
        setReason(k);
        if (cards[k]) scrollToTarget(cards[k], { offset: -110 });
      });
    });

    if (hasGSAP && !reduce) {
      cards.forEach((card, k) => {
        const wrap = $('.r-img-wrap', card);
        const img = $('img', card);

        if (wrap) {
          gsap.fromTo(
            wrap,
            { clipPath: 'inset(14% 0% 0% 0%)' },
            {
              clipPath: 'inset(0% 0% 0% 0%)',
              ease: 'power2.out',
              scrollTrigger: { trigger: card, start: 'top 85%', end: 'top 35%', scrub: true }
            }
          );
        }
        if (img) {
          gsap.fromTo(
            img,
            { yPercent: -8, scale: 1.06 },
            {
              yPercent: 8,
              scale: 1,
              ease: 'none',
              scrollTrigger: { trigger: card, start: 'top bottom', end: 'bottom top', scrub: true }
            }
          );
        }

        ScrollTrigger.create({
          trigger: card,
          start: 'top 52%',
          end: 'bottom 48%',
          onEnter: () => setReason(k),
          onEnterBack: () => setReason(k)
        });
      });
    }
  })();

  /* ============ 9. Quote Parallax & SVG Border Draw ============ */
  if (hasGSAP && !reduce) {
    gsap.fromTo(
      '.quote-sec img',
      { yPercent: -10, scale: 1.12 },
      {
        yPercent: 10,
        scale: 1,
        ease: 'none',
        scrollTrigger: { trigger: '.quote-sec', start: 'top bottom', end: 'bottom top', scrub: true }
      }
    );

    gsap.fromTo(
      '.quote-border rect',
      { strokeDashoffset: 1 },
      {
        strokeDashoffset: 0,
        ease: 'none',
        scrollTrigger: { trigger: '.quote-card', start: 'top 80%', end: 'center center', scrub: true }
      }
    );
  } else {
    const rect = $('.quote-border rect');
    if (rect) rect.style.strokeDashoffset = '0';
  }

  /* ============ 10. Location Intro Parallax + Pinned Horizontal Route ============ */
  if (hasGSAP && !reduce) {
    gsap.fromTo(
      '.loc-photo img',
      { yPercent: -9, scale: 1.06 },
      {
        yPercent: 9,
        scale: 1,
        ease: 'none',
        scrollTrigger: { trigger: '.loc-photo', start: 'top bottom', end: 'bottom top', scrub: true }
      }
    );

    const mm = gsap.matchMedia();
    mm.add('(min-width: 821px)', () => {
      const sec = $('.loc-hz');
      const track = $('.route-track');
      const viewport = $('.route-viewport');
      if (!sec || !track || !viewport) return;

      const getDist = () => Math.max(0, track.scrollWidth - viewport.clientWidth);

      const hzTween = gsap.to(track, {
        x: () => -getDist(),
        ease: 'none',
        scrollTrigger: {
          trigger: sec,
          start: 'top top',
          end: () => '+=' + (getDist() + window.innerHeight * 0.4),
          pin: true,
          anticipatePin: 1,
          scrub: 0.25,
          invalidateOnRefresh: true
        }
      });

      gsap.fromTo(
        '.route-svg path',
        { strokeDashoffset: 1 },
        {
          strokeDashoffset: 0,
          ease: 'none',
          scrollTrigger: {
            trigger: track,
            containerAnimation: hzTween,
            start: 'left 85%',
            end: 'right 95%',
            scrub: true
          }
        }
      );

      $$('.route-card').forEach((card) => {
        gsap.from(card, {
          opacity: 0,
          y: 35,
          duration: 0.75,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: card,
            containerAnimation: hzTween,
            start: 'left 88%',
            once: true
          }
        });
      });

      return () => {
        gsap.set(track, { clearProps: 'transform' });
      };
    });

    mm.add('(max-width: 820px)', () => {
      gsap.from('.route-card', {
        opacity: 0,
        y: 24,
        duration: 0.7,
        stagger: 0.08,
        ease: 'power3.out',
        scrollTrigger: { trigger: '.route-track', start: 'top 85%', once: true }
      });
    });
  } else {
    const rp = $('.route-svg path');
    if (rp) rp.style.strokeDashoffset = '0';
  }

  /* Route Cards 3D Tilt & Spotlight Hover */
  if (hasGSAP && !reduce && finePointer) {
    $$('.route-card').forEach((card) => {
      const liftY = gsap.quickTo(card, 'y', { duration: 0.45, ease: 'power3.out' });
      const rotX = gsap.quickTo(card, 'rotationX', { duration: 0.45, ease: 'power3.out' });
      const rotY = gsap.quickTo(card, 'rotationY', { duration: 0.45, ease: 'power3.out' });

      card.addEventListener('mousemove', (e) => {
        const r = card.getBoundingClientRect();
        const nx = (e.clientX - r.left) / r.width;
        const ny = (e.clientY - r.top) / r.height;
        card.style.setProperty('--mx', (nx * 100).toFixed(1) + '%');
        card.style.setProperty('--my', (ny * 100).toFixed(1) + '%');
        liftY(-10);
        rotY((nx - 0.5) * 9);
        rotX((0.5 - ny) * 9);
      });

      card.addEventListener('mouseleave', () => {
        liftY(0);
        rotX(0);
        rotY(0);
      });
    });
  }

  /* ============ 11. Aerial Expanding Cinema Frame ============ */
  if (hasGSAP && !reduce) {
    const mm = gsap.matchMedia();
    mm.add('(min-width: 821px)', () => {
      gsap.fromTo(
        '.aerial-frame',
        { clipPath: 'inset(0px 11vw 0px 11vw round 24px)' },
        {
          clipPath: 'inset(0px 0vw 0px 0vw round 0px)',
          ease: 'power1.inOut',
          scrollTrigger: {
            trigger: '.aerial-sec',
            start: 'top 80%',
            end: 'top 15%',
            scrub: true
          }
        }
      );
    });

    gsap.fromTo(
      '.aerial-frame .media-layer',
      { yPercent: -8 },
      {
        yPercent: 8,
        ease: 'none',
        scrollTrigger: { trigger: '.aerial-sec', start: 'top bottom', end: 'bottom top', scrub: true }
      }
    );
  }

  /* ============ 12. Residences Split-Focus Hover + Sheet Modal ============ */
  (function initResidences() {
    const duo = $('#res-duo');
    if (duo && finePointer) {
      $$('.villa-card', duo).forEach((card) => {
        const key = card.getAttribute('data-villa');
        card.addEventListener('mouseenter', () => duo.setAttribute('data-focus', key));
        card.addEventListener('focusin', () => duo.setAttribute('data-focus', key));
      });
      duo.addEventListener('mouseleave', () => duo.removeAttribute('data-focus'));
    }

    const sheet = $('#sheet');
    if (!sheet) return;
    const bg = $('.sheet-bg', sheet);
    const panel = $('.sheet-in', sheet);
    let lastFocus = null;

    const DATA = {
      earth: {
        t: 'Earth<span class="sc">Villa</span>',
        p: 'A 3 BHK duplex on the ground and first floors, with an independent threshold, a private garden and a deck. Forty homes across the west, north and east facing wings.',
        f: [
          ['Type', '3 BHK Duplex'],
          ['Floors', 'Ground + First'],
          ['Outdoor', 'Private garden & deck'],
          ['Car parks', '2 covered'],
          ['Count', '40 homes'],
          ['Vastu', '100%']
        ],
        r: [
          ['Carpet area (RERA)', '1,716.46', '2,049.54', '1,934.38'],
          ['Balcony area', '285.46', '313.05', '304.10'],
          ['Total carpet area', '2,173.03', '2,426.26', '2,361.43'],
          ['Super built-up area', '3,054.79', '3,273.76', '3,299.24']
        ]
      },
      sky: {
        t: 'Sky<span class="sc">Villa</span>',
        p: 'A 4 BHK triplex on the second, third and fourth floors with a terrace above. Elevated balconies, a private sky terrace and views over the neighbourhood. Forty homes across the three wings.',
        f: [
          ['Type', '4 BHK Triplex'],
          ['Floors', 'Second to Fourth + Terrace'],
          ['Outdoor', 'Balconies & sky terrace'],
          ['Car parks', '2 covered'],
          ['Count', '40 homes'],
          ['Vastu', '100%']
        ],
        r: [
          ['Carpet area (RERA)', '2,374.65', '2,901.77', '2,555.86'],
          ['Balcony area', '607.46', '478.69', '624.43'],
          ['Total carpet area', '3,059.19', '3,507.80', '3,412.15'],
          ['Super built-up area', '4,390.56', '4,865.10', '4,864.75']
        ]
      }
    };

    function openSheet(key, fromBtn) {
      const d = DATA[key];
      if (!d) return;
      lastFocus = fromBtn;
      $('#sheet-h').innerHTML = d.t;
      $('#sheet-p').textContent = d.p;
      $('#sheet-f').innerHTML = d.f.map((x) => `<div><dt>${x[0]}</dt><dd>${x[1]}</dd></div>`).join('');
      $('#sheet-t').innerHTML = d.r.map((x) => `<tr><td>${x[0]}</td><td>${x[1]}</td><td>${x[2]}</td><td>${x[3]}</td></tr>`).join('');

      sheet.hidden = false;
      sheet.classList.add('open');
      document.body.classList.add('modal-open');
      if (lenis) lenis.stop();
      root.style.overflow = 'hidden';

      if (hasGSAP && !reduce) {
        gsap.killTweensOf([bg, panel]);
        gsap.fromTo(bg, { opacity: 0 }, { opacity: 1, duration: 0.5, ease: 'power2.out' });
        gsap.fromTo(panel, { x: 0, xPercent: 100 }, { x: 0, xPercent: 0, duration: 0.85, ease: 'expo.inOut' });
        gsap.from('.sheet .facts > div, .sheet tbody tr', {
          opacity: 0,
          y: 12,
          duration: 0.45,
          stagger: 0.04,
          delay: 0.35,
          ease: 'power2.out'
        });
      } else {
        bg.style.opacity = '1';
        panel.style.transform = 'none';
      }

      $('.sheet-top button', sheet)?.focus();
    }

    function closeSheet() {
      if (!sheet.classList.contains('open')) return;
      const done = () => {
        sheet.classList.remove('open');
        sheet.hidden = true;
        document.body.classList.remove('modal-open');
        root.style.overflow = '';
        if (lenis) lenis.start();
        if (lastFocus) lastFocus.focus();
      };

      if (hasGSAP && !reduce) {
        gsap.to(bg, { opacity: 0, duration: 0.4, ease: 'power2.in' });
        gsap.to(panel, { x: 0, xPercent: 100, duration: 0.6, ease: 'expo.inOut', onComplete: done });
      } else {
        done();
      }
    }

    $$('[data-open]').forEach((b) => b.addEventListener('click', () => openSheet(b.getAttribute('data-open'), b)));
    $$('.villa-card').forEach((card) => {
      card.addEventListener('click', (e) => {
        if (e.target.closest('[data-open]')) return;
        const key = card.getAttribute('data-villa');
        openSheet(key, $('[data-open]', card) || card);
      });
    });
    $$('[data-close]', sheet).forEach((b) => b.addEventListener('click', closeSheet));
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeSheet();
    });
  })();

  /* ============ 13. Amenities — Pinned Layered Deck ============ */
  (function initAmenities() {
    const sec = $('.amen-sec');
    const slides = $$('.amen-slide');
    const pills = $$('.amen-pills button');
    const count = $('#amen-count');
    if (!sec || !slides.length) return;

    const total = slides.length;

    function updateHud(idx) {
      pills.forEach((p, k) => p.classList.toggle('on', k === idx));
      if (count) count.textContent = `${pad(idx + 1)} / ${pad(total)}`;
    }

    if (!hasGSAP || reduce) {
      updateHud(0);
      return;
    }

    const mm = gsap.matchMedia();
    mm.add('(min-width: 821px)', () => {
      slides.forEach((s, i) => {
        s.style.zIndex = String(i + 1);
        gsap.set(s, { yPercent: i === 0 ? 0 : 100, scale: 1, opacity: 1 });
      });

      const stepHeight = window.innerHeight * 0.95;
      const totalScroll = stepHeight * (total - 1);

      const deckTl = gsap.timeline({
        scrollTrigger: {
          trigger: sec,
          start: 'top top',
          end: () => '+=' + totalScroll,
          pin: true,
          anticipatePin: 1,
          scrub: 0.2,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            const active = Math.min(total - 1, Math.round(self.progress * (total - 1)));
            updateHud(active);
          }
        }
      });

      for (let i = 1; i < total; i++) {
        const step = i - 1;
        deckTl
          .fromTo(
            slides[i],
            { yPercent: 100, opacity: 1, scale: 1 },
            { yPercent: 0, ease: 'none', duration: 1 },
            step
          )
          .to(
            slides[i - 1],
            { scale: 0.94, opacity: 0.45, ease: 'none', duration: 0.85 },
            step
          )
          .to(
            slides[i - 1],
            { opacity: 0, ease: 'none', duration: 0.15 },
            step + 0.85
          );
      }

      pills.forEach((btn, i) => {
        btn.addEventListener('click', () => {
          const st = deckTl.scrollTrigger;
          if (!st) return;
          const targetScroll = st.start + (st.end - st.start) * (i / (total - 1));
          scrollToTarget(targetScroll);
        });
      });

      return () => {
        gsap.set(slides, { clearProps: 'transform,opacity,zIndex' });
      };
    });
  })();

  /* ============ 14. Ground to Live On + Featured Stage & Filmstrip Gallery ============ */
  if (hasGSAP && !reduce) {
    gsap.fromTo(
      '.live-plum-card img',
      { yPercent: -9, scale: 1.06 },
      {
        yPercent: 9,
        scale: 1,
        ease: 'none',
        scrollTrigger: { trigger: '.live-plum-card', start: 'top bottom', end: 'bottom top', scrub: true }
      }
    );
  }

  (function initGallery() {
    const stage = $('#gal-stage');
    if (!stage) return;
    const imgs = $$('img', stage);
    const thumbs = $$('.gal-thumb');
    const lab = $('#galn');
    const n = imgs.length;
    let cur = 0;

    function show(idx, dir = 1) {
      const target = (idx + n) % n;
      if (target === cur) return;
      const old = cur;
      cur = target;

      thumbs.forEach((t, k) => t.classList.toggle('on', k === cur));
      if (lab) lab.textContent = `${pad(cur + 1)} / ${pad(n)}`;

      if (!hasGSAP || reduce) {
        imgs.forEach((img, k) => img.classList.toggle('on', k === cur));
        return;
      }

      gsap.killTweensOf(imgs);
      imgs.forEach((img, k) => {
        if (k !== cur && k !== old) {
          img.classList.remove('on');
          gsap.set(img, { opacity: 0, zIndex: 0 });
        }
      });

      imgs[old].classList.remove('on');
      imgs[old].style.zIndex = '1';
      imgs[cur].classList.add('on');
      imgs[cur].style.zIndex = '2';

      const fromClip = dir >= 0 ? 'inset(0% 0% 0% 100%)' : 'inset(0% 100% 0% 0%)';
      gsap.fromTo(
        imgs[cur],
        { opacity: 1, clipPath: fromClip, scale: 1.08 },
        {
          opacity: 1,
          clipPath: 'inset(0% 0% 0% 0%)',
          scale: 1,
          duration: 0.95,
          ease: 'expo.inOut',
          onComplete: () => {
            if (old !== cur) gsap.set(imgs[old], { opacity: 0 });
          }
        }
      );
    }

    $('#galp')?.addEventListener('click', () => show(cur - 1, -1));
    $('#galx')?.addEventListener('click', () => show(cur + 1, 1));
    stage.addEventListener('click', () => show(cur + 1, 1));
    thumbs.forEach((t, k) => t.addEventListener('click', () => show(k, k >= cur ? 1 : -1)));

    stage.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') { e.preventDefault(); show(cur + 1, 1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); show(cur - 1, -1); }
    });
  })();

  /* ============ 15. Masterplan Interactive Zoom Board ============ */
  (function initMasterplan() {
    const wrap = $('#mp-canvas');
    const btn = $('#mp-zoom');
    if (!wrap || !btn) return;
    const img = $('img', wrap);

    function toggleZoom() {
      const zoomed = wrap.classList.toggle('zoomed');
      btn.textContent = zoomed ? 'Reset plan −' : 'Zoom plan +';
      if (!zoomed && img) img.style.transformOrigin = 'center center';
    }

    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleZoom();
    });

    wrap.addEventListener('click', () => {
      if (wrap.classList.contains('zoomed')) toggleZoom();
    });

    wrap.addEventListener('mousemove', (e) => {
      if (!wrap.classList.contains('zoomed') || !img) return;
      const r = wrap.getBoundingClientRect();
      const px = ((e.clientX - r.left) / r.width) * 100;
      const py = ((e.clientY - r.top) / r.height) * 100;
      img.style.transformOrigin = `${px.toFixed(1)}% ${py.toFixed(1)}%`;
    });
  })();

  /* ============ 16. On Site Aligned Cards + Internal Parallax + Videos ============ */
  if (hasGSAP && !reduce) {
    gsap.from('.site-stills figure', {
      y: 26,
      opacity: 0,
      duration: 0.85,
      stagger: 0.08,
      ease: 'power3.out',
      scrollTrigger: { trigger: '.site-stills', start: 'top 86%', once: true }
    });

    gsap.fromTo(
      '.still-odd img',
      { yPercent: -7 },
      {
        yPercent: 7,
        ease: 'none',
        scrollTrigger: { trigger: '.site-stills', start: 'top bottom', end: 'bottom top', scrub: true }
      }
    );
    gsap.fromTo(
      '.still-even img',
      { yPercent: -11 },
      {
        yPercent: 11,
        ease: 'none',
        scrollTrigger: { trigger: '.site-stills', start: 'top bottom', end: 'bottom top', scrub: true }
      }
    );
  }

  (function initVideos() {
    const vs = $$('video[data-d]');
    if (!vs.length) return;
    const isMob = () => window.innerWidth <= 820;

    const vo = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          const v = e.target;
          if (e.isIntersecting) {
            if (!v.dataset.loaded) {
              v.dataset.loaded = '1';
              v.src = v.getAttribute(isMob() ? 'data-m' : 'data-d');
              v.addEventListener('error', () => { v.style.display = 'none'; }, { once: true });
            }
            if (!reduce && v.style.display !== 'none') {
              const pr = v.play();
              if (pr && pr.catch) pr.catch(() => {});
            }
          } else if (v.src && !v.paused) {
            v.pause();
          }
        });
      },
      { rootMargin: '40% 0px 40% 0px' }
    );

    vs.forEach((v) => {
      v.muted = true;
      vo.observe(v);
    });
  })();

  /* ============ 17. Architecture — Pinned Split-Door Reveal ============ */
  if (hasGSAP && !reduce) {
    const archSec = $('.arch-sec');
    const archTl = gsap.timeline({
      scrollTrigger: {
        trigger: archSec,
        start: 'top 65%',
        end: 'bottom bottom',
        scrub: 0.2,
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          if (!archSec) return;
          archSec.setAttribute('data-ui', self.progress > 0.28 ? 'light' : 'dark');
          syncTopbar();
        }
      }
    });

    archTl
      .fromTo('.arch-door.l', { xPercent: 0 }, { xPercent: -100, ease: 'power2.inOut', duration: 0.36 }, 0)
      .fromTo('.arch-door.r', { xPercent: 0 }, { xPercent: 100, ease: 'power2.inOut', duration: 0.36 }, 0)
      .fromTo('.arch-photo img', { scale: 1.2 }, { scale: 1, ease: 'power1.inOut', duration: 0.72 }, 0)
      .fromTo(
        '.arch-word',
        { x: '82vw', yPercent: -55, y: 0, opacity: 0 },
        {
          x: () => -(($('.arch-word')?.scrollWidth || window.innerWidth * 1.6) + 80),
          yPercent: -55,
          y: 0,
          ease: 'none',
          duration: 0.48
        },
        0.22
      )
      .to('.arch-word', { opacity: 1, ease: 'power2.out', duration: 0.06 }, 0.22)
      .fromTo('.arch-shade', { opacity: 0 }, { opacity: 1, ease: 'none', duration: 0.18 }, 0.66)
      .fromTo('.arch-caption', { opacity: 0, y: 32 }, { opacity: 1, y: 0, ease: 'power2.out', duration: 0.2 }, 0.70);
  } else {
    $$('.arch-door').forEach((d) => { d.style.display = 'none'; });
    const img = $('.arch-photo img');
    const shade = $('.arch-shade');
    const cap = $('.arch-caption');
    if (img) img.style.transform = 'none';
    if (shade) shade.style.opacity = '1';
    if (cap) { cap.style.opacity = '1'; cap.style.transform = 'none'; }
  }

  /* ============ 18. Figures 2x2 Grid Count-Up + Meters + Hover + Closing CTA ============ */
  if (hasGSAP && !reduce) {
    gsap.from('.fig-cell', {
      opacity: 0,
      y: 32,
      duration: 0.85,
      stagger: 0.1,
      ease: 'power3.out',
      scrollTrigger: { trigger: '.fig-grid', start: 'top 85%', once: true }
    });

    $$('.fig-cell').forEach((cell) => {
      const fill = Number(cell.getAttribute('data-fill')) || 1;
      const bar = $('.fig-meter i', cell);
      if (bar) {
        gsap.fromTo(
          bar,
          { scaleX: 0 },
          {
            scaleX: fill,
            duration: 1.35,
            ease: 'power3.out',
            scrollTrigger: { trigger: '.fig-grid', start: 'top 82%', once: true }
          }
        );
      }

      if (finePointer) {
        const lift = gsap.quickTo(cell, 'y', { duration: 0.4, ease: 'power3.out' });
        cell.addEventListener('mousemove', (e) => {
          const r = cell.getBoundingClientRect();
          cell.style.setProperty('--fx', (((e.clientX - r.left) / r.width) * 100).toFixed(1) + '%');
          cell.style.setProperty('--fy', (((e.clientY - r.top) / r.height) * 100).toFixed(1) + '%');
          lift(-6);
        });
        cell.addEventListener('mouseleave', () => lift(0));
      }
    });

    $$('.fig-n').forEach((el) => {
      const target = Number(el.getAttribute('data-count')) || 0;
      const suf = el.getAttribute('data-suf') || '';
      const counter = { val: 0 };
      gsap.to(counter, {
        val: target,
        duration: 1.4,
        ease: 'power2.out',
        scrollTrigger: { trigger: '.fig-grid', start: 'top 82%', once: true },
        onUpdate: () => {
          el.textContent = Math.round(counter.val) + suf;
        }
      });
    });

    gsap.fromTo(
      '.cta-sec img',
      { yPercent: -10, scale: 1.08 },
      {
        yPercent: 10,
        scale: 1,
        ease: 'none',
        scrollTrigger: { trigger: '.cta-sec', start: 'top bottom', end: 'bottom top', scrub: true }
      }
    );
  } else {
    $$('.fig-cell').forEach((cell) => {
      const fill = Number(cell.getAttribute('data-fill')) || 1;
      const bar = $('.fig-meter i', cell);
      if (bar) bar.style.transform = `scaleX(${fill})`;
    });
  }

  /* ============ 19. Footer Enquiry Form ============ */
  (function initFooterForm() {
    const form = $('#foot-form');
    const thanks = $('#foot-thanks');
    const resetBtn = $('#foot-reset');
    if (!form || !thanks) return;

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (hasGSAP && !reduce) {
        gsap.to(form, {
          opacity: 0,
          y: -10,
          duration: 0.35,
          ease: 'power2.in',
          onComplete: () => {
            form.hidden = true;
            thanks.hidden = false;
            gsap.fromTo(thanks, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.5, ease: 'power3.out' });
          }
        });
      } else {
        form.hidden = true;
        thanks.hidden = false;
      }
    });

    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        form.reset();
        thanks.hidden = true;
        form.hidden = false;
        if (hasGSAP && !reduce) {
          gsap.fromTo(form, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.45, ease: 'power3.out' });
        }
      });
    }
  })();

  /* ============ 20. Bottom-Right Circular Enquire Button & Split Modal ============ */
  (function initEnquireModal() {
    const trigger = $('#enquire-btn');
    const modal = $('#enquire-modal');
    if (!trigger || !modal) return;

    const bg = $('.enq-bg', modal);
    const card = $('.enq-card', modal);
    const asideImg = $('.enq-aside img', modal);
    const asideIn = $('.enq-aside-in', modal);
    const animItems = $$('.enq-anim', modal);
    const form = $('#enq-form');
    const thanks = $('#enq-thanks');
    const resetBtn = $('#enq-reset');
    let lastFocus = null;

    if (hasGSAP && !reduce && finePointer) {
      const fx = gsap.quickTo(trigger, 'x', { duration: 0.4, ease: 'power3.out' });
      const fy = gsap.quickTo(trigger, 'y', { duration: 0.4, ease: 'power3.out' });
      trigger.addEventListener('mousemove', (e) => {
        const r = trigger.getBoundingClientRect();
        fx((e.clientX - (r.left + r.width / 2)) * 0.28);
        fy((e.clientY - (r.top + r.height / 2)) * 0.28);
      });
      trigger.addEventListener('mouseleave', () => {
        fx(0);
        fy(0);
      });
    }

    function openEnquiry(fromEl) {
      lastFocus = fromEl || trigger;
      modal.hidden = false;
      modal.classList.add('open');
      document.body.classList.add('modal-open');
      if (lenis) lenis.stop();
      root.style.overflow = 'hidden';

      if (hasGSAP && !reduce) {
        gsap.killTweensOf([bg, card, asideImg, asideIn, ...animItems]);
        gsap.fromTo(bg, { opacity: 0 }, { opacity: 1, duration: 0.5, ease: 'power2.out' });
        gsap.fromTo(
          card,
          { clipPath: 'inset(100% 0% 0% 0% round 14px)', opacity: 1 },
          { clipPath: 'inset(0% 0% 0% 0% round 14px)', duration: 0.78, ease: 'expo.inOut' }
        );
        if (asideImg) {
          gsap.fromTo(asideImg, { scale: 1.16 }, { scale: 1, duration: 1.25, ease: 'power3.out', delay: 0.1 });
        }
        if (asideIn) {
          gsap.fromTo(asideIn, { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.65, ease: 'power3.out', delay: 0.24 });
        }
        gsap.fromTo(
          animItems,
          { opacity: 0, y: 18 },
          { opacity: 1, y: 0, duration: 0.55, stagger: 0.055, delay: 0.28, ease: 'power3.out' }
        );
      } else {
        bg.style.opacity = '1';
        card.style.clipPath = 'inset(0% 0% 0% 0% round 14px)';
      }

      const firstInput = $('input[name="name"]', modal);
      if (firstInput && !form.hidden) firstInput.focus();
      else $('[data-enq-close]', modal)?.focus();
    }

    function closeEnquiry() {
      if (!modal.classList.contains('open')) return;
      const done = () => {
        modal.classList.remove('open');
        modal.hidden = true;
        document.body.classList.remove('modal-open');
        root.style.overflow = '';
        if (lenis) lenis.start();
        if (lastFocus) lastFocus.focus();
      };

      if (hasGSAP && !reduce) {
        gsap.killTweensOf([bg, card]);
        gsap.to(card, {
          clipPath: 'inset(0% 0% 100% 0% round 14px)',
          duration: 0.52,
          ease: 'expo.inOut'
        });
        gsap.to(bg, { opacity: 0, duration: 0.45, delay: 0.08, ease: 'power2.in', onComplete: done });
      } else {
        done();
      }
    }

    trigger.addEventListener('click', () => openEnquiry(trigger));
    $$('[data-enq-close]', modal).forEach((el) => el.addEventListener('click', closeEnquiry));
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && modal.classList.contains('open')) closeEnquiry();
    });

    if (form && thanks) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        if (hasGSAP && !reduce) {
          gsap.to(form, {
            opacity: 0,
            y: -10,
            duration: 0.32,
            ease: 'power2.in',
            onComplete: () => {
              form.hidden = true;
              thanks.hidden = false;
              gsap.fromTo(thanks, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.55, ease: 'power3.out' });
            }
          });
        } else {
          form.hidden = true;
          thanks.hidden = false;
        }
      });
    }

    if (resetBtn && form && thanks) {
      resetBtn.addEventListener('click', () => {
        form.reset();
        thanks.hidden = true;
        form.hidden = false;
        if (hasGSAP && !reduce) {
          gsap.fromTo(form, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.45, ease: 'power3.out' });
        }
        $('input[name="name"]', form)?.focus();
      });
    }
  })();
})();
