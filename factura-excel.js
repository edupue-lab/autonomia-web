(function (raiz) {
  "use strict";
  var ESTILO = ["normal", "negrita", "euros", "eurosNegrita", "tanto", "cabecera", "titulo", "rellena", "rellenaEuros", "rellenaTanto", "gris", "ajusta"];
  var XF = [[0, 0, 0], [0, 1, 0], [4, 0, 0], [4, 1, 0], [9, 0, 0], [0, 1, 2], [0, 2, 0], [0, 0, 3], [4, 0, 3], [9, 0, 3], [0, 3, 0], [0, 0, 0]];

  function xml(t) {
    return String(t).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function celda(ref, x) {
    if (x === null || x === undefined || x === "") return "";
    if (typeof x !== "object") x = { v: x };
    var s = ESTILO.indexOf(x.s || (typeof x.v === "number" ? "euros" : "normal")), abre = '<c r="' + ref + '" s="' + s + '"';
    if (typeof x.v === "number") return abre + ">" + (x.f ? "<f>" + xml(x.f) + "</f>" : "") + "<v>" + x.v + "</v></c>";
    return x.v ? abre + ' t="inlineStr"><is><t xml:space="preserve">' + xml(x.v) + "</t></is></c>" : abre + "/>";
  }
  function hoja(filas, anchos) {
    var juntas = [];
    var cuerpo = filas.map(function (f, i) {
      var n = i + 1, alto = f.alto ? ' ht="' + f.alto + '" customHeight="1"' : "";
      if (f.junta) juntas.push("A" + n + ":" + "ABCDEFG"[anchos.length - 1] + n);
      return '<row r="' + n + '"' + alto + ">" + (f.celdas || f).map(function (x, k) { return celda("ABCDEFG"[k] + n, x); }).join("") + "</row>";
    }).join("");
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
      '<sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><sheetViews><sheetView showGridLines="0" workbookViewId="0"/></sheetViews><cols>' +
      anchos.map(function (a, i) { return '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + a + '" customWidth="1"/>'; }).join("") +
      "</cols><sheetData>" + cuerpo + "</sheetData>" +
      (juntas.length ? '<mergeCells count="' + juntas.length + '">' + juntas.map(function (j) { return '<mergeCell ref="' + j + '"/>'; }).join("") + "</mergeCells>" : "") +
      '<pageMargins left="0.6" right="0.6" top="0.7" bottom="0.7" header="0.3" footer="0.3"/><pageSetup paperSize="9" fitToHeight="0"/></worksheet>';
  }
  function letra(sz, extra) { return "<font>" + (extra || "") + '<sz val="' + sz + '"/>' + "<name val=\"Calibri\"/></font>"; }
  function relleno(rgb) { return '<fill><patternFill patternType="solid"><fgColor rgb="' + rgb + '"/><bgColor indexed="64"/></patternFill></fill>'; }
  var ESTILOS = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
    '<fonts count="4">' + letra(11) + letra(11, "<b/>") + letra(16, "<b/>") + '<font><sz val="10"/><color rgb="FF595959"/><name val="Calibri"/></font></fonts>' +
    '<fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>' + relleno("FFEDEDED") + relleno("FFFFF2B3") + "</fills>" +
    '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
    '<cellXfs count="' + XF.length + '">' + XF.map(function (x, i) {
      return '<xf numFmtId="' + x[0] + '" fontId="' + x[1] + '" fillId="' + x[2] + '" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1"' +
        (ESTILO[i] === "ajusta" ? ' applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>' : "/>");
    }).join("") + '</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';

  var TABLA = [];
  for (var n = 0; n < 256; n++) { var c = n; for (var b = 0; b < 8; b++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; TABLA[n] = c >>> 0; }
  function crc32(x) { var s = 0xffffffff; for (var i = 0; i < x.length; i++) s = TABLA[(s ^ x[i]) & 0xff] ^ (s >>> 8); return (s ^ 0xffffffff) >>> 0; }

  function zip(archivos) {
    var enc = new TextEncoder(), partes = [], centro = [], pos = 0;
    function cabecera(e, central) {
      var h = new DataView(new ArrayBuffer(central ? 46 : 30)), o = central ? 6 : 4;
      h.setUint32(0, central ? 0x02014b50 : 0x04034b50, true);
      if (central) h.setUint16(4, 20, true);
      h.setUint16(o, 20, true); h.setUint16(o + 2, 0x0800, true); h.setUint16(o + 8, 0x5c21, true);
      h.setUint32(o + 10, crc32(e.datos), true); h.setUint32(o + 14, e.datos.length, true); h.setUint32(o + 18, e.datos.length, true);
      h.setUint16(o + 22, e.nombre.length, true);
      if (central) h.setUint32(42, pos, true);
      return new Uint8Array(h.buffer);
    }
    archivos.forEach(function (a) {
      var e = { nombre: enc.encode(a[0]), datos: enc.encode(a[1]) }, local = cabecera(e, false);
      centro.push(cabecera(e, true), e.nombre);
      partes.push(local, e.nombre, e.datos);
      pos += local.length + e.nombre.length + e.datos.length;
    });
    var fin = new DataView(new ArrayBuffer(22));
    fin.setUint32(0, 0x06054b50, true); fin.setUint16(8, archivos.length, true); fin.setUint16(10, archivos.length, true);
    fin.setUint32(12, centro.reduce(function (s, x) { return s + x.length; }, 0), true); fin.setUint32(16, pos, true);
    var todo = partes.concat(centro, [new Uint8Array(fin.buffer)]);
    var libro = new Uint8Array(todo.reduce(function (s, x) { return s + x.length; }, 0)), p = 0;
    todo.forEach(function (x) { libro.set(x, p); p += x.length; });
    return libro;
  }

  function libro(nombre, filas, anchos) {
    var X = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', P = "http://schemas.openxmlformats.org/package/2006/", O = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
    var T = "application/vnd.openxmlformats-officedocument.spreadsheetml.";
    return zip([
      ["[Content_Types].xml", X + '<Types xmlns="' + P + 'content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
        '<Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="' + T + 'sheet.main+xml"/>' +
        '<Override PartName="/xl/styles.xml" ContentType="' + T + 'styles+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="' + T + 'worksheet+xml"/></Types>'],
      ["_rels/.rels", X + '<Relationships xmlns="' + P + 'relationships"><Relationship Id="rId1" Type="' + O + '/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
      ["xl/workbook.xml", X + '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="' + O + '"><sheets><sheet name="' + xml(nombre) + '" sheetId="1" r:id="rId1"/></sheets></workbook>'],
      ["xl/_rels/workbook.xml.rels", X + '<Relationships xmlns="' + P + 'relationships"><Relationship Id="rId1" Type="' + O + '/worksheet" Target="worksheets/sheet1.xml"/>' +
        '<Relationship Id="rId2" Type="' + O + '/styles" Target="styles.xml"/></Relationships>'],
      ["xl/styles.xml", ESTILOS],
      ["xl/worksheets/sheet1.xml", hoja(filas, anchos)]
    ]);
  }

  function quien() {
    var r = { v: "", s: "rellena" };
    return [
      [{ v: "Quien factura", s: "negrita" }, "", { v: "Cliente", s: "negrita" }, ""],
      ["Nombre o razón social", r, "Nombre o razón social", r], ["NIF", r, "NIF", r], ["Domicilio", r, "Domicilio", r], []
    ];
  }

  function suplidos(r) {
    var F = [[{ v: "FACTURA", s: "titulo" }], ["Número", { v: "", s: "rellena" }, "Fecha", { v: "", s: "rellena" }], []].concat(quien());
    function pon(fila) { F.push(fila); return F.length; }
    function cab(a, b, c, d) { return [a, b, c, d].map(function (t) { return { v: t || " ", s: "cabecera" }; }); }
    pon(cab("Concepto", "Detalle", "", "Importe (€)"));
    var uno = pon(["Honorarios", { v: "", s: "rellena" }, "", { v: r.honorarios, s: "rellenaEuros" }]);
    r.propios.forEach(function (g) {
      pon([g.concepto, g.ivaRecibo ? "Sin su IVA del " + g.ivaRecibo + " %" : "", "", { v: g.neto, s: "rellenaEuros" }]);
    });
    var base = pon([{ v: "Base imponible", s: "negrita" }, "", "", { v: r.base, f: "SUM(D" + uno + ":D" + F.length + ")", s: "eurosNegrita" }]);
    var k = base + 1, iva = pon(["IVA", r.iva ? "" : "Operación exenta: artículo ____ de la Ley 37/1992", { v: r.iva / 100, s: "rellenaTanto" }, { v: r.cuotaIva, f: "ROUND(D" + base + "*C" + k + ",2)" }]);
    k = iva + 1;
    var ret = pon(["Retención del IRPF", "", { v: r.retencion / 100, s: "rellenaTanto" }, { v: r.cuotaRetencion ? -r.cuotaRetencion : 0, f: "-ROUND(D" + base + "*C" + k + ",2)" }]);
    var hon = pon([{ v: "Honorarios, con IVA y retención", s: "negrita" }, "", "", { v: r.cobrar, f: "SUM(D" + base + ":D" + ret + ")", s: "eurosNegrita" }]);
    pon([]);
    pon(cab("Suplidos: pagado en nombre y por cuenta del cliente", "N.º de la factura o recibo", "", "Importe (€)"));
    var primero = F.length + 1;
    (r.suplidos.length ? r.suplidos : [{ concepto: "", importe: 0 }]).forEach(function (g) {
      pon([g.concepto, { v: "", s: "rellena" }, "", { v: g.importe, s: "rellenaEuros" }]);
    });
    var sup = pon([{ v: "Total de suplidos", s: "negrita" }, "Sin IVA: artículo 78.Tres.3.º, Ley 37/1992", "", { v: r.sumaSuplidos, f: "SUM(D" + primero + ":D" + F.length + ")", s: "eurosNegrita" }]);
    pon([]);
    var total = pon([{ v: "Total a pagar", s: "negrita" }, "", "", { v: r.aPagar, f: "D" + hon + "+D" + sup, s: "eurosNegrita" }]);
    var ade = pon(["Adelanto recibido para los gastos", "", "", { v: r.adelanto ? -r.adelanto : 0, s: "rellenaEuros" }]);
    pon([{ v: "Pendiente de pago", s: "negrita" }, "", "", { v: r.pendiente, f: "D" + total + "+D" + ade, s: "eurosNegrita" }]);
    pon([]);
    pon([{ v: "Rellena lo amarillo. El resto se calcula solo. Borra esta línea antes de mandarla.", s: "gris" }]);
    return libro("Factura", F, [48, 40, 24, 26]);
  }

  function rectificativa(r, forma, texto, numero) {
    var sust = forma === "sustitucion", v = { v: "", s: "rellena" };
    var F = [[{ v: "FACTURA RECTIFICATIVA", s: "titulo" }], ["Número, en su propia serie", v, "Fecha", v], []].concat(quien());
    function pon(fila) { F.push(fila); return F.length; }
    pon({ celdas: [{ v: texto, s: "ajusta" }], junta: true, alto: 50 });
    pon([]);
    var n = F.length + 1, c = n + 8;
    function lineas(col) {
      var x = col === "D" ? r.dif : r.despues, k = [["Base imponible", "base", 1], ["IVA", "cuotaIva", 2], ["Total de la factura", "total", 3], ["Retención del IRPF", "cuotaRetencion", 4], ["Total a cobrar o devolver", "cobrar", 5]];
      return k.map(function (q) {
        var s = q[2] % 2 ? "eurosNegrita" : "euros", menos = q[1] === "cuotaRetencion";
        return [q[2] % 2 ? { v: q[0], s: "negrita" } : q[0], "", "", { v: menos ? (x[q[1]] ? -x[q[1]] : 0) : x[q[1]], f: (menos ? "-" : "") + col + (c + q[2]), s: s }];
      });
    }
    pon([sust ? "Importes correctos, que sustituyen a los de antes" : "Diferencia con la factura original", "", "", "Importe (€)"].map(function (t) { return { v: t || " ", s: "cabecera" }; }));
    lineas(sust ? "C" : "D").forEach(pon);
    pon(sust ? ["Importe de la rectificación (base e IVA)", "", { v: r.dif.base, f: "D" + (c + 1) }, { v: r.dif.cuotaIva, f: "D" + (c + 2) }] : []);
    pon([]);
    pon(["De dónde sale", "Factura original" + (numero ? " " + numero : ""), "Como debe quedar", "Diferencia"].map(function (t) { return { v: t, s: "cabecera" }; }));
    var a = r.antes, d = r.despues, dif = r.dif;
    function comparada(nombre, k, s, fB, fC) {
      var m = F.length + 1;
      pon([nombre, { v: a[k], f: fB, s: fB ? s : "rellenaEuros" }, { v: d[k], f: fC, s: fC ? s : "rellenaEuros" }, { v: dif[k], f: "C" + m + "-B" + m, s: s }]);
    }
    var b1 = c + 1, i1 = c + 2, t1 = c + 3, r1 = c + 4, pct = c + 6, cuotaFija = r.m.cambia === "cuota";
    comparada("Base imponible", "base", "euros");
    comparada("IVA", "cuotaIva", "euros", "ROUND(B" + b1 + "*B" + pct + ",2)", cuotaFija ? null : "ROUND(C" + b1 + "*C" + pct + ",2)");
    comparada("Total de la factura", "total", "euros", "B" + b1 + "+B" + i1, "C" + b1 + "+C" + i1);
    comparada("Retención del IRPF", "cuotaRetencion", "euros", "ROUND(B" + b1 + "*B" + (pct + 1) + ",2)", "ROUND(C" + b1 + "*C" + (pct + 1) + ",2)");
    comparada("Total a cobrar", "cobrar", "eurosNegrita", "B" + t1 + "-B" + r1, "C" + t1 + "-C" + r1);
    pon(["Tipo de IVA", { v: a.iva / 100, s: "rellenaTanto" }, cuotaFija ? "" : { v: d.iva / 100, s: "rellenaTanto" }]);
    pon(["Tipo de retención", { v: a.retencion / 100, s: "rellenaTanto" }, { v: d.retencion / 100, s: "rellenaTanto" }]);
    pon([]);
    pon([{ v: "Rellena lo amarillo. Borra esta línea antes de mandarla.", s: "gris" }]);
    return libro("Rectificativa", F, [48, 28, 26, 26]);
  }

  var api = { suplidos: suplidos, rectificativa: rectificativa };
  if (typeof module === "object" && module.exports) module.exports = api;
  else raiz.FacturaExcel = api;
})(this);
