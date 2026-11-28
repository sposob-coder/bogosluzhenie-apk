/* Cloudflare Pages — advanced mode worker.
 *
 * Статика приложения (docs/*) раздаётся как есть, а запросы
 *   /azbyka/worships/?date=…      → https://azbyka.ru/worships/?date=…
 *   /azbyka/molitvoslov/…         → https://azbyka.ru/molitvoslov/…
 *   /worships/?…                  → https://azbyka.ru/worships/?…
 * проксируются на azbyka.ru с того же домена, что и страница.
 *
 * Зачем: приложение запрашивает данные относительным путём (same origin),
 * а на azbyka.ru нет CORS-заголовка — без прокси браузер заблокирует ответ.
 */

const UPSTREAM = "https://azbyka.ru";
const PREFIX = "/azbyka";

const DROP_REQUEST = new Set([
  "host", "origin", "referer", "cookie", "accept-encoding",
  "cf-connecting-ip", "cf-ipcountry", "cf-ray", "cf-visitor",
  "cf-worker", "x-forwarded-for", "x-forwarded-proto", "cdn-loop",
  "cdn-loop",
]);

const DROP_RESPONSE = new Set([
  "content-encoding", "content-length", "set-cookie",
  "alt-svc", "server", "nel", "report-to",
]);

function upstreamPath(pathname) {
  if (pathname === PREFIX || pathname.startsWith(PREFIX + "/")) {
    return pathname.slice(PREFIX.length) || "/";
  }
  return pathname;
}

async function proxy(request, url) {
  const target = new URL(upstreamPath(url.pathname) + url.search, UPSTREAM);

  const headers = new Headers();
  for (const [key, value] of request.headers) {
    if (DROP_REQUEST.has(key.toLowerCase())) continue;
    headers.set(key, value);
  }
  headers.set("Host", target.host);
  headers.set("Origin", UPSTREAM);
  headers.set("Referer", UPSTREAM + "/");
  if (!headers.has("User-Agent")) {
    headers.set("User-Agent", "Mozilla/5.0 (compatible; bogosluzhenie-pwa)");
  }

  const init = { method: request.method, headers, redirect: "follow" };
  if (request.method !== "GET" && request.method !== "HEAD") {
    init.body = request.body;
  }

  try {
    const upstream = await fetch(target, init);
    const out = new Headers();
    for (const [key, value] of upstream.headers) {
      if (DROP_RESPONSE.has(key.toLowerCase())) continue;
      out.set(key, value);
    }
    return new Response(upstream.body, {
      status: upstream.status,
      statusText: upstream.statusText,
      headers: out,
    });
  } catch (err) {
    return new Response("Upstream unavailable: " + (err && err.message), {
      status: 502,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const p = url.pathname;

    const isData =
      p === PREFIX ||
      p.startsWith(PREFIX + "/") ||
      p === "/worships" ||
      p.startsWith("/worships/");

    if (isData && (request.method === "GET" || request.method === "HEAD")) {
      return proxy(request, url);
    }

    return env.ASSETS.fetch(request);
  },
};
