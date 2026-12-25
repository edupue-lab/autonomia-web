(function () {
  "use strict";
  var O = window.Obra, R = window.Residuos, form = document.querySelector("[data-residuos]"), hoja = document.querySelector("[data-informe]");
  if (!O || !R || !form || !hoja) return;
  var campo = form.elements, resultado = null, bloques = null, cuerpo = form.querySelector("[data-filas]");

  function lee(el) { return O.numero(el.value.replace(/\s*(t\/m[²2³3]|m[²2³3]|t)\s*$/i, "")); }
  function pon(clave, texto) { Array.prototype.forEach.call(form.querySelectorAll('[data-sale="' + clave + '"]'), function (el) { el.textContent = texto; }); }
  function decir(t) { form.querySelector("[data-estado]").textContent = t; }

  R.OBRAS.forEach(function (o) { var x = O.elemento("option", o.nombre); x.value = o.id; campo.obra.appendChild(x); });
  R.SUELOS.forEach(function (s, i) { var x = O.elemento("option", s.nombre + " (" + O.corto(s.banco, 2) + " t/m³)"); x.value = String(i); campo.suelo.appendChild(x); });

  var filas = R.RESIDUOS.map(function (r) {
    var tr = O.elemento("tr"), th = O.elemento("th", r.nombre), sale = {};
    th.scope = "row";
    th.appendChild(O.elemento("small", "LER " + r.ler));
    tr.appendChild(th);
    [["pct", "% en peso"], ["dens", "t/m³"], ["precio", "€/t"]].forEach(function (c) {
      var td = O.elemento("td"), el = O.elemento("input");
      el.type = "text";
      el.inputMode = "decimal";
      el.setAttribute("aria-label", c[1] + " de " + r.nombre.toLowerCase());
      td.setAttribute("data-et", c[1]);
      td.appendChild(el);
      tr.appendChild(td);
      sale[c[0]] = el;
    });
    [["t", "Toneladas"], ["m3", "m³"]].forEach(function (c) {
      var td = O.elemento("td", "—", "cc-num");
      td.setAttribute("data-et", c[1]);
      tr.appendChild(td);
      sale[c[0]] = td;
    });
    cuerpo.appendChild(tr);
    return sale;
  });

  function ponDensidades() {
    R.densidades(R.obra(campo.obra.value), campo.fuente.value).forEach(function (d, i) { filas[i].dens.value = O.corto(d, 2); });
  }
  function ponObra() {
    var o = R.obra(campo.obra.value);
    campo.ratio.value = O.corto(o.ratio, 5);
    o.pct.forEach(function (p, i) { filas[i].pct.value = O.corto(p, 2); });
    ponDensidades();
  }

  function calcular() {
    var r = resultado = R.calcular({
      obra: campo.obra.value, m2: lee(campo.m2), ratio: lee(campo.ratio), fuente: campo.fuente.value,
      filas: filas.map(function (f) { return { pct: lee(f.pct), dens: lee(f.dens), precio: lee(f.precio) }; }),
      excavado: lee(campo.excavado), reutilizado: lee(campo.reutilizado), suelo: parseInt(campo.suelo.value, 10), contenedor: lee(campo.contenedor)
    }), hay = r.valido;
    bloques = R.informe(r);
    filas[R.TIERRAS].pct.disabled = filas[R.TIERRAS].dens.disabled = !!r.excavado;
    r.filas.forEach(function (f, i) {
      filas[i].t.textContent = f.t ? O.es(f.t, 2) : "—";
      filas[i].m3.textContent = f.m3 ? O.es(f.m3, 2) : "—";
    });
    pon("sumaPct", O.corto(r.sumaPct, 2) + " %");
    pon("t", hay ? O.es(r.t, 2) + " t" : "—");
    pon("m3", hay ? O.es(r.m3, 2) + " m³" : "—");
    pon("sinTierras", hay ? O.es(r.t - r.tierras.t, 2) + " t" : "—");
    pon("tierras", hay ? O.es(r.tierras.t, 2) + " t" : "—");
    pon("peligrosos", hay ? O.es(r.peligrosos.t, 2) + " t" : "—");
    pon("separar", hay ? String(r.filas.filter(function (f) { return f.supera; }).length) : "—");
    pon("coste", r.coste !== null ? O.es(r.coste, 2) + " €" : hay ? r.sinPrecio === r.conPeso.length ? "Sin precios" : "Faltan " + r.sinPrecio + " precios" : "—");
    pon("ratioM2", r.m2 && r.tipo.ratio !== r.ratio ? "Es tu ratio. El del decreto vasco para esta obra es " + O.corto(r.tipo.ratio, 5) + "." : "El del decreto vasco para esta obra. Cámbialo si tienes uno propio.");

    var raros = Array.prototype.filter.call(form.querySelectorAll('input[aria-invalid="true"]'), Boolean).map(function (el) { return "«" + el.value.trim() + "» no cuenta: escribe solo el número, por ejemplo 1.234,56."; });
    O.llenar(form.querySelector("[data-avisos]"), raros.concat(r.avisos).map(function (a) { return O.elemento("li", a); }));
    hoja.hidden = !bloques;
    form.querySelector("[data-copiar]").disabled = form.querySelector("[data-excel]").disabled = !bloques;
    if (bloques) O.pintar(hoja.querySelector("[data-bloques]"), bloques);
  }

  form.addEventListener("input", function (e) {
    var el = e.target;
    if (el === campo.obra) ponObra();
    if (el === campo.fuente) ponDensidades();
    if (el.inputMode === "decimal") el.setAttribute("aria-invalid", el.value.trim() && !(lee(el) >= 0) ? "true" : "false");
    decir("");
    calcular();
  });
  form.addEventListener("submit", function (e) { e.preventDefault(); });
  form.querySelector("[data-vaciar]").addEventListener("click", function () {
    [campo.m2, campo.excavado, campo.reutilizado].concat(filas.map(function (f) { return f.precio; })).forEach(function (el) { el.value = ""; el.setAttribute("aria-invalid", "false"); });
    form.querySelector("[data-ejemplo]").hidden = true;
    campo.m2.focus();
    calcular();
  });
  form.querySelector("[data-copiar]").addEventListener("click", function () { O.copiar(bloques, decir); });
  form.querySelector("[data-excel]").addEventListener("click", function () { O.descargar(R.hojas(resultado), "residuos-de-obra.xlsx", decir); });

  ponObra();
  calcular();
})();
