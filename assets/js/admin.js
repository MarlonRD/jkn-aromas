/* =========================================================
   JKN AROMAS · panel de administración (Supabase)
   - Solo entra el correo autorizado en supabase-config.js
   - Permite publicar perfumes nuevos con foto, nombre y precio
   ========================================================= */
(function () {
  "use strict";

  var cfg = window.JKN_SUPABASE || {};
  var $ = function (sel) { return document.querySelector(sel); };

  var loginView = $("#loginView");
  var adminView = $("#adminView");
  var configView = $("#configView");
  var editor = $("#editor");
  var loginMsg = $("#loginMsg");
  var saveMsg = $("#saveMsg");
  var editorMsg = $("#editorMsg");
  var tbody = $("#tbody");
  var countEl = $("#count");
  var qInput = $("#q");
  var onlyActive = $("#onlyActive");

  if (!cfg.url || !cfg.anonKey) {
    configView.hidden = false;
    return;
  }

  var API = String(cfg.url).replace(/\/+$/, "");
  var ADMIN_EMAIL = String(cfg.adminEmail || "").trim().toLowerCase();
  var STORE = "jkn-admin-session";

  var session = null;
  var perfumes = [];
  var editing = null;     // perfume que se está editando (null = nuevo)
  var photoBlob = null;   // foto elegida en el formulario

  try {
    session = JSON.parse(localStorage.getItem(STORE) || "null");
  } catch (error) {
    session = null;
  }

  /* ---------------- utilidades ---------------- */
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
    el._t = setTimeout(function () { el.className = "msg"; }, 6000);
  }

  function esc(text) {
    return String(text == null ? "" : text)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function money(value) {
    return "RD$" + Number(value || 0).toLocaleString("es-DO");
  }

  function slugify(text) {
    return String(text || "")
      .toLowerCase()
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
  }

  function emailOfUser() {
    return (session && session.user && session.user.email ? session.user.email : "").toLowerCase();
  }

  /* ---------------- sesión ---------------- */
  function login(email, password) {
    return fetch(API + "/auth/v1/token?grant_type=password", {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: cfg.anonKey },
      body: JSON.stringify({ email: email, password: password })
    }).then(function (response) {
      if (!response.ok) throw new Error("Correo o contraseña incorrectos.");
      return response.json();
    });
  }

  function refreshToken() {
    if (!session || !session.refresh_token) return Promise.reject(new Error("sin sesión"));
    return fetch(API + "/auth/v1/token?grant_type=refresh_token", {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: cfg.anonKey },
      body: JSON.stringify({ refresh_token: session.refresh_token })
    }).then(function (response) {
      if (!response.ok) throw new Error("La sesión expiró.");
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
        return refreshToken().then(function () { return authFetch(url, options, true); });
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

  function saveItem(payload, id) {
    var url = id
      ? API + "/rest/v1/perfumes?id=eq." + encodeURIComponent(id)
      : API + "/rest/v1/perfumes";
    return authFetch(url, {
      method: id ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json", Prefer: "return=representation" },
      body: JSON.stringify(payload)
    }).then(function (response) {
      if (!response.ok) {
        return response.text().then(function (text) {
          throw new Error("No se pudo guardar (" + response.status + "). " + String(text).slice(0, 140));
        });
      }
      return response.json();
    });
  }

  function deleteItem(id) {
    return authFetch(API + "/rest/v1/perfumes?id=eq." + encodeURIComponent(id), { method: "DELETE" })
      .then(function (response) {
        if (!response.ok) throw new Error("No se pudo borrar (" + response.status + ")");
        return true;
      });
  }

  /* ---------------- foto ---------------- */
  function resizeImage(file) {
    return new Promise(function (resolve, reject) {
      var objectUrl = URL.createObjectURL(file);
      var image = new Image();
      image.onload = function () {
        var max = 1080;
        var scale = Math.min(1, max / Math.max(image.width, image.height));
        var canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(image.width * scale));
        canvas.height = Math.max(1, Math.round(image.height * scale));
        var ctx = canvas.getContext("2d");
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
        canvas.toBlob(function (blob) {
          URL.revokeObjectURL(objectUrl);
          if (blob) resolve(blob);
          else reject(new Error("No se pudo procesar la imagen."));
        }, "image/jpeg", 0.88);
      };
      image.onerror = function () {
        URL.revokeObjectURL(objectUrl);
        reject(new Error("El archivo no es una imagen válida."));
      };
      image.src = objectUrl;
    });
  }

  function uploadPhoto(blob, baseSlug) {
    var key = (baseSlug || "perfume") + "-" + Date.now() + ".jpg";
    var url = API + "/storage/v1/object/perfumes/" + encodeURIComponent(key);
    return authFetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "image/jpeg",
        "x-upsert": "true",
        "cache-control": "public, max-age=31536000"
      },
      body: blob
    }).then(function (response) {
      if (!response.ok) {
        return response.text().then(function (text) {
          throw new Error("No se pudo subir la foto (" + response.status + "). " + String(text).slice(0, 140));
        });
      }
      return API + "/storage/v1/object/public/perfumes/" + encodeURIComponent(key);
    });
  }

  /* ---------------- tabla ---------------- */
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
      var foto = item.img
        ? '<img src="' + esc(item.img) + '" alt="" loading="lazy">'
        : '<div class="nobg" style="width:46px;height:46px;border-radius:8px">sin foto</div>';
      return '<tr data-id="' + esc(item.id) + '">' +
        "<td>" + foto + "</td>" +
        '<td><div class="b">' + esc(item.brand) + '</div><div class="n">' + esc(item.name) + "</div></td>" +
        "<td>" + esc(item.size) + "</td>" +
        '<td class="price">' + money(item.price) + "</td>" +
        '<td>' + (item.stock == null ? "—" : item.stock) + "</td>" +
        '<td><span class="badge ' + (item.active ? "on" : "off") + '">' + (item.active ? "visible" : "oculto") + "</span></td>" +
        '<td style="text-align:right;white-space:nowrap">' +
        '<button type="button" data-edit>Editar</button> ' +
        '<button type="button" class="danger" data-del>Borrar</button>' +
        "</td></tr>";
    }).join("");
  }

  /* ---------------- editor ---------------- */
  function resetEditor() {
    editing = null;
    photoBlob = null;
    $("#fBrand").value = "";
    $("#fName").value = "";
    $("#fSize").value = "";
    $("#fPrice").value = "";
    $("#fStock").value = "1";
    $("#fActive").checked = true;
    $("#fPhoto").value = "";
    $("#fPreview").removeAttribute("src");
    $("#fPreview").style.visibility = "hidden";
    $("#editorTitle").textContent = "Publicar perfume";
    $("#saveBtn").textContent = "Publicar";
    editorMsg.className = "msg";
  }

  function openEditor(item) {
    resetEditor();
    if (item) {
      editing = item;
      $("#fBrand").value = item.brand || "";
      $("#fName").value = item.name || "";
      $("#fSize").value = item.size || "";
      $("#fPrice").value = item.price || "";
      $("#fStock").value = item.stock == null ? 1 : item.stock;
      $("#fActive").checked = !!item.active;
      if (item.img) {
        $("#fPreview").src = item.img;
        $("#fPreview").style.visibility = "visible";
      }
      $("#editorTitle").textContent = "Editar perfume";
      $("#saveBtn").textContent = "Guardar cambios";
    }
    editor.hidden = false;
    setTimeout(function () { $("#fBrand").focus(); }, 60);
  }

  function closeEditor() {
    editor.hidden = true;
    resetEditor();
  }

  $("#fPhoto").addEventListener("change", function (event) {
    var file = event.target.files && event.target.files[0];
    if (!file) return;
    photoBlob = file;
    $("#fPreview").src = URL.createObjectURL(file);
    $("#fPreview").style.visibility = "visible";
  });

  $("#newBtn").addEventListener("click", function () { openEditor(null); });
  $("#cancelBtn").addEventListener("click", closeEditor);
  editor.addEventListener("click", function (event) {
    if (event.target === editor) closeEditor();
  });
  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && !editor.hidden) closeEditor();
  });

  $("#saveBtn").addEventListener("click", function () {
    var brand = $("#fBrand").value.trim();
    var name = $("#fName").value.trim();
    var size = $("#fSize").value.trim();
    var price = Number($("#fPrice").value);
    var stock = Number($("#fStock").value);
    var active = $("#fActive").checked;

    if (!brand) return message(editorMsg, "Escribe la marca.", "err");
    if (!name) return message(editorMsg, "Escribe el nombre del perfume.", "err");
    if (!price || price <= 0) return message(editorMsg, "Escribe un precio válido.", "err");

    var button = $("#saveBtn");
    button.disabled = true;
    message(editorMsg, "Guardando…", "ok");

    var baseSlug = slugify(brand + " " + name + " " + size) || "perfume";

    var prepararFoto = photoBlob
      ? resizeImage(photoBlob).then(function (blob) { return uploadPhoto(blob, baseSlug); })
      : Promise.resolve(editing ? editing.img || "" : "");

    prepararFoto.then(function (imgUrl) {
      var payload = {
        brand: brand,
        name: name,
        size: size,
        ml: (function () {
          var match = size.match(/(\d+)\s*ml/i);
          return match ? Number(match[1]) : 0;
        })(),
        price: price,
        stock: isNaN(stock) ? 1 : stock,
        active: active,
        img: imgUrl || ""
      };

      if (!editing) {
        var id = baseSlug;
        var usado = perfumes.some(function (p) { return p.id === id; });
        if (usado) id = baseSlug + "-" + Math.random().toString(36).slice(2, 6);
        payload.id = id;
        payload.tags = [];
        payload.is_set = /set/i.test(name + " " + size);
      }

      return saveItem(payload, editing ? editing.id : null);
    }).then(function () {
      closeEditor();
      return loadPerfumes();
    }).then(function (rows) {
      perfumes = rows;
      render();
      message(saveMsg, editing ? "Perfume actualizado." : "Perfume publicado en el catálogo.", "ok");
    }).catch(function (error) {
      message(editorMsg, error.message || "No se pudo guardar.", "err");
    }).then(function () {
      button.disabled = false;
    });
  });

  /* ---------------- acciones de la tabla ---------------- */
  tbody.addEventListener("click", function (event) {
    var row = event.target.closest("tr");
    if (!row) return;
    var item = perfumes.filter(function (p) { return p.id === row.dataset.id; })[0];
    if (!item) return;

    if (event.target.closest("[data-edit]")) {
      openEditor(item);
      return;
    }

    if (event.target.closest("[data-del]")) {
      if (!window.confirm("¿Borrar \"" + item.brand + " " + item.name + "\" del catálogo?")) return;
      deleteItem(item.id).then(function () {
        perfumes = perfumes.filter(function (p) { return p.id !== item.id; });
        render();
        message(saveMsg, "Perfume borrado.", "ok");
      }).catch(function (error) {
        message(saveMsg, error.message, "err");
      });
    }
  });

  qInput.addEventListener("input", render);
  onlyActive.addEventListener("change", render);

  $("#logout").addEventListener("click", function () {
    keepSession(null);
    perfumes = [];
    adminView.hidden = true;
    $("#session").style.display = "none";
    loginView.hidden = false;
  });

  $("#loginBtn").addEventListener("click", function () {
    var email = $("#email").value.trim();
    var password = $("#password").value;
    if (!email || !password) return message(loginMsg, "Escribe tu correo y contraseña.", "err");

    var button = $("#loginBtn");
    button.disabled = true;
    message(loginMsg, "Entrando…", "ok");

    login(email, password).then(function (data) {
      var quien = (data.user && data.user.email ? data.user.email : email).toLowerCase();
      if (ADMIN_EMAIL && quien !== ADMIN_EMAIL) {
        throw new Error("Esta cuenta no es la administradora del catálogo.");
      }
      keepSession(data);
      return boot();
    }).catch(function (error) {
      keepSession(null);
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
    if (ADMIN_EMAIL && emailOfUser() && emailOfUser() !== ADMIN_EMAIL) {
      keepSession(null);
      return Promise.reject(new Error("Esta cuenta no es la administradora."));
    }
    return loadPerfumes().then(function (rows) {
      perfumes = rows;
      loginView.hidden = true;
      adminView.hidden = false;
      $("#session").style.display = "flex";
      $("#whoami").textContent = emailOfUser();
      render();
    });
  }

  if (session && session.access_token) {
    boot().catch(function () {
      keepSession(null);
      loginView.hidden = false;
    });
  } else {
    loginView.hidden = false;
  }
})();
