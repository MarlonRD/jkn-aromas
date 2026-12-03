/* =========================================================
   JKN AROMAS · página de contacto
   ========================================================= */
(function () {
  "use strict";

  var CONFIG = window.JKN_CONFIG || {};
  var $ = function (sel) { return document.querySelector(sel); };
  var $$ = function (sel) { return Array.prototype.slice.call(document.querySelectorAll(sel)); };

  function esc(text) {
    return String(text == null ? "" : text)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  /* ---------------- cabecera que se oculta ---------------- */
  var topbar = $("#topbar");
  var toTop = $("#toTop");
  var ultimaY = window.scrollY;
  var pendiente = false;
  var recorridoBajando = 0;

  var tactil = !!(window.matchMedia && window.matchMedia("(pointer: coarse)").matches);
  var BAJAR_PARA_OCULTAR = tactil ? 360 : 260;
  var MINIMO_SCROLL = tactil ? 640 : 620;
  var BAJADA_SOSTENIDA = tactil ? 1100 : 550;
  var inicioBajada = 0;
  var ultimoEvento = 0;

  function mostrar() {
    if (topbar) topbar.classList.remove("is-hidden");
  }

  function manejarScroll() {
    var y = window.scrollY;
    var delta = y - ultimaY;
    var ahora = Date.now();
    ultimaY = y;

    if (ahora - ultimoEvento > 400) {
      recorridoBajando = 0;
      inicioBajada = 0;
    }
    ultimoEvento = ahora;

    if (topbar) topbar.classList.toggle("is-stuck", y > 40);
    if (toTop) toTop.classList.toggle("is-on", y > 700);

    if (y <= MINIMO_SCROLL) {
      recorridoBajando = 0;
      inicioBajada = 0;
    } else if (delta > 0) {
      if (delta < 300) {
        if (recorridoBajando === 0) inicioBajada = Date.now();
        recorridoBajando += delta;
      } else {
        recorridoBajando = 0;
        inicioBajada = 0;
      }
    } else if (delta < 0) {
      recorridoBajando = 0;
      inicioBajada = 0;
      mostrar();
      pendiente = false;
      return;
    }

    var bajadaSostenida = inicioBajada > 0 && (Date.now() - inicioBajada) >= BAJADA_SOSTENIDA;
    if (recorridoBajando > BAJAR_PARA_OCULTAR && y > MINIMO_SCROLL && bajadaSostenida && topbar) {
      topbar.classList.add("is-hidden");
      recorridoBajando = 0;
      inicioBajada = 0;
    }
    pendiente = false;
  }

  window.addEventListener("scroll", function () {
    if (pendiente) return;
    pendiente = true;
    requestAnimationFrame(manejarScroll);
  }, { passive: true });
  manejarScroll();

  if (toTop) {
    toTop.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  /* ---------------- menú móvil ---------------- */
  var burger = $("#burger");
  var nav = $("#nav");
  if (burger && nav) {
    burger.addEventListener("click", function () {
      var open = nav.classList.toggle("is-open");
      burger.setAttribute("aria-expanded", String(open));
      burger.setAttribute("aria-label", open ? "Cerrar menú" : "Abrir menú");
    });
    $$(".nav a").forEach(function (link) {
      link.addEventListener("click", function () {
        nav.classList.remove("is-open");
        burger.setAttribute("aria-expanded", "false");
      });
    });
  }

  /* ---------------- aparecer al hacer scroll ---------------- */
  (function reveal() {
    var items = $$(".reveal");
    if (!("IntersectionObserver" in window)) {
      items.forEach(function (el) { el.classList.add("is-in"); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-in");
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.15 });
    items.forEach(function (el) { io.observe(el); });
  })();

  /* ---------------- botones de contacto ---------------- */
  (function actions() {
    var host = $("#contactActions");
    if (!host) return;
    var html = [];
    var numero = String(CONFIG.whatsapp || "").replace(/\D/g, "");

    if (numero) {
      html.push('<a class="btn btn--gold" target="_blank" rel="noopener" href="https://wa.me/' + numero +
        "?text=" + encodeURIComponent("Hola JKN Aromas 👋 Quiero información sobre un perfume del catálogo.") +
        '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v11H9l-5 4z"/></svg><span>Escríbenos por WhatsApp</span></a>');
      var bonito = "+" + numero.charAt(0) + " (" + numero.substr(1, 3) + ") " +
        numero.substr(4, 3) + "-" + numero.substr(7, 4);
      html.push('<p class="contact__phone">WhatsApp <a href="https://wa.me/' + numero +
        '" target="_blank" rel="noopener">' + bonito + "</a></p>");
    }
    if (CONFIG.instagram) {
      html.push('<a class="btn btn--ghost" target="_blank" rel="noopener" href="' + esc(CONFIG.instagram) + '">Instagram</a>');
    }
    if (CONFIG.tiktok) {
      html.push('<a class="btn btn--ghost" target="_blank" rel="noopener" href="' + esc(CONFIG.tiktok) + '">TikTok</a>');
    }
    if (CONFIG.email) {
      html.push('<a class="btn btn--ghost" href="mailto:' + esc(CONFIG.email) + '">Correo</a>');
    }
    html.push('<button class="btn btn--ghost" id="copyConsult" type="button">' +
      '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5h10"/></svg>' +
      "<span>Copiar mensaje de consulta</span></button>");

    host.innerHTML = html.join("");

    var copyBtn = $("#copyConsult");
    if (copyBtn) {
      copyBtn.addEventListener("click", function () {
        var mensaje = "Hola JKN Aromas 👋 Vi el catálogo en línea y quisiera consultar " +
          "precio y disponibilidad de un perfume. ¿Me ayudas?";
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(mensaje).then(function () {
            copyBtn.querySelector("span").textContent = "¡Mensaje copiado!";
            setTimeout(function () { copyBtn.querySelector("span").textContent = "Copiar mensaje de consulta"; }, 2500);
          }, function () {});
        }
      });
    }
  })();

  var year = $("#year");
  if (year) year.textContent = String(new Date().getFullYear());
})();
