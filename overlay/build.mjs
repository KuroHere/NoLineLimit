import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { transformSync } from "esbuild";

const rootDir = path.dirname(fileURLToPath(import.meta.url));
let appVersion = "0.1.4";
try {
  const cargoToml = fs.readFileSync(path.join(rootDir, "..", "Cargo.toml"), "utf8");
  const m = cargoToml.match(/^version\s*=\s*"([^"]+)"/m);
  if (m && m[1]) appVersion = m[1];
} catch {}

const FILES = [
  "src/core/state.js",
  "src/core/tv_sync.js",
  "src/core/alerts.js",
  "src/i18n/en.js",
  "src/i18n/vi.js",
  "src/core/anchor.js",
  "src/core/indicators.js",
  "src/indicators/builtin_trend.js",
  "src/indicators/builtin_volatility.js",
  "src/indicators/builtin_volume.js",
  "src/indicators/community_smc.js",
  "src/indicators/community_trend.js",
  "src/indicators/community_price_action.js",
  "src/core/pine_engine.js",
  "src/core/qr.js",
  "src/core/sync.js",
  "src/ui/styles.js",
  "src/ui/tools.js",
  "src/ui/bars.js",
  "src/ui/templates.js",
  "src/ui/context_menu.js",
  "src/ui/replay_bar.js",
  "src/ui/shapes/lines.js",
  "src/ui/shapes/geometry.js",
  "src/ui/shapes/fib.js",
  "src/ui/shapes/trading.js",
  "src/ui/modal.js",
  "src/ui/components.js",
  "src/ui/sync_modal.js",
  "src/ui/tree_alert_modal.js",
  "src/ui/indicator_modal.js",
  "src/draw/hit.js",
  "src/draw/render_helpers.js",
  "src/draw/render.js",
  "src/core/events.js",
  "src/core/touch.js",
];

const body = FILES.map((rel) => fs.readFileSync(path.join(rootDir, rel), "utf8")).join("\n");

const wrapped = `(() => {
  if (window.__TV_DRAW_PRO__) {
    window.__TV_DRAW_PRO__.toggle();
    return;
  }

  function startOverlay() {
    if (window.__TV_DRAW_PRO__) return;
    const NLL_VERSION = "v${appVersion}";
${body}
  }

  if (document.body && document.head) {
    startOverlay();
  } else {
    window.addEventListener("DOMContentLoaded", startOverlay, { once: true });
  }
})();
`;

const result = transformSync(wrapped, {
  loader: "js",
  target: "es2020",
  charset: "utf8",
  minify: true,
});

const outDir = path.join(rootDir, "dist");
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, "overlay.bundle.js"), result.code, "utf8");
console.log(`Built dist/overlay.bundle.js (${result.code.length} bytes)`);
