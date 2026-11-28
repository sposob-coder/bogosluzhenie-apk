/* Прокси: /azbyka/* → https://azbyka.ru/*
 *
 * Веб-версия приложения грузит молитвенные тексты относительным путём
 * "/azbyka/molitvoslov/...", а на azbyka.ru эти же страницы лежат без префикса
 * "/molitvoslov/...". Префикс срезаем, остальное переадресуем как есть.
 *
 * Бесплатный план Cloudflare Pages: 100 000 запросов в сутки.
 */

const UPSTREAM = "https://azbyka.ru";
const PREFIX = "/azbyka";

const DROP_REQUEST_HEADERS = new Set([
  "host",
  "origin",
  "referer",
  "cookie",
  "accept-encoding",
  "connection",
  "cf-connecting-ip",
  "cf-ipcountry",
  "cf-ray",
  "cf-visitor",
  "cf-worker",
  "x-forwarded-for",
  "x-forwarded-proto",
  "cdn-loop",
]);

const DROP_RESPONSE_HEADERS = new Set([
  "content-encoding",
  "content-length",
  "set-cookie",
  "alt-svc",
  "server",
  "nel",
  "report-to",
]);

async function proxyToUpstream(request, upstreamPath) {
  const target = new URL(upstreamPath, UPSTREAM);

  const headers = new Headers();
  for (const [key, value] of request.headers) {
    if (DROP_REQUEST_HEADERS.has(key.toLowerCase())) continue;
    headers.set(key, value);
  }
  headers.set("Host", target.host);
  headers.set("Origin", UPSTREAM);
  headers.set("Referer", UPSTREAM + "/");
  if (!headers.has("User-Agent")) {
    headers.set("User-Agent", "Mozilla/5.0 (compatible; bogosluzhenie-pwa)");
  }

  const upstream = await fetch(target, {
    method: request.method,
    headers,
    redirect: "follow",
  });

  const out = new Headers();
  for (const [key, value] of upstream.headers) {
    if (DROP_RESPONSE_HEADERS.has(key.toLowerCase())) continue;
    out.set(key, value);
  }

  return new Response(upstream.body, {
    status: upstream.status,
    statusText: upstream.statusText,
    headers: out,
  });
}

export async function onRequest(context) {
  const { request } = context;
  const url = new URL(request.url);

  if (request.method !== "GET" && request.method !== "HEAD") {
    return new Response("Method Not Allowed", { status: 405 });
  }

  try {
    // "/azbyka/molitvoslov/x.html" → "/molitvoslov/x.html"
    let path = url.pathname;
    if (path === PREFIX || path.startsWith(PREFIX + "/")) {
      path = path.slice(PREFIX.length) || "/";
    }
    if (!path.startsWith("/")) path = "/" + path;

    return await proxyToUpstream(request, path + url.search);
  } catch (err) {
    return new Response("Upstream unavailable: " + (err && err.message), {
      status: 502,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }
}
