(function () {
  "use strict";
  var form = document.querySelector("[data-sombras]");
  if (!form) return;
  var SVG = "http://www.w3.org/2000/svg";
  var caja = document.querySelector("[data-resultado]");
  var estado = form.querySelector("[data-estado]");
  var boton = form.querySelector("[data-calcular]");
  var ultimo = null;
  var estadoRes = caja.querySelector("[data-estado-res]");

  function es(v, dec) {
    var n = Number(v);
    return n.toLocaleString("es-ES", { minimumFractionDigits: dec === undefined ? 1 : dec,
                                         maximumFractionDigits: dec === undefined ? 1 : dec }).replace("-", "−");
  }
  function el(tag, clase, texto) {
    var e = document.createElement(tag);
    if (clase) e.className = clase;
    if (texto !== undefined) e.textContent = texto;
    return e;
  }
  function svg(tag, attrs, padre) {
    var e = document.createElementNS(SVG, tag);
    Object.keys(attrs || {}).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    if (padre) padre.appendChild(e);
    return e;
  }
  function vaciar(e) { while (e.firstChild) e.removeChild(e.firstChild); }
  function ce3x(norte) { var a = ((norte - 180) % 360 + 540) % 360 - 180; return a === -180 ? 180 : a; }
  function rel(alfa, base) { return ((alfa - base) % 360 + 540) % 360 - 180; }
  var NOMBRES = { "S": "sur", "SE": "sureste", "E": "este", "SO": "suroeste", "O": "oeste", "N": "norte",
                  "N (hacia NE)": "norte, hacia el noreste", "N (hacia NO)": "norte, hacia el noroeste" };

  function plano(p) {
    var lienzo = caja.querySelector("[data-plano]");
    vaciar(lienzo);
    var pts = p.huella.concat.apply(p.huella, p.vecinos);
    var xs = pts.map(function (q) { return q[0]; }), ys = pts.map(function (q) { return q[1]; });
    var m = 14, x0 = Math.min.apply(null, xs) - m, x1 = Math.max.apply(null, xs) + m;
    var y0 = Math.min.apply(null, ys) - m, y1 = Math.max.apply(null, ys) + m;
    lienzo.setAttribute("viewBox", [x0, -y1, x1 - x0, y1 - y0].join(" "));
    function camino(anillo) {
      return anillo.map(function (q, i) { return (i ? "L" : "M") + q[0] + " " + (-q[1]); }).join(" ") + "Z";
    }
    p.vecinos.forEach(function (v) { svg("path", { d: camino(v), "class": "cs-vecino" }, lienzo); });
    svg("path", { d: camino(p.huella) + p.patios.map(camino).join(" "), "class": "cs-huella",
                  "fill-rule": "evenodd" }, lienzo);
    var r = Math.max(2.6, (x1 - x0) / 26);
    p.fachadas.forEach(function (f) {
      if (f.medianera) return;
      var a = f.acimut * Math.PI / 180, cx = f.x + Math.sin(a) * r * 2.2, cy = -(f.y + Math.cos(a) * r * 2.2);
      svg("circle", { cx: cx, cy: cy, r: r, "class": "cs-marca" }, lienzo);
      var t = svg("text", { x: cx, y: cy, "class": "cs-marca-n", "font-size": r * 1.15,
                            "text-anchor": "middle", "dominant-baseline": "central" }, lienzo);
      t.textContent = f.n;
    });
    var nx = x1 - r * 2, ny = -y1 + r * 1.2;
    svg("path", { d: "M" + nx + " " + (ny + r * 3) + " L" + nx + " " + ny + " M" + (nx - r * 0.7) + " " + (ny + r) +
                  " L" + nx + " " + ny + " L" + (nx + r * 0.7) + " " + (ny + r), "class": "cs-norte",
                  "stroke-width": r * 0.22 }, lienzo);
    var tn = svg("text", { x: nx - r * 1.4, y: ny + r * 1.3, "class": "cs-norte-t", "font-size": r * 1.3,
                           "text-anchor": "middle" }, lienzo);
    tn.textContent = "N";
  }

  function grafico(f) {
    var W = 640, H = 230, mi = 38, md = 30, ma = 12, mb = 34;
    var top = Math.max(30, Math.ceil((Math.max.apply(null, f.perfil.concat([0])) + 5) / 10) * 10);
    var g = svg("svg", { viewBox: "0 0 " + W + " " + H, role: "img", "class": "cs-grafico",
                         "aria-label": "Perfil del horizonte de la fachada " + f.n + " y los planos que lo cubren" });
    function X(r) { return mi + (r + 90) / 180 * (W - mi - md); }
    function Y(b) { return H - mb - b / top * (H - ma - mb); }
    for (var b = 0; b <= top; b += 10) {
      svg("line", { x1: mi, x2: W - md, y1: Y(b), y2: Y(b), "class": "cs-rejilla" }, g);
      var tb = svg("text", { x: mi - 6, y: Y(b) + 4, "text-anchor": "end", "class": "cs-eje" }, g);
      tb.textContent = b + "°";
    }
    [-90, -45, 0, 45, 90].forEach(function (r) {
      var t = svg("text", { x: X(r), y: H - mb + 18, "text-anchor": "middle", "class": "cs-eje" }, g);
      t.textContent = "α " + es(ce3x(f.acimut + r), 0) + "°";
    });
    f.planos.forEach(function (p) {
      var r1 = rel(p[0], f.acimut_ce3x), r2 = rel(p[1], f.acimut_ce3x);
      if (r2 < r1) r2 += 360;
      svg("path", { d: "M" + X(r1) + " " + Y(0) + " L" + X(r1) + " " + Y(p[2]) + " L" + X(r2) + " " + Y(p[3]) +
                    " L" + X(r2) + " " + Y(0) + "Z", "class": "cs-plano-area" }, g);
    });
    var d = f.perfil.map(function (b, i) { return (i ? "L" : "M") + X(-89.5 + i) + " " + Y(b); }).join(" ");
    svg("path", { d: d, "class": "cs-perfil" }, g);
    return g;
  }

  function fachada(f) {
    var s = el("section", "cs-fachada");
    s.setAttribute("aria-labelledby", "cs-f" + f.n);
    var h = el("h3", "", "Fachada " + f.n + ", " + (NOMBRES[f.orientacion] || f.orientacion));
    h.id = "cs-f" + f.n;
    s.appendChild(h);
    s.appendChild(el("p", "", "Mira a " + es(f.acimut_ce3x) + "° en el convenio de CE3X (" + es(f.acimut) +
      "° desde el norte) y mide " + es(f.largo) + " m. El punto de cálculo está a " + es(f.altura) +
      " m sobre la calle. Son " + f.planos.length + " planos y se separan como mucho " + es(f.error_max) +
      "° del perfil medido."));
    s.appendChild(grafico(f));
    var marco = el("div", "cc-tabla-marco");
    var t = el("table", "cc-tabla cs-tabla");
    var cap = el("caption", "oculto-visual", "Planos de la fachada " + f.n + " para CE3X");
    t.appendChild(cap);
    var cab = el("thead"), fila = el("tr");
    ["Plano", "α1", "α2", "β1", "β2"].forEach(function (c, i) {
      var th = el("th", i ? "cc-num" : "", c);
      th.setAttribute("scope", "col");
      fila.appendChild(th);
    });
    cab.appendChild(fila);
    t.appendChild(cab);
    var cuerpo = el("tbody");
    f.planos.forEach(function (p, i) {
      var tr = el("tr");
      tr.appendChild(el("td", "", String(i + 1)));
      p.forEach(function (v) { tr.appendChild(el("td", "cc-num", es(v))); });
      cuerpo.appendChild(tr);
    });
    t.appendChild(cuerpo);
    marco.appendChild(t);
    s.appendChild(marco);
    var avisos = f.avisos.slice();
    if (f.arbolado.length) {
      avisos.push("Arbolado por encima de los edificios, que no hemos metido en los planos: " +
        f.arbolado.map(function (a) { return "de α " + es(a[0]) + "° a " + es(a[1]) + "° (hasta " + es(a[2]) + "°)"; })
          .join("; ") + ".");
    }
    if (avisos.length) {
      var ul = el("ul", "cc-avisos");
      avisos.forEach(function (a) { ul.appendChild(el("li", "", a)); });
      s.appendChild(ul);
    }
    return s;
  }

  function filas() {
    var out = [["Fachada", "Orientación", "Acimut CE3X", "Plano", "α1", "α2", "β1", "β2"]];
    ultimo.fachadas.forEach(function (f) {
      f.planos.forEach(function (p, i) {
        out.push([f.n, f.orientacion, es(f.acimut_ce3x), i + 1].concat(p.map(function (v) { return es(v); })));
      });
    });
    return out;
  }

  function pintar(r) {
    ultimo = r;
    caja.querySelector("[data-titulo]").textContent = "Las fachadas de " + r.rc;
    var alt = r.altura, de = { tuya: "la que has puesto", vuelo: "la mitad de la altura del edificio medida en el vuelo",
                              plantas: "la mitad de la altura que dan sus plantas en el Catastro, a 3 m por planta" };
    caja.querySelector("[data-resumen]").textContent = (r.direccion ? "Catastro: " + r.direccion + ". " : "") +
      "Punto de cálculo a " + es(alt.valor) + " m sobre la calle, que es " + de[alt.origen] + "." +
      (r.medianeras.length ? " Las fachadas " + r.medianeras.join(", ") + " son medianeras y no llevan patrón." : "");
    plano(r.plano);
    var av = caja.querySelector("[data-avisos]");
    vaciar(av);
    r.avisos.forEach(function (a) { av.appendChild(el("li", "", a)); });
    var lista = caja.querySelector("[data-fachadas]");
    vaciar(lista);
    r.fachadas.forEach(function (f) { lista.appendChild(fachada(f)); });
    caja.querySelector("[data-fuentes]").textContent = "Fuentes: " + r.fuentes.join("; ") + ". Consulta del " +
      r.fecha.split("-").reverse().join("/") + ".";
    caja.hidden = false;
    caja.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }

  function decir(texto) { estado.textContent = texto; }

  function calcular() {
    var rc = form.rc.value.replace(/[\s.-]/g, "").toUpperCase();
    form.rc.value = rc;
    if (!/^[0-9A-Z]{14}([0-9]{4}[A-Z]{2})?$/.test(rc)) {
      form.rc.setAttribute("aria-invalid", "true");
      decir("Revisa la referencia catastral: son 14 o 20 letras y cifras, como 5629101YJ2752H.");
      form.rc.focus();
      return;
    }
    form.rc.removeAttribute("aria-invalid");
    boton.disabled = true;
    decir("Calculando. Suele tardar entre 5 y 20 segundos, porque pedimos los datos al Catastro y al IGN en el momento.");
    var cuerpo = new URLSearchParams({ rc: rc, altura: form.altura.value.trim(), web: form.web.value });
    fetch(form.getAttribute("data-api"), { method: "POST", body: cuerpo, headers: { Accept: "application/json" } })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        if (!d.ok) { decir(d.motivo || "No ha salido el cálculo. Prueba de nuevo en un rato."); return; }
        decir("");
        pintar(d);
      })
      .catch(function () { decir("No hemos podido conectar con el servidor. Revisa tu conexión y prueba otra vez."); })
      .then(function () { boton.disabled = false; });
  }

  form.addEventListener("submit", function (e) { e.preventDefault(); calcular(); });
  form.querySelector("[data-ejemplo]").addEventListener("click", function (e) {
    form.rc.value = e.currentTarget.getAttribute("data-ejemplo");
    form.altura.value = "";
    calcular();
  });
  caja.querySelector("[data-copiar]").addEventListener("click", function () {
    var texto = filas().map(function (f) { return f.join("\t"); }).join("\n");
    navigator.clipboard.writeText(texto).then(function () {
      estadoRes.textContent = "Copiado. Lo puedes pegar en una hoja de cálculo para tenerlo a mano al rellenar CE3X.";
    }, function () { estadoRes.textContent = "Tu navegador no nos deja copiar. Usa el botón de descargar en CSV."; });
  });
  caja.querySelector("[data-csv]").addEventListener("click", function () {
    var csv = filas().map(function (f) {
      return f.map(function (c) { return '"' + String(c).replace(/"/g, '""') + '"'; }).join(";");
    }).join("\r\n");
    var a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" }));
    a.download = "patron-sombras-ce3x-" + ultimo.rc + ".csv";
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  });
})();
