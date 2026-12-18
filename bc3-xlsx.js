(function (raiz) {
  "use strict";

  var ETIQUETA = {
    "precio": "Precio que no cuadra", "sin-precio": "Partida sin precio", "precio-cero": "Precio cero",
    "medicion": "Medición que no cuadra", "medicion-cero": "Medición cero", "formula": "Medición con fórmula",
    "sin-definir": "Código sin definir", "capitulo-vacio": "Capítulo vacío", "raiz": "Total que no coincide",
    "suelto": "Concepto fuera de capítulo", "ciclo": "Descomposición circular", "sin-padre": "Medición sin capítulo",
    "sin-mediciones": "Sin mediciones", "sin-raiz": "Sin concepto raíz", "juego": "Juego de caracteres",
    "cabecera": "Cabecera"
  };
  var ORDEN = ["raiz", "precio", "sin-precio", "precio-cero", "sin-definir", "medicion", "medicion-cero", "capitulo-vacio",
    "formula", "ciclo", "suelto", "sin-padre", "sin-mediciones", "sin-raiz", "juego", "cabecera"];

  function xml(t) {
    return String(t)
      .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f￾￿]|[\ud800-\udbff](?![\udc00-\udfff])|(^|[^\ud800-\udbff])[\udc00-\udfff]/g, "$1")
      .slice(0, 32000)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function col(i) { var s = ""; i++; while (i > 0) { var m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = (i - m - 1) / 26; } return s; }

  function celda(ref, v, estilo) {
    var s = estilo ? ' s="' + estilo + '"' : "";
    if (v === null || v === undefined || v === "") return estilo ? '<c r="' + ref + '"' + s + "/>" : "";
    if (typeof v === "object" && v.num !== undefined) return '<c r="' + ref + '"' + s + "><v>" + v.num + "</v></c>";
    return '<c r="' + ref + '"' + s + ' t="inlineStr"><is><t xml:space="preserve">' + xml(v) + "</t></is></c>";
  }
  function hoja(filas, anchos, extra) {
    var out = ['<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
      '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'];
    out.push('<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>');
    out.push("<cols>" + anchos.map(function (a, i) { return '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + a + '" customWidth="1"/>'; }).join("") + "</cols>");
    out.push("<sheetData>");
    for (var f = 0; f < filas.length; f++) {
      var r = filas[f], celdas = [];
      for (var c = 0; c < r.v.length; c++) celdas.push(celda(col(c) + (f + 1), r.v[c], (r.e && r.e[c]) || 0));
      out.push('<row r="' + (f + 1) + '">' + celdas.join("") + "</row>");
    }
    out.push("</sheetData>");
    if (extra) out.push(extra);
    out.push("</worksheet>");
    return out.join("");
  }

  var ESTILOS = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
    '<numFmts count="2"><numFmt numFmtId="164" formatCode="#,##0.00"/><numFmt numFmtId="165" formatCode="#,##0.000"/></numFmts>' +
    '<fonts count="3"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font>' +
    '<font><b/><sz val="11"/><color rgb="FF9C0006"/><name val="Calibri"/></font></fonts>' +
    '<fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>' +
    '<fill><patternFill patternType="solid"><fgColor rgb="FFFFC7CE"/><bgColor indexed="64"/></patternFill></fill>' +
    '<fill><patternFill patternType="solid"><fgColor rgb="FFF2F2F2"/><bgColor indexed="64"/></patternFill></fill></fills>' +
    '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>' +
    '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
    '<cellXfs count="11">' +
    '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' +
    '<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/>' +
    '<xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>' +
    '<xf numFmtId="165" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>' +
    '<xf numFmtId="164" fontId="1" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1"/>' +
    '<xf numFmtId="0" fontId="0" fillId="2" borderId="0" xfId="0" applyFill="1"/>' +
    '<xf numFmtId="164" fontId="0" fillId="2" borderId="0" xfId="0" applyNumberFormat="1" applyFill="1"/>' +
    '<xf numFmtId="165" fontId="0" fillId="2" borderId="0" xfId="0" applyNumberFormat="1" applyFill="1"/>' +
    '<xf numFmtId="0" fontId="2" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/>' +
    '<xf numFmtId="164" fontId="2" fillId="2" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1"/>' +
    '<xf numFmtId="0" fontId="1" fillId="3" borderId="0" xfId="0" applyFont="1" applyFill="1"/>' +
    '</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';

  function num(d, L) { return d == null ? null : { num: L.plano(d) }; }

  function hojas(r, nombre, L) {
    var porCodigo = {};
    r.avisos.forEach(function (a) {
      if (!a.codigo) return;
      (porCodigo[a.codigo] = porCodigo[a.codigo] || []).push(a.texto);
    });
    var cab = { v: ["Capítulo", "Código", "Ud", "Resumen", "Medición", "Precio", "Importe", "Revisar"], e: [10, 10, 10, 10, 10, 10, 10, 10] };
    var pres = [cab];
    r.filas.forEach(function (f) {
      var malas = porCodigo[f.codigo], partida = f.tipo === "partida";
      var sangria = new Array(f.nivel + 1).join("  ");
      var e = partida ? (malas ? [5, 5, 5, 5, 7, 6, 6, 8] : [0, 0, 0, 0, 3, 2, 2, 0])
        : (malas ? [8, 8, 8, 8, 8, 9, 9, 8] : [1, 1, 1, 1, 1, 4, 4, 1]);
      pres.push({ v: [partida ? f.capitulo : "", f.codigo, f.unidad, sangria + f.resumen, num(f.medicion, L), num(f.precio, L),
        num(f.importe, L), malas ? malas.join(" ") : ""], e: e });
    });
    var filtro = '<autoFilter ref="A1:H' + pres.length + '"/>';

    var lista = r.avisos.slice().sort(function (a, b) { return ORDEN.indexOf(a.tipo) - ORDEN.indexOf(b.tipo); });
    var rev = [{ v: ["Qué revisar", "Código", "Detalle"], e: [10, 10, 10] }];
    if (!lista.length) rev.push({ v: ["Nada que revisar", "", "Los precios, las mediciones y los totales cuadran consigo mismos."] });
    lista.forEach(function (a) { rev.push({ v: [ETIQUETA[a.tipo] || a.tipo, a.codigo, a.texto], e: [5, 5, 5] }); });

    var et = { pem: "Presupuesto de ejecución material", gastos_generales: "Gastos generales", beneficio_industrial: "Beneficio industrial",
      ejecucion_por_contrata: "Presupuesto de ejecución por contrata", iva: "IVA", total: "Total" };
    var res = [{ v: ["Concepto", "Importe"], e: [10, 10] }];
    Object.keys(r.resumen).forEach(function (k) { res.push({ v: [et[k] || k, num(r.resumen[k], L)], e: [k === "pem" || k === "total" ? 1 : 0, k === "pem" || k === "total" ? 4 : 2] }); });
    var nPart = r.filas.filter(function (f) { return f.tipo === "partida"; }).length;
    var nCap = r.filas.filter(function (f) { return f.tipo === "capitulo"; }).length;
    res.push({ v: [""] });
    res.push({ v: ["Capítulos", { num: String(nCap) }] });
    res.push({ v: ["Partidas", { num: String(nPart) }] });
    res.push({ v: ["Avisos para revisar", { num: String(r.avisos.length) }] });
    res.push({ v: ["Archivo", nombre || ""] });
    if (r.cabecera && r.cabecera.programa) res.push({ v: ["Programa que lo generó", r.cabecera.programa] });
    res.push({ v: [""] });
    res.push({ v: ["Revisión automática: recalcula el presupuesto desde el propio BC3 y marca lo que no cuadra, sin corregir nada. La decisión y la firma son del técnico."] });
    res.push({ v: ["Hecho con la herramienta gratuita de www.autonomia-ia.es/bc3-a-excel"] });

    return [
      ["Presupuesto", hoja(pres, [24, 14, 6, 60, 12, 12, 14, 70], filtro)],
      ["Revisar", hoja(rev, [28, 16, 110])],
      ["Resumen", hoja(res, [44, 18])]
    ];
  }

  var TABLA = (function () {
    var t = new Uint32Array(256);
    for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; }
    return t;
  })();
  function crc32(b) { var c = 0xffffffff; for (var i = 0; i < b.length; i++) c = TABLA[(c ^ b[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
  function comprimir(datos) {
    if (typeof CompressionStream === "undefined") return Promise.resolve(null);
    try {
      var flujo = new Blob([datos]).stream().pipeThrough(new CompressionStream("deflate-raw"));
      return new Response(flujo).arrayBuffer().then(function (b) { return new Uint8Array(b); }, function () { return null; });
    } catch (e) { return Promise.resolve(null); }
  }
  function zip(archivos) {
    var enc = new TextEncoder();
    return Promise.all(archivos.map(function (a) {
      var crudo = enc.encode(a[1]);
      return comprimir(crudo).then(function (z) { return { nombre: enc.encode(a[0]), crudo: crudo, z: z, crc: crc32(crudo) }; });
    })).then(function (es) {
      var partes = [], centro = [], pos = 0;
      function cabecera(e, central, off) {
        var metodo = e.z ? 8 : 0, datos = e.z || e.crudo, n = central ? 46 : 30;
        var h = new DataView(new ArrayBuffer(n));
        h.setUint32(0, central ? 0x02014b50 : 0x04034b50, true);
        var o = 4;
        if (central) { h.setUint16(o, 20, true); o += 2; }
        h.setUint16(o, 20, true); h.setUint16(o + 2, 0, true); h.setUint16(o + 4, metodo, true);
        h.setUint16(o + 6, 0, true); h.setUint16(o + 8, 0x5c21, true);
        h.setUint32(o + 10, e.crc, true); h.setUint32(o + 14, datos.length, true); h.setUint32(o + 18, e.crudo.length, true);
        h.setUint16(o + 22, e.nombre.length, true); h.setUint16(o + 24, 0, true);
        if (central) { h.setUint32(42, off, true); }
        return new Uint8Array(h.buffer);
      }
      es.forEach(function (e) {
        var cab = cabecera(e, false, 0), datos = e.z || e.crudo;
        centro.push(cabecera(e, true, pos), e.nombre);
        partes.push(cab, e.nombre, datos);
        pos += cab.length + e.nombre.length + datos.length;
      });
      var tamCentro = centro.reduce(function (s, b) { return s + b.length; }, 0);
      var fin = new DataView(new ArrayBuffer(22));
      fin.setUint32(0, 0x06054b50, true); fin.setUint16(8, es.length, true); fin.setUint16(10, es.length, true);
      fin.setUint32(12, tamCentro, true); fin.setUint32(16, pos, true);
      var todo = partes.concat(centro, [new Uint8Array(fin.buffer)]);
      var total = todo.reduce(function (s, b) { return s + b.length; }, 0), out = new Uint8Array(total), p = 0;
      todo.forEach(function (b) { out.set(b, p); p += b.length; });
      return out;
    });
  }

  function libro(r, nombre, L) {
    L = L || raiz.BC3 || (typeof require === "function" ? require("./bc3-lector.js") : null);
    var hs = hojas(r, nombre, L);
    var tipos = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>' +
      '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
      '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
      hs.map(function (h, i) { return '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'; }).join("") +
      "</Types>";
    var rels = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>';
    var wb = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" ' +
      'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>' +
      hs.map(function (h, i) { return '<sheet name="' + h[0] + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>'; }).join("") +
      '</sheets><definedNames><definedName name="_xlnm._FilterDatabase" localSheetId="0" hidden="1">Presupuesto!$A$1:$H$' +
      (r.filas.length + 1) + "</definedName></definedNames></workbook>";
    var wbRels = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      hs.map(function (h, i) { return '<Relationship Id="rId' + (i + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>'; }).join("") +
      '<Relationship Id="rId' + (hs.length + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>';
    var archivos = [["[Content_Types].xml", tipos], ["_rels/.rels", rels], ["xl/workbook.xml", wb], ["xl/_rels/workbook.xml.rels", wbRels],
      ["xl/styles.xml", ESTILOS]].concat(hs.map(function (h, i) { return ["xl/worksheets/sheet" + (i + 1) + ".xml", h[1]]; }));
    return zip(archivos);
  }

  var api = { libro: libro, ETIQUETA: ETIQUETA, ORDEN: ORDEN };
  if (typeof module === "object" && module.exports) module.exports = api;
  else raiz.BC3Excel = api;
})(this);
