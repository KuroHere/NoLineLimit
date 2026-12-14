import { handleDownloads } from "./downloads.js";
import { CORS_HEADERS, jsonResponse } from "./http.js";
import { handleSync } from "./sync.js";

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }
    const url = new URL(request.url);
    return (
      (await handleSync(request, env, url)) ??
      (await handleDownloads(request, env, url)) ??
      jsonResponse({ error: "Not found" }, 404)
    );
  },
};
