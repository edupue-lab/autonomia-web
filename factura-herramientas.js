(function () {
  "use strict";
  var C = window.Calculo, X = window.FacturaExcel, form = document.querySelector("[data-factura]");
  if (!C || !X || !form) return;
  var campo = form.elements, ES = new Intl.NumberFormat("es-ES", { minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: "always" });

  function todos(sel) { return Array.prototype.slice.call(document.querySelectorAll(sel)); }
  function lee(nombre) { return C.numero(campo[nombre].value); }
  function plano(x) { return ES.format(x === 0 ? 0 : x).replace("-", "\u2212"); }
  function euros(x) { return plano(x) + "\u00a0€"; }
  function pon(clave, texto) { todos('[data-sale="' + clave + '"]').forEach(function (el) { el.textContent = texto; }); }
  function estado(texto) { form.querySelector("[data-estado]").textContent = texto; }
  function esNumero(el) { return el.tagName === "INPUT" && el.getAttribute("inputmode") === "decimal"; }
  function lista(ul, textos) {
    ul.textContent = "";
    textos.forEach(function (t) { var li = document.createElement("li"); li.textContent = t; ul.appendChild(li); });
  }
  function avisos(textos) {
    var raros = todos('[data-factura] input[aria-invalid="true"]').filter(function (el) { return el.offsetParent; }).map(function (el) {
      return "«" + el.value.trim() + "» no cuenta: escribe solo el número y sin signo, por ejemplo 1.234,56.";
    });
    lista(form.querySelector("[data-avisos]"), raros.concat(textos));
  }
  function descargar(nombre, libro) {
    var a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([libro], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }));
    a.download = nombre;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
    estado("Descargado como " + nombre + ". Rellena lo amarillo con tus datos.");
  }
  function copiar(texto, hecho) {
    var no = "Tu navegador no deja copiar desde aquí. Usa la descarga en Excel.";
    if (!navigator.clipboard || !navigator.clipboard.writeText) return estado(no);
    navigator.clipboard.writeText(texto).then(function () { estado(hecho); }, function () { estado(no); });
  }

  function suplidos() {
    var filas = todos("[data-gasto]"), r = null;
    function calcular() {
      var gastos = filas.map(function (tr, i) {
        var n = i + 1, mio = campo["q" + n].value === "mio";
        tr.querySelector("[data-recibo]").hidden = !mio;
        tr.querySelector("[data-entero]").hidden = mio;
        return { concepto: campo["c" + n].value, importe: lee("i" + n), deQuien: campo["q" + n].value, ivaRecibo: parseFloat(campo["v" + n].value) };
      });
      r = window.FacturaSuplidos.calcular({ honorarios: lee("honorarios"), iva: parseFloat(campo.iva.value), retencion: parseFloat(campo.retencion.value),
                                            adelanto: lee("adelanto"), gastos: gastos });
      form.querySelector("[data-excel]").disabled = form.querySelector("[data-copiar]").disabled = !r;
      form.querySelector("[data-con-adelanto]").hidden = !(r && r.adelanto);
      if (!r) {
        ["cifra", "base", "cuotaIva", "cuotaRetencion", "cobrar", "suplidos", "aPagar", "ivaDeMas"].forEach(function (k) { pon(k, "—"); });
        return avisos([]);
      }
      pon("cifra", euros(r.pendiente));
      pon("titulo", r.adelanto ? "Le queda por pagarte" : "Te tiene que pagar");
      pon("base", euros(r.base));
      pon("baseT", r.sumaPropios ? "Base: honorarios y gastos tuyos" : "Base: tus honorarios");
      pon("ivaT", "IVA (" + r.iva + "\u00a0%)");
      pon("cuotaIva", euros(r.cuotaIva));
      pon("retT", "Retención del IRPF (" + r.retencion + "\u00a0%)");
      pon("cuotaRetencion", euros(-r.cuotaRetencion));
      pon("cobrar", euros(r.cobrar));
      pon("suplidos", euros(r.sumaSuplidos));
      pon("aPagar", euros(r.aPagar));
      pon("adelanto", euros(-r.adelanto));
      var notas = r.avisos.slice();
      if (r.ivaDeMas > 0 && r.base) notas.push("Si metieras los suplidos en la base, tu cliente pagaría " + euros(r.ivaDeMas) + " más de IVA.");
      avisos(notas);
    }
    form.querySelector("[data-copiar]").addEventListener("click", function () {
      var l = [["Honorarios", r.honorarios]].concat(r.propios.map(function (g) { return [g.concepto, g.neto]; }), [["Base imponible", r.base],
        ["IVA (" + r.iva + " %)", r.cuotaIva], ["Retención del IRPF (" + r.retencion + " %)", -r.cuotaRetencion]],
        r.suplidos.map(function (g) { return ["Suplido: " + g.concepto, g.importe]; }), [["Total a pagar", r.aPagar]],
        r.adelanto ? [["Adelanto recibido", -r.adelanto], ["Pendiente de pago", r.pendiente]] : []);
      copiar(l.map(function (x) { return x[0] + "\t" + ES.format(x[1]); }).join("\r\n") + "\r\n", "Copiado. Pégalo en tu factura o en tu Excel.");
    });
    form.querySelector("[data-excel]").addEventListener("click", function () { descargar("factura-con-suplidos.xlsx", X.suplidos(r)); });
    form.querySelector("[data-mas]").addEventListener("click", function (e) {
      var ocultas = filas.filter(function (tr) { return tr.hidden; });
      ocultas[0].hidden = false;
      e.currentTarget.hidden = ocultas.length === 1;
      ocultas[0].querySelector("input").focus();
    });
    return calcular;
  }

  function rectificativa() {
    var R = window.FacturaRectificativa, r = null, hoja = document.querySelector("[data-hoja]"), texto = "", forma = "diferencias";
    Object.keys(R.MOTIVOS).forEach(function (k) {
      var o = document.createElement("option");
      o.value = k;
      o.textContent = R.MOTIVOS[k].nombre;
      campo.motivo.appendChild(o);
    });
    var ETIQUETA = { descuento: "Base después del descuento (€)", devolucion: "Base que queda (0 si se anula entera)", importe: "Base correcta (€)" };

    function titular(q) {
      if (q.m.sinRectificativa) return ["No hace falta rectificativa. Cambia la retención en", Math.abs(q.dif.cuotaRetencion)];
      if (q.m.cambia === "nada") return ["Los importes no cambian. La diferencia es de", 0];
      if (q.m.cambia === "cuota") return ["IVA que recuperas", -q.dif.cuotaIva];
      return q.dif.cobrar > 0 ? ["Tu cliente paga de más", q.dif.cobrar] : ["Tu cliente paga de menos", -q.dif.cobrar];
    }
    function pasos(q) {
      var l = [], letra = forma === "sustitucion" ? "S, por sustitución" : "I, por diferencias";
      l.push("Va en una serie propia, solo para rectificativas. En VERI*FACTU y en el SII es una " + q.m.clave + " con la clave " + letra + "." +
        (q.m.error ? " Si el error es fundado de derecho, es una R1." : "") + " Si la original era un tique, es una R5.");
      if (q.dif.cobrar < 0 && q.m.cambia !== "cuota") l.push("Si ya te había pagado, le devuelves " + euros(-q.dif.cobrar) + ". Si no, te paga eso de menos.");
      l.push(q.declaracion);
      l.push("Plazo. " + R.plazo(q.motivo, campo.fecha.value));
      if (q.m.cambia === "cuota") {
        if (q.motivo === "impago") l.push("Antes tienes que haber reclamado el pago por vía judicial, por notario o por otro medio que lo pruebe, como un burofax, y tener la factura anotada en tu libro de emitidas.");
        if (q.motivo === "concurso") l.push("Solo vale para operaciones anteriores al auto de concurso.");
        if (q.motivo === "impago") l.push("Si pactasteis cobrar a más de un año, o a más de seis meses y cuentas el plazo corto, se cuenta desde que venció el pago. En «Fecha de la operación» pon ese día.");
        l.push("Avisa a Hacienda en su sede electrónica en el mes siguiente a la fecha de la rectificativa, con copia de ella (artículo 24 del Reglamento del IVA).");
      }
      l.push(campo.particular.value === "si" ? "A un particular se le manda el mismo día en que la haces." : "A una empresa o a un profesional se le puede mandar hasta el día 15 del mes siguiente.");
      return l;
    }
    function calcular() {
      var motivo = campo.motivo.value, m = R.MOTIVOS[motivo];
      forma = campo.forma.value;
      todos("[data-con]").forEach(function (el) { el.hidden = el.getAttribute("data-con").split(" ").indexOf(m.cambia) < 0; });
      if (ETIQUETA[motivo]) pon("baseNuevaT", ETIQUETA[motivo]);
      pon("fechaT", motivo === "concurso" ? "Fecha del concurso en el BOE" : "Fecha de la operación");
      r = R.calcular({ motivo: motivo, particular: campo.particular.value === "si", base: lee("base"), iva: parseFloat(campo.iva.value),
                       retencion: parseFloat(campo.retencion.value), baseNueva: lee("baseNueva"), ivaNuevo: parseFloat(campo.ivaNuevo.value),
                       retencionNueva: parseFloat(campo.retencionNueva.value), impagado: lee("impagado") });
      var sinCalculo = r && r.sinCalculo ? r.avisos : null;
      if (sinCalculo) r = null;
      var sirve = !!r && !r.m.sinRectificativa && !r.prohibida;
      form.querySelector("[data-excel]").disabled = form.querySelector("[data-copiar]").disabled = !sirve;
      hoja.hidden = !r;
      if (!r) {
        ["cifra", "base", "cuotaIva", "total", "cuotaRetencion", "cobrar"].forEach(function (k) { pon(k, "—"); });
        pon("titulo", m.cambia === "cuota" ? "IVA que recuperas" : "Tu cliente paga de menos");
        if (sinCalculo) return avisos(sinCalculo);
        return avisos(lee("base") > 0 ? ["Pon cómo tenía que ser la factura. Si se anula entera, escribe 0."] : []);
      }
      var t = titular(r), x = forma === "sustitucion" ? r.despues : r.dif;
      pon("titulo", t[0]);
      pon("cifra", euros(t[1]));
      pon("subtitulo", r.m.sinRectificativa ? "Diferencia de importes" : "Lo que pones en la rectificativa");
      if (r.m.sinRectificativa) x = r.dif;
      pon("base", euros(x.base));
      pon("cuotaIva", euros(x.cuotaIva));
      pon("total", euros(x.total));
      pon("cuotaRetencion", euros(-x.cuotaRetencion));
      pon("cobrar", euros(x.cobrar));
      todos("[data-sustitucion]").forEach(function (el) { el.hidden = !(forma === "sustitucion" && sirve); });
      pon("rectBase", euros(r.dif.base));
      pon("rectIva", euros(r.dif.cuotaIva));
      avisos(r.avisos.concat(r.m.sinRectificativa ? ["La retención no es un dato obligatorio de la factura, así que un error ahí no obliga a rectificar. Si quieres, cambia la factura por otra nueva; tampoco será una rectificativa (consulta V1269-25 de Tributos)."] : []));

      [["base", 1], ["cuotaIva", 1], ["total", 1], ["cuotaRetencion", -1], ["cobrar", 1]].forEach(function (k) {
        ["antes", "despues", "dif"].forEach(function (c) { pon(c + "-" + k[0], plano(k[1] * r[c][k[0]])); });
      });
      texto = R.leyenda(r, forma, campo.numero.value.trim(), campo.fechaFactura.value);
      hoja.querySelector("[data-texto]").textContent = texto;
      hoja.querySelector("[data-si-rectifica]").hidden = !sirve;
      if (sirve) lista(hoja.querySelector("[data-pasos]"), pasos(r));
    }
    form.querySelector("[data-copiar]").addEventListener("click", function () { copiar(texto, "Copiado. Pégalo en la factura nueva."); });
    form.querySelector("[data-excel]").addEventListener("click", function () {
      descargar("factura-rectificativa.xlsx", X.rectificativa(r, forma, texto, campo.numero.value.trim()));
    });
    return calcular;
  }

  var calcular = form.getAttribute("data-factura") === "suplidos" ? suplidos() : rectificativa();
  form.addEventListener("input", function (e) {
    var el = e.target;
    if (esNumero(el)) el.setAttribute("aria-invalid", el.value.trim() && !(C.numero(el.value) >= 0) ? "true" : "false");
    estado("");
    calcular();
  });
  form.addEventListener("change", function (e) {
    if (e.target.name === "motivo") campo.forma.value = e.target.value === "datos" ? "sustitucion" : "diferencias";
    calcular();
  });
  form.addEventListener("submit", function (e) { e.preventDefault(); });
  form.querySelector("[data-vaciar]").addEventListener("click", function () {
    todos("[data-factura] input").forEach(function (el) {
      if (el.type === "radio") return;
      el.value = "";
      if (esNumero(el)) el.setAttribute("aria-invalid", "false");
    });
    form.querySelector("[data-ejemplo]").hidden = true;
    form.querySelector('input[inputmode="decimal"]').focus();
    calcular();
  });
  calcular();
})();
