# Publicar JKN Aromas en internet

La web es 100% estática: no necesita base de datos ni servidor propio. Con
cualquiera de estas dos opciones queda en línea, con HTTPS y un enlace que
cualquier persona puede abrir desde el teléfono.

> Antes de publicar: pon tu número de WhatsApp en `assets/js/app.js` (ver
> [README.md](README.md#4-datos-de-contacto-whatsapp-instagram)).

---

## Opción A · Cloudflare Pages (recomendado)

Gratis, rápido y sin límite de visitas.

### A.1 Con Git (se actualiza solo)

1. Crea un repositorio en GitHub y sube esta carpeta:

   ```bash
   git init
   git add .
   git commit -m "JKN Aromas: catálogo web"
   git branch -M main
   git remote add origin https://github.com/TU-USUARIO/jkn-aromas.git
   git push -u origin main
   ```

2. Entra a <https://dash.cloudflare.com/> → **Workers & Pages** → **Create** →
   **Pages** → **Connect to Git**.
3. Elige el repositorio y configura:
   - **Framework preset:** None
   - **Build command:** *(vacío)*
   - **Build output directory:** `/`
4. **Save and Deploy**. En 1–2 minutos tendrás algo como
   `https://jkn-aromas.pages.dev`.

### A.2 Sin Git (subida directa)

```bash
npx wrangler pages deploy . --project-name jkn-aromas
```

La primera vez abre el navegador para autorizar tu cuenta de Cloudflare.

### Dominio propio

En el proyecto → **Custom domains** → **Set up a domain** y sigue las
instrucciones (si el dominio está en Cloudflare, es automático).

---

## Opción B · GitHub Pages

1. Crea el repositorio y sube el proyecto (los mismos comandos de A.1).
2. En el repositorio: **Settings** → **Pages**.
3. En *Build and deployment*: **Source: Deploy from a branch**,
   **Branch: main**, carpeta **/ (root)** → **Save**.
4. Espera un minuto: la web queda en
   `https://TU-USUARIO.github.io/jkn-aromas/`.

El archivo `.nojekyll` ya está incluido para que GitHub sirva todas las carpetas
tal cual.

### Dominio propio en GitHub Pages

Settings → Pages → **Custom domain**, escribe tu dominio y crea el registro DNS
`CNAME` apuntando a `TU-USUARIO.github.io`.

---

## Después de publicar

1. **Cambia la URL** en `index.html` (`<link rel="canonical">` y `og:image`),
   en `robots.txt` y en `sitemap.xml` para que Google indexe el dominio real.
2. Comprueba en el teléfono: menú, buscador, filtros y la ficha de un perfume.
3. Comparte el enlace por WhatsApp o Instagram; al abrirlo se ve la vista previa
   con el logo (imagen `assets/og-image.jpg`).
4. Si actualizas el catálogo, vuelve a ejecutar `python tools/build_catalogo.py`
   y sube los cambios (`git add . && git commit -m "catálogo actualizado" && git push`).
   Cloudflare Pages y GitHub Pages publican solos.

## ¿Y si quieres un formulario de pedidos?

Esta web es de catálogo + consulta por WhatsApp (lo más usado en RD y lo más
barato de mantener). Si más adelante quieres carrito y pagos, se puede añadir
una pasarela (por ejemplo Stripe o Azul) sin rehacer el diseño.
