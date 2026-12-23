(function (raiz) {
  "use strict";
  var todo = typeof globalThis === "object" ? globalThis : raiz;
  var Calculo = raiz.Calculo || todo.Calculo || require("./calculadoras-calculo.js");
  var Residual = raiz.ResidualDinamico || todo.ResidualDinamico || require("./residual-dinamico-calculo.js");

  var UNIDAD = { m2: "m²", ud: "ud" };
  var REPARTO = { uniforme: "A partes iguales", s: "En S" };
  var FLUJOS = { real: "En euros constantes", nominal: "Con inflación" };
  var DATOS = "'Datos y resultado'!", MESES = "'Flujos por meses'!";
  var PRIMER_MES = 5, MESES_DE_LA_HOJA = 120;

  function xml(t) {
    return String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function numeroDeColumna(letras) {
    var n = 0;
    for (var i = 0; i < letras.length; i++) n = n * 26 + letras.charCodeAt(i) - 64;
    return n;
  }

  var LETRA = {
    normal: '<font><sz val="11"/><name val="Calibri"/></font>',
    negrita: '<font><b/><sz val="11"/><name val="Calibri"/></font>',
    titulo: '<font><b/><sz val="15"/><name val="Calibri"/></font>',
    gris: '<font><sz val="11"/><color rgb="FF595959"/><name val="Calibri"/></font>',
    aviso: '<font><b/><sz val="11"/><color rgb="FF9C0006"/><name val="Calibri"/></font>'
  };
  var FONDO = {
    nada: '<fill><patternFill patternType="none"/></fill>',
    reserva: '<fill><patternFill patternType="gray125"/></fill>',
    entrada: '<fill><patternFill patternType="solid"><fgColor rgb="FFFFF2B3"/><bgColor indexed="64"/></patternFill></fill>',
    cabecera: '<fill><patternFill patternType="solid"><fgColor rgb="FFEDEDED"/><bgColor indexed="64"/></patternFill></fill>'
  };
  var RAYA = '<color rgb="FFBFBFBF"/>';
  var BORDE = {
    nada: "<border><left/><right/><top/><bottom/><diagonal/></border>",
    caja: '<border><left style="thin">' + RAYA + '</left><right style="thin">' + RAYA + '</right><top style="thin">' + RAYA +
      '</top><bottom style="thin">' + RAYA + "</bottom><diagonal/></border>",
    debajo: '<border><left/><right/><top/><bottom style="medium"><color rgb="FF1D1B16"/></bottom><diagonal/></border>'
  };
  var FORMATO = {
    general: [0], entero: [1], dos: [4], euros: [164, '#,##0\\ "€"'], centimos: [165, '#,##0.00\\ "€"'], pct: [10],
    flujo: [166, "#,##0;\\-#,##0;"], eurosUso: [169, '#,##0\\ "€";\\-#,##0\\ "€";'], pctUso: [170, "0.00%;\\-0.00%;"], factor: [167, "0.00000"], obra: [168, "0.0%;\\-0.0%;"], fecha: [14]
  };
  var ESTILO = {
    normal: ["general", "normal", "nada", "nada"],
    titulo: ["general", "titulo", "nada", "nada"],
    gris: ["general", "gris", "nada", "nada"],
    apartado: ["general", "negrita", "nada", "debajo"],
    cabecera: ["general", "negrita", "cabecera", "caja", "centro"],
    texto: ["general", "normal", "nada", "nada", "ajusta"],
    aviso: ["general", "aviso", "nada", "nada", "ajusta"],
    entTexto: ["general", "normal", "entrada", "caja"],
    entDos: ["dos", "normal", "entrada", "caja"],
    entEuros: ["centimos", "normal", "entrada", "caja"],
    entMeses: ["entero", "normal", "entrada", "caja"],
    entPct: ["pct", "normal", "entrada", "caja"],
    entFecha: ["fecha", "normal", "entrada", "caja"],
    euros: ["euros", "normal", "nada", "nada"],
    eurosUso: ["eurosUso", "normal", "nada", "nada"],
    pctUso: ["pctUso", "normal", "nada", "nada"],
    centimos: ["centimos", "normal", "nada", "nada"],
    pct: ["pct", "normal", "nada", "nada"],
    dos: ["dos", "normal", "nada", "nada"],
    total: ["general", "negrita", "nada", "nada"],
    totalEuros: ["euros", "negrita", "nada", "nada"],
    totalPct: ["pct", "negrita", "nada", "nada"],
    totalDos: ["dos", "negrita", "nada", "nada"],
    totalFlujo: ["flujo", "negrita", "nada", "nada"],
    resultado: ["euros", "titulo", "nada", "nada"],
    entero: ["entero", "normal", "nada", "nada"],
    fecha: ["fecha", "normal", "nada", "nada"],
    obra: ["obra", "normal", "nada", "nada"],
    flujo: ["flujo", "normal", "nada", "nada"],
    factor: ["factor", "normal", "nada", "nada"]
  };
  var ORDEN = Object.keys(ESTILO);

  function lista(objeto) { return Object.keys(objeto).map(function (k) { return objeto[k]; }).join(""); }
  function lugar(objeto, clave) { return Object.keys(objeto).indexOf(clave); }

  function estilos() {
    var propios = Object.keys(FORMATO).filter(function (k) { return FORMATO[k][1]; });
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
      '<numFmts count="' + propios.length + '">' +
      propios.map(function (k) { return '<numFmt numFmtId="' + FORMATO[k][0] + '" formatCode="' + xml(FORMATO[k][1]) + '"/>'; }).join("") + "</numFmts>" +
      '<fonts count="' + Object.keys(LETRA).length + '">' + lista(LETRA) + "</fonts>" +
      '<fills count="' + Object.keys(FONDO).length + '">' + lista(FONDO) + "</fills>" +
      '<borders count="' + Object.keys(BORDE).length + '">' + lista(BORDE) + "</borders>" +
      '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
      '<cellXfs count="' + ORDEN.length + '">' + ORDEN.map(function (k) {
        var e = ESTILO[k];
        var alinea = e[4] === "centro" ? '<alignment horizontal="center" vertical="center" wrapText="1"/>'
          : e[4] === "ajusta" ? '<alignment vertical="top" wrapText="1"/>' : "";
        return '<xf numFmtId="' + FORMATO[e[0]][0] + '" fontId="' + lugar(LETRA, e[1]) + '" fillId="' + lugar(FONDO, e[2]) + '" borderId="' + lugar(BORDE, e[3]) +
          '" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1"' + (alinea ? ' applyAlignment="1">' + alinea + "</xf>" : "/>");
      }).join("") + '</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>' +
      '<dxfs count="1"><dxf><font><color rgb="FFBFBFBF"/></font></dxf></dxfs></styleSheet>';
  }

  function Hoja(nombre, anchos) {
    this.nombre = nombre;
    this.anchos = anchos;
    this.filas = {};
    this.altos = {};
    this.juntas = [];
    this.listas = [];
  }
  Hoja.prototype.pon = function (ref, valor, estilo, formula) {
    var p = /^([A-Z]+)(\d+)$/.exec(ref);
    var fila = this.filas[p[2]] = this.filas[p[2]] || [];
    fila.push({ ref: ref, col: numeroDeColumna(p[1]), v: valor, e: estilo || "normal", f: formula });
    return this;
  };
  Hoja.prototype.valida = function (rango, tipo, uno, dos) {
    this.listas.push(tipo === "lista"
      ? '<dataValidation type="list" allowBlank="1" showErrorMessage="1" sqref="' + rango + '"><formula1>' + xml(uno) + "</formula1></dataValidation>"
      : '<dataValidation type="whole" operator="between" allowBlank="1" showErrorMessage="1" errorTitle="Meses enteros" error="' +
        xml("Escribe un número entero de meses, de " + uno + " a " + dos + ".") + '" sqref="' + rango + '"><formula1>' + uno + "</formula1><formula2>" + dos + "</formula2></dataValidation>");
    return this;
  };
  Hoja.prototype.xml = function () {
    var yo = this;
    function celda(c) {
      var abre = '<c r="' + c.ref + '" s="' + ORDEN.indexOf(c.e) + '"', f = c.f ? "<f>" + xml(c.f) + "</f>" : "";
      if (typeof c.v === "number") return abre + ">" + f + "<v>" + c.v + "</v></c>";
      if (c.f) return abre + ' t="str">' + f + "<v>" + xml(c.v || "") + "</v></c>";
      if (c.v === null || c.v === undefined || c.v === "") return abre + "/>";
      return abre + ' t="inlineStr"><is><t xml:space="preserve">' + xml(c.v) + "</t></is></c>";
    }
    var numeros = Object.keys(this.filas).map(Number).sort(function (a, b) { return a - b; });
    var cuerpo = numeros.map(function (n) {
      var celdas = yo.filas[n].slice().sort(function (a, b) { return a.col - b.col; });
      return '<row r="' + n + '"' + (yo.altos[n] ? ' ht="' + yo.altos[n] + '" customHeight="1"' : "") + ">" + celdas.map(celda).join("") + "</row>";
    }).join("");
    var fijas = this.fijas ? '<pane xSplit="' + this.fijas[0] + '" ySplit="' + this.fijas[1] + '" topLeftCell="' + this.fijas[2] + '" activePane="bottomRight" state="frozen"/>' : "";
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
      '<sheetPr><pageSetUpPr fitToPage="1"/></sheetPr>' +
      '<sheetViews><sheetView showGridLines="0" workbookViewId="0">' + fijas + "</sheetView></sheetViews>" +
      "<cols>" + this.anchos.map(function (a, i) { return '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + a + '" customWidth="1"/>'; }).join("") + "</cols>" +
      "<sheetData>" + cuerpo + "</sheetData>" +
      (this.juntas.length ? '<mergeCells count="' + this.juntas.length + '">' + this.juntas.map(function (j) { return '<mergeCell ref="' + j + '"/>'; }).join("") + "</mergeCells>" : "") +
      (this.apagadas ? '<conditionalFormatting sqref="' + this.apagadas[0] + '"><cfRule type="expression" dxfId="0" priority="1"><formula>' + xml(this.apagadas[1]) +
        "</formula></cfRule></conditionalFormatting>" : "") +
      (this.listas.length ? '<dataValidations count="' + this.listas.length + '">' + this.listas.join("") + "</dataValidations>" : "") +
      '<pageMargins left="0.5" right="0.5" top="0.6" bottom="0.6" header="0.3" footer="0.3"/>' +
      '<pageSetup paperSize="9" orientation="landscape" fitToWidth="1" fitToHeight="' + (this.unaPagina ? 1 : 0) + '"/></worksheet>';
  };

  function serie(a, m, d) { return Date.UTC(a, m, d) / 86400000 + 25569; }
  function masMeses(f, n) {
    var t = f.anio * 12 + f.mes - 1 + n, a = Math.floor(t / 12), m = t - a * 12;
    return serie(a, m, Math.min(f.dia, new Date(Date.UTC(a, m + 1, 0)).getUTCDate()));
  }

  function hojaDatos(d, r, fecha, nombres) {
    var h = new Hoja("Datos y resultado", [44, 17, 9, 19, 19, 16, 18, 18, 12, 12]);
    h.pon("A1", "Valor residual del suelo por el procedimiento dinámico", "titulo");
    h.pon("A2", "Orden ECO/805/2003, artículos 34 a 39. Cambia las celdas amarillas: lo demás se recalcula solo.", "gris");
    h.pon("A4", "Lo que se construye y se vende", "total");
    ["Uso", "Cantidad", "Unidad", "Precio por unidad (€)", "Superficie construida (m²)", "Contrata (€/m²)", "Ventas", "Coste de contrata",
     "Prima mínima", "Margen mínimo"].forEach(function (t, i) { h.pon("ABCDEFGHIJ".charAt(i) + "5", t, "cabecera"); });
    h.altos[5] = 32;
    for (var i = 0; i < Residual.MAX_USOS; i++) {
      var f = 6 + i, u = d.usos[i], t = u && Calculo.MARGEN_MINIMO[u.uso];
      h.pon("A" + f, u ? t.nombre : "", "entTexto").pon("B" + f, u ? u.cantidad : "", "entDos").pon("C" + f, u ? UNIDAD[u.unidad] || "" : "", "entTexto")
        .pon("D" + f, u ? u.precio : "", "entEuros").pon("E" + f, u ? u.superficie : "", "entDos").pon("F" + f, u ? u.contrata : "", "entEuros")
        .pon("G" + f, u ? u.cantidad * u.precio : 0, "eurosUso", "B" + f + "*D" + f)
        .pon("H" + f, u ? u.superficie * u.contrata : 0, "eurosUso", "E" + f + "*F" + f)
        .pon("I" + f, u ? Residual.PRIMA_MINIMA[u.uso] / 100 : 0, "pctUso", "IF(A" + f + '="",0,VLOOKUP(A' + f + ",Tablas!$A$5:$C$13,2,FALSE))")
        .pon("J" + f, u ? t.b / 100 : 0, "pctUso", "IF(A" + f + '="",0,VLOOKUP(A' + f + ",Tablas!$A$5:$C$13,3,FALSE))");
    }
    h.pon("A10", "Total", "total")
      .pon("E10", d.usos.reduce(function (a, u) { return a + u.superficie; }, 0), "totalDos", "SUM(E6:E9)")
      .pon("G10", r.base.ventas, "totalEuros", "SUM(G6:G9)").pon("H10", r.base.contrata, "totalEuros", "SUM(H6:H9)")
      .pon("I10", r.primaMinima / 100, "totalPct", "IF(E10>0,SUMPRODUCT(E6:E9,I6:I9)/E10,0)")
      .pon("J10", r.margenMinimo / 100, "totalPct", "IF(G10>0,SUMPRODUCT(G6:G9,J6:J9)/G10,0)");
    nombres.Ventas_totales = "G10"; nombres.Contrata_total = "H10"; nombres.Prima_minima = "I10"; nombres.Margen_minimo = "J10";

    var izquierda = [
      ["Plazos, en meses"],
      ["Hasta empezar la obra", d.inicio, "entMeses", "Meses_hasta_obra"],
      ["De obra", d.obra, "entMeses", "Meses_de_obra"],
      ["Del fin de la obra a la primera entrega", d.entrega, "entMeses", "Meses_a_entrega"],
      ["Que duran las entregas", d.venta, "entMeses", "Meses_de_entregas"],
      null,
      ["Lo que se cobra durante la obra"],
      ["Parte del precio que se cobra a cuenta", d.aCuenta / 100, "entPct", "Parte_a_cuenta"],
      ["Primer cobro, en el mes de obra", d.desde, "entMeses", "Primer_cobro"],
      null,
      ["Costes y gastos"],
      ["Proyecto (% de la contrata)", d.proyecto / 100, "entPct", "Proyecto_tecnico"],
      ["Dirección de obra (% de la contrata)", d.direccion / 100, "entPct", "Direccion_de_obra"],
      ["Licencias y tasas (% de la contrata)", d.licencia / 100, "entPct", "Licencias_y_tasas"],
      ["Otros gastos necesarios (% de la contrata)", d.otros / 100, "entPct", "Otros_gastos"],
      ["Comercialización (% de las ventas)", d.comercializacion / 100, "entPct", "Gastos_comerciales"],
      ["Derribo y urbanización pendiente", d.urbanizacion, "entEuros", "Derribo_y_urbanizacion"],
      ["Gastos financieros (% de la contrata)", d.financieros / 100, "entPct", "Gastos_financieros"],
      ["Reparto de la obra", REPARTO[d.reparto] || REPARTO.uniforme, "entTexto", "Reparto_de_obra"],
      null,
      ["Tipo de actualización"],
      ["Flujos de caja", FLUJOS[d.modo] || FLUJOS.real, "entTexto", "Tipo_de_flujos"],
      ["Tipo libre de riesgo, nominal", d.libre / 100, "entPct", "Tipo_libre"],
      ["Inflación esperada (en euros constantes)", (d.inflacion || 0) / 100, "entPct", "Inflacion_esperada"],
      ["Prima de riesgo", d.prima / 100, "entPct", "Prima_de_riesgo"],
      ["Subida anual de las ventas (con inflación)", (d.evolucionVentas || 0) / 100, "entPct", "Subida_ventas"],
      ["Subida anual de los costes (con inflación)", (d.evolucionCostes || 0) / 100, "entPct", "Subida_costes"],
      null,
      ["Superficies y fecha"],
      ["Suelo (m²)", d.suelo > 0 ? d.suelo : "", "entDos", "Superficie_de_suelo"],
      ["Techo (m²)", d.techo > 0 ? d.techo : "", "entDos", "Superficie_de_techo"],
      ["Fecha de la tasación", masMeses(fecha, 0), "entFecha", "Fecha_de_tasacion"]
    ];
    izquierda.forEach(function (x, i) {
      var f = 12 + i;
      if (!x) return;
      if (x.length === 1) { h.pon("A" + f, x[0], "apartado").pon("B" + f, "", "apartado"); return; }
      h.pon("A" + f, x[0]).pon("B" + f, x[1], x[2]);
      nombres[x[3]] = "B" + f;
    });

    var ultima = PRIMER_MES + r.mesesHoja;
    nombres.Valor_residual = "G13"; nombres.Tipo_anual = "G16"; nombres.Costes_sin_actualizar = "G23"; nombres.Valor_estatico = "G24"; nombres.Margen_equivalente = "G25";
    ["D", "E", "F", "G"].forEach(function (c) {
      h.pon(c + "12", c === "D" ? "Resultado" : "", "apartado").pon(c + "21", c === "D" ? "El estático, para comparar" : "", "apartado")
        .pon(c + "27", c === "D" ? "Avisos" : "", "apartado");
    });
    h.pon("D13", "Valor residual del suelo", "total").pon("G13", r.valor, "resultado", "G17-G18");
    h.altos[13] = 22;
    h.pon("D14", "Por m² de techo").pon("G14", r.porTecho === undefined ? "" : r.porTecho, "centimos", 'IF(Superficie_de_techo>0,Valor_residual/Superficie_de_techo,"")');
    h.pon("D15", "Por m² de suelo").pon("G15", r.porSuelo === undefined ? "" : r.porSuelo, "centimos", 'IF(Superficie_de_suelo>0,Valor_residual/Superficie_de_suelo,"")');
    h.pon("D16", "Tipo de actualización anual").pon("G16", r.tipo / 100, "pct",
      'IF(Tipo_de_flujos="' + FLUJOS.nominal + '",Tipo_libre,(1+Tipo_libre)/(1+Inflacion_esperada)-1)+Prima_de_riesgo');
    h.pon("D17", "Valor actual de los cobros").pon("G17", r.vaCobros, "euros", "SUM(" + MESES + "T" + PRIMER_MES + ":T" + ultima + ")");
    h.pon("D18", "Valor actual de los pagos").pon("G18", r.vaPagos, "euros", "SUM(" + MESES + "U" + PRIMER_MES + ":U" + ultima + ")");
    h.pon("D19", "Mes del último cobro").pon("G19", r.duracion, "entero", "Meses_hasta_obra+Meses_de_obra+Meses_a_entrega+Meses_de_entregas-1");
    nombres.Ultimo_mes = "G19";
    h.pon("D22", "Margen mínimo del promotor").pon("G22", r.margenMinimo / 100, "pct", "Margen_minimo");
    h.pon("D23", "Costes y gastos sin actualizar").pon("G23", r.costes, "euros",
      "Contrata_total*(1+Proyecto_tecnico+Direccion_de_obra+Licencias_y_tasas+Otros_gastos+Gastos_financieros)+Derribo_y_urbanizacion+Ventas_totales*Gastos_comerciales");
    h.pon("D24", "Valor residual por el estático").pon("G24", r.estatico, "euros", "Ventas_totales*(1-Margen_minimo)-Costes_sin_actualizar");
    h.pon("D25", "Margen del estático que daría lo mismo").pon("G25", r.margenEquivalente / 100, "pct",
      "IF(Ventas_totales>0,1-(Valor_residual+Costes_sin_actualizar)/Ventas_totales,0)");

    [
      ["Prima_de_riesgo<Prima_minima-0.00005", "Prima por debajo del mínimo de la disposición adicional sexta para estos usos y superficies.", d.prima < r.primaMinima - 0.005],
      ["Meses_hasta_obra>12", "Obra a más de un año: el artículo 34.3 solo deja usar el estático en solares edificados. Su cifra queda para comparar.", d.inicio > 12],
      ["Gastos_financieros>0", "Hay financiación ajena: el artículo 38.4 obliga a subir la prima y a justificarlo.", d.financieros > 0],
      ['AND(Tipo_de_flujos="' + FLUJOS.nominal + '",Subida_ventas=0,Subida_costes=0)', "Tipo nominal con ventas y costes que no suben: son euros constantes y piden el tipo real (artículo 38.2).",
        d.modo === "nominal" && !d.evolucionVentas && !d.evolucionCostes],
      ["Valor_residual<=0", "El valor residual sale negativo: las ventas no cubren los costes a ese tipo.", r.valor <= 0],
      ["AND(Parte_a_cuenta>0,Primer_cobro>Meses_de_obra)", "El primer cobro a cuenta cae después de la obra: ponlo entre 1 y los meses de obra.", false],
      ["Ultimo_mes>" + r.mesesHoja, "Los plazos no caben en la hoja «Flujos por meses»: descarga otra vez el Excel con tus plazos.", false]
    ].forEach(function (a, i) {
      var f = 28 + i;
      h.pon("D" + f, a[2] ? a[1] : "", "aviso", "IF(" + a[0] + ',"' + a[1] + '","")');
      h.juntas.push("D" + f + ":J" + f);
    });
    h.unaPagina = true;
    h.valida("A6:A9", "lista", "Tablas!$A$5:$A$13").valida("C6:C9", "lista", '"m²,ud"')
      .valida(nombres.Reparto_de_obra, "lista", '"' + REPARTO.uniforme + "," + REPARTO.s + '"')
      .valida(nombres.Tipo_de_flujos, "lista", '"' + FLUJOS.real + "," + FLUJOS.nominal + '"')
      .valida([nombres.Meses_hasta_obra, nombres.Meses_a_entrega].join(" "), "meses", 0, r.mesesHoja)
      .valida([nombres.Meses_de_obra, nombres.Meses_de_entregas, nombres.Primer_cobro].join(" "), "meses", 1, r.mesesHoja);
    return h;
  }

  function hojaMeses(d, r, fecha) {
    var h = new Hoja("Flujos por meses", [7, 12, 10, 10, 10, 13, 13, 13, 13, 12, 12, 13, 12, 12, 17, 12, 13, 13, 10, 14, 14]);
    var ultima = PRIMER_MES + r.mesesHoja, letras = "ABCDEFGHIJKLMNOPQRSTU";
    h.pon("A1", "Flujos por meses", "titulo");
    h.pon("A2", "El mes 0 es la fecha de la tasación. Las celdas en blanco valen cero.", "gris");
    ["Mes", "Fecha", "Trimestre", "Plazo de obra", "Obra hecha", "Cobros a cuenta", "Cobros a la entrega", "Total de cobros", "Derribo y urbanización",
     "Proyecto", "Licencias y tasas", "Contrata", "Dirección de obra", "Otros gastos necesarios", "Comercialización", "Gastos financieros",
     "Total de pagos", "Flujo neto", "Factor", "Cobros actualizados", "Pagos actualizados"].forEach(function (t, i) { h.pon(letras.charAt(i) + "4", t, "cabecera"); });
    h.altos[4] = 32;
    h.fijas = [3, 4, "D5"];
    h.titulos = "$4:$4";
    h.apagadas = ["A" + PRIMER_MES + ":U" + ultima, "$A" + PRIMER_MES + ">Ultimo_mes"];
    var campos = { F: "aCuenta", G: "entrega", H: "cobro", I: "urbanizacion", J: "proyecto", K: "licencia", L: "contrata", M: "direccion", N: "otros",
                   O: "comercializacion", P: "financieros", Q: "pago", R: "neto" };
    var suma = {};
    for (var m = 0; m <= r.mesesHoja; m++) {
      var f = PRIMER_MES + m, x = r.flujos[m] || {}, factor = Math.pow(1 + r.tipo / 100, -m / 12);
      var plazo = Math.min(1, Math.max(0, (m - d.inicio) / d.obra));
      var enObra = "AND(A" + f + ">Meses_hasta_obra,A" + f + "<=Meses_hasta_obra+Meses_de_obra)";
      var previo = "IF(Meses_hasta_obra=0,IF(A" + f + "=0,1,0),IF(AND(A" + f + ">=1,A" + f + "<=Meses_hasta_obra),1/Meses_hasta_obra,0))";
      var encarece = "*(1+Subida_de_costes)^(A" + f + "/12)", sube = "*(1+Subida_de_ventas)^(A" + f + "/12)";
      var entrega = "Meses_hasta_obra+Meses_de_obra+Meses_a_entrega";
      var formulas = {
        F: "IF(AND(A" + f + ">=Meses_hasta_obra+Primer_cobro,A" + f + "<=Meses_hasta_obra+Meses_de_obra),Ventas_totales*Parte_a_cuenta/(Meses_de_obra-Primer_cobro+1),0)" + sube,
        G: "IF(AND(A" + f + ">=" + entrega + ",A" + f + "<" + entrega + "+Meses_de_entregas),Ventas_totales*(1-Parte_a_cuenta)/Meses_de_entregas,0)" + sube,
        H: "F" + f + "+G" + f,
        I: "Derribo_y_urbanizacion*" + previo + encarece,
        J: "Contrata_total*Proyecto_tecnico*" + previo + encarece,
        K: "IF(A" + f + "=Meses_hasta_obra,Contrata_total*Licencias_y_tasas,0)" + encarece,
        L: "Contrata_total*" + (m ? "(E" + f + "-E" + (f - 1) + ")" : "E" + f) + encarece,
        M: "L" + f + "*Direccion_de_obra",
        N: "IF(" + enObra + ",Contrata_total*Otros_gastos/Meses_de_obra,0)" + encarece,
        O: "H" + f + "*Gastos_comerciales",
        P: "L" + f + "*Gastos_financieros",
        Q: "SUM(I" + f + ":P" + f + ")",
        R: "H" + f + "-Q" + f
      };
      h.pon("A" + f, m, "entero")
        .pon("B" + f, masMeses(fecha, m), "fecha", "EDATE(Fecha_de_tasacion,A" + f + ")")
        .pon("C" + f, Residual.trimestreDe(m), "entero", "MAX(1,ROUNDUP(A" + f + "/3,0))")
        .pon("D" + f, plazo, "obra", "MIN(1,MAX(0,(A" + f + "-Meses_hasta_obra)/Meses_de_obra))")
        .pon("E" + f, Residual.avance(plazo, d.reparto), "obra",
          'IF(Reparto_de_obra="' + REPARTO.s + '",(((-2.8971*D' + f + "+5.2503)*D" + f + "-2.266)*D" + f + "+0.9223)*D" + f + "/1.0095,D" + f + ")");
      Object.keys(campos).forEach(function (c) {
        var v = x[campos[c]] || 0;
        suma[c] = (suma[c] || 0) + v;
        h.pon(c + f, v, "flujo", formulas[c]);
      });
      h.pon("S" + f, factor, "factor", "1/(1+Tipo_anual)^(A" + f + "/12)")
        .pon("T" + f, (x.cobro || 0) * factor, "flujo", "H" + f + "*S" + f)
        .pon("U" + f, (x.pago || 0) * factor, "flujo", "Q" + f + "*S" + f);
    }
    suma.T = r.vaCobros;
    suma.U = r.vaPagos;
    h.pon("A3", "Total", "total");
    Object.keys(suma).forEach(function (c) { h.pon(c + "3", suma[c], "totalFlujo", "SUM(" + c + PRIMER_MES + ":" + c + ultima + ")"); });
    return h;
  }

  function hojaTrimestres(r) {
    var h = new Hoja("Flujos por trimestres", [11, 9, 9, 15, 17, 15, 17, 16, 15, 15, 17]);
    var ultima = PRIMER_MES + r.mesesHoja, cuantos = Residual.trimestreDe(r.mesesHoja);
    var columnas = [["D", "Cobros", "cobro", "H"], ["E", "Obra y urbanización", "obra", "L", "I"], ["F", "Proyecto y dirección", "honorarios", "J", "M"],
                    ["G", "Licencias, tasas y otros gastos", "gastos", "K", "N", "P"], ["H", "Comercialización", "comercializacion", "O"]];
    function rango(c) { return MESES + "$" + c + "$" + PRIMER_MES + ":$" + c + "$" + ultima; }
    h.pon("A1", "Flujos por trimestres", "titulo");
    h.pon("A2", "Sale de la hoja «Flujos por meses». El primer trimestre va del mes 0 al 3.", "gris");
    ["Trimestre", "Del mes", "Al mes"].concat(columnas.map(function (c) { return c[1]; }), ["Total de pagos", "Flujo neto", "Neto actualizado"])
      .forEach(function (t, i) { h.pon("ABCDEFGHIJK".charAt(i) + "4", t, "cabecera"); });
    h.altos[4] = 32;
    h.fijas = [3, 4, "D5"];
    h.unaPagina = true;
    var suma = {};
    for (var n = 1; n <= cuantos; n++) {
      var f = 4 + n, t = r.trimestres[n - 1] || {}, hay = n <= r.trimestres.length;
      h.pon("A" + f, hay ? n : "", "entero", "IF(" + n + "<=MAX(1,ROUNDUP(Ultimo_mes/3,0))," + n + ',"")')
        .pon("B" + f, hay ? (n === 1 ? 0 : 3 * n - 2) : "", "entero", "IF(A" + f + '="","",' + (n === 1 ? 0 : "3*A" + f + "-2") + ")")
        .pon("C" + f, hay ? 3 * n : "", "entero", "IF(A" + f + '="","",3*A' + f + ")");
      columnas.forEach(function (c) {
        var formula = c.slice(3).map(function (o) { return "SUMIFS(" + rango(o) + "," + rango("C") + ",$A" + f + ")"; }).join("+");
        suma[c[0]] = (suma[c[0]] || 0) + (t[c[2]] || 0);
        h.pon(c[0] + f, t[c[2]] || 0, "flujo", formula);
      });
      h.pon("I" + f, t.pago || 0, "flujo", "SUM(E" + f + ":H" + f + ")").pon("J" + f, t.neto || 0, "flujo", "D" + f + "-I" + f)
        .pon("K" + f, t.actual || 0, "flujo", "SUMIFS(" + rango("T") + "," + rango("C") + ",$A" + f + ")-SUMIFS(" + rango("U") + "," + rango("C") + ",$A" + f + ")");
      suma.I = (suma.I || 0) + (t.pago || 0);
      suma.J = (suma.J || 0) + (t.neto || 0);
    }
    suma.K = r.valor;
    h.pon("A3", "Total", "total");
    Object.keys(suma).forEach(function (c) { h.pon(c + "3", suma[c], "totalFlujo", "SUM(" + c + "5:" + c + (4 + cuantos) + ")"); });
    return h;
  }

  function hojaTablas(d, nombres) {
    var h = new Hoja("Tablas", [52, 18, 18]), nominal = d.modo === "nominal";
    h.pon("A1", "Mínimos de la disposición adicional sexta", "titulo");
    h.pon("A2", "Orden ECO/805/2003. Sin financiación ajena ni impuesto de sociedades.", "gris");
    ["Tipo de inmueble", "Prima de riesgo mínima", "Margen mínimo del promotor"].forEach(function (t, i) { h.pon("ABC".charAt(i) + "4", t, "cabecera"); });
    h.altos[4] = 32;
    Object.keys(Residual.PRIMA_MINIMA).forEach(function (k, i) {
      h.pon("A" + (5 + i), Calculo.MARGEN_MINIMO[k].nombre).pon("B" + (5 + i), Residual.PRIMA_MINIMA[k] / 100, "pct").pon("C" + (5 + i), Calculo.MARGEN_MINIMO[k].b / 100, "pct");
    });
    h.pon("A16", "Subidas anuales que se aplican a los flujos", "apartado").pon("B16", "", "apartado");
    h.pon("A17", "A las ventas (cero en euros constantes)")
      .pon("B17", nominal ? d.evolucionVentas / 100 : 0, "pct", 'IF(Tipo_de_flujos="' + FLUJOS.nominal + '",Subida_ventas,0)');
    h.pon("A18", "A los costes (cero en euros constantes)")
      .pon("B18", nominal ? d.evolucionCostes / 100 : 0, "pct", 'IF(Tipo_de_flujos="' + FLUJOS.nominal + '",Subida_costes,0)');
    nombres.Subida_de_ventas = "Tablas!$B$17";
    nombres.Subida_de_costes = "Tablas!$B$18";
    return h;
  }

  function hojaNotas() {
    var h = new Hoja("Notas", [120]);
    h.pon("A1", "Cómo está hecho el cálculo", "titulo");
    [
      "Valor residual = suma de los cobros actualizados menos suma de los pagos actualizados (artículo 39). Cada mes se actualiza con 1 / (1 + tipo anual)^(mes / 12).",
      "Los cobros a cuenta van a partes iguales desde el primer cobro hasta el fin de la obra. El resto del precio, a partes iguales en los meses que duran las entregas.",
      "El proyecto, el derribo y la urbanización se pagan a partes iguales hasta empezar la obra; las licencias y tasas, el mes en que empieza; la contrata, la dirección y los gastos financieros, con la obra; los otros gastos necesarios, a partes iguales durante la obra; la comercialización, con cada cobro.",
      "Reparto en S: curva media de ocho promociones de vivienda protegida, de J. P. Ruiz Fernández y otros, Anales de Edificación, vol. 6, n.º 1, 2020, doi 10.20868/ade.2020.4456.",
      "Tipo de actualización: tipo libre de riesgo más prima de riesgo (artículo 38.1). En euros constantes, el tipo libre se pasa a real con (1 + nominal) / (1 + inflación) − 1; con inflación, se usa el nominal (artículos 32.1 y 38.2).",
      "El tipo libre no puede bajar de la rentabilidad media de la Deuda del Estado a más de dos años, o a cinco o más si la tasación es para una garantía hipotecaria, tomada entre tres meses y un año antes de la fecha de la tasación (artículo 32.2).",
      "La prima mínima se pondera por la superficie de cada uso, como manda la disposición adicional sexta. El estático aplica a cada uso su margen mínimo sobre su propia venta: con varios usos, la orden no dice cómo hacerlo.",
      "Las hipótesis las decides tú, y el artículo 36.2 pide justificarlas en el informe. El artículo 75.4 pide que el informe lleve los plazos, el tipo y el detalle de los flujos: son las hojas de este libro.",
      "Norma: Orden ECO/805/2003, texto consolidado, https://www.boe.es/eli/es/o/2003/03/27/eco805/con",
      "Calculadora: https://www.autonomia-ia.es/calculadora-residual-dinamico"
    ].forEach(function (t, i) { h.pon("A" + (3 + i), t, "texto"); h.altos[3 + i] = Math.ceil(t.length / 135) * 15 + 5; });
    return h;
  }

  var TABLA = (function () {
    var t = [];
    for (var n = 0; n < 256; n++) {
      var c = n;
      for (var k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      t.push(c >>> 0);
    }
    return t;
  })();
  function crc32(b) {
    var c = 0xffffffff;
    for (var i = 0; i < b.length; i++) c = TABLA[(c ^ b[i]) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  }
  function zip(archivos) {
    var enc = new TextEncoder(), partes = [], centro = [], pos = 0, tamCentro = 0;
    function cabecera(central, nombre, datos, crc, donde) {
      var h = new DataView(new ArrayBuffer(central ? 46 : 30)), o = central ? 6 : 4;
      h.setUint32(0, central ? 0x02014b50 : 0x04034b50, true);
      if (central) h.setUint16(4, 20, true);
      h.setUint16(o, 20, true);
      h.setUint16(o + 2, 0x0800, true);
      h.setUint16(o + 8, 0x5c21, true);
      h.setUint32(o + 10, crc, true);
      h.setUint32(o + 14, datos.length, true);
      h.setUint32(o + 18, datos.length, true);
      h.setUint16(o + 22, nombre.length, true);
      if (central) h.setUint32(42, donde, true);
      return new Uint8Array(h.buffer);
    }
    archivos.forEach(function (a) {
      var nombre = enc.encode(a[0]), datos = enc.encode(a[1]), crc = crc32(datos);
      var local = cabecera(false, nombre, datos, crc), indice = cabecera(true, nombre, datos, crc, pos);
      partes.push(local, nombre, datos);
      centro.push(indice, nombre);
      pos += local.length + nombre.length + datos.length;
      tamCentro += indice.length + nombre.length;
    });
    var fin = new DataView(new ArrayBuffer(22));
    fin.setUint32(0, 0x06054b50, true);
    fin.setUint16(8, archivos.length, true);
    fin.setUint16(10, archivos.length, true);
    fin.setUint32(12, tamCentro, true);
    fin.setUint32(16, pos, true);
    var todas = partes.concat(centro, [new Uint8Array(fin.buffer)]);
    var salida = new Uint8Array(pos + tamCentro + 22), p = 0;
    todas.forEach(function (b) { salida.set(b, p); p += b.length; });
    return salida;
  }

  function libro(d, fecha) {
    var r = Residual.calcular(d);
    if (!r.valido) return null;
    r.mesesHoja = Math.max(MESES_DE_LA_HOJA, Math.ceil((r.duracion + 24) / 12) * 12);
    var hoy = new Date();
    fecha = fecha || { anio: hoy.getFullYear(), mes: hoy.getMonth() + 1, dia: hoy.getDate() };
    var nombres = {};
    var hojas = [hojaDatos(d, r, fecha, nombres), hojaTrimestres(r), hojaMeses(d, r, fecha), hojaTablas(d, nombres), hojaNotas()];
    var ns = 'xmlns="http://schemas.openxmlformats.org/', cab = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
    var tipo = "application/vnd.openxmlformats-officedocument.spreadsheetml.", rel = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
    var definidos = Object.keys(nombres).map(function (n) {
      var ref = nombres[n].indexOf("!") > 0 ? nombres[n] : DATOS + nombres[n].replace(/^([A-Z]+)(\d+)$/, "$$$1$$$2");
      return { n: n, x: '<definedName name="' + n + '">' + xml(ref) + "</definedName>" };
    });
    hojas.forEach(function (h, i) {
      if (h.titulos) definidos.push({ n: "_xlnm.Print_Titles", x: '<definedName name="_xlnm.Print_Titles" localSheetId="' + i + '">' + xml("'" + h.nombre + "'!" + h.titulos) + "</definedName>" });
    });
    definidos.sort(function (a, b) { return a.n.toLowerCase() < b.n.toLowerCase() ? -1 : 1; });
    return zip([
      ["[Content_Types].xml", cab + "<Types " + ns + 'package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
        '<Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="' + tipo + 'sheet.main+xml"/>' +
        '<Override PartName="/xl/styles.xml" ContentType="' + tipo + 'styles+xml"/>' +
        hojas.map(function (h, i) { return '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="' + tipo + 'worksheet+xml"/>'; }).join("") + "</Types>"],
      ["_rels/.rels", cab + "<Relationships " + ns + 'package/2006/relationships"><Relationship Id="rId1" Type="' + rel + '/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
      ["xl/workbook.xml", cab + "<workbook " + ns + 'spreadsheetml/2006/main" xmlns:r="' + rel + '"><bookViews><workbookView activeTab="0"/></bookViews><sheets>' +
        hojas.map(function (h, i) { return '<sheet name="' + xml(h.nombre) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>'; }).join("") +
        "</sheets><definedNames>" + definidos.map(function (x) { return x.x; }).join("") + '</definedNames><calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>'],
      ["xl/_rels/workbook.xml.rels", cab + "<Relationships " + ns + 'package/2006/relationships">' +
        hojas.map(function (h, i) { return '<Relationship Id="rId' + (i + 1) + '" Type="' + rel + '/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>'; }).join("") +
        '<Relationship Id="rId' + (hojas.length + 1) + '" Type="' + rel + '/styles" Target="styles.xml"/></Relationships>'],
      ["xl/styles.xml", estilos()]
    ].concat(hojas.map(function (h, i) { return ["xl/worksheets/sheet" + (i + 1) + ".xml", h.xml()]; })));
  }

  var api = { libro: libro };
  if (typeof module === "object" && module.exports) module.exports = api;
  else raiz.ResidualExcel = api;
})(this);
