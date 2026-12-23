import { injectSeo, robotsTxt, sitemapXml, siteUrl, toolBySlug } from "./seo";

const HOP_BY_HOP = new Set([
  "connection",
  "keep-alive",
  "proxy-authenticate",
  "proxy-authorization",
  "te",
  "trailers",
  "transfer-encoding",
  "upgrade",
  "host",
  "content-length",
]);

type Env = {
  ASSETS: { fetch: (input: Request) => Promise<Response> };
  ORIGIN_URL: string;
  SITE_URL: string;
};

export function shouldProxy(pathname: string): boolean {
  return pathname === "/health" || pathname === "/api" || pathname.startsWith("/api/");
}

function originBase(env: Env): string {
  return (env.ORIGIN_URL || "").replace(/\/$/, "");
}

function copyRequestHeaders(request: Request): Headers {
  const headers = new Headers();
  for (const [key, value] of request.headers) {
    if (HOP_BY_HOP.has(key.toLowerCase())) continue;
    headers.append(key, value);
  }
  const incoming = new URL(request.url);
  const clientIp =
    request.headers.get("CF-Connecting-IP") ||
    request.headers.get("X-Forwarded-For")?.split(",")[0]?.trim() ||
    "";
  if (clientIp) headers.set("X-Forwarded-For", clientIp);
  headers.set("X-Forwarded-Host", incoming.host);
  headers.set("X-Forwarded-Proto", incoming.protocol.replace(":", "") || "https");
  return headers;
}

function rewriteLocation(headers: Headers, env: Env): void {
  const location = headers.get("Location");
  const from = originBase(env);
  const to = (env.SITE_URL || "").replace(/\/$/, "");
  if (!location || !from || !to) return;
  if (location === from || location.startsWith(`${from}/`)) {
    headers.set("Location", `${to}${location.slice(from.length)}`);
  }
}

async function proxyToOrigin(request: Request, env: Env): Promise<Response> {
  const base = originBase(env);
  if (!base) {
    return Response.json({ error: "Job origin is not configured." }, { status: 503 });
  }

  const incoming = new URL(request.url);
  const target = new URL(incoming.pathname + incoming.search, `${base}/`);
  const headers = copyRequestHeaders(request);
  const init: RequestInit = {
    method: request.method,
    headers,
    redirect: "manual",
  };
  if (request.method !== "GET" && request.method !== "HEAD" && request.body) {
    init.body = request.body;
    Object.assign(init, { duplex: "half" });
  }

  console.log(
    JSON.stringify({
      message: "proxy",
      method: request.method,
      path: incoming.pathname,
    }),
  );

  let upstream: Response;
  try {
    upstream = await fetch(target, init);
  } catch (error) {
    console.error(
      JSON.stringify({
        message: "origin fetch failed",
        path: incoming.pathname,
        error: error instanceof Error ? error.message : String(error),
      }),
    );
    return Response.json({ error: "Could not reach the job server." }, { status: 502 });
  }

  const outHeaders = new Headers(upstream.headers);
  rewriteLocation(outHeaders, env);
  return new Response(upstream.body, {
    status: upstream.status,
    statusText: upstream.statusText,
    headers: outHeaders,
  });
}

async function htmlPage(env: Env, request: Request): Promise<string> {
  const page = await env.ASSETS.fetch(new URL("/", request.url));
  return page.text();
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, "") || "/";
    const origin = siteUrl(env.SITE_URL, request.url);

    if (shouldProxy(url.pathname)) {
      return proxyToOrigin(request, env);
    }

    if (path === "/robots.txt") {
      return new Response(robotsTxt(origin), {
        headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=3600" },
      });
    }

    if (path === "/sitemap.xml") {
      return new Response(sitemapXml(origin), {
        headers: { "content-type": "application/xml; charset=utf-8", "cache-control": "public, max-age=3600" },
      });
    }

    const slug = path === "/" ? "" : path.slice(1);
    const tool = slug ? toolBySlug(slug) : null;
    if (path === "/" || tool) {
      const html = injectSeo(await htmlPage(env, request), origin, tool);
      return new Response(html, {
        headers: {
          "content-type": "text/html; charset=utf-8",
          "cache-control": "public, max-age=300",
        },
      });
    }

    return env.ASSETS.fetch(request);
  },
};
