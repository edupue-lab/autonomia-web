(function (raiz) {
  "use strict";
  var C = raiz.Calculo || (typeof require === "function" ? require("./calculadoras-calculo.js") : null);
  var VIAJE = /kilometr|\bkm\b|desplazamiento|viaje|gasolina|gas[oó]leo|combustible|peaje|parking|aparcamiento|taxi|\bvtc\b|\btren\b|\bave\b|avi[oó]n|vuelo|hotel|alojamiento|dieta|comida|almuerzo|\bcena/i;

  function positivo(x) { return x > 0 ? C.redondear(x) : 0; }

  function calcular(d) {
    var suplidos = [], propios = [], avisos = [];
    (d.gastos || []).forEach(function (g, i) {
      var importe = positivo(g.importe), concepto = String(g.concepto || "").trim() || "Gasto " + (i + 1);
      if (!importe) return;
      if (g.deQuien === "mio") {
        var tipo = d.iva > 0 ? g.ivaRecibo || 0 : 0;
        propios.push({ concepto: concepto, importe: importe, ivaRecibo: tipo, neto: C.redondear(importe / (1 + tipo / 100)) });
      } else {
        suplidos.push({ concepto: concepto, importe: importe });
        if (VIAJE.test(concepto)) avisos.push("Si «" + concepto + "» es un desplazamiento tuyo para hacer el trabajo, no es un suplido: cámbialo a «A mi nombre» y entrará en la base (consulta V2776-14 de Tributos). Si quien viaja es el cliente, está bien puesto.");
      }
    });
    function suma(lista, campo) { return C.redondear(lista.reduce(function (s, x) { return s + x[campo]; }, 0)); }
    var honorarios = positivo(d.honorarios), sumaPropios = suma(propios, "neto"), sumaSuplidos = suma(suplidos, "importe");
    if (!honorarios && !sumaPropios && !sumaSuplidos) return null;

    var f = C.factura(honorarios + sumaPropios, d.iva, d.retencion), adelanto = positivo(d.adelanto);
    var aPagar = C.redondear(f.cobrar + sumaSuplidos), pendiente = C.redondear(aPagar - adelanto);
    if (!f.base) avisos.push("Solo hay suplidos. Como no cobras ningún servicio, lo que toca es una nota de cargo con copia de los justificantes: no tiene la condición de factura (consulta V0484-26 de Tributos).");
    if (propios.length && !(d.iva > 0)) avisos.push("Con tu servicio exento no te deduces el IVA de tus recibos, así que el gasto propio entra en la base por el importe entero.");
    if (pendiente < 0) avisos.push("El adelanto supera lo que suma la factura: te toca devolver la diferencia.");
    return { honorarios: honorarios, propios: propios, sumaPropios: sumaPropios, suplidos: suplidos, sumaSuplidos: sumaSuplidos,
             base: f.base, iva: f.iva, cuotaIva: f.cuotaIva, total: f.total, retencion: f.retencion, cuotaRetencion: f.cuotaRetencion,
             cobrar: f.cobrar, aPagar: aPagar, adelanto: adelanto, pendiente: pendiente,
             ivaDeMas: C.redondear(sumaSuplidos * f.iva / 100), avisos: avisos };
  }

  var api = { calcular: calcular };
  if (typeof module === "object" && module.exports) module.exports = api;
  else raiz.FacturaSuplidos = api;
})(this);
