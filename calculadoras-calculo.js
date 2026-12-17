(function (raiz) {
  "use strict";

  function redondear(x, dec) {
    var f = Math.pow(10, dec === undefined ? 2 : dec);
    var s = x < 0 ? -1 : 1;
    return s * Math.round(Math.abs(x) * f + 1e-9) / f;
  }

  function numero(texto) {
    if (typeof texto === "number") return texto;
    var t = String(texto || "").replace(/[\s €%]/g, "");
    if (!t) return NaN;
    var punto = t.lastIndexOf("."), coma = t.lastIndexOf(",");
    if (punto >= 0 && coma >= 0) {
      t = punto > coma ? t.replace(/,/g, "") : t.replace(/\./g, "").replace(",", ".");
    } else if (coma >= 0) {
      t = t.replace(/\./g, "").replace(",", ".");
    } else if (/^-?\d{1,3}(\.\d{3})+$/.test(t)) {
      t = t.replace(/\./g, "");
    }
    return /^-?\d*\.?\d+$/.test(t) ? parseFloat(t) : NaN;
  }

  function mediana(v) {
    var s = v.slice().sort(function (a, b) { return a - b; });
    var m = s.length >> 1;
    return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
  }

  function homogeneizar(testigos, opciones) {
    opciones = opciones || {};
    var modo = opciones.modo === "suma" ? "suma" : "producto";
    var umbral = opciones.umbral === undefined ? 20 : opciones.umbral;
    var filas = [];
    testigos.forEach(function (t, i) {
      if (!(t.precio > 0) || !(t.superficie > 0)) return;
      var neg = t.negociacion > 0 ? t.negociacion : 0;
      var precio = t.precio * (1 - neg / 100);
      var unitario = precio / t.superficie;
      var coefs = (t.coeficientes || []).filter(function (c) { return c > 0; });
      var factor = modo === "suma"
        ? coefs.reduce(function (a, c) { return a + (c - 1); }, 1)
        : coefs.reduce(function (a, c) { return a * c; }, 1);
      filas.push({ indice: i, precioDepurado: precio, unitario: unitario, factor: factor,
                   homogeneizado: unitario * factor, peso: t.peso > 0 ? t.peso : 0 });
    });
    var n = filas.length;
    if (!n) return { n: 0, filas: [], avisos: ["Faltan testigos con precio y superficie."] };
    var hs = filas.map(function (f) { return f.homogeneizado; });
    var media = hs.reduce(function (a, b) { return a + b; }, 0) / n;
    var desv = n > 1 ? Math.sqrt(hs.reduce(function (a, h) { return a + (h - media) * (h - media); }, 0) / (n - 1)) : 0;
    var conPeso = filas.every(function (f) { return f.peso > 0; });
    var sumaPesos = filas.reduce(function (a, f) { return a + f.peso; }, 0);
    var ponderada = conPeso ? filas.reduce(function (a, f) { return a + f.homogeneizado * f.peso; }, 0) / sumaPesos : null;
    var med = mediana(hs);
    filas.forEach(function (f) {
      f.desviacion = (f.homogeneizado - med) / med * 100;
      f.lejos = Math.abs(f.desviacion) > umbral;
    });
    var avisos = [];
    if (n < 6) avisos.push("La Orden ECO/805/2003 (art. 21.1.c) pide información de al menos seis comparables; aquí hay " + n + ".");
    var lejos = filas.filter(function (f) { return f.lejos; }).length;
    if (lejos) avisos.push(lejos === 1 ? "Un testigo se aparta de la mediana más de un " + umbral + " %: revísalo antes de usarlo."
                                       : lejos + " testigos se apartan de la mediana más de un " + umbral + " %: revísalos antes de usarlos.");
    var adoptado = ponderada !== null ? ponderada : media;
    var res = { n: n, filas: filas, media: media, mediana: med, minimo: Math.min.apply(null, hs),
                maximo: Math.max.apply(null, hs), desviacion: desv, variacion: desv / media * 100,
                ponderada: ponderada, adoptado: adoptado, avisos: avisos };
    if (opciones.superficie > 0) res.valor = adoptado * opciones.superficie;
    return res;
  }

  var HEIDECKE = [
    { estado: "1", nombre: "Nuevo, sin reparaciones", c: 0 },
    { estado: "1,5", nombre: "Muy bueno, solo mantenimiento de acabados", c: 0.032 },
    { estado: "2", nombre: "Bueno, conservación normal", c: 2.52 },
    { estado: "2,5", nombre: "Intermedio, acabados renovados", c: 8.09 },
    { estado: "3", nombre: "Regular, necesita reparaciones sencillas", c: 18.1 },
    { estado: "3,5", nombre: "Deficiente, sustituir algún elemento", c: 33.2 },
    { estado: "4", nombre: "Malo, necesita reparaciones importantes", c: 52.6 },
    { estado: "4,5", nombre: "Muy malo, reparaciones de estructura", c: 75.2 },
    { estado: "5", nombre: "Para demoler", c: 100 }
  ];

  var VIDA_MAXIMA = { residencial: 100, oficinas: 75, comercial: 50, industrial: 35 };

  function ross(edad, vida) {
    var r = Math.min(Math.max(edad / vida, 0), 1);
    return 0.5 * (r + r * r);
  }

  function depreciacion(d) {
    var edad = d.edad, vida = d.vida, valor = d.valor;
    var avisos = [];
    if (!(edad >= 0) || !(vida > 0) || !(valor > 0)) return { valido: false, avisos: ["Faltan la edad, la vida útil o el valor."] };
    var maxima = VIDA_MAXIMA[d.uso] || null;
    var vidaLineal = vida;
    if (maxima && vida > maxima) {
      vidaLineal = maxima;
      avisos.push("Para el método lineal, la Orden ECO/805/2003 (art. 19.2.b) limita la vida útil de este uso a " + maxima + " años: se calcula con " + maxima + ".");
    }
    if (edad > vida) avisos.push("La edad pasa de la vida útil: el edificio queda depreciado del todo por edad.");
    var estado = HEIDECKE[d.estado] || HEIDECKE[2];
    var dRoss = ross(edad, vida);
    var e = (100 - estado.c) / 100;
    var k = 1 - (1 - dRoss) * e;
    var lineal = Math.min(edad / vidaLineal, 1);
    var res = { valido: true, avisos: avisos, ross: dRoss, heidecke: estado.c / 100, e: e, k: k, lineal: lineal,
                vidaLineal: vidaLineal, estado: estado,
                depreciacionRH: valor * k, actualRH: valor * (1 - k),
                depreciacionLineal: valor * lineal, actualLineal: valor * (1 - lineal) };
    if (d.terreno > 0) {
      res.vrb = d.terreno + valor;
      res.vrnRH = res.vrb - res.depreciacionRH;
      res.vrnLineal = res.vrb - res.depreciacionLineal;
    }
    return res;
  }

  var MARGEN_MINIMO = {
    "vivienda-primera": { nombre: "Viviendas de primera residencia", b: 18 },
    "vivienda-segunda": { nombre: "Viviendas de segunda residencia", b: 24 },
    "oficinas": { nombre: "Edificios de oficinas", b: 21 },
    "comercial": { nombre: "Edificios comerciales", b: 24 },
    "industrial": { nombre: "Edificios industriales", b: 27 },
    "aparcamiento": { nombre: "Plazas de aparcamiento", b: 20 },
    "hotel": { nombre: "Hoteles", b: 22 },
    "residencia": { nombre: "Residencias de estudiantes y de la tercera edad", b: 24 },
    "otros": { nombre: "Otros", b: 24 }
  };

  function residual(d) {
    var avisos = [];
    if (!(d.vm > 0)) return { valido: false, avisos: ["Falta el valor del inmueble terminado."] };
    var b = d.margen / 100;
    var costes = (d.costes || []).filter(function (c) { return c > 0; });
    var suma = costes.reduce(function (a, c) { return a + c; }, 0);
    var minimo = MARGEN_MINIMO[d.tipo] ? MARGEN_MINIMO[d.tipo].b : null;
    if (minimo !== null && d.margen < minimo) {
      avisos.push("La Orden ECO/805/2003 (disposición adicional sexta) no deja bajar de un " + minimo + " % el margen sin financiación de este tipo de inmueble.");
    }
    if (d.financieros > 0) avisos.push("Has metido gastos financieros: la misma disposición pide entonces ajustar el margen según la financiación ajena.");
    var f = d.vm * (1 - b) - suma - (d.financieros > 0 ? d.financieros : 0);
    if (f <= 0) avisos.push("Con estos números el suelo no tiene valor residual positivo: los costes y el margen se comen la venta.");
    var res = { valido: true, avisos: avisos, f: f, beneficio: d.vm * b, costes: suma + (d.financieros > 0 ? d.financieros : 0),
                minimo: minimo };
    if (d.techo > 0) res.porTecho = f / d.techo;
    if (d.suelo > 0) res.porSuelo = f / d.suelo;
    return res;
  }

  function factura(base, iva, retencion) {
    base = redondear(base);
    var cuotaIva = redondear(base * iva / 100);
    var cuotaRet = redondear(base * retencion / 100);
    return { base: base, iva: iva, retencion: retencion, cuotaIva: cuotaIva, cuotaRetencion: cuotaRet,
             total: redondear(base + cuotaIva), cobrar: redondear(base + cuotaIva - cuotaRet) };
  }

  function facturaDesde(objetivo, que, iva, retencion) {
    var div = que === "total" ? 1 + iva / 100 : 1 + (iva - retencion) / 100;
    if (!(objetivo > 0) || !(div > 0)) return null;
    var aprox = redondear(objetivo / div), mejor = null;
    for (var d = -3; d <= 3; d++) {
      var f = factura(aprox + d / 100, iva, retencion);
      var dif = Math.abs((que === "total" ? f.total : f.cobrar) - objetivo);
      if (mejor === null || dif < mejor.dif - 1e-9) mejor = { f: f, dif: dif };
    }
    mejor.f.exacta = mejor.dif < 0.005;
    return mejor.f;
  }

  function provision(base, porcentaje, iva, retencion) {
    var pct = porcentaje === undefined ? 100 : porcentaje;
    var total = factura(base, iva, retencion);
    if (!(total.base > 0) || !(pct > 0) || pct > 100) return null;
    var prov = factura(redondear(total.base * pct / 100), iva, retencion);
    return { porcentaje: pct, presupuesto: total, provision: prov,
             resto: { base: redondear(total.base - prov.base), cuotaIva: redondear(total.cuotaIva - prov.cuotaIva),
                      cuotaRetencion: redondear(total.cuotaRetencion - prov.cuotaRetencion),
                      total: redondear(total.total - prov.total), cobrar: redondear(total.cobrar - prov.cobrar) } };
  }

  var api = { numero: numero, redondear: redondear, homogeneizar: homogeneizar, HEIDECKE: HEIDECKE,
              VIDA_MAXIMA: VIDA_MAXIMA, ross: ross, depreciacion: depreciacion, MARGEN_MINIMO: MARGEN_MINIMO,
              residual: residual, factura: factura, facturaDesde: facturaDesde, provision: provision };
  if (typeof module === "object" && module.exports) module.exports = api;
  else raiz.Calculo = api;
})(this);
