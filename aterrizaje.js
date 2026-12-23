(function (d, w) {
  "use strict";
  (function () {
    var pagina = (d.body && d.body.getAttribute("data-pagina")) || "";
    if (!pagina || d.visibilityState === "prerender") return;
    var cuenta = d.body.getAttribute("data-cuenta") || "";
    var origen = "", desde = "";
    try {
      var q = new URLSearchParams(w.location.search);
      origen = (q.get("o") || q.get("utm_source") || "").toLowerCase();
      desde = d.referrer ? new URL(d.referrer).hostname.toLowerCase() : "";
    } catch (e) {   }
    var url = (/^https:\/\//.test(cuenta) ? cuenta : "cuenta") + "?p=" + pagina + "&e=pagina" +
      (/^[a-z0-9][a-z0-9-]{0,39}$/.test(origen) ? "&o=" + origen : "") +
      (/^[a-z0-9][a-z0-9.-]{0,38}$/.test(desde) ? "&r=" + desde : "");
    try {
      if (!(w.navigator.sendBeacon && w.navigator.sendBeacon(url)) && w.fetch) {
        w.fetch(url, { method: "POST", keepalive: true, mode: "no-cors" });
      }
    } catch (e) {   }
  })();

  d.addEventListener("click", function (ev) {
    var a = ev.target && ev.target.closest ? ev.target.closest("a[href^='descargar?']") : null;
    if (!a) return;
    var desde = (/[?&]desde=([a-z]+)/.exec(a.getAttribute("href")) || [])[1] || "otra";
    var cuenta = (d.body && d.body.getAttribute("data-cuenta")) || "";
    var url = (/^https:\/\//.test(cuenta) ? cuenta : "cuenta") + "?e=descarga&d=app-" + desde;
    try {
      if (!(w.navigator.sendBeacon && w.navigator.sendBeacon(url)) && w.fetch) {
        w.fetch(url, { method: "POST", keepalive: true, mode: "no-cors" });
      }
    } catch (e) {   }
  }, true);

  [].forEach.call(d.querySelectorAll("[data-al-ordenador]"), function (boton) {
    var canon = d.querySelector('link[rel="canonical"]');
    var url = canon ? canon.href : w.location.href.split(/[?#]/)[0];
    var aviso = boton.parentNode.querySelector("[data-al-ordenador-aviso]");
    var puedeCompartir = !!w.navigator.share;
    var puedeCopiar = !!(w.navigator.clipboard && w.navigator.clipboard.writeText);
    if (!puedeCompartir && !puedeCopiar) return;
    boton.hidden = false;
    function decir(t) { if (aviso) aviso.textContent = t; }
    boton.addEventListener("click", function () {
      if (puedeCompartir) {
        w.navigator.share({ title: d.title, text: "Para abrirla en el ordenador:", url: url }).catch(function () {});
        return;
      }
      w.navigator.clipboard.writeText(url).then(function () {
        decir("Enlace copiado. Pégatelo en un correo o en un WhatsApp y ábrelo en el ordenador.");
      }, function () { decir("No se ha podido copiar. La dirección es " + url); });
    });
  });

  if (!("IntersectionObserver" in w) || !w.matchMedia) return;
  var raiz = d.documentElement;
  var quieto = false;
  try { quieto = w.localStorage.getItem("autonomia-movimiento") === "quieto"; } catch (e) {   }
  var calma = quieto || w.matchMedia("(prefers-reduced-motion: reduce)").matches;

  [].forEach.call(d.querySelectorAll(".at-historia"), function (historia) {
    var pasos = [].slice.call(historia.querySelectorAll("ol > li"));
    var fotos = [].slice.call(historia.querySelectorAll(".at-historia-fotos img"));
    if (!pasos.length || fotos.length !== pasos.length) return;
    var ancho = w.matchMedia("(min-width: 64rem)");
    function elegir(i) {
      pasos.forEach(function (p, n) { p.classList.toggle("activa", n === i); });
      fotos.forEach(function (f, n) { f.classList.toggle("activa", n === i); });
    }
    var vigia = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (e) { if (e.isIntersecting) elegir(pasos.indexOf(e.target)); });
    }, { rootMargin: "-45% 0px -45% 0px" });
    function montar() {
      var viva = ancho.matches;
      historia.classList.toggle("at-historia-viva", viva);
      pasos.forEach(function (p) { viva ? vigia.observe(p) : vigia.unobserve(p); });
      if (viva) elegir(0);
    }
    montar();
    if (ancho.addEventListener) ancho.addEventListener("change", montar);
  });

  if (calma) return;
  var partes = d.querySelectorAll(".at-entra");
  if (!partes.length) return;
  raiz.classList.add("at-mueve");
  var entrada = new IntersectionObserver(function (entradas) {
    entradas.forEach(function (e) {
      if (e.isIntersecting) { e.target.classList.add("at-visto"); entrada.unobserve(e.target); }
    });
  }, { rootMargin: "0px 0px -8% 0px" });
  [].forEach.call(partes, function (p) { entrada.observe(p); });
})(document, window);
