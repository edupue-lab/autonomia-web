(function () {
  "use strict";
  var O = window.Obra, L = window.Lotes, form = document.querySelector("[data-lotes]"), hoja = document.querySelector("[data-informe]"), prueba = document.querySelector("[data-aceptar]");
  if (!O || !L || !form || !hoja || !prueba) return;
  var campo = form.elements, cuerpo = form.querySelector("[data-filas]"), filas = [], resultado = null, bloques = null;
  var FCK = [25, 30, 35, 40, 45, 50, 55, 60, 70, 80, 90, 100];
  var CAMPOS = [["nombre", "Elemento"], ["tipo", "Fila de la tabla"], ["fck", "fck"], ["m3", "m³"], ["m2", "m² construidos"], ["plantas", "Plantas"], ["semanas", "Semanas"]];
  var EJEMPLO = [["Zapatas y vigas riostras", "cimentacion", 30, 85, "", "", 1], ["Pilares", "pilares", 30, 81, 1350, 3, 6], ["Forjados y vigas", "flexion", 30, 235, 1350, 3, 6]];

  function lee(el) { return el.disabled ? NaN : O.numero(el.value.replace(/\s*m[²2³3]\s*$/i, "")); }
  function pon(caja, clave, texto) { Array.prototype.forEach.call(caja.querySelectorAll('[data-sale="' + clave + '"]'), function (el) { el.textContent = texto; }); }
  function decir(t) { form.querySelector("[data-estado]").textContent = t; }
  function opcion(texto, valor) { var o = O.elemento("option", texto); o.value = String(valor); return o; }

  function anadir(datos) {
    var tr = O.elemento("tr"), f = { tr: tr };
    CAMPOS.forEach(function (c, i) {
      var td = O.elemento("td"), el;
      if (c[0] === "tipo") { el = O.elemento("select"); L.TIPOS.forEach(function (t) { el.appendChild(opcion(t.nombre, t.id)); }); }
      else if (c[0] === "fck") { el = O.elemento("select"); FCK.forEach(function (x) { el.appendChild(opcion(x, x)); }); }
      else { el = O.elemento("input"); el.type = "text"; if (c[0] !== "nombre") el.inputMode = "decimal"; }
      el.setAttribute("aria-label", c[1]);
      el.setAttribute("data-campo", c[0]);
      el.value = typeof datos[i] === "number" && el.tagName === "INPUT" ? O.corto(datos[i], 2) : String(datos[i]);
      td.setAttribute("data-et", c[1]);
      td.appendChild(el);
      tr.appendChild(td);
      f[c[0]] = el;
    });
    [["lotes", "Lotes"], ["tomas", "Amasadas a controlar"]].forEach(function (c) {
      var td = O.elemento("td", "—", "cc-sale");
      td.setAttribute("data-et", c[1]);
      tr.appendChild(td);
      f[c[0]] = td;
    });
    var fin = O.elemento("td"), quitar = O.elemento("button", null, "to-quitar");
    quitar.appendChild(O.elemento("b", "×"));
    quitar.appendChild(O.elemento("span", "Quitar"));
    quitar.type = "button";
    quitar.setAttribute("aria-label", "Quitar este elemento");
    quitar.addEventListener("click", function () {
      filas.splice(filas.indexOf(f), 1);
      tr.remove();
      if (!filas.length) anadir(["", "flexion", 30, "", "", "", ""]);
      calcular();
    });
    fin.appendChild(quitar);
    tr.appendChild(fin);
    cuerpo.appendChild(tr);
    filas.push(f);
    return f;
  }

  function calcular() {
    filas.forEach(function (f) {
      var t = L.tipo(f.tipo.value);
      f.m2.disabled = !t.sup;
      f.plantas.disabled = !t.plantas && !t.continua;
      f.semanas.disabled = !!t.continua;
      f.plantas.parentNode.setAttribute("data-et", t.continua ? "Vertidos continuos" : "Plantas");
      f.plantas.setAttribute("aria-label", t.continua ? "Vertidos continuos" : "Plantas");
      f.plantas.placeholder = t.continua ? "vertidos" : "";
    });
    var r = resultado = L.calcular({
      hormigon: campo.hormigon.value, camion: lee(campo.camion), probetas: lee(campo.probetas), precio: lee(campo.precio),
      filas: filas.map(function (f, i) {
        return { nombre: f.nombre.value.trim() || "Elemento " + (i + 1), tipo: f.tipo.value, fck: Number(f.fck.value), m3: lee(f.m3), m2: lee(f.m2), plantas: lee(f.plantas), semanas: lee(f.semanas) };
      })
    }), hay = r.valido;
    bloques = L.informe(r);
    r.filas.forEach(function (x, i) {
      filas[i].lotes.textContent = x ? String(x.lotes) : "—";
      filas[i].tomas.textContent = x ? x.tomas + " (" + x.n + " por lote)" : "—";
    });
    pon(form, "lotes", hay ? String(r.lotes) : "—");
    pon(form, "tomas", hay ? String(r.tomas) : "—");
    pon(form, "probetas", hay ? String(r.totalProbetas) : "—");
    pon(form, "m3", hay ? O.corto(r.m3, 2) + " m³" : "—");
    pon(form, "coste", r.coste !== null && hay ? O.es(r.coste, 2) + " €" : "Sin precio");
    var raros = Array.prototype.slice.call(form.querySelectorAll('input[aria-invalid="true"]')).map(function (el) { return "«" + el.value.trim() + "» no cuenta: escribe solo el número."; });
    O.llenar(form.querySelector("[data-avisos]"), raros.concat(r.avisos).map(function (a) { return O.elemento("li", a); }));
    hoja.hidden = !bloques;
    form.querySelector("[data-copiar]").disabled = form.querySelector("[data-excel]").disabled = !bloques;
    if (bloques) O.pintar(hoja.querySelector("[data-bloques]"), bloques);
  }

  form.addEventListener("input", function (e) {
    var el = e.target;
    if (el.inputMode === "decimal") el.setAttribute("aria-invalid", el.value.trim() && !(lee(el) >= 0) ? "true" : "false");
    decir("");
    calcular();
  });
  form.addEventListener("submit", function (e) { e.preventDefault(); });
  form.querySelector("[data-mas]").addEventListener("click", function () { anadir(["", "flexion", 30, "", "", "", ""]).nombre.focus(); calcular(); });
  form.querySelector("[data-vaciar]").addEventListener("click", function () {
    filas.forEach(function (f) { f.tr.remove(); });
    filas = [];
    var f = anadir(["", "cimentacion", 30, "", "", "", ""]);
    form.querySelector("[data-ejemplo]").hidden = true;
    f.nombre.focus();
    calcular();
  });
  form.querySelector("[data-copiar]").addEventListener("click", function () { O.copiar(bloques, decir); });
  form.querySelector("[data-excel]").addEventListener("click", function () { O.descargar(L.hojas(resultado), "lotes-de-hormigon.xlsx", decir); });

  var pc = prueba.elements;
  function comprobar() {
    var modo = pc.modo.value, lista = L.leerAmasadas(pc.datos.value), previas = L.leerAmasadas(pc.previas.value);
    Array.prototype.forEach.call(prueba.querySelectorAll("[data-con]"), function (el) { el.hidden = el.getAttribute("data-con") !== modo; });
    var r = L.aceptar({ modo: modo, fck: O.numero(pc.fck.value), datos: lista.datos, previas: previas.datos, s35: O.numero(pc.s35.value), delta: O.numero(pc.delta.value) });
    pon(prueba, "titulo", !r || r.falta ? "Resultado del lote" : r.conforme ? "Se acepta el lote" : "No se acepta el lote");
    pon(prueba, "valor", !r || r.falta ? "—" : O.es(r.valor, 1) + " N/mm²");
    pon(prueba, "cuenta", !r ? "Pega los resultados del lote y pon la resistencia de proyecto." : r.falta || r.cuenta + ", con fck = " + O.corto(r.fck, 1) + " N/mm².");
    pon(prueba, "n", r ? String(r.N) : "—");
    pon(prueba, "media", r ? O.es(r.media, 1) + " N/mm²" : "—");
    pon(prueba, "minimo", r ? O.es(r.minimo, 1) + " N/mm²" : "—");
    var avisos = lista.avisos.concat(modo === "2" ? previas.avisos : []);
    if (r && !r.falta && !r.conforme) avisos.push("Lo que toca hacer con el lote está en el artículo 57.7.3 del Código Estructural.");
    O.llenar(prueba.querySelector("[data-avisos]"), avisos.map(function (a) { return O.elemento("li", a); }));
  }
  prueba.addEventListener("input", comprobar);
  prueba.addEventListener("submit", function (e) { e.preventDefault(); });

  EJEMPLO.forEach(anadir);
  calcular();
  comprobar();
})();
