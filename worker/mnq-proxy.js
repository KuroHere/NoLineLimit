const ALLOWED_SYMBOLS = new Set(["MNQ=F", "NQ=F", "ES=F", "GC=F"]);
const ALLOWED_INTERVALS = new Set(["1m", "5m", "15m", "30m", "1h", "1d", "1wk"]);
const ALLOWED_RANGES = new Set(["1d", "5d", "1mo", "6mo", "2y"]);

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type"
};

export default {
  async fetch(request) {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    const url = new URL(request.url);
    const symbol = url.searchParams.get("symbol") || "MNQ=F";
    const interval = url.searchParams.get("interval") || "1h";
    const range = url.searchParams.get("range") || "1mo";

    if (!ALLOWED_SYMBOLS.has(symbol) || !ALLOWED_INTERVALS.has(interval) || !ALLOWED_RANGES.has(range)) {
      return new Response(JSON.stringify({ error: "Invalid query parameters" }), {
        status: 400,
        headers: { ...CORS_HEADERS, "Content-Type": "application/json" }
      });
    }

    const upstream = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?interval=${interval}&range=${range}`;
    const res = await fetch(upstream, {
      headers: {
        "User-Agent": "Mozilla/5.0",
        "Accept": "application/json"
      }
    });

    const body = await res.text();
    return new Response(body, {
      status: res.status,
      headers: {
        ...CORS_HEADERS,
        "Content-Type": "application/json",
        "Cache-Control": "public, max-age=5"
      }
    });
  }
};
