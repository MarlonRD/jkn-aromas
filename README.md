# JKN Aromas · Web del catálogo

**En línea:** <https://marlonrd.github.io/jkn-aromas/>
**Repositorio:** <https://github.com/MarlonRD/jkn-aromas>

Sitio estático (HTML + CSS + JavaScript) con el catálogo completo de perfumes
JKN Aromas: **735 fragancias**, **119 marcas** y **686 fotos** extraídas del PDF
oficial. Tema negro con dorado, animaciones fluidas y adaptado a teléfonos.

Todo se genera con Python a partir del PDF del catálogo, así que cuando cambien
precios o perfumes solo hay que volver a ejecutar un script.

---

## 1. Ver la web en tu computadora

```bash
python serve.py
```

Abre <http://127.0.0.1:8000>. (También puedes abrir `index.html` con doble clic,
pero con el servidor es más parecido a la web real.)

## 2. Publicarla para todo el mundo

**En línea ahora mismo:** <https://marlonrd.github.io/jkn-aromas/>

Para una dirección sin “github” (tipo `https://jknaromas.pages.dev`):

- **Doble clic en `publicar-cloudflare.ps1`** → se abre Cloudflare en tu
  navegador, entras y la web queda publicada. No hay que copiar datos.
- O sube a mano **`jkn-aromas-pages.zip`** en el panel de Cloudflare Pages
  (Workers & Pages → Create → Pages → Upload assets).

Los pasos detallados están en **[DEPLOY.md](DEPLOY.md)**, junto con la
alternativa de GitHub Pages.

## 3. Qué hay en cada carpeta

| Ruta | Qué es |
| --- | --- |
| `index.html` | La página (estructura y textos). |
| `assets/css/style.css` | Estilos: negro, dorado, animaciones y responsive. |
| `assets/js/app.js` | Buscador, filtros, orden, panel de marcas y modal de cada perfume. |
| `assets/data/catalogo.js` | Los 735 perfumes (nombre, marca, presentación, precio, foto). Lo genera Python. |
| `assets/perfumes/` | Fotos de cada perfume (686 archivos). |
| `assets/logo.jpg`, `logo-nav.jpg`, `favicon.png`, `og-image.jpg` | Logo e imágenes de marca. |
| `tools/build_catalogo.py` | Convierte el PDF en los datos y las fotos. |
| `tools/build_supabase.py` | Genera el SQL con el esquema y los 735 perfumes para Supabase. |
| `tools/enhance_images.py` | Mejora las fotos a 1080 px en WebP. |
| `tools/loadtest.py` | Test de carga (ver `TEST-DE-CARGA.md`). |
| `admin.html` | Panel para editar precios y stock desde el celular. |
| `supabase/` | SQL de la base de datos e instrucciones (`LEEME.md`). |
| `tools/prepare_assets.py` | Genera el logo optimizado, el favicon y la imagen para redes. |
| `serve.py` | Servidor local para pruebas. |

## 4. Datos de contacto (WhatsApp, Instagram…)

Abre `assets/js/app.js` y edita el bloque del inicio:

```js
var CONFIG = {
  whatsapp: "18294200574",   // número internacional, sin + ni espacios
  instagram: "https://instagram.com/tu_usuario",
  tiktok: "",
  email: "ventas@tudominio.com"
};
```

Ahora mismo está el **+1 829-420-0574**. Los botones de consulta abren WhatsApp
con el perfume ya escrito (marca, presentación y precio).

## 5. Actualizar el catálogo (precios, perfumes nuevos, fotos)

1. Reemplaza el PDF: `JKN_AROMAS_Catalogo_Completo_245_Paginas.pdf`
   (o pasa otra ruta como argumento).
2. Ejecuta:

```bash
python tools/build_catalogo.py
```

Eso vuelve a leer el PDF, regenera `assets/data/catalogo.js`,
`assets/data/catalogo.json` y las fotos de `assets/perfumes/`.
Requiere Pillow (`pip install pillow`).

## 6. Cambiar el logo

1. Guarda el nuevo logo como `assets/logo.jpg` (cuadrado, ideal 1200 × 1200).
2. Ejecuta `python tools/prepare_assets.py` para regenerar el logo pequeño,
   el favicon y la imagen de redes.

## 7. Cómo está armada la experiencia

- **Portada** con el emblema, partículas doradas y contadores animados.
- **Buscador instantáneo** por perfume o marca (ignora acentos).
- **Filtros por rango de precio** y **ordenamiento** (marca, precio, nombre, tamaño).
- **Panel de marcas** con buscador y número de perfumes por marca.
- **Tarjeta interactiva**: al pasar el mouse se eleva, brilla el borde y aparece
  “Ver detalles”; al tocarla se abre la ficha del perfume.
- **Ficha del perfume**: foto grande, marca, nombre, presentación, precio, etiquetas
  (Set, Tester, Miniatura…), consulta por WhatsApp, compartir y navegación
  anterior/siguiente con el teclado.
- **Enlaces directos**: `.../#p=afnan-9pm-100ml-3-4oz` abre esa ficha al entrar.
- **Móvil**: menú desplegable, rejilla de dos columnas, ficha tipo hoja inferior
  (se cierra deslizando hacia abajo).
- Respeta `prefers-reduced-motion` y tiene foco visible para navegación con teclado.

## 8. Notas

- Los precios están en pesos dominicanos (RD$) tal como aparecen en el PDF.
- 49 perfumes no tienen foto en el PDF original; en la web muestran una tarjeta
  elegante con el frasco en dorado en lugar de una imagen rota.
- El catálogo es informativo: conviene confirmar disponibilidad antes de vender.
