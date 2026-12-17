(function (d, w) {
  "use strict";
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
