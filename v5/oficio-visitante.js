(function (d, w) {
  "use strict";
  var OFICIOS = ["tecnico", "perito", "tasador", "arquitecto", "gestor"];
  var DE_PAGINA = {
    "aparejadores": "tecnico", "bc3-a-excel": "tecnico", "calculadora-patron-sombras-ce3x": "tecnico",
    "calculadora-residuos-obra": "tecnico", "calculadora-lotes-hormigon": "tecnico",
    "peritos": "perito", "calculadora-provision-fondos-perito": "perito",
    "tasadores": "tasador", "calculadora-homogeneizacion-testigos": "tasador",
    "calculadora-depreciacion-ross-heidecke": "tasador", "calculadora-valor-residual": "tasador",
    "calculadora-valor-reemplazamiento": "tasador", "calculadora-residual-dinamico": "tasador",
    "guia-croquis-a-escala": "tasador", "guia-testigos": "tasador", "guia-catastro-en-lote": "tasador"
  };
  var DE_CODIGO = [[/^c-tecnicos/, "tecnico"], [/^c-peritos/, "perito"], [/^c-gestor/, "gestor"]];

  function delVisitante() {
    var q = new URLSearchParams(w.location.search);
    var dicho = (q.get("oficio") || "").toLowerCase();
    if (OFICIOS.indexOf(dicho) >= 0) return dicho;
    var codigo = (q.get("o") || "").toLowerCase();
    for (var i = 0; i < DE_CODIGO.length; i += 1) if (DE_CODIGO[i][0].test(codigo)) return DE_CODIGO[i][1];
    try {
      var r = new URL(d.referrer);
      if (r.host !== w.location.host) return "";
      var nombre = r.pathname.replace(/^\/(autonomia\/)?/, "").replace(/\.html$/, "").replace(/\/$/, "");
      return DE_PAGINA[nombre] || "";
    } catch (e) { return ""; }
  }

  var oficio = delVisitante();
  if (!oficio) return;
  d.documentElement.setAttribute("data-visitante", oficio);

  function es(el, quien) { return (" " + el.getAttribute("data-para") + " ").indexOf(" " + quien + " ") >= 0; }
  function poner() {
    [].forEach.call(d.querySelectorAll("[data-variantes]"), function (grupo) {
      var hijos = [].filter.call(grupo.children, function (h) { return h.hasAttribute("data-para"); });
      var suyo = hijos.some(function (h) { return es(h, oficio); }) ? oficio : "defecto";
      hijos.forEach(function (h) { h.hidden = !es(h, suyo); });
    });
    var campo = d.getElementById("f-actividad");
    var ejemplo = campo && campo.getAttribute("data-placeholder-" + oficio);
    if (ejemplo) campo.setAttribute("placeholder", ejemplo);
  }
  if (d.readyState === "loading") d.addEventListener("DOMContentLoaded", poner); else poner();
})(document, window);
