import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { GlobalSettingsModal, ShapeSettingsModal } from "./ShowcaseModals.jsx";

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
    { id: "d1", type: "hline", x1: 0.36, y1: 0.29, x2: 0.96, y2: 0.29, color: "#ef4444", lineWidth: 1.7, lineStyle: "solid", label: "" },
    { id: "d2", type: "liq", x1: 0.41, y1: 0.16, x2: 0.95, y2: 0.16, color: "#18181b", lineWidth: 1.7, lineStyle: "solid", label: "$$$" },
    { id: "d3", type: "liq", x1: 0.77, y1: 0.42, x2: 0.95, y2: 0.42, color: "#18181b", lineWidth: 1.7, lineStyle: "solid", label: "$$$" },
    { id: "d4", type: "rect", x1: 0.62, y1: 0.69, x2: 0.94, y2: 0.78, color: "#ef4444", lineWidth: 1.5, lineStyle: "solid", fillOpacity: 0.2, showMidline: true, label: "" },
    { id: "d5", type: "hline", x1: 0.66, y1: 0.61, x2: 0.94, y2: 0.61, color: "#ef4444", lineWidth: 1.6, lineStyle: "solid", label: "0.5" },
    { id: "d6", type: "hline", x1: 0.56, y1: 0.93, x2: 0.96, y2: 0.93, color: "#ef4444", lineWidth: 1.6, lineStyle: "solid", label: "Prev Month Low" }
  ],
  BTCUSDT: [
    { id: "b1", type: "trend", x1: 0.14, y1: 0.76, x2: 0.82, y2: 0.22, color: "#2962ff", lineWidth: 2, lineStyle: "solid", label: "" },
    { id: "b2", type: "fib", x1: 0.26, y1: 0.68, x2: 0.74, y2: 0.28, color: "#7c5cff", lineWidth: 1.6, lineStyle: "solid", label: "" }
  ]
};

const DEFAULT_CONFIG = {
  autoStartExpanded: true,
  stayInDrawingMode: true,
  showPriceLabels: true,
  color: "#2962ff",
  fillOpacity: 0.2,
  lineWidth: 2,
  lineStyle: "solid",
  rrRatio: 2,
  showMidline: true,
  shortcuts: {
    toggleMode: "Alt+Q",
    undo: "Ctrl+Z",
    redo: "Ctrl+Y",
    duplicate: "Ctrl+D",
    deleteSelected: "Delete",
    trend: "Alt+T",
    hline: "Alt+H",
    fib: "Alt+F"
  }
};

const ALL_TOOLS = [
  { id: "trend", group: "lines", title: "Trendline (Alt+T)" },
  { id: "ray", group: "lines", title: "Ray" },
  { id: "hline", group: "lines", title: "Horizontal (Alt+H)" },
  { id: "vline", group: "lines", title: "Vertical Line" },
  { id: "liq", group: "lines", title: "$$$ Liquidity Line" },
  { id: "channel", group: "lines", title: "Parallel Channel" },
  { id: "rect", group: "geo", title: "Zone / FVG Box" },
  { id: "circle", group: "geo", title: "Ellipse / Highlight" },
  { id: "fib", group: "fib", title: "Fib Retracement (Alt+F)" },
  { id: "long", group: "trade", title: "Long Position R:R" },
  { id: "short", group: "trade", title: "Short Position R:R" },
  { id: "measure", group: "trade", title: "Price / Bar Measure" },
  { id: "text", group: "trade", title: "Text Tag" }
];

const ARCHIVED_BASE_COUNT = 23;
const PROP_COLORS = ["#2962ff", "#ef4444", "#10b981", "#8b5cf6", "#18181b", "#ffffff"];

function ToolGlyph({ id }) {
  if (id === "trend") {
    return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round"><circle cx="5" cy="19" r="2" /><circle cx="19" cy="5" r="2" /><line x1="6.5" y1="17.5" x2="17.5" y2="6.5" /></svg>;
  }
  if (id === "ray") {
    return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round"><circle cx="5" cy="19" r="2" /><line x1="6.5" y1="17.5" x2="21" y2="3" /></svg>;
  }
  if (id === "hline") {
    return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round"><circle cx="12" cy="12" r="2" /><line x1="3" y1="12" x2="10" y2="12" /><line x1="14" y1="12" x2="21" y2="12" /></svg>;
  }
  if (id === "vline") {
    return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round"><circle cx="12" cy="12" r="2" /><line x1="12" y1="3" x2="12" y2="10" /><line x1="12" y1="14" x2="12" y2="21" /></svg>;
  }
  if (id === "liq") {
    return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round"><polyline points="4 17 4 9 20 9" /></svg>;
  }
  if (id === "channel") {
    return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round"><line x1="4" y1="18" x2="18" y2="6" /><line x1="6" y1="22" x2="20" y2="10" /></svg>;
  }
  if (id === "rect") {
    return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9"><rect x="4" y="6" width="16" height="12" rx="1.5" /></svg>;
  }
  if (id === "circle") {
    return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9"><ellipse cx="12" cy="12" rx="8" ry="6" /></svg>;
  }
  if (id === "fib") {
    return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round"><line x1="3" y1="6" x2="21" y2="6" /><line x1="3" y1="12" x2="21" y2="12" /><line x1="3" y1="18" x2="21" y2="18" /></svg>;
  }
  if (id === "long") {
    return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9"><rect x="4" y="4" width="16" height="9" rx="1" /><rect x="4" y="14" width="16" height="6" rx="1" /></svg>;
  }
  if (id === "short") {
    return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9"><rect x="4" y="4" width="16" height="6" rx="1" /><rect x="4" y="11" width="16" height="9" rx="1" /></svg>;
  }
  if (id === "measure") {
    return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round"><path d="M21.3 15.3a2.4 2.4 0 0 1 0 3.4l-2.6 2.6a2.4 2.4 0 0 1-3.4 0L2.7 8.7a2.4 2.4 0 0 1 0-3.4l2.6-2.6a2.4 2.4 0 0 1 3.4 0Z" /></svg>;
  }
  return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round"><polyline points="4 7 4 4 20 4 20 7" /><line x1="9" y1="20" x2="15" y2="20" /><line x1="12" y1="4" x2="12" y2="20" /></svg>;
}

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

function distToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len2 = dx * dx + dy * dy;
  if (len2 === 0) return Math.hypot(px - x1, py - y1);
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / len2));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

function matchesShortcut(e, combo) {
  if (!combo) return false;
  const parts = combo.split("+").map((p) => p.trim().toLowerCase());
  const keyPart = parts[parts.length - 1];
  const needCtrl = parts.includes("ctrl");
  const needAlt = parts.includes("alt");
  const needShift = parts.includes("shift");
  return (
    (e.ctrlKey || e.metaKey) === needCtrl &&
    e.altKey === needAlt &&
    e.shiftKey === needShift &&
    e.key.toLowerCase() === keyPart
  );
}

export default function ShowcaseSandbox({ t, lang }) {
  const [symbol, setSymbol] = useState("MNQ1!");
  const [tf, setTf] = useState("4h");
  const [rangeTf, setRangeTf] = useState("1M");
  const [chartTheme, setChartTheme] = useState("gray");
  const [tool, setTool] = useState("cursor");
  const [overlayMode, setOverlayMode] = useState(true);
  const [magnetMode, setMagnetMode] = useState("weak");
  const [config, setConfig] = useState(DEFAULT_CONFIG);
  const [favorites, setFavorites] = useState(["trend", "hline", "liq", "channel", "rect", "fib", "long", "text"]);
  const [showFavBar, setShowFavBar] = useState(true);
  const [collapsedBar, setCollapsedBar] = useState(false);
  const [lockAll, setLockAll] = useState(false);
  const [hideAll, setHideAll] = useState(false);
  const [chartLocked, setChartLocked] = useState(false);
  const [replayCount, setReplayCount] = useState(null);
  const [statusFlash, setStatusFlash] = useState("");
  const [limitModalOpen, setLimitModalOpen] = useState(false);

  const [globalSettingsOpen, setGlobalSettingsOpen] = useState(false);
  const [shapeSettingsTarget, setShapeSettingsTarget] = useState(null);
  const [favPickerOpen, setFavPickerOpen] = useState(false);
  const [templateMenuOpen, setTemplateMenuOpen] = useState(false);
  const [savedDefaultTemplate, setSavedDefaultTemplate] = useState(null);

  const [drawingsBySymbol, setDrawingsBySymbol] = useState(INITIAL_DRAWINGS);
  const [undoStack, setUndoStack] = useState([]);
  const [redoStack, setRedoStack] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [draft, setDraft] = useState(null);
  const [hoverPt, setHoverPt] = useState(null);
  const [snapIndicator, setSnapIndicator] = useState(null);

  const [panX, setPanX] = useState(0);
  const [panY, setPanY] = useState(0);
  const [zoomX, setZoomX] = useState(1);
  const [zoomY, setZoomY] = useState(1);
  const dragOpRef = useRef(null);

  const [barPos, setBarPos] = useState({ x: 16, y: null });
  const barDragRef = useRef(null);

  const windowRef = useRef(null);
  const canvasRef = useRef(null);
  const wrapRef = useRef(null);
  const idSeqRef = useRef(100);

  const fullOhlc = useMemo(() => buildOhlc(symbol, tf), [symbol, tf]);
  const ohlc = useMemo(
    () => (replayCount !== null ? fullOhlc.slice(0, Math.max(8, replayCount)) : fullOhlc),
    [fullOhlc, replayCount]
  );

  const tfBucket = ["1m", "3m", "5m", "15m", "30m"].includes(tf) ? "low" : ["1h", "4h"].includes(tf) ? "mid" : "high";
  const allDrawings = drawingsBySymbol[symbol] || [];
  const visibleDrawings = useMemo(
    () => (hideAll ? [] : allDrawings.filter((d) => !d.vis || d.vis[tfBucket] !== false)),
    [allDrawings, hideAll, tfBucket]
  );
  const primarySelectedId = selectedIds[selectedIds.length - 1] || null;
  const selectedShape = useMemo(
    () => allDrawings.find((d) => d.id === primarySelectedId) || null,
    [allDrawings, primarySelectedId]
  );
  const totalCount = ARCHIVED_BASE_COUNT + allDrawings.length;
  const lastCandle = ohlc[ohlc.length - 1];

  const priceBounds = useMemo(() => {
    let min = Infinity;
    let max = -Infinity;
    fullOhlc.forEach((c) => {
      if (c.l < min) min = c.l;
      if (c.h > max) max = c.h;
    });
    const pad = (max - min) * 0.14;
    return { min: min - pad, max: max + pad };
  }, [fullOhlc]);

  const getPlotMetrics = useCallback(() => {
    const wrap = wrapRef.current;
    if (!wrap) return { w: 800, h: 410, plotW: 726, plotH: 384, axisW: 74, axisH: 26 };
    const rect = wrap.getBoundingClientRect();
    const w = Math.max(320, Math.floor(rect.width));
    const h = Math.max(260, Math.floor(rect.height));
    const axisW = 74;
    const axisH = 26;
    return { w, h, plotW: w - axisW, plotH: h - axisH, axisW, axisH };
  }, []);

  const worldToScreen = useCallback(
    (wx, wy, plotW, plotH) => ({
      sx: (wx * zoomX + panX) * plotW,
      sy: ((wy - 0.5) * zoomY + 0.5 + panY) * plotH
    }),
    [panX, panY, zoomX, zoomY]
  );

  const screenToWorld = useCallback(
    (sx, sy, plotW, plotH) => ({
      wx: (sx / plotW - panX) / zoomX,
      wy: (sy / plotH - 0.5 - panY) / zoomY + 0.5
    }),
    [panX, panY, zoomX, zoomY]
  );

  const snapPoint = useCallback(
    (wx, wy, plotW, plotH, forceMag, anchor, shiftKey, activeTool) => {
      let fx = wx;
      let fy = wy;
      let snapped = null;
      const magActive = magnetMode !== "off" || forceMag;
      const isStrong = magnetMode === "strong" || (magnetMode === "off" && forceMag);

      if (magActive) {
        const idx = Math.max(0, Math.min(ohlc.length - 1, Math.round(wx * (ohlc.length - 1))));
        const c = ohlc[idx];
        const span = priceBounds.max - priceBounds.min;
        const cands = [
          1 - (c.h - priceBounds.min) / span,
          1 - (c.l - priceBounds.min) / span,
          1 - (c.c - priceBounds.min) / span,
          1 - (c.o - priceBounds.min) / span
        ];
        const candX = (idx + 0.5) / ohlc.length;
        const { sx: cursorSx, sy: cursorSy } = worldToScreen(wx, wy, plotW, plotH);

        let bestD = isStrong ? Infinity : 28;
        cands.forEach((cy) => {
          const { sx, sy } = worldToScreen(candX, cy, plotW, plotH);
          const d = Math.hypot(sx - cursorSx, sy - cursorSy);
          if (d < bestD) {
            bestD = d;
            fx = candX;
            fy = cy;
            snapped = { sx, sy };
          }
        });
      }

      if (shiftKey && anchor && ["trend", "ray", "channel"].includes(activeTool)) {
        const aScr = worldToScreen(anchor.x1, anchor.y1, plotW, plotH);
        const curScr = worldToScreen(fx, fy, plotW, plotH);
        const dx = curScr.sx - aScr.sx;
        const dy = curScr.sy - aScr.sy;
        const len = Math.hypot(dx, dy);
        if (len > 4) {
          const angle = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * (Math.PI / 4);
          const nx = aScr.sx + Math.cos(angle) * len;
          const ny = aScr.sy + Math.sin(angle) * len;
          const back = screenToWorld(nx, ny, plotW, plotH);
          fx = back.wx;
          fy = back.wy;
          snapped = { sx: nx, sy: ny };
        }
      }

      return { wx: fx, wy: fy, snapped };
    },
    [magnetMode, ohlc, priceBounds, screenToWorld, worldToScreen]
  );

  const hitTestShapes = useCallback(
    (sx, sy, plotW, plotH) => {
      for (let i = visibleDrawings.length - 1; i >= 0; i--) {
        const d = visibleDrawings[i];
        const p1 = worldToScreen(d.x1, d.y1, plotW, plotH);
        const p2 = worldToScreen(d.x2, d.y2, plotW, plotH);

        if (!["hline", "vline", "text"].includes(d.type)) {
          if (Math.hypot(sx - p1.sx, sy - p1.sy) <= 10) return { shape: d, handle: "p1" };
          if (Math.hypot(sx - p2.sx, sy - p2.sy) <= 10) return { shape: d, handle: "p2" };
        }

        if (d.type === "hline" || d.type === "liq") {
          const startX = d.type === "liq" ? Math.min(p1.sx, p2.sx) : 0;
          const endX = d.type === "liq" ? Math.max(p1.sx, p2.sx) : plotW;
          if (sx >= startX - 6 && sx <= endX + 6 && Math.abs(sy - p1.sy) <= 8) return { shape: d, handle: "body" };
        } else if (d.type === "vline") {
          if (Math.abs(sx - p1.sx) <= 8) return { shape: d, handle: "body" };
        } else if (["rect", "circle", "fib", "long", "short", "measure"].includes(d.type)) {
          const minX = Math.min(p1.sx, p2.sx);
          const maxX = Math.max(p1.sx, p2.sx);
          const minY = Math.min(p1.sy, p2.sy);
          const maxY = Math.max(p1.sy, p2.sy);
          if (sx >= minX - 8 && sx <= maxX + 8 && sy >= minY - 12 && sy <= maxY + 12) return { shape: d, handle: "body" };
        } else if (d.type === "text") {
          if (sx >= p1.sx - 6 && sx <= p1.sx + 96 && sy >= p1.sy - 18 && sy <= p1.sy + 6) return { shape: d, handle: "body" };
        } else {
          if (distToSegment(sx, sy, p1.sx, p1.sy, p2.sx, p2.sy) <= 8) return { shape: d, handle: "body" };
          if (d.type === "channel" && distToSegment(sx, sy, p1.sx, p1.sy - 36, p2.sx, p2.sy - 36) <= 8) return { shape: d, handle: "body" };
        }
      }
      return null;
    },
    [visibleDrawings, worldToScreen]
  );

  const pushUndoSnapshot = useCallback((symbolKey, list) => {
    setUndoStack((prev) => [...prev.slice(-24), { symbol: symbolKey, list }]);
    setRedoStack([]);
  }, []);

  const handleUndo = useCallback(() => {
    setUndoStack((prev) => {
      if (prev.length === 0) return prev;
      const last = prev[prev.length - 1];
      setDrawingsBySymbol((db) => {
        setRedoStack((r) => [...r, { symbol: last.symbol, list: db[last.symbol] || [] }]);
        return { ...db, [last.symbol]: last.list };
      });
      return prev.slice(0, -1);
    });
  }, []);

  const handleRedo = useCallback(() => {
    setRedoStack((prev) => {
      if (prev.length === 0) return prev;
      const next = prev[prev.length - 1];
      setDrawingsBySymbol((db) => {
        setUndoStack((u) => [...u, { symbol: next.symbol, list: db[next.symbol] || [] }]);
        return { ...db, [next.symbol]: next.list };
      });
      return prev.slice(0, -1);
    });
  }, []);

  const handleDuplicateSelected = useCallback(() => {
    if (selectedIds.length === 0) return;
    if (!overlayMode && totalCount >= 30) {
      setLimitModalOpen(true);
      return;
    }
    const clones = allDrawings
      .filter((d) => selectedIds.includes(d.id))
      .map((d) => ({
        ...d,
        id: `dup_${idSeqRef.current++}`,
        x1: d.x1 + 0.03,
        y1: d.y1 + 0.03,
        x2: d.x2 + 0.03,
        y2: d.y2 + 0.03
      }));
    if (clones.length === 0) return;
    pushUndoSnapshot(symbol, allDrawings);
    setDrawingsBySymbol((prev) => ({ ...prev, [symbol]: [...(prev[symbol] || []), ...clones] }));
    setSelectedIds(clones.map((c) => c.id));
  }, [allDrawings, overlayMode, pushUndoSnapshot, selectedIds, symbol, totalCount]);

  const drawCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    const { w, h, plotW, plotH, axisW, axisH } = getPlotMetrics();
    if (!canvas) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
      canvas.width = w * dpr;
      canvas.height = h * dpr;
    }

    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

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

    const span = priceBounds.max - priceBounds.min;
    const priceToY = (p) => {
      const wy = (priceBounds.max - p) / span;
      return ((wy - 0.5) * zoomY + 0.5 + panY) * plotH;
    };
    const yToPrice = (sy) => {
      const wy = (sy / plotH - 0.5 - panY) / zoomY + 0.5;
      return priceBounds.max - wy * span;
    };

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

    const stepX = (plotW * zoomX) / fullOhlc.length;
    const candleW = Math.max(2.5, Math.min(13, stepX * 0.62));

    ohlc.forEach((c, idx) => {
      const { sx: x } = worldToScreen((idx + 0.5) / fullOhlc.length, 0.5, plotW, plotH);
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
      const p1 = worldToScreen(d.x1, d.y1, plotW, plotH);
      const p2 = worldToScreen(d.x2, d.y2, plotW, plotH);
      const x1 = p1.sx;
      const y1 = p1.sy;
      const x2 = p2.sx;
      const y2 = p2.sy;
      const isSelected = d.id && selectedIds.includes(d.id);
      const alpha = d.fillOpacity ?? config.fillOpacity;
      const col = d.color || (isGray ? "#18181b" : "#2962ff");

      ctx.save();
      ctx.strokeStyle = col;
      ctx.lineWidth = d.lineWidth || (isDraft ? 1.6 : 1.8);
      if (isDraft || d.lineStyle === "dash") ctx.setLineDash([6, 4]);
      else if (d.lineStyle === "dot") ctx.setLineDash([2, 3]);

      if (d.type === "hline" || d.type === "liq") {
        const startX = d.type === "liq" ? Math.min(x1, x2) : x1;
        const endX = d.type === "liq" && !d.extendRight ? Math.max(x1, x2) : plotW;
        ctx.beginPath();
        ctx.moveTo(startX, y1);
        ctx.lineTo(endX, y1);
        ctx.stroke();
        if (d.label) {
          ctx.font = `${d.bold === false ? "500" : "700"} ${d.fontSize || 11}px JetBrains Mono, monospace`;
          ctx.fillStyle = col;
          ctx.fillText(d.label, Math.max(8, endX - (d.label.length * 6.8 + 10)), y1 - 5);
        }
      } else if (d.type === "vline") {
        ctx.beginPath();
        ctx.moveTo(x1, 0);
        ctx.lineTo(x1, plotH);
        ctx.stroke();
      } else if (d.type === "ray") {
        const dx = x2 - x1;
        const dy = y2 - y1;
        const len = Math.hypot(dx, dy) || 1;
        const ex = x1 + (dx / len) * 2000;
        const ey = y1 + (dy / len) * 2000;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(ex, ey);
        ctx.stroke();
      } else if (d.type === "channel") {
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.moveTo(x1, y1 - 36);
        ctx.lineTo(x2, y2 - 36);
        ctx.stroke();
        ctx.fillStyle = `rgba(41, 98, 255, ${alpha * 0.5})`;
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
        ctx.fillStyle = col === "#ef4444" ? `rgba(239, 68, 68, ${alpha})` : `rgba(124, 92, 255, ${alpha})`;
        ctx.fillRect(rx, ry, rw, rh);
        ctx.strokeRect(rx, ry, rw, rh);
        if (d.showMidline !== false) {
          ctx.beginPath();
          ctx.moveTo(rx, ry + rh * 0.5);
          ctx.lineTo(rx + rw, ry + rh * 0.5);
          ctx.stroke();
        }
      } else if (d.type === "circle") {
        const cx = (x1 + x2) * 0.5;
        const cy = (y1 + y2) * 0.5;
        const rx = Math.max(6, Math.abs(x2 - x1) * 0.5);
        const ry = Math.max(6, Math.abs(y2 - y1) * 0.5);
        ctx.fillStyle = `rgba(41, 98, 255, ${alpha * 0.6})`;
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (d.type === "long" || d.type === "short") {
        const isLong = d.type === "long";
        const rx = Math.min(x1, x2);
        const rw = Math.max(48, Math.abs(x2 - x1));
        const slH = Math.max(16, Math.abs(y2 - y1));
        const rr = d.rrRatio || config.rrRatio || 2;
        const tpH = slH * rr;
        const tpY = isLong ? y1 - tpH : y1;
        const slY = isLong ? y1 : y1 - slH;
        ctx.fillStyle = "rgba(16, 185, 129, 0.22)";
        ctx.fillRect(rx, tpY, rw, tpH);
        ctx.fillStyle = "rgba(242, 54, 69, 0.22)";
        ctx.fillRect(rx, slY, rw, slH);
        ctx.strokeStyle = "#10b981";
        ctx.strokeRect(rx, tpY, rw, tpH);
        ctx.strokeStyle = "#ef4444";
        ctx.strokeRect(rx, slY, rw, slH);
        ctx.font = "700 10px JetBrains Mono, monospace";
        ctx.fillStyle = isGray ? "#064e3b" : "#6ee7b7";
        ctx.fillText(`R:R ${rr.toFixed(1)}`, rx + 6, isLong ? y1 - 6 : y1 + 14);
      } else if (d.type === "measure") {
        const rx = Math.min(x1, x2);
        const ry = Math.min(y1, y2);
        const rw = Math.abs(x2 - x1);
        const rh = Math.abs(y2 - y1);
        const pct = (((yToPrice(y2) - yToPrice(y1)) / Math.max(1, yToPrice(y1))) * 100).toFixed(2);
        ctx.fillStyle = "rgba(41, 98, 255, 0.16)";
        ctx.fillRect(rx, ry, rw, rh);
        ctx.strokeRect(rx, ry, rw, rh);
        ctx.font = "700 11px JetBrains Mono, monospace";
        ctx.fillStyle = isGray ? "#111827" : "#93c5fd";
        ctx.fillText(`${pct}%`, rx + 6, ry + 16);
      } else if (d.type === "fib") {
        const levels = d.fibExtra ? [0, 0.382, 0.5, 0.618, 0.786, 1] : [0, 0.382, 0.5, 0.618, 1];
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
        ctx.font = `${d.bold === false ? "500" : "700"} ${d.fontSize || 12}px Be Vietnam Pro, sans-serif`;
        ctx.fillStyle = col;
        ctx.fillText(d.label || "$$$ Liquidity", x1, y1);
      } else {
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
        if (d.label) {
          ctx.font = "600 11px Be Vietnam Pro, sans-serif";
          ctx.fillStyle = col;
          ctx.fillText(d.label, (x1 + x2) * 0.5, (y1 + y2) * 0.5 - 6);
        }
      }

      if (isDraft || isSelected) {
        ctx.setLineDash([]);
        ctx.fillStyle = "#ffffff";
        ctx.strokeStyle = "#2962ff";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x1, y1, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        if (!["hline", "vline", "text"].includes(d.type)) {
          ctx.beginPath();
          ctx.arc(x2, y2, 4.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    visibleDrawings.forEach((d) => renderShape(d, false));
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
    ctx.fillText("7%", 14, plotH - 12);
    ctx.font = "700 13px Be Vietnam Pro, sans-serif";
    ctx.fillText("TradingView", 40, plotH - 12);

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

    if (config.showPriceLabels) {
      ctx.fillStyle = isGray ? "#111216" : "#2962ff";
      ctx.fillRect(plotW + 2, livePriceY - 9, axisW - 6, 18);
      ctx.fillStyle = "#ffffff";
      ctx.font = "600 10px JetBrains Mono, monospace";
      ctx.fillText(lastCandle.c.toFixed(2), plotW + 7, livePriceY + 4);
    }

    if (hoverPt) {
      const hx = hoverPt.sx;
      const hy = hoverPt.sy;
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

        if (config.showPriceLabels) {
          const hp = yToPrice(hy).toFixed(2);
          ctx.fillStyle = "#2962ff";
          ctx.fillRect(plotW + 2, hy - 9, axisW - 6, 18);
          ctx.fillStyle = "#ffffff";
          ctx.fillText(hp, plotW + 7, hy + 4);
        }
      }
    }

    if (snapIndicator) {
      ctx.save();
      ctx.fillStyle = magnetMode === "strong" ? "#ff9800" : "#34d399";
      ctx.beginPath();
      ctx.arc(snapIndicator.sx, snapIndicator.sy, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }, [chartTheme, config.fillOpacity, config.rrRatio, config.showPriceLabels, draft, fullOhlc.length, getPlotMetrics, hoverPt, lastCandle.c, magnetMode, ohlc, panY, priceBounds, selectedIds, snapIndicator, visibleDrawings, worldToScreen, zoomX, zoomY]);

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
    const canvas = canvasRef.current;
    if (!canvas) return;
    function onWheelNative(e) {
      const shouldZoom = chartLocked || e.ctrlKey || e.altKey || e.metaKey;
      if (!shouldZoom) return;
      e.preventDefault();
      e.stopPropagation();
      const rect = canvas.getBoundingClientRect();
      const { plotW } = getPlotMetrics();
      const sx = Math.max(0, Math.min(plotW, e.clientX - rect.left));
      const normX = sx / plotW;
      const factor = e.deltaY < 0 ? 1.12 : 0.89;

      setZoomX((prevZoom) => {
        const nextZoom = Math.max(0.55, Math.min(3.5, +(prevZoom * factor).toFixed(4)));
        setPanX((prevPan) => {
          const worldXAtCursor = (normX - prevPan) / prevZoom;
          const nextPan = normX - worldXAtCursor * nextZoom;
          return Math.max(-2.2, Math.min(1.4, nextPan));
        });
        return nextZoom;
      });
    }
    canvas.addEventListener("wheel", onWheelNative, { passive: false });
    return () => canvas.removeEventListener("wheel", onWheelNative);
  }, [chartLocked, getPlotMetrics]);

  useEffect(() => {
    function onDocPointerDown(e) {
      if (windowRef.current && !windowRef.current.contains(e.target)) {
        setChartLocked(false);
        setFavPickerOpen(false);
        setTemplateMenuOpen(false);
      }
    }
    document.addEventListener("pointerdown", onDocPointerDown);
    return () => document.removeEventListener("pointerdown", onDocPointerDown);
  }, []);

  useEffect(() => {
    function onKeyDown(e) {
      if (!chartLocked) return;
      if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA")) return;

      if (e.key === "Escape") {
        e.preventDefault();
        if (shapeSettingsTarget) {
          setShapeSettingsTarget(null);
          return;
        }
        if (globalSettingsOpen) {
          setGlobalSettingsOpen(false);
          return;
        }
        if (draft) {
          setDraft(null);
          return;
        }
        if (selectedIds.length > 0) {
          setSelectedIds([]);
          return;
        }
        if (tool !== "cursor") {
          setTool("cursor");
          return;
        }
        setChartLocked(false);
        return;
      }

      const sc = config.shortcuts;
      if ((matchesShortcut(e, sc.deleteSelected) || e.key === "Backspace") && selectedIds.length > 0) {
        e.preventDefault();
        pushUndoSnapshot(symbol, allDrawings);
        setDrawingsBySymbol((prev) => ({
          ...prev,
          [symbol]: (prev[symbol] || []).filter((d) => !selectedIds.includes(d.id))
        }));
        setSelectedIds([]);
        return;
      }

      if (matchesShortcut(e, sc.duplicate)) {
        e.preventDefault();
        handleDuplicateSelected();
        return;
      }
      if (matchesShortcut(e, sc.toggleMode)) {
        e.preventDefault();
        setOverlayMode((p) => !p);
        return;
      }
      if (matchesShortcut(e, sc.undo)) {
        e.preventDefault();
        handleUndo();
        return;
      }
      if (matchesShortcut(e, sc.redo) || ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === "z")) {
        e.preventDefault();
        handleRedo();
        return;
      }
      if (matchesShortcut(e, sc.trend)) {
        e.preventDefault();
        setTool("trend");
      } else if (matchesShortcut(e, sc.hline)) {
        e.preventDefault();
        setTool("hline");
      } else if (matchesShortcut(e, sc.fib)) {
        e.preventDefault();
        setTool("fib");
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [allDrawings, chartLocked, config.shortcuts, draft, globalSettingsOpen, handleDuplicateSelected, handleRedo, handleUndo, pushUndoSnapshot, selectedIds, shapeSettingsTarget, symbol, tool]);

  useEffect(() => {
    function onMove(e) {
      if (!barDragRef.current || !wrapRef.current) return;
      const wrapRect = wrapRef.current.getBoundingClientRect();
      const dx = e.clientX - barDragRef.current.startX;
      const dy = e.clientY - barDragRef.current.startY;
      const nx = Math.max(8, Math.min(wrapRect.width - 320, barDragRef.current.origX + dx));
      const ny = Math.max(32, Math.min(wrapRect.height - 92, barDragRef.current.origY + dy));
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
    const curY = barPos.y !== null ? barPos.y : wrapRect.height - 112;
    barDragRef.current = { startX: e.clientX, startY: e.clientY, origX: barPos.x, origY: curY };
  }

  function handlePointerDown(e) {
    setChartLocked(true);
    setFavPickerOpen(false);
    setTemplateMenuOpen(false);
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const { plotW, plotH } = getPlotMetrics();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;

    if (sx > plotW && sy <= plotH) {
      e.currentTarget.setPointerCapture(e.pointerId);
      dragOpRef.current = { kind: "yScale", startY: e.clientY, origZoomY: zoomY };
      return;
    }
    if (sy > plotH && sx <= plotW) {
      e.currentTarget.setPointerCapture(e.pointerId);
      dragOpRef.current = { kind: "xScale", startX: e.clientX, origZoomX: zoomX };
      return;
    }

    if (tool === "eraser") {
      const hit = hitTestShapes(sx, sy, plotW, plotH);
      if (hit) {
        pushUndoSnapshot(symbol, allDrawings);
        setDrawingsBySymbol((prev) => ({
          ...prev,
          [symbol]: (prev[symbol] || []).filter((d) => d.id !== hit.shape.id)
        }));
        setSelectedIds((prev) => prev.filter((id) => id !== hit.shape.id));
      }
      return;
    }

    if (tool === "cursor" || e.button === 1) {
      if (e.button !== 1) {
        const hit = hitTestShapes(sx, sy, plotW, plotH);
        if (hit) {
          if (e.altKey) {
            setSelectedIds([hit.shape.id]);
            setShapeSettingsTarget(hit.shape);
            return;
          }
          if (e.ctrlKey || e.metaKey) {
            setSelectedIds((prev) =>
              prev.includes(hit.shape.id) ? prev.filter((id) => id !== hit.shape.id) : [...prev, hit.shape.id]
            );
            return;
          }
          setSelectedIds([hit.shape.id]);
          if (!lockAll && !hit.shape.locked) {
            e.currentTarget.setPointerCapture(e.pointerId);
            const wPt = screenToWorld(sx, sy, plotW, plotH);
            dragOpRef.current = {
              kind: hit.handle === "body" ? "moveShape" : "editHandle",
              handle: hit.handle,
              shapeId: hit.shape.id,
              origShape: { ...hit.shape },
              startWx: wPt.wx,
              startWy: wPt.wy,
              beforeList: allDrawings
            };
          }
          return;
        }
        setSelectedIds([]);
      }
      e.currentTarget.setPointerCapture(e.pointerId);
      dragOpRef.current = {
        kind: "pan",
        startX: e.clientX,
        startY: e.clientY,
        origPanX: panX,
        origPanY: panY
      };
      return;
    }

    if (!overlayMode && totalCount >= 30) {
      setLimitModalOpen(true);
      return;
    }

    const wRaw = screenToWorld(sx, sy, plotW, plotH);
    const snapped = snapPoint(wRaw.wx, wRaw.wy, plotW, plotH, e.ctrlKey || e.metaKey, null, e.shiftKey, tool);
    const newId = `u_${idSeqRef.current++}`;
    const baseStyle = {
      color: tool === "rect" ? "#ef4444" : tool === "liq" ? "#18181b" : config.color,
      lineWidth: config.lineWidth,
      lineStyle: config.lineStyle,
      fillOpacity: config.fillOpacity,
      rrRatio: config.rrRatio,
      showMidline: config.showMidline
    };

    if (["hline", "vline", "text"].includes(tool)) {
      pushUndoSnapshot(symbol, allDrawings);
      const created = {
        id: newId,
        type: tool,
        x1: snapped.wx,
        y1: snapped.wy,
        x2: 0.96,
        y2: snapped.wy,
        ...baseStyle,
        color: tool === "hline" ? "#ef4444" : tool === "text" ? "#18181b" : config.color,
        label: ""
      };
      setDrawingsBySymbol((prev) => ({ ...prev, [symbol]: [...(prev[symbol] || []), created] }));
      setSelectedIds([newId]);
      if (!config.stayInDrawingMode) setTool("cursor");
      return;
    }

    e.currentTarget.setPointerCapture(e.pointerId);
    setDraft({
      id: newId,
      type: tool,
      x1: snapped.wx,
      y1: snapped.wy,
      x2: snapped.wx,
      y2: snapped.wy,
      ...baseStyle,
      label: tool === "liq" ? "$$$" : ""
    });
  }

  function handlePointerMove(e) {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const { plotW, plotH } = getPlotMetrics();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;

    const op = dragOpRef.current;
    if (op) {
      if (op.kind === "pan") {
        setPanX(Math.max(-2.2, Math.min(1.4, op.origPanX + (e.clientX - op.startX) / plotW)));
        setPanY(Math.max(-0.9, Math.min(0.9, op.origPanY + (e.clientY - op.startY) / plotH)));
        return;
      }
      if (op.kind === "yScale") {
        const dy = e.clientY - op.startY;
        setZoomY(Math.max(0.45, Math.min(2.8, +(op.origZoomY * Math.exp(-dy * 0.006)).toFixed(3))));
        return;
      }
      if (op.kind === "xScale") {
        const dx = e.clientX - op.startX;
        setZoomX(Math.max(0.55, Math.min(3.5, +(op.origZoomX * Math.exp(dx * 0.005)).toFixed(3))));
        return;
      }
      if (op.kind === "moveShape") {
        const curW = screenToWorld(sx, sy, plotW, plotH);
        const dwx = curW.wx - op.startWx;
        const dwy = curW.wy - op.startWy;
        setDrawingsBySymbol((prev) => ({
          ...prev,
          [symbol]: (prev[symbol] || []).map((d) =>
            d.id === op.shapeId
              ? {
                  ...d,
                  x1: op.origShape.x1 + dwx,
                  y1: op.origShape.y1 + dwy,
                  x2: op.origShape.x2 + dwx,
                  y2: op.origShape.y2 + dwy
                }
              : d
          )
        }));
        return;
      }
      if (op.kind === "editHandle") {
        const curW = screenToWorld(sx, sy, plotW, plotH);
        const sn = snapPoint(curW.wx, curW.wy, plotW, plotH, e.ctrlKey || e.metaKey, null, e.shiftKey, op.origShape.type);
        setSnapIndicator(sn.snapped);
        setDrawingsBySymbol((prev) => ({
          ...prev,
          [symbol]: (prev[symbol] || []).map((d) =>
            d.id === op.shapeId
              ? op.handle === "p1"
                ? { ...d, x1: sn.wx, y1: sn.wy }
                : { ...d, x2: sn.wx, y2: sn.wy }
              : d
          )
        }));
        return;
      }
    }

    setHoverPt({ sx, sy });
    const wRaw = screenToWorld(sx, sy, plotW, plotH);
    const sn = snapPoint(wRaw.wx, wRaw.wy, plotW, plotH, e.ctrlKey || e.metaKey, draft, e.shiftKey, draft ? draft.type : tool);
    setSnapIndicator(tool !== "cursor" ? sn.snapped : null);

    if (draft) {
      setDraft((prev) => (prev ? { ...prev, x2: sn.wx, y2: sn.wy } : null));
    }
  }

  function handlePointerUp() {
    const op = dragOpRef.current;
    if (op) {
      if ((op.kind === "moveShape" || op.kind === "editHandle") && op.beforeList) {
        pushUndoSnapshot(symbol, op.beforeList);
      }
      dragOpRef.current = null;
      setSnapIndicator(null);
      return;
    }
    if (!draft) return;
    const { plotW, plotH } = getPlotMetrics();
    const p1 = worldToScreen(draft.x1, draft.y1, plotW, plotH);
    const p2 = worldToScreen(draft.x2, draft.y2, plotW, plotH);
    if (Math.hypot(p2.sx - p1.sx, p2.sy - p1.sy) > 8) {
      pushUndoSnapshot(symbol, allDrawings);
      setDrawingsBySymbol((prev) => ({ ...prev, [symbol]: [...(prev[symbol] || []), draft] }));
      setSelectedIds([draft.id]);
      if (!config.stayInDrawingMode) setTool("cursor");
    }
    setDraft(null);
    setSnapIndicator(null);
  }

  function handleDoubleClick(e) {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const { plotW, plotH } = getPlotMetrics();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    if (sx > plotW) {
      setZoomY(1);
      setPanY(0);
      return;
    }
    if (sy > plotH) {
      setZoomX(1);
      setPanX(0);
      return;
    }
    const hit = hitTestShapes(sx, sy, plotW, plotH);
    if (hit) {
      setSelectedIds([hit.shape.id]);
      setShapeSettingsTarget(hit.shape);
    }
  }

  function handleClear() {
    if (allDrawings.length === 0) return;
    pushUndoSnapshot(symbol, allDrawings);
    setDrawingsBySymbol((prev) => ({ ...prev, [symbol]: [] }));
    setSelectedIds([]);
  }

  function updateSelectedShape(patch) {
    if (!primarySelectedId) return;
    pushUndoSnapshot(symbol, allDrawings);
    setDrawingsBySymbol((prev) => ({
      ...prev,
      [symbol]: (prev[symbol] || []).map((d) => (selectedIds.includes(d.id) ? { ...d, ...patch } : d))
    }));
  }

  function commitShapeModal(updated) {
    pushUndoSnapshot(symbol, allDrawings);
    setDrawingsBySymbol((prev) => ({
      ...prev,
      [symbol]: (prev[symbol] || []).map((d) => (d.id === updated.id ? updated : d))
    }));
  }

  function handleExportJson() {
    const blob = new Blob([JSON.stringify(drawingsBySymbol, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "tv-drawings.json";
    a.click();
    setStatusFlash(lang === "vi" ? "Đã xuất JSON!" : "Exported JSON!");
    setTimeout(() => setStatusFlash(""), 1600);
  }

  function handleImportJson(file) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || "{}"));
        if (parsed && typeof parsed === "object") {
          setDrawingsBySymbol((prev) => ({ ...prev, ...parsed }));
          setStatusFlash(lang === "vi" ? "Đã nhập JSON!" : "Imported JSON!");
          setTimeout(() => setStatusFlash(""), 1600);
        }
      } catch {}
    };
    reader.readAsText(file);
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
    const off = (allDrawings.length * 0.07) % 0.36;
    const newId = `q_${idSeqRef.current++}`;
    pushUndoSnapshot(symbol, allDrawings);
    setDrawingsBySymbol((prev) => ({
      ...prev,
      [symbol]: [
        ...(prev[symbol] || []),
        { id: newId, type: "trend", x1: 0.18 + off * 0.5, y1: 0.68 - off * 0.4, x2: 0.68 + off * 0.4, y2: 0.3 + off * 0.3, color: config.color, lineWidth: config.lineWidth, lineStyle: config.lineStyle, label: "" }
      ]
    }));
  }

  const leftTools = [
    {
      id: "cursor",
      title: lang === "vi" ? "Con trỏ / Chọn & Kéo chart" : "Cursor / Select & Pan",
      svg: <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M12 2v20" /><path d="M2 12h20" /></svg>
    },
    ...ALL_TOOLS.slice(0, 7).map((item) => ({ id: item.id, title: item.title, svg: <ToolGlyph id={item.id} /> })),
    {
      id: "eraser",
      title: lang === "vi" ? "Tẩy nét vẽ" : "Eraser",
      svg: <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="m7 21-4.3-4.3c-1-1-1-2.5 0-3.4l9.6-9.6c1-1 2.5-1 3.4 0l5.6 5.6c1 1 1 2.5 0 3.4L13 21" /><path d="M22 21H7" /><path d="m5 11 9 9" /></svg>
    }
  ];

  const isBypassed = overlayMode && totalCount > 30;
  const toolName = tool === "cursor" ? (lang === "vi" ? "Con trỏ" : "Cursor") : tool.toUpperCase();

  return (
    <div ref={windowRef} className={`tv-window${chartLocked ? " locked" : ""}`}>
      <div className="tv-win-topbar">
        <div className="tv-top-group">
          <div className="tv-ticker-switch">
            {["MNQ1!", "BTCUSDT"].map((sym) => (
              <button
                key={sym}
                type="button"
                className={`tv-sym-btn${symbol === sym ? " active" : ""}`}
                onClick={() => {
                  setSymbol(sym);
                  setSelectedIds([]);
                  setReplayCount(null);
                }}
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
          <button
            type="button"
            className="tv-top-btn hide-sm"
            onClick={() => {
              if (replayCount === null) setReplayCount(22);
              else if (replayCount < fullOhlc.length) setReplayCount((p) => Math.min(fullOhlc.length, p + 5));
              else setReplayCount(null);
            }}
          >
            {replayCount !== null ? `Replay (${replayCount}/${fullOhlc.length})` : "Replay"}
          </button>
        </div>

        <div className="tv-top-group">
          <button
            type="button"
            className={`tv-lock-pill${chartLocked ? " active" : ""}`}
            onClick={() => setChartLocked((p) => !p)}
          >
            {chartLocked ? (lang === "vi" ? "🔒 Đang khóa Chart" : "🔒 Chart Locked") : (lang === "vi" ? "🔓 Khóa Zoom Chart" : "🔓 Lock Zoom")}
          </button>
          <span className={`sandbox-counter${isBypassed ? " bypassed" : !overlayMode && totalCount >= 30 ? " capped" : ""}`}>
            {overlayMode ? `${totalCount} / ∞${isBypassed ? ` · ${t.sbBypassed}` : ""}` : `${Math.min(30, totalCount)} / 30`}
          </span>
          <button type="button" className="sandbox-quick-btn" onClick={handleAddQuickLine}>
            +1 {t.sbQuickLine}
          </button>
          {!overlayMode && <span className="tv-upgrade-pill">Upgrade</span>}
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
            title={`Magnet: ${magnetMode}`}
            className={`tv-rail-btn${magnetMode === "weak" ? " magnet-weak" : magnetMode === "strong" ? " magnet-strong" : ""}`}
            onClick={() => setMagnetMode((p) => (p === "off" ? "weak" : p === "weak" ? "strong" : "off"))}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M5 5v7a7 7 0 0 0 14 0V5" /><path d="M5 5h4v7a3 3 0 0 0 6 0V5h4" /></svg>
          </button>
          <button
            type="button"
            title={lang === "vi" ? "Khóa tất cả hình vẽ" : "Lock all drawings"}
            className={`tv-rail-btn${lockAll ? " active" : ""}`}
            onClick={() => setLockAll((p) => !p)}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><rect width="14" height="10" x="5" y="11" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg>
          </button>
          <button
            type="button"
            title={lang === "vi" ? "Ẩn/Hiện tất cả hình vẽ" : "Hide/Show all drawings"}
            className={`tv-rail-btn${hideAll ? " active" : ""}`}
            onClick={() => setHideAll((p) => !p)}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" /><circle cx="12" cy="12" r="3" /></svg>
          </button>
          <button type="button" title="Trash" className="tv-rail-btn" onClick={handleClear}>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M3 6h18" /><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" /></svg>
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
            className={`tv-canvas${tool === "cursor" ? " pan" : tool === "eraser" ? " eraser" : " draw"}`}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onDoubleClick={handleDoubleClick}
            onPointerLeave={() => {
              setHoverPt(null);
              setSnapIndicator(null);
              if (draft || dragOpRef.current) handlePointerUp();
            }}
          />

          <div
            className="tvd-floating-cluster"
            style={{
              left: `${barPos.x}px`,
              ...(barPos.y !== null ? { top: `${barPos.y}px`, bottom: "auto" } : { bottom: "36px" })
            }}
          >
            <AnimatePresence>
              {selectedShape && (
                <motion.div
                  className="tvd-bar tvd-prop-bar"
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 4 }}
                  transition={{ duration: 0.14 }}
                >
                  <div className="tvd-rel-wrap">
                    <button
                      type="button"
                      className="tvd-prop-btn"
                      onClick={() => setTemplateMenuOpen((p) => !p)}
                    >
                      Template ▾
                    </button>
                    {templateMenuOpen && (
                      <div className="tvd-menu-pop">
                        <button
                          type="button"
                          onClick={() => {
                            setSavedDefaultTemplate({
                              color: selectedShape.color,
                              lineWidth: selectedShape.lineWidth,
                              lineStyle: selectedShape.lineStyle,
                              fillOpacity: selectedShape.fillOpacity
                            });
                            setTemplateMenuOpen(false);
                            setStatusFlash(lang === "vi" ? "Đã lưu Template!" : "Template saved!");
                            setTimeout(() => setStatusFlash(""), 1400);
                          }}
                        >
                          {lang === "vi" ? "Lưu làm mặc định" : "Save as Default"}
                        </button>
                        <button
                          type="button"
                          disabled={!savedDefaultTemplate}
                          onClick={() => {
                            if (savedDefaultTemplate) updateSelectedShape(savedDefaultTemplate);
                            setTemplateMenuOpen(false);
                          }}
                        >
                          {lang === "vi" ? "Áp dụng mặc định" : "Apply Default"}
                        </button>
                      </div>
                    )}
                  </div>
                  <span className="tvd-sep" />
                  <div className="tvd-color-row">
                    {PROP_COLORS.map((col) => (
                      <button
                        key={col}
                        type="button"
                        className={`tvd-swatch${selectedShape.color === col ? " active" : ""}`}
                        style={{ background: col }}
                        onClick={() => updateSelectedShape({ color: col })}
                      />
                    ))}
                  </div>
                  <span className="tvd-sep" />
                  <button
                    type="button"
                    className="tvd-prop-btn"
                    onClick={() => updateSelectedShape({ lineWidth: ((selectedShape.lineWidth || 2) % 4) + 1 })}
                  >
                    {selectedShape.lineWidth || 2}px
                  </button>
                  <button
                    type="button"
                    className="tvd-prop-btn"
                    onClick={() => {
                      const next = selectedShape.lineStyle === "solid" ? "dash" : selectedShape.lineStyle === "dash" ? "dot" : "solid";
                      updateSelectedShape({ lineStyle: next });
                    }}
                  >
                    {selectedShape.lineStyle === "dash" ? "╌╌" : selectedShape.lineStyle === "dot" ? "┄┄" : "━━"}
                  </button>
                  <button
                    type="button"
                    title={lang === "vi" ? "Cài đặt chi tiết hình" : "Shape Settings"}
                    className="tvd-btn"
                    onClick={() => setShapeSettingsTarget(selectedShape)}
                  >
                    ⚙
                  </button>
                  <button
                    type="button"
                    title="Duplicate (Ctrl+D)"
                    className="tvd-btn"
                    onClick={handleDuplicateSelected}
                  >
                    ⧉
                  </button>
                  <button
                    type="button"
                    title="Lock"
                    className={`tvd-btn${selectedShape.locked ? " active" : ""}`}
                    onClick={() => updateSelectedShape({ locked: !selectedShape.locked })}
                  >
                    {selectedShape.locked ? "🔒" : "🔓"}
                  </button>
                  <button
                    type="button"
                    title="Delete (Del)"
                    className="tvd-btn danger"
                    onClick={() => {
                      pushUndoSnapshot(symbol, allDrawings);
                      setDrawingsBySymbol((prev) => ({
                        ...prev,
                        [symbol]: (prev[symbol] || []).filter((d) => !selectedIds.includes(d.id))
                      }));
                      setSelectedIds([]);
                    }}
                  >
                    ×
                  </button>
                </motion.div>
              )}
            </AnimatePresence>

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
                className={`tvd-mode-btn${overlayMode ? " overlay" : " tv"}`}
                onClick={() => {
                  setOverlayMode((prev) => !prev);
                  setLimitModalOpen(false);
                }}
              >
                {overlayMode ? "Overlay" : "TV"}
              </button>

              {!collapsedBar && (
                <>
                  <span className="tvd-sep" />
                  <button
                    type="button"
                    title={`Magnet: ${magnetMode}`}
                    className={`tvd-btn${magnetMode === "weak" ? " active" : magnetMode === "strong" ? " mag-strong" : ""}`}
                    onClick={() => setMagnetMode((p) => (p === "off" ? "weak" : p === "weak" ? "strong" : "off"))}
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round"><path d="M5 5v7a7 7 0 0 0 14 0V5" /><path d="M5 5h4v7a3 3 0 0 0 6 0V5h4" /></svg>
                  </button>
                  <button
                    type="button"
                    title="Stay in drawing mode"
                    className={`tvd-btn${config.stayInDrawingMode ? " active" : ""}`}
                    onClick={() => setConfig((p) => ({ ...p, stayInDrawingMode: !p.stayInDrawingMode }))}
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round"><path d="M18.178 8c5.096 0 5.096 8 0 8-5.095 0-7.133-8-12.739-8-4.585 0-4.585 8 0 8 5.606 0 7.644-8 12.74-8z" /></svg>
                  </button>
                  <span className="tvd-sep" />
                  <button type="button" title="Undo (Ctrl+Z)" className="tvd-btn" onClick={handleUndo} disabled={undoStack.length === 0}>
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M3 7v6h6" /><path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13" /></svg>
                  </button>
                  <button type="button" title="Redo (Ctrl+Y)" className="tvd-btn" onClick={handleRedo} disabled={redoStack.length === 0}>
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M21 7v6h-6" /><path d="M3 17a9 9 0 0 1 15-6.7L21 13" /></svg>
                  </button>
                  <button type="button" title="Clear drawings" className="tvd-btn danger" onClick={handleClear}>
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M3 6h18" /><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" /></svg>
                  </button>
                  <span className="tvd-sep" />
                  <button type="button" title="Favorites Bar" className={`tvd-btn${showFavBar ? " star-on" : ""}`} onClick={() => setShowFavBar((p) => !p)}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill={showFavBar ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.9"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" /></svg>
                  </button>
                  <button type="button" title="Snapshot" className="tvd-btn" onClick={handleSnapshot}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9"><path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z" /><circle cx="12" cy="13" r="3" /></svg>
                  </button>
                  <button
                    type="button"
                    title="NoLineLimit Settings"
                    className={`tvd-btn${globalSettingsOpen ? " active" : ""}`}
                    onClick={() => setGlobalSettingsOpen(true)}
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9"><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" /></svg>
                  </button>
                </>
              )}

              <button type="button" title={collapsedBar ? "Expand" : "Minimize"} className="tvd-btn" onClick={() => setCollapsedBar((p) => !p)}>
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2"><line x1="5" y1="12" x2="19" y2="12" /></svg>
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
                  {favorites.map((fid) => {
                    const meta = ALL_TOOLS.find((x) => x.id === fid);
                    if (!meta) return null;
                    return (
                      <button
                        key={fid}
                        type="button"
                        title={meta.title}
                        className={`tvd-btn${tool === fid ? " active" : ""}`}
                        onClick={() => setTool(fid)}
                      >
                        <ToolGlyph id={fid} />
                      </button>
                    );
                  })}
                  <span className="tvd-sep" />
                  <div className="tvd-rel-wrap">
                    <button
                      type="button"
                      className={`tvd-btn tvd-plus${favPickerOpen ? " active" : ""}`}
                      title={lang === "vi" ? "Thêm/bớt công cụ yêu thích" : "Edit Favorites"}
                      onClick={() => setFavPickerOpen((p) => !p)}
                    >
                      +
                    </button>
                    {favPickerOpen && (
                      <div className="tvd-fav-picker">
                        {ALL_TOOLS.map((item) => (
                          <label key={item.id} className="tvd-fav-pick-item">
                            <input
                              type="checkbox"
                              checked={favorites.includes(item.id)}
                              onChange={(e) => {
                                setFavorites((prev) =>
                                  e.target.checked ? [...prev, item.id] : prev.filter((x) => x !== item.id)
                                );
                              }}
                            />
                            <ToolGlyph id={item.id} />
                            <span>{item.title}</span>
                          </label>
                        ))}
                      </div>
                    )}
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
                setZoomX(r === "1D" ? 1.65 : r === "5D" ? 1.3 : r === "All" ? 0.8 : 1);
                setPanX(0);
              }}
            >
              {r}
            </button>
          ))}
          <button
            type="button"
            className="tv-range-btn"
            onClick={() => {
              setZoomX(1);
              setZoomY(1);
              setPanX(0);
              setPanY(0);
            }}
          >
            Auto
          </button>
        </div>
        <div className="tv-bottom-meta">
          <span>{t.sbHint}</span>
          <span className="hide-sm">17:59:57 UTC-5 · ETH · TRD</span>
        </div>
      </div>

      <AnimatePresence>
        {globalSettingsOpen && (
          <GlobalSettingsModal
            lang={lang}
            config={config}
            setConfig={setConfig}
            chartTheme={chartTheme}
            setChartTheme={setChartTheme}
            onExportJson={handleExportJson}
            onImportJson={handleImportJson}
            onClearTicker={handleClear}
            onResetDefaults={() => setConfig(DEFAULT_CONFIG)}
            onClose={() => setGlobalSettingsOpen(false)}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {shapeSettingsTarget && (
          <ShapeSettingsModal
            lang={lang}
            shape={shapeSettingsTarget}
            priceBounds={priceBounds}
            candleCount={fullOhlc.length}
            onCommit={commitShapeModal}
            onClose={() => setShapeSettingsTarget(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
