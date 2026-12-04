// public/js/vt.js · Transiciones entre páginas (se carga en <head> para no perder «pagereveal»)
// - Navegadores con View Transitions entre documentos: la prenda vuela del catálogo
//   a la ficha de producto (y de regreso) con un elemento compartido.
// - Resto: cortina de color al salir y al entrar (ver .curtain en app.css).
(function () {
    'use strict';
    var root = document.documentElement;
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    root.classList.add('js');
    if (!reduce) {
        root.classList.add('motion');
        // Seguro: si el motor de animación no arranca, el contenido se muestra igual
        setTimeout(function () { if (!window.__erosMotion) root.classList.remove('motion'); }, 4000);
    }
    if (!window.CSSViewTransitionRule) root.classList.add('no-vt');

    var productId = function (url) {
        try {
            var m = new URL(url, location.href).pathname.match(/^\/product\/(\d+)/);
            return m ? m[1] : null;
        } catch (e) { return null; }
    };
    var lastClicked = null;
    document.addEventListener('pointerdown', function (e) { lastClicked = e.target.closest ? e.target.closest('a') : null; }, true);

    var tag = function (img, id, transition) {
        if (!img) return;
        img.style.viewTransitionName = 'g-' + id;
        transition.finished.finally(function () { img.style.viewTransitionName = ''; });
    };

    // Página que sale: nombra solo la imagen de la prenda pulsada
    window.addEventListener('pageswap', function (e) {
        if (!e.viewTransition || !e.activation || !e.activation.entry) return;
        var id = productId(e.activation.entry.url);
        if (!id) return;
        var pdpImage = document.getElementById('pdpImage');
        if (pdpImage) pdpImage.style.viewTransitionName = 'none';
        var img = (lastClicked && lastClicked.querySelector('img[data-vt="' + id + '"]')) ||
            document.querySelector('img[data-vt="' + id + '"]');
        tag(img, id, e.viewTransition);
    });

    // Página que entra: al volver de una ficha, la prenda regresa a su tarjeta
    window.addEventListener('pagereveal', function (e) {
        if (!e.viewTransition || !window.navigation || !navigation.activation || !navigation.activation.from) return;
        var from = productId(navigation.activation.from.url);
        if (!from || document.getElementById('pdpImage')) return;
        var img = document.querySelector('img[data-vt="' + from + '"]');
        if (!img) return;
        var r = img.getBoundingClientRect();
        if (r.bottom < 0 || r.top > innerHeight) return; // fuera de pantalla: solo transición general
        tag(img, from, e.viewTransition);
    });
})();
