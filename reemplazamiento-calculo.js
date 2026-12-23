(function (raiz) {
  "use strict";
  var C = typeof Calculo === "object" ? Calculo : require("./calculadoras-calculo.js");

  var USOS = {
    residencial: "el uso residencial",
    oficinas: "oficinas",
    comercial: "el uso comercial",
    industrial: "el uso industrial o una explotación económica",
    varios: "varios usos, ponderado por superficie"
  };

  var REVISAR = [
    { re: /beneficio industrial|gastos generales(?!.*promotor)|\bg\.?g\b|\bb\.?i\b/i, texto: "ya va dentro del coste por contrata (artículo 18.3)" },
    { re: /beneficio|margen|ganancia/i, texto: "el artículo 18.4 deja fuera el beneficio del promotor" },
    { re: /financ|intereses|hipotec|pr[eé]stamo|cr[eé]dito|bancari|\baval(es)?\b|comisi[oó]n(es)? de apertura/i, texto: "el artículo 18.4 deja fuera los gastos financieros" },
    { re: /comercializ|publicidad|marketing|\bventas?\b|\bagencias?\b|comisi[oó]n/i, texto: "el artículo 18.4 deja fuera los gastos de comercialización" },
    { re: /\bmobiliario\b|\bmuebles?\b|acopio/i, texto: "el artículo 18.3 deja fuera lo que se desmonta con facilidad, y el 18.5, los acopios y el mobiliario" },
    { re: /\bi\.?v\.?a\b/i, suma: true, texto: "el artículo 18.4 solo admite los impuestos que no se recuperan. Si ese IVA se deduce, quítalo" }
  ];

  function eur(x) { return x > 0 ? C.redondear(x, 2) : 0; }

  function es(x, dec) {
    var v = C.redondear(x, dec), p = Math.abs(v).toFixed(dec).split(".");
    return (v < 0 ? "-" : "") + p[0].replace(/\B(?=(\d{3})+$)/g, ".") + (p[1] ? "," + p[1] : "");
  }
  function corto(x) { return es(x, 2).replace(/,?0+$/, ""); }

  function revisar(concepto) {
    for (var i = 0; i < REVISAR.length; i++) if (REVISAR[i].re.test(concepto || "")) return REVISAR[i];
    return null;
  }

  function vidaMaxima(uso, m2) {
    if (uso !== "varios") return C.VIDA_MAXIMA[uso] ? { anos: C.VIDA_MAXIMA[uso], uso: uso } : null;
    var total = 0, suma = 0, domina = null, claves = Object.keys(C.VIDA_MAXIMA);
    claves.forEach(function (k) { if (m2 && m2[k] > 0) { total += m2[k]; suma += m2[k] * C.VIDA_MAXIMA[k]; } });
    if (!total) return null;
    claves.forEach(function (k) { if (m2[k] > 0 && 3 * m2[k] >= 2 * total - 1e-9) domina = k; });
    return domina ? { anos: C.VIDA_MAXIMA[domina], uso: domina, domina: true } : { anos: suma / total, uso: "varios" };
  }

  function depreciacionFisica(d, valor, avisos) {
    var f = { metodo: d.metodo, edad: d.edad, vida: d.vida };
    if (d.metodo === "nuevo") {
      if (!(d.comoNuevo >= 0)) return "Para el neto falta lo que costaría dejar el edificio como nuevo.";
      f.articulo = "19.2.c";
      f.importe = eur(d.comoNuevo);
      f.tanto = f.importe / valor;
      return f;
    }
    if (d.metodo === "estimada") {
      if (!(d.vida > 0) || !(d.residual >= 0)) return "Para el neto faltan la vida útil total y la residual.";
      if (d.residual > d.vida) return "La vida útil residual no puede ser mayor que la total.";
      f.articulo = "19.2.a";
      f.residual = d.residual;
      f.tanto = (d.vida - d.residual) / d.vida;
      avisos.push("El artículo 19.2.a te pide justificar en el informe cómo has estimado la vida útil total y la residual.");
    } else {
      if (!(d.edad >= 0)) return "Para el neto falta la antigüedad.";
      if (d.edad >= 1000) return "En la antigüedad van los años transcurridos, y parece que has puesto el año de construcción.";
      if (d.metodo === "ross") {
        if (!(d.vida > 0)) return "Para el neto falta la vida útil total.";
        var rh = C.depreciacion({ valor: valor, edad: d.edad, vida: d.vida, estado: d.estado });
        f.articulo = "19.2.a";
        f.estado = rh.estado;
        f.tanto = rh.k;
        avisos.push("La orden no nombra Ross-Heidecke. Entra como estimación tuya por el artículo 19.2.a, que te pide justificarla en el informe.");
      } else {
        var max = vidaMaxima(d.uso, d.usos);
        if (!max) return "Para el neto falta la superficie de cada uso, que da la vida útil máxima.";
        f.articulo = "19.2.b";
        f.maxima = max.anos;
        f.uso = max.uso;
        f.vida = d.vida > 0 ? Math.min(d.vida, max.anos) : max.anos;
        f.tanto = C.depreciacion({ valor: valor, edad: d.edad, vida: f.vida }).lineal;
        if (max.domina) avisos.push("Un uso llega a dos tercios de la superficie: el edificio está destinado a él y manda su máximo, " + max.anos + " años (artículos 4 y 19.2.b).");
        if (d.vida > max.anos + 0.005) avisos.push("En la amortización lineal, la vida útil total no pasa de " + corto(max.anos) + " años para " + USOS[max.uso] + " (artículo 19.2.b). Se calcula con " + corto(max.anos) + ".");
      }
      if (d.edad > f.vida) avisos.push("La antigüedad pasa de la vida útil total. Si hubo una rehabilitación integral, cuenta los años desde ella (artículo 4).");
    }
    f.importe = eur(valor * f.tanto);
    return f;
  }

  function calcular(d) {
    var avisos = [], base = 0, admitidos = 0;
    var r = { valido: false, avisos: avisos, suelo: eur(d.suelo), metodoSuelo: d.metodoSuelo, superficies: [], m2: 0,
              esPem: !!d.esPem, gastos: [], sumaGastos: 0, fisica: null, vrn: null };

    (d.superficies || []).forEach(function (s, i) {
      var nombre = s.concepto || "Superficie " + (i + 1), bien = s.m2 > 0 && s.precio > 0;
      var fila = { concepto: nombre, m2: s.m2, precio: s.precio, importe: bien ? eur(s.m2 * s.precio) : 0 };
      r.superficies.push(fila);
      if (bien) { r.m2 = C.redondear(r.m2 + s.m2, 4); base = eur(base + fila.importe); }
      else if (s.m2 > 0) avisos.push("«" + nombre + "» no suma: le falta el coste por m².");
      else if (s.precio > 0) avisos.push("«" + nombre + "» no suma: le faltan los m².");
    });
    if (!base) {
      avisos.push("Pon los m² y el coste por m² de al menos una superficie.");
      return r;
    }

    r.contrata = base;
    if (r.esPem) {
      r.pem = base;
      r.gg = { pct: d.gg > 0 ? d.gg : 0 };
      r.bi = { pct: d.bi > 0 ? d.bi : 0 };
      r.gg.importe = eur(base * r.gg.pct / 100);
      r.bi.importe = eur(base * r.bi.pct / 100);
      r.contrata = eur(base + r.gg.importe + r.bi.importe);
      if (!r.gg.importe && !r.bi.importe) avisos.push("Faltan los gastos generales y el beneficio industrial del constructor, que el artículo 18.3 suma a la ejecución material.");
    }

    r.gastosSobrePem = r.esPem && !!d.gastosSobrePem;
    r.baseGastos = r.gastosSobrePem ? r.pem : r.contrata;
    (d.gastos || []).forEach(function (g) {
      var fijo = g.importe > 0, pct = g.pct > 0 ? g.pct : 0;
      var importe = fijo ? eur(g.importe) : eur(r.baseGastos * pct / 100);
      var pega = importe ? revisar(g.concepto) : null, suma = !pega || !!pega.suma;
      r.gastos.push({ concepto: g.concepto || "Otro gasto necesario", fijo: fijo, pct: fijo ? importe / r.baseGastos * 100 : pct, importe: importe, suma: suma });
      if (pega) avisos.push("«" + g.concepto + "»" + (suma ? ": " : " no suma: ") + pega.texto + ".");
      if (suma) admitidos = eur(admitidos + importe);
    });
    r.sumaGastos = admitidos;
    r.edificacion = eur(r.contrata + admitidos);
    r.vrb = eur(r.suelo + r.edificacion);
    r.vrbM2 = r.vrb / r.m2;
    r.valido = true;
    if (!r.suelo) avisos.push("Falta el valor del suelo, que el artículo 18.1.a suma al bruto. Lo que ves es solo la edificación con sus gastos.");
    if (!admitidos) avisos.push("Faltan los gastos necesarios, que el artículo 18.1.c suma al bruto.");

    r.funcional = eur(d.funcional);
    var f = depreciacionFisica(d, r.edificacion, avisos);
    if (typeof f === "string") { avisos.push(f); return r; }
    r.fisica = f;
    r.vrn = C.redondear(r.vrb - f.importe - r.funcional, 2);
    r.vrnM2 = r.vrn / r.m2;
    if (f.importe + r.funcional > r.edificacion + 0.005) avisos.push("La depreciación física y la funcional suman más que la edificación, y el neto queda por debajo del suelo. Revísalas.");
    return r;
  }

  function textoFisica(f) {
    var cola = "un " + corto(f.tanto * 100) + " % de la edificación sin el suelo, " + es(f.importe, 2) + " €.";
    if (f.metodo === "nuevo") return "La depreciación física es lo que costaría transformar el edificio en uno nuevo de similares características (artículo 19.2.c): " + es(f.importe, 2) + " €.";
    if (f.metodo === "estimada") return "La depreciación física se calcula con la vida útil total y residual estimadas (artículo 19.2.a): de " + corto(f.vida) + " años de vida útil total quedan " + corto(f.residual) + ", lo que supone " + cola;
    if (f.metodo === "ross") return "La depreciación física se estima con Ross-Heidecke (artículo 19.2.a): " + corto(f.edad) + " años de antigüedad, " + corto(f.vida) + " de vida útil total y estado de conservación " + f.estado.estado + " (" + f.estado.nombre.toLowerCase() + ") suponen " + cola;
    return "La depreciación física se calcula por amortización lineal (artículo 19.2.b): " + corto(f.edad) + " años de antigüedad sobre " + corto(f.vida) + " de vida útil total (máximo para " + USOS[f.uso] + ": " + corto(f.maxima) + ") suponen " + cola;
  }

  function detalleFisica(f) {
    if (f.metodo === "nuevo") return "Coste de dejarlo como nuevo";
    var pct = corto(f.tanto * 100) + " %";
    if (f.metodo === "estimada") return "Quedan " + corto(f.residual) + " de " + corto(f.vida) + " años: " + pct;
    if (f.metodo === "ross") return "Ross-Heidecke, " + corto(f.edad) + " de " + corto(f.vida) + " años y estado " + f.estado.estado + ": " + pct;
    return corto(f.edad) + " de " + corto(f.vida) + " años: " + pct;
  }

  function informe(r) {
    if (!r.valido) return null;
    var filas = [], sobre = r.gastosSobrePem ? " % de la ejecución material" : " % de la contrata";
    var sinSuelo = r.suelo ? "" : ", sin el suelo";
    function fila(concepto, detalle, importe, articulo, total) {
      filas.push({ concepto: concepto, detalle: detalle, importe: importe, articulo: articulo, total: !!total });
    }
    if (r.suelo) fila("Valor del suelo", r.metodoSuelo === "residual" ? "Método residual" : "Comparación", r.suelo, "18.1.a y 18.2");
    r.superficies.forEach(function (s) {
      if (s.importe) fila(s.concepto, es(s.m2, 2) + " m² × " + es(s.precio, 2) + " €/m²", s.importe, "18.3");
    });
    if (r.esPem) {
      fila("Ejecución material", es(r.m2, 2) + " m²", r.pem, "18.3");
      if (r.gg.importe) fila("Gastos generales", corto(r.gg.pct) + " % de la ejecución material", r.gg.importe, "18.3");
      if (r.bi.importe) fila("Beneficio industrial del constructor", corto(r.bi.pct) + " % de la ejecución material", r.bi.importe, "18.3");
    }
    fila("Construcción por contrata", es(r.m2, 2) + " m²", r.contrata, "18.1.b y 18.3", true);
    r.gastos.forEach(function (g) {
      if (g.importe && g.suma) fila(g.concepto, g.fijo ? "Importe fijo" : corto(g.pct) + sobre, g.importe, "18.4");
    });
    fila("Gastos necesarios", corto(r.sumaGastos / r.baseGastos * 100) + sobre, r.sumaGastos, "18.1.c y 18.4", true);
    fila("Valor de reemplazamiento bruto (VRB)" + sinSuelo, es(r.vrbM2, 2) + " €/m²", r.vrb, "18.1", true);

    var parrafos = ["Por el método del coste (artículos 17 a 19 de la Orden ECO/805/2003, de 27 de marzo), el valor de reemplazamiento bruto" +
      (r.suelo ? "" : ", sin contar el suelo,") + " es de " + es(r.vrb, 2) + " €, " + es(r.vrbM2, 2) + " €/m² construido. Es la suma " +
      (r.suelo ? "del valor del suelo, " + es(r.suelo, 2) + " €, obtenido por " + (r.metodoSuelo === "residual" ? "el método residual" : "comparación") + "; " : "") +
      "del coste de construcción por contrata de " + es(r.m2, 2) + " m², " + es(r.contrata, 2) + " €" +
      (r.esPem ? ", con los gastos generales y el beneficio industrial del constructor" : "") +
      "; y de los gastos necesarios, " + es(r.sumaGastos, 2) + " €, sin beneficio del promotor ni gastos financieros o de comercialización (artículo 18.4)."];

    if (r.fisica) {
      fila("Depreciación física", detalleFisica(r.fisica), -r.fisica.importe, r.fisica.articulo);
      if (r.funcional) fila("Depreciación funcional", "Coste de adaptarlo o corregirlo", -r.funcional, "19.4");
      fila("Valor de reemplazamiento neto (VRN)" + sinSuelo, es(r.vrnM2, 2) + " €/m²", r.vrn, "19.1", true);
      parrafos.push(textoFisica(r.fisica) + (r.funcional
        ? " La depreciación funcional, el coste de adaptarlo a su uso o de corregir su diseño u obsolescencia (artículo 19.4), es de " + es(r.funcional, 2) + " €."
        : " No se descuenta depreciación funcional.") +
        " El valor de reemplazamiento neto" + (r.suelo ? "" : ", sin contar el suelo,") + " es de " + es(r.vrn, 2) + " €, " + es(r.vrnM2, 2) + " €/m² construido.");
    }
    parrafos = parrafos.map(function (p) { return p.replace(/(\d) (€|%|m²)/g, "$1\u00a0$2"); });
    return { parrafos: parrafos, filas: filas, html: html(parrafos, filas), texto: texto(parrafos, filas) };
  }

  function escapar(t) {
    return String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function html(parrafos, filas) {
    var borde = "border:1px solid #7f7f7f;padding:3pt 5pt;vertical-align:top;";
    function celda(t, x, derecha, negrita) {
      return "<" + t + (derecha ? ' align="right"' : ' align="left"') + ' style="' + borde + "text-align:" + (derecha ? "right;white-space:nowrap" : "left") +
        (t === "th" ? ";background:#f2f2f2" : "") + '">' + (negrita ? "<b>" + escapar(x) + "</b>" : escapar(x)) + "</" + t + ">";
    }
    return '<div style="font-family:Calibri,Arial,sans-serif;font-size:11pt">' +
      parrafos.map(function (p) { return "<p>" + escapar(p) + "</p>"; }).join("") +
      '<table border="1" cellspacing="0" cellpadding="4" style="border-collapse:collapse;border:1px solid #7f7f7f;font-family:Calibri,Arial,sans-serif;font-size:10pt"><thead><tr>' +
      celda("th", "Concepto") + celda("th", "Cálculo") + celda("th", "Importe (€)", true) + celda("th", "Artículo") + "</tr></thead><tbody>" +
      filas.map(function (f) {
        return "<tr>" + celda("td", f.concepto, false, f.total) + celda("td", f.detalle) + celda("td", es(f.importe, 2), true, f.total) + celda("td", f.articulo) + "</tr>";
      }).join("") + "</tbody></table></div>";
  }

  function texto(parrafos, filas) {
    return parrafos.join("\r\n\r\n") + "\r\n\r\n" + ["Concepto\tCálculo\tImporte (€)\tArtículo"].concat(filas.map(function (f) {
      return [f.concepto, f.detalle, es(f.importe, 2), f.articulo].map(function (x) { return x.replace(/[\t\r\n]+/g, " "); }).join("\t");
    })).join("\r\n") + "\r\n";
  }

  var api = { calcular: calcular, informe: informe, vidaMaxima: vidaMaxima, revisar: revisar, es: es, corto: corto };
  if (typeof module === "object" && module.exports) module.exports = api;
  else raiz.Reemplazamiento = api;
})(this);
