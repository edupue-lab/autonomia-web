(function () {
  "use strict";
  var C = window.Calculo, R = window.ResidualDinamico, X = window.ResidualExcel;
  var form = document.getElementById("rd-form");
  if (!C || !R || !form) return;

  var CIFRAS = ["cantidad", "precio", "superficie", "contrata"];
  var DATOS = ["inicio", "obra", "entrega", "venta", "aCuenta", "desde", "proyecto", "direccion", "licencia", "otros", "comercializacion",
               "urbanizacion", "financieros", "libre", "inflacion", "evolucionVentas", "evolucionCostes", "prima", "suelo", "techo"];
  var OPCIONALES = { urbanizacion: 0, financieros: 0, suelo: NaN, techo: NaN };
  var usos = form.querySelector("[data-usos]"), mas = form.querySelector("[data-mas]");
  var prima = form.elements.prima, minima = form.querySelector("[data-minima]");
  var primaPropia = false;

  function formato(min, max, menos) {
    var f = new Intl.NumberFormat("es-ES", { minimumFractionDigits: min, maximumFractionDigits: max, useGrouping: "always" });
    return function (x) { return f.format(x).replace("-", menos); };
  }
  var enteros = formato(0, 0, "−"), centimos = formato(2, 2, "−"), escrito = formato(0, 6, "-");
  function euros(x) { return enteros(x) + " €"; }
  function porcentaje(x) { return centimos(x) + " %"; }
  function campo(fila, nombre) { return fila.querySelector('[data-campo="' + nombre + '"]'); }
  function filas() { return Array.prototype.slice.call(usos.children); }

  function numerar() {
    var todas = filas();
    todas.forEach(function (fila, i) {
      var n = i + 1;
      fila.querySelector("legend").textContent = "Uso " + n;
      fila.querySelectorAll("[data-campo]").forEach(function (el) {
        el.id = "rd-uso-" + n + "-" + el.getAttribute("data-campo");
        el.parentNode.querySelector("label").htmlFor = el.id;
      });
      campo(fila, "uso").parentNode.querySelector("label").textContent = "Uso " + n;
      fila.querySelector("[data-quitar]").setAttribute("aria-label", "Quitar el uso " + n);
      fila.querySelector(".rd-quitar").hidden = todas.length < 2;
      fila.querySelector("[data-precio]").textContent = "Precio sin IVA (€/" + (campo(fila, "unidad").value === "ud" ? "ud" : "m²") + ")";
    });
    mas.disabled = todas.length >= R.MAX_USOS;
  }
  function anadir() {
    var fila = usos.firstElementChild.cloneNode(true);
    campo(fila, "uso").value = "comercial";
    campo(fila, "unidad").value = "m2";
    CIFRAS.forEach(function (k) {
      campo(fila, k).value = "";
      campo(fila, k).removeAttribute("data-antes");
    });
    usos.appendChild(fila);
    numerar();
    return fila;
  }
  function vacia(fila) { return CIFRAS.every(function (k) { return !campo(fila, k).value.trim(); }); }

  function leer() {
    var d = { modo: form.elements.modo.value, reparto: form.elements.reparto.value };
    d.usos = filas().filter(function (fila) { return !vacia(fila); }).map(function (fila) {
      var u = { fila: filas().indexOf(fila) + 1, uso: campo(fila, "uso").value, unidad: campo(fila, "unidad").value };
      CIFRAS.forEach(function (k) { u[k] = C.numero(campo(fila, k).value); });
      return u;
    });
    DATOS.forEach(function (k) {
      var texto = form.elements[k].value;
      d[k] = !texto.trim() && k in OPCIONALES ? OPCIONALES[k] : C.numero(texto);
    });
    return d;
  }

  function marcar(campos) {
    form.querySelectorAll('input[type="text"]').forEach(function (el) {
      var ilegible = (el.name === "suelo" || el.name === "techo") && el.value.trim() && isNaN(C.numero(el.value));
      el.setAttribute("aria-invalid", ilegible || campos.indexOf(el.id.slice(3)) >= 0 ? "true" : "false");
    });
  }

  function pon(clave, texto) {
    form.querySelectorAll('[data-sale="' + clave + '"]').forEach(function (el) { el.textContent = texto; });
  }
  function avisos(lista) {
    var ul = form.querySelector("[data-avisos]"), junta = lista.join("|");
    if (ul.getAttribute("data-avisos") === junta) return;
    ul.setAttribute("data-avisos", junta);
    ul.textContent = "";
    lista.forEach(function (a) {
      var li = document.createElement("li");
      li.textContent = a;
      ul.appendChild(li);
    });
  }
  function estado(texto) { form.querySelector("[data-estado]").textContent = texto; }

  function ponMinima(d) {
    var m = R.primaMinima(d.usos.filter(function (u) { return u.superficie > 0; }));
    minima.textContent = isNaN(m) ? "Mínima: falta la superficie de los usos." : "Mínima con tus usos: " + porcentaje(m) + ".";
    if (primaPropia || isNaN(m)) return;
    prima.value = escrito(C.redondear(m, 2));
    d.prima = C.numero(prima.value);
  }

  var tabla = document.querySelector(".rd-tabla");
  function celdas(valores) {
    var tr = document.createElement("tr");
    valores.forEach(function (v, i) {
      var td = document.createElement(i ? "td" : "th");
      if (!i) td.scope = "row";
      if (i > 1) td.className = "cc-num";
      td.textContent = typeof v === "number" ? (Math.abs(v) < 0.5 ? "" : enteros(v)) : v;
      tr.appendChild(td);
    });
    return tr;
  }
  function flujos(r) {
    var cuerpo = tabla.querySelector("[data-flujos]"), pie = tabla.querySelector("[data-totales]"), suma = [0, 0, 0, 0, 0, 0, 0, 0];
    cuerpo.textContent = "";
    pie.textContent = "";
    r.trimestres.forEach(function (t) {
      var v = [t.cobro, t.obra, t.honorarios, t.gastos, t.comercializacion, t.pago, t.neto, t.actual];
      v.forEach(function (x, i) { suma[i] += x; });
      cuerpo.appendChild(celdas([String(t.trimestre), t.desde === t.hasta ? String(t.desde) : t.desde + " a " + t.hasta].concat(v)));
    });
    pie.appendChild(celdas(["Total", ""].concat(suma)));
    document.querySelector("[data-resumen]").textContent = "En euros. El último cobro es en el mes " + r.duracion + ". El detalle por meses va en el Excel.";
  }

  function calcular() {
    var d = leer();
    ponMinima(d);
    form.querySelectorAll("[data-solo]").forEach(function (el) { el.hidden = el.getAttribute("data-solo") !== d.modo; });
    var r = R.calcular(d);
    marcar(r.campos || []);
    tabla.classList.toggle("rd-atrasada", !r.valido);
    form.querySelector("[data-excel]").disabled = !r.valido;
    avisos(r.avisos);
    if (!r.valido) {
      ["valor", "porTecho", "porSuelo", "tipo", "vaCobros", "vaPagos", "estatico"].forEach(function (k) { pon(k, "—"); });
      pon("porque", "");
      return;
    }
    pon("valor", euros(r.valor));
    pon("porTecho", r.porTecho === undefined ? "pon los m² de techo" : centimos(r.porTecho) + " €");
    pon("porSuelo", r.porSuelo === undefined ? "pon los m² de suelo" : centimos(r.porSuelo) + " €");
    pon("tipo", porcentaje(r.tipo));
    pon("vaCobros", euros(r.vaCobros));
    pon("vaPagos", euros(r.vaPagos));
    pon("estatico", euros(r.estatico));
    pon("porque", "El estático resta de las ventas un margen fijo: el mínimo para tus usos es el " + porcentaje(r.margenMinimo) +
      ". El dinámico lleva el beneficio en el tipo, y con tus plazos equivale a un margen del " + porcentaje(r.margenEquivalente) + ".");
    flujos(r);
  }

  function descargar() {
    var libro = X && X.libro(leer());
    if (!libro) return estado("No se ha podido hacer el Excel. Revisa los datos marcados.");
    var url = URL.createObjectURL(new Blob([libro], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }));
    var a = document.createElement("a");
    a.href = url;
    a.download = "residual-dinamico.xlsx";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    estado("Descargado como residual-dinamico.xlsx.");
  }

  mas.addEventListener("click", function () {
    campo(anadir(), "uso").focus();
    calcular();
  });
  usos.addEventListener("click", function (e) {
    if (!e.target.closest("[data-quitar]")) return;
    e.target.closest(".rd-uso").remove();
    numerar();
    calcular();
    mas.focus();
  });
  form.addEventListener("input", function (e) {
    var el = e.target, fila = el.closest(".rd-uso");
    if (el === prima) primaPropia = true;
    if (fila && el === campo(fila, "cantidad")) {
      var superficie = campo(fila, "superficie");
      if (campo(fila, "unidad").value === "m2" && superficie.value === (el.getAttribute("data-antes") || "")) superficie.value = el.value;
    }
    if (el.type === "text") el.setAttribute("data-antes", el.value);
    estado("");
    calcular();
  });
  form.addEventListener("focusin", function (e) { if (e.target.type === "text") e.target.setAttribute("data-antes", e.target.value); });
  form.addEventListener("change", function (e) {
    var el = e.target, n = el.type === "text" ? C.numero(el.value) : NaN;
    if (!isNaN(n)) {
      var fila = el.closest(".rd-uso"), igual = fila && el === campo(fila, "cantidad") && campo(fila, "superficie").value === el.value;
      el.value = escrito(n);
      if (igual) campo(fila, "superficie").value = el.value;
    }
    if (el === prima && !el.value.trim()) primaPropia = false;
    numerar();
    calcular();
  });
  form.addEventListener("submit", function (e) { e.preventDefault(); calcular(); });
  form.querySelector("[data-excel]").addEventListener("click", descargar);
  calcular();
})();
