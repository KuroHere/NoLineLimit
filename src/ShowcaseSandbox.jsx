import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";

const DATASETS = {
  "MNQ1!": {
    desc: "Micro E-mini Nasdaq-100 Index Futures · 4h · CME",
    base: 25100,
    step: 110,
    candles: [
      [28, 22, 31, 19], [22, 26, 29, 20], [26, 20, 28, 17], [20, 29, 32, 18], [29, 24, 31, 21],
      [24, 21, 26, 17], [21, 16, 23, 14], [16, 19, 22, 13], [19, 14, 21, 12], [14, 18, 21, 13],
      [18, 23, 25, 16], [23, 27, 30, 21], [27, 22, 29, 20], [22, 25, 27, 20], [25, 19, 26, 16],
      [19, 14, 21, 12], [14, 9, 16, 7], [9, 4, 12, 1], [4, 11, 13, 3], [11, 16, 19, 9],
      [16, 22, 25, 14], [22, 25, 27, 19], [25, 18, 26, 16], [18, 13, 20, 11], [13, 8, 15, 5],
      [8, 12, 14, 6], [12, 17, 19, 10], [17, 11, 18, 9], [11, 15, 17, 9], [15, 21, 23, 13],
      [21, 16, 22, 14], [16, 20, 22, 14], [20, 24, 26, 18], [24, 19, 25, 17], [19, 12, 21, 10],
      [12, 6, 14, 4], [6, 10, 12, 5], [10, 15, 18, 8], [15, 19, 21, 13], [19, 14, 20, 12],
      [14, 9, 16, 7], [9, 13, 15, 8], [13, 11, 15, 9]
    ]
  },
  BTCUSDT: {
    desc: "Bitcoin / TetherUS · 4h · BINANCE",
    base: 91800,
    step: 160,
    candles: [
      [10, 14, 17, 7], [14, 11, 16, 9], [11, 17, 20, 10], [17, 21, 24, 15], [21, 16, 23, 14],
      [16, 20, 22, 14], [20, 25, 28, 18], [25, 22, 27, 19], [22, 17, 24, 15], [17, 21, 23, 15],
      [21, 26, 29, 19], [26, 24, 28, 21], [24, 29, 32, 22], [29, 25, 31, 23], [25, 21, 27, 19],
      [21, 18, 23, 16], [18, 22, 24, 16], [22, 27, 29, 20], [27, 24, 29, 22], [24, 28, 31, 22],
      [28, 32, 35, 26], [32, 27, 34, 25], [27, 30, 32, 25], [30, 25, 31, 23], [25, 22, 27, 20],
      [22, 26, 28, 20], [26, 31, 33, 24], [31, 28, 33, 26], [28, 24, 30, 22], [24, 29, 32, 22],
      [29, 33, 35, 27], [33, 30, 35, 28], [30, 27, 32, 25], [27, 31, 33, 25], [31, 34, 37, 29],
      [34, 31, 36, 29], [31, 28, 33, 26], [28, 32, 34, 26], [32, 35, 38, 30], [35, 32, 37, 30],
      [32, 36, 39, 31], [36, 33, 38, 31], [33, 37, 40, 32]
    ]
  }
};

const INITIAL_DRAWINGS = {
  "MNQ1!": [
    { type: "hline", x1: 0.36, y1: 0.29, x2: 0.96, y2: 0.29, color: "#ef4444", label: "" },
    { type: "liq", x1: 0.41, y1: 0.16, x2: 0.95, y2: 0.16, color: "#18181b", label: "$$$" },
    { type: "liq", x1: 0.77, y1: 0.42, x2: 0.95, y2: 0.42, color: "#18181b", label: "$$$" },
    { type: "rect", x1: 0.62, y1: 0.69, x2: 0.94, y2: 0.78, color: "#ef4444", label: "" },
    { type: "hline", x1: 0.66, y1: 0.61, x2: 0.94, y2: 0.61, color: "#ef4444", label: "0.5" },
    { type: "hline", x1: 0.56, y1: 0.93, x2: 0.96, y2: 0.93, color: "#ef4444", label: "Prev Month Low" }
  ],
  BTCUSDT: [
    { type: "trend", x1: 0.14, y1: 0.76, x2: 0.82, y2: 0.22, color: "#2962ff", label: "" },
    { type: "fib", x1: 0.26, y1: 0.68, x2: 0.74, y2: 0.28, color: "#7c5cff", label: "" }
  ]
};

const ARCHIVED_BASE_COUNT = 23;

function buildOhlc(symbol, tf) {
  const ds = DATASETS[symbol];
  const tfMult = tf === "1m" ? 0.7 : tf === "3m" ? 0.78 : tf === "5m" ? 0.86 : tf === "15m" ? 0.93 : tf === "30m" ? 0.97 : tf === "1h" ? 1.02 : tf === "D" ? 1.18 : tf === "W" ? 1.28 : 1;
  return ds.candles.map((raw) => ({
    o: ds.base + raw[0] * ds.step * tfMult,
    c: ds.base + raw[1] * ds.step * tfMult,
    h: ds.base + raw[2] * ds.step * tfMult,
    l: ds.base + raw[3] * ds.step * tfMult
  }));
}

export default function ShowcaseSandbox({ t, lang }) {
  const [symbol, setSymbol] = useState("MNQ1!");
  const [tf, setTf] = useState("4h");
  const [rangeTf, setRangeTf] = useState("1M");
  const [chartTheme, setChartTheme] = useState("gray");
  const [tool, setTool] = useState("cursor");
  const [overlayMode, setOverlayMode] = useState(true);
  const [magnet, setMagnet] = useState(true);
  const [stayMode, setStayMode] = useState(true);
  const [showFavBar, setShowFavBar] = useState(true);
  const [collapsedBar, setCollapsedBar] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [statusFlash, setStatusFlash] = useState("");
  const [limitModalOpen, setLimitModalOpen] = useState(false);

  const [drawingsBySymbol, setDrawingsBySymbol] = useState(INITIAL_DRAWINGS);
  const [redoStack, setRedoStack] = useState([]);
  const [draft, setDraft] = useState(null);
  const [hoverPt, setHoverPt] = useState(null);

  const [panX, setPanX] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [panning, setPanning] = useState(null);

  const [barPos, setBarPos] = useState({ x: 18, y: null });
  const barDragRef = useRef(null);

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

  const toWorldPoint = useCallback(
    (clientX, clientY, snapEnabled) => {
      const canvas = canvasRef.current;
      if (!canvas) return { x: 0.5, y: 0.5 };
      const rect = canvas.getBoundingClientRect();
      const plotW = Math.max(1, rect.width - 74);
      const plotH = Math.max(1, rect.height - 26);

      const rawX = (clientX - rect.left) / plotW;
      const rawY = (clientY - rect.top) / plotH;

      let wx = Math.max(-0.4, Math.min(1.4, (rawX - panX) / zoom));
      let wy = Math.max(0.03, Math.min(0.97, rawY));

      if (snapEnabled && tool !== "cursor") {
        const idx = Math.max(0, Math.min(ohlc.length - 1, Math.round(wx * (ohlc.length - 1))));
        const c = ohlc[idx];
        const span = priceBounds.max - priceBounds.min;
        const yHigh = 1 - (c.h - priceBounds.min) / span;
        const yLow = 1 - (c.l - priceBounds.min) / span;
        const yClose = 1 - (c.c - priceBounds.min) / span;
        const candidates = [yHigh, yLow, yClose];
        let best = wy;
        let bestDist = 0.055;
        candidates.forEach((cy) => {
          const d = Math.abs(cy - wy);
          if (d < bestDist) {
            bestDist = d;
            best = cy;
          }
        });
        if (best !== wy) {
          wx = (idx + 0.5) / ohlc.length;
          wy = best;
        }
      }

      return { x: wx, y: wy, screenX: rawX, screenY: rawY };
    },
    [ohlc, panX, priceBounds, tool, zoom]
  );

  const drawCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;

    const rect = wrap.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(320, Math.floor(rect.width));
    const h = Math.max(260, Math.floor(rect.height));

    if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
      canvas.width = w * dpr;
      canvas.height = h * dpr;
    }

    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    const isGray = chartTheme === "gray";
    const bgColor = isGray ? "#a7aab0" : "#131722";
    const gridColor = isGray ? "rgba(0, 0, 0, 0.06)" : "rgba(255, 255, 255, 0.05)";
    const axisBg = isGray ? "#a7aab0" : "#131722";
    const axisBorder = isGray ? "rgba(0, 0, 0, 0.14)" : "rgba(255, 255, 255, 0.08)";
    const axisText = isGray ? "#1e2028" : "#9598a1";
    const upFill = isGray ? "#ffffff" : "#089981";
    const upStroke = isGray ? "#18181b" : "#089981";
    const downFill = isGray ? "#141418" : "#f23645";
    const downStroke = isGray ? "#141418" : "#f23645";

    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, w, h);

    const axisW = 74;
    const axisH = 26;
    const plotW = w - axisW;
    const plotH = h - axisH;
    const span = priceBounds.max - priceBounds.min;
    const priceToY = (p) => ((priceBounds.max - p) / span) * plotH;
    const yToPrice = (y) => priceBounds.max - (y / plotH) * span;
    const worldToScreenX = (wx) => (wx * zoom + panX) * plotW;

    ctx.strokeStyle = gridColor;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 1; i <= 6; i++) {
      const y = Math.round((plotH / 7) * i) + 0.5;
      ctx.moveTo(0, y);
      ctx.lineTo(plotW, y);
    }
    for (let j = 1; j <= 8; j++) {
      const x = Math.round((plotW / 9) * j) + 0.5;
      ctx.moveTo(x, 0);
      ctx.lineTo(x, plotH);
    }
    ctx.stroke();

    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, plotW, plotH);
    ctx.clip();

    const stepX = (plotW * zoom) / ohlc.length;
    const candleW = Math.max(3, Math.min(11, stepX * 0.62));

    ohlc.forEach((c, idx) => {
      const x = worldToScreenX((idx + 0.5) / ohlc.length);
      if (x < -candleW || x > plotW + candleW) return;
      const isUp = c.c >= c.o;
      const yH = priceToY(c.h);
      const yL = priceToY(c.l);
      const yO = priceToY(c.o);
      const yC = priceToY(c.c);
      const top = Math.min(yO, yC);
      const bodyH = Math.max(2, Math.abs(yC - yO));

      ctx.strokeStyle = isUp ? upStroke : downStroke;
      ctx.fillStyle = isUp ? upFill : downFill;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(x, yH);
      ctx.lineTo(x, yL);
      ctx.stroke();
      ctx.fillRect(x - candleW * 0.5, top, candleW, bodyH);
      if (isGray && isUp) {
        ctx.strokeRect(x - candleW * 0.5, top, candleW, bodyH);
      }
    });

    function renderShape(d, isDraft) {
      const x1 = worldToScreenX(d.x1);
      const y1 = d.y1 * plotH;
      const x2 = worldToScreenX(d.x2);
      const y2 = d.y2 * plotH;
      ctx.save();
      ctx.strokeStyle = d.color || (isGray ? "#18181b" : "#2962ff");
      ctx.lineWidth = isDraft ? 1.6 : 1.7;
      if (isDraft) ctx.setLineDash([5, 4]);

      if (d.type === "hline" || d.type === "liq") {
        const startX = Math.min(x1, x2);
        const endX = d.type === "liq" ? Math.max(x1, x2) : plotW;
        ctx.beginPath();
        ctx.moveTo(d.type === "liq" ? startX : x1, y1);
        ctx.lineTo(endX, y1);
        ctx.stroke();
        if (d.label) {
          ctx.font = "600 11px JetBrains Mono, monospace";
          ctx.fillStyle = d.color || "#18181b";
          ctx.fillText(d.label, Math.max(8, endX - (d.label.length * 6.8 + 10)), y1 - 5);
        }
      } else if (d.type === "channel") {
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.moveTo(x1, y1 - 36);
        ctx.lineTo(x2, y2 - 36);
        ctx.stroke();
        ctx.fillStyle = "rgba(41, 98, 255, 0.10)";
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.lineTo(x2, y2 - 36);
        ctx.lineTo(x1, y1 - 36);
        ctx.closePath();
        ctx.fill();
      } else if (d.type === "rect") {
        const rx = Math.min(x1, x2);
        const ry = Math.min(y1, y2);
        const rw = Math.abs(x2 - x1);
        const rh = Math.abs(y2 - y1);
        ctx.fillStyle = d.color === "#ef4444" ? "rgba(239, 68, 68, 0.20)" : "rgba(124, 92, 255, 0.22)";
        ctx.fillRect(rx, ry, rw, rh);
        ctx.strokeRect(rx, ry, rw, rh);
        ctx.beginPath();
        ctx.moveTo(rx, ry + rh * 0.5);
        ctx.lineTo(rx + rw, ry + rh * 0.5);
        ctx.stroke();
      } else if (d.type === "fib") {
        const levels = [0, 0.382, 0.5, 0.618, 1];
        const minX = Math.min(x1, x2);
        const maxX = Math.max(x1, x2);
        const spanX = Math.max(48, maxX - minX);
        ctx.font = "600 10px JetBrains Mono, monospace";
        levels.forEach((lv) => {
          const ly = y1 + (y2 - y1) * lv;
          ctx.strokeStyle = lv === 0.5 || lv === 0.618 ? "#2962ff" : "rgba(41, 98, 255, 0.45)";
          ctx.beginPath();
          ctx.moveTo(minX, ly);
          ctx.lineTo(minX + spanX, ly);
          ctx.stroke();
          ctx.fillStyle = isGray ? "#1e293b" : "#93c5fd";
          ctx.fillText(lv.toFixed(3), minX + 4, ly - 3);
        });
      } else if (d.type === "text") {
        ctx.font = "700 12px Be Vietnam Pro, sans-serif";
        ctx.fillStyle = isGray ? "#111827" : "#e2e8f0";
        ctx.fillText("$$$ Liquidity", x1, y1);
      } else {
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }

      if (isDraft && d.type !== "hline") {
        ctx.setLineDash([]);
        ctx.fillStyle = "#2962ff";
        ctx.beginPath();
        ctx.arc(x1, y1, 3.2, 0, Math.PI * 2);
        ctx.arc(x2, y2, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    drawings.forEach((d) => renderShape(d, false));
    if (draft) renderShape(draft, true);

    const livePriceY = priceToY(lastCandle.c);
    ctx.save();
    ctx.setLineDash([2, 3]);
    ctx.strokeStyle = isGray ? "rgba(20, 20, 24, 0.45)" : "rgba(255, 255, 255, 0.35)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, livePriceY);
    ctx.lineTo(plotW, livePriceY);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = isGray ? "rgba(18, 18, 22, 0.85)" : "rgba(255, 255, 255, 0.42)";
    ctx.font = "800 14px Be Vietnam Pro, sans-serif";
    ctx.fillText("7%", 16, plotH - 14);
    ctx.font = "700 13px Be Vietnam Pro, sans-serif";
    ctx.fillText("TradingView", 42, plotH - 14);

    ctx.restore();

    ctx.fillStyle = axisBg;
    ctx.fillRect(plotW, 0, axisW, h);
    ctx.fillRect(0, plotH, w, axisH);

    ctx.strokeStyle = axisBorder;
    ctx.beginPath();
    ctx.moveTo(plotW + 0.5, 0);
    ctx.lineTo(plotW + 0.5, plotH);
    ctx.moveTo(0, plotH + 0.5);
    ctx.lineTo(w, plotH + 0.5);
    ctx.stroke();

    ctx.fillStyle = axisText;
    ctx.font = "500 11px JetBrains Mono, monospace";
    for (let i = 1; i <= 6; i++) {
      const y = (plotH / 7) * i;
      const val = yToPrice(y);
      ctx.fillText(val.toFixed(2), plotW + 7, y + 4);
    }

    const months = ["9", "13", "18", "22", "27", "Nov", "4", "8", "12", "18", "24", "Dec", "6", "10"];
    for (let j = 0; j < 8; j++) {
      const x = (plotW / 8.5) * (j + 0.5);
      ctx.fillText(months[j % months.length], x - 6, plotH + 17);
    }

    ctx.fillStyle = isGray ? "#111216" : "#2962ff";
    ctx.fillRect(plotW + 2, livePriceY - 9, axisW - 6, 18);
    ctx.fillStyle = "#ffffff";
    ctx.font = "600 10px JetBrains Mono, monospace";
    ctx.fillText(lastCandle.c.toFixed(2), plotW + 7, livePriceY + 4);

    if (hoverPt) {
      const hx = hoverPt.screenX * plotW;
      const hy = hoverPt.screenY * plotH;
      if (hx >= 0 && hx <= plotW && hy >= 0 && hy <= plotH) {
        ctx.save();
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = isGray ? "rgba(20, 20, 24, 0.36)" : "rgba(196, 181, 253, 0.38)";
        ctx.beginPath();
        ctx.moveTo(hx, 0);
        ctx.lineTo(hx, plotH);
        ctx.moveTo(0, hy);
        ctx.lineTo(plotW, hy);
        ctx.stroke();
        ctx.restore();

        const hp = yToPrice(hy).toFixed(2);
        ctx.fillStyle = "#2962ff";
        ctx.fillRect(plotW + 2, hy - 9, axisW - 6, 18);
        ctx.fillStyle = "#ffffff";
        ctx.fillText(hp, plotW + 7, hy + 4);
      }
    }
  }, [chartTheme, drawings, draft, hoverPt, lastCandle.c, ohlc, panX, priceBounds, zoom]);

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

  useEffect(() => {
    function onMove(e) {
      if (!barDragRef.current || !wrapRef.current) return;
      const wrapRect = wrapRef.current.getBoundingClientRect();
      const dx = e.clientX - barDragRef.current.startX;
      const dy = e.clientY - barDragRef.current.startY;
      const nx = Math.max(8, Math.min(wrapRect.width - 360, barDragRef.current.origX + dx));
      const ny = Math.max(36, Math.min(wrapRect.height - 96, barDragRef.current.origY + dy));
      setBarPos({ x: nx, y: ny });
    }
    function onUp() {
      barDragRef.current = null;
    }
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
  }, []);

  function startBarDrag(e) {
    if (!wrapRef.current) return;
    const wrapRect = wrapRef.current.getBoundingClientRect();
    const curY = barPos.y !== null ? barPos.y : wrapRect.height - 118;
    barDragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: barPos.x,
      origY: curY
    };
  }

  function handlePointerDown(e) {
    setSettingsOpen(false);
    if (tool === "cursor" || e.button === 1) {
      e.currentTarget.setPointerCapture(e.pointerId);
      setPanning({ startX: e.clientX, origPanX: panX });
      return;
    }
    if (!overlayMode && totalCount >= 30) {
      setLimitModalOpen(true);
      return;
    }
    const pt = toWorldPoint(e.clientX, e.clientY, magnet);
    if (tool === "hline" || tool === "text") {
      setRedoStack([]);
      setDrawingsBySymbol((prev) => ({
        ...prev,
        [symbol]: [
          ...(prev[symbol] || []),
          {
            type: tool,
            x1: pt.x,
            y1: pt.y,
            x2: 0.96,
            y2: pt.y,
            color: tool === "hline" ? "#ef4444" : "#18181b",
            label: ""
          }
        ]
      }));
      if (!stayMode) setTool("cursor");
      return;
    }
    e.currentTarget.setPointerCapture(e.pointerId);
    setDraft({
      type: tool,
      x1: pt.x,
      y1: pt.y,
      x2: pt.x,
      y2: pt.y,
      color: tool === "rect" ? "#ef4444" : tool === "liq" ? "#18181b" : "#2962ff",
      label: tool === "liq" ? "$$$" : ""
    });
  }

  function handlePointerMove(e) {
    if (panning && canvasRef.current) {
      const rect = canvasRef.current.getBoundingClientRect();
      const plotW = Math.max(1, rect.width - 74);
      const dx = (e.clientX - panning.startX) / plotW;
      setPanX(Math.max(-0.85, Math.min(0.65, panning.origPanX + dx)));
      return;
    }
    const pt = toWorldPoint(e.clientX, e.clientY, magnet);
    setHoverPt(pt);
    if (draft) {
      setDraft((prev) => (prev ? { ...prev, x2: pt.x, y2: pt.y } : null));
    }
  }

  function handlePointerUp() {
    if (panning) {
      setPanning(null);
      return;
    }
    if (!draft) return;
    const dist = Math.hypot(draft.x2 - draft.x1, draft.y2 - draft.y1);
    if (dist > 0.015) {
      setRedoStack([]);
      setDrawingsBySymbol((prev) => ({
        ...prev,
        [symbol]: [...(prev[symbol] || []), draft]
      }));
      if (!stayMode) setTool("cursor");
    }
    setDraft(null);
  }

  function handleWheel(e) {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.09 : 0.92;
    setZoom((prev) => Math.max(0.65, Math.min(2.6, +(prev * factor).toFixed(3))));
  }

  function handleUndo() {
    const list = drawingsBySymbol[symbol] || [];
    if (list.length === 0) return;
    const popped = list[list.length - 1];
    setRedoStack((prev) => [...prev, popped]);
    setDrawingsBySymbol((prev) => ({ ...prev, [symbol]: list.slice(0, -1) }));
  }

  function handleRedo() {
    if (redoStack.length === 0) return;
    const restored = redoStack[redoStack.length - 1];
    setRedoStack((prev) => prev.slice(0, -1));
    setDrawingsBySymbol((prev) => ({ ...prev, [symbol]: [...(prev[symbol] || []), restored] }));
  }

  function handleClear() {
    setRedoStack([]);
    setDrawingsBySymbol((prev) => ({ ...prev, [symbol]: [] }));
  }

  function handleSnapshot() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const a = document.createElement("a");
    a.href = canvas.toDataURL("image/png");
    a.download = `NoLineLimit_${symbol}_${tf}.png`;
    a.click();
    setStatusFlash(lang === "vi" ? "Đã lưu ảnh!" : "Saved PNG!");
    setTimeout(() => setStatusFlash(""), 1600);
  }

  function handleAddQuickLine() {
    if (!overlayMode && totalCount >= 30) {
      setLimitModalOpen(true);
      return;
    }
    const off = (drawings.length * 0.07) % 0.36;
    setRedoStack([]);
    setDrawingsBySymbol((prev) => ({
      ...prev,
      [symbol]: [
        ...(prev[symbol] || []),
        { type: "trend", x1: 0.18 + off * 0.5, y1: 0.68 - off * 0.4, x2: 0.68 + off * 0.4, y2: 0.3 + off * 0.3, color: "#2962ff", label: "" }
      ]
    }));
  }

  const favTools = [
    {
      id: "trend",
      title: "Trendline (Alt+T)",
      svg: (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="5" cy="19" r="2" /><circle cx="19" cy="5" r="2" /><line x1="6.5" y1="17.5" x2="17.5" y2="6.5" />
        </svg>
      )
    },
    {
      id: "hline",
      title: "Horizontal (Alt+H)",
      svg: (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="2" /><line x1="3" y1="12" x2="10" y2="12" /><line x1="14" y1="12" x2="21" y2="12" />
        </svg>
      )
    },
    {
      id: "liq",
      title: "$$$ Liquidity Line",
      svg: (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="4 17 4 9 20 9" />
        </svg>
      )
    },
    {
      id: "channel",
      title: "Parallel Channel",
      svg: (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <line x1="4" y1="18" x2="18" y2="6" /><line x1="6" y1="22" x2="20" y2="10" />
        </svg>
      )
    },
    {
      id: "rect",
      title: "Zone / FVG Box",
      svg: (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <rect x="4" y="6" width="16" height="12" rx="1.5" />
        </svg>
      )
    },
    {
      id: "fib",
      title: "Fib Retracement (Alt+F)",
      svg: (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <line x1="3" y1="6" x2="21" y2="6" /><line x1="3" y1="12" x2="21" y2="12" /><line x1="3" y1="18" x2="21" y2="18" />
        </svg>
      )
    },
    {
      id: "text",
      title: "$$$ Text Tag",
      svg: (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="4 7 4 4 20 4 20 7" /><line x1="9" y1="20" x2="15" y2="20" /><line x1="12" y1="4" x2="12" y2="20" />
        </svg>
      )
    }
  ];

  const leftTools = [
    {
      id: "cursor",
      title: lang === "vi" ? "Con trỏ / Kéo chart" : "Cursor / Pan chart",
      svg: (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 2v20" /><path d="M2 12h20" />
        </svg>
      )
    },
    ...favTools.slice(0, 6)
  ];

  const isBypassed = overlayMode && totalCount > 30;
  const toolName = tool === "cursor" ? (lang === "vi" ? "Con trỏ" : "Cursor") : tool.toUpperCase();

  return (
    <div className="tv-window">
      <div className="tv-win-topbar">
        <div className="tv-top-group">
          <div className="tv-ticker-switch">
            {["MNQ1!", "BTCUSDT"].map((sym) => (
              <button
                key={sym}
                type="button"
                className={`tv-sym-btn${symbol === sym ? " active" : ""}`}
                onClick={() => setSymbol(sym)}
              >
                {sym}
              </button>
            ))}
          </div>
          <span className="tv-vsep" />
          <div className="tv-tf-row">
            {["1m", "3m", "5m", "15m", "30m", "1h", "4h", "D", "W"].map((item) => (
              <button
                key={item}
                type="button"
                className={`tv-tf-btn${tf === item ? " active" : ""}`}
                onClick={() => setTf(item)}
              >
                {item}
              </button>
            ))}
          </div>
          <span className="tv-vsep hide-sm" />
          <span className="tv-top-label hide-sm">Indicators</span>
          <span className="tv-top-label hide-sm">Alert</span>
          <span className="tv-top-label hide-sm">Replay</span>
        </div>

        <div className="tv-top-group">
          <span className={`sandbox-counter${isBypassed ? " bypassed" : !overlayMode && totalCount >= 30 ? " capped" : ""}`}>
            {overlayMode ? `${totalCount} / ∞${isBypassed ? ` · ${t.sbBypassed}` : ""}` : `${Math.min(30, totalCount)} / 30`}
          </span>
          <button type="button" className="sandbox-quick-btn" onClick={handleAddQuickLine}>
            +1 {t.sbQuickLine}
          </button>
          <span className="tv-trade-pill hide-sm">Trade</span>
          {!overlayMode && (
            <span className="tv-upgrade-pill">Upgrade</span>
          )}
        </div>
      </div>

      <div className="tv-win-body">
        <div className="tv-left-rail">
          {leftTools.map((item) => (
            <button
              key={item.id}
              type="button"
              title={item.title}
              className={`tv-rail-btn${tool === item.id ? " active" : ""}`}
              onClick={() => setTool(item.id)}
            >
              {item.svg}
            </button>
          ))}
          <span className="tv-rail-sep" />
          <button
            type="button"
            title="Magnet"
            className={`tv-rail-btn${magnet ? " magnet-on" : ""}`}
            onClick={() => setMagnet((prev) => !prev)}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 5v7a7 7 0 0 0 14 0V5" />
              <path d="M5 5h4v7a3 3 0 0 0 6 0V5h4" />
            </svg>
          </button>
          <button type="button" title="Trash" className="tv-rail-btn" onClick={handleClear}>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 6h18" /><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
            </svg>
          </button>
        </div>

        <div className="tv-center-stage" ref={wrapRef}>
          <div className={`tv-ohlc-overlay${chartTheme === "gray" ? " gray" : ""}`}>
            <span className="tv-ohlc-title">{DATASETS[symbol].desc}</span>
            <span className="tv-ohlc-vals">
              O{lastCandle.o.toFixed(2)} H{lastCandle.h.toFixed(2)} L{lastCandle.l.toFixed(2)} C{lastCandle.c.toFixed(2)}
            </span>
          </div>

          <canvas
            ref={canvasRef}
            className={`tv-canvas${tool === "cursor" ? " pan" : " draw"}`}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onWheel={handleWheel}
            onPointerLeave={() => {
              setHoverPt(null);
              if (draft || panning) handlePointerUp();
            }}
          />

          <div
            className="tvd-floating-cluster"
            style={{
              left: `${barPos.x}px`,
              ...(barPos.y !== null ? { top: `${barPos.y}px`, bottom: "auto" } : { bottom: "40px" })
            }}
          >
            <div className="tvd-bar tvd-status-bar">
              <div
                className="tvd-drag"
                title={lang === "vi" ? "Kéo để di chuyển thanh công cụ" : "Drag to move floating bars"}
                onPointerDown={startBarDrag}
              >
                <svg width="10" height="14" viewBox="0 0 10 14" fill="currentColor">
                  <circle cx="3" cy="3" r="1.1" /><circle cx="7" cy="3" r="1.1" />
                  <circle cx="3" cy="7" r="1.1" /><circle cx="7" cy="7" r="1.1" />
                  <circle cx="3" cy="11" r="1.1" /><circle cx="7" cy="11" r="1.1" />
                </svg>
              </div>
              <span className="tvd-pill-text">
                {statusFlash || `${toolName} (${totalCount})`}
              </span>
              <button
                type="button"
                className={`tvd-mode-btn${overlayMode ? " overlay" : ""}`}
                onClick={() => {
                  setOverlayMode((prev) => !prev);
                  setLimitModalOpen(false);
                }}
              >
                {overlayMode ? "Overlay" : "Native TV"}
              </button>

              {!collapsedBar && (
                <>
                  <span className="tvd-sep" />
                  <button type="button" title="Magnet" className={`tvd-btn${magnet ? " active" : ""}`} onClick={() => setMagnet((p) => !p)}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M5 5v7a7 7 0 0 0 14 0V5" /><path d="M5 5h4v7a3 3 0 0 0 6 0V5h4" />
                    </svg>
                  </button>
                  <button type="button" title="Stay in drawing mode" className={`tvd-btn${stayMode ? " active" : ""}`} onClick={() => setStayMode((p) => !p)}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M18.178 8c5.096 0 5.096 8 0 8-5.095 0-7.133-8-12.739-8-4.585 0-4.585 8 0 8 5.606 0 7.644-8 12.74-8z" />
                    </svg>
                  </button>
                  <span className="tvd-sep" />
                  <button type="button" title="Undo" className="tvd-btn" onClick={handleUndo}>
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M3 7v6h6" /><path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13" />
                    </svg>
                  </button>
                  <button type="button" title="Redo" className="tvd-btn" onClick={handleRedo}>
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M21 7v6h-6" /><path d="M3 17a9 9 0 0 1 15-6.7L21 13" />
                    </svg>
                  </button>
                  <button type="button" title="Clear drawings" className="tvd-btn danger" onClick={handleClear}>
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M3 6h18" /><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
                    </svg>
                  </button>
                  <span className="tvd-sep" />
                  <button type="button" title="Favorites Bar" className={`tvd-btn${showFavBar ? " star-on" : ""}`} onClick={() => setShowFavBar((p) => !p)}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill={showFavBar ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                    </svg>
                  </button>
                  <button type="button" title="Snapshot" className="tvd-btn" onClick={handleSnapshot}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z" />
                      <circle cx="12" cy="13" r="3" />
                    </svg>
                  </button>
                  <button type="button" title="Settings" className={`tvd-btn${settingsOpen ? " active" : ""}`} onClick={() => setSettingsOpen((p) => !p)}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="12" cy="12" r="3" />
                      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
                    </svg>
                  </button>
                </>
              )}

              <button
                type="button"
                title={collapsedBar ? "Expand" : "Minimize"}
                className="tvd-btn"
                onClick={() => setCollapsedBar((p) => !p)}
              >
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                  <line x1="5" y1="12" x2="19" y2="12" />
                </svg>
              </button>
            </div>

            <AnimatePresence>
              {showFavBar && !collapsedBar && (
                <motion.div
                  className="tvd-bar tvd-fav-bar"
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.16 }}
                >
                  {favTools.map((ft) => (
                    <button
                      key={ft.id}
                      type="button"
                      title={ft.title}
                      className={`tvd-btn${tool === ft.id ? " active" : ""}`}
                      onClick={() => setTool(ft.id)}
                    >
                      {ft.svg}
                    </button>
                  ))}
                  <span className="tvd-sep" />
                  <button type="button" className="tvd-btn tvd-plus" title="Quick +1 Line" onClick={handleAddQuickLine}>
                    +
                  </button>
                </motion.div>
              )}
            </AnimatePresence>

            <AnimatePresence>
              {settingsOpen && (
                <motion.div
                  className="tvd-settings-popover"
                  initial={{ opacity: 0, y: 6, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.96 }}
                  transition={{ duration: 0.16 }}
                >
                  <div className="tvd-pop-row">
                    <span>{lang === "vi" ? "Giao diện Chart" : "Chart Theme"}</span>
                    <button type="button" className="tvd-pop-chip" onClick={() => setChartTheme((p) => (p === "gray" ? "dark" : "gray"))}>
                      {chartTheme === "gray" ? "Gray" : "Dark"}
                    </button>
                  </div>
                  <div className="tvd-pop-row">
                    <span>{lang === "vi" ? "Zoom mặc định" : "Reset View"}</span>
                    <button
                      type="button"
                      className="tvd-pop-chip"
                      onClick={() => {
                        setZoom(1);
                        setPanX(0);
                      }}
                    >
                      100%
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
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
                      setOverlayMode(true);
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

        <div className="tv-right-rail">
          {["list", "clock", "bell", "layers"].map((k) => (
            <span key={k} className="tv-rail-dot" />
          ))}
        </div>
      </div>

      <div className="tv-win-bottombar">
        <div className="tv-range-row">
          {["1D", "5D", "1M", "3M", "6M", "YTD", "1Y", "5Y", "All"].map((r) => (
            <button
              key={r}
              type="button"
              className={`tv-range-btn${rangeTf === r ? " active" : ""}`}
              onClick={() => {
                setRangeTf(r);
                setZoom(r === "1D" ? 1.55 : r === "5D" ? 1.25 : r === "All" ? 0.8 : 1);
                setPanX(0);
              }}
            >
              {r}
            </button>
          ))}
        </div>
        <div className="tv-bottom-meta">
          <span>{t.sbHint}</span>
          <span className="hide-sm">17:59:57 UTC-5 · ETH · TRD</span>
        </div>
      </div>
    </div>
  );
}
