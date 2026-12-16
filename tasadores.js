(function () {
  "use strict";
  var d = document, w = window, cuerpo = d.body;
  var pagina = cuerpo.getAttribute("data-pagina") || "";
  var destino = cuerpo.getAttribute("data-cuenta") || "";

  function origenDeLaUrl() {
    var m = /[?&]o=([^&#]*)/.exec(w.location.search);
    var o = m ? decodeURIComponent(m[1].replace(/\+/g, " ")).trim().toLowerCase() : "";
    return /^[a-z0-9][a-z0-9-]{0,39}$/.test(o) && !/\d{6}/.test(o) ? o : "";
  }
  var origen = origenDeLaUrl();
  [].forEach.call(d.querySelectorAll("[data-origen]"), function (i) { i.value = origen; });
  var contados = {};
  function cuenta(evento) {
    if (!destino || contados[evento]) return;
    contados[evento] = true;
    var url = destino + "?p=" + encodeURIComponent(pagina) + "&o=" + encodeURIComponent(origen || "directo") +
      "&e=" + encodeURIComponent(evento);
    try {
      if (navigator.sendBeacon && navigator.sendBeacon(url)) return;
      if (w.fetch) w.fetch(url, { method: "POST", keepalive: true, mode: "no-cors", credentials: "omit" });
    } catch (e) {   }
  }
  if (pagina === "tasadores") cuenta("visita");

  var calc = d.getElementById("tz-calc");
  if (calc) {
    var $ = function (id) { return d.getElementById(id); };
    var num = function (id, def) { var v = parseFloat(String($(id).value).replace(",", ".")); return isFinite(v) && v >= 0 ? v : def; };
    var redondea = function (h) { return h >= 10 ? Math.round(h) : Math.round(h * 2) / 2; };
    var formato = function (n) { return String(n).replace(".", ","); };
    var anterior = null, usada = false, espera = null;
    var calcula = function () {
      var t = Math.min(num("c-tasaciones", 0), 400);
      var cr = Math.min(num("c-croquis", 0), 600), inf = Math.min(num("c-informe", 0), 900);
      var qc = num("c-queda-croquis", 25) / 100, qi = num("c-queda-informe", 50) / 100;
      $("c-queda-croquis-v").textContent = Math.round(qc * 100);
      $("c-queda-informe-v").textContent = Math.round(qi * 100);
      var minutos = cr * (1 - qc) + inf * (1 - qi);
      var horas = redondea(t * minutos / 60);
      var salida = $("c-horas");
      salida.textContent = formato(horas);
      if (anterior !== null && anterior !== horas) {
        salida.classList.remove("tz-salta"); void salida.offsetWidth; salida.classList.add("tz-salta");
      }
      anterior = horas;
      $("c-detalle").textContent = minutos > 0
        ? "Son unos " + Math.round(minutos) + " minutos menos en cada tasación, contando que lo revisas tú."
        : "Con estos números no te ahorraríamos tiempo: pon lo que tardas hoy en el croquis y en el informe.";
      [].forEach.call(filas, function (fila, i) {
        var n = i + 1, sale = fila.querySelector("[data-soc-sale]");
        var cobro = num("s" + n + "-cobro", 0), gasto = num("s" + n + "-gasto", 0), total = num("s" + n + "-horas", 0);
        var nombre = String($("s" + n + "-nombre").value || "").trim();
        var con = nombre ? "Con " + nombre : "Con esta sociedad";
        if (!(cobro > 0 && total > 0)) { sale.textContent = ""; return; }
        if (total <= minutos / 60) {
          sale.textContent = con + ": las horas de la tasación entera no pueden ser menos que el tiempo que te " +
            "ahorraríamos. Revisa los números de arriba.";
          return;
        }
        var ahora = (cobro - gasto) / total, despues = (cobro - gasto) / (total - minutos / 60);
        sale.textContent = ahora <= 0
          ? con + ": el desplazamiento se come todo lo que te queda de la tasación."
          : con + ": hoy te sale la hora a unos " + Math.round(ahora) + " €, y con el papeleo preparado, a unos " +
            Math.round(despues) + " €.";
      });
    };
    var filas = calc.querySelectorAll("[data-soc-fila]"), mas = calc.querySelector("[data-soc-mas]");
    var ocultas = function () { return [].filter.call(filas, function (f) { return f.hidden; }); };
    if (mas) {
      mas.hidden = !ocultas().length;
      mas.addEventListener("click", function () {
        var siguiente = ocultas()[0];
        if (!siguiente) return;
        siguiente.hidden = false;
        siguiente.querySelector("input").focus();
        mas.hidden = !ocultas().length;
      });
    }
    calc.addEventListener("input", function () {
      calcula();
      if (!usada) {
        clearTimeout(espera);
        espera = setTimeout(function () { usada = true; cuenta("calculadora"); }, 1500);
      }
    });
    calc.addEventListener("submit", function (e) { e.preventDefault(); });
    calcula();
  }

  [].forEach.call(d.querySelectorAll("video[data-video]"), function (v) {
    v.addEventListener("timeupdate", function () {
      if (!v.duration) return;
      if (v.currentTime >= v.duration / 2) cuenta("video-mitad");
      if (v.currentTime >= v.duration - 1) cuenta("video-fin");
    });
    v.addEventListener("ended", function () { cuenta("video-fin"); });
  });

  function enviar(form, aviso, alAcabar) {
    form.addEventListener("submit", function (e) {
      if (!w.fetch || !w.URLSearchParams || !w.FormData) return;
      e.preventDefault();
      var boton = form.querySelector("button[type=submit]");
      var texto = boton ? boton.textContent : "";
      if (boton) { boton.disabled = true; boton.textContent = "Enviando…"; }
      if (aviso) { aviso.textContent = ""; aviso.classList.remove("tz-bien"); }
      w.fetch(form.action, { method: "POST", body: new URLSearchParams(new FormData(form)),
                              headers: { "Accept": "application/json" }, credentials: "omit" })
        .then(function (r) { return r.json(); })
        .then(function (res) {
          if (res && res.ok) return alAcabar();
          if (aviso) aviso.textContent = (res && res.motivo) || "No se ha podido enviar. Prueba otra vez, por favor.";
        })
        .catch(function () {
          if (aviso) aviso.textContent = "No hemos podido enviarlo: parece que no hay conexión. Lo que has escrito " +
            "sigue aquí; prueba otra vez dentro de un momento.";
        })
        .then(function () { if (boton) { boton.disabled = false; boton.textContent = texto; } });
    });
  }
  var contacto = d.querySelector("form[data-tz-form]");
  if (contacto) {
    contacto.addEventListener("submit", function () {
      var hueco = contacto.querySelector("[data-calculo]"), quiere = contacto.querySelector("[data-con-calculo]");
      if (!hueco) return;
      var v = function (id) { var el = d.getElementById(id); return el ? String(el.value || "").trim() : ""; };
      hueco.value = quiere && quiere.checked && calc
        ? ("tasaciones/mes " + v("c-tasaciones") + "; croquis " + v("c-croquis") + " min; informe " + v("c-informe") +
           " min; le queda croquis " + v("c-queda-croquis") + " %, informe " + v("c-queda-informe") + " %" +
           [1, 2, 3, 4, 5].map(function (n) {
             return v("s" + n + "-cobro") && v("s" + n + "-horas") ? "; sociedad " + n + ": " + v("s" + n + "-cobro") +
               " €, desplazamiento " + (v("s" + n + "-gasto") || "0") + " €, " + v("s" + n + "-horas") + " h" : "";
           }).join("")).slice(0, 300)
        : "";
    }, true);
    enviar(contacto, contacto.querySelector("[data-tz-aviso]"), function () {
      var hecho = d.querySelector("[data-tz-hecho]");
      contacto.hidden = true;
      if (hecho) { hecho.hidden = false; hecho.setAttribute("tabindex", "-1"); hecho.focus(); }
    });
  }
  var baja = d.querySelector("form[data-bz-form]");
  if (baja) enviar(baja, baja.querySelector("[data-tz-aviso]"), function () {
    var hecho = d.querySelector("[data-bz-hecho]");
    baja.hidden = true;
    if (hecho) { hecho.hidden = false; hecho.setAttribute("tabindex", "-1"); hecho.focus(); }
  });
})();
