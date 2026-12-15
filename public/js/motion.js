/* Eros Wear · movimiento de campaña (GSAP + ScrollTrigger + Lenis).
 * Nada se mueve solo en ciclo: todo avanza con el scroll.
 * Con prefers-reduced-motion la página queda quieta y completa. */
(function () {
    'use strict';

    const $ = (s, r = document) => r.querySelector(s);
    const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const header = document.getElementById('siteNav');

    // Cabecera: transparente sobre las portadas de color, sólida en el resto
    const overColor = Boolean($('.hero, .page-hero, .studio, .error-page'));
    function paintHeader() {
        if (!header) return;
        const solid = !overColor || window.scrollY > 40;
        header.classList.toggle('is-solid', solid);
    }
    paintHeader();
    window.addEventListener('scroll', paintHeader, { passive: true });

    if (reduce || !window.gsap || !window.ScrollTrigger) return;
    gsap.registerPlugin(ScrollTrigger);

    // Scroll suave
    let lenis = null;
    if (window.Lenis) {
        lenis = new Lenis({ lerp: 0.1 });
        window.erosLenis = lenis;
        lenis.on('scroll', ScrollTrigger.update);
        gsap.ticker.add(t => lenis.raf(t * 1000));
        gsap.ticker.lagSmoothing(0);
        $$('.drawer-body, .cart-footer, .account-menu, dialog').forEach(el => el.setAttribute('data-lenis-prevent', ''));
        // Con una hoja o el carrito abiertos el fondo no debe moverse
        new MutationObserver(() => {
            if (document.body.classList.contains('is-locked')) lenis.stop(); else lenis.start();
        }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
    }

    // Portada: el nombre sube más lento y la prenda se acerca
    const hero = $('#portada');
    if (hero) {
        const trig = { trigger: hero, start: 'top top', end: 'bottom top', scrub: true };
        gsap.to($('[data-hero-word]', hero), { yPercent: -18, ease: 'none', scrollTrigger: trig });
        gsap.to($('[data-hero-garment]', hero), { scale: 1.12, yPercent: 6, transformOrigin: '50% 40%', ease: 'none', scrollTrigger: trig });
        gsap.to($('[data-hero-stamp]', hero), { rotation: 90, ease: 'none', scrollTrigger: trig });
    }

    // Cinta: avanza al ritmo del scroll
    const track = $('[data-marquee]');
    if (track) {
        const run = () => track.scrollWidth - window.innerWidth;
        gsap.fromTo(track, { x: 0 }, {
            x: () => -Math.max(0, run()), ease: 'none',
            scrollTrigger: { trigger: track.parentElement, start: 'top bottom', end: 'bottom top', scrub: 0.6, invalidateOnRefresh: true }
        });
    }

    // Paneles apilados: cada uno se encoge un poco cuando llega el siguiente
    const panels = $$('[data-panel]');
    panels.forEach((panel, i) => {
        const next = panels[i + 1];
        if (!next) return;
        gsap.to(panel, {
            scale: 0.94, filter: 'brightness(.78)', ease: 'none',
            scrollTrigger: { trigger: next, start: 'top 85%', end: 'top 12%', scrub: true }
        });
    });

    // Palabra gigante del pie sube al terminar la página
    const word = $('.footer-word');
    if (word) {
        gsap.from(word, { yPercent: 30, ease: 'none', scrollTrigger: { trigger: word, start: 'top bottom', end: 'bottom bottom', scrub: true } });
    }

    window.addEventListener('load', () => ScrollTrigger.refresh());
})();
