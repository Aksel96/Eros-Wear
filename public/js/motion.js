// public/js/motion.js · Movimiento de Eros Wear
// Lenis (scroll suave) + GSAP ScrollTrigger + SplitText.
// Todo respeta «reducir movimiento» y, si algo falla, el contenido queda visible.
(function () {
    'use strict';

    const root = document.documentElement;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const $ = (s, c = document) => c.querySelector(s);
    const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));

    // ------------------------------------------------------------------
    // Cortina de salida para navegadores sin View Transitions
    // ------------------------------------------------------------------
    function initCurtain() {
        if (reduce || !root.classList.contains('no-vt')) return;
        document.addEventListener('click', e => {
            if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
            const a = e.target.closest('a[href]');
            if (!a || a.target === '_blank' || a.hasAttribute('download') || a.dataset.noTransition !== undefined) return;
            const url = new URL(a.href, location.href);
            if (url.origin !== location.origin) return;
            if (url.pathname === location.pathname && url.search === location.search && url.hash) return;
            e.preventDefault();
            root.classList.add('is-leaving');
            setTimeout(() => { location.href = url.href; }, 520);
        });
        window.addEventListener('pageshow', e => { if (e.persisted) root.classList.remove('is-leaving'); });
    }
    initCurtain();

    const showAll = () => {
        root.classList.remove('motion');
        $$('[data-count]').forEach(el => { el.textContent = el.dataset.count; });
    };

    if (reduce || !window.gsap || !window.ScrollTrigger) {
        showAll();
        return;
    }
    window.__erosMotion = true;

    const { gsap, ScrollTrigger } = window;
    gsap.registerPlugin(ScrollTrigger);
    const hasSplit = Boolean(window.SplitText);
    if (hasSplit) gsap.registerPlugin(window.SplitText);
    ScrollTrigger.config({ ignoreMobileResize: true });
    gsap.defaults({ ease: 'expo.out', duration: 1.1 });

    // ------------------------------------------------------------------
    // Scroll suave con Lenis (rueda/trackpad; en táctil se mantiene el nativo)
    // ------------------------------------------------------------------
    const path = document.body.dataset.path || '/';
    if (window.Lenis && !path.startsWith('/tester')) {
        const lenis = new window.Lenis({ lerp: 0.11, wheelMultiplier: 1, anchors: { offset: -80 } });
        window.erosLenis = lenis;
        lenis.on('scroll', ScrollTrigger.update);
        gsap.ticker.add(time => lenis.raf(time * 1000));
        gsap.ticker.lagSmoothing(0);
    }

    const split = (el, type, extra = {}) => (hasSplit ? window.SplitText.create(el, { type, ...extra }) : null);

    // Espera a las fuentes para que SplitText mida bien (con tope de tiempo)
    const fontsReady = Promise.race([
        document.fonts ? document.fonts.ready : Promise.resolve(),
        new Promise(r => setTimeout(r, 1200))
    ]);

    fontsReady.then(() => {
        initIntro();
        initHero();
        initMarquee();
        initManifesto();
        initHorizontal();
        initReveals();
        initStack();
        initParallax();
        initFooter();
        initCursor();
        initMagnetic();
        ScrollTrigger.refresh();
    });

    // ------------------------------------------------------------------
    // Entrada de página
    // ------------------------------------------------------------------
    function initIntro() {
        const headings = $$('.page-hero h1, .auth-card h1, .pdp-info h1, .studio-head h1, .gate h1, .error-page .code');
        headings.forEach(h => {
            gsap.set(h, { opacity: 1 });
            const s = split(h, 'lines,words', { mask: 'lines', linesClass: 'split-line' });
            if (s) gsap.from(s.words, { yPercent: 110, rotate: 4, stagger: 0.06, duration: 1.2, delay: 0.15 });
        });
        const items = $$('[data-intro]').filter(el => !headings.includes(el));
        if (items.length) gsap.fromTo(items, { opacity: 0, y: 28 }, { opacity: 1, y: 0, stagger: 0.09, delay: 0.25 });
        $$('[data-intro-group]').forEach(group => {
            const kids = Array.from(group.children).filter(k => !headings.includes(k));
            gsap.fromTo(kids, { opacity: 0, y: 24 }, { opacity: 1, y: 0, stagger: 0.06, delay: 0.2 });
        });
    }

    // ------------------------------------------------------------------
    // Portada: letras que entran y se separan, prenda que crece al bajar
    // ------------------------------------------------------------------
    function initHero() {
        const hero = $('[data-hero-pin]');
        if (!hero) return;
        const words = $$('[data-hero-word]', hero);
        const figure = $('[data-hero-figure]', hero);
        const img = figure && $('img', figure);

        const intro = gsap.timeline({ delay: 0.1 });
        words.forEach((w, i) => {
            const s = split(w, 'chars');
            if (s) intro.from(s.chars, { yPercent: i ? -120 : 120, opacity: 0, stagger: 0.05, duration: 1.3 }, i * 0.12);
        });
        if (figure) intro.from(figure, { scale: 0.6, opacity: 0, rotate: -12, duration: 1.6 }, 0.25);
        intro.from('.hero-orbit', { scale: 0.4, opacity: 0, duration: 1.8 }, 0.3);

        if (img) gsap.to(img, { y: -14, rotate: 1.5, duration: 3.2, ease: 'sine.inOut', yoyo: true, repeat: -1 });
        gsap.to('.hero-orbit', { rotate: 360, duration: 40, ease: 'none', repeat: -1 });

        const tl = gsap.timeline({
            defaults: { ease: 'none', duration: 1 },
            scrollTrigger: { trigger: hero, start: 'top top', end: '+=85%', scrub: 0.6, pin: true, anticipatePin: 1 }
        });
        if (words[0]) tl.to(words[0], { xPercent: -28 }, 0);
        if (words[1]) tl.to(words[1], { xPercent: 28 }, 0);
        if (figure) tl.to(figure, { scale: 1.45, rotate: -10, yPercent: -4 }, 0);
        tl.to('.hero-top, .hero-bottom, .hero-scroll', { opacity: 0, y: -50 }, 0)
          .to('.hero-glow', { opacity: 0.25, scale: 1.4 }, 0)
          .to('.hero-type', { opacity: 0.15 }, 0.4);
    }

    // ------------------------------------------------------------------
    // Marquesina: velocidad y sentido según el scroll
    // ------------------------------------------------------------------
    function initMarquee() {
        const rows = $$('[data-marquee]');
        if (!rows.length) return;
        const tweens = rows.map(row => {
            const track = $('.marquee-track', row);
            const dir = Number(row.dataset.marquee) || 1;
            return {
                dir,
                track,
                tween: dir > 0
                    ? gsap.fromTo(track, { xPercent: 0 }, { xPercent: -50, duration: 38, ease: 'none', repeat: -1 })
                    : gsap.fromTo(track, { xPercent: -50 }, { xPercent: 0, duration: 38, ease: 'none', repeat: -1 })
            };
        });
        let sign = 1;
        ScrollTrigger.create({
            trigger: '.marquee',
            start: 'top bottom',
            end: 'bottom top',
            onUpdate(self) {
                const v = self.getVelocity();
                if (self.direction !== 0) sign = self.direction;
                const boost = 1 + Math.min(Math.abs(v) / 300, 6);
                tweens.forEach(t => {
                    gsap.to(t.tween, { timeScale: sign * boost, duration: 0.2, overwrite: true });
                    gsap.to(t.tween, { timeScale: sign, duration: 1.2, delay: 0.2 });
                });
            }
        });
    }

    // ------------------------------------------------------------------
    // Manifiesto: cada palabra se enciende con el scroll
    // ------------------------------------------------------------------
    function initManifesto() {
        $$('[data-scrub-words]').forEach(el => {
            const s = split(el, 'words', { wordsClass: 'word' });
            if (!s) return;
            gsap.to(s.words, {
                opacity: 1,
                stagger: 0.1,
                ease: 'none',
                scrollTrigger: { trigger: el, start: 'top 85%', end: 'bottom 50%', scrub: true }
            });
        });
    }

    // ------------------------------------------------------------------
    // Tendencia: el scroll vertical mueve el riel en horizontal
    // ------------------------------------------------------------------
    function initHorizontal() {
        const section = $('[data-hscroll]');
        const track = section && $('[data-hscroll-track]', section);
        if (!track) return;
        const cards = $$('.trend-card', track);
        const bar = $('[data-hscroll-bar]', section);
        const index = $('[data-hscroll-index]', section);
        const total = Math.max(1, cards.length - 1);
        const distance = () => Math.max(0, track.scrollWidth - document.documentElement.clientWidth);
        if (distance() < 40) return;

        section.classList.add('is-pinned');
        const tween = gsap.to(track, {
            x: () => -distance(),
            ease: 'none',
            scrollTrigger: {
                trigger: section,
                start: 'top top',
                end: () => '+=' + distance(),
                pin: true,
                scrub: 0.7,
                anticipatePin: 1,
                invalidateOnRefresh: true,
                onUpdate(self) {
                    if (bar) bar.style.transform = `scaleX(${self.progress})`;
                    if (index) index.textContent = String(Math.min(total, Math.round(self.progress * (total - 1)) + 1)).padStart(2, '0');
                }
            }
        });
        // Cada prenda gira un poco al cruzar la pantalla
        cards.forEach(card => {
            const img = $('img', card);
            if (!img) return;
            gsap.fromTo(img, { rotate: 6, scale: 0.9 }, {
                rotate: -6, scale: 1, ease: 'none',
                scrollTrigger: { trigger: card, containerAnimation: tween, start: 'left right', end: 'right left', scrub: true }
            });
        });
    }

    // ------------------------------------------------------------------
    // Apariciones al hacer scroll
    // ------------------------------------------------------------------
    function initReveals() {
        // Títulos por líneas con máscara
        $$('[data-split-lines]').forEach(el => {
            const s = split(el, 'lines,words', { mask: 'lines', linesClass: 'split-line' });
            if (!s) return;
            gsap.from(s.words, { yPercent: 110, stagger: 0.05, duration: 1.2, scrollTrigger: { trigger: el, start: 'top 88%', once: true } });
        });

        // Elementos sueltos y grupos escalonados
        gsap.set('[data-reveal], [data-stagger]', { y: 40 });
        ScrollTrigger.batch('[data-reveal], [data-stagger]', {
            start: 'top 92%',
            once: true,
            onEnter: els => gsap.to(els, { opacity: 1, y: 0, stagger: 0.08, duration: 1.1, overwrite: true })
        });

        // Máscaras que se abren
        $$('[data-clip-reveal]').forEach(el => {
            gsap.to(el, {
                clipPath: 'inset(0% 0% 0% 0% round 32px)',
                ease: 'none',
                scrollTrigger: { trigger: el, start: 'top 95%', end: 'top 45%', scrub: 0.5 }
            });
        });

        // Contadores
        $$('[data-count]').forEach(el => {
            const target = Number(el.dataset.count);
            if (!Number.isFinite(target)) return;
            const o = { v: 0 };
            el.textContent = '0';
            gsap.to(o, {
                v: target, duration: 1.8, ease: 'power3.out',
                onUpdate: () => { el.textContent = Math.round(o.v); },
                scrollTrigger: { trigger: el, start: 'top 92%', once: true }
            });
        });
    }

    // ------------------------------------------------------------------
    // Tarjetas apiladas: la de atrás se encoge cuando llega la siguiente
    // ------------------------------------------------------------------
    function initStack() {
        $$('[data-stack]').forEach(stack => {
            const cards = $$('.stack-card', stack);
            cards.forEach((card, i) => {
                const next = cards[i + 1];
                if (!next) return;
                gsap.to(card, {
                    scale: 0.92,
                    opacity: 0.55,
                    ease: 'none',
                    scrollTrigger: { trigger: next, start: 'top bottom', end: 'top 30%', scrub: true }
                });
            });
        });
    }

    // ------------------------------------------------------------------
    // Parallax ligero
    // ------------------------------------------------------------------
    function initParallax() {
        $$('[data-speed]').forEach(el => {
            const speed = Number(el.dataset.speed) || 0.8;
            const amount = (1 - speed) * 60;
            gsap.fromTo(el, { yPercent: -amount / 2 }, {
                yPercent: amount / 2,
                ease: 'none',
                scrollTrigger: { trigger: el.parentElement, start: 'top bottom', end: 'bottom top', scrub: true }
            });
        });
    }

    // ------------------------------------------------------------------
    // Pie: la palabra gigante sube letra por letra
    // ------------------------------------------------------------------
    function initFooter() {
        const word = $('[data-footer-word]');
        if (!word) return;
        const s = split(word, 'chars', { charsClass: 'char' });
        if (!s) return;
        gsap.from(s.chars, {
            yPercent: 100,
            stagger: 0.035,
            duration: 1.2,
            scrollTrigger: { trigger: word, start: 'top 98%', once: true }
        });
    }

    // ------------------------------------------------------------------
    // Cursor y botones magnéticos (solo con ratón)
    // ------------------------------------------------------------------
    function initCursor() {
        const cursor = $('.cursor');
        if (!cursor || !finePointer) return;
        const label = $('.cursor-label', cursor);
        const xTo = gsap.quickTo(cursor, 'x', { duration: 0.35, ease: 'power3' });
        const yTo = gsap.quickTo(cursor, 'y', { duration: 0.35, ease: 'power3' });
        window.addEventListener('pointermove', e => {
            if (e.pointerType !== 'mouse') return;
            cursor.classList.add('is-visible');
            xTo(e.clientX);
            yTo(e.clientY);
        }, { passive: true });
        document.addEventListener('pointerleave', () => cursor.classList.remove('is-visible'));
        document.addEventListener('pointerover', e => {
            const withLabel = e.target.closest('[data-cursor]');
            const interactive = e.target.closest('a, button, label, select, [role="button"], input[type="submit"]');
            cursor.classList.toggle('has-label', Boolean(withLabel));
            cursor.classList.toggle('is-hover', Boolean(interactive) && !withLabel);
            if (withLabel) label.textContent = withLabel.dataset.cursor;
        });
    }

    function initMagnetic() {
        if (!finePointer) return;
        $$('[data-magnetic]').forEach(el => {
            const xTo = gsap.quickTo(el, 'x', { duration: 0.6, ease: 'elastic.out(1, 0.4)' });
            const yTo = gsap.quickTo(el, 'y', { duration: 0.6, ease: 'elastic.out(1, 0.4)' });
            el.addEventListener('pointermove', e => {
                const r = el.getBoundingClientRect();
                xTo((e.clientX - r.left - r.width / 2) * 0.3);
                yTo((e.clientY - r.top - r.height / 2) * 0.4);
            });
            el.addEventListener('pointerleave', () => { xTo(0); yTo(0); });
        });
    }
})();
