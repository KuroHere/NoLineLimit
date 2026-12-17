import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { AppIcon } from "./AppIcons.jsx";

const PALETTE = [
  "#ffffff", "#d1d4dc", "#b2b5be", "#9598a1", "#787b86", "#5d606b", "#434651", "#2a2e39", "#181a20", "#000000",
  "#f23645", "#ff9800", "#ffeb3b", "#4caf50", "#089981", "#00bcd4", "#2962ff", "#673ab7", "#9c27b0", "#e91e63",
  "#faa1a4", "#ffcc80", "#fff59d", "#a5d6a7", "#80cbc4", "#80deea", "#90caf9", "#b39ddb", "#ce93d8", "#f48fb1",
  "#b22833", "#e65100", "#fbc02d", "#2e7d32", "#00695c", "#00838f", "#1565c0", "#4527a0", "#6a1b9a", "#ad1457"
];

function formatShortcutCombo(e) {
  const k = e.key;
  if (["Control", "Shift", "Alt", "Meta"].includes(k)) return null;
  const parts = [];
  if (e.ctrlKey) parts.push("Ctrl");
  if (e.altKey) parts.push("Alt");
  if (e.shiftKey) parts.push("Shift");
  if (e.metaKey) parts.push("Meta");
  parts.push(k.length === 1 ? k.toUpperCase() : k);
  return parts.join("+");
}

function ColorSwatchPicker({ color, onChange }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="tvd-rel-wrap">
      <button type="button" className="tvd-swatch-btn" onClick={() => setOpen((p) => !p)}>
        <span className="tvd-swatch" style={{ background: color, width: "100%", height: "100%" }} />
      </button>
      {open && (
        <div className="tvd-color-pop">
          <div className="tvd-color-grid">
            {PALETTE.map((c) => (
              <button
                key={c}
                type="button"
                className={`tvd-color-cell${color === c ? " selected" : ""}`}
                style={{ background: c }}
                onClick={() => {
                  onChange(c);
                  setOpen(false);
                }}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function GlobalSettingsModal({
  lang,
  config,
  setConfig,
  chartTheme,
  setChartTheme,
  overlayMode,
  setOverlayMode,
  onExportJson,
  onImportJson,
  onClearTicker,
  onResetDefaults,
  onClose
}) {
  const [tab, setTab] = useState("general");
  const [draftCfg, setDraftCfg] = useState(() => JSON.parse(JSON.stringify(config)));
  const [draftTheme, setDraftTheme] = useState(chartTheme);
  const [draftMode, setDraftMode] = useState(overlayMode);
  const [recordingKey, setRecordingKey] = useState(null);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const dragRef = useRef(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (!recordingKey) return;
    function onKeyDown(e) {
      e.preventDefault();
      e.stopPropagation();
      if (e.key === "Backspace") {
        setDraftCfg((prev) => ({
          ...prev,
          shortcuts: { ...prev.shortcuts, [recordingKey]: "" }
        }));
        setRecordingKey(null);
        return;
      }
      if (e.key === "Escape") {
        setRecordingKey(null);
        return;
      }
      const combo = formatShortcutCombo(e);
      if (!combo) return;
      setDraftCfg((prev) => ({
        ...prev,
        shortcuts: { ...prev.shortcuts, [recordingKey]: combo }
      }));
      setRecordingKey(null);
    }
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [recordingKey]);

  useEffect(() => {
    function onMove(e) {
      if (!dragRef.current) return;
      setPos({
        x: dragRef.current.origX + (e.clientX - dragRef.current.startX),
        y: dragRef.current.origY + (e.clientY - dragRef.current.startY)
      });
    }
    function onUp() {
      dragRef.current = null;
    }
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
  }, []);

  function startDrag(e) {
    if (e.target.closest("button")) return;
    dragRef.current = { startX: e.clientX, startY: e.clientY, origX: pos.x, origY: pos.y };
  }

  function handleCommit() {
    setConfig(draftCfg);
    setChartTheme(draftTheme);
    setOverlayMode(draftMode);
    onClose();
  }

  const tabs = [
    { id: "general", icon: "settings", label: lang === "vi" ? "Cài đặt chung" : "General" },
    { id: "defaults", icon: "sliders", label: lang === "vi" ? "Mặc định nét vẽ" : "Defaults" },
    { id: "shortcuts", icon: "keyboard", label: lang === "vi" ? "Phím tắt" : "Shortcuts" },
    { id: "data", icon: "sync", label: lang === "vi" ? "Dữ liệu & Đồng bộ" : "Data & Sync" }
  ];

  const shortcutLabels = [
    ["toggleMode", lang === "vi" ? "Đổi Overlay / TradingView" : "Toggle Overlay / TradingView"],
    ["undo", "Undo"],
    ["redo", "Redo"],
    ["duplicate", lang === "vi" ? "Nhân bản hình chọn" : "Duplicate selected"],
    ["deleteSelected", lang === "vi" ? "Xóa hình chọn" : "Delete selected"],
    ["trend", "Trendline"],
    ["hline", "Horizontal line"],
    ["fib", "Fib retracement"]
  ];

  return (
    <div className="tvd-modal-backdrop" onClick={onClose}>
      <motion.div
        className="tvd-modal tvd-modal-wide"
        style={{ x: pos.x, y: pos.y }}
        initial={{ opacity: 0, scale: 0.96, y: -4 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: -4 }}
        transition={{ duration: 0.15 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="tvd-modal-header" onPointerDown={startDrag}>
          <div className="tvd-modal-title-wrap">
            <AppIcon name="logo" />
            <div className="tvd-modal-title">{lang === "vi" ? "Cài đặt NoLineLimit" : "NoLineLimit Settings"}</div>
          </div>
          <button type="button" className="tvd-btn" onClick={onClose}>
            <AppIcon name="close" />
          </button>
        </div>

        <div className="tvd-split">
          <div className="tvd-sidebar">
            {tabs.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`tvd-nav-item${tab === item.id ? " active" : ""}`}
                onClick={() => setTab(item.id)}
              >
                <AppIcon name={item.icon} size={15} />
                <span>{item.label}</span>
              </button>
            ))}
          </div>

          <div className="tvd-content">
            {tab === "general" && (
              <>
                <div className="tvd-sec-title">{lang === "vi" ? "ỨNG DỤNG" : "APPLICATION"}</div>
                <div className="tvd-row">
                  <div className="tvd-row-label">
                    <span>{lang === "vi" ? "Giao diện Chart" : "Chart Theme"}</span>
                  </div>
                  <div className="tvd-row-ctrl">
                    <select
                      className="tvd-select"
                      value={draftTheme}
                      onChange={(e) => setDraftTheme(e.target.value)}
                    >
                      <option value="gray">{lang === "vi" ? "Xám (TradingView)" : "Gray (TradingView)"}</option>
                      <option value="dark">{lang === "vi" ? "Tối (Dark)" : "Dark"}</option>
                    </select>
                  </div>
                </div>
                <div className="tvd-row">
                  <div className="tvd-row-label">
                    <span>{lang === "vi" ? "Chế độ mặc định" : "Default tool mode"}</span>
                    <span className="tvd-help" title={lang === "vi" ? "Overlay cho phép vẽ không giới hạn" : "Overlay enables unlimited local drawings"}>?</span>
                  </div>
                  <div className="tvd-row-ctrl">
                    <select
                      className="tvd-select"
                      value={draftMode ? "overlay" : "tv"}
                      onChange={(e) => setDraftMode(e.target.value === "overlay")}
                    >
                      <option value="overlay">{lang === "vi" ? "Overlay (Tùy chỉnh)" : "Overlay (Custom)"}</option>
                      <option value="tv">TradingView Native</option>
                    </select>
                  </div>
                </div>
                <div className="tvd-row">
                  <label className="tvd-check-row">
                    <input
                      type="checkbox"
                      className="tvd-checkbox"
                      checked={draftCfg.autoStartExpanded}
                      onChange={(e) => setDraftCfg((p) => ({ ...p, autoStartExpanded: e.target.checked }))}
                    />
                    <span>{lang === "vi" ? "Tự mở thanh công cụ khi bật TradingView" : "Expand toolbar on startup"}</span>
                  </label>
                </div>

                <div className="tvd-sec-title" style={{ marginTop: "6px" }}>{lang === "vi" ? "HÀNH VI VẼ" : "DRAWING BEHAVIOR"}</div>
                <div className="tvd-row">
                  <label className="tvd-check-row">
                    <input
                      type="checkbox"
                      className="tvd-checkbox"
                      checked={draftCfg.stayInDrawingMode}
                      onChange={(e) => setDraftCfg((p) => ({ ...p, stayInDrawingMode: e.target.checked }))}
                    />
                    <span>{lang === "vi" ? "Giữ công cụ khi vẽ liên tiếp" : "Stay in drawing mode"}</span>
                  </label>
                </div>
                <div className="tvd-row">
                  <label className="tvd-check-row">
                    <input
                      type="checkbox"
                      className="tvd-checkbox"
                      checked={draftCfg.showPriceLabels}
                      onChange={(e) => setDraftCfg((p) => ({ ...p, showPriceLabels: e.target.checked }))}
                    />
                    <span>{lang === "vi" ? "Hiện nhãn giá trên trục phải" : "Show price labels on axis"}</span>
                  </label>
                </div>
              </>
            )}

            {tab === "defaults" && (
              <>
                <div className="tvd-sec-title">{lang === "vi" ? "NÉT & MÀU NỀN" : "STROKE & FILL"}</div>
                <div className="tvd-row">
                  <div className="tvd-row-label">{lang === "vi" ? "Đường nét" : "Line"}</div>
                  <div className="tvd-row-ctrl">
                    <ColorSwatchPicker color={draftCfg.color} onChange={(c) => setDraftCfg((p) => ({ ...p, color: c }))} />
                    <button
                      type="button"
                      className="tvd-icon-select"
                      onClick={() => setDraftCfg((p) => ({ ...p, lineWidth: (p.lineWidth % 4) + 1 }))}
                    >
                      <span>— {draftCfg.lineWidth}px</span>
                      <span>▾</span>
                    </button>
                    <button
                      type="button"
                      className="tvd-icon-select"
                      onClick={() => {
                        const next = draftCfg.lineStyle === "solid" ? "dash" : draftCfg.lineStyle === "dash" ? "dot" : "solid";
                        setDraftCfg((p) => ({ ...p, lineStyle: next }));
                      }}
                    >
                      <span>{draftCfg.lineStyle === "dash" ? "╌╌" : draftCfg.lineStyle === "dot" ? "┄┄" : "━━"}</span>
                      <span>▾</span>
                    </button>
                  </div>
                </div>
                <div className="tvd-row">
                  <div className="tvd-row-label">{lang === "vi" ? "Độ mờ nền" : "Background"}</div>
                  <div className="tvd-row-ctrl">
                    <input
                      type="range"
                      className="tvd-alpha-slider"
                      style={{ "--tvd-alpha-color": draftCfg.color }}
                      min="0.05"
                      max="0.55"
                      step="0.05"
                      value={draftCfg.fillOpacity}
                      onChange={(e) => setDraftCfg((p) => ({ ...p, fillOpacity: parseFloat(e.target.value) }))}
                    />
                  </div>
                </div>
                <div className="tvd-row">
                  <div className="tvd-row-label">Risk : Reward</div>
                  <div className="tvd-row-ctrl">
                    <select
                      className="tvd-select"
                      style={{ width: "120px" }}
                      value={String(draftCfg.rrRatio)}
                      onChange={(e) => setDraftCfg((p) => ({ ...p, rrRatio: parseFloat(e.target.value) }))}
                    >
                      <option value="1.5">1 : 1.5</option>
                      <option value="2">1 : 2.0</option>
                      <option value="3">1 : 3.0</option>
                    </select>
                  </div>
                </div>
                <div className="tvd-row">
                  <label className="tvd-check-row">
                    <input
                      type="checkbox"
                      className="tvd-checkbox"
                      checked={draftCfg.showMidline}
                      onChange={(e) => setDraftCfg((p) => ({ ...p, showMidline: e.target.checked }))}
                    />
                    <span>{lang === "vi" ? "Đường giữa (Middle line)" : "Middle line"}</span>
                  </label>
                </div>
              </>
            )}

            {tab === "shortcuts" && (
              <>
                <div className="tvd-sec-title">{lang === "vi" ? "PHÍM TẮT CHUNG" : "GENERAL SHORTCUTS"}</div>
                {shortcutLabels.map(([key, label]) => (
                  <div key={key} className="tvd-row">
                    <div className="tvd-row-label" style={{ flex: "1" }}>{label}</div>
                    <button
                      type="button"
                      className={`tvd-kbd${recordingKey === key ? " recording" : ""}`}
                      onClick={() => setRecordingKey(key)}
                    >
                      {recordingKey === key ? (lang === "vi" ? "Nhấn phím..." : "Press keys...") : (draftCfg.shortcuts[key] || "—")}
                    </button>
                  </div>
                ))}
              </>
            )}

            {tab === "data" && (
              <>
                <div className="tvd-sec-title">{lang === "vi" ? "SAO LƯU & ĐỒNG BỘ" : "BACKUP & RESET"}</div>
                <div className="tvd-row">
                  <button type="button" className="tvd-btn-sec" onClick={onExportJson}>
                    {lang === "vi" ? "Xuất JSON (tv-drawings.json)" : "Export JSON"}
                  </button>
                  <button type="button" className="tvd-btn-sec" onClick={() => fileInputRef.current && fileInputRef.current.click()}>
                    {lang === "vi" ? "Nhập JSON" : "Import JSON"}
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="application/json,.json"
                    style={{ display: "none" }}
                    onChange={(e) => {
                      const f = e.target.files && e.target.files[0];
                      if (f) onImportJson(f);
                      e.target.value = "";
                    }}
                  />
                </div>
                <div className="tvd-row">
                  <button type="button" className="tvd-btn-sec danger" onClick={onClearTicker}>
                    {lang === "vi" ? "Xóa hình trên mã này" : "Clear drawings on ticker"}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>

        <div className="tvd-modal-footer">
          <button
            type="button"
            className="tvd-btn-sec"
            onClick={() => {
              onResetDefaults();
              onClose();
            }}
          >
            {lang === "vi" ? "Khôi phục mặc định" : "Reset Defaults"}
          </button>
          <div style={{ display: "flex", gap: "8px" }}>
            <button type="button" className="tvd-btn-sec" onClick={onClose}>
              {lang === "vi" ? "Hủy" : "Cancel"}
            </button>
            <button type="button" className="tvd-btn-pri" onClick={handleCommit}>
              {lang === "vi" ? "Đồng ý" : "Ok"}
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

export function ShapeSettingsModal({
  lang,
  shape,
  priceBounds,
  candleCount,
  onCommit,
  onClose
}) {
  const [draft, setDraft] = useState(() => ({
    ...shape,
    vis: shape.vis || { low: true, mid: true, high: true },
    fontSize: shape.fontSize || 12,
    fillOpacity: shape.fillOpacity ?? 0.2,
    rrRatio: shape.rrRatio || 2,
    showMidline: shape.showMidline !== false,
    showBorder: shape.showBorder !== false,
    showFill: shape.showFill !== false
  }));
  const [tab, setTab] = useState(shape.type === "text" ? "text" : "style");
  const [renaming, setRenaming] = useState(false);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const dragRef = useRef(null);

  useEffect(() => {
    function onMove(e) {
      if (!dragRef.current) return;
      setPos({
        x: dragRef.current.origX + (e.clientX - dragRef.current.startX),
        y: dragRef.current.origY + (e.clientY - dragRef.current.startY)
      });
    }
    function onUp() {
      dragRef.current = null;
    }
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
  }, []);

  function startDrag(e) {
    if (e.target.closest("button, input")) return;
    dragRef.current = { startX: e.clientX, startY: e.clientY, origX: pos.x, origY: pos.y };
  }

  const span = priceBounds.max - priceBounds.min;
  const wyToPrice = (wy) => +(priceBounds.max - wy * span).toFixed(2);
  const priceToWy = (p) => Math.max(0.01, Math.min(0.99, (priceBounds.max - p) / span));

  const hasInputs = ["long", "short", "fib"].includes(draft.type);
  const tabDefs = [
    ...(hasInputs ? [{ id: "inputs", label: lang === "vi" ? "Đầu vào" : "Inputs" }] : []),
    ...(draft.type !== "text" ? [{ id: "style", label: lang === "vi" ? "Định dạng" : "Style" }] : []),
    { id: "text", label: lang === "vi" ? "Văn bản" : "Text" },
    { id: "coords", label: lang === "vi" ? "Tọa độ" : "Coordinates" },
    { id: "vis", label: lang === "vi" ? "Hiển thị" : "Visibility" }
  ];

  const toolNamesVi = {
    rect: "Hình chữ nhật",
    trend: "Đường xu hướng",
    hline: "Đường ngang",
    vline: "Đường dọc",
    channel: "Kênh song song",
    fib: "Fibonacci thoái lui",
    long: "Lệnh Mua (Long)",
    short: "Lệnh Bán (Short)",
    circle: "Hình Elip",
    text: "Văn bản"
  };

  const titleLabel = draft.name || (lang === "vi" ? (toolNamesVi[draft.type] || draft.type.toUpperCase()) : draft.type.toUpperCase());

  return (
    <div className="tvd-modal-backdrop" onClick={onClose}>
      <motion.div
        className="tvd-modal"
        style={{ x: pos.x, y: pos.y }}
        initial={{ opacity: 0, scale: 0.96, y: -4 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: -4 }}
        transition={{ duration: 0.15 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="tvd-modal-header" onPointerDown={startDrag}>
          <div className="tvd-modal-title-wrap">
            {renaming ? (
              <input
                type="text"
                className="tvd-title-input"
                autoFocus
                value={draft.name || ""}
                placeholder={titleLabel}
                onChange={(e) => setDraft((p) => ({ ...p, name: e.target.value }))}
                onBlur={() => setRenaming(false)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === "Escape") setRenaming(false);
                }}
              />
            ) : (
              <>
                <span className="tvd-modal-title" onDoubleClick={() => setRenaming(true)}>
                  {titleLabel}
                </span>
                <button type="button" className="tvd-rename-btn" title="Rename" onClick={() => setRenaming(true)}>
                  <AppIcon name="rename" />
                </button>
              </>
            )}
          </div>
          <button type="button" className="tvd-btn" onClick={onClose}>
            <AppIcon name="close" />
          </button>
        </div>

        <div className="tvd-tabs">
          {tabDefs.map((td) => (
            <button
              key={td.id}
              type="button"
              className={`tvd-tab${tab === td.id ? " active" : ""}`}
              onClick={() => setTab(td.id)}
            >
              {td.label}
            </button>
          ))}
        </div>

        <div className="tvd-modal-body">
          {tab === "inputs" && (
            <>
              {(draft.type === "long" || draft.type === "short") && (
                <div className="tvd-row">
                  <div className="tvd-row-label">Risk : Reward</div>
                  <div className="tvd-row-ctrl">
                    <input
                      type="number"
                      step="0.5"
                      min="0.5"
                      max="10"
                      className="tvd-input"
                      style={{ width: "100px" }}
                      value={draft.rrRatio}
                      onChange={(e) => setDraft((p) => ({ ...p, rrRatio: Math.max(0.5, parseFloat(e.target.value) || 2) }))}
                    />
                  </div>
                </div>
              )}
              {draft.type === "fib" && (
                <div className="tvd-row">
                  <label className="tvd-check-row">
                    <input
                      type="checkbox"
                      className="tvd-checkbox"
                      checked={!!draft.fibExtra}
                      onChange={(e) => setDraft((p) => ({ ...p, fibExtra: e.target.checked }))}
                    />
                    <span>{lang === "vi" ? "Hiện mốc 0.786 OTE" : "Show 0.786 OTE level"}</span>
                  </label>
                </div>
              )}
            </>
          )}

          {tab === "style" && (
            <>
              <div className="tvd-row">
                <div className="tvd-row-label">{lang === "vi" ? "Viền" : "Border"}</div>
                <div className="tvd-row-ctrl">
                  <input
                    type="checkbox"
                    className="tvd-checkbox"
                    checked={draft.showBorder}
                    onChange={(e) => setDraft((p) => ({ ...p, showBorder: e.target.checked }))}
                  />
                  <ColorSwatchPicker color={draft.color || "#2962ff"} onChange={(c) => setDraft((p) => ({ ...p, color: c }))} />
                  <button
                    type="button"
                    className="tvd-icon-select"
                    onClick={() => setDraft((p) => ({ ...p, lineWidth: ((p.lineWidth || 2) % 4) + 1 }))}
                  >
                    <span>— {draft.lineWidth || 2}px</span>
                    <span>▾</span>
                  </button>
                  <button
                    type="button"
                    className="tvd-icon-select"
                    onClick={() => {
                      const next = draft.lineStyle === "solid" ? "dash" : draft.lineStyle === "dash" ? "dot" : "solid";
                      setDraft((p) => ({ ...p, lineStyle: next }));
                    }}
                  >
                    <span>{draft.lineStyle === "dash" ? "╌╌" : draft.lineStyle === "dot" ? "┄┄" : "━━"}</span>
                    <span>▾</span>
                  </button>
                </div>
              </div>

              <div className="tvd-row">
                <div className="tvd-row-label">{lang === "vi" ? "Mở rộng" : "Extend"}</div>
                <div className="tvd-row-ctrl">
                  <select
                    className="tvd-select"
                    value={draft.extendRight ? "right" : "none"}
                    onChange={(e) => setDraft((p) => ({ ...p, extendRight: e.target.value === "right" }))}
                  >
                    <option value="none">{lang === "vi" ? "Không mở rộng" : "None"}</option>
                    <option value="right">{lang === "vi" ? "Mở rộng sang phải" : "Extend Right"}</option>
                  </select>
                </div>
              </div>

              <div className="tvd-row">
                <div className="tvd-row-label">{lang === "vi" ? "Màu nền" : "Background"}</div>
                <div className="tvd-row-ctrl">
                  <input
                    type="checkbox"
                    className="tvd-checkbox"
                    checked={draft.showFill}
                    onChange={(e) => setDraft((p) => ({ ...p, showFill: e.target.checked }))}
                  />
                  <input
                    type="range"
                    className="tvd-alpha-slider"
                    style={{ "--tvd-alpha-color": draft.color || "#2962ff" }}
                    min="0.05"
                    max="0.55"
                    step="0.05"
                    value={draft.fillOpacity}
                    onChange={(e) => setDraft((p) => ({ ...p, fillOpacity: parseFloat(e.target.value) }))}
                  />
                </div>
              </div>

              {(draft.type === "rect" || draft.type === "channel") && (
                <div className="tvd-row">
                  <div className="tvd-row-label">{lang === "vi" ? "Đường giữa" : "Middle line"}</div>
                  <div className="tvd-row-ctrl">
                    <input
                      type="checkbox"
                      className="tvd-checkbox"
                      checked={draft.showMidline}
                      onChange={(e) => setDraft((p) => ({ ...p, showMidline: e.target.checked }))}
                    />
                  </div>
                </div>
              )}
            </>
          )}

          {tab === "text" && (
            <>
              <div className="tvd-row">
                <div className="tvd-row-label">{lang === "vi" ? "Nội dung" : "Text"}</div>
                <div className="tvd-row-ctrl">
                  <input
                    type="text"
                    className="tvd-input"
                    style={{ flex: 1 }}
                    value={draft.label || ""}
                    placeholder="$$$ / Note..."
                    onChange={(e) => setDraft((p) => ({ ...p, label: e.target.value }))}
                  />
                </div>
              </div>
              <div className="tvd-row">
                <div className="tvd-row-label">{lang === "vi" ? "Cỡ chữ" : "Font Size"}</div>
                <div className="tvd-row-ctrl">
                  <input
                    type="number"
                    min="10"
                    max="20"
                    className="tvd-input"
                    style={{ width: "84px" }}
                    value={draft.fontSize}
                    onChange={(e) => setDraft((p) => ({ ...p, fontSize: Math.max(10, Math.min(20, parseInt(e.target.value, 10) || 12)) }))}
                  />
                  <label className="tvd-check-row" style={{ marginLeft: "8px" }}>
                    <input
                      type="checkbox"
                      className="tvd-checkbox"
                      checked={draft.bold !== false}
                      onChange={(e) => setDraft((p) => ({ ...p, bold: e.target.checked }))}
                    />
                    <span>{lang === "vi" ? "In đậm" : "Bold"}</span>
                  </label>
                </div>
              </div>
            </>
          )}

          {tab === "coords" && (
            <>
              <div className="tvd-row">
                <div className="tvd-row-label">#1 (Price / Bar)</div>
                <div className="tvd-row-ctrl">
                  <input
                    type="number"
                    step="10"
                    className="tvd-input"
                    style={{ width: "110px" }}
                    value={wyToPrice(draft.y1)}
                    onChange={(e) => setDraft((p) => ({ ...p, y1: priceToWy(parseFloat(e.target.value) || wyToPrice(p.y1)) }))}
                  />
                  <input
                    type="number"
                    min="1"
                    max={candleCount}
                    className="tvd-input"
                    style={{ width: "76px" }}
                    value={Math.round(draft.x1 * candleCount)}
                    onChange={(e) => setDraft((p) => ({ ...p, x1: Math.max(0, Math.min(1, (parseInt(e.target.value, 10) || 1) / candleCount)) }))}
                  />
                </div>
              </div>
              {draft.type !== "hline" && draft.type !== "text" && (
                <div className="tvd-row">
                  <div className="tvd-row-label">#2 (Price / Bar)</div>
                  <div className="tvd-row-ctrl">
                    <input
                      type="number"
                      step="10"
                      className="tvd-input"
                      style={{ width: "110px" }}
                      value={wyToPrice(draft.y2)}
                      onChange={(e) => setDraft((p) => ({ ...p, y2: priceToWy(parseFloat(e.target.value) || wyToPrice(p.y2)) }))}
                    />
                    <input
                      type="number"
                      min="1"
                      max={candleCount}
                      className="tvd-input"
                      style={{ width: "76px" }}
                      value={Math.round(draft.x2 * candleCount)}
                      onChange={(e) => setDraft((p) => ({ ...p, x2: Math.max(0, Math.min(1, (parseInt(e.target.value, 10) || 1) / candleCount)) }))}
                    />
                  </div>
                </div>
              )}
            </>
          )}

          {tab === "vis" && (
            <>
              <div className="tvd-row">
                <label className="tvd-check-row">
                  <input
                    type="checkbox"
                    className="tvd-checkbox"
                    checked={draft.vis.low}
                    onChange={(e) => setDraft((p) => ({ ...p, vis: { ...p.vis, low: e.target.checked } }))}
                  />
                  <span>1m – 30m</span>
                </label>
              </div>
              <div className="tvd-row">
                <label className="tvd-check-row">
                  <input
                    type="checkbox"
                    className="tvd-checkbox"
                    checked={draft.vis.mid}
                    onChange={(e) => setDraft((p) => ({ ...p, vis: { ...p.vis, mid: e.target.checked } }))}
                  />
                  <span>1h – 4h</span>
                </label>
              </div>
              <div className="tvd-row">
                <label className="tvd-check-row">
                  <input
                    type="checkbox"
                    className="tvd-checkbox"
                    checked={draft.vis.high}
                    onChange={(e) => setDraft((p) => ({ ...p, vis: { ...p.vis, high: e.target.checked } }))}
                  />
                  <span>D – W</span>
                </label>
              </div>
            </>
          )}
        </div>

        <div className="tvd-modal-footer">
          <button
            type="button"
            className="tvd-btn-sec"
            onClick={() => setDraft((p) => ({ ...p, color: "#2962ff", lineWidth: 2, lineStyle: "solid", fillOpacity: 0.2 }))}
          >
            {lang === "vi" ? "Mẫu ▾" : "Template ▾"}
          </button>
          <div style={{ display: "flex", gap: "8px" }}>
            <button type="button" className="tvd-btn-sec" onClick={onClose}>
              {lang === "vi" ? "Hủy" : "Cancel"}
            </button>
            <button
              type="button"
              className="tvd-btn-pri"
              onClick={() => {
                onCommit(draft);
                onClose();
              }}
            >
              {lang === "vi" ? "Đồng ý" : "Ok"}
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

export const INDICATOR_CATALOG = [
  {
    type: "ema20",
    name: "Moving Average Exponential (20)",
    shortName: "EMA 20",
    category: "trend",
    color: "#2962ff",
    descEn: "20-period Exponential Moving Average",
    descVi: "Đường trung bình lũy thừa chu kỳ 20"
  },
  {
    type: "ema50",
    name: "Moving Average Exponential (50)",
    shortName: "EMA 50",
    category: "trend",
    color: "#f59e0b",
    descEn: "50-period Exponential Moving Average",
    descVi: "Đường trung bình lũy thừa chu kỳ 50"
  },
  {
    type: "sma20",
    name: "Moving Average Simple (20)",
    shortName: "SMA 20",
    category: "trend",
    color: "#26a69a",
    descEn: "20-period Simple Moving Average",
    descVi: "Đường trung bình giản đơn chu kỳ 20"
  },
  {
    type: "bb",
    name: "Bollinger Bands (20, 2)",
    shortName: "BB 20 2",
    category: "volatility",
    color: "#2962ff",
    descEn: "Upper, basis, and lower volatility bands",
    descVi: "Dải biến động trên, giữa và dưới"
  },
  {
    type: "donchian",
    name: "Donchian Channels (20)",
    shortName: "DC 20",
    category: "volatility",
    color: "#089981",
    descEn: "20-bar highest high and lowest low channel",
    descVi: "Kênh đỉnh cao nhất và đáy thấp nhất 20 nến"
  },
  {
    type: "vwap",
    name: "Session VWAP",
    shortName: "VWAP",
    category: "volume",
    color: "#ab47bc",
    descEn: "Volume Weighted Average Price",
    descVi: "Giá trung bình gia quyền theo khối lượng"
  },
  {
    type: "smc_swings",
    name: "Smart Money Concepts — Swings",
    shortName: "SMC Swings",
    category: "community",
    color: "#7c5cff",
    descEn: "Community PineTS swing highs & lows",
    descVi: "Đỉnh đáy cấu trúc thị trường PineTS"
  }
];

export function IndicatorModal({
  lang,
  indicators,
  onAddIndicator,
  onToggleIndicator,
  onRemoveIndicator,
  onClose
}) {
  const [section, setSection] = useState("all");
  const [query, setQuery] = useState("");
  const [favs, setFavs] = useState(() => new Set(["ema20", "bb", "smc_swings"]));

  const toggleFav = (type, e) => {
    e.stopPropagation();
    setFavs((prev) => {
      const next = new Set(prev);
      if (next.has(type)) next.delete(type);
      else next.add(type);
      return next;
    });
  };

  const builtInCount = INDICATOR_CATALOG.filter((d) => d.category !== "community").length;
  const communityCount = INDICATOR_CATALOG.filter((d) => d.category === "community").length;

  const navGroups = [
    {
      label: lang === "vi" ? "Cá nhân" : "Personal",
      items: [
        { id: "fav", label: lang === "vi" ? "Yêu thích" : "Favorites", badge: favs.size || null },
        { id: "active", label: lang === "vi" ? "Đang bật" : "Active", badge: indicators.length }
      ]
    },
    {
      label: lang === "vi" ? "Tích hợp" : "Built-in",
      items: [
        { id: "all", label: lang === "vi" ? "Kỹ thuật" : "Technicals", badge: builtInCount },
        { id: "trend", label: lang === "vi" ? "Xu hướng" : "Trend" },
        { id: "volatility", label: lang === "vi" ? "Biến động" : "Volatility" },
        { id: "volume", label: lang === "vi" ? "Khối lượng" : "Volume" }
      ]
    },
    {
      label: lang === "vi" ? "Cộng đồng" : "Community",
      items: [
        { id: "community", label: lang === "vi" ? "Kịch bản cộng đồng" : "Community Scripts", badge: communityCount }
      ]
    }
  ];

  const q = query.trim().toLowerCase();
  const filteredCatalog = INDICATOR_CATALOG.filter((item) => {
    if (section === "fav" && !favs.has(item.type)) return false;
    if (section === "all" && item.category === "community") return false;
    if (["trend", "volatility", "volume", "community"].includes(section) && item.category !== section) return false;
    if (q) {
      return (
        item.name.toLowerCase().includes(q) ||
        item.shortName.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="tvd-modal-backdrop tvd-ind-backdrop" onMouseDown={onClose}>
      <motion.div
        className="tvd-modal tvd-ind-dialog"
        initial={{ opacity: 0, scale: 0.96, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 8 }}
        transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="tvd-ind-header">
          <span className="tvd-ind-title">{lang === "vi" ? "Chỉ báo" : "Indicators"}</span>
          <button type="button" className="tvd-ind-close" onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>

        <div className="tvd-ind-search-bar">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input
            type="text"
            className="tvd-ind-search-input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={lang === "vi" ? "Tìm chỉ báo..." : "Search indicators..."}
          />
        </div>

        <div className="tvd-ind-body">
          <aside className="tvd-ind-sidebar">
            {navGroups.map((group) => (
              <div key={group.label} className="tvd-ind-nav-group">
                <div className="tvd-ind-nav-label">{group.label}</div>
                {group.items.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={`tvd-ind-nav-item${section === item.id ? " active" : ""}`}
                    onClick={() => setSection(item.id)}
                  >
                    <span>{item.label}</span>
                    {item.badge != null && <span className="tvd-ind-nav-badge">{item.badge}</span>}
                  </button>
                ))}
              </div>
            ))}
          </aside>

          <div className="tvd-ind-main">
            {section === "active" ? (
              indicators.length === 0 ? (
                <div className="tvd-ind-empty">
                  {lang === "vi" ? "Chưa có chỉ báo nào đang bật." : "No active indicators on this chart."}
                </div>
              ) : (
                indicators.map((inst) => {
                  const meta = INDICATOR_CATALOG.find((c) => c.type === inst.type);
                  return (
                    <div key={inst.id} className="tvd-ind-row active-row">
                      <span className="tvd-ind-dot" style={{ background: meta ? meta.color : "#2962ff" }} />
                      <div className="tvd-ind-row-info">
                        <span className="tvd-ind-row-name">{meta ? meta.name : inst.type}</span>
                        <span className="tvd-ind-row-desc">{meta ? meta.shortName : ""}</span>
                      </div>
                      <div className="tvd-ind-row-actions">
                        <button
                          type="button"
                          className="tvd-ind-icon-btn"
                          title={inst.visible ? (lang === "vi" ? "Ẩn" : "Hide") : (lang === "vi" ? "Hiện" : "Show")}
                          onClick={() => onToggleIndicator(inst.id)}
                        >
                          <AppIcon name={inst.visible ? "eyeOpen" : "eyeOff"} size={14} />
                        </button>
                        <button
                          type="button"
                          className="tvd-ind-icon-btn danger"
                          title={lang === "vi" ? "Xóa" : "Remove"}
                          onClick={() => onRemoveIndicator(inst.id)}
                        >
                          ×
                        </button>
                      </div>
                    </div>
                  );
                })
              )
            ) : filteredCatalog.length === 0 ? (
              <div className="tvd-ind-empty">
                {lang === "vi" ? "Không tìm thấy chỉ báo phù hợp." : "No matching indicators found."}
              </div>
            ) : (
              filteredCatalog.map((item) => {
                const count = indicators.filter((x) => x.type === item.type).length;
                const isFav = favs.has(item.type);
                return (
                  <div
                    key={item.type}
                    className="tvd-ind-row"
                    onClick={() => onAddIndicator(item.type)}
                  >
                    <button
                      type="button"
                      className={`tvd-ind-star${isFav ? " active" : ""}`}
                      onClick={(e) => toggleFav(item.type, e)}
                      aria-label="Favorite"
                    >
                      ★
                    </button>
                    <span className="tvd-ind-dot" style={{ background: item.color }} />
                    <div className="tvd-ind-row-info">
                      <span className="tvd-ind-row-name">{item.name}</span>
                      <span className="tvd-ind-row-desc">{lang === "vi" ? item.descVi : item.descEn}</span>
                    </div>
                    {count > 0 && <span className="tvd-ind-added-pill">×{count}</span>}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </motion.div>
    </div>
  );
}
