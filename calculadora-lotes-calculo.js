(function (raiz) {
  "use strict";
  var O = typeof module === "object" && module.exports ? require("./calculadora-obra.js") : raiz.Obra;
  var ENLACE = "www.autonomia-ia.es/calculadora-lotes-hormigon";

  var TIPOS = [
    { id: "cimentacion-grande", grupo: "cimentación", nombre: "Cimentación con elementos de más de 200 m³", continua: 35, semanas: 1 },
    { id: "cimentacion", grupo: "cimentación", nombre: "Cimentación superficial, elementos de menos de 200 m³", vol: 100, semanas: 1 },
    { id: "pilares", grupo: "compresión", nombre: "Pilares y muros portantes", vol: 100, sup: 500, plantas: 2, semanas: 2 },
    { id: "pilares-1000", grupo: "compresión", nombre: "Pilares, con 3 amasadas o menos por lote", vol: 100, sup: 1000, plantas: 2, semanas: 2 },
    { id: "compresion", grupo: "compresión", nombre: "Otros elementos a compresión", vol: 100, sup: 500, plantas: 2, semanas: 2 },
    { id: "flexion", grupo: "flexión", nombre: "Vigas, forjados, losas y otros a flexión", vol: 100, sup: 1000, plantas: 2, semanas: 2 }
  ];
  var HORMIGON = {
    sin: { nombre: "Sin distintivo", veces: 1, texto: "sin distintivo de calidad oficialmente reconocido" },
    dispersion: { nombre: "Dispersión certificada", veces: 2, texto: "con la dispersión de la central certificada, que duplica el tamaño del lote" },
    distintivo: { nombre: "Con distintivo oficialmente reconocido", veces: 5, texto: "con distintivo de calidad oficialmente reconocido, que multiplica por cinco el tamaño del lote" }
  };
  var KN = { 3: 0.89, 4: 0.91, 5: 0.93, 6: 0.94, 7: 0.95, 8: 0.96, 9: 0.97, 10: 0.98 };

  function tipo(id) { return TIPOS.filter(function (t) { return t.id === id; })[0] || TIPOS[0]; }
  function mas(x) { return x > 0 ? x : 0; }
  function arriba(x) { return Math.ceil(x - 1e-9); }

  function lotesDe(f, hormigon, camion) {
    var t = tipo(f.tipo), h = HORMIGON[hormigon], m3 = mas(f.m3), manda = [], lotes = 0, n, porLote;
    if (!m3) return null;
    if (t.continua) {
      lotes = Math.max(1, arriba(mas(f.plantas)));
      manda = [{ que: "vertidos", lotes: lotes }];
      porLote = m3 / lotes;
      n = hormigon === "distintivo" ? Math.max(1, arriba(porLote / (3 * t.continua))) : Math.max(3, arriba(porLote / t.continua));
    } else {
      [["volumen", m3, t.vol], ["superficie", mas(f.m2), t.sup], ["plantas", mas(f.plantas), t.plantas]].forEach(function (x) {
        if (x[2] && x[1]) manda.push({ que: x[0], valor: x[1], tope: x[2] * h.veces, lotes: arriba(x[1] / (x[2] * h.veces)) });
      });
      if (mas(f.semanas)) {
        var tope = Math.min(6, t.semanas * h.veces);
        manda.push({ que: "tiempo", valor: f.semanas, tope: tope, lotes: arriba(f.semanas / tope) });
      }
      lotes = Math.max.apply(null, manda.map(function (x) { return x.lotes; }));
      n = hormigon === "distintivo" ? 1 : 3;
      porLote = m3 / lotes;
    }
    if (f.fck >= 50) n = Math.max(6, n);
    return { nombre: f.nombre, tipo: t, fck: f.fck, m3: m3, m2: t.sup ? mas(f.m2) : 0, plantas: t.plantas || t.continua ? mas(f.plantas) : 0, semanas: t.continua ? 0 : mas(f.semanas),
             lotes: lotes, n: n, tomas: lotes * n, limites: manda, manda: manda.filter(function (x) { return x.lotes === lotes; })[0].que,
             porLote: porLote, amasadas: camion ? arriba(m3 / camion) : 0,
             sinM2: !!t.sup && !mas(f.m2), sinTiempo: !t.continua && !mas(f.semanas), sinPlantas: !!t.plantas && !mas(f.plantas) };
  }

  function calcular(e) {
    var camion = mas(e.camion), filas = e.filas.map(function (f) { return lotesDe(f, e.hormigon, camion); }), hay = filas.filter(Boolean), avisos = [];
    function suma(campo) { return hay.reduce(function (s, f) { return s + f[campo]; }, 0); }
    var lotes = suma("lotes"), tomas = suma("tomas"), probetas = Math.max(4, Math.round(mas(e.probetas)) || 4);

    hay.forEach(function (f) {
      var falta = [f.sinM2 && "los m²", f.sinPlantas && "las plantas", f.sinTiempo && "las semanas"].filter(Boolean);
      if (falta.length) avisos.push("En «" + f.nombre + "» faltan " + falta.join(", ").replace(/, ([^,]*)$/, " y $1") + ": puede hacer falta algún lote más.");
      if (f.amasadas && f.amasadas < f.tomas) avisos.push("«" + f.nombre + "» son " + f.amasadas + (f.amasadas === 1 ? " amasada" : " amasadas") + " y el control pide " + f.tomas + ": agrúpalo con otro elemento de su misma fila de la tabla o controla todas sus amasadas.");
      if (f.tipo.id === "pilares-1000" && camion && arriba(f.porLote / camion) > 3) avisos.push("En «" + f.nombre + "» salen " + arriba(f.porLote / camion) + " amasadas por lote. El límite de 1.000 m² pide tres o menos.");
      if (f.tipo.continua && f.porLote < 200 && f.lotes === 1) avisos.push("«" + f.nombre + "» no pasa de 200 m³: elige la fila de cimentación superficial.");
      if (f.limites.some(function (x) { return x.que === "plantas"; }) && f.plantas > f.lotes) avisos.push("En «" + f.nombre + "» algún lote junta más de una planta: toma muestras en todas las que abarque.");
    });
    if (hay.length && e.hormigon !== "sin" && lotes < 3) avisos.push("Al ampliar el tamaño del lote, el mínimo de la obra son tres lotes, y aquí salen " + lotes + ". Reparte hasta llegar a tres.");
    return { hormigon: HORMIGON[e.hormigon], clase: e.hormigon, filas: filas, hay: hay, valido: hay.length > 0, lotes: lotes, tomas: tomas, probetas: probetas, totalProbetas: tomas * probetas,
             m3: suma("m3"), camion: camion, coste: e.precio > 0 ? O.redondear(tomas * e.precio, 2) : null, precio: e.precio, avisos: avisos };
  }

  function n1(x) { return O.corto(x, 2); }
  function motivo(f) {
    if (f.tipo.continua) return "un lote por cada vertido continuo";
    var x = f.limites.filter(function (l) { return l.que === f.manda; })[0];
    return { volumen: n1(x.valor) + " m³ entre " + n1(x.tope), superficie: n1(x.valor) + " m² entre " + n1(x.tope), plantas: n1(x.valor) + " plantas entre " + n1(x.tope), tiempo: n1(x.valor) + " semanas entre " + n1(x.tope) }[f.manda];
  }

  function informe(r) {
    if (!r.valido) return null;
    var B = [{ h: "Control de la resistencia del hormigón: lotes y amasadas" }];
    B.push({ p: "Control estadístico según el artículo 57.5.4 del Código Estructural (Real Decreto 470/2021), con hormigón " + r.hormigon.texto + ". El número de lotes de cada elemento es el mayor de los que piden el volumen, la superficie construida, las plantas y el tiempo de hormigonado de la tabla 57.5.4.1." });
    B.push({ tabla: { nombre: "Lotes de control", num: [1, 2, 3, 4, 5, 7, 8, 9], total: true,
      cab: ["Elemento", "fck (N/mm²)", "Volumen (m³)", "Superficie (m²)", "Plantas", "Lotes", "Límite que manda", "Amasadas por lote (N)", "Amasadas a controlar", "Probetas"],
      filas: r.hay.map(function (f) {
        return [f.nombre, String(f.fck), n1(f.m3), f.m2 ? n1(f.m2) : "", f.tipo.plantas && f.plantas ? n1(f.plantas) : "", String(f.lotes), motivo(f), String(f.n), String(f.tomas), String(f.tomas * r.probetas)];
      }).concat([["Total", "", n1(r.m3), "", "", String(r.lotes), "", "", String(r.tomas), String(r.totalProbetas)]]) } });
    B.push({ p: "De cada amasada controlada se fabrican " + r.probetas + " probetas: al menos dos se rompen a 28 días y al menos dos quedan en reserva (artículo 57.3.2). Cada lote lleva hormigón del mismo suministrador, con los mismos materiales y la misma dosificación nominal, y no mezcla filas distintas de la tabla." });
    if (r.coste !== null) B.push({ p: "Coste previsto de los ensayos: " + r.tomas + " tomas a " + O.es(r.precio, 2) + " €, " + O.es(r.coste, 2) + " €." });
    return B;
  }

  function s35(previas) {
    var x = previas.slice(-35), m = x.reduce(function (s, v) { return s + v; }, 0) / x.length;
    return Math.sqrt(x.reduce(function (s, v) { return s + (v - m) * (v - m); }, 0) / (x.length - 1));
  }
  function aceptar(e) {
    var x = e.datos.slice().sort(function (a, b) { return a - b; }), N = x.length, fck = e.fck, media = x.reduce(function (s, v) { return s + v; }, 0) / N;
    if (!N || !(fck > 0)) return null;
    var r = { N: N, media: media, minimo: x[0], fck: fck, avisos: [] };
    function fin(valor, cuenta, bien) { r.valor = valor; r.cuenta = cuenta; r.conforme = bien === undefined ? valor >= fck - 1e-9 : bien; return r; }
    var minimo = fck >= 50 ? 6 : 3;
    if ((e.modo === "3" || e.modo === "2" || e.modo === "1") && N < minimo) {
      r.falta = "Hacen falta al menos " + minimo + " amasadas en el lote" + (minimo === 6 ? " con fck de 50 o más" : "") + ".";
      return r;
    }
    if (e.modo === "3") {
      var k = N > 10 ? 1 : KN[N];
      return fin(x[0] * k, O.es(x[0], 1) + " × " + O.corto(k, 2) + " = " + O.es(x[0] * k, 1) + " N/mm²");
    }
    if (e.modo === "2") {
      var s = e.previas && e.previas.length ? (e.previas.length >= 35 ? s35(e.previas) : NaN) : e.s35;
      if (!(s > 0)) { r.falta = "Faltan la desviación típica o los resultados de las 35 amasadas anteriores."; return r; }
      r.s = s;
      return fin(media - 1.66 * s, O.es(media, 1) + " − 1,66 × " + O.es(s, 2) + " = " + O.es(media - 1.66 * s, 1) + " N/mm²");
    }
    if (e.modo === "1") {
      if (!(e.delta > 0)) { r.falta = "Falta el coeficiente de variación del certificado."; return r; }
      return fin(media * (1 - 1.66 * e.delta / 100), O.es(media, 1) + " × (1 − 1,66 × " + O.corto(e.delta / 100, 4) + ") = " + O.es(media * (1 - 1.66 * e.delta / 100), 1) + " N/mm²");
    }
    if (e.modo === "identificacion") return fin(x[0], "la amasada más baja da " + O.es(x[0], 1) + " N/mm²");
    var pos = N > 20 ? arriba(0.05 * N) : 1, real = x[pos - 1], bien = real >= fck - 1e-9 && x[0] >= 0.9 * fck - 1e-9;
    r.posicion = pos;
    return fin(real, "fc,real = " + O.es(real, 1) + " N/mm² (posición " + pos + " de " + N + ") y la más baja, " + O.es(x[0], 1) + ", frente a 0,9·fck = " + O.es(0.9 * fck, 1), bien);
  }

  function leerAmasadas(texto) {
    var datos = [], avisos = [];
    String(texto || "").split(/\r?\n/).forEach(function (linea) {
      if (!linea.trim()) return;
      var v = linea.trim().split(/[\s;|/]+/).map(O.numero);
      if (v.some(function (x) { return !(x > 0); })) { avisos.push("No entiendo la línea «" + linea.trim() + "»."); return; }
      var m = v.reduce(function (s, x) { return s + x; }, 0) / v.length, rec = (Math.max.apply(null, v) - Math.min.apply(null, v)) / m, tope = v.length === 2 ? 0.13 : v.length === 3 ? 0.2 : 0;
      datos.push(m);
      if (v.length > 3) avisos.push("En la amasada " + datos.length + " hay " + v.length + " números. Pon una amasada por línea.");
      else if (tope && rec > tope + 1e-9) avisos.push("El recorrido relativo de la amasada " + datos.length + " es del " + O.es(rec * 100, 1) + " % y el máximo con " + v.length + " probetas es del " + tope * 100 + " % (artículo 57.3.2).");
    });
    return { datos: datos, avisos: avisos };
  }

  function hojas(r) {
    var c = function (t) { return { t: t, e: "cabecera" }; }, ent = function (v, f, neg) { return { v: v, f: f, e: neg ? "enteroNegrita" : "entero" }; }, veces = r.hormigon.veces;
    var A = [[{ t: "Lotes de control de la resistencia del hormigón", e: "negrita" }], ["Hormigón", r.hormigon.nombre], ["El tamaño del lote se multiplica por", { v: veces, e: "entrada" }], ["Probetas por amasada", { v: r.probetas, e: "entrada" }], [],
      ["Elemento", "Fila de la tabla 57.5.4.1", "fck (N/mm²)", "Volumen (m³)", "Superficie (m²)", "Plantas o vertidos", "Semanas", "Tope m³", "Tope m²", "Tope plantas", "Tope semanas", "Lotes", "N por lote", "Amasadas a controlar", "Probetas"].map(c)];
    var primera = A.length + 1;
    r.hay.forEach(function (f, i) {
      var n = primera + i, t = f.tipo, formula, porLote;
      if (t.continua) {
        formula = "MAX(1,ROUNDUP(F" + n + ",0))";
        porLote = r.clase === "distintivo" ? "MAX(1,ROUNDUP(D" + n + "/L" + n + "/105,0))" : "MAX(3,ROUNDUP(D" + n + "/L" + n + "/35,0))";
      } else {
        formula = "MAX(ROUNDUP(D" + n + "/(H" + n + "*B$3),0)" + (t.sup ? ",ROUNDUP(E" + n + "/(I" + n + "*B$3),0),ROUNDUP(F" + n + "/(J" + n + "*B$3),0)" : "") + ",ROUNDUP(G" + n + "/MIN(6,K" + n + "*B$3),0))";
        porLote = r.clase === "distintivo" ? "1" : "3";
      }
      var nd = function (v) { return v ? { v: v, e: "entrada" } : ""; };
      A.push([f.nombre, t.nombre, { v: f.fck, e: "entero" }, nd(f.m3), nd(f.m2), nd(f.plantas), nd(f.semanas), t.vol ? ent(t.vol) : "", t.sup ? ent(t.sup) : "", t.plantas ? ent(t.plantas) : "", t.continua ? "" : ent(t.semanas),
        ent(f.lotes, formula), ent(f.n, "MAX(IF(C" + n + ">=50,6,1)," + porLote + ")"), ent(f.tomas, "L" + n + "*M" + n), ent(f.tomas * r.probetas, "N" + n + "*B$4")]);
    });
    var ultima = A.length, s = function (col, v) { return ent(v, "SUM(" + col + primera + ":" + col + ultima + ")", true); };
    A.push([{ t: "Total", e: "negrita" }, "", "", { v: r.m3, f: "SUM(D" + primera + ":D" + ultima + ")", e: "dosNegrita" }, "", "", "", "", "", "", "", s("L", r.lotes), "", s("N", r.tomas), s("O", r.totalProbetas)]);
    A.push([], ["Topes de la tabla 57.5.4.1 del Código Estructural (Real Decreto 470/2021). Ningún lote pasa de seis semanas."], ["Hecho con la herramienta gratuita de " + ENLACE]);

    var R = [[{ t: "Resultados por amasada, a 28 días", e: "negrita" }], [r.clase === "distintivo" ? "Con distintivo se acepta el lote si cada amasada llega a fck (artículo 57.5.4.2)." : r.clase === "dispersion" ? "Se aplica el caso 1: escribe en la columna L el coeficiente de variación del certificado, en %." : "Se aplica el caso 3 (mínimo del lote por Kn). Si llevas más de 36 amasadas del mismo hormigón y central, escribe en la columna L la desviación típica de las 35 anteriores y se aplica el caso 2."], [],
      ["Lote", "Elemento", "fck (N/mm²)", "Toma", "Fecha", "Probeta 1 (N/mm²)", "Probeta 2 (N/mm²)", "Media (N/mm²)", "Recorrido relativo (máx. 13 %)", "N con resultado", "Kn", r.clase === "dispersion" ? "Coeficiente de variación certificado (%)" : "Desviación típica de las 35 anteriores (caso 2)", "Función de aceptación (N/mm²)", "Resultado del lote"].map(c)];
    var lote = 0, hechas = 0;
    r.hay.some(function (f) {
      for (var j = 0; j < f.lotes; j++) {
        lote++;
        for (var k = 0; k < f.n; k++) {
          if (++hechas > 600) return true;
          var n = R.length + 1, fin = n + f.n - 1, H = "H" + n + ":H" + fin, amarilla = { e: "entrada" };
          var fila = ["L" + lote, f.nombre, { v: f.fck, e: "entero" }, { v: k + 1, e: "entero" }, { e: "fecha" }, amarilla, amarilla,
            { t: "", f: "IF(COUNT(F" + n + ":G" + n + ")=0,\"\",AVERAGE(F" + n + ":G" + n + "))", e: "dos" }, { t: "", f: "IF(COUNT(F" + n + ":G" + n + ")<2,\"\",(MAX(F" + n + ":G" + n + ")-MIN(F" + n + ":G" + n + "))/H" + n + ")", e: "tanto" }];
          if (k === 0) {
            var falta = "IF(J" + n + "<" + f.n + ',"",';
            fila.push({ v: 0, f: "COUNT(" + H + ")", e: "entero" });
            if (r.clase === "distintivo") fila.push("", "", { t: "", f: falta + "MIN(" + H + "))", e: "dos" });
            else if (r.clase === "dispersion") fila.push("", amarilla, { t: "", f: "IF(OR(J" + n + "<" + f.n + ",L" + n + '=""),"",AVERAGE(' + H + ")*(1-1.66*L" + n + "/100))", e: "dos" });
            else fila.push({ v: f.n > 10 ? 1 : KN[f.n], e: "dos" }, amarilla, { t: "", f: falta + "IF(L" + n + ">0,AVERAGE(" + H + ")-1.66*L" + n + ",MIN(" + H + ")*K" + n + "))", e: "dos" });
            fila.push({ t: "Faltan datos", f: "IF(M" + n + '="","Faltan datos",IF(ROUND(M' + n + ",6)>=C" + n + ',"Conforme","No conforme"))', e: "negrita" });
          }
          R.push(fila);
        }
      }
      return false;
    });
    return [{ nombre: "Lotes", anchos: [36, 46, 11, 13, 13, 12, 10, 9, 9, 10, 11, 9, 10, 13, 10], filas: A }, { nombre: "Resultados", anchos: [8, 36, 10, 7, 12, 13, 13, 12, 15, 12, 8, 19, 17, 17], filas: R }];
  }

  var api = { TIPOS: TIPOS, HORMIGON: HORMIGON, KN: KN, tipo: tipo, lotesDe: lotesDe, calcular: calcular, informe: informe, aceptar: aceptar, s35: s35, leerAmasadas: leerAmasadas, hojas: hojas };
  if (typeof module === "object" && module.exports) module.exports = api;
  else raiz.Lotes = api;
})(this);
