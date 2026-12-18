(function (raiz) {
  "use strict";

  var DIEZ = [1n];
  function p10(k) { while (DIEZ.length <= k) DIEZ.push(DIEZ[DIEZ.length - 1] * 10n); return DIEZ[k]; }
  function D(n, s) { return { n: n, s: s }; }
  var CERO = D(0n, 0), UNO = D(1n, 0);
  function alinear(a, b) {
    if (a.s === b.s) return [a.n, b.n, a.s];
    return a.s > b.s ? [a.n, b.n * p10(a.s - b.s), a.s] : [a.n * p10(b.s - a.s), b.n, b.s];
  }
  function suma(a, b) { var x = alinear(a, b); return D(x[0] + x[1], x[2]); }
  function resta(a, b) { var x = alinear(a, b); return D(x[0] - x[1], x[2]); }
  function cmp(a, b) { var x = alinear(a, b); return x[0] < x[1] ? -1 : x[0] > x[1] ? 1 : 0; }
  function abs(a) { return a.n < 0n ? D(-a.n, a.s) : a; }
  function esCero(a) { return a.n === 0n; }
  function q(a, dec) {
    if (a.s <= dec) return D(a.n * p10(dec - a.s), dec);
    var f = p10(a.s - dec), neg = a.n < 0n, m = neg ? -a.n : a.n;
    var r = (m + f / 2n) / f;
    return D(neg ? -r : r, dec);
  }
  function por(a, b) { var r = D(a.n * b.n, a.s + b.s); return r.s > 24 ? q(r, 24) : r; }
  var CENT = 2, TOL = D(2n, 2), MAX_FILAS = 300000;
  function r2(a) { return q(a, CENT); }
  function difiere(a, b) { return cmp(abs(resta(a, b)), TOL) > 0; }

  var NUMERO = /^([+-]?)(\d*)(?:\.(\d*))?(?:[eE]([+-]?\d{1,3}))?$/;
  function dec(txt) {
    var t = String(txt == null ? "" : txt).trim().replace(/,/g, ".");
    if (!t) return null;
    var m = NUMERO.exec(t);
    if (!m || (!m[2] && !m[3])) return null;
    var ent = m[2] || "", fr = m[3] || "", e = m[4] ? parseInt(m[4], 10) : 0;
    if (Math.abs(e) > 30 || ent.length + fr.length > 60) return null;
    var n = BigInt((ent + fr) || "0"), s = fr.length - e;
    if (m[1] === "-") n = -n;
    return s >= 0 ? D(n, s) : D(n * p10(-s), 0);
  }
  function aNumero(a) { return a == null ? null : Number(plano(a)); }
  function plano(a) {
    var neg = a.n < 0n, t = (neg ? -a.n : a.n).toString();
    while (t.length <= a.s) t = "0" + t;
    return (neg ? "-" : "") + (a.s ? t.slice(0, t.length - a.s) + "." + t.slice(t.length - a.s) : t);
  }
  function texto(a, d) {
    if (a == null) return "";
    var x = q(a, d === undefined ? 2 : d), neg = x.n < 0n, t = (neg ? -x.n : x.n).toString();
    var dd = d === undefined ? 2 : d;
    while (t.length <= dd) t = "0" + t;
    var ent = t.slice(0, t.length - dd), fr = t.slice(t.length - dd);
    ent = ent.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
    return (neg ? "-" : "") + ent + (dd ? "," + fr : "");
  }

  var ALTO = {
    cp850: "ÇüéâäàåçêëèïîìÄÅÉæÆôöòûùÿÖÜø£Ø×ƒáíóúñÑªº¿®¬½¼¡«»░▒▓│┤ÁÂÀ©╣║╗╝¢¥┐└┴┬├─┼ãÃ╚╔╩╦╠═╬¤ðÐÊËÈıÍÎÏ┘┌█▄¦Ì▀ÓßÔÒõÕµþÞÚÛÙýÝ¯´­±‗¾¶§÷¸°¨·¹³²■ ",
    cp437: "ÇüéâäàåçêëèïîìÄÅÉæÆôöòûùÿÖÜ¢£¥₧ƒáíóúñÑªº¿⌐¬½¼¡«»░▒▓│┤╡╢╖╕╣║╗╝╜╛┐└┴┬├─┼╞╟╚╔╩╦╠═╬╧╨╤╥╙╘╒╓╫╪┘┌█▄▌▐▀αßΓπΣσµτΦΘΩδ∞φε∩≡±≥≤⌠⌡÷≈°∙·√ⁿ²■ "
  };
  function deTabla(bytes, alto) {
    var out = [], trozo = [];
    for (var i = 0; i < bytes.length; i++) {
      var b = bytes[i];
      trozo.push(b < 128 ? String.fromCharCode(b) : alto.charAt(b - 128));
      if (trozo.length >= 8192) { out.push(trozo.join("")); trozo = []; }
    }
    out.push(trozo.join(""));
    return out.join("");
  }
  function latin1(bytes) {
    var out = [];
    for (var i = 0; i < bytes.length; i += 8192) out.push(String.fromCharCode.apply(null, bytes.subarray(i, i + 8192)));
    return out.join("");
  }
  function decodificar(bytes, avisos) {
    var cab = latin1(bytes.subarray(0, 600));
    var m = /~V\|[^|]*\|[^|]*\|[^|]*\|[^|]*\|([^|]*)\|/.exec(cab);
    var juego = m ? m[1].trim().toUpperCase() : "";
    var cods = { "ANSI": "windows-1252", "850": "cp850", "437": "cp437", "UTF-8": "utf-8", "UTF8": "utf-8" };
    var cod = cods[juego];
    if (juego && !cod) {
      avisos.push({ tipo: "juego", codigo: "", texto: "El juego de caracteres «" + juego + "» no se reconoce; se lee como Windows-1252 y los acentos pueden salir mal." });
    }
    var prueba = (cod ? [cod] : []).concat(["utf-8", "windows-1252"]);
    for (var i = 0; i < prueba.length; i++) {
      var c = prueba[i];
      if (ALTO[c]) return deTabla(bytes, ALTO[c]);
      try { return new TextDecoder(c, { fatal: c === "utf-8" }).decode(bytes); } catch (e) {   }
    }
    return latin1(bytes);
  }

  function registros(txt) {
    txt = txt.split("\x1a")[0].replace(/\x00/g, "").replace(/[\r\n]+/g, "");
    var trozos = txt.split(/~(?=[A-Za-z]\|)/), out = [];
    for (var i = 1; i < trozos.length; i++) {
      var t = trozos[i];
      if (!t) continue;
      var campos = t.split("|");
      out.push([t.charAt(0).toUpperCase(), [campos[0].slice(1)].concat(campos.slice(1))]);
    }
    return out;
  }
  function k(c) { return c.replace(/#/g, "").trim(); }
  function producto(vals) { var p = UNO; for (var i = 0; i < vals.length; i++) p = por(p, vals[i]); return p; }
  function valores(sub) { var v = []; for (var i = 2; i < 6; i++) { var x = dec(sub[i]); if (x) v.push(x); } return v; }
  function seis(sub) { sub = sub.slice(0, 6); while (sub.length < 6) sub.push(""); return sub; }

  function totalMedicion(lineas) {
    var base = CERO, parcial = CERO, notas = [];
    for (var i = 0; i < lineas.length; i++) {
      var sub = seis(lineas[i]), tipo = sub[0].trim();
      if (tipo === "1" || tipo === "2") {
        var vals = valores(sub);
        if (vals.length) {
          var p = producto(vals);
          if (tipo === "1") parcial = por(parcial, p);
          else { parcial = por(suma(base, parcial), p); base = CERO; }
        }
        base = suma(base, parcial); parcial = CERO;
        continue;
      }
      if (tipo === "3") { notas.push("línea con fórmula «" + sub[1].trim() + "»"); continue; }
      var v = valores(sub);
      if (v.length) parcial = suma(parcial, producto(v));
    }
    return [suma(base, parcial), notas];
  }

  function leer(bytes, opciones) {
    opciones = opciones || {};
    var avisos = [];
    function aviso(tipo, codigo, t) { avisos.push({ tipo: tipo, codigo: codigo, texto: t }); }
    var regs = registros(decodificar(bytes, avisos));
    if (!regs.some(function (r) { return r[0] === "V"; })) {
      aviso("cabecera", "", "El archivo no trae el registro ~V de cabecera: puede que no sea un BC3 completo.");
    }
    var cab = {}, conceptos = new Map(), hijos = new Map(), mediciones = new Map(), sinPadre = [], textos = {};
    var raizC = null, decImporte = null, decCantidad = null, porcentajes = {};
    regs.forEach(function (r) {
      var tipo = r[0], f = r[1];
      if (tipo === "V") {
        cab = { programa: f[3] || "", version: f[2] || "", cabecera: f[4] || "" };
      } else if (tipo === "C" && f.length >= 4) {
        var cod = f[1].split("\\")[0].trim(), kk = k(cod);
        conceptos.set(kk, { codigo: kk, es_capitulo: /#$/.test(cod) && !/##$/.test(cod), es_raiz: /##$/.test(cod),
          unidad: f[2].trim(), resumen: f[3].trim(), precio_escrito: f.length > 4 ? dec(f[4].split("\\")[0]) : null,
          tipo: f.length > 6 ? f[6].trim() : "" });
        if (/##$/.test(cod) && raizC === null) raizC = kk;
      } else if (tipo === "D" && f.length >= 3) {
        var padre = k(f[1]), partes = f[2].split("\\");
        if (!hijos.has(padre)) hijos.set(padre, []);
        var lista = hijos.get(padre);
        for (var i = 0; i < partes.length - 2; i += 3) {
          var h = k(partes[i]);
          if (!h) continue;
          var fac = dec(partes[i + 1]), ren = dec(partes[i + 2]);
          lista.push([h, fac === null ? UNO : fac, ren === null ? CERO : ren]);
        }
      } else if (tipo === "M" && f.length >= 4) {
        var ruta = f[1].split("\\").filter(function (x) { return x.trim(); }).map(k);
        if (!ruta.length) return;
        var resto = f.length > 4 ? f[4].split("\\") : [], lineas = [];
        for (var j = 0; j < resto.length - 5; j += 6) lineas.push(resto.slice(j, j + 6));
        var med = { total: dec(f[3]), lineas: lineas };
        if (ruta.length === 1) sinPadre.push([ruta[0], med]);
        else mediciones.set(ruta[ruta.length - 2] + "\u0000" + ruta[ruta.length - 1], med);
      } else if (tipo === "K") {
        var dk = f.length > 1 ? f[1].split("\\") : [];
        if (dk.length > 4 && /^\d+$/.test(dk[4].trim())) decImporte = Math.min(parseInt(dk[4], 10), 12);
        if (dk.length > 3 && /^\d+$/.test(dk[3].trim())) decCantidad = Math.min(parseInt(dk[3], 10), 12);
        var pct = f.length > 2 ? f[2].split("\\") : [];
        if (pct.length >= 5) porcentajes = { gg: (pct[1] || "").trim(), bi: (pct[2] || "").trim(), iva: (pct[4] || "").trim() };
      } else if (tipo === "T" && f.length >= 3) {
        textos[k(f[1])] = f[2].trim();
      }
    });

    var colgados = new Set(), padresDe = new Map();
    hijos.forEach(function (hs, p) {
      hs.forEach(function (x) {
        colgados.add(x[0]);
        if (!padresDe.has(x[0])) padresDe.set(x[0], []);
        padresDe.get(x[0]).push(p);
      });
    });
    sinPadre.forEach(function (x) {
      var ps = padresDe.get(x[0]) || [];
      if (ps.length === 1) mediciones.set(ps[0] + "\u0000" + x[0], x[1]);
      else aviso("sin-padre", x[0], "La medición de " + x[0] + " no dice de qué capítulo es y tiene " + ps.length + " posibles: no se asigna.");
    });
    if (raizC === null) {
      conceptos.forEach(function (c, kk) { if (raizC === null && c.es_capitulo && !colgados.has(kk)) raizC = kk; });
    }
    if (raizC === null && conceptos.size) aviso("sin-raiz", "", "No se encuentra el concepto raíz (el código acabado en ##).");

    mediciones.forEach(function (m, clave) {
      var ph = clave.split("\u0000"), r = totalMedicion(m.lineas);
      m.recalculado = r[0];
      r[1].forEach(function (n) { aviso("formula", ph[1], "Medición de " + ph[1] + " en " + ph[0] + ": " + n + "; no se recalcula, se toma el total escrito."); });
      if (m.total !== null && !r[1].length && difiere(r[0], m.total)) {
        aviso("medicion", ph[1], "Medición de " + ph[1] + " en " + ph[0] + ": el total escrito es " + texto(m.total, 3) +
          " y sus líneas suman " + texto(r[0], 3) + ".");
      }
    });

    var memo = new Map(), enCurso = new Set(), filas = [], yaAvisado = new Set();
    function cant(fac, ren, enCapitulo) {
      var c = por(fac, ren);
      return enCapitulo && decCantidad !== null ? q(c, decCantidad) : c;
    }
    function precio(kk) {
      if (memo.has(kk)) return memo.get(kk);
      var c = conceptos.get(kk);
      if (!c) return CERO;
      if (enCurso.has(kk)) { aviso("ciclo", kk, "Hay un ciclo en la descomposición de " + kk + ": un concepto acaba llevándose a sí mismo."); return CERO; }
      enCurso.add(kk);
      var hs = hijos.get(kk) || [];
      if (!hs.length) {
        var p = c.precio_escrito;
        if (p === null && !yaAvisado.has(kk) && !c.es_capitulo && !c.es_raiz) {
          aviso("sin-precio", kk, "El concepto " + kk + " (" + c.resumen.slice(0, 40) + ") no tiene precio ni descomposición.");
          yaAvisado.add(kk);
        }
        memo.set(kk, p !== null ? p : CERO);
      } else {
        var tot = CERO, sumaCap = c.es_capitulo || c.es_raiz;
        for (var i = 0; i < hs.length; i++) {
          var h = hs[i][0], fac = hs[i][1], ren = hs[i][2], linea;
          if (!conceptos.has(h)) {
            if (!yaAvisado.has(kk + "\u0000" + h)) {
              aviso("sin-definir", kk, kk + " lleva el código " + h + ", que no está definido en el archivo.");
              yaAvisado.add(kk + "\u0000" + h);
            }
            continue;
          }
          if (conceptos.get(h).tipo === "%" || h.charAt(0) === "%") linea = por(tot, ren);
          else linea = por(precio(h), cant(fac, ren, sumaCap));
          if (sumaCap) tot = suma(tot, r2(linea));
          else if (decImporte !== null) tot = suma(tot, q(linea, decImporte));
          else tot = suma(tot, linea);
        }
        if (!sumaCap) tot = r2(tot);
        memo.set(kk, tot);
        var esc = c.precio_escrito;
        if (esc !== null && !c.es_capitulo && !c.es_raiz && difiere(esc, tot)) {
          aviso("precio", kk, "El precio escrito de " + kk + " es " + texto(esc) + " y la suma de lo que lleva da " + texto(tot) + ".");
        }
      }
      enCurso.delete(kk);
      return memo.get(kk);
    }

    function entrar(kk, nivel, capitulo, pila) {
      var c = conceptos.get(kk), hs = hijos.get(kk) || [];
      if (filas.length >= MAX_FILAS) throw new Error("demasiadas-filas");
      filas.push({ nivel: nivel, codigo: kk, unidad: c.unidad, resumen: c.resumen, medicion: null, precio: null,
        importe: precio(kk), capitulo: capitulo, tipo: c.es_raiz ? "raiz" : "capitulo" });
      if (c.es_capitulo && !hs.length) aviso("capitulo-vacio", kk, "El capítulo " + kk + " (" + c.resumen.slice(0, 40) + ") está vacío: no tiene partidas.");
      pila.push({ kk: kk, nivel: nivel, cap: c.es_capitulo ? c.resumen : capitulo, hs: hs, i: 0 });
    }
    function arbol(inicio) {
      var pila = [], camino = new Set([inicio]);
      entrar(inicio, 0, "", pila);
      while (pila.length) {
        var fr = pila[pila.length - 1];
        if (fr.i >= fr.hs.length) { camino.delete(fr.kk); pila.pop(); continue; }
        var h = fr.hs[fr.i][0], fac = fr.hs[fr.i][1], ren = fr.hs[fr.i][2], hc = conceptos.get(h);
        fr.i++;
        if (!hc) continue;
        if (hc.es_raiz || hc.es_capitulo) {
          if (camino.has(h)) { aviso("ciclo", h, "El capítulo " + h + " se contiene a sí mismo."); continue; }
          camino.add(h);
          entrar(h, fr.nivel + 1, fr.cap, pila);
          continue;
        }
        var cn = cant(fac, ren, true), med = mediciones.get(fr.kk + "\u0000" + h);
        if (med && med.total !== null && difiere(med.total, ren)) {
          aviso("medicion", h, h + " en " + fr.kk + ": la medición escrita es " + texto(med.total, 3) +
            " y el rendimiento de la descomposición es " + texto(ren, 3) + ".");
        }
        var p = precio(h);
        if (esCero(ren)) ceros.push([h, "La partida " + h + " (" + hc.resumen.slice(0, 40) + ") tiene medición cero en " + fr.kk + "."]);
        else if (esCero(p) && (hc.precio_escrito !== null || hijos.has(h))) aviso("precio-cero", h, "La partida " + h + " (" + hc.resumen.slice(0, 40) + ") tiene precio cero.");
        if (filas.length >= MAX_FILAS) throw new Error("demasiadas-filas");
        filas.push({ nivel: fr.nivel + 1, codigo: h, unidad: hc.unidad, resumen: hc.resumen, medicion: cn, precio: p,
          importe: r2(por(p, cn)), capitulo: fr.cap, tipo: "partida" });
      }
    }
    var ceros = [];
    if (raizC !== null) arbol(raizC);
    var nPartidas = filas.filter(function (f) { return f.tipo === "partida"; }).length;
    if (nPartidas && ceros.length === nPartidas) {
      aviso("sin-mediciones", "", "Ninguna partida tiene medición: parece una base de precios y no un presupuesto, así que el total sale a cero.");
    } else {
      ceros.forEach(function (c) { aviso("medicion-cero", c[0], c[1]); });
    }
    conceptos.forEach(function (c, kk) {
      if (!c.es_raiz && !colgados.has(kk) && ["1", "2", "3", "%"].indexOf(c.tipo) < 0 && kk.charAt(0) !== "%") {
        aviso("suelto", kk, "El concepto " + kk + " (" + c.resumen.slice(0, 40) + ") no cuelga de ningún capítulo.");
      }
    });

    var pem = raizC !== null && memo.has(raizC) ? memo.get(raizC) : CERO;
    var resumen = { pem: q(pem, 2) };
    var gg = dec(opciones.gg), bi = dec(opciones.bi), iva = dec(opciones.iva);
    if (gg || bi || iva) {
      var g = r2(divCien(por(pem, gg || CERO))), b = r2(divCien(por(pem, bi || CERO)));
      var contrata = suma(suma(r2(pem), g), b), i = r2(divCien(por(contrata, iva || CERO)));
      resumen.gastos_generales = g; resumen.beneficio_industrial = b; resumen.ejecucion_por_contrata = contrata;
      resumen.iva = i; resumen.total = suma(contrata, i);
    }
    var escRaiz = raizC !== null ? conceptos.get(raizC).precio_escrito : null;
    if (escRaiz !== null && !esCero(escRaiz) && difiere(escRaiz, pem)) {
      aviso("raiz", raizC, "El total escrito en la raíz es " + texto(escRaiz) + " y los capítulos suman " + texto(pem) + ".");
    }
    filas.forEach(function (f) {
      if (f.medicion !== null) f.medicion = q(f.medicion, 3);
      if (f.precio !== null) f.precio = q(f.precio, 2);
      f.importe = q(f.importe, 2);
    });
    return { cabecera: cab, raiz: raizC, filas: filas, resumen: resumen, avisos: avisos, textos: textos,
      n_conceptos: conceptos.size, porcentajes_del_fichero: porcentajes };
  }
  function divCien(a) { return D(a.n, a.s + 2); }

  var api = { leer: leer, dec: dec, texto: texto, plano: plano, aNumero: aNumero };
  if (typeof module === "object" && module.exports) module.exports = api;
  else raiz.BC3 = api;
})(this);
