(function () {
  "use strict";
  var C = window.Calculo, R = window.Reemplazamiento, X = window.ReemplazamientoExcel;
  var form = document.querySelector("[data-reemplazamiento]"), hoja = document.querySelector("[data-informe]");
  if (!C || !R || !X || !form || !hoja) return;

  var campo = form.elements, USOS = Object.keys(C.VIDA_MAXIMA), informe = null, resultado = null, vidaTocada = false;
  var notaGasto = form.querySelector("[data-nota-gasto]"), notaInicial = notaGasto.textContent;

  function todos(selector) { return Array.prototype.slice.call(form.querySelectorAll(selector)); }
  function lee(el) { return C.numero(el.value.replace(/\s*(€?\/?m[²2]|años?|[.,])\s*$/i, "")); }
  function numero(nombre) { return lee(campo[nombre]); }
  function con(titulo, tanto) { return titulo + " (" + R.corto(tanto * 100) + "\u00a0%)"; }
  function euros(x, dec) { return R.es(x, dec === undefined ? 2 : dec) + " €"; }
  function pon(clave, texto) { todos('[data-sale="' + clave + '"]').forEach(function (el) { el.textContent = texto; }); }
  function estado(texto) { form.querySelector("[data-estado]").textContent = texto; }
  function esNumero(el) { return el.tagName === "INPUT" && el.getAttribute("inputmode") === "decimal"; }
  function elemento(etiqueta, texto, clase) {
    var el = document.createElement(etiqueta);
    el.textContent = texto;
    if (clase) el.className = clase;
    return el;
  }
  function llenar(caja, hijos) {
    caja.textContent = "";
    hijos.forEach(function (h) { caja.appendChild(h); });
  }

  var superficies = todos("[data-superficie]"), gastos = todos("[data-gasto]").map(function (tr, i) {
    return { nombre: tr.querySelector("th") ? tr.querySelector("th").textContent : null, pct: campo["t" + (i + 1)], eur: campo["e" + (i + 1)], fijo: false };
  });

  C.HEIDECKE.forEach(function (h, i) {
    var o = elemento("option", h.estado + ". " + h.nombre);
    o.value = String(i);
    o.defaultSelected = i === 2;
    campo.estado.appendChild(o);
  });

  function usos() {
    var m2 = {};
    USOS.forEach(function (u) { m2[u] = numero("u-" + u); });
    return m2;
  }

  function leer() {
    var lineal = campo.metodo.value === "lineal";
    return {
      suelo: numero("suelo"), metodoSuelo: campo.metodoSuelo.value,
      superficies: superficies.map(function (tr, i) {
        return { concepto: campo["c" + (i + 1)].value.trim(), m2: numero("m" + (i + 1)), precio: numero("p" + (i + 1)) };
      }),
      esPem: campo.coste.value === "pem", gg: numero("gg"), bi: numero("bi"), gastosSobrePem: campo.base.value === "pem",
      gastos: gastos.map(function (g) {
        return { concepto: g.nombre || campo.otro.value.trim(), pct: g.fijo ? 0 : lee(g.pct), importe: g.fijo ? lee(g.eur) : 0 };
      }),
      metodo: campo.metodo.value, uso: campo.uso.value, usos: usos(), edad: numero("edad"), vida: lineal && !vidaTocada ? NaN : numero("vida"),
      residual: numero("residual"), estado: parseInt(campo.estado.value, 10), comoNuevo: numero("comoNuevo"), funcional: numero("funcional")
    };
  }

  function mostrar() {
    var metodo = campo.metodo.value, pem = campo.coste.value === "pem";
    todos("[data-pem]").forEach(function (el) { el.hidden = !pem; });
    todos("[data-con]").forEach(function (el) {
      el.hidden = el.getAttribute("data-con").split(" ").indexOf(metodo) < 0 || el.hasAttribute("data-varios") && campo.uso.value !== "varios";
    });
    pon("notaVida", metodo === "lineal" ? "La estimas tú, hasta el máximo del uso." : "La estimas tú y la justificas en el informe.");
    if (metodo === "lineal" && !vidaTocada) {
      var max = R.vidaMaxima(campo.uso.value, usos());
      campo.vida.value = max ? R.corto(max.anos) : "";
    }
    var pega = R.revisar(campo.otro.value);
    notaGasto.textContent = pega ? "«" + campo.otro.value.trim() + "»" + (pega.suma ? ": " : " no suma: ") + pega.texto + "." : notaInicial;
    notaGasto.classList.toggle("vr-nota-aviso", !!pega);
  }

  function calcular() {
    mostrar();
    var r = R.calcular(leer()), hay = r.valido, neto = r.vrn !== null;
    resultado = r;
    informe = R.informe(r);

    superficies.forEach(function (tr, i) {
      tr.querySelector("[data-importe]").textContent = r.superficies[i].importe ? euros(r.superficies[i].importe).replace(",00", "") : "—";
    });
    gastos.forEach(function (g, i) {
      var x = r.gastos[i];
      if (g.fijo) g.pct.value = x ? R.corto(x.pct) : "";
      else g.eur.value = x && x.importe ? R.es(x.importe, 2).replace(",00", "") : "";
    });

    pon("vrb", hay ? euros(r.vrb, 0) : "—");
    pon("vrn", neto ? euros(r.vrn, 0) : "—");
    pon("vrbM2", hay ? euros(r.vrbM2) : "—");
    pon("vrnM2", neto ? euros(r.vrnM2) : "—");
    pon("suelo", hay ? euros(r.suelo, 0) : "—");
    pon("sueloT", hay ? con("Suelo", r.suelo / r.vrb) : "Suelo");
    pon("edificacion", hay ? euros(r.edificacion, 0) : "—");
    pon("edificacionT", hay ? con("Edificación y gastos", r.edificacion / r.vrb) : "Edificación y gastos");
    pon("fisica", neto ? euros(-r.fisica.importe, 0) : "—");
    pon("fisicaT", neto ? con("Depreciación física", r.fisica.tanto) : "Depreciación física");
    pon("funcional", neto ? euros(-r.funcional, 0) : "—");
    pon("gastos", hay ? euros(r.sumaGastos).replace(",00", "") : "—");
    pon("gastosPct", hay ? R.corto(r.sumaGastos / r.baseGastos * 100) + " %" : "—");
    pon("repercusion", hay && r.suelo ? euros(r.suelo / r.m2) + " por m² construido" : "Artículo 18.1.a");
    var raros = todos('input[aria-invalid="true"]').filter(function (el) { return el.offsetParent; }).map(function (el) {
      return "«" + el.value.trim() + "» no cuenta: escribe solo el número y sin signo, por ejemplo 1.234,56.";
    });
    llenar(form.querySelector("[data-avisos]"), raros.concat(r.avisos).map(function (a) { return elemento("li", a); }));

    hoja.hidden = !informe;
    form.querySelector("[data-copiar]").disabled = form.querySelector("[data-excel]").disabled = !informe;
    if (!informe) return;
    llenar(hoja.querySelector("[data-parrafos]"), informe.parrafos.map(function (p) { return elemento("p", p); }));
    llenar(hoja.querySelector("[data-filas]"), informe.filas.map(function (f) {
      var tr = elemento("tr", "", f.total ? "vr-total" : "");
      [f.concepto, f.detalle, R.es(f.importe, 2), f.articulo].forEach(function (x, i) { tr.appendChild(elemento("td", x, i === 2 ? "cc-num" : "")); });
      return tr;
    }));
  }

  function copiar() {
    var hecho = "Copiado. Pégalo en Word con Ctrl+V: van el texto y la tabla.";
    function alEstiloAntiguo() {
      var puesto = false;
      function alCopiar(e) {
        e.clipboardData.setData("text/html", informe.html);
        e.clipboardData.setData("text/plain", informe.texto);
        e.preventDefault();
        puesto = true;
      }
      document.addEventListener("copy", alCopiar);
      try { document.execCommand("copy"); } catch (e) { puesto = false; }
      document.removeEventListener("copy", alCopiar);
      estado(puesto ? hecho : "Tu navegador no deja copiar desde aquí. Selecciona el texto y la tabla de abajo y cópialos.");
    }
    if (!navigator.clipboard || !navigator.clipboard.write || !window.ClipboardItem) return alEstiloAntiguo();
    navigator.clipboard.write([new ClipboardItem({
      "text/html": new Blob([informe.html], { type: "text/html" }), "text/plain": new Blob([informe.texto], { type: "text/plain" })
    })]).then(function () { estado(hecho); }, alEstiloAntiguo);
  }

  function descargar() {
    var a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([X.libro(resultado)], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }));
    a.download = "valor-de-reemplazamiento.xlsx";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
    estado("Descargado como valor-de-reemplazamiento.xlsx, con sus fórmulas.");
  }

  form.addEventListener("input", function (e) {
    var el = e.target;
    if (el === campo.vida) vidaTocada = !!el.value.trim();
    gastos.forEach(function (g) {
      if (el === g.pct) g.fijo = false;
      if (el === g.eur) { g.fijo = !!el.value.trim(); if (!g.fijo) g.pct.value = ""; }
    });
    if (esNumero(el)) el.setAttribute("aria-invalid", el.value.trim() && !(lee(el) >= 0) ? "true" : "false");
    estado("");
    calcular();
  });
  form.addEventListener("change", function (e) {
    var el = e.target, x = esNumero(el) ? lee(el) : NaN;
    if (x >= 0) {
      var p = String(x).split(".");
      el.value = p[0].replace(/\B(?=(\d{3})+$)/g, ".") + (p[1] ? "," + p[1] : "");
    }
    if (el === campo.metodo && el.value === "estimada" && !campo.residual.value && numero("vida") >= numero("edad")) {
      campo.residual.value = R.corto(numero("vida") - numero("edad"));
    }
    calcular();
  });
  form.addEventListener("submit", function (e) { e.preventDefault(); });
  form.querySelector("[data-mas]").addEventListener("click", function (e) {
    var ocultas = superficies.filter(function (tr) { return tr.hidden; });
    ocultas[0].hidden = false;
    e.currentTarget.hidden = ocultas.length === 1;
    ocultas[0].querySelector('[inputmode="decimal"]').focus();
  });
  form.querySelector("[data-vaciar]").addEventListener("click", function () {
    todos("input").forEach(function (el) { if (esNumero(el)) { el.value = ""; el.setAttribute("aria-invalid", "false"); } });
    campo.otro.value = "";
    vidaTocada = false;
    gastos.forEach(function (g) { g.fijo = false; });
    form.querySelector("[data-ejemplo]").hidden = true;
    campo.suelo.focus();
    calcular();
  });
  form.querySelector("[data-copiar]").addEventListener("click", copiar);
  form.querySelector("[data-excel]").addEventListener("click", descargar);

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (vistas) {
      form.querySelector("[data-barra]").classList.toggle("vr-fuera", vistas[vistas.length - 1].isIntersecting);
    }).observe(form.querySelector("[data-resultado]"));
  }
  calcular();
})();
