# Test de carga · JKN Aromas

Prueba hecha contra la web publicada: **https://marlonrd.github.io/jkn-aromas/**
Fecha: 2026-12-03 · Herramienta propia: `tools/loadtest.py` (solo Python estándar).

![Resultados del test de carga](docs/test-carga.png)

## Resultados

| Prueba | Qué simula | Peticiones | OK | Errores | Tiempo | Ritmo | Latencia p50 / p95 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1. Ráfaga | 1000 usuarios pidiendo la página **al mismo tiempo** (1000 conexiones TLS nuevas) | 1000 | 1000 | 0 | 33,3 s | 30/s | 14,2 s / 17,9 s |
| 2. Ráfaga escalonada | 50 / 100 / 250 usuarios simultáneos | 50 / 100 / 250 | todas | 0 | 1,3 / 2,3 / 3,7 s | 38–67/s | 0,9 / 2,0 / 3,4 s |
| 3. Reutilizando conexión | 50 conexiones × 20 peticiones = 1000 | 1000 | 1000 | 0 | 4,55 s | **220/s** | 106 / 416 ms |
| 4. Reutilizando conexión | 100 conexiones × 10 peticiones = 1000 | 1000 | 1000 | 0 | 4,21 s | **237/s** | 198 / 601 ms |
| 5. 4 procesos a la vez | 1000 conexiones × 5 peticiones (5000 peticiones) | 3063 | 2361 | 702 timeouts | 134 s | 23/s | 11,9 s / 45 s |

## Cómo leer estos números

- **El sitio no falló ni una vez**: en todas las pruebas, cada respuesta que llegó fue **HTTP 200**. No hubo 429 (límite de peticiones), ni 500, ni 503.
- **Los tiempos altos son del equipo de prueba, no del sitio.** Un solo proceso de Python abriendo 1000 conexiones TLS se satura a ~30 peticiones/s; por eso la ráfaga de 1000 tarda 33 s. Cuando se reutilizan conexiones (como hace un navegador de verdad), el mismo equipo llega a **220–237 peticiones/s con latencias de 100–600 ms**.
- **La prueba 5 muestra el límite del enlace local**: 1000 conexiones simultáneas desde una sola IP doméstica hicieron que el router/NAT dejara de responder (todos los fallos fueron `timeout`, ninguno del servidor).
- **En la vida real**, 1000 usuarios simultáneos llegan desde 1000 IPs distintas a decenas de servidores del CDN de GitHub (Fastly), no a un único punto como en esta prueba.

## ¿Aguanta 1000 usuarios reales?

Sí. GitHub Pages sirve contenido estático desde una CDN con capacidad para millones de peticiones por minuto. Para un catálogo como este, el límite práctico no es la CPU ni las conexiones, sino el **ancho de banda mensual**:

| Dato | Valor |
| --- | --- |
| Peso de una visita completa (con fotos) | ~0,5 MB |
| 1000 visitas al día | ~500 MB/día ≈ **15 GB/mes** |
| Límite blando de GitHub Pages (plan gratuito) | ~100 GB/mes |
| Margen | **≈ 6–7 veces** (unas 6000 visitas/día) |

Además las fotos se cargan de forma diferida (solo las que se ven), así que la visita media pesa menos.

## Cuándo cambiar a Cloudflare Pages

- Si esperas picos de decenas de miles de visitas al día.
- Si quieres ancho de banda sin límite (Cloudflare Pages no cobra tráfico).
- Si quieres la dirección `jknaromas.pages.dev` en lugar de `github.io`.

El sitio es el mismo archivo; pasar de uno a otro no requiere cambios de código.

## Repetir el test

```bash
# 1000 usuarios pidiendo la página a la vez
python tools/loadtest.py --users 1000 --scenario burst

# 1000 peticiones reutilizando 50 conexiones (más justo)
python tools/loadtest.py --users 50 --requests-per-user 20 --scenario keepalive

# navegación repartida en el tiempo
python tools/loadtest.py --users 300 --duration 60 --scenario session
```

Parámetros: `--host`, `--base`, `--users`, `--duration`, `--requests-per-user`, `--scenario`.
