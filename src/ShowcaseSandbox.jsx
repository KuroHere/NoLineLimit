import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";

const DATASETS = {
  "MNQ!": {
    desc: "Micro E-mini Nasdaq-100 Futures · CME",
    base: 20420,
    step: 28,
    candles: [
      [0, 18, 26, -6], [18, 12, 24, 4], [12, 34, 40, 8], [34, 28, 38, 20], [28, 48, 55, 24],
      [48, 40, 54, 32], [40, 26, 44, 18], [26, 38, 45, 22], [38, 56, 64, 34], [56, 50, 62, 42],
      [50, 72, 80, 46], [72, 66, 78, 58], [66, 88, 96, 62], [88, 76, 92, 68], [76, 94, 102, 72],
      [94, 112, 122, 88], [112, 104, 118, 96], [104, 126, 134, 98], [126, 118, 132, 110], [118, 136, 145, 114],
      [136, 124, 142, 116], [124, 148, 158, 120], [148, 162, 170, 140], [162, 154, 168, 144], [154, 174, 184, 148],
      [174, 164, 180, 156], [164, 144, 168, 136], [144, 152, 160, 138], [152, 132, 156, 124], [132, 146, 154, 126],
      [146, 168, 178, 142], [168, 186, 196, 162], [186, 178, 192, 170], [178, 198, 208, 174], [198, 214, 224, 192],
      [214, 204, 220, 196], [204, 222, 232, 198], [222, 210, 228, 202], [210, 234, 244, 206], [234, 226, 240, 218],
      [226, 248, 258, 220], [248, 240, 256, 232], [240, 264, 274, 236], [264, 258, 272, 248]
    ]
  },
  BTCUSDT: {
    desc: "Bitcoin / TetherUS · Binance",
    base: 92400,
    step: 140,
    candles: [
      [0, 14, 22, -8], [14, 28, 34, 10], [28, 20, 32, 14], [20, 42, 48, 16], [42, 36, 46, 28],
      [36, 58, 66, 32], [58, 74, 84, 52], [74, 62, 80, 54], [62, 48, 68, 42], [48, 60, 68, 44],
      [60, 78, 86, 56], [78, 70, 84, 62], [70, 92, 100, 66], [92, 108, 116, 88], [108, 98, 114, 90],
      [98, 118, 126, 94], [118, 134, 144, 112], [134, 124, 140, 116], [124, 108, 128, 100], [108, 118, 126, 102],
      [118, 138, 148, 114], [138, 152, 162, 132], [152, 144, 158, 136], [144, 166, 176, 140], [166, 156, 172, 148],
      [156, 178, 188, 150], [178, 194, 204, 172], [194, 184, 200, 176], [184, 206, 216, 180], [206, 196, 212, 188],
      [196, 216, 226, 190], [216, 204, 222, 196], [204, 228, 238, 200], [228, 244, 254, 222], [244, 232, 250, 224],
      [232, 252, 262, 226], [252, 240, 258, 232], [240, 260, 270, 234], [260, 248, 266, 240], [248, 268, 278, 244],
      [268, 262, 276, 254], [262, 280, 290, 256], [280, 274, 288, 266], [274, 292, 302, 268]
    ]
  }
};

const INITIAL_DRAWINGS = {
  "MNQ!": [
    { type: "trend", x1: 0.16, y1: 0.72, x2: 0.78, y2: 0.24, color: "#8b5cf6" },
    { type: "rect", x1: 0.44, y1: 0.56, x2: 0.84, y2: 0.47, color: "#7c5cff" },
    { type: "hline", x1: 0.12, y1: 0.34, x2: 0.92, y2: 0.34, color: "#10b981" }
  ],
  BTCUSDT: [
    { type: "trend", x1: 0.14, y1: 0.76, x2: 0.82, y2: 0.22, color: "#8b5cf6" },
    { type: "fib", x1: 0.26, y1: 0.68, x2: 0.74, y2: 0.28, color: "#a78bfa" }
  ]
};

const ARCHIVED_BASE_COUNT = 26;

function buildOhlc(symbol, tf) {
  const ds = DATASETS[symbol];
  const tfMult = tf === "1m" ? 0.65 : tf === "5m" ? 0.82 : tf === "15m" ? 0.94 : tf === "4h" ? 1.16 : tf === "D" ? 1.28 : 1;
  return ds.candles.map((raw) => ({
    o: ds.base + raw[0] * ds.step * 0.12 * tfMult,
    c: ds.base + raw[1] * ds.step * 0.12 * tfMult,
    h: ds.base + raw[2] * ds.step * 0.12 * tfMult,
    l: ds.base + raw[3] * ds.step * 0.12 * tfMult
  }));
}

export default function ShowcaseSandbox({ t, lang }) {
  const [symbol, setSymbol] = useState("MNQ!");
  const [tf, setTf] = useState("1h");
  const [tool, setTool] = useState("trend");
  const [localOverlay, setLocalOverlay] = useState(true);
  const [magnet, setMagnet] = useState(true);
  const [drawingsBySymbol, setDrawingsBySymbol] = useState(INITIAL_DRAWINGS);
  const [draft, setDraft] = useState(null);
  const [hoverPt, setHoverPt] = useState(null);
  const [limitModalOpen, setLimitModalOpen] = useState(false);

  const canvasRef = useRef(null);
  const wrapRef = useRef(null);

  const ohlc = useMemo(() => buildOhlc(symbol, tf), [symbol, tf]);
  const drawings = drawingsBySymbol[symbol] || [];
  const totalCount = ARCHIVED_BASE_COUNT + drawings.length;
  const lastCandle = ohlc[ohlc.length - 1];

  const priceBounds = useMemo(() => {
    let min = Infinity;
    let max = -Infinity;
    ohlc.forEach((c) => {
      if (c.l < min) min = c.l;
      if (c.h > max) max = c.h;
    });
    const pad = (max - min) * 0.14;
    return { min: min - pad, max: max + pad };
  }, [ohlc]);

  const toNormAndSnap = useCallback(
    (clientX, clientY, snapEnabled) => {
      const canvas = canvasRef.current;
      if (!canvas) return { x: 0.5, y: 0.5 };
      const rect = canvas.getBoundingClientRect();
      const plotW = Math.max(1, rect.width - 72);
      const plotH = Math.max(1, rect.height - 26);
      let nx = Math.max(0.02, Math.min(0.98, (clientX - rect.left) / plotW));
      let ny = Math.max(0.04, Math.min(0.96, (clientY - rect.top) / plotH));

      if (snapEnabled && tool !== "cursor") {
        const idx = Math.max(0, Math.min(ohlc.length - 1, Math.round(nx * (ohlc.length - 1))));
        const c = ohlc[idx];
        const span = priceBounds.max - priceBounds.min;
        const yHigh = 1 - (c.h - priceBounds.min) / span;
        const yLow = 1 - (c.l - priceBounds.min) / span;
        const yClose = 1 - (c.c - priceBounds.min) / span;
        const candidates = [yHigh, yLow, yClose];
        let best = ny;
        let bestDist = 0.055;
        candidates.forEach((cy) => {
          const d = Math.abs(cy - ny);
          if (d < bestDist) {
            bestDist = d;
            best = cy;
          }
        });
        if (best !== ny) {
          nx = (idx + 0.5) / ohlc.length;
          ny = best;
        }
      }

      return { x: nx, y: ny };
    },
    [ohlc, priceBounds, tool]
  );

  const drawCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;

    const rect = wrap.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(300, Math.floor(rect.width));
    const h = Math.max(240, Math.floor(rect.height));

    if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
      canvas.width = w * dpr;
      canvas.height = h * dpr;
    }

    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    const axisW = 72;
    const axisH = 26;
    const plotW = w - axisW;
    const plotH = h - axisH;
    const span = priceBounds.max - priceBounds.min;
    const priceToY = (p) => ((priceBounds.max - p) / span) * plotH;
    const yToPrice = (y) => priceBounds.max - (y / plotH) * span;

    ctx.strokeStyle = "rgba(255, 255, 255, 0.045)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 1; i <= 5; i++) {
      const y = Math.round((plotH / 6) * i) + 0.5;
      ctx.moveTo(0, y);
      ctx.lineTo(plotW, y);
    }
    for (let j = 1; j <= 6; j++) {
      const x = Math.round((plotW / 7) * j) + 0.5;
      ctx.moveTo(x, 0);
      ctx.lineTo(x, plotH);
    }
    ctx.stroke();

    const stepX = plotW / ohlc.length;
    const candleW = Math.max(3.5, Math.min(10, stepX * 0.62));

    ohlc.forEach((c, idx) => {
      const x = idx * stepX + stepX * 0.5;
      const isUp = c.c >= c.o;
      const color = isUp ? "#7dd3fc" : "#8b5cf6";
      const yH = priceToY(c.h);
      const yL = priceToY(c.l);
      const yO = priceToY(c.o);
      const yC = priceToY(c.c);
      const top = Math.min(yO, yC);
      const bodyH = Math.max(2, Math.abs(yC - yO));

      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(x, yH);
      ctx.lineTo(x, yL);
      ctx.stroke();
      ctx.fillRect(x - candleW * 0.5, top, candleW, bodyH);
    });

    function renderShape(d, isDraft) {
      const x1 = d.x1 * plotW;
      const y1 = d.y1 * plotH;
      const x2 = d.x2 * plotW;
      const y2 = d.y2 * plotH;
      ctx.save();
      ctx.strokeStyle = d.color || "#8b5cf6";
      ctx.lineWidth = isDraft ? 1.8 : 2;
      if (isDraft) ctx.setLineDash([5, 4]);

      if (d.type === "hline") {
        ctx.beginPath();
        ctx.moveTo(0, y1);
        ctx.lineTo(plotW, y1);
        ctx.stroke();
      } else if (d.type === "rect") {
        const rx = Math.min(x1, x2);
        const ry = Math.min(y1, y2);
        const rw = Math.abs(x2 - x1);
        const rh = Math.abs(y2 - y1);
        ctx.fillStyle = "rgba(124, 92, 255, 0.18)";
        ctx.fillRect(rx, ry, rw, rh);
        ctx.strokeRect(rx, ry, rw, rh);
      } else if (d.type === "fib") {
        const levels = [0, 0.382, 0.5, 0.618, 1];
        const minX = Math.min(x1, x2);
        const maxX = Math.max(x1, x2);
        const spanX = Math.max(40, maxX - minX);
        ctx.font = "500 10px JetBrains Mono, monospace";
        levels.forEach((lv) => {
          const ly = y1 + (y2 - y1) * lv;
          ctx.strokeStyle = lv === 0.618 || lv === 0.5 ? "#a78bfa" : "rgba(167, 139, 250, 0.45)";
          ctx.beginPath();
          ctx.moveTo(minX, ly);
          ctx.lineTo(minX + spanX, ly);
          ctx.stroke();
          ctx.fillStyle = "#c4b5fd";
          ctx.fillText(lv.toFixed(3), minX + 4, ly - 3);
        });
      } else {
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }

      if (d.type !== "hline") {
        ctx.setLineDash([]);
        ctx.fillStyle = "#c4b5fd";
        ctx.beginPath();
        ctx.arc(x1, y1, 3.2, 0, Math.PI * 2);
        ctx.arc(x2, y2, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    drawings.forEach((d) => renderShape(d, false));
    if (draft) renderShape(draft, true);

    ctx.strokeStyle = "rgba(255, 255, 255, 0.08)";
    ctx.beginPath();
    ctx.moveTo(plotW + 0.5, 0);
    ctx.lineTo(plotW + 0.5, plotH);
    ctx.moveTo(0, plotH + 0.5);
    ctx.lineTo(w, plotH + 0.5);
    ctx.stroke();

    ctx.fillStyle = "#9398a8";
    ctx.font = "500 11px JetBrains Mono, monospace";
    for (let i = 1; i <= 5; i++) {
      const y = (plotH / 6) * i;
      const val = yToPrice(y);
      ctx.fillText(val.toFixed(2), plotW + 8, y + 4);
    }

    for (let j = 1; j <= 6; j++) {
      const x = (plotW / 7) * j;
      ctx.fillText(`${7 + j}`, x - 6, plotH + 17);
    }

    if (hoverPt) {
      const hx = hoverPt.x * plotW;
      const hy = hoverPt.y * plotH;
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = "rgba(196, 181, 253, 0.35)";
      ctx.beginPath();
      ctx.moveTo(hx, 0);
      ctx.lineTo(hx, plotH);
      ctx.moveTo(0, hy);
      ctx.lineTo(plotW, hy);
      ctx.stroke();
      ctx.restore();

      const hp = yToPrice(hy).toFixed(2);
      ctx.fillStyle = "#7c5cff";
      ctx.fillRect(plotW + 2, hy - 9, axisW - 6, 18);
      ctx.fillStyle = "#ffffff";
      ctx.font = "600 10px JetBrains Mono, monospace";
      ctx.fillText(hp, plotW + 8, hy + 4);

      if (magnet && tool !== "cursor") {
        ctx.fillStyle = "rgba(16, 185, 129, 0.9)";
        ctx.beginPath();
        ctx.arc(hx, hy, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }, [drawings, draft, hoverPt, magnet, ohlc, priceBounds, tool]);

  useEffect(() => {
    drawCanvas();
  }, [drawCanvas]);

  useEffect(() => {
    function onResize() {
      drawCanvas();
    }
    window.addEventListener("resize", onResize, { passive: true });
    return () => window.removeEventListener("resize", onResize);
  }, [drawCanvas]);

  function handlePointerDown(e) {
    if (tool === "cursor") return;
    if (!localOverlay && totalCount >= 30) {
      setLimitModalOpen(true);
      return;
    }
    const pt = toNormAndSnap(e.clientX, e.clientY, magnet);
    if (tool === "hline") {
      setDrawingsBySymbol((prev) => ({
        ...prev,
        [symbol]: [...(prev[symbol] || []), { type: "hline", x1: 0, y1: pt.y, x2: 1, y2: pt.y, color: "#10b981" }]
      }));
      return;
    }
    e.currentTarget.setPointerCapture(e.pointerId);
    setDraft({
      type: tool,
      x1: pt.x,
      y1: pt.y,
      x2: pt.x,
      y2: pt.y,
      color: tool === "fib" ? "#a78bfa" : "#8b5cf6"
    });
  }

  function handlePointerMove(e) {
    const pt = toNormAndSnap(e.clientX, e.clientY, magnet);
    setHoverPt(pt);
    if (draft) {
      setDraft((prev) => (prev ? { ...prev, x2: pt.x, y2: pt.y } : null));
    }
  }

  function handlePointerUp() {
    if (!draft) return;
    const dist = Math.hypot(draft.x2 - draft.x1, draft.y2 - draft.y1);
    if (dist > 0.015) {
      setDrawingsBySymbol((prev) => ({
        ...prev,
        [symbol]: [...(prev[symbol] || []), draft]
      }));
    }
    setDraft(null);
  }

  function handleUndo() {
    setDrawingsBySymbol((prev) => {
      const list = prev[symbol] || [];
      if (list.length === 0) return prev;
      return { ...prev, [symbol]: list.slice(0, -1) };
    });
  }

  function handleClear() {
    setDrawingsBySymbol((prev) => ({ ...prev, [symbol]: [] }));
  }

  function handleAddQuickLine() {
    if (!localOverlay && totalCount >= 30) {
      setLimitModalOpen(true);
      return;
    }
    const offset = ((drawings.length * 0.09) % 0.42);
    setDrawingsBySymbol((prev) => ({
      ...prev,
      [symbol]: [
        ...(prev[symbol] || []),
        {
          type: "trend",
          x1: 0.18 + offset * 0.4,
          y1: 0.72 - offset * 0.5,
          x2: 0.68 + offset * 0.4,
          y2: 0.28 + offset * 0.35,
          color: "#9d7bff"
        }
      ]
    }));
  }

  const tools = [
    {
      id: "cursor",
      label: lang === "vi" ? "Con trỏ" : "Crosshair",
      icon: (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 2v20" /><path d="M2 12h20" />
        </svg>
      )
    },
    {
      id: "trend",
      label: "Trendline (Alt+T)",
      icon: (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="5" cy="19" r="2" /><circle cx="19" cy="5" r="2" /><line x1="6.5" y1="17.5" x2="17.5" y2="6.5" />
        </svg>
      )
    },
    {
      id: "hline",
      label: "Horizontal (Alt+H)",
      icon: (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="2" /><line x1="3" y1="12" x2="10" y2="12" /><line x1="14" y1="12" x2="21" y2="12" />
        </svg>
      )
    },
    {
      id: "rect",
      label: lang === "vi" ? "Vùng chữ nhật" : "Zone Box",
      icon: (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <rect x="4" y="6" width="16" height="12" rx="1.5" />
        </svg>
      )
    },
    {
      id: "fib",
      label: "Fib Retracement (Alt+F)",
      icon: (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <line x1="3" y1="6" x2="21" y2="6" /><line x1="3" y1="12" x2="21" y2="12" /><line x1="3" y1="18" x2="21" y2="18" />
        </svg>
      )
    }
  ];

  const isBypassed = localOverlay && totalCount > 30;

  return (
    <div className="sandbox-shell">
      <div className="sandbox-topbar">
        <div className="sandbox-top-left">
          <div className="sandbox-brand-dot">
            <img src="app.ico" alt="" width="18" height="18" />
          </div>
          <div className="sandbox-tickers">
            {["MNQ!", "BTCUSDT"].map((sym) => (
              <button
                key={sym}
                type="button"
                className={`sandbox-sym-btn${symbol === sym ? " active" : ""}`}
                onClick={() => setSymbol(sym)}
              >
                {sym}
              </button>
            ))}
          </div>
          <div className="sandbox-tfs">
            {["1m", "5m", "15m", "1h", "4h", "D"].map((item) => (
              <button
                key={item}
                type="button"
                className={`sandbox-tf-btn${tf === item ? " active" : ""}`}
                onClick={() => setTf(item)}
              >
                {item}
              </button>
            ))}
          </div>
        </div>

        <div className="sandbox-top-right">
          <span className={`sandbox-counter${isBypassed ? " bypassed" : !localOverlay && totalCount >= 30 ? " capped" : ""}`}>
            {localOverlay
              ? `${totalCount} / ∞ ${isBypassed ? `· ${t.sbBypassed}` : ""}`
              : `${Math.min(30, totalCount)} / 30`}
          </span>
          <button type="button" className="sandbox-quick-btn" onClick={handleAddQuickLine}>
            +1 {t.sbQuickLine}
          </button>
          <button
            type="button"
            className={`sandbox-mode-pill${localOverlay ? " on" : " off"}`}
            onClick={() => {
              setLocalOverlay((prev) => !prev);
              setLimitModalOpen(false);
            }}
          >
            <span className="sandbox-mode-dot" />
            <span>{localOverlay ? "NoLineLimit: ON" : "Native TV: 30 Cap"}</span>
          </button>
        </div>
      </div>

      <div className="sandbox-workspace">
        <div className="sandbox-toolbar">
          {tools.map((item) => (
            <button
              key={item.id}
              type="button"
              title={item.label}
              className={`sandbox-tool-btn${tool === item.id ? " active" : ""}`}
              onClick={() => setTool(item.id)}
            >
              {item.icon}
            </button>
          ))}
          <div className="sandbox-tool-sep" />
          <button
            type="button"
            title="Magnet"
            className={`sandbox-tool-btn${magnet ? " magnet-on" : ""}`}
            onClick={() => setMagnet((prev) => !prev)}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 5v7a7 7 0 0 0 14 0V5" />
              <path d="M5 5h4v7a3 3 0 0 0 6 0V5h4" />
            </svg>
          </button>
          <button type="button" title="Undo" className="sandbox-tool-btn" onClick={handleUndo}>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 7v6h6" />
              <path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13" />
            </svg>
          </button>
          <button type="button" title="Clear" className="sandbox-tool-btn danger" onClick={handleClear}>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 6h18" />
              <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
              <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
            </svg>
          </button>
        </div>

        <div className="sandbox-stage" ref={wrapRef}>
          <div className="sandbox-ohlc-bar">
            <strong>{DATASETS[symbol].desc} · {tf}</strong>
            <span>
              O {lastCandle.o.toFixed(2)} H {lastCandle.h.toFixed(2)} L {lastCandle.l.toFixed(2)} C {lastCandle.c.toFixed(2)}
            </span>
          </div>

          <div className="tvd-float-bar">
            <span className="tvd-status-chip">
              {localOverlay ? `Local · ${totalCount} / ∞` : `Native TV · ${Math.min(30, totalCount)} / 30`}
            </span>
            <span className="tvd-chip-sep" />
            <span className="tvd-json-tag">{localOverlay ? "tv-drawings.json" : "Blocked at 30"}</span>
          </div>

          <canvas
            ref={canvasRef}
            className={`sandbox-canvas${tool === "cursor" ? " crosshair" : " drawing"}`}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerLeave={() => {
              setHoverPt(null);
              if (draft) handlePointerUp();
            }}
          />

          <div className="sandbox-hint-pill">
            {t.sbHint}
          </div>

          <AnimatePresence>
            {limitModalOpen && (
              <motion.div
                className="sandbox-limit-modal"
                initial={{ opacity: 0, scale: 0.9, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9, y: 10 }}
                transition={{ type: "spring", stiffness: 380, damping: 26 }}
              >
                <div className="sandbox-limit-badge">30 / 30</div>
                <h4>{t.sbLimitTitle}</h4>
                <p>{t.sbLimitDesc}</p>
                <div className="sandbox-limit-actions">
                  <button
                    type="button"
                    className="sandbox-enable-btn"
                    onClick={() => {
                      setLocalOverlay(true);
                      setLimitModalOpen(false);
                    }}
                  >
                    {t.sbUnlockBtn}
                  </button>
                  <button type="button" className="sandbox-dismiss-btn" onClick={() => setLimitModalOpen(false)}>
                    {t.sbCloseBtn}
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
