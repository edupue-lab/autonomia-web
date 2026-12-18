(function () {
  "use strict";

  var MAX_BYTES = 25 * 1024 * 1024;
  var MAX_POR_GRUPO = 12;
  var EJEMPLO_B64 = "flZ8QVVUT05PTUlBfEZJRUJEQy0zLzIwMjB8RWplbXBsbyBpbnZlbnRhZG98UmVmb3JtYSBkZSB2aXZpZW5kYSAoZWplbXBsbyl8QU5TSXx8MnwNCn5LfDJcMlwzXDJcMlwyXDJcRVVSXHwwXDEzXDZcMFwyMXwNCn5DfE9CUkEjI3x8UmVmb3JtYSBkZSB2aXZpZW5kYSBlbiBwbGFudGEgYmFqYSAoZWplbXBsbyBpbnZlbnRhZG8pfDQ0NzYuNjZ8MTgxMjI2fDB8DQp+Q3xDMDEjfHxEZW1vbGljaW9uZXN8MHwxODEyMjZ8MHwNCn5DfEMwMiN8fEFsYmHxaWxlcu1hfDB8MTgxMjI2fDB8DQp+Q3xDMDMjfHxSZXZlc3RpbWllbnRvcyB5IGFjYWJhZG9zfDB8MTgxMjI2fDB8DQp+Q3xDMDQjfHxJbnN0YWxhY2lvbmVzfDB8MTgxMjI2fDB8DQp+Q3xDMDUjfHxTZWd1cmlkYWQgeSBzYWx1ZHwwfDE4MTIyNnwwfA0KfkN8TU8wMXxofE9maWNpYWwgMaogZGUgY29uc3RydWNjafNufDIxLjUwfDE4MTIyNnwxfA0KfkN8TU8wMnxofFBl824gb3JkaW5hcmlvfDE4LjIwfDE4MTIyNnwxfA0KfkN8TVEwMXxofE1hcnRpbGxvIGVs6WN0cmljb3wzLjEwfDE4MTIyNnwyfA0KfkN8TVQwMXx1fExhZHJpbGxvIGh1ZWNvIGRvYmxlIDI0eDExLDV4OCBjbXwwLjMyfDE4MTIyNnwzfA0KfkN8TVQwMnxtM3xNb3J0ZXJvIGRlIGNlbWVudG8gTS01fDkyLjQwfDE4MTIyNnwzfA0KfkN8TVQwM3xtMnxBenVsZWpvIGNlcuFtaWNvIDIweDIwIGNtfDExLjgwfDE4MTIyNnwzfA0KfkN8TVQwNHxtMnxCYWxkb3NhIGRlIGdyZXMgcG9yY2Vs4W5pY28gNjB4NjAgY218MTguOTB8MTgxMjI2fDN8DQp+Q3xNVDA1fGx8UGludHVyYSBwbOFzdGljYSBsaXNhIG1hdGV8NC4yMHwxODEyMjZ8M3wNCn5DfEUwMS4wMXxtMnxEZW1vbGljafNuIGRlIHRhYmlxdWUgZGUgbGFkcmlsbG8gaHVlY298Ny44M3wxODEyMjZ8MHwNCn5DfEUwMS4wMnxtMnxMZXZhbnRhZG8gZGUgc29sYWRvIGNlcuFtaWNvIGV4aXN0ZW50ZXw1LjE4fDE4MTIyNnwwfA0KfkN8RTAyLjAxfG0yfFRhYmlxdWUgZGUgbGFkcmlsbG8gaHVlY28gZG9ibGUsIG1vcnRlcm8gTS01fDI1Ljg0fDE4MTIyNnwwfA0KfkN8RTAyLjAyfG0yfFJlY3JlY2lkbyBkZSBtb3J0ZXJvIGRlIDQgY20gcGFyYSBzb2xhZG98OS4zOXwxODEyMjZ8MHwNCn5DfEUwMi4wM3x1fEF5dWRhcyBkZSBhbGJh8WlsZXLtYSBhIGluc3RhbGFjaW9uZXN8MTgwLjAwfDE4MTIyNnwwfA0KfkN8RTAzLjAxfG0yfEFsaWNhdGFkbyBjb24gYXp1bGVqbyBjZXLhbWljbyAyMHgyMCBjbXwyNy44NnwxODEyMjZ8MHwNCn5DfEUwMy4wMnxtMnxQYXZpbWVudG8gZGUgZ3JlcyBwb3JjZWzhbmljbyA2MHg2MCBjbXwzMy41M3wxODEyMjZ8MHwNCn5DfEUwMy4wM3xtMnxQaW50dXJhIHBs4XN0aWNhIGxpc2EgZW4gcGFyZWRlcywgZG9zIG1hbm9zfDkuODB8MTgxMjI2fDB8DQp+Q3xFMDQuMDF8dXxQdW50byBkZSBsdXogc2VuY2lsbG98MHwxODEyMjZ8MHwNCn5DfEUwNC4wMnx1fFRvbWEgZGUgYWd1YSBmcu1hIHkgY2FsaWVudGUgcGFyYSBsYXZhYm98fDE4MTIyNnwwfA0KfkR8T0JSQSMjfEMwMSNcMVwxXEMwMiNcMVwxXEMwMyNcMVwxXEMwNCNcMVwxXEMwNSNcMVwxXHwNCn5EfEMwMSN8RTAxLjAxXDFcMTguNVxFMDEuMDJcMVw0Mlx8DQp+RHxDMDIjfEUwMi4wMVwxXDIyXEUwMi4wMlwxXDQ4XEUwMi4wM1wxXDBcfA0KfkR8QzAzI3xFMDMuMDFcMVwyNi42XEUwMy4wMlwxXDQyXEUwMy4wM1wxXDk2LjVcfA0KfkR8QzA0I3xFMDQuMDFcMVw5XEUwNC4wMlwxXDJcfA0KfkR8RTAxLjAxfE1PMDJcMVwwLjM1XE1RMDFcMVwwLjQ3XHwNCn5EfEUwMS4wMnxNTzAyXDFcMC4yNFxNUTAxXDFcMC4yNlx8DQp+RHxFMDIuMDF8TU8wMVwxXDAuNjJcTU8wMlwxXDAuMzFcTVQwMVwxXDE4XE1UMDJcMVwwLjAxMlx8DQp+RHxFMDIuMDJ8TU8wMVwxXDAuMThcTU8wMlwxXDAuMDlcTVQwMlwxXDAuMDQyXHwNCn5EfEUwMy4wMXxNTzAxXDFcMC41NVxNTzAyXDFcMC4yXE1UMDNcMVwxLjA1XE1UOTlcMVwwLjZcfA0KfkR8RTAzLjAyfE1PMDFcMVwwLjQ1XE1PMDJcMVwwLjIyXE1UMDRcMVwxLjA1XHwNCn5EfEUwMy4wM3xNTzAxXDFcMC4yMVxNVDA1XDFcMC4yNVx8DQp+TXxDMDEjXEUwMS4wMXwxfDE4LjV8XENvY2luYVwxXDMuNzBcXDIuNTBcXEJh8W9cMVwzLjcwXFwyLjUwXHwNCn5NfEMwMSNcRTAxLjAyfDF8NDJ8XFNhbPNuXDFcNi4wMFw0LjAwXFxcQ29jaW5hXDFcNC41MFw0LjAwXFx8DQp+TXxDMDIjXEUwMi4wMXwxfDIyfFxOdWV2byBiYfFvXDJcMy4yMFxcMi41MFxcQXJtYXJpb1wxXDIuNDBcXDIuNTBcfA0Kfk18QzAyI1xFMDIuMDJ8MXw0OHxcU2Fs825cMVw2LjAwXDQuMDBcXFxDb2NpbmFcMVw0LjgwXDQuNTBcXHwNCn5NfEMwMyNcRTAzLjAxfDF8MjYuNnxcQmHxb1wxXDEwLjY0XFwyLjUwXHwNCn5NfEMwMyNcRTAzLjAyfDF8NDJ8XFNhbPNuXDFcNi4wMFw0LjAwXFxcQ29jaW5hXDFcNC41MFw0LjAwXFx8DQp+TXxDMDMjXEUwMy4wM3wxfDk2LjV8XFNhbPNuXDFcMjAuMDBcXDIuNjBcXERvcm1pdG9yaW9cMVwxNy4xMlxcMi42MFx8DQp+VHxFMDMuMDJ8UGF2aW1lbnRvIGRlIGJhbGRvc2EgZGUgZ3JlcyBwb3JjZWzhbmljbyByZWN0aWZpY2FkbyBkZSA2MHg2MCBjbSwgcmVjaWJpZG8gY29uIGFkaGVzaXZvIGNlbWVudG9zbyBDMi58DQo=";

  var form = document.querySelector(".bc-calc");
  if (!form || !window.BC3 || !window.BC3Excel) return;
  var entrada = form.querySelector("#bc-archivo"), zona = form.querySelector("[data-zona]");
  var estado = form.querySelector("[data-estado]"), botonExcel = form.querySelector("[data-excel]");
  var cajaAvisos = form.querySelector("[data-avisos]"), conPct = form.querySelector("[data-con-pct]");
  var notaPct = form.querySelector("[data-nota-pct]"), notaBase = notaPct.textContent;
  var actual = null;

  function sale(nombre, texto) { var el = form.querySelector('[data-sale="' + nombre + '"]'); if (el) el.textContent = texto; }
  function euros(d) { return BC3.texto(d) + " €"; }
  function avisar(t) { estado.textContent = t; }

  function bytesDeEjemplo() {
    var b = atob(EJEMPLO_B64), out = new Uint8Array(b.length);
    for (var i = 0; i < b.length; i++) out[i] = b.charCodeAt(i);
    return out;
  }

  function pareceBC3(bytes) {
    var cab = "";
    for (var i = 0; i < Math.min(bytes.length, 4096); i++) cab += String.fromCharCode(bytes[i]);
    return /~[VCK]\|/.test(cab);
  }

  function porcentajes() {
    var o = {};
    ["gg", "bi", "iva"].forEach(function (k) {
      var el = form.querySelector("#bc-" + k), v = el.value.trim().replace(/\s|%/g, "");
      var ok = !v || (BC3.dec(v) !== null && Number(v.replace(",", ".")) >= 0 && Number(v.replace(",", ".")) <= 100);
      el.setAttribute("aria-invalid", ok ? "false" : "true");
      if (v && ok) o[k] = v;
    });
    return o;
  }

  function limpiar() {
    while (cajaAvisos.firstChild) cajaAvisos.removeChild(cajaAvisos.firstChild);
  }

  function pintar(r) {
    var partidas = 0, capitulos = 0;
    r.filas.forEach(function (f) { if (f.tipo === "partida") partidas++; else if (f.tipo === "capitulo") capitulos++; });
    sale("pem", euros(r.resumen.pem));
    sale("capitulos", String(capitulos));
    sale("partidas", String(partidas));
    sale("avisos", r.avisos.length ? String(r.avisos.length) : "Nada");
    var hayPct = r.resumen.total !== undefined;
    conPct.hidden = !hayPct;
    if (hayPct) ["gastos_generales", "beneficio_industrial", "ejecucion_por_contrata", "iva", "total"].forEach(function (k) { sale(k, euros(r.resumen[k])); });
    var p = r.porcentajes_del_fichero || {};
    notaPct.textContent = (p.gg || p.bi || p.iva)
      ? "Tu archivo guarda gastos generales del " + (p.gg || "0") + " %, beneficio industrial del " + (p.bi || "0") +
        " % e IVA del " + (p.iva || "0") + " %. Solo se aplican si los escribes."
      : notaBase;

    limpiar();
    if (!r.avisos.length) {
      var ok = document.createElement("p");
      ok.textContent = "Los precios, las mediciones y los totales cuadran consigo mismos.";
      cajaAvisos.appendChild(ok);
      return;
    }
    var grupos = {};
    r.avisos.forEach(function (a) { (grupos[a.tipo] = grupos[a.tipo] || []).push(a); });
    BC3Excel.ORDEN.forEach(function (tipo) {
      var lista = grupos[tipo];
      if (!lista) return;
      var t = document.createElement("h2");
      t.className = "bc-grupo";
      t.textContent = (BC3Excel.ETIQUETA[tipo] || tipo) + " (" + lista.length + ")";
      var ul = document.createElement("ul");
      ul.className = "cc-avisos";
      lista.slice(0, MAX_POR_GRUPO).forEach(function (a) {
        var li = document.createElement("li");
        li.textContent = a.texto;
        ul.appendChild(li);
      });
      if (lista.length > MAX_POR_GRUPO) {
        var mas = document.createElement("li");
        mas.textContent = "Y " + (lista.length - MAX_POR_GRUPO) + " más en la hoja «Revisar» del Excel.";
        ul.appendChild(mas);
      }
      cajaAvisos.appendChild(t);
      cajaAvisos.appendChild(ul);
    });
  }

  var EJEMPLO = "presupuesto-ejemplo.bc3";
  function procesar(bytes, nombre) {
    botonExcel.disabled = true;
    if (!bytes.length) { avisar("El archivo está vacío."); return; }
    if (bytes.length > MAX_BYTES) { avisar("El archivo pasa de 25 MB. Exporta solo el presupuesto, sin la base de precios entera."); return; }
    if (!pareceBC3(bytes)) { avisar("Esto no parece un BC3: no empieza con los registros del formato FIEBDC-3. En tu programa se exporta con «Exportar» y el formato FIEBDC-3 (.bc3)."); return; }
    avisar("Leyendo " + nombre + "…");
    setTimeout(function () {
      try {
        var r = BC3.leer(bytes, porcentajes());
        if (!r.filas.length) { avisar("No se encuentra ningún capítulo en el archivo: puede que esté incompleto."); limpiar(); return; }
        actual = { bytes: bytes, nombre: nombre, r: r };
        pintar(r);
        botonExcel.disabled = false;
        avisar(nombre === EJEMPLO
          ? "Este es el presupuesto de ejemplo, inventado y con ocho errores puestos a propósito. Elige tu BC3 para ver el tuyo."
          : "Listo. " + nombre + " se ha leído en tu navegador y no se ha enviado a ningún sitio.");
      } catch (e) {
        actual = null;
        avisar(e && e.message === "demasiadas-filas"
          ? "El presupuesto tiene demasiadas filas para leerlo aquí."
          : "No se ha podido leer el archivo. Si lo exportó tu programa, prueba a exportarlo de nuevo en FIEBDC-3.");
      }
    }, 30);
  }

  function leerArchivo(f) {
    if (!f) return;
    if (f.size > MAX_BYTES) { avisar("El archivo pasa de 25 MB. Exporta solo el presupuesto, sin la base de precios entera."); return; }
    if (!/\.bc3$/i.test(f.name)) { avisar("Elige un archivo terminado en .bc3, que es el que exporta tu programa en formato FIEBDC-3."); return; }
    f.arrayBuffer().then(function (b) { procesar(new Uint8Array(b), f.name); },
      function () { avisar("No se ha podido abrir el archivo."); });
  }

  entrada.addEventListener("change", function () { leerArchivo(entrada.files[0]); entrada.value = ""; });
  ["dragenter", "dragover"].forEach(function (ev) {
    zona.addEventListener(ev, function (e) { e.preventDefault(); zona.classList.add("bc-encima"); });
  });
  ["dragleave", "drop"].forEach(function (ev) {
    zona.addEventListener(ev, function (e) { e.preventDefault(); zona.classList.remove("bc-encima"); });
  });
  zona.addEventListener("drop", function (e) { leerArchivo(e.dataTransfer && e.dataTransfer.files[0]); });
  window.addEventListener("dragover", function (e) { e.preventDefault(); });
  window.addEventListener("drop", function (e) { e.preventDefault(); });

  form.querySelector("[data-ejemplo]").addEventListener("click", function () {
    procesar(bytesDeEjemplo(), EJEMPLO);
  });
  form.querySelector("[data-bajar-ejemplo]").addEventListener("click", function () {
    descargar(new Blob([bytesDeEjemplo()], { type: "application/octet-stream" }), EJEMPLO);
  });
  procesar(bytesDeEjemplo(), EJEMPLO);
  ["gg", "bi", "iva"].forEach(function (k) {
    form.querySelector("#bc-" + k).addEventListener("change", function () {
      if (actual) procesar(actual.bytes, actual.nombre);
      else porcentajes();
    });
  });
  form.addEventListener("submit", function (e) { e.preventDefault(); });

  function descargar(blob, nombre) {
    var url = URL.createObjectURL(blob), a = document.createElement("a");
    a.href = url;
    a.download = nombre;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
  }

  botonExcel.addEventListener("click", function () {
    if (!actual) return;
    botonExcel.disabled = true;
    avisar("Preparando el Excel…");
    var nombre = actual.nombre.replace(/\.bc3$/i, "").replace(/[^\w.\- ]+/g, "_").slice(0, 80) || "presupuesto";
    BC3Excel.libro(actual.r, actual.nombre, BC3).then(function (bytes) {
      descargar(new Blob([bytes], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }), nombre + "-revisado.xlsx");
      avisar("Excel descargado: " + nombre + "-revisado.xlsx.");
      botonExcel.disabled = false;
    }, function () {
      avisar("No se ha podido preparar el Excel.");
      botonExcel.disabled = false;
    });
  });
})();
