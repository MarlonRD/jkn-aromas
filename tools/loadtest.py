#!/usr/bin/env python3
"""
JKN AROMAS - Test de carga.

Simula muchos usuarios a la vez contra la web publicada y mide tiempos de
respuesta, errores y peticiones por segundo.

Ejemplos:
    python tools/loadtest.py --users 1000 --scenario burst
    python tools/loadtest.py --users 1000 --duration 30 --scenario session

--scenario burst    : cada usuario pide la página principal al mismo tiempo.
--scenario session  : cada usuario carga la página + estilos + scripts + datos
                      y algunas fotos, repartidos durante --duration segundos.

Sin dependencias externas (solo librería estándar de Python).
"""

import argparse
import asyncio
import random
import ssl
import statistics
import sys
import time
from collections import Counter

DEFAULT_HOST = "marlonrd.github.io"
DEFAULT_BASE = "/jkn-aromas/"

ASSETS = [
    "",
    "assets/css/style.css",
    "assets/js/app.js",
    "assets/data/catalogo.js",
    "assets/logo-nav.jpg",
    "assets/perfumes/afnan-9pm-100ml-3-4oz.webp",
    "assets/perfumes/xerjoff-naxos-100ml-3-4oz.webp",
    "assets/perfumes/christian-dior-sauvage-edt-100ml-3-4oz.webp",
]


class Results:
    def __init__(self):
        self.latencies = []
        self.status = Counter()
        self.errors = Counter()
        self.bytes = 0
        self.lock = asyncio.Lock()

    async def add(self, elapsed, status, size, error=None):
        async with self.lock:
            if error:
                self.errors[error] += 1
            else:
                self.latencies.append(elapsed)
                self.status[status] += 1
                self.bytes += size


async def fetch(host, path, ctx, results, timeout=25.0):
    """Una petición GET por HTTP/1.1 sobre TLS. Devuelve nada; apunta en results."""
    start = time.perf_counter()
    writer = None
    try:
        reader, writer = await asyncio.wait_for(
            asyncio.open_connection(host, 443, ssl=ctx, server_hostname=host),
            timeout=timeout,
        )
        request = (
            "GET %s HTTP/1.1\r\n"
            "Host: %s\r\n"
            "User-Agent: JKN-LoadTest/1.0\r\n"
            "Accept: */*\r\n"
            "Accept-Encoding: identity\r\n"
            "Connection: close\r\n\r\n" % (path, host)
        )
        writer.write(request.encode())
        await asyncio.wait_for(writer.drain(), timeout=timeout)

        head = await asyncio.wait_for(reader.readuntil(b"\r\n\r\n"), timeout=timeout)
        first = head.split(b"\r\n", 1)[0].split(b" ")
        status = int(first[1]) if len(first) > 1 else 0
        size = len(head)

        # cuerpo
        while True:
            chunk = await asyncio.wait_for(reader.read(65536), timeout=timeout)
            if not chunk:
                break
            size += len(chunk)

        elapsed = time.perf_counter() - start
        await results.add(elapsed, status, size)
    except asyncio.TimeoutError:
        await results.add(0, 0, 0, "timeout")
    except (ConnectionResetError, ConnectionAbortedError, BrokenPipeError):
        await results.add(0, 0, 0, "conexion_rechazada")
    except ssl.SSLError as exc:
        await results.add(0, 0, 0, "tls:%s" % type(exc).__name__)
    except OSError as exc:
        await results.add(0, 0, 0, "os:%s" % (exc.errno or "?"))
    except Exception as exc:                                   # pragma: no cover
        await results.add(0, 0, 0, type(exc).__name__)
    finally:
        if writer is not None:
            try:
                writer.close()
            except Exception:
                pass


async def fetch_keepalive(host, paths, ctx, results, timeout=25.0):
    """Varias peticiones sobre UNA sola conexión (como hace un navegador real)."""
    writer = None
    try:
        reader, writer = await asyncio.wait_for(
            asyncio.open_connection(host, 443, ssl=ctx, server_hostname=host),
            timeout=timeout,
        )
        for index, path in enumerate(paths):
            last = index == len(paths) - 1
            request = (
                "GET %s HTTP/1.1\r\nHost: %s\r\nUser-Agent: JKN-LoadTest/1.0\r\n"
                "Accept: */*\r\nConnection: %s\r\n\r\n"
                % (path, host, "close" if last else "keep-alive")
            )
            start = time.perf_counter()
            writer.write(request.encode())
            await asyncio.wait_for(writer.drain(), timeout=timeout)

            head = await asyncio.wait_for(reader.readuntil(b"\r\n\r\n"), timeout=timeout)
            status = int(head.split(b" ")[1])
            size = len(head)
            headers = {}
            for line in head.split(b"\r\n")[1:]:
                if b":" in line:
                    key, value = line.split(b":", 1)
                    headers[key.strip().lower()] = value.strip()

            if b"content-length" in headers:
                remaining = int(headers[b"content-length"])
                while remaining > 0:
                    chunk = await asyncio.wait_for(reader.read(min(65536, remaining)), timeout=timeout)
                    if not chunk:
                        break
                    remaining -= len(chunk)
                    size += len(chunk)
            else:
                while True:
                    chunk = await asyncio.wait_for(reader.read(65536), timeout=timeout)
                    if not chunk:
                        break
                    size += len(chunk)
            await results.add(time.perf_counter() - start, status, size)
    except asyncio.TimeoutError:
        await results.add(0, 0, 0, "timeout")
    except (ConnectionResetError, ConnectionAbortedError, BrokenPipeError):
        await results.add(0, 0, 0, "conexion_rechazada")
    except OSError as exc:
        await results.add(0, 0, 0, "os:%s" % (exc.errno or "?"))
    except Exception as exc:                                   # pragma: no cover
        await results.add(0, 0, 0, type(exc).__name__)
    finally:
        if writer is not None:
            try:
                writer.close()
            except Exception:
                pass


async def run_keepalive(host, base, users, per_user, results):
    ctx = ssl.create_default_context()
    paths = []
    for i in range(per_user):
        paths.append(base + ASSETS[i % len(ASSETS)])
    started = time.perf_counter()
    await asyncio.gather(*[fetch_keepalive(host, paths, ctx, results) for _ in range(users)])
    return time.perf_counter() - started


async def run_burst(host, base, users, results):
    ctx = ssl.create_default_context()
    started = time.perf_counter()
    await asyncio.gather(*[fetch(host, base, ctx, results) for _ in range(users)])
    return time.perf_counter() - started


async def run_session(host, base, users, duration, results):
    ctx = ssl.create_default_context()
    gap = duration / max(users, 1)

    async def user(number):
        # cada usuario navega con un pequeño desfase aleatorio
        await asyncio.sleep(min(number * gap, duration) + random.uniform(0, gap))
        for asset in random.sample(ASSETS, k=min(len(ASSETS), 6)):
            await fetch(host, base + asset, ctx, results)
            await asyncio.sleep(random.uniform(0.05, 0.25))

    started = time.perf_counter()
    await asyncio.gather(*[user(i) for i in range(users)])
    return time.perf_counter() - started


def summarize(name, elapsed, results, users):
    ok = sum(results.status.values())
    total = ok + sum(results.errors.values())
    print("")
    print("  %s" % name)
    print("  " + "-" * 58)
    print("  usuarios simulados    : %d" % users)
    print("  peticiones            : %d (ok %d, errores %d)" % (total, ok, total - ok))
    print("  tiempo total          : %.2f s" % elapsed)
    if elapsed > 0:
        print("  peticiones/segundo    : %.0f" % (total / elapsed))
    print("  datos transferidos    : %.1f MB" % (results.bytes / 1048576))
    if results.latencies:
        lat = sorted(results.latencies)
        def p(q):
            return lat[min(len(lat) - 1, int(len(lat) * q))]
        print("  latencia media        : %d ms" % (statistics.mean(lat) * 1000))
        print("  latencia p50 / p95/p99: %d / %d / %d ms" % (p(0.50) * 1000, p(0.95) * 1000, p(0.99) * 1000))
        print("  la más rápida / lenta : %d / %d ms" % (lat[0] * 1000, lat[-1] * 1000))
    if results.status:
        print("  códigos HTTP          : %s" % dict(results.status))
    if results.errors:
        print("  errores               : %s" % dict(results.errors))
    print("")


def main():
    parser = argparse.ArgumentParser(description="Test de carga para el catálogo JKN Aromas")
    parser.add_argument("--host", default=DEFAULT_HOST)
    parser.add_argument("--base", default=DEFAULT_BASE)
    parser.add_argument("--users", type=int, default=1000)
    parser.add_argument("--duration", type=int, default=30, help="segundos (escenario session)")
    parser.add_argument("--requests-per-user", type=int, default=5, help="peticiones por conexión (escenario keepalive)")
    parser.add_argument("--scenario", choices=["burst", "session", "keepalive"], default="burst")
    args = parser.parse_args()

    print("")
    print("  JKN Aromas · test de carga")
    print("  Destino: https://%s%s" % (args.host, args.base))
    print("  Escenario: %s | usuarios: %d" % (args.scenario, args.users))

    results = Results()
    started = time.perf_counter()
    if args.scenario == "burst":
        elapsed = asyncio.run(run_burst(args.host, args.base, args.users, results))
    elif args.scenario == "keepalive":
        elapsed = asyncio.run(run_keepalive(args.host, args.base, args.users, args.requests_per_user, results))
    else:
        elapsed = asyncio.run(run_session(args.host, args.base, args.users, args.duration, results))

    summarize(args.scenario, elapsed, results, args.users)


if __name__ == "__main__":
    main()
