# Conectar el catálogo a Supabase (base de datos + panel de administrador)

Con esto podrás **publicar perfumes nuevos con su foto, nombre y precio**, y
cambiar precios o stock sin tocar el código. Y solo **una persona** podrá hacerlo:
el correo que pongas como administrador.

Tiempo: **unos 10 minutos**, y es gratis.

---

## 1. Crear la cuenta y el proyecto

1. Entra a <https://supabase.com> → **Start your project** (puedes usar GitHub o Google).
2. **New project**:
   - **Name:** `jkn-aromas`
   - **Database password:** invéntate una y guárdala.
   - **Region:** `East US (North Virginia)` o `South America (São Paulo)`.
3. Espera 1–2 minutos.

## 2. Crear la tabla, el almacén de fotos y cargar los 735 perfumes

1. Menú izquierdo: **SQL Editor** → **New query**.
2. Abre [`jkn-aromas.sql`](jkn-aromas.sql), copia **todo** y pégalo.
3. Pulsa **Run**.
4. Al final debe salir `perfumes_cargados: 735`.

Esto crea:
- la tabla `perfumes` con los 735 registros,
- el almacén de fotos `perfumes` (público para leer),
- la seguridad: **todos leen, solo el administrador escribe**.

> Si el bloque de `storage.objects` diera error de permisos, hazlo desde el panel:
> **Storage → New bucket** → nombre `perfumes` → **Public bucket** → activar.
> Luego en **Policies** de esa tabla añade lectura pública y escritura para usuarios autenticados.

## 3. Crear el usuario administrador (el único)

1. Menú izquierdo: **Authentication** → **Users** → **Add user** → **Create new user**.
2. Correo: **sorianomarlonemilio64@gmail.com** (el mismo de `supabase-config.js`).
   Si quieres otro correo, cámbialo en **dos** lugares: aquí y en `assets/js/supabase-config.js`
   (además del SQL, línea del correo autorizado).
3. Contraseña: la que quieras (mínimo 6 caracteres). Marca **Auto Confirm User**.
4. Recomendado: **Authentication → Providers → Email** → desactiva **Enable sign-ups**
   para que nadie más pueda crear cuenta.

Con eso, aunque alguien descubra la dirección del panel, **no puede entrar ni escribir**:
las reglas de la base solo permiten escribir a ese correo.

## 4. Copiar las dos claves

1. **Project Settings** (engranaje) → **API**.
2. Copia **Project URL** y la clave **anon public**.

> La clave `anon` es pública por diseño: va en el navegador y no permite escribir
> porque la seguridad (RLS) solo autoriza a tu correo autenticado.
> **Nunca** pongas la clave `service_role` en la web.

## 5. Pegarlas en el proyecto

En `assets/js/supabase-config.js`:

```js
window.JKN_SUPABASE = {
  url: "https://abcdefghij.supabase.co",
  anonKey: "eyJhbGciOiJIUzI1NiIsInR5cCI6...",
  adminEmail: "sorianomarlonemilio64@gmail.com"
};
```

Sube los cambios (`git add -A`, `git commit -m "base de datos"`, `git push`).

## 6. Usar el panel

**https://marlonrd.github.io/jkn-aromas/admin.html**

- Entra con el correo y la contraseña del paso 3.
- **+ Publicar perfume** → foto, marca, nombre, presentación, precio y stock → **Publicar**.
  La foto se optimiza sola a 1080 px y se sube a Supabase; el perfume aparece al instante en el catálogo.
- **Editar** cambia nombre, precio, presentación, foto o lo oculta del catálogo.
- **Borrar** lo elimina.

---

## Cómo funciona

```
Web pública (GitHub Pages)
   └── lee de Supabase (solo perfumes visibles)

Panel /admin.html  (solo tu correo)
   ├── escribe en la tabla de perfumes
   └── sube fotos al almacén "perfumes"
```

Si la base de datos no responde, la web usa el catálogo local
(`assets/data/catalogo.js`), así que **nunca se queda en blanco**.

## Costos

| Concepto | Límite gratis | Tu uso |
| --- | --- | --- |
| Base de datos | 500 MB | ~1 MB |
| Almacén de fotos | 1 GB | ~25 MB |
| Peticiones | 5 GB/mes | muy por debajo |
| Usuarios | 50.000 | 1 |

No pagas nada con este tamaño.

## Si prefieres que lo haga yo

Mándame **solo** la *Project URL* y la clave *anon* (las dos son públicas) y yo
actualizo el archivo, pruebo la publicación de un perfume y lo dejo andando.
