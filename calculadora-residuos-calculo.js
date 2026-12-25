(function (raiz) {
  "use strict";
  var O = typeof module === "object" && module.exports ? require("./calculadora-obra.js") : raiz.Obra;
  var r2 = function (x) { return O.redondear(x, 2); };
  var ENLACE = "www.autonomia-ia.es/calculadora-residuos-obra";

  var RESIDUOS = [
    { ler: "17 01 01", nombre: "Hormigón", umbral: 80, ley: true, dens: [1.5, 1.4, 1.35], destino: "Reciclado en planta de RCD" },
    { ler: "17 01 03", nombre: "Tejas, ladrillos y cerámicos", umbral: 40, ley: true, dens: [1.5, 0.9, 1.06], destino: "Reciclado en planta de RCD" },
    { ler: "17 08 02", nombre: "Yeso", umbral: null, ley: true, dens: [1.2, 0.4, 0.63], destino: "Reciclado o vertedero autorizado" },
    { ler: "17 02 01", nombre: "Madera", umbral: 1, ley: true, dens: [0.6, 0.25, 0.35], destino: "Reciclado o valorización energética" },
    { ler: "17 02 02", nombre: "Vidrio", umbral: 1, ley: true, dens: [1.5, 1.5, 1.5], destino: "Reciclado" },
    { ler: "17 02 03", nombre: "Plástico", umbral: 0.5, ley: true, dens: [0.9, 0.15, 1], destino: "Reciclado" },
    { ler: "17 03 02", nombre: "Mezclas bituminosas sin alquitrán", umbral: null, ley: false, dens: [1.3, 0.78, 0.78], destino: "Reciclado en planta" },
    { ler: "17 04 07", nombre: "Metales mezclados", umbral: 2, ley: true, dens: [1.5, 0.36, 4.44], destino: "Reciclado" },
    { ler: "17 05 04", nombre: "Tierras y piedras no contaminadas", umbral: null, ley: false, dens: [1.5, 1.4, 1.4], destino: "Reutilización, restauración o vertedero de inertes" },
    { ler: "17 09 04", nombre: "Residuos mezclados de construcción y demolición", umbral: null, ley: false, dens: [1.5, 0.4, 0.5], destino: "Clasificación en planta de RCD" },
    { ler: "15 01 01", nombre: "Papel y cartón", umbral: 0.5, ley: false, dens: [0.9, 0.07, 0.07], destino: "Reciclado" },
    { ler: "20 03 01", nombre: "Mezcla de residuos municipales", umbral: null, ley: false, dens: [0.5, 0.5, 0.5], destino: "Recogida municipal o gestor autorizado" },
    { ler: "17 09 03*", nombre: "Peligrosos", umbral: null, ley: false, peligroso: true, dens: [0.5, 0.5, 0.5], destino: "Gestor autorizado de residuos peligrosos" }
  ];
  var TIERRAS = 8, PELIGROSOS = 12;

  var OBRAS = [
    { id: "nueva-residencial", nombre: "Obra nueva residencial", ratio: 0.0841, pct: [23, 37.6, 7.35, 9.5, 0.25, 2.75, 1.5, 5.15, 5.1, 2.5, 2, 1, 2.3] },
    { id: "nueva-industrial", nombre: "Obra nueva industrial", ratio: 0.0841, pct: [33.1, 30, 2, 9.5, 0.25, 2.75, 1.5, 8, 5.1, 2.5, 2, 1, 2.3] },
    { id: "reforma", nombre: "Reforma", ratio: 0.903, derribo: true, pct: [5.25, 51.78, 12.78, 6.75, 0.38, 4.63, 2.15, 5.08, 3.8, 2.5, 2, 0.5, 2.4] },
    { id: "derribo-residencial-hormigon", nombre: "Demolición residencial, estructura de hormigón", ratio: 1.13, derribo: true, pct: [20.5, 54, 3.7, 4, 0.5, 1.5, 2.8, 5, 2.5, 2.5, 0, 0.5, 2.5] },
    { id: "derribo-residencial-fabrica", nombre: "Demolición residencial, estructura de fábrica", ratio: 0.71, derribo: true, pct: [7, 54, 3.2, 8.5, 0.5, 1.5, 2.8, 3, 14, 2.5, 0, 0.5, 2.5] },
    { id: "derribo-residencial-madera", nombre: "Demolición residencial, estructura de madera", ratio: 0.65, derribo: true, pct: [5, 52, 3.7, 15.5, 0.5, 1.5, 2.8, 4.5, 9, 2.5, 0, 0.5, 2.5] },
    { id: "derribo-industrial-hormigon", nombre: "Demolición industrial, estructura de hormigón", ratio: 0.835, derribo: true, pct: [46.5, 25, 1.2, 4, 0.5, 4, 2.8, 8, 2.5, 2.5, 0, 0.5, 2.5] },
    { id: "derribo-industrial-fabrica", nombre: "Demolición industrial, estructura de fábrica", ratio: 0.598, derribo: true, pct: [10.5, 54, 1, 8.5, 0.5, 1.5, 2.8, 2.5, 13.2, 2.5, 0, 0.5, 2.5] },
    { id: "derribo-industrial-metal", nombre: "Demolición industrial, estructura metálica", ratio: 1, derribo: true, pct: [27, 15, 1, 4, 0.5, 4, 2.8, 31.2, 9, 2.5, 0, 0.5, 2.5] },
    { id: "derribo-industrial-mixta", nombre: "Demolición industrial, estructura mixta de hormigón y metal", ratio: 0.9175, derribo: true, pct: [33.25, 20.2, 1, 4, 0.5, 4, 2.8, 23, 5.75, 2.5, 0, 0.5, 2.5] },
    { id: "derribo-viales", nombre: "Demolición de viales", ratio: 0.62, derribo: true, pct: [8.03, 0, 0, 0, 0, 0.08, 16.05, 0.08, 75.76, 0, 0, 0, 0] },
    { id: "urbanizacion", nombre: "Urbanización", ratio: 0.01875, pct: [16.7, 3, 0, 5, 0.5, 2.5, 28.2, 1.5, 34.6, 4, 1, 0.5, 2.5] }
  ];

  var SUELOS = [
    { nombre: "Tierra vegetal o terraplén", banco: 1.7, suelta: 1.41 },
    { nombre: "Grava y arena sueltas", banco: 1.7, suelta: 1.41 },
    { nombre: "Grava y arena compactas", banco: 2, suelta: 1.67 },
    { nombre: "Arcillas", banco: 2.1, suelta: 1.75 },
    { nombre: "Pedraplén", banco: 1.8, suelta: 1.5 }
  ];

  function obra(id) { return OBRAS.filter(function (o) { return o.id === id; })[0] || OBRAS[0]; }
  function densidades(tipo, fuente) { return RESIDUOS.map(function (r) { return r.dens[fuente === "costumbre" ? 0 : tipo.derribo ? 2 : 1]; }); }
  function mas(x) { return x > 0 ? x : 0; }

  function calcular(e) {
    var tipo = obra(e.obra), m2 = mas(e.m2), ratio = mas(e.ratio), total = m2 * ratio, avisos = [];
    var excavado = mas(e.excavado), suelo = SUELOS[e.suelo] || SUELOS[0], reutilizado = Math.min(mas(e.reutilizado), 100);
    var cabe = e.contenedor > 0 ? e.contenedor : 0;
    var filas = RESIDUOS.map(function (r, i) {
      var f = e.filas[i], t = r2(total * mas(f.pct) / 100), dens = mas(f.dens), pct = mas(f.pct);
      if (i === TIERRAS && excavado) {
        t = r2(excavado * (1 - reutilizado / 100) * suelo.banco);
        dens = suelo.suelta;
        pct = null;
      }
      var m3 = dens ? r2(t / dens) : 0, precio = f.precio >= 0 ? f.precio : null;
      return { residuo: r, pct: pct, dens: dens, t: t, m3: m3, precio: precio, importe: precio === null ? null : r2(t * precio),
               contenedores: cabe && t && !r.peligroso ? Math.ceil(m3 / cabe - 1e-9) : 0, sinDensidad: t > 0 && !dens,
               supera: r.umbral !== null && t > r.umbral, separar: t > 0 && (r.ley || r.peligroso || (r.umbral !== null && t > r.umbral)) };
    });
    function suma(campo, lista) { return r2(lista.reduce(function (s, f) { return s + (f[campo] || 0); }, 0)); }
    var conPeso = filas.filter(function (f) { return f.t > 0; });
    var sumaPct = r2(e.filas.reduce(function (s, f) { return s + mas(f.pct); }, 0));
    var valido = conPeso.length > 0, sinPrecio = conPeso.filter(function (f) { return f.precio === null; }).length;

    if (m2 && Math.abs(sumaPct - 100) > 0.005) avisos.push("Los porcentajes suman " + O.corto(sumaPct, 2) + " %, no 100 %.");
    if (filas.some(function (f) { return f.sinDensidad; })) avisos.push("Falta la densidad de algún residuo y su volumen sale a cero.");
    if (e.reutilizado > 100) avisos.push("No puedes reutilizar más del 100 % de lo excavado.");
    if (valido && tipo.id === "reforma") avisos.push("El ratio de reforma sirve para una reforma integral. En una parcial, mide lo que se quita y pon tu ratio.");
    if (valido && tipo.derribo) avisos.push("En demolición, rehabilitación, reparación o reforma falta el inventario de residuos peligrosos (amianto, por ejemplo), que hay que retirar aparte.");

    return { tipo: tipo, repartoPropio: e.filas.some(function (f, i) { return i !== TIERRAS && mas(f.pct) !== tipo.pct[i]; }), m2: m2, ratio: ratio, base: r2(total), fuente: e.fuente, filas: filas, conPeso: conPeso, valido: valido, sumaPct: sumaPct,
             t: suma("t", filas), m3: suma("m3", filas), tierras: filas[TIERRAS], peligrosos: filas[PELIGROSOS],
             excavado: excavado, reutilizado: reutilizado, suelo: suelo, contenedor: cabe,
             coste: valido && !sinPrecio ? suma("importe", filas) : null, sinPrecio: sinPrecio, avisos: avisos };
  }

  function deDonde(r) {
    var propio = r.ratio !== r.tipo.ratio, cuenta = r.m2 ? "Se estima " + (propio ? "un ratio de " : "con el ratio del anexo I del Decreto 112/2012 del País Vasco, ") + O.corto(r.ratio, 5) +
      " t por m² construido" + (propio ? ", adoptado por el técnico que suscribe" : "") + ", para " + O.corto(r.m2, 2) + " m² (" + r.tipo.nombre.charAt(0).toLowerCase() + r.tipo.nombre.slice(1) + "): " + O.es(r.base, 2) + " t. " + (r.repartoPropio ? "El reparto por materiales lo ha ajustado el técnico que suscribe. " : "El reparto por materiales es el del mismo anexo. ") : "";
    var tierras = r.excavado ? "Las tierras se miden aparte: " + O.corto(r.excavado, 2) + " m³ excavados, de los que se reutiliza el " + O.corto(r.reutilizado, 2) + " %, a " +
      O.corto(r.suelo.banco, 2) + " t/m³ en el terreno y " + O.corto(r.suelo.suelta, 2) + " t/m³ sueltas (" + r.suelo.nombre.toLowerCase() + ")." : "";
    return (cuenta + tierras).trim();
  }

  var FALTA = "[Completar] ";
  function informe(r) {
    if (!r.valido) return null;
    var B = [], F = r.conPeso;
    B.push({ h: "1. Estimación de la cantidad de residuos (artículo 4.1.a.1.º)" });
    B.push({ p: deDonde(r) + (r.fuente === "costumbre" ? " El volumen sale de las densidades de la tabla." : " El volumen es el aparente, con las densidades de la tabla.") });
    B.push({ tabla: { nombre: "Estimación de residuos por código LER", num: [2, 3, 4, 5], total: true, cab: ["LER", "Residuo", "% en peso", "Toneladas", "Densidad (t/m³)", "Volumen (m³)"],
      filas: F.map(function (f) { return [f.residuo.ler, f.residuo.nombre, f.pct === null ? "medido" : O.es(f.pct, 2), O.es(f.t, 2), O.es(f.dens, 2), O.es(f.m3, 2)]; })
        .concat([["", "Total", "", O.es(r.t, 2), "", O.es(r.m3, 2)]]) } });
    B.push({ h: "2. Medidas para la prevención de residuos en la obra (artículo 4.1.a.2.º)" });
    B.push({ p: FALTA + "Qué se hace en el proyecto y en la obra para generar menos: despiece y modulación, acopios protegidos, material devuelto al proveedor, retirada previa de lo que se pueda aprovechar." });
    B.push({ h: "3. Reutilización, valorización o eliminación (artículo 4.1.a.3.º)" });
    B.push({ p: "Destino previsto de cada residuo, que se confirmará en el plan de gestión con los gestores autorizados." });
    B.push({ tabla: { nombre: "Destino previsto de cada residuo", num: [2], cab: ["LER", "Residuo", "Toneladas", "Destino previsto"],
      filas: F.map(function (f) { return [f.residuo.ler, f.residuo.nombre, O.es(f.t, 2), f.residuo.destino]; }) } });
    B.push({ h: "4. Medidas para la separación de los residuos en obra (artículo 4.1.a.4.º)" });
    B.push({ p: "La Ley 7/2022 (artículo 30.2) obliga a clasificar los residuos no peligrosos, al menos, en madera, fracciones minerales, metales, vidrio, plástico y yeso, de forma preferente en el lugar donde se generan. El Real Decreto 105/2008 (artículo 5.5) fija además las cantidades a partir de las que cada fracción se separa por sí sola." });
    var S = F.filter(function (f) { return f.separar; });
    B.push({ tabla: { nombre: "Separación de residuos en obra", num: [1, 2].concat(r.contenedor ? [5] : []), cab: ["Fracción", "Toneladas", "Umbral RD 105/2008 (t)", "¿Lo supera?", "Hay que separarla por"].concat(r.contenedor ? ["Contenedores de " + O.corto(r.contenedor, 1) + " m³"] : []),
      filas: S.map(function (f) {
        var x = f.residuo;
        return [x.nombre, O.es(f.t, 2), x.umbral === null ? "sin umbral" : O.corto(x.umbral, 1), x.umbral === null ? "no se aplica" : f.supera ? "Sí" : "No",
                x.peligroso ? "ser peligroso, siempre aparte" : f.supera ? (x.ley ? "las dos normas" : "Real Decreto 105/2008") : "Ley 7/2022"].concat(r.contenedor ? [x.peligroso ? "según gestor" : String(f.contenedores)] : []);
      }) } });
    B.push({ h: "5. Planos de las instalaciones previstas (artículo 4.1.a.5.º)" });
    B.push({ p: FALTA + "Plano con la zona de acopio, los contenedores de cada fracción y el almacén de peligrosos." });
    B.push({ h: "6. Prescripciones del pliego (artículo 4.1.a.6.º)" });
    B.push({ p: FALTA + "Cómo se almacenan, manejan y separan los residuos y qué documentos entrega el poseedor." });
    B.push({ h: "7. Valoración del coste previsto (artículo 4.1.a.7.º)" });
    if (r.coste !== null) {
      B.push({ p: "Este importe va en el presupuesto del proyecto como capítulo independiente." });
      B.push({ tabla: { nombre: "Coste de la gestión de residuos", num: [2, 3, 4], total: true, cab: ["LER", "Residuo", "Toneladas", "€/t", "Importe (€)"],
        filas: F.map(function (f) { return [f.residuo.ler, f.residuo.nombre, O.es(f.t, 2), O.es(f.precio, 2), O.es(f.importe, 2)]; }).concat([["", "Total", O.es(r.t, 2), "", O.es(r.coste, 2)]]) } });
    } else {
      B.push({ p: FALTA + "Precio por tonelada de cada residuo, con transporte y canon, del gestor o de tu base de precios." });
    }
    if (r.tipo.derribo) {
      B.push({ h: "8. Inventario de residuos peligrosos (artículo 4.1.b)" });
      B.push({ p: FALTA + "Relación de los residuos peligrosos que se van a generar, su retirada selectiva y su envío a gestores autorizados." });
    }
    return B;
  }

  function hojas(r) {
    var F = r.conPeso, c = function (t) { return { t: t, e: "cabecera" }; }, primera = 9, ultima = primera + F.length - 1, total = ultima + 1;
    var A = [
      [{ t: "Estimación de residuos de la obra", e: "negrita" }],
      ["Tipo de obra", r.tipo.nombre],
      ["Superficie construida (m²)", { v: r.m2, e: "entrada" }],
      ["Ratio (t por m² construido)", { v: r.ratio, e: "cuatro" }],
      ["Total estimado con el ratio (t)", { v: r.base, f: "ROUND(B3*B4,2)", e: "dos" }],
      ["Tierras excavadas y no reutilizadas (m³ en el terreno)", { v: r.excavado * (1 - r.reutilizado / 100), e: "entrada" }, "t/m³ en el terreno", { v: r.suelo.banco, e: "entrada" }],
      [],
      [c("Residuo"), c("LER"), c("% en peso"), c("Toneladas"), c("Densidad (t/m³)"), c("Volumen (m³)"), c("Umbral RD 105/2008 (t)"), c("¿Lo supera?"), c("€/t"), c("Importe (€)"), c("Destino previsto")]
    ];
    F.forEach(function (f, i) {
      var n = primera + i, x = f.residuo;
      A.push([x.nombre, x.ler, f.pct === null ? "medido" : { v: f.pct, e: "entrada" }, { v: f.t, f: f.pct === null ? "ROUND(B6*D6,2)" : "ROUND(B$3*B$4*C" + n + "/100,2)", e: "dos" },
        { v: f.dens, e: "entrada" }, { v: f.m3, f: "IF(E" + n + ">0,ROUND(D" + n + "/E" + n + ",2),0)", e: "dos" }, x.umbral === null ? "sin umbral" : { v: x.umbral, e: "dos" },
        x.umbral === null ? "" : { t: f.supera ? "Sí" : "No", f: "IF(D" + n + ">G" + n + ',"Sí","No")' }, { v: f.precio, e: "entrada" },
        { v: f.importe || 0, f: "ROUND(D" + n + "*I" + n + ",2)", e: "dos" }, x.destino]);
    });
    function s(col, v) { return { v: v, f: "SUM(" + col + primera + ":" + col + ultima + ")", e: "dosNegrita" }; }
    A.push([{ t: "Total", e: "negrita" }, "", "", s("D", r.t), "", s("F", r.m3), "", "", "", s("J", r.coste !== null ? r.coste : r2(F.reduce(function (a, f) { return a + (f.importe || 0); }, 0)))]);
    A.push([], [{ t: deDonde(r) }], [{ t: "Las celdas en amarillo son los datos: cámbialas y se recalcula todo." }], [{ t: "Hecho con la herramienta gratuita de " + ENLACE }]);
    return [{ nombre: "Residuos", anchos: [50, 34, 18, 13, 11, 13, 14, 11, 11, 13, 48], filas: A, total: total }];
  }

  var api = { RESIDUOS: RESIDUOS, OBRAS: OBRAS, SUELOS: SUELOS, TIERRAS: TIERRAS, obra: obra, densidades: densidades, calcular: calcular, informe: informe, hojas: hojas };
  if (typeof module === "object" && module.exports) module.exports = api;
  else raiz.Residuos = api;
})(this);
