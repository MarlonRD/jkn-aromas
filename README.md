# JKN Aromas Â· Web del catÃ¡logo

Sitio estÃ¡tico (HTML + CSS + JavaScript) con el catÃ¡logo completo de perfumes
JKN Aromas: **735 fragancias**, **119 marcas** y **686 fotos** extraÃ­das del PDF
oficial. Tema negro con dorado, animaciones fluidas y adaptado a telÃ©fonos.

Todo se genera con Python a partir del PDF del catÃ¡logo, asÃ­ que cuando cambien
precios o perfumes solo hay que volver a ejecutar un script.

---

## 1. Ver la web en tu computadora

```bash
python serve.py
```

Abre <http://127.0.0.1:8000>. (TambiÃ©n puedes abrir `index.html` con doble clic,
pero con el servidor es mÃ¡s parecido a la web real.)

## 2. Publicarla para todo el mundo

El proyecto ya estÃ¡ listo como repositorio git. Lo mÃ¡s rÃ¡pido:

**Clic derecho en `publicar.ps1` â†’ â€œEjecutar con PowerShellâ€.** Crea el
repositorio en GitHub, sube la web, activa GitHub Pages y ajusta los enlaces.

TambiÃ©n puedes hacerlo sin comandos con **GitHub Desktop**. Los pasos exactos
estÃ¡n en **[DEPLOY.md](DEPLOY.md)**, junto con la alternativa de Cloudflare Pages.

## 3. QuÃ© hay en cada carpeta

| Ruta | QuÃ© es |
| --- | --- |
| `index.html` | La pÃ¡gina (estructura y textos). |
| `assets/css/style.css` | Estilos: negro, dorado, animaciones y responsive. |
| `assets/js/app.js` | Buscador, filtros, orden, panel de marcas y modal de cada perfume. |
| `assets/data/catalogo.js` | Los 735 perfumes (nombre, marca, presentaciÃ³n, precio, foto). Lo genera Python. |
| `assets/perfumes/` | Fotos de cada perfume (686 archivos). |
| `assets/logo.jpg`, `logo-nav.jpg`, `favicon.png`, `og-image.jpg` | Logo e imÃ¡genes de marca. |
| `tools/build_catalogo.py` | Convierte el PDF en los datos y las fotos. |
| `tools/prepare_assets.py` | Genera el logo optimizado, el favicon y la imagen para redes. |
| `serve.py` | Servidor local para pruebas. |

## 4. Datos de contacto (WhatsApp, Instagramâ€¦)

Abre `assets/js/app.js` y edita el bloque del inicio:

```js
var CONFIG = {
  whatsapp: "18294200574",   // nÃºmero internacional, sin + ni espacios
  instagram: "https://instagram.com/tu_usuario",
  tiktok: "",
  email: "ventas@tudominio.com"
};
```

Ahora mismo estÃ¡ el **+1 829-420-0574**. Los botones de consulta abren WhatsApp
con el perfume ya escrito (marca, presentaciÃ³n y precio).

## 5. Actualizar el catÃ¡logo (precios, perfumes nuevos, fotos)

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

1. Guarda el nuevo logo como `assets/logo.jpg` (cuadrado, ideal 1200 Ã— 1200).
2. Ejecuta `python tools/prepare_assets.py` para regenerar el logo pequeÃ±o,
   el favicon y la imagen de redes.

## 7. CÃ³mo estÃ¡ armada la experiencia

- **Portada** con el emblema, partÃ­culas doradas y contadores animados.
- **Buscador instantÃ¡neo** por perfume o marca (ignora acentos).
- **Filtros por rango de precio** y **ordenamiento** (marca, precio, nombre, tamaÃ±o).
- **Panel de marcas** con buscador y nÃºmero de perfumes por marca.
- **Tarjeta interactiva**: al pasar el mouse se eleva, brilla el borde y aparece
  â€œVer detallesâ€; al tocarla se abre la ficha del perfume.
- **Ficha del perfume**: foto grande, marca, nombre, presentaciÃ³n, precio, etiquetas
  (Set, Tester, Miniaturaâ€¦), consulta por WhatsApp, compartir y navegaciÃ³n
  anterior/siguiente con el teclado.
- **Enlaces directos**: `.../#p=afnan-9pm-100ml-3-4oz` abre esa ficha al entrar.
- **MÃ³vil**: menÃº desplegable, rejilla de dos columnas, ficha tipo hoja inferior
  (se cierra deslizando hacia abajo).
- Respeta `prefers-reduced-motion` y tiene foco visible para navegaciÃ³n con teclado.

## 8. Notas

- Los precios estÃ¡n en pesos dominicanos (RD$) tal como aparecen en el PDF.
- 49 perfumes no tienen foto en el PDF original; en la web muestran una tarjeta
  elegante con el frasco en dorado en lugar de una imagen rota.
- El catÃ¡logo es informativo: conviene confirmar disponibilidad antes de vender.

