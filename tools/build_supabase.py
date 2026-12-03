"""
JKN AROMAS - Genera el SQL de Supabase (esquema + 735 perfumes).

Salida: supabase/jkn-aromas.sql  ->  se pega tal cual en el SQL Editor de Supabase.

    python tools/build_supabase.py
"""

import json
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "assets", "data", "catalogo.json")
OUT_DIR = os.path.join(ROOT, "supabase")
OUT = os.path.join(OUT_DIR, "jkn-aromas.sql")

# Correo de la ÚNICA persona que puede publicar o editar perfumes.
ADMIN_EMAIL = "sorianomarlonemilio64@gmail.com"


def q(text):
    """Escapa un texto para SQL."""
    if text is None:
        return "null"
    return "'" + str(text).replace("'", "''") + "'"


def arr(values):
    if not values:
        return "'{}'"
    return "array[" + ", ".join(q(v) for v in values) + "]"


def main():
    data = json.load(open(DATA, encoding="utf-8"))
    items = data["items"]
    os.makedirs(OUT_DIR, exist_ok=True)

    partes = [
        "-- ============================================================",
        "-- JKN AROMAS · base de datos del catálogo",
        "-- Pegar TODO este archivo en: Supabase -> SQL Editor -> Run",
        "-- ============================================================",
        "",
        "-- 1. Tabla principal",
        "create table if not exists public.perfumes (",
        "  id          text primary key,",
        "  brand       text not null,",
        "  name        text not null,",
        "  size        text default '',",
        "  ml          int  default 0,",
        "  price       int  not null default 0,",
        "  img         text default '',",
        "  tags        text[] default '{}',",
        "  is_set      boolean default false,",
        "  active      boolean default true,",
        "  stock       int default 1,",
        "  created_at  timestamptz default now(),",
        "  updated_at  timestamptz default now()",
        ");",
        "",
        "create index if not exists perfumes_brand_idx on public.perfumes (brand);",
        "create index if not exists perfumes_active_idx on public.perfumes (active);",
        "",
        "-- 2. Fecha de actualización automática",
        "create or replace function public.touch_updated_at()",
        "returns trigger language plpgsql as $$",
        "begin",
        "  new.updated_at = now();",
        "  return new;",
        "end $$;",
        "",
        "drop trigger if exists perfumes_touch on public.perfumes;",
        "create trigger perfumes_touch before update on public.perfumes",
        "  for each row execute function public.touch_updated_at();",
        "",
        "-- 3. Seguridad (RLS): todos leen lo activo, SOLO el admin escribe",
        "alter table public.perfumes enable row level security;",
        "",
        "drop policy if exists \"lectura publica\" on public.perfumes;",
        "create policy \"lectura publica\" on public.perfumes",
        "  for select using (active = true);",
        "",
        "-- Correo autorizado a administrar (cámbialo si usas otro):",
        "--   %s" % ADMIN_EMAIL,
        "drop policy if exists \"admin lee todo\" on public.perfumes;",
        "create policy \"admin lee todo\" on public.perfumes",
        "  for select to authenticated",
        "  using ((auth.jwt() ->> 'email') = %s);" % q(ADMIN_EMAIL),
        "",
        "drop policy if exists \"admin escribe\" on public.perfumes;",
        "create policy \"admin escribe\" on public.perfumes",
        "  for insert to authenticated",
        "  with check ((auth.jwt() ->> 'email') = %s);" % q(ADMIN_EMAIL),
        "",
        "drop policy if exists \"admin actualiza\" on public.perfumes;",
        "create policy \"admin actualiza\" on public.perfumes",
        "  for update to authenticated",
        "  using ((auth.jwt() ->> 'email') = %s)" % q(ADMIN_EMAIL),
        "  with check ((auth.jwt() ->> 'email') = %s);" % q(ADMIN_EMAIL),
        "",
        "drop policy if exists \"admin borra\" on public.perfumes;",
        "create policy \"admin borra\" on public.perfumes",
        "  for delete to authenticated",
        "  using ((auth.jwt() ->> 'email') = %s);" % q(ADMIN_EMAIL),
        "",
        "-- 4. Almacén de fotos (Storage)",
        "insert into storage.buckets (id, name, public)",
        "values ('perfumes', 'perfumes', true)",
        "on conflict (id) do nothing;",
        "",
        "drop policy if exists \"fotos lectura publica\" on storage.objects;",
        "create policy \"fotos lectura publica\" on storage.objects",
        "  for select using (bucket_id = 'perfumes');",
        "",
        "drop policy if exists \"fotos admin sube\" on storage.objects;",
        "create policy \"fotos admin sube\" on storage.objects",
        "  for insert to authenticated",
        "  with check (bucket_id = 'perfumes' and (auth.jwt() ->> 'email') = %s);" % q(ADMIN_EMAIL),
        "",
        "drop policy if exists \"fotos admin cambia\" on storage.objects;",
        "create policy \"fotos admin cambia\" on storage.objects",
        "  for update to authenticated",
        "  using (bucket_id = 'perfumes' and (auth.jwt() ->> 'email') = %s);" % q(ADMIN_EMAIL),
        "",
        "drop policy if exists \"fotos admin borra\" on storage.objects;",
        "create policy \"fotos admin borra\" on storage.objects",
        "  for delete to authenticated",
        "  using (bucket_id = 'perfumes' and (auth.jwt() ->> 'email') = %s);" % q(ADMIN_EMAIL),
        "",
        "-- 5. Los 735 perfumes del catálogo",
        "insert into public.perfumes (id, brand, name, size, ml, price, img, tags, is_set, active, stock)",
        "values",
    ]

    filas = []
    for it in items:
        filas.append(
            "  (%s, %s, %s, %s, %d, %d, %s, %s, %s, true, 1)"
            % (
                q(it["id"]),
                q(it.get("brand", "")),
                q(it.get("name", "")),
                q(it.get("size", "")),
                int(it.get("ml") or 0),
                int(it.get("price") or 0),
                q(it.get("img", "")),
                arr(it.get("tags") or []),
                "true" if it.get("set") else "false",
            )
        )
    partes.append(",\n".join(filas) + ";")
    partes += [
        "",
        "-- 6. Comprobación",
        "select count(*) as perfumes_cargados from public.perfumes;",
        "",
    ]

    with open(OUT, "w", encoding="utf-8", newline="\n") as fh:
        fh.write("\n".join(partes))

    print("SQL generado:", OUT)
    print("Perfiles:", len(items), "| KB:", os.path.getsize(OUT) // 1024)


if __name__ == "__main__":
    main()
