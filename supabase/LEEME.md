# Conectar el catálogo a Supabase (base de datos)

Con esto podrás cambiar precios, stock o activar/desactivar perfumes sin tocar
el código, desde el celular o la computadora.

Tiempo: **unos 10 minutos**, y es gratis.

---

## 1. Crear la cuenta y el proyecto

1. Entra a <https://supabase.com> → **Start your project** (puedes usar tu cuenta de GitHub o Google).
2. **New project**:
   - **Name:** `jkn-aromas`
   - **Database password:** invéntate una y guárdala (no la necesitarás a diario).
   - **Region:** `East US (North Virginia)` o `South America (São Paulo)` (la más cercana).
3. Espera 1–2 minutos a que termine de crearse.

## 2. Crear la tabla y cargar los 735 perfumes

1. En el menú izquierdo: **SQL Editor** → **New query**.
2. Abre el archivo [`jkn-aromas.sql`](jkn-aromas.sql) (está en esta misma carpeta), copia **todo** su contenido y pégalo.
3. Pulsa **Run** (o `Ctrl + Enter`).
4. Al final debe aparecer `perfumes_cargados: 735`.

Eso crea la tabla `perfumes`, sus índices, la seguridad (RLS) y carga el catálogo completo.

## 3. Crear tu usuario de administrador

1. Menú izquierdo: **Authentication** → **Users** → **Add user** → **Create new user**.
2. Escribe tu correo y una contraseña. Marca **Auto Confirm User** (para no esperar el correo).
3. Opcional pero recomendado: **Authentication** → **Providers** → **Email** → desactiva
   **Enable sign-ups** para que nadie más pueda registrarse.

## 4. Copiar las dos claves

1. Menú izquierdo: **Project Settings** (engranaje) → **API**.
2. Copia:
   - **Project URL** → algo como `https://abcdefghij.supabase.co`
   - **anon public** (la clave larga que empieza por `eyJ...`)

> La clave `anon` es **pública** por diseño: va en el navegador y no permite escribir
> nada porque las políticas RLS solo dejan escribir a usuarios autenticados.
> **Nunca** pongas la clave `service_role` en la web.

## 5. Pegarlas en el proyecto

Abre `assets/js/supabase-config.js` y déjalo así:

```js
window.JKN_SUPABASE = {
  url: "https://abcdefghij.supabase.co",
  anonKey: "eyJhbGciOiJIUzI1NiIsInR5cCI6..."
};
```

Sube los cambios a GitHub (`git add -A`, `git commit -m "base de datos"`, `git push`).
Desde ese momento la web lee el catálogo de la base de datos.

## 6. Usar el panel

Abre **https://marlonrd.github.io/jkn-aromas/admin.html**

- Entra con el correo y contraseña del paso 3.
- Busca el perfume, cambia **precio**, **stock** o desmarca **activo** (para ocultarlo).
- Pulsa **Guardar**. La web pública se actualiza al instante.

---

## Cómo funciona

```
Web pública (GitHub Pages)
   └── lee de Supabase (solo perfumes activos)

Panel /admin.html
   └── escribe en Supabase (solo con tu usuario)
```

Si la base de datos no responde, la web usa automáticamente el catálogo local
(`assets/data/catalogo.js`), así que **nunca se queda en blanco**.

## Costos

| Concepto | Límite gratis | Tu uso |
| --- | --- | --- |
| Base de datos | 500 MB | ~1 MB |
| Peticiones a la API | 5 GB de tráfico / mes | muy por debajo |
| Usuarios | 50.000 | 1 |
| Proyectos pausados por inactividad | tras 7 días sin uso | se reactiva solo al entrar |

Con este tamaño no pagas nada.

## Si prefieres que lo haga yo

Mándame **solo** la *Project URL* y la clave *anon* (ambas son públicas) y yo
actualizo el archivo, hago la prueba y publico.
