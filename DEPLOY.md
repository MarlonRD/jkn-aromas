# Publicar JKN Aromas en internet

La web es 100% estÃ¡tica: no necesita base de datos ni servidor propio. Con
cualquiera de estas opciones queda en lÃ­nea, con HTTPS y un enlace que cualquier
persona puede abrir desde el telÃ©fono.

> Antes de publicar: pon tu nÃºmero de WhatsApp en `assets/js/app.js` (ver
> [README.md](README.md#4-datos-de-contacto-whatsapp-instagram)).
> Ya estÃ¡ configurado el **+1 829-420-0574**; cÃ¡mbialo si usas otro.

---

## VÃ­a rÃ¡pida Â· `publicar.ps1` (GitHub Pages)

El proyecto ya estÃ¡ listo como repositorio git con su primer commit.

1. Clic derecho en **`publicar.ps1`** â†’ *Ejecutar con PowerShell*.
2. Usa la credencial de GitHub que ya tienes guardada en Windows
   (usuario `MarlonRD`). Si no la encuentra, te pedirÃ¡ un token:
   crÃ©alo en <https://github.com/settings/tokens/new?scopes=repo> y pÃ©galo.
3. El script crea el repositorio `jkn-aromas`, sube la web, activa GitHub Pages
   y ajusta los enlaces del sitio.

Tu catÃ¡logo quedarÃ¡ en **`https://TU-USUARIO.github.io/jkn-aromas/`**
(la primera vez GitHub tarda 1â€“2 minutos).

---

## OpciÃ³n A Â· GitHub Desktop (sin comandos)

1. Instala <https://desktop.github.com/> e inicia sesiÃ³n.
2. **File â†’ Add local repository** y elige esta carpeta
   (`C:\Users\Marlon\OneDrive\Desktop\JKN web`).
3. Arriba aparece **Publish repository**: desmarca *Keep this code private* y
   publica.
4. En GitHub, abre el repositorio â†’ **Settings â†’ Pages** â†’
   *Source: Deploy from a branch* â†’ **main** â†’ **/ (root)** â†’ **Save**.
5. Espera un minuto y abre `https://TU-USUARIO.github.io/jkn-aromas/`.

Cuando actualices el catÃ¡logo, en GitHub Desktop: escribe un resumen â†’ **Commit
to main** â†’ **Push origin**. GitHub Pages republica solo.

---

## OpciÃ³n B Â· Manual con Git

```bash
git remote add origin https://github.com/TU-USUARIO/jkn-aromas.git
git push -u origin main
```

Luego activa Pages en **Settings â†’ Pages** (branch `main`, carpeta `/root`).

El archivo `.nojekyll` ya estÃ¡ incluido para que GitHub sirva todas las carpetas
tal cual.

### Dominio propio en GitHub Pages

Settings â†’ Pages â†’ **Custom domain**, escribe tu dominio y crea el registro DNS
`CNAME` apuntando a `TU-USUARIO.github.io`.

---

## OpciÃ³n C Â· Cloudflare Pages

Gratis, sin lÃ­mite de visitas y con CDN rÃ¡pido.

1. Sube el proyecto a GitHub (opciÃ³n A o B).
2. En <https://dash.cloudflare.com/> â†’ **Workers & Pages** â†’ **Create** â†’
   **Pages** â†’ **Connect to Git**.
3. Elige el repositorio y configura:
   - **Framework preset:** None
   - **Build command:** *(vacÃ­o)*
   - **Build output directory:** `/`
4. **Save and Deploy**. Queda en `https://jkn-aromas.pages.dev`.

Si prefieres subirlo sin Git:

```bash
npx wrangler pages deploy . --project-name jkn-aromas
```

---

## DespuÃ©s de publicar

1. **Cambia la URL** en `index.html` (`<link rel="canonical">`), `robots.txt` y
   `sitemap.xml` si usas un dominio propio (`publicar.ps1` ya lo hace solo).
2. Comprueba en el telÃ©fono: menÃº, buscador, filtros y la ficha de un perfume.
3. Comparte el enlace por WhatsApp o Instagram; al abrirlo se ve la vista previa
   con el logo (imagen `assets/og-image.jpg`).
4. Si actualizas el catÃ¡logo: `python tools/build_catalogo.py`, luego commit y
   push. Cloudflare Pages y GitHub Pages publican solos.

## Â¿Y si quieres un formulario de pedidos?

Esta web es de catÃ¡logo + consulta por WhatsApp (lo mÃ¡s usado en RD y lo mÃ¡s
barato de mantener). Si mÃ¡s adelante quieres carrito y pagos, se puede aÃ±adir
una pasarela (por ejemplo Stripe o Azul) sin rehacer el diseÃ±o.


