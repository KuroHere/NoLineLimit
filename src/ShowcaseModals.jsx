import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { AppIcon } from "./AppIcons.jsx";

const COLORS = ["#2962ff", "#ef4444", "#10b981", "#8b5cf6", "#f59e0b", "#18181b", "#ffffff"];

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

export function GlobalSettingsModal({
  lang,
  config,
  setConfig,
  chartTheme,
  setChartTheme,
  onExportJson,
  onImportJson,
  onClearTicker,
  onResetDefaults,
  onClose
}) {
  const [tab, setTab] = useState("general");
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
        setConfig((prev) => ({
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
      setConfig((prev) => ({
        ...prev,
        shortcuts: { ...prev.shortcuts, [recordingKey]: combo }
      }));
      setRecordingKey(null);
    }
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [recordingKey, setConfig]);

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

  const tabs = [
    { id: "general", label: lang === "vi" ? "Chung" : "General" },
    { id: "defaults", label: lang === "vi" ? "Mặc định" : "Defaults" },
    { id: "shortcuts", label: lang === "vi" ? "Phím tắt" : "Shortcuts" },
    { id: "data", label: lang === "vi" ? "Dữ liệu & Đồng bộ" : "Data & Sync" }
  ];

  const shortcutLabels = [
    ["toggleMode", lang === "vi" ? "Đổi Overlay / TV" : "Toggle Overlay / TV"],
    ["undo", "Undo"],
    ["redo", "Redo"],
    ["duplicate", lang === "vi" ? "Nhân bản hình chọn" : "Duplicate selected"],
    ["deleteSelected", lang === "vi" ? "Xóa hình chọn" : "Delete selected"],
    ["trend", "Trendline"],
    ["hline", "Horizontal Line"],
    ["fib", "Fib Retracement"]
  ];

  return (
    <div className="tvd-modal-backdrop" onClick={onClose}>
      <motion.div
        className="tvd-modal tvd-global-modal"
        style={{ x: pos.x, y: pos.y }}
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        transition={{ duration: 0.16 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="tvd-modal-header" onPointerDown={startDrag}>
          <div className="tvd-modal-title">{lang === "vi" ? "Cài đặt NoLineLimit" : "NoLineLimit Settings"}</div>
          <button type="button" className="tvd-btn" onClick={onClose}>
            <AppIcon name="close" />
          </button>
        </div>

        <div className="tvd-modal-split">
          <div className="tvd-modal-sidebar">
            {tabs.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`tvd-nav-item${tab === item.id ? " active" : ""}`}
                onClick={() => setTab(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="tvd-modal-content">
            {tab === "general" && (
              <div className="tvd-sec-list">
                <div className="tvd-sec-hdr">{lang === "vi" ? "Giao diện & Chế độ" : "Application"}</div>
                <div className="tvd-form-row">
                  <span>{lang === "vi" ? "Nền biểu đồ" : "Chart Theme"}</span>
                  <button type="button" className="tvd-pop-chip" onClick={() => setChartTheme((p) => (p === "gray" ? "dark" : "gray"))}>
                    {chartTheme === "gray" ? "Gray" : "Dark"}
                  </button>
                </div>
                <label className="tvd-form-row">
                  <span>{lang === "vi" ? "Giữ công cụ sau khi vẽ" : "Stay in drawing mode"}</span>
                  <input
                    type="checkbox"
                    checked={config.stayInDrawingMode}
                    onChange={(e) => setConfig((p) => ({ ...p, stayInDrawingMode: e.target.checked }))}
                  />
                </label>
                <label className="tvd-form-row">
                  <span>{lang === "vi" ? "Hiện nhãn giá trên trục" : "Show price labels on axis"}</span>
                  <input
                    type="checkbox"
                    checked={config.showPriceLabels}
                    onChange={(e) => setConfig((p) => ({ ...p, showPriceLabels: e.target.checked }))}
                  />
                </label>
                <label className="tvd-form-row">
                  <span>{lang === "vi" ? "Tự mở thanh công cụ" : "Expand toolbar on startup"}</span>
                  <input
                    type="checkbox"
                    checked={config.autoStartExpanded}
                    onChange={(e) => setConfig((p) => ({ ...p, autoStartExpanded: e.target.checked }))}
                  />
                </label>
              </div>
            )}

            {tab === "defaults" && (
              <div className="tvd-sec-list">
                <div className="tvd-sec-hdr">{lang === "vi" ? "Nét vẽ & Tô màu mặc định" : "Stroke & Fill"}</div>
                <div className="tvd-form-row">
                  <span>{lang === "vi" ? "Màu nét" : "Line Color"}</span>
                  <div className="tvd-color-row">
                    {COLORS.map((c) => (
                      <button
                        key={c}
                        type="button"
                        className={`tvd-swatch${config.color === c ? " active" : ""}`}
                        style={{ background: c }}
                        onClick={() => setConfig((p) => ({ ...p, color: c }))}
                      />
                    ))}
                  </div>
                </div>
                <div className="tvd-form-row">
                  <span>{lang === "vi" ? "Độ dày nét" : "Line Width"}</span>
                  <button
                    type="button"
                    className="tvd-pop-chip"
                    onClick={() => setConfig((p) => ({ ...p, lineWidth: (p.lineWidth % 4) + 1 }))}
                  >
                    {config.lineWidth}px
                  </button>
                </div>
                <div className="tvd-form-row">
                  <span>{lang === "vi" ? "Độ mờ nền (Fill)" : "Fill Opacity"}</span>
                  <input
                    type="range"
                    min="0.05"
                    max="0.55"
                    step="0.05"
                    value={config.fillOpacity}
                    onChange={(e) => setConfig((p) => ({ ...p, fillOpacity: parseFloat(e.target.value) }))}
                  />
                </div>
                <div className="tvd-form-row">
                  <span>Risk : Reward Ratio</span>
                  <button
                    type="button"
                    className="tvd-pop-chip"
                    onClick={() => setConfig((p) => ({ ...p, rrRatio: p.rrRatio === 2 ? 3 : p.rrRatio === 3 ? 1.5 : 2 }))}
                  >
                    1 : {config.rrRatio}
                  </button>
                </div>
                <label className="tvd-form-row">
                  <span>{lang === "vi" ? "Đường giữa (Middle line)" : "Middle line"}</span>
                  <input
                    type="checkbox"
                    checked={config.showMidline}
                    onChange={(e) => setConfig((p) => ({ ...p, showMidline: e.target.checked }))}
                  />
                </label>
              </div>
            )}

            {tab === "shortcuts" && (
              <div className="tvd-sec-list">
                <div className="tvd-sec-hdr">{lang === "vi" ? "Bấm để ghi tổ hợp phím mới" : "Click a shortcut to record new keys"}</div>
                {shortcutLabels.map(([key, label]) => (
                  <div key={key} className="tvd-form-row">
                    <span>{label}</span>
                    <button
                      type="button"
                      className={`tvd-kbd-btn${recordingKey === key ? " recording" : ""}`}
                      onClick={() => setRecordingKey(key)}
                    >
                      {recordingKey === key ? (lang === "vi" ? "Nhấn phím..." : "Press keys...") : (config.shortcuts[key] || "—")}
                    </button>
                  </div>
                ))}
              </div>
            )}

            {tab === "data" && (
              <div className="tvd-sec-list">
                <div className="tvd-sec-hdr">{lang === "vi" ? "Sao lưu & Đồng bộ JSON" : "Backup & Sync"}</div>
                <div className="tvd-btn-grid">
                  <button type="button" className="tvd-btn-sec" onClick={onExportJson}>
                    {lang === "vi" ? "Xuất tv-drawings.json" : "Export JSON"}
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
                  <button type="button" className="tvd-btn-sec danger" onClick={onClearTicker}>
                    {lang === "vi" ? "Xóa hình trên mã này" : "Clear drawings on ticker"}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="tvd-modal-footer">
          <button type="button" className="tvd-btn-sec" onClick={onResetDefaults}>
            {lang === "vi" ? "Khôi phục mặc định" : "Reset Defaults"}
          </button>
          <button type="button" className="tvd-btn-pri" onClick={onClose}>
            {lang === "vi" ? "Xong" : "Done"}
          </button>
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
    showMidline: shape.showMidline !== false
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

  const hasInputs = ["long", "short", "fib", "rect", "channel"].includes(draft.type);
  const tabDefs = [
    ...(hasInputs ? [{ id: "inputs", label: "Inputs" }] : []),
    ...(draft.type !== "text" ? [{ id: "style", label: "Style" }] : []),
    { id: "text", label: "Text" },
    { id: "coords", label: "Coordinates" },
    { id: "vis", label: "Visibility" }
  ];

  return (
    <div className="tvd-modal-backdrop" onClick={onClose}>
      <motion.div
        className="tvd-modal tvd-shape-modal"
        style={{ x: pos.x, y: pos.y }}
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        transition={{ duration: 0.16 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="tvd-modal-header" onPointerDown={startDrag}>
          <div className="tvd-title-wrap">
            {renaming ? (
              <input
                type="text"
                className="tvd-title-input"
                autoFocus
                value={draft.name || ""}
                placeholder={draft.type.toUpperCase()}
                onChange={(e) => setDraft((p) => ({ ...p, name: e.target.value }))}
                onBlur={() => setRenaming(false)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === "Escape") setRenaming(false);
                }}
              />
            ) : (
              <>
                <span className="tvd-modal-title" onDoubleClick={() => setRenaming(true)}>
                  {draft.name || draft.type.toUpperCase()}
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

        <div className="tvd-modal-content">
          {tab === "inputs" && (
            <div className="tvd-sec-list">
              {(draft.type === "long" || draft.type === "short") && (
                <div className="tvd-form-row">
                  <span>Risk : Reward Ratio</span>
                  <input
                    type="number"
                    step="0.5"
                    min="0.5"
                    max="10"
                    className="tvd-num-input"
                    value={draft.rrRatio}
                    onChange={(e) => setDraft((p) => ({ ...p, rrRatio: Math.max(0.5, parseFloat(e.target.value) || 2) }))}
                  />
                </div>
              )}
              {(draft.type === "rect" || draft.type === "channel") && (
                <label className="tvd-form-row">
                  <span>{lang === "vi" ? "Hiện đường giữa" : "Show middle line"}</span>
                  <input
                    type="checkbox"
                    checked={draft.showMidline}
                    onChange={(e) => setDraft((p) => ({ ...p, showMidline: e.target.checked }))}
                  />
                </label>
              )}
              {draft.type === "fib" && (
                <label className="tvd-form-row">
                  <span>{lang === "vi" ? "Hiện mốc 0.786 OTE" : "Show 0.786 OTE level"}</span>
                  <input
                    type="checkbox"
                    checked={!!draft.fibExtra}
                    onChange={(e) => setDraft((p) => ({ ...p, fibExtra: e.target.checked }))}
                  />
                </label>
              )}
            </div>
          )}

          {tab === "style" && (
            <div className="tvd-sec-list">
              <div className="tvd-form-row">
                <span>{lang === "vi" ? "Màu viền" : "Line Color"}</span>
                <div className="tvd-color-row">
                  {COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      className={`tvd-swatch${draft.color === c ? " active" : ""}`}
                      style={{ background: c }}
                      onClick={() => setDraft((p) => ({ ...p, color: c }))}
                    />
                  ))}
                </div>
              </div>
              <div className="tvd-form-row">
                <span>{lang === "vi" ? "Độ dày" : "Width"}</span>
                <button
                  type="button"
                  className="tvd-pop-chip"
                  onClick={() => setDraft((p) => ({ ...p, lineWidth: ((p.lineWidth || 2) % 4) + 1 }))}
                >
                  {draft.lineWidth || 2}px
                </button>
              </div>
              <div className="tvd-form-row">
                <span>{lang === "vi" ? "Kiểu nét" : "Line Style"}</span>
                <button
                  type="button"
                  className="tvd-pop-chip"
                  onClick={() => {
                    const next = draft.lineStyle === "solid" ? "dash" : draft.lineStyle === "dash" ? "dot" : "solid";
                    setDraft((p) => ({ ...p, lineStyle: next }));
                  }}
                >
                  {draft.lineStyle === "dash" ? "Dash ╌╌" : draft.lineStyle === "dot" ? "Dot ┄┄" : "Solid ━━"}
                </button>
              </div>
              <div className="tvd-form-row">
                <span>{lang === "vi" ? "Độ mờ nền" : "Fill Opacity"}</span>
                <input
                  type="range"
                  min="0.05"
                  max="0.55"
                  step="0.05"
                  value={draft.fillOpacity}
                  onChange={(e) => setDraft((p) => ({ ...p, fillOpacity: parseFloat(e.target.value) }))}
                />
              </div>
              <label className="tvd-form-row">
                <span>{lang === "vi" ? "Kéo dài sang phải" : "Extend Right"}</span>
                <input
                  type="checkbox"
                  checked={!!draft.extendRight}
                  onChange={(e) => setDraft((p) => ({ ...p, extendRight: e.target.checked }))}
                />
              </label>
            </div>
          )}

          {tab === "text" && (
            <div className="tvd-sec-list">
              <div className="tvd-form-row">
                <span>{lang === "vi" ? "Nội dung nhãn" : "Label"}</span>
                <input
                  type="text"
                  className="tvd-text-input"
                  value={draft.label || ""}
                  placeholder="$$$ / Note..."
                  onChange={(e) => setDraft((p) => ({ ...p, label: e.target.value }))}
                />
              </div>
              <div className="tvd-form-row">
                <span>{lang === "vi" ? "Cỡ chữ" : "Font Size"}</span>
                <input
                  type="number"
                  min="10"
                  max="20"
                  className="tvd-num-input"
                  value={draft.fontSize}
                  onChange={(e) => setDraft((p) => ({ ...p, fontSize: Math.max(10, Math.min(20, parseInt(e.target.value, 10) || 12)) }))}
                />
              </div>
              <label className="tvd-form-row">
                <span>{lang === "vi" ? "Chữ đậm" : "Bold"}</span>
                <input
                  type="checkbox"
                  checked={draft.bold !== false}
                  onChange={(e) => setDraft((p) => ({ ...p, bold: e.target.checked }))}
                />
              </label>
            </div>
          )}

          {tab === "coords" && (
            <div className="tvd-sec-list">
              <div className="tvd-form-row">
                <span>#1 Price</span>
                <input
                  type="number"
                  step="10"
                  className="tvd-num-input"
                  value={wyToPrice(draft.y1)}
                  onChange={(e) => setDraft((p) => ({ ...p, y1: priceToWy(parseFloat(e.target.value) || wyToPrice(p.y1)) }))}
                />
              </div>
              <div className="tvd-form-row">
                <span>#1 Bar</span>
                <input
                  type="number"
                  min="1"
                  max={candleCount}
                  className="tvd-num-input"
                  value={Math.round(draft.x1 * candleCount)}
                  onChange={(e) => setDraft((p) => ({ ...p, x1: Math.max(0, Math.min(1, (parseInt(e.target.value, 10) || 1) / candleCount)) }))}
                />
              </div>
              {draft.type !== "hline" && draft.type !== "text" && (
                <>
                  <div className="tvd-form-row">
                    <span>#2 Price</span>
                    <input
                      type="number"
                      step="10"
                      className="tvd-num-input"
                      value={wyToPrice(draft.y2)}
                      onChange={(e) => setDraft((p) => ({ ...p, y2: priceToWy(parseFloat(e.target.value) || wyToPrice(p.y2)) }))}
                    />
                  </div>
                  <div className="tvd-form-row">
                    <span>#2 Bar</span>
                    <input
                      type="number"
                      min="1"
                      max={candleCount}
                      className="tvd-num-input"
                      value={Math.round(draft.x2 * candleCount)}
                      onChange={(e) => setDraft((p) => ({ ...p, x2: Math.max(0, Math.min(1, (parseInt(e.target.value, 10) || 1) / candleCount)) }))}
                    />
                  </div>
                </>
              )}
            </div>
          )}

          {tab === "vis" && (
            <div className="tvd-sec-list">
              <label className="tvd-form-row">
                <span>1m – 30m</span>
                <input
                  type="checkbox"
                  checked={draft.vis.low}
                  onChange={(e) => setDraft((p) => ({ ...p, vis: { ...p.vis, low: e.target.checked } }))}
                />
              </label>
              <label className="tvd-form-row">
                <span>1h – 4h</span>
                <input
                  type="checkbox"
                  checked={draft.vis.mid}
                  onChange={(e) => setDraft((p) => ({ ...p, vis: { ...p.vis, mid: e.target.checked } }))}
                />
              </label>
              <label className="tvd-form-row">
                <span>D – W</span>
                <input
                  type="checkbox"
                  checked={draft.vis.high}
                  onChange={(e) => setDraft((p) => ({ ...p, vis: { ...p.vis, high: e.target.checked } }))}
                />
              </label>
            </div>
          )}
        </div>

        <div className="tvd-modal-footer">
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
            Ok
          </button>
        </div>
      </motion.div>
    </div>
  );
}
