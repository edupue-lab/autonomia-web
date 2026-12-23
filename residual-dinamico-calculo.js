(function (raiz) {
  "use strict";
  var Calculo = raiz.Calculo || (typeof globalThis === "object" && globalThis.Calculo) || require("./calculadoras-calculo.js");

  var PRIMA_MINIMA = {
    "vivienda-primera": 8, "vivienda-segunda": 12, "oficinas": 10, "comercial": 12, "industrial": 14,
    "aparcamiento": 9, "hotel": 11, "residencia": 12, "otros": 12
  };
  var MAX_USOS = 4, MAX_MESES = 480;

  function es(x) { return typeof x === "number" && isFinite(x); }
  function entero(x) { return es(x) && Math.floor(x) === x; }
  function entre(x, a, b) { return es(x) && x >= a && x <= b; }
  function suma(lista, campo) { return lista.reduce(function (a, x) { return a + x[campo]; }, 0); }
  function texto(x, dec) {
    return new Intl.NumberFormat("es-ES", { minimumFractionDigits: 0, maximumFractionDigits: dec === undefined ? 2 : dec }).format(x);
  }

  function tipoReal(nominal, inflacion) {
    return ((1 + nominal / 100) / (1 + inflacion / 100) - 1) * 100;
  }

  function primaMinima(usos) {
    var total = suma(usos, "superficie");
    if (!(total > 0)) return NaN;
    return usos.reduce(function (a, u) { return a + u.superficie * PRIMA_MINIMA[u.uso]; }, 0) / total;
  }

  function margenMinimo(usos) {
    var ventas = 0, beneficio = 0;
    usos.forEach(function (u) {
      var v = u.cantidad * u.precio;
      ventas += v;
      beneficio += v * Calculo.MARGEN_MINIMO[u.uso].b;
    });
    return ventas > 0 ? beneficio / ventas : NaN;
  }

  function avance(x, reparto) {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    if (reparto !== "s") return x;
    return (((-2.8971 * x + 5.2503) * x - 2.266) * x + 0.9223) * x / 1.0095;
  }

  function trimestreDe(mes) { return Math.max(1, Math.ceil(mes / 3)); }

  function actualizar(flujos, tipo) {
    var cobros = 0, pagos = 0;
    flujos.forEach(function (x) {
      var factor = Math.pow(1 + tipo / 100, -x.mes / 12);
      cobros += (x.cobro || 0) * factor;
      pagos += (x.pago || 0) * factor;
    });
    return { cobros: cobros, pagos: pagos, valor: cobros - pagos };
  }

  function revisar(d) {
    var faltas = [], usos = d.usos || [];
    function falta(campo, texto) { faltas.push({ campo: campo, texto: texto }); }
    if (!usos.length) falta("uso-1-cantidad", "Añade al menos un uso, con lo que se vende y a qué precio.");
    usos.forEach(function (u, i) {
      var n = u.fila || i + 1, donde = usos.length > 1 ? " del uso " + n : "", campo = "uso-" + n + "-";
      if (!(PRIMA_MINIMA[u.uso] >= 0)) falta(campo + "uso", "Elige el uso" + donde + ".");
      if (!(u.cantidad > 0)) falta(campo + "cantidad", "Falta la cantidad que se vende" + donde + ".");
      if (!(u.precio > 0)) falta(campo + "precio", "Falta el precio de venta" + donde + ".");
      if (!(u.superficie > 0)) falta(campo + "superficie", "Falta la superficie construida" + donde + ".");
      if (!(u.contrata >= 0)) falta(campo + "contrata", "Falta la contrata por m²" + donde + ".");
    });
    [["inicio", 0, "Los meses hasta empezar la obra"], ["obra", 1, "Los meses de obra"],
     ["entrega", 0, "Los meses de la obra a la primera entrega"], ["venta", 1, "Los meses que duran las entregas"]].forEach(function (p) {
      if (!entero(d[p[0]]) || d[p[0]] < p[1]) falta(p[0], p[2] + " van en meses enteros" + (p[1] ? ", uno como poco." : "."));
    });
    if (!faltas.length && d.inicio + d.obra + d.entrega + d.venta > MAX_MESES) falta("inicio", "Los plazos suman más de " + MAX_MESES + " meses: revísalos.");
    if (!entre(d.aCuenta, 0, 100)) falta("aCuenta", "Lo que se cobra durante la obra va de 0 a 100 %.");
    if (d.aCuenta > 0 && entero(d.obra) && !(entero(d.desde) && d.desde >= 1 && d.desde <= d.obra)) {
      falta("desde", "El primer cobro a cuenta tiene que caer en un mes de obra, del 1 al " + d.obra + ".");
    }
    [["proyecto", "los honorarios del proyecto"], ["direccion", "los honorarios de la dirección de obra"],
     ["licencia", "las licencias y tasas"], ["otros", "los otros gastos necesarios"], ["comercializacion", "la comercialización"],
     ["financieros", "los gastos financieros"]].forEach(function (g) {
      if (!entre(d[g[0]], 0, 100)) falta(g[0], "Revisa " + g[1] + ": en %, de 0 a 100.");
    });
    if (!(d.urbanizacion >= 0)) falta("urbanizacion", "Revisa el derribo y la urbanización: en euros, y 0 si no hay.");
    if (!entre(d.libre, -50, 100)) falta("libre", "Revisa el tipo libre de riesgo: en %, como 3,49.");
    if (d.modo === "nominal") {
      if (!entre(d.evolucionVentas, -50, 100)) falta("evolucionVentas", "Revisa la subida anual de las ventas: en %, y 0 si no suben.");
      if (!entre(d.evolucionCostes, -50, 100)) falta("evolucionCostes", "Revisa la subida anual de los costes: en %, y 0 si no suben.");
    } else if (!entre(d.inflacion, -50, 100)) falta("inflacion", "Revisa la inflación esperada: en %, como 2.");
    if (!entre(d.prima, 0, 100)) falta("prima", "Revisa la prima de riesgo: en %, como 8,25.");
    return faltas;
  }

  function repartir(d, base) {
    var fin = d.inicio + d.obra, primera = fin + d.entrega, ultimo = primera + d.venta - 1;
    var cuenta = d.aCuenta / 100, nominal = d.modo === "nominal";
    var sube = nominal ? 1 + d.evolucionVentas / 100 : 1, encarece = nominal ? 1 + d.evolucionCostes / 100 : 1;
    var filas = [];
    for (var m = 0; m <= ultimo; m++) {
      var enObra = m > d.inicio && m <= fin;
      var hecho = enObra ? avance((m - d.inicio) / d.obra, d.reparto) - avance((m - d.inicio - 1) / d.obra, d.reparto) : 0;
      var previo = d.inicio > 0 ? (m >= 1 && m <= d.inicio ? 1 / d.inicio : 0) : (m === 0 ? 1 : 0);
      var kv = Math.pow(sube, m / 12), kc = Math.pow(encarece, m / 12);
      var f = { mes: m, trimestre: trimestreDe(m) };
      f.aCuenta = cuenta > 0 && m >= d.inicio + d.desde && m <= fin ? base.ventas * cuenta / (d.obra - d.desde + 1) * kv : 0;
      f.entrega = m >= primera ? base.ventas * (1 - cuenta) / d.venta * kv : 0;
      f.cobro = f.aCuenta + f.entrega;
      f.urbanizacion = base.urbanizacion * previo * kc;
      f.proyecto = base.proyecto * previo * kc;
      f.licencia = m === d.inicio ? base.licencia * kc : 0;
      f.contrata = base.contrata * hecho * kc;
      f.direccion = base.direccion * hecho * kc;
      f.otros = enObra ? base.otros / d.obra * kc : 0;
      f.comercializacion = f.cobro * d.comercializacion / 100;
      f.financieros = base.financieros * hecho * kc;
      f.pago = f.urbanizacion + f.proyecto + f.licencia + f.contrata + f.direccion + f.otros + f.comercializacion + f.financieros;
      f.neto = f.cobro - f.pago;
      filas.push(f);
    }
    return filas;
  }

  function porTrimestres(flujos) {
    var filas = [];
    flujos.forEach(function (f) {
      var t = filas[f.trimestre - 1];
      if (!t) {
        t = filas[f.trimestre - 1] = { trimestre: f.trimestre, desde: f.mes, hasta: f.mes, cobro: 0, obra: 0, honorarios: 0,
                                       gastos: 0, comercializacion: 0, pago: 0, neto: 0, actual: 0 };
      }
      t.hasta = f.mes;
      t.cobro += f.cobro;
      t.obra += f.contrata + f.urbanizacion;
      t.honorarios += f.proyecto + f.direccion;
      t.gastos += f.licencia + f.otros + f.financieros;
      t.comercializacion += f.comercializacion;
      t.pago += f.pago;
      t.neto += f.neto;
      t.actual += f.actual;
    });
    return filas;
  }

  function calcular(d) {
    var faltas = revisar(d);
    if (faltas.length) {
      return { valido: false, avisos: faltas.map(function (x) { return x.texto; }), campos: faltas.map(function (x) { return x.campo; }) };
    }
    var base = { ventas: 0, contrata: 0, urbanizacion: d.urbanizacion };
    d.usos.forEach(function (u) {
      base.ventas += u.cantidad * u.precio;
      base.contrata += u.superficie * u.contrata;
    });
    ["proyecto", "direccion", "licencia", "otros", "financieros"].forEach(function (g) { base[g] = base.contrata * d[g] / 100; });
    base.comercializacion = base.ventas * d.comercializacion / 100;
    var necesarios = base.urbanizacion + base.contrata + base.proyecto + base.direccion + base.licencia + base.otros;
    var costes = necesarios + base.comercializacion + base.financieros;

    var nominal = d.modo === "nominal";
    var libre = nominal ? d.libre : tipoReal(d.libre, d.inflacion);
    var tipo = libre + d.prima;
    var flujos = repartir(d, base);
    flujos.forEach(function (f) {
      f.factor = Math.pow(1 + tipo / 100, -f.mes / 12);
      f.actual = f.neto * f.factor;
    });
    var va = actualizar(flujos, tipo);
    var minima = primaMinima(d.usos), margen = margenMinimo(d.usos);
    var fijo = Calculo.residual({ vm: base.ventas, margen: margen, costes: [necesarios, base.comercializacion], financieros: base.financieros });
    var equivalente = (1 - (va.valor + costes) / base.ventas) * 100;

    var avisos = [];
    if (d.prima < minima - 0.005) {
      avisos.push("Prima por debajo del mínimo: con estos usos y superficies, la disposición adicional sexta pide al menos un " + texto(minima) + " %.");
    }
    if (d.financieros > 0) {
      avisos.push("Has metido financiación ajena: el artículo 38.4 obliga a subir la prima según lo que se financie y los tipos hipotecarios, y a justificarlo.");
    }
    if (d.inicio > 12) {
      avisos.push("La obra empieza a más de un año: el artículo 34.3 solo deja usar el estático en solares edificados. Su cifra queda para comparar.");
    }
    if (nominal && !d.evolucionVentas && !d.evolucionCostes) {
      avisos.push("Descuentas con tipo nominal, pero ni las ventas ni los costes suben: eso son euros constantes, y el artículo 38.2 pide para ellos el tipo real.");
    }
    if (tipo <= 0) avisos.push("El tipo de actualización sale nulo o negativo: revisa el tipo libre de riesgo y la inflación.");
    if (va.valor <= 0) {
      avisos.push("El valor residual sale negativo: las ventas no cubren los costes a ese tipo. Revisa precios, costes y plazos; el artículo 36.2 pide justificarlos.");
    }

    var res = { valido: true, avisos: avisos, base: base, costes: costes, libre: libre, prima: d.prima, primaMinima: minima, tipo: tipo,
                flujos: flujos, trimestres: porTrimestres(flujos),
                vaCobros: va.cobros, vaPagos: va.pagos, valor: va.valor, duracion: flujos.length - 1,
                estatico: fijo.f, margenMinimo: margen, margenEquivalente: equivalente };
    if (d.techo > 0) res.porTecho = va.valor / d.techo;
    if (d.suelo > 0) res.porSuelo = va.valor / d.suelo;
    return res;
  }

  var api = { PRIMA_MINIMA: PRIMA_MINIMA, MAX_USOS: MAX_USOS, tipoReal: tipoReal, primaMinima: primaMinima, margenMinimo: margenMinimo,
              avance: avance, trimestreDe: trimestreDe, actualizar: actualizar, calcular: calcular };
  if (typeof module === "object" && module.exports) module.exports = api;
  else raiz.ResidualDinamico = api;
})(this);
