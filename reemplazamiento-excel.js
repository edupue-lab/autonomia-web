(function (raiz) {
  "use strict";
  var PIE = "Hecho con la calculadora gratuita de www.autonomia-ia.es/calculadora-valor-reemplazamiento";
  var NORMAL = 0, NEGRITA = 1, EUROS = 2, EUROS_NEGRITA = 3, TANTO = 4, CABECERA = 5;

  function filas(r) {
    var F = [{ a: "Concepto", b: "Cantidad o %", c: "Precio o base (€)", d: "Importe (€)", e: "Artículo", cabecera: true }];
    function fila(a, b, c, d, e, total) { F.push({ a: a, b: b, c: c, d: d, e: e || "", total: !!total }); return F.length; }
    function sigue() { return F.length + 1; }
    function porPorcentaje(a, pct, base, celdaBase, importe, articulo) {
      var k = sigue();
      return fila(a, { v: pct / 100, tanto: true }, { v: base, f: celdaBase }, { v: importe, f: "ROUND(B" + k + "*C" + k + ",2)" }, articulo);
    }
    var sinSuelo = r.suelo ? "" : ", sin el suelo";

    var suelo = r.suelo ? fila("Valor del suelo", null, null, { v: r.suelo }, "18.1.a y 18.2") : 0;
    var primera = sigue();
    r.superficies.forEach(function (s) {
      var k = sigue();
      if (s.importe) fila(s.concepto + " (m²)", { v: s.m2 }, { v: s.precio }, { v: s.importe, f: "ROUND(B" + k + "*C" + k + ",2)" }, "18.3");
    });
    var ultima = F.length, sumaM2 = { v: r.m2, f: "SUM(B" + primera + ":B" + ultima + ")" }, suma = "SUM(D" + primera + ":D" + ultima + ")";
    var base, contrata;
    if (r.esPem) {
      base = fila("Ejecución material", sumaM2, null, { v: r.pem, f: suma }, "18.3");
      porPorcentaje("Gastos generales", r.gg.pct, r.pem, "D" + base, r.gg.importe, "18.3");
      porPorcentaje("Beneficio industrial del constructor", r.bi.pct, r.pem, "D" + base, r.bi.importe, "18.3");
      contrata = fila("Construcción por contrata", { v: r.m2, f: "B" + base }, null, { v: r.contrata, f: "SUM(D" + base + ":D" + F.length + ")" }, "18.1.b y 18.3", true);
      if (!r.gastosSobrePem) base = contrata;
    } else {
      base = contrata = fila("Construcción por contrata", sumaM2, null, { v: r.contrata, f: suma }, "18.1.b y 18.3", true);
    }

    primera = sigue();
    r.gastos.forEach(function (g) {
      if (!g.importe || !g.suma) return;
      if (g.fijo) fila(g.concepto, null, null, { v: g.importe }, "18.4");
      else porPorcentaje(g.concepto, g.pct, r.baseGastos, "D" + base, g.importe, "18.4");
    });
    var gastos = fila("Gastos necesarios", null, null, F.length >= primera ? { v: r.sumaGastos, f: "SUM(D" + primera + ":D" + F.length + ")" } : { v: 0 }, "18.1.c y 18.4", true);
    var edificacion = "D" + contrata + "+D" + gastos;
    var vrb = fila("Valor de reemplazamiento bruto (VRB)" + sinSuelo, null, null, { v: r.vrb, f: (suelo ? "D" + suelo + "+" : "") + edificacion }, "18.1", true);
    fila("Bruto por m² construido", null, null, { v: r.vrbM2, f: "D" + vrb + "/B" + contrata });

    if (r.fisica) {
      var f = r.fisica, fisica, tanto;
      if (f.metodo === "nuevo") {
        fisica = fila("Depreciación física: coste de dejarlo como nuevo", null, null, { v: -f.importe }, f.articulo);
      } else {
        if (f.metodo === "estimada") {
          var residual = fila("Vida útil residual estimada (años)", { v: f.residual }), total = fila("Vida útil total estimada (años)", { v: f.vida });
          tanto = "(B" + total + "-B" + residual + ")/B" + total;
        } else {
          var edad = fila("Antigüedad (años)", { v: f.edad }), vida = fila("Vida útil total (años)", { v: f.vida });
          tanto = "MIN(B" + edad + "/B" + vida + ",1)";
          if (f.metodo === "ross") {
            var estado = fila("Coeficiente de Heidecke, estado " + f.estado.estado, { v: f.estado.c / 100, tanto: true });
            tanto = "1-(1-(" + tanto + "+" + tanto + "^2)/2)*(1-B" + estado + ")";
          }
        }
        var k = sigue();
        fisica = fila("Depreciación física", { v: f.tanto, f: tanto, tanto: true }, { v: r.edificacion, f: edificacion }, { v: -f.importe, f: "-ROUND(B" + k + "*C" + k + ",2)" }, f.articulo);
      }
      var funcional = fila("Depreciación funcional", null, null, { v: -r.funcional }, "19.4");
      var vrn = fila("Valor de reemplazamiento neto (VRN)" + sinSuelo, null, null, { v: r.vrn, f: "D" + vrb + "+D" + fisica + "+D" + funcional }, "19.1", true);
      fila("Neto por m² construido", null, null, { v: r.vrnM2, f: "D" + vrn + "/B" + contrata });
    }
    fila("");
    fila("Artículos de la Orden ECO/805/2003, de 27 de marzo.");
    fila(PIE);
    return F;
  }

  function xml(t) {
    return String(t).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function celda(ref, x, estilo) {
    if (x === null || x === undefined || x === "") return "";
    if (typeof x === "object") return '<c r="' + ref + '" s="' + estilo + '">' + (x.f ? "<f>" + xml(x.f) + "</f>" : "") + "<v>" + (x.v || 0) + "</v></c>";
    return '<c r="' + ref + '" s="' + estilo + '" t="inlineStr"><is><t xml:space="preserve">' + xml(x) + "</t></is></c>";
  }

  function hoja(F) {
    var NS = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="' + NS + '"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr>' +
      "<cols>" + [54, 15, 18, 17, 17].map(function (a, i) { return '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + a + '" customWidth="1"/>'; }).join("") + "</cols><sheetData>" +
      F.map(function (f, i) {
        var n = i + 1, t = f.cabecera ? CABECERA : f.total ? NEGRITA : NORMAL, e = f.cabecera ? CABECERA : f.total ? EUROS_NEGRITA : EUROS;
        return '<row r="' + n + '">' + celda("A" + n, f.a, t) + celda("B" + n, f.b, f.b && f.b.tanto ? TANTO : e) + celda("C" + n, f.c, e) +
          celda("D" + n, f.d, e) + celda("E" + n, f.e, t) + "</row>";
      }).join("") + '</sheetData><pageSetup paperSize="9" fitToHeight="0"/></worksheet>';
  }

  var ESTILOS = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
    '<fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts>' +
    '<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>' +
    '<fill><patternFill patternType="solid"><fgColor rgb="FFF2F2F2"/><bgColor indexed="64"/></patternFill></fill></fills>' +
    '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>' +
    '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="6">' +
    '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' +
    '<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/>' +
    '<xf numFmtId="4" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>' +
    '<xf numFmtId="4" fontId="1" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1"/>' +
    '<xf numFmtId="10" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>' +
    '<xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/>' +
    '</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';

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

  function libro(r) {
    var X = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', P = "http://schemas.openxmlformats.org/package/2006/", O = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
    var T = "application/vnd.openxmlformats-officedocument.spreadsheetml.";
    return zip([
      ["[Content_Types].xml", X + '<Types xmlns="' + P + 'content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
        '<Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="' + T + 'sheet.main+xml"/>' +
        '<Override PartName="/xl/styles.xml" ContentType="' + T + 'styles+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="' + T + 'worksheet+xml"/></Types>'],
      ["_rels/.rels", X + '<Relationships xmlns="' + P + 'relationships"><Relationship Id="rId1" Type="' + O + '/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
      ["xl/workbook.xml", X + '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="' + O + '"><sheets><sheet name="Reemplazamiento" sheetId="1" r:id="rId1"/></sheets></workbook>'],
      ["xl/_rels/workbook.xml.rels", X + '<Relationships xmlns="' + P + 'relationships"><Relationship Id="rId1" Type="' + O + '/worksheet" Target="worksheets/sheet1.xml"/>' +
        '<Relationship Id="rId2" Type="' + O + '/styles" Target="styles.xml"/></Relationships>'],
      ["xl/styles.xml", ESTILOS],
      ["xl/worksheets/sheet1.xml", hoja(filas(r))]
    ]);
  }

  var api = { libro: libro, filas: filas };
  if (typeof module === "object" && module.exports) module.exports = api;
  else raiz.ReemplazamientoExcel = api;
})(this);
