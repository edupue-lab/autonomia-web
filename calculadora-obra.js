(function (raiz) {
  "use strict";

  function redondear(x, dec) { var k = Math.pow(10, dec); return Math.round((x + Number.EPSILON * Math.max(1, Math.abs(x))) * k) / k; }

  function numero(texto) {
    var t = String(texto === undefined || texto === null ? "" : texto).replace(/[\s\u00a0€%]/g, "");
    if (!t) return NaN;
    var coma = t.lastIndexOf(","), punto = t.lastIndexOf(".");
    if (coma >= 0 && punto >= 0) t = punto > coma ? t.replace(/,/g, "") : t.replace(/\./g, "").replace(",", ".");
    else if (coma >= 0) t = t.replace(",", ".");
    else if (/^[1-9]\d{0,2}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, "");
    return /^\d*\.?\d+$/.test(t) ? parseFloat(t) : NaN;
  }

  function es(x, dec) {
    var p = redondear(x, dec).toFixed(dec).split(".");
    return p[0].replace(/\B(?=(\d{3})+$)/g, ".") + (p[1] ? "," + p[1] : "");
  }
  function corto(x, dec) { return es(x, dec === undefined ? 4 : dec).replace(/(,\d*?)0+$/, "$1").replace(/,$/, ""); }

  function limpio(t) { return String(t).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, ""); }
  function escapar(t) { return limpio(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }

  function html(bloques) {
    return '<div style="font-family:Calibri,Arial,sans-serif;font-size:11pt">' + bloques.map(function (b) {
      if (b.h) return "<h3>" + escapar(b.h) + "</h3>";
      if (b.p) return "<p>" + escapar(b.p) + "</p>";
      var t = b.tabla, borde = "border:1px solid #808080;padding:3px 6px;";
      function celdas(fila, et, negrita) {
        return "<tr>" + fila.map(function (x, i) {
          return "<" + et + ' style="' + borde + (t.num.indexOf(i) >= 0 ? "text-align:right" : "text-align:left") + (negrita ? ";font-weight:bold" : "") + '">' + escapar(x) + "</" + et + ">";
        }).join("") + "</tr>";
      }
      return '<table style="border-collapse:collapse;font-size:10pt">' + celdas(t.cab, "th", true) +
        t.filas.map(function (f, i) { return celdas(f, "td", t.total && i === t.filas.length - 1); }).join("") + "</table>";
    }).join("") + "</div>";
  }
  function texto(bloques) {
    return bloques.map(function (b) {
      return limpio(b.h || b.p || [b.tabla.cab].concat(b.tabla.filas).map(function (f) { return f.join("\t"); }).join("\r\n"));
    }).join("\r\n\r\n");
  }

  var E = { normal: 0, negrita: 1, dos: 2, dosNegrita: 3, tanto: 4, cabecera: 5, entrada: 6, entero: 7, enteroNegrita: 8, cuatro: 9, ajustado: 10, fecha: 11 };
  var ESTILOS = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
    '<numFmts count="1"><numFmt numFmtId="164" formatCode="0.0000"/></numFmts>' +
    '<fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts>' +
    '<fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>' +
    '<fill><patternFill patternType="solid"><fgColor rgb="FFF2F2F2"/><bgColor indexed="64"/></patternFill></fill>' +
    '<fill><patternFill patternType="solid"><fgColor rgb="FFFFF7D6"/><bgColor indexed="64"/></patternFill></fill></fills>' +
    '<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border>' +
    '<border><left/><right/><top/><bottom style="thin"><color rgb="FFBFBFBF"/></bottom><diagonal/></border></borders>' +
    '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="12">' +
    [[0, 0, 0], [0, 1, 0], [4, 0, 0], [4, 1, 0], [10, 0, 0], [0, 1, 2, 1], [4, 0, 3], [3, 0, 0], [3, 1, 0], [164, 0, 0], [0, 0, 0, 1], [14, 0, 3]].map(function (x) {
      return '<xf numFmtId="' + x[0] + '" fontId="' + x[1] + '" fillId="' + x[2] + '" borderId="' + (x[2] === 3 ? 1 : 0) + '" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1"' +
        (x[3] ? ' applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>' : "/>");
    }).join("") + '</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';

  function letra(i) { return i < 26 ? String.fromCharCode(65 + i) : letra(Math.floor(i / 26) - 1) + letra(i % 26); }
  function celda(ref, x) {
    if (x === null || x === undefined || x === "") return "";
    if (typeof x === "number") x = { v: x, e: "dos" };
    if (typeof x === "string") x = { t: x };
    var s = ' s="' + (E[x.e] || 0) + '"', f = x.f ? "<f>" + escapar(x.f) + "</f>" : "";
    if (x.f && x.t !== undefined) return '<c r="' + ref + '"' + s + ' t="str">' + f + "<v>" + escapar(x.t) + "</v></c>";
    if (x.t !== undefined) return '<c r="' + ref + '"' + s + ' t="inlineStr"><is><t xml:space="preserve">' + escapar(x.t) + "</t></is></c>";
    return '<c r="' + ref + '"' + s + ">" + f + (x.v === undefined || x.v === null ? "" : "<v>" + x.v + "</v>") + "</c>";
  }
  function hoja(h) {
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
      '<sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><cols>' + h.anchos.map(function (a, i) {
        return '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + a + '" customWidth="1"/>';
      }).join("") + "</cols><sheetData>" + h.filas.map(function (f, i) {
        return '<row r="' + (i + 1) + '">' + f.map(function (x, j) { return celda(letra(j) + (i + 1), x); }).join("") + "</row>";
      }).join("") + '</sheetData><pageSetup paperSize="9" orientation="landscape" fitToHeight="0"/></worksheet>';
  }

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

  function xlsx(hojas) {
    var X = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', P = "http://schemas.openxmlformats.org/package/2006/", O = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
    var T = "application/vnd.openxmlformats-officedocument.spreadsheetml.", ultimo = hojas.length + 1;
    return zip([
      ["[Content_Types].xml", X + '<Types xmlns="' + P + 'content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
        '<Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="' + T + 'sheet.main+xml"/>' +
        '<Override PartName="/xl/styles.xml" ContentType="' + T + 'styles+xml"/>' + hojas.map(function (h, i) {
          return '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="' + T + 'worksheet+xml"/>';
        }).join("") + "</Types>"],
      ["_rels/.rels", X + '<Relationships xmlns="' + P + 'relationships"><Relationship Id="rId1" Type="' + O + '/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
      ["xl/workbook.xml", X + '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="' + O + '"><sheets>' + hojas.map(function (h, i) {
        return '<sheet name="' + escapar(h.nombre) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>';
      }).join("") + '</sheets><calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>'],
      ["xl/_rels/workbook.xml.rels", X + '<Relationships xmlns="' + P + 'relationships">' + hojas.map(function (h, i) {
        return '<Relationship Id="rId' + (i + 1) + '" Type="' + O + '/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>';
      }).join("") + '<Relationship Id="rId' + ultimo + '" Type="' + O + '/styles" Target="styles.xml"/></Relationships>'],
      ["xl/styles.xml", ESTILOS]
    ].concat(hojas.map(function (h, i) { return ["xl/worksheets/sheet" + (i + 1) + ".xml", hoja(h)]; })));
  }

  function elemento(etiqueta, texto, clase) {
    var el = document.createElement(etiqueta);
    if (texto !== undefined && texto !== null) el.textContent = texto;
    if (clase) el.className = clase;
    return el;
  }
  function llenar(caja, hijos) { caja.textContent = ""; hijos.forEach(function (h) { caja.appendChild(h); }); }

  function pintar(caja, bloques) {
    llenar(caja, bloques.map(function (b) {
      if (b.h) return elemento("h3", b.h);
      if (b.p) return elemento("p", b.p);
      var t = b.tabla, marco = elemento("div", null, "cc-tabla-marco"), tabla = elemento("table", null, "cc-tabla to-salida");
      marco.tabIndex = 0;
      marco.setAttribute("role", "region");
      marco.setAttribute("aria-label", t.nombre);
      function fila(f, et, clase) {
        var tr = elemento("tr", null, clase);
        f.forEach(function (x, i) {
          var td = elemento(et, x, t.num.indexOf(i) >= 0 ? "cc-num" : "");
          if (et === "th") td.scope = "col"; else td.setAttribute("data-et", t.cab[i]);
          tr.appendChild(td);
        });
        return tr;
      }
      var cabeza = elemento("thead"), cuerpo = elemento("tbody");
      cabeza.appendChild(fila(t.cab, "th", ""));
      t.filas.forEach(function (f, i) { cuerpo.appendChild(fila(f, "td", t.total && i === t.filas.length - 1 ? "to-total" : "")); });
      tabla.appendChild(cabeza);
      tabla.appendChild(cuerpo);
      marco.appendChild(tabla);
      return marco;
    }));
  }

  function copiar(bloques, decir) {
    var h = html(bloques), t = texto(bloques), hecho = "Copiado. Pégalo en Word con Ctrl+V: van el texto y las tablas.";
    function alEstiloAntiguo() {
      var puesto = false;
      function alCopiar(e) {
        e.clipboardData.setData("text/html", h);
        e.clipboardData.setData("text/plain", t);
        e.preventDefault();
        puesto = true;
      }
      document.addEventListener("copy", alCopiar);
      try { document.execCommand("copy"); } catch (e) { puesto = false; }
      document.removeEventListener("copy", alCopiar);
      decir(puesto ? hecho : "Tu navegador no deja copiar desde aquí. Selecciona el texto y las tablas de abajo y cópialos.");
    }
    if (!navigator.clipboard || !navigator.clipboard.write || !window.ClipboardItem) return alEstiloAntiguo();
    navigator.clipboard.write([new ClipboardItem({
      "text/html": new Blob([h], { type: "text/html" }), "text/plain": new Blob([t], { type: "text/plain" })
    })]).then(function () { decir(hecho); }, alEstiloAntiguo);
  }

  function descargar(hojas, nombre, decir) {
    var a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([xlsx(hojas)], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }));
    a.download = nombre;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
    decir("Descargado como " + nombre + ", con sus fórmulas.");
  }

  var api = { redondear: redondear, numero: numero, es: es, corto: corto, html: html, texto: texto, xlsx: xlsx,
              elemento: elemento, llenar: llenar, pintar: pintar, copiar: copiar, descargar: descargar };
  if (typeof module === "object" && module.exports) module.exports = api;
  else raiz.Obra = api;
})(this);
