function mapTvControl(el, clientX) {
  if (!el.closest('[data-name="menu-inner"], [role="menu"]')) {
    if (el.closest('[data-name="arrow"], [data-role="arrow"], [class*="arrow" i], [class*="Arrow"]')) return null;
  }
  if (el.closest('[data-name="menu-inner"], [role="menu"]') && el.closest('[class*="favorite" i], [class*="star" i]')) {
    if (typeof syncTvFavorites === "function") {
      setTimeout(() => {
        if (syncTvFavorites() && typeof refreshFavBar === "function") refreshFavBar();
      }, 180);
    }
    return null;
  }

  const btn = el.closest('button, [role="button"], [role="menuitem"]') || el.closest('[data-name]');
  if (!btn) return null;

  const leftToolbar = btn.closest('[data-name="left-toolbar"], .layout__area--left, [class*="drawingToolbar"]');
  const inLeftToolbar = leftToolbar !== null;
  const inPopupOrFav = btn.closest('[class*="floating-toolbar" i], [class*="favorite" i], [data-name="favorite-drawings-toolbar"], [data-name="menu-inner"], [role="menu"], [class*="menuWrap"]') !== null;
  if (!inLeftToolbar && !inPopupOrFav) return null;

  if (inLeftToolbar && typeof clientX === "number") {
    const r = btn.getBoundingClientRect();
    if (r.width <= 18 || (r.width > 20 && clientX >= r.right - 12)) return null;
    const ltRect = leftToolbar.getBoundingClientRect();
    if (clientX >= ltRect.right - 10) return null;
  }

  const attrs = [
    btn.getAttribute("data-name") || "",
    btn.getAttribute("aria-label") || "",
    btn.getAttribute("data-tooltip") || "",
    btn.getAttribute("title") || "",
    btn.textContent || "",
  ]
    .join(" ")
    .toLowerCase()
    .replace(/[_-]+/g, " ");

  if (attrs.includes("stay-in-drawing") || attrs.includes("stay in drawing")) return { action: "stay" };
  if (attrs.includes("strong-magnet") || attrs.includes("strong magnet")) return { action: "magnetStrong" };
  if (attrs.includes("weak-magnet") || attrs.includes("weak magnet")) return { action: "magnetWeak" };
  if (attrs.includes("magnet")) return { action: "magnet" };
  if (attrs.includes("lock-all") || attrs.includes("lock all drawing") || attrs.includes("lock drawings")) return { action: "lockAll" };
  if (attrs.includes("hide-all") || attrs.includes("hide all drawing")) return { action: "hideAll" };
  if (attrs.includes("remove-all") || attrs.includes("remove drawings") || attrs.includes("remove all drawing")) return { action: "clearAll" };

  if (attrs.includes("cursor") || attrs.includes("crosshair") || attrs.includes("dot")) return { tool: "cursor", passThrough: true };
  if (attrs.includes("eraser")) return { tool: "eraser" };

  if (attrs.includes("info-line") || attrs.includes("info line")) return { tool: "infoline" };
  if (attrs.includes("trend-angle") || attrs.includes("trend angle")) return { tool: "trendangle" };
  if (attrs.includes("horizontal ray") || attrs.includes("horzray") || attrs.includes("horz ray")) return { tool: "hray" };
  if (attrs.includes("horizontal line") || attrs.includes("horzline") || attrs.includes("horz line")) return { tool: "hline" };
  if (attrs.includes("vertical line") || attrs.includes("vertline") || attrs.includes("vert line")) return { tool: "vline" };
  if (attrs.includes("cross-line") || attrs.includes("crossline") || attrs.includes("cross line")) return { tool: "cross" };
  if (attrs.includes("extended")) return { tool: "ext" };
  if (attrs.includes("ray")) return { tool: "ray" };
  if (attrs.includes("trendline") || attrs.includes("trend-line") || attrs.includes("trend line")) return { tool: "trend" };

  if (attrs.includes("flat top") || attrs.includes("flat-top") || attrs.includes("flatbottom")) return { tool: "flatchannel" };
  if (attrs.includes("disjoint")) return { tool: "disjointchannel" };
  if (attrs.includes("regression")) return { tool: "regression" };
  if (attrs.includes("parallel-channel") || attrs.includes("parallel channel")) return { tool: "channel" };
  if (attrs.includes("modified schiff") || attrs.includes("modified-schiff") || attrs.includes("schiffpitchfork2")) return { tool: "modschiff" };
  if (attrs.includes("inside pitchfork") || attrs.includes("inside-pitchfork")) return { tool: "inside" };
  if (attrs.includes("schiff")) return { tool: "schiff" };
  if (attrs.includes("pitchfork")) return { tool: "pitchfork" };

  if (attrs.includes("trend based fib time") || attrs.includes("fibtimeext")) return { tool: "fibtimeext" };
  if (attrs.includes("fib spiral") || attrs.includes("fibspiral")) return { tool: "fibspiral" };
  if (attrs.includes("fib wedge") || attrs.includes("fibwedge")) return { tool: "fibwedge" };
  if (attrs.includes("fib extension") || attrs.includes("fibextension")) return { tool: "fibext" };
  if (attrs.includes("fib channel") || attrs.includes("fibchannel")) return { tool: "fibchannel" };
  if (attrs.includes("fib speed resistance fan") || attrs.includes("fibspeedresistancefan")) return { tool: "fibfan" };
  if (attrs.includes("fib speed resistance arcs") || attrs.includes("fibspeedresistancearcs")) return { tool: "fibarcs" };
  if (attrs.includes("fib circles") || attrs.includes("fibcircles")) return { tool: "fibcircles" };
  if (attrs.includes("pitchfan")) return { tool: "pitchfan" };
  if (attrs.includes("fib time")) return { tool: "fibtime" };
  if (attrs.includes("fib")) return { tool: "fibo" };
  if (attrs.includes("gann fan")) return { tool: "gannfan" };
  if (attrs.includes("gann square fixed") || attrs.includes("gannfixed")) return { tool: "gannfixed" };
  if (attrs.includes("ganncomplex") || attrs.includes("gann square")) return { tool: "gannsquare" };
  if (attrs.includes("gann")) return { tool: "gannbox" };

  if (attrs.includes("time cycles") || attrs.includes("timecycles")) return { tool: "timecycles" };
  if (attrs.includes("sine")) return { tool: "sineline" };
  if (attrs.includes("cyclic")) return { tool: "cyclic" };
  if (attrs.includes("xabcd") || attrs.includes("5pointspattern")) return { tool: "xabcd" };
  if (attrs.includes("cypher")) return { tool: "cypher" };
  if (attrs.includes("abcd")) return { tool: "abcd" };
  if (attrs.includes("head and shoulders")) return { tool: "headshoulders" };
  if (attrs.includes("three drives") || attrs.includes("three drivers")) return { tool: "threedrives" };
  if (attrs.includes("elliott impulse")) return { tool: "elliott12345" };
  if (attrs.includes("elliott correction")) return { tool: "elliottabc" };
  if (attrs.includes("elliott triangle")) return { tool: "elliottabcde" };
  if (attrs.includes("elliott double")) return { tool: "elliottwxy" };
  if (attrs.includes("elliott triple")) return { tool: "elliottwxyxz" };
  if (attrs.includes("sector")) return { tool: "sector" };
  if (attrs.includes("anchored vwap")) return { tool: "anchoredvwap" };
  if (attrs.includes("bars pattern")) return { tool: "barspattern" };
  if (attrs.includes("ghost feed")) return { tool: "ghostfeed" };
  if (attrs.includes("position forecast") || attrs.includes("forecast")) return { tool: "forecast" };
  if (attrs.includes("fixed range volume")) return { tool: "frvp" };
  if (attrs.includes("anchored volume")) return { tool: "anchoredvp" };

  if (attrs.includes("long-position") || attrs.includes("long position") || attrs.includes("risk-reward-long")) return { tool: "long" };
  if (attrs.includes("short-position") || attrs.includes("short position") || attrs.includes("risk-reward-short")) return { tool: "short" };
  if (attrs.includes("date and price") || attrs.includes("date-and-price")) return { tool: "datepricerange" };
  if (attrs.includes("date-range") || attrs.includes("date range")) return { tool: "daterange" };
  if (attrs.includes("price-range") || attrs.includes("price range") || attrs.includes("measure")) return { tool: "measure" };

  if (attrs.includes("highlighter")) return { tool: "highlighter" };
  if (attrs.includes("brush")) return { tool: "brush" };
  if (attrs.includes("arrow mark up") || attrs.includes("arrow-mark-up")) return { tool: "arrowup" };
  if (attrs.includes("arrow mark down") || attrs.includes("arrow-mark-down")) return { tool: "arrowdown" };
  if (attrs.includes("arrow")) return { tool: "arrow" };
  if (attrs.includes("triangle")) return { tool: "triangle" };
  if (attrs.includes("circle")) return { tool: "circle" };
  if (attrs.includes("ellipse")) return { tool: "ellipse" };
  if (attrs.includes("rectangle") || attrs.includes("rect")) return { tool: "box" };
  if (attrs.includes("path") || attrs.includes("polyline") || attrs.includes("curve") || attrs.includes("arc")) return { tool: "path" };

  if (attrs.includes("price-label") || attrs.includes("price label")) return { tool: "pricelabel" };
  if (attrs.includes("price-note") || attrs.includes("price note")) return { tool: "pricenote" };
  if (attrs.includes("text-note") || attrs.includes("text note")) return { tool: "textnote" };
  if (attrs.includes("signpost")) return { tool: "signpost" };
  if (attrs.includes("flag-mark") || attrs.includes("flag mark") || attrs.includes("flag")) return { tool: "flag" };
  if (attrs.includes("comment")) return { tool: "comment" };
  if (attrs.includes("callout")) return { tool: "callout" };
  if (attrs.includes("table")) return { tool: "table" };
  if (attrs.includes("note")) return { tool: "note" };
  if (attrs.includes("text")) return { tool: "text" };

  return null;
}

function handleTvToolbarEvent(e) {
  if (state.nativeTvMode || isUiTarget(e.target)) return;
  const mapped = mapTvControl(e.target, e.clientX);
  if (!mapped) return;

  if (mapped.tool && mapped.passThrough) {
    if (e.type === "click") selectTool(mapped.tool);
    return;
  }

  e.stopImmediatePropagation();
  e.preventDefault();

  const inMenu = e.target.closest('[data-name="menu-inner"], [role="menu"]') !== null;

  if (e.type !== "click" && (inMenu || e.type !== "pointerdown")) return;
  if (inMenu && e.type !== "click") return;

  if (mapped.action === "stay") {
    if (e.type === "pointerdown") {
      state.config.stayInDrawingMode = !state.config.stayInDrawingMode;
      saveConfig();
      refreshStatus();
      nllLog(`Stay in drawing mode: ${state.config.stayInDrawingMode ? "on" : "off"}`);
    }
    return;
  }
  if (mapped.action === "magnetWeak") {
    if (e.type === "click" || e.type === "pointerdown") {
      state.magnet = true;
      state.magnetMode = "weak";
      refreshStatus();
      nllLog("Magnet: weak");
    }
    return;
  }
  if (mapped.action === "magnetStrong") {
    if (e.type === "click" || e.type === "pointerdown") {
      state.magnet = true;
      state.magnetMode = "strong";
      refreshStatus();
      nllLog("Magnet: strong");
    }
    return;
  }
  if (mapped.action === "magnet") {
    if (e.type === "pointerdown") {
      state.magnet = !state.magnet;
      if (!state.magnetMode) state.magnetMode = "weak";
      refreshStatus();
      nllLog(`Magnet: ${state.magnet ? state.magnetMode : "off"}`);
    }
    return;
  }
  if (mapped.action === "lockAll") {
    if (e.type === "pointerdown") {
      state.config.lockAll = !state.config.lockAll;
      saveConfig();
      refreshStatus();
      nllLog(`Lock all: ${state.config.lockAll ? "on" : "off"}`);
    }
    return;
  }
  if (mapped.action === "hideAll") {
    if (e.type === "pointerdown") {
      state.drawingsHidden = !state.drawingsHidden;
      refreshStatus();
    }
    return;
  }
  if (mapped.action === "clearAll") {
    if (e.type === "click") {
      if (confirm(`Remove all overlay drawings on ${state.ticker}?`)) {
        state.db[state.ticker] = [];
        state.selectedId = null;
        saveDb();
        refreshStatus();
        refreshPropBar();
        nllLog("Deleted 1 shape(s)");
      }
    }
    return;
  }
  if (mapped.tool) {
    const menu = e.target.closest('[data-name="menu-inner"], [role="menu"]');
    if (menu) {
      document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    }
    selectTool(mapped.tool);
  }
}

for (const evtName of ["pointerdown", "mousedown", "pointerup", "mouseup", "click"]) {
  window.addEventListener(evtName, handleTvToolbarEvent, true);
}

function selectTool(id) {
  if (state.tool !== id) nllLog(`Tool: ${id}`);
  state.tool = id;
  state.pathDraft = null;
  state.draft = null;
  state.drag = null;
  overlay.style.pointerEvents = id === "cursor" ? "none" : "auto";
  overlay.style.cursor = id === "cursor" ? "default" : id === "eraser" ? "not-allowed" : "crosshair";
  refreshStatus();
  if (typeof refreshFavBar === "function") refreshFavBar();
}

function refreshStatus() {
  const toolLabel = state.nativeTvMode ? "TradingView" : trTool(state.tool);
  const count = getShapes().length;
  const activeCol = state.nativeTvMode ? "#ff9800" : state.tool === "cursor" ? "#e0e3eb" : "#5b9cf6";
  pillText.innerHTML = `<span style="color:${activeCol}">${toolLabel}</span> <span class="tvd-pill-sub">(${count})</span>`;
  pillText.title = `${state.ticker} · ${count} drawings`;
  modeSwitchBtn.textContent = state.nativeTvMode ? "TV" : "Overlay";
  modeSwitchBtn.style.background = state.nativeTvMode ? "rgba(255, 152, 0, 0.18)" : "rgba(41, 98, 255, 0.2)";
  modeSwitchBtn.style.color = state.nativeTvMode ? "#ff9800" : "#6897ff";
  pillMagBtn.classList.toggle("active", !!state.magnet);
  pillMagBtn.style.color = !state.magnet ? "#8a8f9b" : state.magnetMode === "strong" ? "#ff9800" : "#6897ff";
  pillMagBtn.style.background = !state.magnet ? "transparent" : state.magnetMode === "strong" ? "rgba(255, 152, 0, 0.18)" : "rgba(41, 98, 255, 0.2)";
  pillMagBtn.title = !state.magnet ? "Magnet: Off" : state.magnetMode === "strong" ? "Magnet: Strong" : "Magnet: Weak";
  stayToggleBtn.textContent = tr("stayBadge");
  stayToggleBtn.title = tr("stayMode");
  stayToggleBtn.style.background = state.config.stayInDrawingMode ? "rgba(41, 98, 255, 0.2)" : "transparent";
  stayToggleBtn.style.color = state.config.stayInDrawingMode ? "#6897ff" : "#8a8f9b";
}

function refreshPropBar() {
  const s = getSelectedShape();
  if (!s || !state.visible) {
    propBar.style.display = "none";
    return;
  }
  propBar.style.display = "flex";
  propColorSwatch.style.background = s.color || state.config.color;
  const hasFill = ["box", "circle", "ellipse", "triangle", "sector", "channel", "flatchannel", "disjointchannel", "regression", "fibo", "fibext", "fibchannel", "fibfan", "fibwedge", "gannbox", "pitchfork", "schiff", "modschiff", "inside", "xabcd", "cypher", "headshoulders", "threedrives", "long", "short", "text", "textnote", "pricenote", "note", "table", "callout", "comment", "pricelabel", "signpost"].includes(s.tool);
  propFillBtn.style.display = hasFill ? "inline-flex" : "none";
  propFillSwatch.style.background = s.fillColor || s.color || state.config.fillColor;
  propTextSwatch.style.background = s.textColor || "#d1d4dc";
  propWidthBtn.textContent = `— ${s.lineWidth || 2}px`;
  const st = s.lineStyle || "solid";
  propStyleBtn.textContent = st === "solid" ? "━━" : st === "dash" ? "╌╌" : "┄┄";
  propLockBtn.classList.toggle("active", !!s.locked);
}

function localXY(e) {
  return { x: e.clientX - chartRect.left, y: e.clientY - chartRect.top };
}

function clampToChart(x, y) {
  const w = chartRect.width || 1;
  const h = chartRect.height || 1;
  return {
    x: Math.max(0, Math.min(w, x)),
    y: Math.max(0, Math.min(h, y)),
  };
}

const TOOL_POINT_COUNTS = {
  channel: 3, flatchannel: 3, disjointchannel: 3, fibchannel: 3, fibtimeext: 3, fibwedge: 3,
  pitchfork: 3, schiff: 3, modschiff: 3, inside: 3, pitchfan: 3, fibext: 3, triangle: 3,
  sector: 3,
  abcd: 4, elliottabc: 4, elliottwxy: 4,
  xabcd: 5, cypher: 5,
  elliott12345: 6, elliottabcde: 6, elliottwxyxz: 6,
  headshoulders: 7, threedrives: 7,
};

function applyMagnet(x, y, forceMagnet) {
  if (!state.magnet && !forceMagnet) return { x, y, snapped: false };
  const isStrong = (state.magnet && state.magnetMode === "strong") || (!state.magnet && forceMagnet);
  let bestX = x;
  let bestY = y;
  let snapped = false;
  const ohlc = magnetPoint(x, y);
  if (ohlc) {
    const d = Math.hypot(ohlc.x - x, ohlc.y - y);
    if (isStrong || d <= 115) {
      bestX = ohlc.x;
      bestY = ohlc.y;
      snapped = true;
    }
  }
  let bestPtDist = isStrong ? 28 : 26;
  for (const s of getShapes()) {
    if (state.drag && s === state.drag.shape) continue;
    for (const p of s.pts) {
      const sp = toScreenPt(p);
      const d = Math.hypot(sp.x - x, sp.y - y);
      if (d < bestPtDist) {
        bestPtDist = d;
        bestX = sp.x;
        bestY = sp.y;
        snapped = true;
      }
    }
  }
  return { x: bestX, y: bestY, snapped };
}

function snapXToCandle(x) {
  const tv = tvChart();
  if (!tv) return x;
  const idx = Math.round(tv.ts.coordinateToFloatIndex(x));
  const bx = tv.ts.indexToCoordinate(idx);
  return Number.isFinite(bx) ? bx : x;
}

function snapSignpostToCandle(sx, sy) {
  const tv = tvChart();
  if (!tv) return { x: sx, y: sy, snapped: false };
  try {
    const bars = tv.series.bars();
    let idx = Math.round(tv.ts.coordinateToFloatIndex(sx));
    let bar = bars.valueAt(idx);
    if (!bar) {
      const firstIdx = typeof bars.firstIndex === "function" ? bars.firstIndex() : null;
      const lastIdx = typeof bars.lastIndex === "function" ? bars.lastIndex() : null;
      if (firstIdx != null && idx < firstIdx) idx = firstIdx;
      else if (lastIdx != null && idx > lastIdx) idx = lastIdx;
      bar = bars.valueAt(idx);
    }
    if (!bar) return { x: snapXToCandle(sx), y: sy, snapped: false };
    const bx = tv.ts.indexToCoordinate(idx);
    const ys = [bar[1], bar[2], bar[3], bar[4]]
      .map((p) => tv.ps.priceToCoordinate(p, tv.fv))
      .filter((v) => Number.isFinite(v));
    if (!Number.isFinite(bx) || !ys.length) return { x: snapXToCandle(sx), y: sy, snapped: false };
    const yHigh = Math.min(...ys);
    return { x: bx, y: yHigh, snapped: true };
  } catch {
    return { x: snapXToCandle(sx), y: sy, snapped: false };
  }
}

function applyShiftSnap(anchor, x, y, shiftKey, tool) {
  if (!shiftKey || !["trend", "ray", "ext", "arrow", "infoline", "trendangle", "channel", "flatchannel", "disjointchannel", "fibchannel"].includes(tool)) return { x, y };
  const dx = x - anchor.x;
  const dy = y - anchor.y;
  const len = Math.hypot(dx, dy);
  if (len < 2) return { x, y };
  const ang = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * (Math.PI / 4);
  if (Math.abs(Math.sin(ang)) < 0.01) return { x: snapXToCandle(x), y: anchor.y };
  if (Math.abs(Math.cos(ang)) < 0.01) return { x: anchor.x, y };
  const sx = snapXToCandle(x);
  return { x: sx, y: anchor.y + Math.sign(dy || 1) * Math.abs(sx - anchor.x) };
}

function isChartAreaTarget(target) {
  if (!target || isUiTarget(target)) return false;
  if (
    target.closest(
      '[data-name="left-toolbar"], .layout__area--left, .layout__area--right, .layout__area--top, .layout__area--bottom, [data-name="menu-inner"], [role="menu"], [role="dialog"], [class*="floating-toolbar"], [class*="menuWrap"], [class*="popup"], [class*="toast"], [data-name="legend"]'
    )
  ) {
    return false;
  }
  return true;
}
function isUiTarget(target) {
  if (target && target.closest && target.closest(".tvd-inline-ta")) return true;
  return (
    statusPill.contains(target) ||
    propBar.contains(target) ||
    popover.contains(target) ||
    modalBackdrop.contains(target)
  );
}

overlay.addEventListener("contextmenu", (e) => {
  if (state.tool !== "cursor") {
    e.preventDefault();
    e.stopPropagation();
    if (state.draft) {
      const arr = getShapes();
      const idx = arr.indexOf(state.draft.shape);
      if (idx !== -1) arr.splice(idx, 1);
    }
    selectTool("cursor");
  }
});

overlay.addEventListener("mousedown", (e) => {
  if (e.button === 2 && state.tool !== "cursor") {
    e.preventDefault();
    e.stopPropagation();
    if (state.draft) {
      const arr = getShapes();
      const idx = arr.indexOf(state.draft.shape);
      if (idx !== -1) arr.splice(idx, 1);
    }
    selectTool("cursor");
    return;
  }
  if (e.button !== 0) return;
  closePopover();
  const { x: rawX, y: rawY } = localXY(e);
  const { x, y } = applyMagnet(rawX, rawY, e.ctrlKey || e.metaKey);
  const shapes = getShapes();

  if (state.tool === "eraser") {
    for (let i = shapes.length - 1; i >= 0; i--) {
      if (hitTest(shapes[i], x, y)) {
        pushHistory();
        const removedId = shapes[i].id;
        shapes.splice(i, 1);
        if (state.selectedId === removedId) state.selectedId = null;
        saveDb();
        refreshStatus();
        refreshPropBar();
        nllLog("Deleted 1 shape(s)");
        break;
      }
    }
    return;
  }

  if (state.tool === "path" || state.tool === "pattern" || state.tool === "ghostfeed") {
    if (!state.pathDraft) {
      pushHistory();
      state.pathDraft = buildShapeFromPreset(state.tool, [toChartPt(x, y), toChartPt(x, y)]);
      shapes.push(state.pathDraft);
    } else {
      state.pathDraft.pts.push(toChartPt(x, y));
    }
    saveDb();
    refreshStatus();
    return;
  }

  if (["hline", "hray", "vline", "cross", "arrowup", "arrowdown", "pricelabel", "anchoredvwap", "anchoredvp", "text", "note", "comment", "signpost", "flag", "table"].includes(state.tool)) {
    pushHistory();
    const placePt = state.tool === "signpost" ? snapSignpostToCandle(rawX, rawY) : { x, y };
    const s = buildShapeFromPreset(state.tool, [toChartPt(placePt.x, placePt.y)]);
    if (s.tool === "table") s._activeCell = { r: 0, c: 0 };
    shapes.push(s);
    setSingleSelection(s.id);
    saveDb();
    refreshStatus();
    refreshPropBar();
    if (!state.config.stayInDrawingMode) selectTool("cursor");
    if (["text", "note", "comment", "signpost"].includes(s.tool)) {
      const cx = e.clientX;
      const cy = e.clientY;
      requestAnimationFrame(() => openInlineShapeTextEditor(s, cx, cy, { isNew: true }));
    }
    return;
  }

  if (state.draft) {
    const s = state.draft.shape;
    const reqPts = TOOL_POINT_COUNTS[s.tool] || 2;
    if (state.draft.step < reqPts - 1) {
      s.pts[state.draft.step] = toChartPt(x, y);
      s.pts[state.draft.step + 1] = toChartPt(x, y);
      state.draft.step += 1;
      return;
    }
    if (reqPts > 2) {
      s.pts[state.draft.step] = toChartPt(x, y);
    } else {
      const anchor = toScreenPt(s.pts[0]);
      const snapped = applyShiftSnap(anchor, x, y, e.shiftKey, s.tool);
      s.pts[1] = toChartPt(snapped.x, snapped.y);
    }
    state.draft = null;
    saveDb();
    refreshStatus();
    refreshPropBar();
    if (!state.config.stayInDrawingMode) selectTool("cursor");
    if (["callout", "textnote"].includes(s.tool)) {
      const cx = e.clientX;
      const cy = e.clientY;
      requestAnimationFrame(() => openInlineShapeTextEditor(s, cx, cy, { isNew: true }));
    }
    return;
  }

  pushHistory();
  const pt = toChartPt(x, y);
  const s = buildShapeFromPreset(state.tool, [pt, { ...pt }]);
  shapes.push(s);
  setSingleSelection(s.id);
  if (state.tool === "brush" || state.tool === "highlighter") {
    state.drag = { mode: "new", shape: s };
  } else {
    state.draft = { shape: s, step: 1, startX: e.clientX, startY: e.clientY, moved: false };
  }
  refreshStatus();
  refreshPropBar();
});

overlay.addEventListener("dblclick", () => {
  if (state.pathDraft) {
    state.pathDraft.pts.pop();
    state.pathDraft = null;
    saveDb();
    refreshStatus();
    if (!state.config.stayInDrawingMode) selectTool("cursor");
  }
});

window.addEventListener(
  "mousedown",
  (e) => {
    if (popover.style.display === "block" && !popover.contains(e.target)) {
      closePopover();
    }
    if (!state.nativeTvMode && state.tool !== "cursor" && !isUiTarget(e.target) && !isInsideChart(e.clientX, e.clientY) && !mapTvControl(e.target, e.clientX)) {
      selectTool("cursor");
      return;
    }
    if (state.nativeTvMode || state.tool !== "cursor" || e.button !== 0 || !state.visible || state.drawingsHidden) return;
    if (!isChartAreaTarget(e.target) || !isInsideChart(e.clientX, e.clientY)) return;

    const { x: rawX, y: rawY } = localXY(e);
    const isCtrl = e.ctrlKey || e.metaKey;
    const { x, y } = applyMagnet(rawX, rawY, isCtrl);
    const shapes = getShapes();

    if (isCtrl) {
      e.stopPropagation();
      e.preventDefault();
      for (let i = shapes.length - 1; i >= 0; i--) {
        if (hitTest(shapes[i], rawX, rawY)) {
          const id = shapes[i].id;
          if (state.selectedIds.has(id)) {
            state.selectedIds.delete(id);
            if (state.selectedId === id) state.selectedId = Array.from(state.selectedIds)[0] || null;
          } else {
            state.selectedIds.add(id);
            state.selectedId = id;
          }
          refreshPropBar();
          return;
        }
      }
      state.selectBox = { startX: rawX, startY: rawY, curX: rawX, curY: rawY, baseIds: e.shiftKey ? new Set(state.selectedIds) : new Set() };
      if (!e.shiftKey) clearSelection();
      refreshPropBar();
      return;
    }

    const sel = getSelectedShape();
    if (sel && state.selectedIds.size <= 1 && !sel.locked && !state.config.lockAll) {
      const bh = hitTestBoxHandle(sel, rawX, rawY);
      if (bh) {
        e.stopPropagation();
        e.preventDefault();
        if (sel.tool === "table" && sel._tableBounds) {
          state.drag = {
            mode: "tableHandle",
            shape: sel,
            key: bh.key,
            origBounds: { ...sel._tableBounds },
            origColWidths: [...(sel._tableBounds.colWidths || [])],
            origRowHeights: [...(sel._tableBounds.rowHeights || [])],
            preDragSnap: JSON.stringify(shapes),
          };
        } else {
          const a = toScreenPt(sel.pts[0]);
          const b = toScreenPt(sel.pts[1] || sel.pts[0]);
          state.drag = {
            mode: "boxHandle",
            shape: sel,
            key: bh.key,
            origMinX: Math.min(a.x, b.x),
            origMaxX: Math.max(a.x, b.x),
            origMinY: Math.min(a.y, b.y),
            origMaxY: Math.max(a.y, b.y),
            preDragSnap: JSON.stringify(shapes),
          };
        }
        setChartCursor(getBoxHandleCursor(bh.key));
        return;
      }
      const ptIdx = hitTestPoint(sel, rawX, rawY);
      if (ptIdx === "tp") {
        e.stopPropagation();
        e.preventDefault();
        state.drag = { mode: "tp", shape: sel, preDragSnap: JSON.stringify(shapes) };
        setChartCursor("ns-resize");
        return;
      }
      if (ptIdx !== -1) {
        e.stopPropagation();
        e.preventDefault();
        setChartCursor("grabbing");
        state.drag = { mode: "pt", shape: sel, ptIdx, preDragSnap: JSON.stringify(shapes) };
        return;
      }
    }

    for (let i = shapes.length - 1; i >= 0; i--) {
      const hit = shapes[i];
      if (!hit.locked && !state.config.lockAll) {
        const bh = hitTestBoxHandle(hit, rawX, rawY);
        if (bh) {
          e.stopPropagation();
          e.preventDefault();
          setSingleSelection(hit.id);
          refreshPropBar();
          if (hit.tool === "table" && hit._tableBounds) {
            state.drag = {
              mode: "tableHandle",
              shape: hit,
              key: bh.key,
              origBounds: { ...hit._tableBounds },
              origColWidths: [...(hit._tableBounds.colWidths || [])],
              origRowHeights: [...(hit._tableBounds.rowHeights || [])],
              preDragSnap: JSON.stringify(shapes),
            };
          } else {
            const a = toScreenPt(hit.pts[0]);
            const b = toScreenPt(hit.pts[1] || hit.pts[0]);
            state.drag = {
              mode: "boxHandle",
              shape: hit,
              key: bh.key,
              origMinX: Math.min(a.x, b.x),
              origMaxX: Math.max(a.x, b.x),
              origMinY: Math.min(a.y, b.y),
              origMaxY: Math.max(a.y, b.y),
              preDragSnap: JSON.stringify(shapes),
            };
          }
          setChartCursor(getBoxHandleCursor(bh.key));
          return;
        }
        const ptIdx = hitTestPoint(hit, rawX, rawY);
        if (ptIdx === "tp") {
          e.stopPropagation();
          e.preventDefault();
          setSingleSelection(hit.id);
          refreshPropBar();
          state.drag = { mode: "tp", shape: hit, preDragSnap: JSON.stringify(shapes) };
          setChartCursor("ns-resize");
          return;
        }
        if (ptIdx !== -1) {
          e.stopPropagation();
          e.preventDefault();
          setSingleSelection(hit.id);
          refreshPropBar();
          state.drag = { mode: "pt", shape: hit, ptIdx, preDragSnap: JSON.stringify(shapes) };
          setChartCursor("grabbing");
          return;
        }
      }
      if (hitTest(hit, rawX, rawY)) {
        e.stopPropagation();
        e.preventDefault();
        if (hit.tool === "table") {
          const cell = hitTestTableCell(hit, rawX, rawY);
          if (cell) hit._activeCell = cell;
        }
        if (e.altKey && ["trend", "infoline", "box", "circle", "ellipse", "triangle", "channel", "hline", "hray", "vline", "text", "textnote", "pricenote", "note", "callout", "comment", "signpost", "table"].includes(hit.tool)) {
          setSingleSelection(hit.id);
          refreshPropBar();
          const cellOpts = hit.tool === "table" ? { row: hit._activeCell?.r ?? 0, col: hit._activeCell?.c ?? 0 } : undefined;
          openInlineShapeTextEditor(hit, e.clientX, e.clientY, cellOpts);
          return;
        }
        if (!state.selectedIds.has(hit.id)) {
          setSingleSelection(hit.id);
        } else {
          state.selectedId = hit.id;
        }
        refreshPropBar();
        const movingShapes = getSelectedShapes().filter((sh) => !sh.locked && !state.config.lockAll);
        if (movingShapes.length) {
          setChartCursor("grabbing");
          state.drag = {
            mode: "move",
            shape: hit,
            startX: rawX,
            startY: rawY,
            preDragSnap: JSON.stringify(shapes),
            origAll: movingShapes.map((sh) => ({ shape: sh, origScreenPts: sh.pts.map(toScreenPt) })),
          };
        }
        return;
      }
    }

    if (state.selectedId || state.selectedIds.size) {
      clearSelection();
      refreshPropBar();
    }
  },
  true
);

window.addEventListener(
  "dblclick",
  (e) => {
    if (state.nativeTvMode || state.tool !== "cursor" || !state.visible || state.drawingsHidden) return;
    if (!isChartAreaTarget(e.target) || !isInsideChart(e.clientX, e.clientY)) return;
    const { x: rawX, y: rawY } = localXY(e);
    const { x, y } = applyMagnet(rawX, rawY, e.ctrlKey || e.metaKey);
    const shapes = getShapes();
    for (let i = shapes.length - 1; i >= 0; i--) {
      const sh = shapes[i];
      const textHit = ["trend", "infoline", "box", "circle", "ellipse", "triangle", "channel", "hline", "hray", "vline", "text", "textnote", "pricenote", "note", "callout", "comment", "signpost"].includes(sh.tool) && hitTestShapeText(sh, rawX, rawY);
      if (hitTest(sh, x, y) || textHit) {
        e.stopPropagation();
        e.preventDefault();
        const hit = sh;
        setSingleSelection(hit.id);
        refreshPropBar();
        if (hit.tool === "table") {
          const cell = hitTestTableCell(hit, rawX, rawY) || { r: 0, c: 0 };
          hit._activeCell = cell;
          openInlineShapeTextEditor(hit, e.clientX, e.clientY, { row: cell.r, col: cell.c });
        } else if (textHit) {
          openInlineShapeTextEditor(hit, e.clientX, e.clientY);
        } else {
          openSettingsModal(hit);
        }
        return;
      }
    }
  },
  true
);

const cursorStyleEl = document.createElement("style");
cursorStyleEl.id = "tvd-cursor-style";
document.head.appendChild(cursorStyleEl);
let lastChartCursor = "";

function setChartCursor(cur) {
  if (cur === lastChartCursor) return;
  lastChartCursor = cur;
  cursorStyleEl.textContent = cur
    ? `.chart-gui-wrapper, .chart-gui-wrapper *, .layout__area--center canvas { cursor: ${cur} !important; }`
    : "";
}

function getBoxHandleCursor(key) {
  if (key === "nw" || key === "se") return "nwse-resize";
  if (key === "ne" || key === "sw") return "nesw-resize";
  if (key === "n" || key === "s") return "ns-resize";
  if (key === "w" || key === "e") return "ew-resize";
  return "pointer";
}

function getPointCursor(shape, ptIdx) {
  if (ptIdx === "tp" || shape.tool === "hline" || shape.tool === "hray") return "ns-resize";
  if (shape.tool === "vline" || shape.tool === "daterange") return "ew-resize";
  return "pointer";
}

function resolveHoverCursor(shapes, sx, sy) {
  const sel = getSelectedShape();
  if (sel && state.selectedIds.size <= 1 && !sel.locked && !state.config.lockAll) {
    const bh = hitTestBoxHandle(sel, sx, sy);
    if (bh) return getBoxHandleCursor(bh.key);
    const ptIdx = hitTestPoint(sel, sx, sy);
    if (ptIdx !== -1) return getPointCursor(sel, ptIdx);
  }
  for (let i = shapes.length - 1; i >= 0; i--) {
    const sh = shapes[i];
    if (!sh.locked && !state.config.lockAll) {
      const bh = hitTestBoxHandle(sh, sx, sy);
      if (bh) return getBoxHandleCursor(bh.key);
      const ptIdx = hitTestPoint(sh, sx, sy);
      if (ptIdx !== -1) return getPointCursor(sh, ptIdx);
    }
    if (typeof hitTestShapeText === "function" && hitTestShapeText(sh, sx, sy) && !["text", "textnote", "pricenote", "note", "callout", "comment", "signpost"].includes(sh.tool)) {
      return sh.locked || state.config.lockAll ? "default" : "text";
    }
    if (hitTest(sh, sx, sy)) {
      return sh.locked || state.config.lockAll ? "pointer" : "grab";
    }
  }
  return "";
}

window.addEventListener(
  "mousemove",
  (e) => {
    const raw = localXY(e);
    const rawX = raw.x;
    const rawY = raw.y;
    const clamped = clampToChart(rawX, rawY);
    const mag = applyMagnet(clamped.x, clamped.y, e.ctrlKey || e.metaKey);
    const x = mag.x;
    const y = mag.y;
    if (state.selectBox) {
      state.magnetSnap = null;
      state.selectBox.curX = rawX;
      state.selectBox.curY = rawY;
      const minX = Math.min(state.selectBox.startX, rawX);
      const maxX = Math.max(state.selectBox.startX, rawX);
      const minY = Math.min(state.selectBox.startY, rawY);
      const maxY = Math.max(state.selectBox.startY, rawY);
      const nextSet = new Set(state.selectBox.baseIds);
      for (const sh of getShapes()) {
        if (shapeIntersectsBox(sh, minX, maxX, minY, maxY)) nextSet.add(sh.id);
      }
      state.selectedIds = nextSet;
      state.selectedId = Array.from(nextSet)[0] || null;
      return;
    }
    if (state.pathDraft) {
      state.magnetSnap = mag.snapped ? { x, y } : null;
      const pts = state.pathDraft.pts;
      pts[pts.length - 1] = toChartPt(e.shiftKey ? snapXToCandle(x) : x, y);
      return;
    }
    if (state.draft) {
      const s = state.draft.shape;
      state.magnetSnap = mag.snapped ? { x, y } : null;
      if (Math.hypot(e.clientX - state.draft.startX, e.clientY - state.draft.startY) > 6) {
        state.draft.moved = true;
      }
      const reqPts = TOOL_POINT_COUNTS[s.tool] || 2;
      if (reqPts > 2 && state.draft.step >= 2) {
        s.pts[state.draft.step] = toChartPt(e.shiftKey ? snapXToCandle(x) : x, y);
      } else {
        const anchor = toScreenPt(s.pts[0]);
        const snapped = applyShiftSnap(anchor, x, y, e.shiftKey, s.tool);
        const fx = e.shiftKey && snapped.x === x && snapped.y === y ? snapXToCandle(snapped.x) : snapped.x;
        s.pts[1] = toChartPt(fx, snapped.y);
      }
      return;
    }
    if (state.drag) {
      const s = state.drag.shape;
      if (state.drag.mode === "new") {
        if (s.tool === "brush" || s.tool === "highlighter") {
          state.magnetSnap = null;
          const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
          for (const ce of evs) {
            const lp = clampToChart(ce.clientX - chartRect.left, ce.clientY - chartRect.top);
            const lastPt = s.pts[s.pts.length - 1];
            if (lastPt) {
              const lsp = toScreenPt(lastPt);
              if (Math.hypot(lp.x - lsp.x, lp.y - lsp.y) < 2.5) continue;
            }
            s.pts.push(toChartPt(lp.x, lp.y));
          }
        } else {
          state.magnetSnap = mag.snapped ? { x, y } : null;
          const anchor = toScreenPt(s.pts[0]);
          const snapped = applyShiftSnap(anchor, x, y, e.shiftKey, s.tool);
          s.pts[1] = toChartPt(snapped.x, snapped.y);
        }
      } else if (state.drag.mode === "tp") {
        state.magnetSnap = mag.snapped ? { x, y } : null;
        const a = toScreenPt(s.pts[0]);
        const b = toScreenPt(s.pts[1] || s.pts[0]);
        const riskPx = Math.max(Math.abs(b.y - a.y), 14);
        const tpPx = s.tool === "long" ? Math.max(8, a.y - y) : Math.max(8, y - a.y);
        s.rrRatio = Math.max(0.1, Number((tpPx / riskPx).toFixed(2)));
      } else if (state.drag.mode === "tableHandle") {
        state.magnetSnap = null;
        const ob = state.drag.origBounds;
        const k = state.drag.key;
        let nx = ob.x;
        let ny = ob.y;
        let nw = ob.w;
        let nh = ob.h;
        if (k.includes("e")) nw = Math.max(90, rawX - ob.x);
        if (k.includes("w")) {
          const right = ob.x + ob.w;
          nx = Math.min(rawX, right - 90);
          nw = right - nx;
        }
        if (k.includes("s")) nh = Math.max(48, rawY - ob.y);
        if (k.includes("n")) {
          const bot = ob.y + ob.h;
          ny = Math.min(rawY, bot - 48);
          nh = bot - ny;
        }
        const scaleX = nw / Math.max(1, ob.w);
        const scaleY = nh / Math.max(1, ob.h);
        s.columnWidths = state.drag.origColWidths.map((w) => Math.max(32, Math.round(w * scaleX)));
        s.rowHeights = state.drag.origRowHeights.map((h) => Math.max(24, Math.round(h * scaleY)));
        s.pts[0] = toChartPt(nx, ny);
      } else if (state.drag.mode === "boxHandle") {
        state.magnetSnap = mag.snapped ? { x, y } : null;
        let x1 = state.drag.origMinX;
        let x2 = state.drag.origMaxX;
        let y1 = state.drag.origMinY;
        let y2 = state.drag.origMaxY;
        const k = state.drag.key;
        if (k.includes("w")) x1 = e.shiftKey ? snapXToCandle(x) : x;
        if (k.includes("e")) x2 = e.shiftKey ? snapXToCandle(x) : x;
        if (k.includes("n")) y1 = y;
        if (k.includes("s")) y2 = y;
        s.pts[0] = toChartPt(x1, y1);
        s.pts[1] = toChartPt(x2, y2);
      } else if (state.drag.mode === "pt") {
        state.magnetSnap = mag.snapped ? { x, y } : null;
        let nx = x, ny = y;
        if (s.pts.length >= 2 && (state.drag.ptIdx === 0 || state.drag.ptIdx === 1)) {
          const anchor = toScreenPt(s.pts[state.drag.ptIdx === 0 ? 1 : 0]);
          const snapped = applyShiftSnap(anchor, x, y, e.shiftKey, s.tool);
          nx = e.shiftKey && snapped.x === x && snapped.y === y ? snapXToCandle(x) : snapped.x;
          ny = snapped.y;
        } else if (e.shiftKey) {
          nx = snapXToCandle(x);
        }
        s.pts[state.drag.ptIdx] = toChartPt(nx, ny);
        if (s.tool === "barspattern") s.patternBars = null;
        setChartCursor("grabbing");
      } else if (state.drag.mode === "move") {
        const dx = rawX - state.drag.startX;
        const dy = rawY - state.drag.startY;
        const moveItems = state.drag.origAll || [{ shape: s, origScreenPts: state.drag.origScreenPts }];
        const forceMag = e.ctrlKey || e.metaKey;
        if (moveItems.length === 1 && moveItems[0].origScreenPts.length === 1 && moveItems[0].shape.tool === "signpost") {
          const p0 = moveItems[0].origScreenPts[0];
          const snappedPt = snapSignpostToCandle(p0.x + dx, p0.y + dy);
          state.magnetSnap = snappedPt.snapped ? { x: snappedPt.x, y: snappedPt.y } : null;
          moveItems[0].shape.pts = [toChartPt(snappedPt.x, snappedPt.y)];
        } else if (moveItems.length === 1 && moveItems[0].origScreenPts.length === 1 && (state.magnet || forceMag)) {
          const p0 = moveItems[0].origScreenPts[0];
          const clampedPt = clampToChart(p0.x + dx, p0.y + dy);
          const snappedPt = applyMagnet(clampedPt.x, clampedPt.y, forceMag);
          state.magnetSnap = snappedPt.snapped ? { x: snappedPt.x, y: snappedPt.y } : null;
          moveItems[0].shape.pts = [toChartPt(snappedPt.x, snappedPt.y)];
        } else {
          state.magnetSnap = null;
          const tv = e.shiftKey ? tvChart() : null;
          const dBars = tv ? Math.round(tv.ts.coordinateToFloatIndex(rawX)) - Math.round(tv.ts.coordinateToFloatIndex(state.drag.startX)) : null;
          for (const item of moveItems) {
            item.shape.pts = item.origScreenPts.map((p) => {
              let nx = p.x + dx;
              if (tv && dBars !== null) {
                const bx = tv.ts.indexToCoordinate(Math.round(tv.ts.coordinateToFloatIndex(p.x)) + dBars);
                if (Number.isFinite(bx)) nx = bx;
              }
              return toChartPt(nx, p.y + dy);
            });
          }
        }
        setChartCursor("grabbing");
      }
      return;
    }
    if (!state.nativeTvMode && state.tool !== "cursor" && isInsideChart(e.clientX, e.clientY)) {
      if (state.tool === "signpost") {
        const sp = snapSignpostToCandle(rawX, rawY);
        state.magnetSnap = sp.snapped ? { x: sp.x, y: sp.y } : null;
      } else {
        state.magnetSnap = mag.snapped ? { x, y } : null;
      }
    } else {
      state.magnetSnap = null;
    }
    if (!state.nativeTvMode && state.tool === "cursor" && state.visible && !state.drawingsHidden && isInsideChart(e.clientX, e.clientY) && !isUiTarget(e.target)) {
      const shapes = getShapes();
      let found = null;
      for (let i = shapes.length - 1; i >= 0; i--) {
        if (hitTest(shapes[i], rawX, rawY) || (!shapes[i].locked && !state.config.lockAll && (hitTestBoxHandle(shapes[i], rawX, rawY) || hitTestPoint(shapes[i], rawX, rawY) !== -1))) {
          found = shapes[i].id;
          break;
        }
      }
      state.hoverId = found;
      setChartCursor(resolveHoverCursor(shapes, rawX, rawY));
    } else {
      state.hoverId = null;
      setChartCursor("");
    }
  },
  true
);

window.addEventListener(
  "mouseup",
  () => {
    setChartCursor("");
    state.magnetSnap = null;
    if (state.selectBox) {
      state.selectBox = null;
      refreshPropBar();
      return;
    }
    if (state.draft && state.draft.moved && !(TOOL_POINT_COUNTS[state.draft.shape.tool] > 2)) {
      const doneShape = state.draft.shape;
      state.draft = null;
      saveDb();
      refreshStatus();
      refreshPropBar();
      if (!state.config.stayInDrawingMode) selectTool("cursor");
      if (["callout", "textnote"].includes(doneShape.tool)) {
        requestAnimationFrame(() => openInlineShapeTextEditor(doneShape, 0, 0, { isNew: true }));
      }
      return;
    }
    if (!state.drag) return;
    const mode = state.drag.mode;
    const preDragSnap = state.drag.preDragSnap;
    state.drag = null;
    if (preDragSnap && preDragSnap !== JSON.stringify(getShapes())) {
      pushHistory(preDragSnap);
    }
    saveDb();
    refreshStatus();
    refreshPropBar();
    if (mode === "new" && !state.config.stayInDrawingMode) {
      selectTool("cursor");
    }
  },
  true
);

function formatKeyEventCombo(e) {
  const k = e.key;
  if (!k || ["Control", "Shift", "Alt", "Meta"].includes(k)) return null;
  const parts = [];
  if (e.ctrlKey) parts.push("Ctrl");
  if (e.altKey) parts.push("Alt");
  if (e.shiftKey) parts.push("Shift");
  if (e.metaKey) parts.push("Meta");
  parts.push(k.length === 1 ? k.toUpperCase() : k);
  return parts.join("+");
}

window.addEventListener(
  "keydown",
  (e) => {
    if (!e.isTrusted) return;
    if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA" || e.target.isContentEditable)) {
      if (e.key === "Escape" && modalCtx) closeSettingsModal(false);
      return;
    }
    const sc = state.config.shortcuts || DEFAULT_SHORTCUTS;
    const combo = formatKeyEventCombo(e);
    const matchSc = (id) => combo && sc[id] && combo.toLowerCase() === sc[id].toLowerCase();

    if (matchSc("toggleMode")) {
      e.preventDefault();
      e.stopImmediatePropagation();
      state.nativeTvMode = !state.nativeTvMode;
      if (state.nativeTvMode) selectTool("cursor");
      refreshStatus();
      return;
    }
    if (state.nativeTvMode) return;

    if (matchSc("openSettings")) {
      e.preventDefault();
      e.stopImmediatePropagation();
      openSettingsModal(null);
      return;
    }
    if (matchSc("toggleStay")) {
      e.preventDefault();
      e.stopImmediatePropagation();
      state.config.stayInDrawingMode = !state.config.stayInDrawingMode;
      saveConfig();
      refreshStatus();
      return;
    }
    if (matchSc("toggleMagnet")) {
      e.preventDefault();
      e.stopImmediatePropagation();
      state.magnet = !state.magnet;
      refreshStatus();
      return;
    }
    if (matchSc("toggleLockAll")) {
      e.preventDefault();
      e.stopImmediatePropagation();
      state.config.lockAll = !state.config.lockAll;
      saveConfig();
      refreshStatus();
      return;
    }
    if (matchSc("toggleHideAll")) {
      e.preventDefault();
      e.stopImmediatePropagation();
      state.drawingsHidden = !state.drawingsHidden;
      refreshStatus();
      return;
    }
    if (matchSc("cancelDraw") || e.key === "Escape") {
      if (modalCtx) {
        closeSettingsModal(false);
        return;
      }
      if (state.draft) {
        const arr = getShapes();
        const idx = arr.indexOf(state.draft.shape);
        if (idx !== -1) arr.splice(idx, 1);
        state.draft = null;
      }
      state.selectBox = null;
      if (state.pathDraft && state.pathDraft.tool === "ghostfeed" && state.pathDraft.pts.length >= 3) {
        state.pathDraft.pts.pop();
        state.pathDraft = null;
        saveDb();
      } else {
        if (state.pathDraft) {
          const arr = getShapes();
          const idx = arr.indexOf(state.pathDraft);
          if (idx !== -1) arr.splice(idx, 1);
        }
        state.pathDraft = null;
      }
      clearSelection();
      refreshPropBar();
      selectTool("cursor");
      return;
    }
    if ((matchSc("deleteSelected") || e.key === "Backspace") && (state.selectedId || state.selectedIds.size)) {
      e.preventDefault();
      e.stopImmediatePropagation();
      const delSet = new Set(getSelectedShapes().map((s) => s.id));
      if (delSet.size) {
        pushHistory();
        state.db[state.ticker] = getShapes().filter((x) => !delSet.has(x.id));
        clearSelection();
        saveDb();
        refreshStatus();
        refreshPropBar();
        nllLog("Deleted 1 shape(s)");
      }
      return;
    }
    if (matchSc("undo")) {
      e.preventDefault();
      e.stopImmediatePropagation();
      undoAction();
      return;
    }
    const k = e.key.toLowerCase();
    if (matchSc("redo") || ((e.ctrlKey || e.metaKey) && k === "z" && e.shiftKey)) {
      e.preventDefault();
      e.stopImmediatePropagation();
      redoAction();
      return;
    }
    if (matchSc("duplicate") && state.selectedId) {
      e.preventDefault();
      e.stopImmediatePropagation();
      propCloneBtn.click();
      return;
    }
    if (combo) {
      for (const [toolId, bound] of Object.entries(sc)) {
        if (GENERAL_SHORTCUT_IDS.includes(toolId) || !bound) continue;
        if (combo.toLowerCase() === bound.toLowerCase()) {
          e.preventDefault();
          e.stopImmediatePropagation();
          selectTool(toolId);
          return;
        }
      }
    }
  },
  true
);

(function installTvSnapshotHook() {
  if (HTMLCanvasElement.prototype.__nllHooked) return;
  HTMLCanvasElement.prototype.__nllHooked = true;
  let snapshotPendingUntil = 0;
  let snapshotMenuOpenUntil = 0;

  document.addEventListener(
    "pointerdown",
    (e) => {
      const target = e.target;
      if (!target || !target.closest) return;
      if (target.closest('[data-name="take-a-snapshot"], [aria-label*="snapshot" i]')) {
        snapshotMenuOpenUntil = Date.now() + 10000;
        snapshotPendingUntil = Date.now() + 4500;
      } else if (Date.now() < snapshotMenuOpenUntil) {
        snapshotPendingUntil = Date.now() + 4500;
      }
    },
    true
  );

  document.addEventListener(
    "keydown",
    (e) => {
      if (e.code === "KeyS" && (e.altKey || (e.ctrlKey && e.shiftKey))) {
        snapshotPendingUntil = Date.now() + 4500;
      }
    },
    true
  );

  function refineHorizontalOffset(tctx, targetCanvas, dx, dy, dw, dh) {
    if (!chartPane) return dx;
    let cctx = null;
    try { cctx = chartPane.getContext("2d"); } catch {}
    if (!cctx || !chartPane.width || !chartPane.height) return dx;
    const ratioX = dw / chartPane.width;
    const ratioY = dh / chartPane.height;
    if (Math.abs(ratioX - 1) > 0.08 || Math.abs(ratioY - 1) > 0.08) return dx;
    const pw = 48;
    const ph = 48;
    let bestSrc = null;
    let bestScore = -1;
    for (const fx of [0.35, 0.5, 0.65, 0.78]) {
      for (const fy of [0.35, 0.5, 0.65]) {
        const sx = Math.floor(chartPane.width * fx - pw / 2);
        const sy = Math.floor(chartPane.height * fy - ph / 2);
        if (sx < 0 || sy < 0 || sx + pw > chartPane.width || sy + ph > chartPane.height) continue;
        try {
          const data = cctx.getImageData(sx, sy, pw, ph).data;
          let score = 0;
          const r0 = data[0], g0 = data[1], b0 = data[2];
          for (let i = 0; i < data.length; i += 16) {
            score += Math.abs(data[i] - r0) + Math.abs(data[i + 1] - g0) + Math.abs(data[i + 2] - b0);
          }
          if (score > bestScore) {
            bestScore = score;
            bestSrc = { sx, sy, data };
          }
        } catch {
          return dx;
        }
      }
    }
    if (!bestSrc || bestScore < 400) return dx;
    const estX = Math.round(dx + bestSrc.sx * ratioX);
    const estY = Math.round(dy + bestSrc.sy * ratioY);
    const searchX = 16;
    const x0 = Math.max(0, estX - searchX);
    const x1 = Math.min(targetCanvas.width - pw, estX + searchX);
    if (x1 <= x0 || estY < 0 || estY + ph > targetCanvas.height) return dx;
    let tData = null;
    const tw = x1 - x0 + pw;
    try {
      tData = tctx.getImageData(x0, estY, tw, ph).data;
    } catch {
      return dx;
    }
    let bestSad = Infinity;
    let bestOx = 0;
    const sData = bestSrc.data;
    for (let cx = x0; cx <= x1; cx++) {
      let sad = 0;
      const ox = cx - x0;
      for (let py = 0; py < ph; py += 2) {
        const sRow = py * pw;
        const tRow = py * tw + ox;
        for (let px = 0; px < pw; px += 2) {
          const si = (sRow + px) * 4;
          const ti = (tRow + px) * 4;
          sad +=
            Math.abs(sData[si] - tData[ti]) +
            Math.abs(sData[si + 1] - tData[ti + 1]) +
            Math.abs(sData[si + 2] - tData[ti + 2]);
          if (sad >= bestSad) break;
        }
        if (sad >= bestSad) break;
      }
      if (sad < bestSad) {
        bestSad = sad;
        bestOx = cx - estX;
      }
    }
    return dx + bestOx;
  }

  function compositeOverlayOnto(targetCanvas) {
    if (!state.visible || state.drawingsHidden) return;
    if (!overlay || targetCanvas === overlay || targetCanvas.__nllComposited) return;
    if ("isConnected" in targetCanvas && targetCanvas.isConnected) return;
    if (Date.now() > snapshotPendingUntil) return;
    if (!chartRect.width || !chartRect.height || !overlay.width || !overlay.height) return;
    if (targetCanvas.width < chartRect.width * 0.8 || targetCanvas.height < chartRect.height * 0.8) return;
    const tctx = targetCanvas.getContext && targetCanvas.getContext("2d");
    if (!tctx) return;
    const oRect = overlay.getBoundingClientRect();
    if (!oRect.width || !oRect.height) return;
    let leftAxisWidth = 0;
    let topPaneTop = oRect.top;
    let bottomPaneBottom = oRect.bottom;
    for (const c of document.querySelectorAll("canvas")) {
      if (c === overlay || c === axisOverlay) continue;
      const cr = c.getBoundingClientRect();
      if (!cr.width || !cr.height) continue;
      if (
        cr.width >= 24 &&
        cr.width <= 180 &&
        Math.abs(cr.top - oRect.top) <= 3 &&
        Math.abs(cr.height - oRect.height) <= 3 &&
        Math.abs(cr.right - oRect.left) <= 4
      ) {
        leftAxisWidth = cr.width;
      }
      if (Math.abs(cr.left - oRect.left) <= 2 && Math.abs(cr.width - oRect.width) <= 2) {
        if (cr.top < topPaneTop) topPaneTop = cr.top;
        if (cr.bottom > bottomPaneBottom) bottomPaneBottom = cr.bottom;
      }
    }
    const rightAxisWidth = axisRect && axisRect.width ? axisRect.width : 0;
    const contentWidth = leftAxisWidth + oRect.width + rightAxisWidth;
    const contentHeight = Math.max(oRect.height, bottomPaneBottom - topPaneTop);
    const dpr = window.devicePixelRatio || 1;
    const rawScale = targetCanvas.width / contentWidth;
    const scale = Math.abs(rawScale - dpr) < 0.05 ? dpr : (Math.abs(rawScale - 1) < 0.05 ? 1 : rawScale);
    const extraH = targetCanvas.height / scale - contentHeight;
    let topOffsetPx = 0;
    if (extraH > 10) {
      topOffsetPx = Math.round((extraH >= 50 ? 27 : extraH * 0.4) * scale);
      try {
        const scanX = Math.floor(targetCanvas.width * 0.85);
        const startY = Math.max(2, Math.floor(14 * scale));
        const maxScanY = Math.min(Math.ceil(70 * scale), targetCanvas.height - 1);
        const img = tctx.getImageData(scanX, 0, 1, maxScanY).data;
        const baseIdx = 2 * 4;
        const r0 = img[baseIdx], g0 = img[baseIdx + 1], b0 = img[baseIdx + 2];
        for (let py = startY; py < maxScanY; py++) {
          const idx = py * 4;
          if (Math.abs(img[idx] - r0) + Math.abs(img[idx + 1] - g0) + Math.abs(img[idx + 2] - b0) > 4) {
            topOffsetPx = py;
            break;
          }
        }
      } catch {}
    }
    const dx = refineHorizontalOffset(tctx, targetCanvas, leftAxisWidth * scale, (oRect.top - topPaneTop) * scale + topOffsetPx, oRect.width * scale, oRect.height * scale);
    const dy = (oRect.top - topPaneTop) * scale + topOffsetPx;
    const dw = oRect.width * scale;
    const dh = oRect.height * scale;
    try {
      tctx.save();
      tctx.setTransform(1, 0, 0, 1, 0, 0);
      tctx.drawImage(overlay, dx, dy, dw, dh);
      tctx.restore();
      targetCanvas.__nllComposited = true;
    } catch {}
  }

  const origToDataURL = HTMLCanvasElement.prototype.toDataURL;
  HTMLCanvasElement.prototype.toDataURL = function (...args) {
    compositeOverlayOnto(this);
    return origToDataURL.apply(this, args);
  };

  const origToBlob = HTMLCanvasElement.prototype.toBlob;
  HTMLCanvasElement.prototype.toBlob = function (...args) {
    compositeOverlayOnto(this);
    return origToBlob.apply(this, args);
  };

  if (typeof OffscreenCanvas !== "undefined" && OffscreenCanvas.prototype.convertToBlob) {
    const origConvertToBlob = OffscreenCanvas.prototype.convertToBlob;
    OffscreenCanvas.prototype.convertToBlob = function (...args) {
      compositeOverlayOnto(this);
      return origConvertToBlob.apply(this, args);
    };
  }
})();

loadDb();
try { syncTvPresets(); } catch {}
try { if (typeof syncTvFavorites === "function" && syncTvFavorites() && typeof refreshFavBar === "function") refreshFavBar(); } catch {}
let legacyMigrated = migrateLegacyShapes();
state.ticker = detectTicker();
refreshStatus();

setInterval(() => {
  if (!legacyMigrated) legacyMigrated = migrateLegacyShapes();
  const t = detectTicker();
  if (t !== state.ticker) {
    state.ticker = t;
    state.selectedId = null;
    refreshStatus();
    refreshPropBar();
  }
}, 400);

function frame() {
  frameTv = tvChart();
  if (!legacyMigrated && frameTv) legacyMigrated = migrateLegacyShapes();
  syncOverlayBounds();
  ctx.clearRect(0, 0, chartRect.width, chartRect.height);
  if (axisRect.width > 0) axisCtx.clearRect(0, 0, axisRect.width, axisRect.height);
  if (state.visible && !state.drawingsHidden) {
    for (const s of getShapes()) {
      drawShape(s, s.id === state.selectedId || state.selectedIds.has(s.id), s.id === state.hoverId);
    }
    if (state.magnetSnap) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(state.magnetSnap.x, state.magnetSnap.y, 5.5, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(41, 98, 255, 0.22)";
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = "#2962ff";
      ctx.stroke();
      ctx.restore();
    }
    if (state.selectBox) {
      const bx = Math.min(state.selectBox.startX, state.selectBox.curX);
      const by = Math.min(state.selectBox.startY, state.selectBox.curY);
      const bw = Math.abs(state.selectBox.curX - state.selectBox.startX);
      const bh = Math.abs(state.selectBox.curY - state.selectBox.startY);
      ctx.save();
      ctx.fillStyle = "rgba(41, 98, 255, 0.12)";
      ctx.strokeStyle = "#2962ff";
      ctx.lineWidth = 1;
      ctx.fillRect(bx, by, bw, bh);
      ctx.strokeRect(bx, by, bw, bh);
      ctx.restore();
    }
  }
  frameTv = null;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

window.__TV_DRAW_PRO__ = {
  toggle: () => {
    state.visible = !state.visible;
    statusPill.style.display = state.visible ? "flex" : "none";
    overlay.style.display = state.visible ? "block" : "none";
    axisOverlay.style.display = state.visible && axisRect.width > 0 ? "block" : "none";
    if (!state.visible) {
      propBar.style.display = "none";
      closePopover();
    } else {
      refreshPropBar();
    }
  },
};
  }

if (document.body && document.head) {
  startOverlay();
} else {
  window.addEventListener("DOMContentLoaded", startOverlay, { once: true });
}
}) ();

