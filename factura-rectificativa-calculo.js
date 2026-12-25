(function (raiz) {
  "use strict";
  var C = raiz.Calculo || (typeof require === "function" ? require("./calculadoras-calculo.js") : null);

  var MOTIVOS = {
    descuento: { nombre: "Le he hecho un descuento después", cambia: "base", clave: "R1", del80: true,
                 texto: "descuento concedido después de la operación", articulo: "artículo 80.Uno.2.º de la Ley 37/1992, del IVA" },
    devolucion: { nombre: "Devolución, anulación o cambio de precio", cambia: "base", clave: "R1", del80: true,
                  texto: "operación que queda sin efecto o cambia de precio", articulo: "artículo 80.Dos de la Ley 37/1992, del IVA" },
    importe: { nombre: "Me equivoqué en el importe", cambia: "base", clave: "R4", error: true,
               texto: "error en la base imponible", articulo: "artículo 89.Uno de la Ley 37/1992, del IVA" },
    tipo: { nombre: "Puse un IVA que no era", cambia: "iva", clave: "R4", error: true,
            texto: "error en el tipo de IVA aplicado", articulo: "artículo 89.Uno de la Ley 37/1992, del IVA" },
    datos: { nombre: "Hay un dato mal: nombre, NIF, fecha o concepto", cambia: "nada", clave: "R4",
             texto: "error en los datos de la factura", articulo: "artículo 15.1 del Reglamento de facturación, Real Decreto 1619/2012" },
    impago: { nombre: "No me han pagado", cambia: "cuota", clave: "R3", del80: true,
              texto: "crédito incobrable", articulo: "artículo 80.Cuatro de la Ley 37/1992, del IVA" },
    concurso: { nombre: "Mi cliente está en concurso de acreedores", cambia: "cuota", clave: "R2", del80: true,
                texto: "concurso de acreedores del destinatario", articulo: "artículo 80.Tres de la Ley 37/1992, del IVA" },
    retencion: { nombre: "Puse mal la retención del IRPF", cambia: "retencion", clave: "", sinRectificativa: true, texto: "", articulo: "" }
  };

  function resta(a, b) {
    var d = {};
    ["base", "cuotaIva", "total", "cuotaRetencion", "cobrar"].forEach(function (k) { d[k] = C.redondear(a[k] - b[k]); });
    return d;
  }

  function calcular(d) {
    var m = MOTIVOS[d.motivo];
    if (!m || !(d.base > 0)) return null;
    var antes = C.factura(d.base, d.iva, d.retencion), despues, avisos = [], impagado = null;

    if (m.cambia === "base") {
      if (!(d.baseNueva >= 0)) return null;
      despues = C.factura(d.baseNueva, d.iva, d.retencion);
    } else if (m.cambia === "iva") {
      despues = C.factura(d.base, d.ivaNuevo, d.retencion);
    } else if (m.cambia === "retencion") {
      despues = C.factura(d.base, d.iva, d.retencionNueva);
    } else if (m.cambia === "cuota") {
      var parcial = d.impagado > 0 && d.impagado < antes.cobrar;
      if (d.impagado === 0) return { sinCalculo: true, avisos: ["Si no te deben nada de esa factura, no hay IVA que recuperar. Si no te han pagado nada, deja vacío «Lo que te deben»."] };
      if (parcial && antes.cuotaRetencion) return { sinCalculo: true, avisos: ["Este caso no lo calcula la herramienta: te han pagado una parte y la factura lleva retención. La ley no dice cómo se reparte entonces el IVA. Consúltalo con tu gestor."] };
      impagado = d.impagado > 0 ? Math.min(C.redondear(d.impagado), antes.cobrar) : antes.cobrar;
      if (d.impagado > antes.cobrar) avisos.push("Lo que te deben no puede pasar de lo que quedaba por cobrar; se usa esa cifra.");
      despues = C.factura(d.base, d.iva, d.retencion);
      despues.cuotaIva = C.redondear(antes.cuotaIva * (1 - impagado / antes.cobrar));
      despues.total = C.redondear(despues.base + despues.cuotaIva);
      despues.cobrar = C.redondear(despues.total - despues.cuotaRetencion);
      if (d.particular && d.motivo === "impago" && antes.base <= 50) avisos.push("Si el cliente es un particular, la base tiene que pasar de 50 € para recuperar el IVA (artículo 80.Cuatro).");
    } else {
      despues = C.factura(d.base, d.iva, d.retencion);
    }

    var dif = resta(despues, antes), sube = dif.cuotaIva > 0, baja = dif.cuotaIva < 0;
    var prohibida = !!(m.error && d.particular && sube);
    if (prohibida) avisos.push("A un particular no le puedes subir el IVA por un error tuyo (artículo 89.Tres.1.º). Con estos datos no puedes hacer la rectificativa.");
    if (m.cambia !== "nada" && !dif.base && !dif.cuotaIva && !dif.cuotaRetencion) avisos.push("Con estos datos no cambia nada: revisa lo que has puesto en «Cómo tenía que ser».");
    return { motivo: d.motivo, m: m, antes: antes, despues: despues, dif: dif, impagado: impagado, sube: sube, baja: baja,
             prohibida: prohibida, declaracion: declaracion(m, d.motivo, dif, sube), avisos: avisos };
  }

  function declaracion(m, motivo, dif, sube) {
    if (m.sinRectificativa || !dif.cuotaIva) return "El IVA no cambia, así que el modelo 303 se queda como estaba.";
    if (m.del80) return "La diferencia de IVA va en el 303 del periodo en que haces la rectificativa. No hay que corregir el de la factura original.";
    if (sube) return "Se corrige el 303 del periodo de la factura original, con su recargo y sus intereses. Si fue un error fundado de derecho, puedes incluir la diferencia en el de ahora.";
    return "Puedes elegir: corregir el 303 del periodo original, o restar la diferencia en el de ahora (tienes un año) si le devuelves ese IVA al cliente.";
  }

  function sumaMeses(iso, n) {
    var p = iso.split("-").map(Number), total = p[0] * 12 + p[1] - 1 + n, a = Math.floor(total / 12), mes = total % 12;
    var dia = Math.min(p[2], new Date(Date.UTC(a, mes + 1, 0)).getUTCDate());
    return a + "-" + String(mes + 1).padStart(2, "0") + "-" + String(dia).padStart(2, "0");
  }
  function fecha(iso) { var p = iso.split("-"); return p[2] + "/" + p[1] + "/" + p[0]; }

  function plazo(motivo, fechaBase) {
    if (motivo === "retencion") return "";
    var hay = /^\d{4}-\d\d-\d\d$/.test(fechaBase || "");
    if (motivo === "concurso") {
      return "Tres meses desde que el concurso sale en el BOE" + (hay ? ": hasta el " + fecha(sumaMeses(fechaBase, 3)) : "") + ". Mándale copia también a la administración concursal.";
    }
    if (motivo === "impago") {
      if (!hay) return "Se abre a los seis meses de la operación, o al año si prefieres esperar, y desde ahí tienes otros seis meses.";
      var seis = sumaMeses(fechaBase, 6), doce = sumaMeses(fechaBase, 12);
      return "Si cuentas seis meses desde la operación, del " + fecha(seis) + " al " + fecha(sumaMeses(seis, 6)) +
        ". Si cuentas un año, del " + fecha(doce) + " al " + fecha(sumaMeses(doce, 6)) + ".";
    }
    if (motivo === "descuento" || motivo === "devolucion") return "En cuanto se acuerda el cambio, y como mucho cuatro años después.";
    return "En cuanto te das cuenta, y como mucho cuatro años después de la operación" + (hay ? ": hasta el " + fecha(sumaMeses(fechaBase, 48)) : "") + ".";
  }

  var ES = new Intl.NumberFormat("es-ES", { minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: "always" });
  function euros(x) { return ES.format(x === 0 ? 0 : x).replace("-", "\u2212") + "\u00a0€"; }

  function leyenda(r, forma, numero, fechaFactura) {
    if (!r || r.m.sinRectificativa) return "";
    var cual = " de la factura n.º " + (numero || "____") + ", de fecha " + (/^\d{4}-/.test(fechaFactura || "") ? fecha(fechaFactura) : "____");
    var t = "Factura rectificativa por " + (forma === "sustitucion" ? "sustitución" : "diferencias") + cual + ". Motivo: " + r.m.texto + " (" + r.m.articulo + ").";
    if (forma === "sustitucion") t += " Importe de la rectificación: base imponible " + euros(r.dif.base) + " y cuota de IVA " + euros(r.dif.cuotaIva) + ".";
    return t;
  }

  var api = { MOTIVOS: MOTIVOS, calcular: calcular, plazo: plazo, leyenda: leyenda, sumaMeses: sumaMeses, euros: euros };
  if (typeof module === "object" && module.exports) module.exports = api;
  else raiz.FacturaRectificativa = api;
})(this);
