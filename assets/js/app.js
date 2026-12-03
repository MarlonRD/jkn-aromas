/* =========================================================
   JKN AROMAS — lógica del catálogo
   ========================================================= */
(function () {
  "use strict";

  /* ---------------------------------------------------------
     Datos de contacto: cámbialos aquí y se actualizan los botones.
     whatsapp en formato internacional sin espacios (+1 809 000 0000 -> "18090000000")
     --------------------------------------------------------- */
  var CONFIG = window.JKN_CONFIG || {
    whatsapp: "18294200574",
    instagram: "",
    tiktok: "",
    email: ""
  };

  var DATA = window.JKN_DATA || { items: [], brands: [] };
  var ITEMS = DATA.items;

  var PAGE = document.body.getAttribute("data-page") || "catalogo";
  var BRAND_PAGE = document.body.getAttribute("data-brand") || "";
  var PAGE_SIZE = 50;

  var state = {
    q: "",
    brand: BRAND_PAGE,
    price: "all",
    sort: "brand",
    page: 1,
    pages: 1,
    list: ITEMS
  };

  var $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };

  var money = function (value) {
    return "RD$" + Number(value).toLocaleString("es-DO");
  };

  var esc = function (str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  };

  var normalize = function (text) {
    return String(text || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[’']/g, "");
  };

  var debounce = function (fn, wait) {
    var t;
    return function () {
      var args = arguments, ctx = this;
      clearTimeout(t);
      t = setTimeout(function () { fn.apply(ctx, args); }, wait);
    };
  };

  /* ---------------- toast ---------------- */
  var toastEl = $("#toast");
  var toastTimer;
  function toast(message) {
    toastEl.textContent = message;
    toastEl.classList.add("is-on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove("is-on"); }, 2600);
  }

  /* ---------------- loader ---------------- */
  window.addEventListener("load", function () {
    var loader = $("#loader");
    if (!loader) return;
    setTimeout(function () { loader.classList.add("is-done"); }, 420);
  });

  /* ---------------- header / nav ---------------- */
  var topbar = $("#topbar");
  var toTop = $("#toTop");
  var floatSearch = $("#floatSearch");

  /* La cabecera y el buscador flotante se ocultan al bajar y vuelven al subir */
  var ultimaY = window.scrollY;
  var pendiente = false;
  var recorridoBajando = 0;

  // En el móvil el scroll tiene inercia y avanza más rápido: se le exige más
  // distancia y un tiempo mínimo antes de esconderse, para que se sienta igual
  // que en la computadora.
  var tactil = !!(window.matchMedia && window.matchMedia("(pointer: coarse)").matches);
  var BAJAR_PARA_OCULTAR = tactil ? 360 : 260;
  var MINIMO_SCROLL = tactil ? 640 : 520;
  var BAJADA_SOSTENIDA = tactil ? 1100 : 550;   // ms bajando seguido antes de esconderse
  var inicioBajada = 0;
  var ultimoEvento = 0;

  function mostrarBarra() {
    if (floatSearch) floatSearch.classList.remove("is-hidden");
    if (topbar) topbar.classList.remove("is-hidden");
  }

  function manejarScroll() {
    var y = window.scrollY;
    var delta = y - ultimaY;
    var ahora = Date.now();
    ultimaY = y;

    // si el usuario se detuvo, se reinicia la cuenta de "bajada seguida"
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
        // salto grande (enlace, tecla Inicio/Fin): no cuenta como bajar
        recorridoBajando = 0;
        inicioBajada = 0;
      }
    } else if (delta < 0) {
      recorridoBajando = 0;
      inicioBajada = 0;
      mostrarBarra();
      pendiente = false;
      return;
    }

    var bajadaSostenida = inicioBajada > 0 && (Date.now() - inicioBajada) >= BAJADA_SOSTENIDA;
    if (recorridoBajando > BAJAR_PARA_OCULTAR && y > MINIMO_SCROLL && bajadaSostenida) {
      if (floatSearch) floatSearch.classList.add("is-hidden");
      if (topbar && y > 620) topbar.classList.add("is-hidden");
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

  var burger = $("#burger");
  var nav = $("#nav");
  function closeNav() {
    if (!nav) return;
    nav.classList.remove("is-open");
    burger.setAttribute("aria-expanded", "false");
    burger.setAttribute("aria-label", "Abrir menú");
  }
  if (burger && nav) {
    burger.addEventListener("click", function () {
      var open = nav.classList.toggle("is-open");
      burger.setAttribute("aria-expanded", String(open));
      burger.setAttribute("aria-label", open ? "Cerrar menú" : "Abrir menú");
    });
    $$(".nav a").forEach(function (link) {
      link.addEventListener("click", closeNav);
    });
    window.addEventListener("keydown", function (event) {
      if (event.key === "Escape") closeNav();
    });
  }

  var prefersReducedMotion = function () {
    return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  };

  /* ---------------- partículas del hero ---------------- */
  (function particles() {
    var host = $("#particles");
    if (!host || prefersReducedMotion()) return;
    var total = window.innerWidth < 720 ? 12 : 26;
    var html = "";
    for (var i = 0; i < total; i++) {
      var left = Math.random() * 100;
      var delay = Math.random() * 12;
      var duration = 10 + Math.random() * 12;
      var size = (1.5 + Math.random() * 2.6).toFixed(1);
      html += '<span class="particle" style="left:' + left.toFixed(2) + "%;width:" + size +
        "px;height:" + size + "px;animation-duration:" + duration.toFixed(1) +
        "s;animation-delay:-" + delay.toFixed(1) + 's"></span>';
    }
    host.innerHTML = html;
  })();

  /* ---------------- helpers de datos ---------------- */
  function priceMatch(item) {
    if (state.price === "all") return true;
    var parts = state.price.split("-");
    var min = Number(parts[0] || 0);
    var max = parts[1] === "" ? Infinity : Number(parts[1]);
    return item.price >= min && item.price <= max;
  }

  function searchMatch(item) {
    if (!state.q) return true;
    var hay = normalize(item.brand + " " + item.name + " " + item.size);
    return normalize(state.q).split(/\s+/).every(function (word) {
      return word ? hay.indexOf(word) !== -1 : true;
    });
  }

  function sortList(list) {
    var sorted = list.slice();
    switch (state.sort) {
      case "price-asc":
        sorted.sort(function (a, b) { return a.price - b.price; });
        break;
      case "price-desc":
        sorted.sort(function (a, b) { return b.price - a.price; });
        break;
      case "name":
        sorted.sort(function (a, b) { return a.name.localeCompare(b.name, "es"); });
        break;
      case "size-desc":
        sorted.sort(function (a, b) { return b.ml - a.ml; });
        break;
      default:
        sorted.sort(function (a, b) {
          var brand = a.brand.localeCompare(b.brand, "es");
          return brand !== 0 ? brand : a.name.localeCompare(b.name, "es");
        });
    }
    return sorted;
  }

  /* ---------------- tarjetas ---------------- */
  function imageUrl(path) {
    if (!path) return "";
    if (/^(https?:)?\/\//i.test(path) || path.charAt(0) === "/") return path;
    // las páginas de marca viven en /marca/<slug>/, así que suben dos niveles
    return (PAGE === "marca" ? "../../" : "") + path;
  }

  var BOTTLE = '<svg viewBox="0 0 64 64" aria-hidden="true">' +
    '<path d="M26 8h12v6l4 4v6c2.6 2 4 4.6 4 7.6V52a4 4 0 0 1-4 4H22a4 4 0 0 1-4-4V31.6c0-3 1.4-5.6 4-7.6v-6l4-4z"/>' +
    '<path d="M22 34h20M28 18h8"/></svg>';

  function cardHTML(item) {
    var badges = "";
    if (item.tags && item.tags.length) {
      badges += '<span class="badge badge--gold">' + esc(item.tags[0]) + "</span>";
    }
    if (item.ml >= 150) {
      badges += '<span class="badge">' + esc(item.size.split(" ")[0]) + "</span>";
    }

    var media = item.img
      ? '<div class="card__frame"><img src="' + esc(imageUrl(item.img)) + '" alt="' + esc(item.brand + " " + item.name + " " + item.size) +
        '" width="1080" height="1080" loading="lazy" decoding="async"></div>'
      : '<div class="card__empty">' + BOTTLE + "<span>Foto no disponible</span></div>";

    return '<article class="card" data-id="' + esc(item.id) + '" tabindex="0" role="button" ' +
      'aria-label="Ver ' + esc(item.brand + " " + item.name) + '">' +
      '<div class="card__media">' + media +
      (badges ? '<div class="card__badges">' + badges + "</div>" : "") +
      '<span class="card__cta">Ver detalles <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17L17 7M9 7h8v8"/></svg></span>' +
      "</div>" +
      '<div class="card__body">' +
      '<span class="card__brand">' + esc(item.brand || "JKN") + "</span>" +
      '<h3 class="card__name">' + esc(item.name) + "</h3>" +
      '<div class="card__foot">' +
      '<span class="card__size">' + esc(item.size) + "</span>" +
      '<span class="card__price">' + money(item.price) + "</span>" +
      "</div></div></article>";
  }

  var grid = $("#grid");
  var results = $("#results");
  var empty = $("#empty");
  var pager = $("#pager");
  var qInput = $("#q");
  var clearQ = $("#clearQ");

  function render(reset) {
    var filtered = ITEMS.filter(function (item) {
      return priceMatch(item) && searchMatch(item) && (!state.brand || item.brand === state.brand);
    });
    state.list = sortList(filtered);
    state.pages = Math.max(1, Math.ceil(state.list.length / PAGE_SIZE));
    if (reset) state.page = 1;
    if (state.page > state.pages) state.page = state.pages;

    var start = (state.page - 1) * PAGE_SIZE;
    var slice = state.list.slice(start, start + PAGE_SIZE);
    grid.innerHTML = slice.map(cardHTML).join("");

    empty.hidden = state.list.length > 0;
    results.innerHTML = state.list.length
      ? "<b>" + state.list.length.toLocaleString("es-DO") + "</b> " +
        (state.list.length === 1 ? "perfume" : "perfumes") +
        (state.brand ? " de " + esc(state.brand) : "")
      : "Sin coincidencias";

    renderPager();
  }

  /* paginación: 50 perfumes por página */
  function renderPager() {
    if (!pager) return;
    if (state.pages <= 1) {
      pager.innerHTML = "";
      pager.hidden = true;
      return;
    }
    pager.hidden = false;

    var total = state.pages;
    var actual = state.page;
    var numeros = [];
    numeros.push(1);
    for (var i = actual - 1; i <= actual + 1; i++) {
      if (i > 1 && i < total) numeros.push(i);
    }
    if (total > 1) numeros.push(total);
    numeros = numeros.filter(function (value, index, array) {
      return array.indexOf(value) === index;
    }).sort(function (a, b) { return a - b; });

    var partes = [];
    partes.push('<button type="button" class="pager__step" data-page="' + (actual - 1) + '"' +
      (actual === 1 ? " disabled" : "") + ' aria-label="Página anterior">' +
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg> Página anterior</button>');

    var anterior = 0;
    numeros.forEach(function (numero) {
      if (anterior && numero - anterior > 1) {
        partes.push('<span class="pager__gap">…</span>');
      }
      partes.push('<button type="button" class="pager__num' + (numero === actual ? " is-active" : "") +
        '" data-page="' + numero + '"' + (numero === actual ? ' aria-current="page"' : "") + ">" + numero + "</button>");
      anterior = numero;
    });

    partes.push('<button type="button" class="pager__step" data-page="' + (actual + 1) + '"' +
      (actual === total ? " disabled" : "") + ' aria-label="Página siguiente">' +
      'Siguiente página <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button>');

    pager.innerHTML = partes.join("") +
      '<p class="pager__info">Página <b>' + actual + "</b> de " + total +
      " · mostrando " + (state.list.length ? (start0(actual) + 1) : 0) + "–" +
      Math.min(actual * PAGE_SIZE, state.list.length) + " de " + state.list.length + "</p>";
  }

  function start0(page) {
    return (page - 1) * PAGE_SIZE;
  }

  function goToPage(page) {
    if (!page || page < 1 || page > state.pages || page === state.page) return;
    state.page = page;
    render(false);
    var target = document.getElementById("catalogo");
    if (target) {
      var top = target.getBoundingClientRect().top + window.scrollY - 80;
      window.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
    }
  }

  if (pager) {
    pager.addEventListener("click", function (event) {
      var button = event.target.closest("[data-page]");
      if (button && !button.disabled) goToPage(Number(button.dataset.page));
    });
  }

  /* apertura de tarjetas (clic y teclado) */
  grid.addEventListener("click", function (event) {
    var card = event.target.closest(".card");
    if (card) openSheet(card.dataset.id);
  });
  grid.addEventListener("keydown", function (event) {
    if (event.key !== "Enter" && event.key !== " ") return;
    var card = event.target.closest(".card");
    if (!card) return;
    event.preventDefault();
    openSheet(card.dataset.id);
  });

  /* ---------------- filtros ---------------- */
  var searchNow = debounce(function (value) {
    state.q = value.trim();
    render(true);
  }, 160);

  clearQ.addEventListener("click", function () {
    qInput.value = "";
    clearQ.hidden = true;
    state.q = "";
    render(true);
    qInput.focus();
  });

  $$("#priceChips .chip").forEach(function (chip) {
    chip.addEventListener("click", function () {
      $$("#priceChips .chip").forEach(function (c) { c.classList.remove("is-active"); });
      chip.classList.add("is-active");
      state.price = chip.dataset.price;
      render(true);
    });
  });

  var sortSelect = $("#sort");
  sortSelect.addEventListener("change", function () {
    state.sort = sortSelect.value;
    render(true);
  });

  $("#resetEmpty").addEventListener("click", resetFilters);

  function resetFilters() {
    state.q = "";
    state.brand = BRAND_PAGE;
    state.price = "all";
    state.sort = "brand";
    qInput.value = "";
    clearQ.hidden = true;
    sortSelect.value = "brand";
    $$("#priceChips .chip").forEach(function (c) {
      c.classList.toggle("is-active", c.dataset.price === "all");
    });
    setBrandLabel(state.brand);
    render(true);
  }

  /* ---------------- panel de marcas ---------------- */
  var brandSheet = $("#brandSheet");
  var brandList = $("#brandList");
  var brandSearch = $("#brandSearch");
  var brandBtn = $("#brandBtn");
  var brandLabel = $("#brandLabel");
  var brandCountEl = $("#brandCount");
  var counts = {};
  var brandNames = [];
  var topBrands = [];

  function computeBrands() {
    counts = {};
    ITEMS.forEach(function (item) {
      counts[item.brand] = (counts[item.brand] || 0) + 1;
    });
    brandNames = Object.keys(counts).sort(function (a, b) { return a.localeCompare(b, "es"); });
    topBrands = brandNames.slice().sort(function (a, b) { return counts[b] - counts[a]; }).slice(0, 12);
  }

  function setBrandLabel(name) {
    brandLabel.textContent = name || "Todas las marcas";
    brandCountEl.hidden = !name;
    brandCountEl.textContent = name ? counts[name] : "";
  }

  function renderBrandList(filter) {
    var term = normalize(filter);
    brandList.innerHTML = brandNames
      .filter(function (name) { return !term || normalize(name).indexOf(term) !== -1; })
      .map(function (name) {
        return '<li><button type="button" data-brand="' + esc(name) + '"' +
          (state.brand === name ? ' class="is-active"' : "") + ">" +
          "<span>" + esc(name) + "</span><small>" + counts[name] + "</small></button></li>";
      })
      .join("") || '<li><p style="padding:1rem;color:var(--muted-2)">Ninguna marca coincide.</p></li>';
  }

  function openBrandSheet() {
    brandSearch.value = "";
    renderBrandList("");
    brandSheet.hidden = false;
    document.body.classList.add("is-locked");
    brandBtn.setAttribute("aria-expanded", "true");
    setTimeout(function () { brandSearch.focus(); }, 60);
  }
  function closeBrandSheet() {
    brandSheet.hidden = true;
    document.body.classList.remove("is-locked");
    brandBtn.setAttribute("aria-expanded", "false");
  }

  brandBtn.addEventListener("click", openBrandSheet);
  $$("[data-close-brand]").forEach(function (el) {
    el.addEventListener("click", closeBrandSheet);
  });
  brandSearch.addEventListener("input", function () { renderBrandList(brandSearch.value); });

  brandList.addEventListener("click", function (event) {
    var btn = event.target.closest("[data-brand]");
    if (btn) {
      applyBrand(btn.dataset.brand);
      closeBrandSheet();
    }
  });
  brandSheet.addEventListener("click", function (event) {
    var all = event.target.closest("[data-brand='']");
    if (all) {
      applyBrand("");
      closeBrandSheet();
    }
  });

  function applyBrand(name) {
    if (!name) {
      window.location.href = brandBase() + "index.html#catalogo";
      return;
    }
    var destino = brandUrl(name);
    if (destino) {
      window.location.href = destino;
      return;
    }
    // si no hay página generada para esa marca, se filtra aquí mismo
    state.brand = name;
    setBrandLabel(name);
    render(true);
    scrollToCatalog();
  }

  /* ------------- páginas por marca ------------- */
  var MARCAS = window.JKN_MARCAS || {};

  function brandSlug(name) {
    if (MARCAS[name]) return MARCAS[name];
    return normalize(name).replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  }

  function brandBase() {
    return PAGE === "marca" ? "../../" : "";
  }

  function brandUrl(name) {
    var slug = brandSlug(name);
    if (!slug) return "";
    return brandBase() + "marca/" + slug + "/";
  }

  function scrollToCatalog() {
    var target = $("#catalogo");
    if (!target) return;
    var top = target.getBoundingClientRect().top + window.scrollY - 70;
    window.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
  }

  /* ---------------- marcas destacadas + nube ---------------- */
  var brandStripEl = $("#brandStrip");
  var brandCloudEl = $("#brandCloud");

  function renderBrandsUI() {
    brandStripEl.innerHTML = topBrands.map(function (name) {
      return '<button class="brand-card" type="button" data-brand="' + esc(name) + '">' +
        '<span class="brand-card__name">' + esc(name) + "</span>" +
        '<span class="brand-card__count">' + counts[name] + "</span>" +
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17L17 7M9 7h8v8"/></svg>' +
        "</button>";
    }).join("");

    brandCloudEl.innerHTML = brandNames.map(function (name) {
      return '<button class="brand-chip" type="button" data-brand="' + esc(name) + '">' + esc(name) + "</button>";
    }).join("");

    $("#allBrandsCount").textContent = "Ver todas las marcas (" + brandNames.length + ")";
    $("#brandAllCount").textContent = ITEMS.length;
  }

  brandStripEl.addEventListener("click", function (event) {
    var btn = event.target.closest("[data-brand]");
    if (btn) applyBrand(btn.dataset.brand);
  });
  brandCloudEl.addEventListener("click", function (event) {
    var btn = event.target.closest("[data-brand]");
    if (btn) applyBrand(btn.dataset.brand);
  });

  /* ---------------- apartados de las marcas más grandes ---------------- */
  var brandSectionsEl = $("#brandSections");

  function renderBrandSections() {
    if (!brandSectionsEl) return;
    var top = topBrands.slice(0, 6);
    brandSectionsEl.innerHTML = top.map(function (name) {
      var lista = ITEMS.filter(function (item) { return item.brand === name; }).slice(0, 12);
      return '<section class="brand-section">' +
        '<div class="brand-section__head">' +
        "<h3>" + esc(name) + "<small>" + counts[name] + " perfumes</small></h3>" +
        '<a class="brand-section__link" href="' + brandUrl(name) + '">Ver los ' + counts[name] + " →</a>" +
        "</div>" +
        '<div class="rail-wrap">' +
        '<button type="button" class="rail__nav rail__nav--prev" data-dir="-1" aria-label="Ver perfumes anteriores de ' +
        esc(name) + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg></button>' +
        '<div class="rail">' + lista.map(cardHTML).join("") + "</div>" +
        '<button type="button" class="rail__nav rail__nav--next" data-dir="1" aria-label="Ver m\u00e1s perfumes de ' +
        esc(name) + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button>' +
        "</div>" +
        "</section>";
    }).join("");

    $$(".rail", brandSectionsEl).forEach(function (rail) {
      rail.addEventListener("scroll", function () { actualizarFlechas(rail); }, { passive: true });
      actualizarFlechas(rail);
    });
  }

  function actualizarFlechas(rail) {
    if (!rail || !rail.parentNode) return;
    var wrap = rail.parentNode;
    var prev = wrap.querySelector('[data-dir="-1"]');
    var next = wrap.querySelector('[data-dir="1"]');
    if (!prev || !next) return;
    var max = rail.scrollWidth - rail.clientWidth;
    prev.disabled = rail.scrollLeft <= 4;
    next.disabled = rail.scrollLeft >= max - 4;
    wrap.classList.toggle("is-scrollable", max > 8);
  }

  if (brandSectionsEl) {
    brandSectionsEl.addEventListener("click", function (event) {
      var nav = event.target.closest("[data-dir]");
      if (nav) {
        var rail = nav.parentNode.querySelector(".rail");
        if (!rail) return;
        var paso = Math.max(220, Math.round(rail.clientWidth * 0.8)) * Number(nav.dataset.dir);
        try {
          rail.scrollBy({ left: paso, behavior: "smooth" });
        } catch (error) {
          rail.scrollLeft += paso;
        }
        setTimeout(function () { actualizarFlechas(rail); }, 400);
        return;
      }

      var card = event.target.closest(".card");
      if (!card) return;
      event.preventDefault();
      openSheet(card.dataset.id);
    });

    window.addEventListener("resize", function () {
      $$(".rail", brandSectionsEl).forEach(actualizarFlechas);
    }, { passive: true });
  }

  /* ---------------- autocompletado del buscador ---------------- */
  var suggestEl = $("#suggest");
  var filas = [];
  var indice = -1;

  function construirIndice() {
    filas = ITEMS.map(function (item) {
      return {
        item: item,
        nombre: normalize(item.name),
        marca: normalize(item.brand),
        texto: normalize(item.brand + " " + item.name + " " + item.size)
      };
    });
  }

  /* distancia de edición recortada (tolera errores de escritura) */
  function distancia(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return max + 1;
    var previa = new Array(b.length + 1);
    var actual = new Array(b.length + 1);
    for (var j = 0; j <= b.length; j++) previa[j] = j;
    for (var i = 1; i <= a.length; i++) {
      actual[0] = i;
      var minimo = actual[0];
      for (var k = 1; k <= b.length; k++) {
        var costo = a.charAt(i - 1) === b.charAt(k - 1) ? 0 : 1;
        actual[k] = Math.min(previa[k] + 1, actual[k - 1] + 1, previa[k - 1] + costo);
        if (actual[k] < minimo) minimo = actual[k];
      }
      if (minimo > max) return max + 1;
      var cambio = previa;
      previa = actual;
      actual = cambio;
    }
    return previa[b.length];
  }

  function puntaje(term, fila) {
    if (fila.nombre.indexOf(term) === 0) return 100;
    if (fila.marca.indexOf(term) === 0) return 92;
    if (fila.nombre.indexOf(term) !== -1) return 78;
    if (fila.marca.indexOf(term) !== -1) return 66;
    if (fila.texto.indexOf(term) !== -1) return 58;

    var palabras = fila.texto.split(/\s+/);
    for (var p = 0; p < palabras.length; p++) {
      if (palabras[p].indexOf(term) === 0) return 84;
    }
    if (term.length >= 3) {
      var tolerancia = term.length <= 4 ? 1 : 2;
      if (distancia(term, fila.nombre.slice(0, term.length + tolerancia), tolerancia) <= tolerancia) return 52;
      if (distancia(term, fila.marca, tolerancia) <= tolerancia) return 46;
      for (var w = 0; w < palabras.length; w++) {
        if (palabras[w].length > 2 && distancia(term, palabras[w], tolerancia) <= tolerancia) return 40;
      }
    }
    return 0;
  }

  function calcularSugerencias(term) {
    var limpio = normalize(term).trim();
    if (!suggestEl || limpio.length < 2) return [];
    var palabras = limpio.split(/\s+/).filter(Boolean);
    var resultados = [];
    for (var i = 0; i < filas.length; i++) {
      var total = 0;
      var valido = true;
      for (var w = 0; w < palabras.length; w++) {
        var valor = puntaje(palabras[w], filas[i]);
        if (!valor) { valido = false; break; }
        total += valor;
      }
      if (valido) resultados.push({ fila: filas[i], valor: total / palabras.length });
    }
    resultados.sort(function (a, b) {
      return b.valor - a.valor || a.fila.nombre.localeCompare(b.fila.nombre, "es");
    });
    return resultados.slice(0, 8).map(function (r) { return r.fila.item; });
  }

  function pintarSugerencias(lista) {
    if (!suggestEl) return;
    indice = -1;
    sugerenciasActuales = lista;
    if (!lista.length) {
      suggestEl.hidden = true;
      suggestEl.innerHTML = "";
      qInput.setAttribute("aria-expanded", "false");
      return;
    }
    suggestEl.innerHTML = lista.map(function (item, i) {
      return '<button type="button" class="suggest__item" role="option" data-index="' + i +
        '" id="sug-' + i + '">' +
        (item.img ? '<img src="' + esc(imageUrl(item.img)) + '" alt="" loading="lazy">' : '<span class="suggest__dot"></span>') +
        '<span class="suggest__text"><b>' + esc(item.name) + "</b><span>" + esc(item.brand) + " · " + esc(item.size) + "</span></span>" +
        '<span class="suggest__price">' + money(item.price) + "</span>" +
        "</button>";
    }).join("");
    suggestEl.hidden = false;
    qInput.setAttribute("aria-expanded", "true");
  }

  var sugerenciasActuales = [];

  function actualizarSugerencias(valor) {
    pintarSugerencias(calcularSugerencias(valor));
  }

  function cerrarSugerencias() {
    if (!suggestEl) return;
    suggestEl.hidden = true;
    indice = -1;
    qInput.setAttribute("aria-expanded", "false");
  }

  function elegirSugerencia(posicion) {
    var item = sugerenciasActuales[posicion];
    if (!item) return;
    qInput.value = item.name;
    clearQ.hidden = false;
    state.q = item.name;
    cerrarSugerencias();
    render(true);
    openSheet(item.id);
  }

  if (suggestEl) {
    var sugerirDebounce = debounce(function (valor) { actualizarSugerencias(valor); }, 130);

    qInput.addEventListener("input", function () {
      clearQ.hidden = !qInput.value;
      searchNow(qInput.value);
      sugerirDebounce(qInput.value);
    });

    qInput.addEventListener("keydown", function (event) {
      var abierto = !suggestEl.hidden && sugerenciasActuales.length > 0;
      if (event.key === "ArrowDown" && abierto) {
        event.preventDefault();
        indice = (indice + 1) % sugerenciasActuales.length;
      } else if (event.key === "ArrowUp" && abierto) {
        event.preventDefault();
        indice = indice <= 0 ? sugerenciasActuales.length - 1 : indice - 1;
      } else if (event.key === "Enter" && abierto && indice >= 0) {
        event.preventDefault();
        elegirSugerencia(indice);
        return;
      } else if (event.key === "Escape") {
        cerrarSugerencias();
        return;
      } else {
        return;
      }
      var botones = $$("#suggest .suggest__item");
      botones.forEach(function (boton, i) {
        boton.classList.toggle("is-active", i === indice);
      });
      if (botones[indice]) {
        qInput.setAttribute("aria-activedescendant", botones[indice].id);
        botones[indice].scrollIntoView({ block: "nearest" });
      }
    });

    suggestEl.addEventListener("mousedown", function (event) {
      var boton = event.target.closest(".suggest__item");
      if (!boton) return;
      event.preventDefault();
      elegirSugerencia(Number(boton.dataset.index));
    });

    document.addEventListener("click", function (event) {
      if (!event.target.closest(".search-wrap")) cerrarSugerencias();
    });
  }

  /* ---------------- marquesina ---------------- */
  function renderMarquee() {
    var host = $("#marquee");
    if (!host) return;
    var names = topBrands.concat(brandNames.slice(15, 30));
    var chunk = names.map(function (name) {
      return '<span class="marquee__item">' + esc(name) + '<span class="marquee__dot"></span></span>';
    }).join("");
    host.innerHTML = chunk + chunk;
  }

  /* ---------------- contadores del hero ---------------- */
  function renderCounters() {
    var total = ITEMS.length;
    var brands = brandNames.length;
    $$(".hero__stats [data-count]").forEach(function (el) {
      el.dataset.count = String(total);
    });
    var brandStat = $$(".hero__stats [data-count]")[1];
    if (brandStat) brandStat.dataset.count = String(brands);

    var run = function (el) {
      var target = Number(el.dataset.count || 0);
      var start = performance.now();
      var duration = 1400;
      function frame(now) {
        var progress = Math.min(1, (now - start) / duration);
        var eased = 1 - Math.pow(1 - progress, 3);
        el.textContent = Math.round(target * eased).toLocaleString("es-DO");
        if (progress < 1) requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    };
    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            run(entry.target);
            io.unobserve(entry.target);
          }
        });
      }, { threshold: 0.6 });
      $$(".hero__stats [data-count]").forEach(function (el) { io.observe(el); });
    }
  }

  /* ---------------- reveal al hacer scroll ---------------- */
  (function reveal() {
    var items = $$(".reveal");
    if (!("IntersectionObserver" in window)) {
      items.forEach(function (el) { el.classList.add("is-in"); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          var delay = Number(entry.target.dataset.delay || 0);
          setTimeout(function () { entry.target.classList.add("is-in"); }, delay);
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.15, rootMargin: "0px 0px -40px" });
    items.forEach(function (el) { io.observe(el); });
  })();

  /* ---------------- modal de perfume ---------------- */
  var sheet = $("#sheet");
  var sheetImg = $("#sheetImg");
  var sheetBrand = $("#sheetBrand");
  var sheetName = $("#sheetName");
  var sheetSize = $("#sheetSize");
  var sheetMl = $("#sheetMl");
  var sheetPrice = $("#sheetPrice");
  var sheetTags = $("#sheetTags");
  var sheetAsk = $("#sheetAsk");
  var sheetShare = $("#sheetShare");
  var sheetBrandLink = $("#sheetBrandLink");
  var sheetPrev = $("#sheetPrev");
  var sheetNext = $("#sheetNext");
  var current = null;
  var lastFocus = null;

  function indexOfCurrent() {
    if (!current) return -1;
    for (var i = 0; i < state.list.length; i++) {
      if (state.list[i].id === current.id) return i;
    }
    return -1;
  }

  function openSheet(id) {
    var item = ITEMS.filter(function (it) { return it.id === id; })[0];
    if (!item) return;

    current = item;
    lastFocus = document.activeElement;

    sheetBrand.textContent = item.brand || "JKN Aromas";
    sheetName.textContent = item.name;
    sheetSize.textContent = item.size;
    sheetMl.textContent = item.ml ? item.ml + " ml" : "Presentación especial";
    sheetPrice.textContent = money(item.price);
    sheetTags.innerHTML = (item.tags || []).map(function (tag) {
      return "<li>" + esc(tag) + "</li>";
    }).join("");

    if (item.img) {
      sheetImg.src = imageUrl(item.img);
      sheetImg.alt = item.brand + " " + item.name + " " + item.size;
      sheetImg.parentNode.classList.remove("no-photo");
    } else {
      sheetImg.removeAttribute("src");
      sheetImg.parentNode.classList.add("no-photo");
    }

    sheetAsk.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v11H9l-5 4z"/></svg>' +
      "<span>" + (CONFIG.whatsapp ? "Pedir por WhatsApp" : "Consultar este perfume") + "</span>";

    sheetBrandLink.textContent = item.brand ? "Ver todo de " + item.brand : "";
    sheetBrandLink.hidden = !item.brand;

    sheet.hidden = false;
    document.body.classList.add("is-locked");
    sheet.querySelector(".sheet__panel").scrollTop = 0;
    setTimeout(function () { $("#sheet .sheet__close").focus(); }, 60);

    if (history.replaceState) {
      history.replaceState(null, "", "#p=" + encodeURIComponent(item.id));
    }
  }

  function closeSheet() {
    sheet.hidden = true;
    document.body.classList.remove("is-locked");
    if (history.replaceState) history.replaceState(null, "", location.pathname + location.search);
    if (lastFocus && lastFocus.focus) lastFocus.focus();
    current = null;
  }

  $$("[data-close]").forEach(function (el) { el.addEventListener("click", closeSheet); });

  function step(delta) {
    var index = indexOfCurrent();
    if (index === -1) return;
    var next = rowWrap(index + delta);
    if (next) openSheet(state.list[next].id);
  }
  function rowWrap(index) {
    if (!state.list.length) return -1;
    return (index + state.list.length) % state.list.length;
  }

  sheetPrev.addEventListener("click", function () { step(-1); });
  sheetNext.addEventListener("click", function () { step(1); });

  document.addEventListener("keydown", function (event) {
    if (sheet.hidden) return;
    if (event.key === "Escape") closeSheet();
    if (event.key === "ArrowLeft") step(-1);
    if (event.key === "ArrowRight") step(1);
    if (event.key === "Tab") {
      var focusables = $$('button, [href], input', sheet).filter(function (el) {
        return !el.hidden && el.offsetParent !== null;
      });
      if (!focusables.length) return;
      var first = focusables[0], last = focusables[focusables.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault(); last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault(); first.focus();
      }
    }
  });

  /* deslizar hacia abajo para cerrar en el móvil */
  (function swipeClose() {
    var panel = sheet.querySelector(".sheet__panel");
    var startY = null;
    panel.addEventListener("touchstart", function (event) {
      if (panel.scrollTop > 4) return;
      startY = event.touches[0].clientY;
    }, { passive: true });
    panel.addEventListener("touchmove", function (event) {
      if (startY === null) return;
      var delta = event.touches[0].clientY - startY;
      if (delta > 0) panel.style.transform = "translateY(" + Math.min(delta, 140) + "px)";
    }, { passive: true });
    panel.addEventListener("touchend", function () {
      if (startY === null) return;
      var moved = parseInt(panel.style.transform.replace(/[^\d-]/g, ""), 10) || 0;
      panel.style.transform = "";
      if (moved > 90) closeSheet();
      startY = null;
    });
  })();

  /* ---------------- consulta / compartir ---------------- */
  function orderMessage(item) {
    return "Hola JKN Aromas 👋\n\nMe interesa este perfume del catálogo:\n" +
      "• " + (item.brand ? item.brand + " — " : "") + item.name + "\n" +
      "• Presentación: " + item.size + "\n" +
      "• Precio: " + money(item.price) + "\n\n¿Está disponible?";
  }

  sheetAsk.addEventListener("click", function () {
    if (!current) return;
    var message = orderMessage(current);
    if (CONFIG.whatsapp) {
      window.open("https://wa.me/" + CONFIG.whatsapp.replace(/\D/g, "") +
        "?text=" + encodeURIComponent(message), "_blank", "noopener");
    } else {
      copyText(message, "Consulta copiada. Pégala en tu chat de WhatsApp.");
    }
  });

  sheetShare.addEventListener("click", function () {
    if (!current) return;
    var url = location.origin + location.pathname + "#p=" + encodeURIComponent(current.id);
    var data = { title: "JKN Aromas", text: current.brand + " — " + current.name, url: url };
    if (navigator.share) {
      navigator.share(data).catch(function () {});
    } else {
      copyText(url, "Enlace copiado para compartir.");
    }
  });

  sheetBrandLink.addEventListener("click", function () {
    if (!current || !current.brand) return;
    var brand = current.brand;
    closeSheet();
    setTimeout(function () { applyBrand(brand); }, 120);
  });

  function copyText(text, okMessage) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { toast(okMessage); },
        function () { legacyCopy(text, okMessage); });
    } else {
      legacyCopy(text, okMessage);
    }
  }
  function legacyCopy(text, okMessage) {
    var area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    try { document.execCommand("copy"); toast(okMessage); }
    catch (err) { toast("No se pudo copiar el texto."); }
    document.body.removeChild(area);
  }

  /* ---------------- contacto ---------------- */
  (function contact() {
    var host = $("#contactActions");
    if (!host) return;
    var actions = [];

    if (CONFIG.whatsapp) {
      actions.push('<a class="btn btn--gold" target="_blank" rel="noopener" href="https://wa.me/' +
        CONFIG.whatsapp.replace(/\D/g, "") + "?text=" +
        encodeURIComponent("Hola JKN Aromas 👋 Quiero información sobre un perfume del catálogo.") +
        '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v11H9l-5 4z"/></svg><span>Escríbenos por WhatsApp</span></a>');
    }
    if (CONFIG.instagram) {
      actions.push('<a class="btn btn--ghost" target="_blank" rel="noopener" href="' + esc(CONFIG.instagram) +
        '">Instagram</a>');
    }
    if (CONFIG.tiktok) {
      actions.push('<a class="btn btn--ghost" target="_blank" rel="noopener" href="' + esc(CONFIG.tiktok) +
        '">TikTok</a>');
    }
    if (CONFIG.email) {
      actions.push('<a class="btn btn--ghost" href="mailto:' + esc(CONFIG.email) + '">Correo</a>');
    }
    actions.push('<button class="btn btn--ghost" id="copyConsult" type="button">' +
      '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5h10"/></svg>' +
      "<span>Copiar mensaje de consulta</span></button>");

    if (CONFIG.whatsapp) {
      var digits = CONFIG.whatsapp.replace(/\D/g, "");
      var pretty = "+" + digits.charAt(0) + " (" + digits.substr(1, 3) + ") " +
        digits.substr(4, 3) + "-" + digits.substr(7, 4);
      actions.push('<p class="contact__phone">WhatsApp <a href="https://wa.me/' + digits +
        '" target="_blank" rel="noopener">' + pretty + "</a></p>");
    }

    host.innerHTML = actions.join("");
    var copyBtn = $("#copyConsult");
    if (copyBtn) {
      copyBtn.addEventListener("click", function () {
        copyText("Hola JKN Aromas 👋 Vi el catálogo en línea y quisiera consultar " +
          "precio y disponibilidad de un perfume. ¿Me ayudas?", "Mensaje copiado. Pégalo en tu WhatsApp.");
      });
    }
  })();

  /* ---------------- año ---------------- */
  $("#year").textContent = String(new Date().getFullYear());

  /* ---------------- enlaces internos suaves ---------------- */
  $$('a[href^="#"]').forEach(function (link) {
    link.addEventListener("click", function (event) {
      var id = link.getAttribute("href");
      if (!id || id === "#" || id.length < 2) return;
      if (id.indexOf("#p=") === 0) return;
      var target = document.getElementById(id.slice(1));
      if (!target) return;
      event.preventDefault();
      var top = target.getBoundingClientRect().top + window.scrollY - 64;
      window.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
    });
  });

  var focusSearch = $("[data-focus-search]");
  if (focusSearch) {
    focusSearch.addEventListener("click", function () {
      setTimeout(function () { qInput.focus(); }, 500);
    });
  }

  /* ---------------- base de datos (Supabase, opcional) ---------------- */
  function loadRemoteCatalog() {
    var cfg = window.JKN_SUPABASE || {};
    if (!cfg.url || !cfg.anonKey) return Promise.resolve(null);
    var base = String(cfg.url).replace(/\/+$/, "");
    var controller = ("AbortController" in window) ? new AbortController() : null;
    var timer = setTimeout(function () { if (controller) controller.abort(); }, 7000);
    var url = base + "/rest/v1/perfumes?select=*&active=eq.true&order=brand.asc,name.asc";

    return fetch(url, {
      headers: { apikey: cfg.anonKey, Authorization: "Bearer " + cfg.anonKey },
      signal: controller ? controller.signal : undefined
    }).then(function (response) {
      clearTimeout(timer);
      if (!response.ok) throw new Error("http " + response.status);
      return response.json();
    }).then(function (rows) {
      if (!Array.isArray(rows) || !rows.length) return null;
      return rows.map(function (row) {
        return {
          id: row.id,
          brand: row.brand || "",
          name: row.name || "",
          size: row.size || "",
          ml: row.ml || 0,
          price: row.price || 0,
          img: row.img || "",
          tags: row.tags || [],
          set: !!row.is_set,
          stock: row.stock,
          sortname: normalize(row.name)
        };
      });
    }).catch(function () {
      clearTimeout(timer);
      return null;
    });
  }

  function startUI() {
    computeBrands();
    construirIndice();
    renderBrandsUI();
    renderBrandSections();
    renderMarquee();
    renderCounters();
    setBrandLabel(state.brand);
    render(true);
  }

  /* ---------------- arranque ---------------- */
  startUI();

  loadRemoteCatalog().then(function (items) {
    if (!items || !items.length) return;
    ITEMS = items;
    state.brand = "";
    state.q = "";
    state.price = "all";
    qInput.value = "";
    clearQ.hidden = true;
    startUI();
    document.documentElement.setAttribute("data-fuente", "supabase");
  });

  /* enlace directo #p=id */
  (function deepLink() {
    var match = location.hash.match(/^#p=(.+)$/);
    if (!match) return;
    var id = decodeURIComponent(match[1]);
    if (ITEMS.some(function (it) { return it.id === id; })) {
      setTimeout(function () { openSheet(id); }, 650);
    }
  })();
})();
