import { jsonResponse } from "./http.js";

const REPO = "KuroHere/NoLineLimit";
const INITIAL_ARCHIVED = 117;
const CACHE_TTL_SEC = 300;

async function getArchived(env) {
  const raw = await env.DOWNLOADS_KV.get("archived");
  if (raw === null) return INITIAL_ARCHIVED;
  const n = Number(raw);
  return Number.isFinite(n) && n >= 0 ? n : INITIAL_ARCHIVED;
}

async function fetchCurrentGitHubDownloads(env) {
  const headers = {
    "User-Agent": "NoLineLimit-Downloads-Worker",
    Accept: "application/vnd.github+json",
  };
  if (env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${env.GITHUB_TOKEN}`;
  }
  const res = await fetch(
    `https://api.github.com/repos/${REPO}/releases?per_page=100`,
    {
      headers,
      cf: { cacheTtl: CACHE_TTL_SEC, cacheEverything: true },
    }
  );
  if (!res.ok) return 0;
  const releases = await res.json();
  if (!Array.isArray(releases)) return 0;
  let sum = 0;
  for (const r of releases) {
    if (!Array.isArray(r.assets)) continue;
    for (const a of r.assets) {
      if (typeof a.download_count === "number") {
        sum += a.download_count;
      }
    }
  }
  return sum;
}

export async function handleDownloads(request, env, url) {
  if (request.method === "GET" && (url.pathname === "/" || url.pathname === "/badge")) {
    const [archived, current] = await Promise.all([
      getArchived(env),
      fetchCurrentGitHubDownloads(env),
    ]);
    const total = archived + current;
    return jsonResponse(
      {
        schemaVersion: 1,
        label: "Downloads",
        message: String(total),
        color: "089981",
      },
      200,
      { "Cache-Control": `public, max-age=${CACHE_TTL_SEC}` }
    );
  }

  if (request.method === "POST" && url.pathname === "/archive") {
    if (!env.ARCHIVE_SECRET) {
      return jsonResponse({ error: "ARCHIVE_SECRET not configured" }, 500);
    }
    const auth = request.headers.get("Authorization") || "";
    if (auth !== `Bearer ${env.ARCHIVE_SECRET}`) {
      return jsonResponse({ error: "Unauthorized" }, 401);
    }
    let body;
    try {
      body = await request.json();
    } catch {
      return jsonResponse({ error: "Invalid JSON" }, 400);
    }
    const add = Number(body && body.add);
    if (!Number.isFinite(add) || add < 0) {
      return jsonResponse({ error: "Invalid add value" }, 400);
    }
    const archived = await getArchived(env);
    const next = archived + Math.floor(add);
    await env.DOWNLOADS_KV.put("archived", String(next));
    return jsonResponse({
      ok: true,
      archived: next,
      added: Math.floor(add),
      tag: body.tag || null,
    });
  }

  return null;
}
