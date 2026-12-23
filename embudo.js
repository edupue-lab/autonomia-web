(function (d, w) {
  "use strict";
  var cuerpo = d.body;
  if (!cuerpo) return;
  var pagina = cuerpo.getAttribute("data-pagina") || "";
  var destino = cuerpo.getAttribute("data-cuenta") || "";
  if (!pagina || !destino) return;
  if (!/^https:\/\//.test(destino)) {
    destino = (w.location.pathname.indexOf("/autonomia/") === 0 ? "/autonomia" : "") + "/cuenta";
  }
  var q = new URLSearchParams(w.location.search);
  var origen = (q.get("o") || q.get("utm_source") || "").toLowerCase();
  if (!/^[a-z0-9][a-z0-9-]{0,39}$/.test(origen)) origen = "";

  if (origen) {
    [].forEach.call(d.querySelectorAll("a[href='./#contacto']"), function (a) {
      a.setAttribute("href", "./?o=" + origen + "#contacto");
    });
    var formulario = d.getElementById("formulario");
    if (formulario && !formulario.querySelector("input[name='o']")) {
      var campo = d.createElement("input");
      campo.type = "hidden"; campo.name = "o"; campo.value = origen;
      formulario.appendChild(campo);
    }
  }

  function cuenta(evento, extra) {
    var url = destino + "?p=" + encodeURIComponent(pagina) + "&e=" + evento + (origen ? "&o=" + origen : "") + (extra || "");
    try {
      if (navigator.sendBeacon && navigator.sendBeacon(url)) return;
      if (w.fetch) w.fetch(url, { method: "POST", keepalive: true, mode: "no-cors" });
    } catch (e) {   }
  }

  if (pagina === "portada" && d.visibilityState !== "prerender") {
    var desde = "";
    try { desde = d.referrer ? new URL(d.referrer).hostname.toLowerCase() : ""; } catch (e) { desde = ""; }
    cuenta("visita", /^[a-z0-9][a-z0-9.-]{0,38}$/.test(desde) ? "&r=" + desde : "");
  }

  d.addEventListener("click", function (ev) {
    var a = ev.target && ev.target.closest ? ev.target.closest("a[href]") : null;
    if (!a) return;
    var href = a.getAttribute("href") || "";
    if (href.indexOf("https://wa.me/") === 0) cuenta("whatsapp");
    else if (href.indexOf("sms:") === 0) cuenta("sms");
    else if (pagina !== "dossier" && /(^|\/)dossier\.html(#|$)/.test(href)) cuenta("dossier");
    else {
      var pdf = /(^|\/)ejemplos\/([A-Za-z0-9-]+\.pdf)$/.exec(href);
      if (pdf) cuenta("descarga", "&d=" + pdf[2]);
    }
  }, true);
})(document, window);
