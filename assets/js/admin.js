/* =========================================================
   JKN AROMAS · panel de administración (Supabase)
   ========================================================= */
(function () {
  "use strict";

  var cfg = window.JKN_SUPABASE || {};
  var $ = function (sel) { return document.querySelector(sel); };

  var loginView = $("#loginView");
  var adminView = $("#adminView");
  var configView = $("#configView");
  var loginMsg = $("#loginMsg");
  var saveMsg = $("#saveMsg");
  var tbody = $("#tbody");
  var countEl = $("#count");
  var qInput = $("#q");
  var onlyActive = $("#onlyActive");

  if (!cfg.url || !cfg.anonKey) {
    configView.style.display = "block";
    return;
  }

  var API = String(cfg.url).replace(/\/+$/, "");
  var STORE = "jkn-admin-session";
  var session = null;
  var perfumes = [];

  try {
    session = JSON.parse(localStorage.getItem(STORE) || "null");
  } catch (error) {
    session = null;
  }

  function keepSession(value) {
    session = value;
    try {
      if (value) localStorage.setItem(STORE, JSON.stringify(value));
      else localStorage.removeItem(STORE);
    } catch (error) {}
  }

  function message(el, text, kind) {
    el.textContent = text;
    el.className = "msg " + (kind || "ok");
    clearTimeout(el._t);
    el._t = setTimeout(function () { el.className = "msg"; }, 5000);
  }

  function esc(text) {
    return String(text == null ? "" : text)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  /* ---------------- sesión ---------------- */
  function login(email, password) {
    return fetch(API + "/auth/v1/token?grant_type=password", {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: cfg.anonKey },
      body: JSON.stringify({ email: email, password: password })
    }).then(function (response) {
      if (!response.ok) throw new Error("Credenciales incorrectas");
      return response.json();
    });
  }

  function refresh() {
    if (!session || !session.refresh_token) return Promise.reject(new Error("sin sesión"));
    return fetch(API + "/auth/v1/token?grant_type=refresh_token", {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: cfg.anonKey },
      body: JSON.stringify({ refresh_token: session.refresh_token })
    }).then(function (response) {
      if (!response.ok) throw new Error("sesión expirada");
      return response.json();
    }).then(function (data) {
      keepSession(data);
      return data;
    });
  }

  function authFetch(url, options, retry) {
    options = options || {};
    options.headers = Object.assign({}, options.headers, {
      apikey: cfg.anonKey,
      Authorization: "Bearer " + (session ? session.access_token : "")
    });
    return fetch(url, options).then(function (response) {
      if (response.status === 401 && !retry) {
        return refresh().then(function () { return authFetch(url, options, true); });
      }
      return response;
    });
  }

  /* ---------------- datos ---------------- */
  function loadPerfumes() {
    return authFetch(API + "/rest/v1/perfumes?select=*&order=brand.asc,name.asc")
      .then(function (response) {
        if (!response.ok) throw new Error("No se pudieron cargar los perfumes (" + response.status + ")");
        return response.json();
      });
  }

  function saveRow(item, patch) {
    return authFetch(
      API + "/rest/v1/perfumes?id=eq." + encodeURIComponent(item.id),
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Prefer: "return=minimal" },
        body: JSON.stringify(patch)
      }
    ).then(function (response) {
      if (!response.ok) throw new Error("Error al guardar (" + response.status + ")");
      Object.assign(item, patch);
      return true;
    });
  }

  /* ---------------- pintar tabla ---------------- */
  function filtered() {
    var term = (qInput.value || "").toLowerCase().trim();
    return perfumes.filter(function (item) {
      if (onlyActive.checked && !item.active) return false;
      if (!term) return true;
      return (item.brand + " " + item.name + " " + item.size).toLowerCase().indexOf(term) !== -1;
    });
  }

  function render() {
    var list = filtered();
    countEl.textContent = list.length + " de " + perfumes.length + " perfumes";
    if (!list.length) {
      tbody.innerHTML = '<tr><td colspan="7" class="empty">Sin resultados</td></tr>';
      return;
    }
    tbody.innerHTML = list.map(function (item) {
      return '<tr data-id="' + esc(item.id) + '">' +
        "<td>" + (item.img ? '<img src="' + esc(item.img) + '" alt="" loading="lazy">' : "") + "</td>" +
        '<td><div class="brand">' + esc(item.brand) + '</div><div class="name">' + esc(item.name) + "</div></td>" +
        "<td>" + esc(item.size) + "</td>" +
        '<td><input type="number" min="0" step="50" value="' + (item.price || 0) + '" data-field="price"></td>' +
        '<td><input type="number" min="0" step="1" value="' + (item.stock == null ? 1 : item.stock) + '" data-field="stock"></td>' +
        '<td><label class="switch"><input type="checkbox" data-field="active"' + (item.active ? " checked" : "") + "></label></td>" +
        '<td><button type="button" data-save>Guardar</button><span class="status"></span></td>' +
        "</tr>";
    }).join("");
  }

  /* ---------------- eventos ---------------- */
  tbody.addEventListener("change", function (event) {
    var row = event.target.closest("tr");
    if (!row || !event.target.dataset.field) return;
    var status = row.querySelector(".status");
    if (status) { status.className = "status dirty"; status.textContent = "sin guardar"; }
  });

  tbody.addEventListener("click", function (event) {
    var button = event.target.closest("[data-save]");
    if (!button) return;
    var row = button.closest("tr");
    var item = perfumes.filter(function (p) { return p.id === row.dataset.id; })[0];
    if (!item) return;

    var patch = {
      price: Number(row.querySelector('[data-field="price"]').value) || 0,
      stock: Number(row.querySelector('[data-field="stock"]').value) || 0,
      active: row.querySelector('[data-field="active"]').checked
    };

    button.disabled = true;
    var status = row.querySelector(".status");
    status.className = "status";
    status.textContent = "guardando…";

    saveRow(item, patch).then(function () {
      status.className = "status saved";
      status.textContent = "guardado ✓";
    }).catch(function (error) {
      status.className = "status";
      status.textContent = "";
      message(saveMsg, error.message, "err");
    }).then(function () {
      button.disabled = false;
    });
  });

  qInput.addEventListener("input", render);
  onlyActive.addEventListener("change", render);

  $("#logout").addEventListener("click", function () {
    keepSession(null);
    perfumes = [];
    adminView.style.display = "none";
    $("#session").style.display = "none";
    loginView.style.display = "block";
  });

  $("#loginBtn").addEventListener("click", function () {
    var email = $("#email").value.trim();
    var password = $("#password").value;
    if (!email || !password) {
      message(loginMsg, "Escribe tu correo y contraseña.", "err");
      return;
    }
    var button = $("#loginBtn");
    button.disabled = true;
    message(loginMsg, "Entrando…", "ok");

    login(email, password).then(function (data) {
      keepSession(data);
      return boot();
    }).catch(function (error) {
      message(loginMsg, error.message || "No se pudo entrar.", "err");
    }).then(function () {
      button.disabled = false;
    });
  });

  $("#password").addEventListener("keydown", function (event) {
    if (event.key === "Enter") $("#loginBtn").click();
  });

  /* ---------------- arranque ---------------- */
  function boot() {
    return loadPerfumes().then(function (rows) {
      perfumes = rows;
      loginView.style.display = "none";
      adminView.style.display = "block";
      $("#session").style.display = "block";
      $("#whoami").textContent = (session && session.user && session.user.email) || "";
      render();
    });
  }

  if (session && session.access_token) {
    boot().catch(function () {
      keepSession(null);
      loginView.style.display = "block";
    });
  } else {
    loginView.style.display = "block";
  }
})();
