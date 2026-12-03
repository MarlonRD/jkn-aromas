# Publicar JKN Aromas en internet

La web es 100% estática: no necesita base de datos ni servidor propio. Con
cualquiera de estas opciones queda en línea, con HTTPS y un enlace que cualquier
persona puede abrir desde el teléfono.

> Antes de publicar: pon tu número de WhatsApp en `assets/js/app.js` (ver
> [README.md](README.md#4-datos-de-contacto-whatsapp-instagram)).
> Ya está configurado el **+1 829-420-0574**; cámbialo si usas otro.

---

## ⭐ Cloudflare Pages · subida directa (sin GitHub, URL `jknaromas.pages.dev`)

Hay dos formas. La **B** es la más rápida si quieres que se haga todo solo.

### B. Con un doble clic (no compartes ningún dato)

Clic derecho en **`publicar-cloudflare.ps1`** → *Ejecutar con PowerShell*.
El script abre el navegador para que inicies sesión (o crees la cuenta gratis) en
Cloudflare; tú pulsas **Allow** y él crea el proyecto `jknaromas` y sube la web.
No hay que copiar tokens ni contraseñas.

### A. Subiendo el ZIP a mano

Ya está todo empaquetado en **`jkn-aromas-pages.zip`** (699 archivos, 3.5 MB).

1. Crea una cuenta gratis en <https://dash.cloudflare.com/sign-up>.
2. En el menú lateral: **Workers & Pages** → **Create** → pestaña **Pages** →
   **Upload assets** → **Get started**.
3. Nombre del proyecto: **`jknaromas`** — exactamente así, sin guiones
   (de ese nombre sale la dirección).
4. **Create project** y arrastra el archivo `jkn-aromas-pages.zip`
   (o la carpeta descomprimida) a la zona de subida.
5. **Deploy site**. En unos segundos queda en:

   ### 👉 https://jknaromas.pages.dev

Para actualizar el catálogo: vuelve a **Create new deployment** y sube un ZIP
nuevo (o el mismo con los cambios), o ejecuta otra vez el script.

**Dominio propio (`jknaromas.store`):** en el proyecto → **Custom domains** →
**Set up a custom domain** y escribe el dominio. Si lo compras en Cloudflare, los
DNS se configuran solos; si es en otro registrador, te dará un registro `CNAME`
para añadir. El certificado HTTPS es automático.

---

## Vía rápida · `publicar.ps1` (GitHub Pages)

El proyecto ya está listo como repositorio git con su primer commit.

1. Clic derecho en **`publicar.ps1`** → *Ejecutar con PowerShell*.
2. Usa la credencial de GitHub que ya tienes guardada en Windows
   (usuario `MarlonRD`). Si no la encuentra, te pedirá un token:
   créalo en <https://github.com/settings/tokens/new?scopes=repo> y pégalo.
3. El script crea el repositorio `jkn-aromas`, sube la web, activa GitHub Pages
   y ajusta los enlaces del sitio.

Tu catálogo quedará en **`https://TU-USUARIO.github.io/jkn-aromas/`**
(la primera vez GitHub tarda 1–2 minutos).

---

## Opción A · GitHub Desktop (sin comandos)

1. Instala <https://desktop.github.com/> e inicia sesión.
2. **File → Add local repository** y elige esta carpeta
   (`C:\Users\Marlon\OneDrive\Desktop\JKN web`).
3. Arriba aparece **Publish repository**: desmarca *Keep this code private* y
   publica.
4. En GitHub, abre el repositorio → **Settings → Pages** →
   *Source: Deploy from a branch* → **main** → **/ (root)** → **Save**.
5. Espera un minuto y abre `https://TU-USUARIO.github.io/jkn-aromas/`.

Cuando actualices el catálogo, en GitHub Desktop: escribe un resumen → **Commit
to main** → **Push origin**. GitHub Pages republica solo.

---

## Opción B · Manual con Git

```bash
git remote add origin https://github.com/TU-USUARIO/jkn-aromas.git
git push -u origin main
```

Luego activa Pages en **Settings → Pages** (branch `main`, carpeta `/root`).

El archivo `.nojekyll` ya está incluido para que GitHub sirva todas las carpetas
tal cual.

### Dominio propio en GitHub Pages

Settings → Pages → **Custom domain**, escribe tu dominio y crea el registro DNS
`CNAME` apuntando a `TU-USUARIO.github.io`.

---

## Opción C · Cloudflare Pages

Gratis, sin límite de visitas y con CDN rápido.

1. Sube el proyecto a GitHub (opción A o B).
2. En <https://dash.cloudflare.com/> → **Workers & Pages** → **Create** →
   **Pages** → **Connect to Git**.
3. Elige el repositorio y configura:
   - **Framework preset:** None
   - **Build command:** *(vacío)*
   - **Build output directory:** `/`
4. **Save and Deploy**. Queda en `https://jkn-aromas.pages.dev`.

Si prefieres subirlo sin Git:

```bash
npx wrangler pages deploy . --project-name jkn-aromas
```

---

## Después de publicar

1. **Cambia la URL** en `index.html` (`<link rel="canonical">`), `robots.txt` y
   `sitemap.xml` si usas un dominio propio (`publicar.ps1` ya lo hace solo).
2. Comprueba en el teléfono: menú, buscador, filtros y la ficha de un perfume.
3. Comparte el enlace por WhatsApp o Instagram; al abrirlo se ve la vista previa
   con el logo (imagen `assets/og-image.jpg`).
4. Si actualizas el catálogo: `python tools/build_catalogo.py`, luego commit y
   push. Cloudflare Pages y GitHub Pages publican solos.

## ¿Y si quieres un formulario de pedidos?

Esta web es de catálogo + consulta por WhatsApp (lo más usado en RD y lo más
barato de mantener). Si más adelante quieres carrito y pagos, se puede añadir
una pasarela (por ejemplo Stripe o Azul) sin rehacer el diseño.

