(function () {
  "use strict";
  var C = window.Calculo;
  var form = document.querySelector("[data-calc]");
  if (!C || !form) return;

  var eur0 = new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });
  var eur2 = new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR", minimumFractionDigits: 2, maximumFractionDigits: 2 });
  var dec = function (d) { return new Intl.NumberFormat("es-ES", { minimumFractionDigits: d, maximumFractionDigits: d, useGrouping: true }); };
  function euros(x, d) { return isFinite(x) ? (d === 0 ? eur0 : eur2).format(x) : "—"; }
  function pct(x, d) { return isFinite(x) ? dec(d === undefined ? 2 : d).format(x) + " %" : "—"; }

  function valor(nombre) {
    var el = form.elements[nombre];
    if (!el) return NaN;
    if (el.length && !el.tagName) {
      for (var i = 0; i < el.length; i++) if (el[i].checked) return el[i].value;
      return "";
    }
    return el.tagName === "SELECT" ? el.value : C.numero(el.value);
  }
  function marcar(el) {
    if (!el || el.tagName !== "INPUT" || el.type !== "text") return;
    var vacio = !el.value.trim();
    el.setAttribute("aria-invalid", !vacio && isNaN(C.numero(el.value)) ? "true" : "false");
  }
  function pon(clave, texto) {
    var el = form.querySelector('[data-sale="' + clave + '"]');
    if (el) el.textContent = texto;
  }
  function avisos(lista) {
    var ul = form.querySelector("[data-avisos]");
    if (!ul) return;
    ul.textContent = "";
    (lista || []).forEach(function (a) { var li = document.createElement("li"); li.textContent = a; ul.appendChild(li); });
  }
  function estado(texto) {
    var el = form.querySelector("[data-estado]");
    if (el) el.textContent = texto;
  }
  function descargar(nombre, texto) {
    var blob = new Blob(["﻿" + texto], { type: "text/csv;charset=utf-8" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = nombre;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  }
  function copiar(texto, hecho) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(texto).then(function () { estado(hecho); },
        function () { estado("Tu navegador no deja copiar desde aquí; usa la descarga."); });
    } else {
      estado("Tu navegador no deja copiar desde aquí; usa la descarga.");
    }
  }
  var cifraExcel = dec(2);

  function homogeneizacion() {
    var cuerpo = form.querySelector("[data-filas]");
    var molde = document.getElementById("cc-fila");
    var COLS = ["precio", "superficie", "negociacion", "c1", "c2", "c3", "c4", "c5", "c6", "peso"];
    var MAX = 12;
    var EJEMPLO = [
      [215000, 88, 5, 1, 1, 0.95, 1, 1, 1], [189000, 82, 5, 1.03, 1, 1, 1, 1, 1],
      [238000, 97, 6, 0.97, 1, 1, 1.02, 1, 1], [176000, 79, 5, 1.05, 1.02, 1, 1, 1, 1],
      [205000, 90, 4, 1, 1, 1, 1, 1, 1], [226000, 92, 5, 0.98, 0.98, 1, 1, 1, 1]
    ];

    function fila(datos) {
      var tr = molde.content.firstElementChild.cloneNode(true);
      cuerpo.appendChild(tr);
      numerar();
      if (datos) COLS.forEach(function (c, i) {
        if (datos[i] !== undefined) tr.querySelector('[data-col="' + c + '"]').value = String(datos[i]).replace(".", ",");
      });
      return tr;
    }
    function numerar() {
      Array.prototype.forEach.call(cuerpo.rows, function (tr, i) {
        tr.querySelector(".cc-n").textContent = "Testigo " + (i + 1);
        tr.querySelectorAll("input").forEach(function (inp) {
          inp.setAttribute("aria-label", inp.getAttribute("data-et") + ", testigo " + (i + 1));
        });
      });
      form.querySelector("[data-mas]").disabled = cuerpo.rows.length >= MAX;
    }
    function leerFilas() {
      return Array.prototype.map.call(cuerpo.rows, function (tr) {
        var v = {};
        COLS.forEach(function (c) { v[c] = C.numero(tr.querySelector('[data-col="' + c + '"]').value); });
        var coefs = ["c1", "c2", "c3", "c4", "c5", "c6"].map(function (c) { return isNaN(v[c]) ? 1 : v[c]; });
        return { precio: v.precio, superficie: v.superficie, negociacion: isNaN(v.negociacion) ? 0 : v.negociacion,
                 coeficientes: coefs, peso: isNaN(v.peso) ? 0 : v.peso };
      });
    }
    var ultimo = null;
    function calcular() {
      var testigos = leerFilas();
      var r = C.homogeneizar(testigos, { modo: valor("modo"), umbral: isNaN(valor("umbral")) ? 20 : valor("umbral"),
                                        superficie: valor("superficie") });
      ultimo = { r: r, testigos: testigos };
      Array.prototype.forEach.call(cuerpo.rows, function (tr) { tr.classList.remove("cc-lejos"); tr.querySelector("[data-fila-sale]").textContent = "—"; });
      r.filas.forEach(function (f) {
        var tr = cuerpo.rows[f.indice];
        tr.querySelector("[data-fila-sale]").textContent = euros(f.homogeneizado) + "/m²";
        tr.classList.toggle("cc-lejos", f.lejos);
      });
      if (!r.n) {
        ["adoptado", "valor", "media", "ponderada", "mediana", "rango", "variacion"].forEach(function (k) { pon(k, "—"); });
        pon("n", "0");
        avisos(r.avisos);
        return;
      }
      pon("adoptado", euros(r.adoptado) + "/m²");
      pon("valor", r.valor ? euros(r.valor, 0) : "Pon la superficie del inmueble");
      pon("media", euros(r.media) + "/m²");
      pon("ponderada", r.ponderada !== null ? euros(r.ponderada) + "/m²" : "sin pesos");
      pon("mediana", euros(r.mediana) + "/m²");
      pon("rango", euros(r.minimo, 0) + " a " + euros(r.maximo, 0));
      pon("variacion", pct(r.variacion, 1));
      pon("n", String(r.n));
      avisos(r.avisos);
    }
    function tabla(sep) {
      var cab = ["Testigo", "Precio", "Superficie (m2)", "Negociación (%)", "Ubicación", "Planta", "Estado",
                 "Calidad", "Superficie", "Otros", "Peso", "Euros/m2 tras negociación", "Factor", "Euros/m2 homogeneizado",
                 "Desviación de la mediana (%)"];
      var lineas = [cab.join(sep)];
      if (!ultimo) return "";
      ultimo.r.filas.forEach(function (f) {
        var t = ultimo.testigos[f.indice];
        var celdas = ["Testigo " + (f.indice + 1), t.precio, t.superficie, t.negociacion].concat(t.coeficientes)
          .concat([t.peso || "", f.unitario, f.factor, f.homogeneizado, f.desviacion]);
        lineas.push(celdas.map(function (x, i) {
          if (typeof x !== "number") return x;
          return i >= 4 && i <= 9 || i === 12 ? dec(3).format(x).replace(/\./g, "") : cifraExcel.format(x).replace(/\./g, "");
        }).join(sep));
      });
      lineas.push("");
      lineas.push(["Euros/m2 adoptado", cifraExcel.format(ultimo.r.adoptado).replace(/\./g, "")].join(sep));
      if (ultimo.r.valor) lineas.push(["Valor del inmueble", cifraExcel.format(ultimo.r.valor).replace(/\./g, "")].join(sep));
      return lineas.join("\r\n") + "\r\n";
    }

    EJEMPLO.forEach(fila);
    form.querySelector("[data-mas]").addEventListener("click", function () {
      var tr = fila();
      tr.querySelector("input").focus();
      calcular();
    });
    form.querySelector("[data-vaciar]").addEventListener("click", function () {
      cuerpo.textContent = "";
      for (var i = 0; i < 6; i++) fila();
      cuerpo.querySelector("input").focus();
      estado("Tabla vacía: escribe tus testigos.");
      calcular();
    });
    form.querySelector("[data-copiar]").addEventListener("click", function () {
      copiar(tabla("\t"), "Copiado. Pégalo en tu Excel con Ctrl+V.");
    });
    form.querySelector("[data-csv]").addEventListener("click", function () {
      descargar("homogeneizacion-testigos.csv", tabla(";"));
      estado("Descargado como homogeneizacion-testigos.csv.");
    });
    return calcular;
  }

  function depreciacion() {
    var sel = form.elements.estado;
    C.HEIDECKE.forEach(function (h, i) {
      var o = document.createElement("option");
      o.value = String(i);
      o.textContent = h.estado + ". " + h.nombre + " (" + dec(h.c < 1 && h.c > 0 ? 3 : 2).format(h.c) + " %)";
      if (i === 2) o.selected = true;
      sel.appendChild(o);
    });
    return function () {
      var r = C.depreciacion({ valor: valor("valor"), terreno: valor("terreno"), edad: valor("edad"),
                               vida: valor("vida"), estado: parseInt(valor("estado"), 10), uso: valor("uso") });
      if (!r.valido) {
        ["actualRH", "k", "ross", "heidecke", "depRH", "lineal", "vidaLineal", "actualLineal", "depLineal", "vrnRH", "vrnLineal"].forEach(function (k) { pon(k, "—"); });
        avisos(r.avisos);
        return;
      }
      pon("actualRH", euros(r.actualRH, 0));
      pon("k", pct(r.k * 100, 2));
      pon("ross", pct(r.ross * 100, 2));
      pon("heidecke", pct(r.heidecke * 100, r.heidecke > 0 && r.heidecke < 0.01 ? 3 : 2));
      pon("depRH", euros(r.depreciacionRH, 0));
      pon("lineal", pct(r.lineal * 100, 2));
      pon("vidaLineal", r.vidaLineal + " años");
      pon("depLineal", euros(r.depreciacionLineal, 0));
      pon("actualLineal", euros(r.actualLineal, 0));
      pon("vrnRH", r.vrb ? euros(r.vrnRH, 0) : "pon el terreno");
      pon("vrnLineal", r.vrb ? euros(r.vrnLineal, 0) : "pon el terreno");
      avisos(r.avisos);
    };
  }

  function residual() {
    var tipo = form.elements.tipo, margen = form.elements.margen, tocado = false;
    Object.keys(C.MARGEN_MINIMO).forEach(function (k) {
      var o = document.createElement("option");
      o.value = k;
      o.textContent = C.MARGEN_MINIMO[k].nombre + " (mínimo " + C.MARGEN_MINIMO[k].b + " %)";
      tipo.appendChild(o);
    });
    margen.addEventListener("input", function () { tocado = true; });
    tipo.addEventListener("change", function () {
      if (!tocado) margen.value = String(C.MARGEN_MINIMO[tipo.value].b);
    });
    return function () {
      var r = C.residual({ vm: valor("vm"), margen: valor("margen"), tipo: tipo.value,
                           costes: [valor("construccion"), valor("gastos"), valor("comercializacion")],
                           financieros: valor("financieros"), techo: valor("techo"), suelo: valor("suelo") });
      if (!r.valido) {
        ["f", "beneficio", "costes", "porTecho", "porSuelo"].forEach(function (k) { pon(k, "—"); });
        avisos(r.avisos);
        return;
      }
      pon("f", euros(r.f, 0));
      pon("beneficio", euros(r.beneficio, 0));
      pon("costes", euros(r.costes, 0));
      pon("porTecho", r.porTecho !== undefined ? euros(r.porTecho) + "/m²" : "pon los m² de techo");
      pon("porSuelo", r.porSuelo !== undefined ? euros(r.porSuelo) + "/m²" : "pon los m² de suelo");
      avisos(r.avisos);
    };
  }

  function factura() {
    var etiqueta = form.querySelector("[data-etiqueta-importe]");
    var TEXTOS = { base: "Base imponible (lo que cobras por tu trabajo)", cobrar: "Lo que quieres que te llegue a la cuenta",
                   total: "Total de la factura, con el IVA" };
    var ultimo = null;
    function calcular() {
      var modo = valor("modo") || "base";
      etiqueta.textContent = TEXTOS[modo];
      var importe = valor("importe"), iva = parseFloat(valor("iva")), ret = parseFloat(valor("retencion"));
      var f = modo === "base" ? (importe > 0 ? C.factura(importe, iva, ret) : null) : C.facturaDesde(importe, modo, iva, ret);
      ultimo = f;
      if (!f) {
        ["cobrar", "base", "cuotaIva", "cuotaRet", "total", "cobrar2"].forEach(function (k) { pon(k, "—"); });
        avisos([]);
        return;
      }
      pon("cobrar", euros(f.cobrar));
      pon("base", euros(f.base));
      pon("cuotaIva", euros(f.cuotaIva));
      pon("ivaPct", "IVA (" + dec(0).format(iva) + " %)");
      pon("retPct", "Retención del IRPF (" + dec(0).format(ret) + " %)");
      pon("cuotaRet", f.cuotaRetencion ? "− " + euros(f.cuotaRetencion) : euros(0));
      pon("total", euros(f.total));
      pon("cobrar2", euros(f.cobrar));
      var av = [];
      if (f.exacta === false) av.push("Ninguna base redondeada al céntimo da esa cifra exacta; esta es la más cercana.");
      if (ret > 0) av.push("La retención solo se pone si te paga una empresa, una comunidad de propietarios u otro profesional por su actividad; a un particular se le factura sin ella.");
      avisos(av);
    }
    form.querySelector("[data-copiar]").addEventListener("click", function () {
      if (!ultimo) return estado("Escribe primero un importe.");
      var l = ["Base imponible\t" + cifraExcel.format(ultimo.base),
               "IVA (" + ultimo.iva + " %)\t" + cifraExcel.format(ultimo.cuotaIva),
               "Retención IRPF (" + ultimo.retencion + " %)\t-" + cifraExcel.format(ultimo.cuotaRetencion),
               "Total a cobrar\t" + cifraExcel.format(ultimo.cobrar)];
      copiar(l.join("\r\n") + "\r\n", "Copiado. Pégalo en tu factura o en tu Excel.");
    });
    return calcular;
  }

  function provision() {
    var ultimo = null;
    var TODAS = ["consigna", "base", "cuotaIva", "total", "cuotaRet", "cobrar", "presTotal", "presCobrar", "resto", "restoCobrar"];
    function calcular() {
      var ret = parseFloat(valor("regimen")), pct = valor("porcentaje");
      var r = C.provision(valor("base"), pct, 21, ret);
      ultimo = r;
      if (!r) {
        TODAS.forEach(function (k) { pon(k, "—"); });
        pon("retPct", "Retención del IRPF");
        avisos(pct > 100 || pct <= 0 ? ["La parte que pides como provisión va de 1 a 100 % del presupuesto."] : []);
        return;
      }
      var p = r.provision;
      pon("consigna", euros(p.total));
      pon("base", euros(p.base));
      pon("cuotaIva", euros(p.cuotaIva));
      pon("total", euros(p.total));
      pon("retPct", ret > 0 ? "Retención del IRPF (" + dec(0).format(ret) + " %)" : "Retención del IRPF (ninguna)");
      pon("cuotaRet", p.cuotaRetencion ? "− " + euros(p.cuotaRetencion) : euros(0));
      pon("cobrar", euros(p.cobrar));
      pon("presTotal", euros(r.presupuesto.total));
      pon("presCobrar", euros(r.presupuesto.cobrar));
      pon("resto", euros(r.resto.total));
      pon("restoCobrar", euros(r.resto.cobrar));
      var av = [];
      if (r.porcentaje < 100) av.push("Pides solo una parte: el resto del presupuesto se factura en la liquidación final.");
      if (ret === 7) av.push("El 7 % exige que le comuniques por escrito a quien te paga que estás en tus tres primeros años, y que él guarde esa comunicación firmada.");
      if (ret === 0) av.push("Sin retención solo si facturas como sociedad: una persona física con actividad profesional factura con retención.");
      avisos(av);
    }
    form.querySelector("[data-copiar]").addEventListener("click", function () {
      if (!ultimo) return estado("Escribe primero tus honorarios.");
      var p = ultimo.provision;
      var l = ["Base de la provisión\t" + cifraExcel.format(p.base),
               "IVA (21 %)\t" + cifraExcel.format(p.cuotaIva),
               "Total de la provisión (lo que consigna la parte)\t" + cifraExcel.format(p.total),
               "Retención IRPF (" + p.retencion + " %)\t-" + cifraExcel.format(p.cuotaRetencion),
               "Te llega de la provisión\t" + cifraExcel.format(p.cobrar)];
      copiar(l.join("\r\n") + "\r\n", "Copiado. Pégalo en tu escrito o en tu Excel.");
    });
    return calcular;
  }

  var calcular = { homogeneizacion: homogeneizacion, depreciacion: depreciacion, residual: residual,
                   factura: factura, provision: provision }[form.getAttribute("data-calc")]();
  form.addEventListener("input", function (e) { marcar(e.target); calcular(); });
  form.addEventListener("change", calcular);
  form.addEventListener("submit", function (e) { e.preventDefault(); calcular(); });
  calcular();
})();
