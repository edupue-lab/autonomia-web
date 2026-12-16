(function () {
  var boton = document.querySelector("[data-plantilla-testigos]");
  if (!boton) return;
  var COLUMNAS = ["testigo", "portal o fuente", "enlace", "fecha de consulta", "copia del anuncio guardada",
    "provincia", "municipio", "código postal", "calle", "número", "referencia catastral",
    "superficie útil (m2)", "superficie construida sin partes comunes (m2)", "superficie adoptada (m2)",
    "fuente de cada superficie", "precio ofertado", "descuento por negociación", "comisión de intermediación",
    "otros factores", "precio recortado usado", "visitado (sí/no)", "variables de homogeneización", "notas"];
  boton.addEventListener("click", function () {
    var filas = [COLUMNAS.join(";")];
    for (var i = 1; i <= 6; i++) filas.push(i + new Array(COLUMNAS.length).join(";"));
    var blob = new Blob(["﻿" + filas.join("\r\n") + "\r\n"], { type: "text/csv;charset=utf-8" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "testigos-plantilla.csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  });
})();
