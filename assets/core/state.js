(() => {
  if (window.__TV_DRAW_PRO__) {
    window.__TV_DRAW_PRO__.toggle();
    return;
  }

  function startOverlay() {
    if (window.__TV_DRAW_PRO__) return;

  const STORAGE_KEY = "tv_draw_pro_v1";
  const UI_STORAGE_KEY = "tv_draw_ui_v1";
  const CONFIG_STORAGE_KEY = "tv_draw_cfg_v1";
  const PRESETS_STORAGE_KEY = "tv_draw_tool_presets_v1";

  const DEFAULT_SHORTCUTS = {
    toggleMode: "Alt+Q",
    undo: "Ctrl+Z",
    redo: "Ctrl+Y",
    duplicate: "Ctrl+D",
    deleteSelected: "Delete",
    cancelDraw: "Escape",
    toggleStay: "",
    toggleMagnet: "",
    toggleLockAll: "",
    toggleHideAll: "",
    openSettings: "",
  };

  const GENERAL_SHORTCUT_IDS = Object.keys(DEFAULT_SHORTCUTS);

  const DEFAULT_CONFIG = {
    language: "en",
    autoStartExpanded: true,
    defaultMode: "overlay",
    color: "#2962ff",
    fillColor: "#2962ff",
    fillOpacity: 0.16,
    lineOpacity: 1.0,
    lineStyle: "solid",
    lineWidth: 2,
    rrRatio: 2.0,
    fontSize: 14,
    textColor: "#d1d4dc",
    boldText: false,
    extendLeft: false,
    extendRight: false,
    showMidline: true,
    showFibPrices: true,
    fibLevels: [0, 0.236, 0.382, 0.5, 0.618, 0.705, 0.786, 1],
    stayInDrawingMode: false,
    lockAll: false,
    showPriceLabels: true,
    favorites: ["trend", "hline", "fibo", "box", "channel", "long", "short", "text"],
    shortcuts: { ...DEFAULT_SHORTCUTS },
  };

  const I18N = {};

  function tr(key) {
    const lang = state.config.language === "vi" ? "vi" : "en";
    return (I18N[lang] && I18N[lang][key]) || (I18N.en && I18N.en[key]) || key;
  }

  function trTool(id) {
    const k = `tool_${id}`;
    const v = tr(k);
    return v !== k ? v : (TOOL_NAMES[id] || id);
  }

  function loadConfig() {
    try {
      const saved = JSON.parse(localStorage.getItem(CONFIG_STORAGE_KEY) || "{}");
      const cfg = Object.assign({}, DEFAULT_CONFIG, saved);
      cfg.shortcuts = Object.assign({}, DEFAULT_SHORTCUTS, saved.shortcuts || {});
      cfg.stayInDrawingMode = false;
      return cfg;
    } catch {
      return { ...DEFAULT_CONFIG, shortcuts: { ...DEFAULT_SHORTCUTS } };
    }
  }

  function saveConfig() {
    try {
      localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(state.config));
    } catch {}
  }

  function loadUiState() {
    try {
      return JSON.parse(localStorage.getItem(UI_STORAGE_KEY) || "{}");
    } catch {
      return {};
    }
  }

  function saveUiState(patch) {
    try {
      const cur = loadUiState();
      localStorage.setItem(UI_STORAGE_KEY, JSON.stringify(Object.assign(cur, patch)));
    } catch {}
  }

  const state = {
    visible: true,
    nativeTvMode: loadConfig().defaultMode === "tv",
    drawingsHidden: false,
    magnet: false,
    tool: "cursor",
    config: loadConfig(),
    toolPresets: {},
    ticker: "DEFAULT",
    timeframe: "",
    tfMinutes: null,
    db: {},
    history: {},
    redoStack: {},
    selectedId: null,
    selectedIds: new Set(),
    selectBox: null,
    hoverId: null,
    drag: null,
    draft: null,
    pathDraft: null,
    view: {
      pxPerPrice: null,
      refPrice: null,
      refY: null,
      panX: 0,
      scaleX: 1,
    },
  };

  function loadDb() {
    try {
      const disk = window.__TV_DRAW_DISK_SEED__;
      const local = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
      state.db = Object.assign({}, disk || {}, local || {});
    } catch {
      state.db = {};
    }
  }

  function pushHistory(customSnap) {
    const t = state.ticker;
    if (!state.history[t]) state.history[t] = [];
    const snap = customSnap || JSON.stringify(getShapes());
    const h = state.history[t];
    if (h.length && h[h.length - 1] === snap) return;
    h.push(snap);
    if (h.length > 60) h.shift();
    state.redoStack[t] = [];
  }

  function applyHistorySnapshot(snap) {
    try {
      const parsed = JSON.parse(snap);
      if (!Array.isArray(parsed)) return;
      state.db[state.ticker] = parsed;
      const validIds = new Set(parsed.map((s) => s.id));
      if (state.selectedId && !validIds.has(state.selectedId)) state.selectedId = null;
      state.selectedIds = new Set(Array.from(state.selectedIds).filter((id) => validIds.has(id)));
      saveDb();
      if (typeof refreshStatus === "function") refreshStatus();
      if (typeof refreshPropBar === "function") refreshPropBar();
    } catch {}
  }

  function undoAction() {
    const t = state.ticker;
    const h = state.history[t];
    if (!h || !h.length) return false;
    if (!state.redoStack[t]) state.redoStack[t] = [];
    state.redoStack[t].push(JSON.stringify(getShapes()));
    applyHistorySnapshot(h.pop());
    nllLog(`Undo (${getShapes().length} shapes)`);
    return true;
  }

  function redoAction() {
    const t = state.ticker;
    const r = state.redoStack[t];
    if (!r || !r.length) return false;
    if (!state.history[t]) state.history[t] = [];
    state.history[t].push(JSON.stringify(getShapes()));
    applyHistorySnapshot(r.pop());
    nllLog(`Redo (${getShapes().length} shapes)`);
    return true;
  }

  function tvPropsToOverlayProps(obj, toolId) {
    if (!obj || typeof obj !== "object") return null;
    const p = {};
    if (obj.linecolor || obj.color) p.color = obj.linecolor || obj.color;
    if (obj.backgroundColor || obj.fillColor) p.fillColor = obj.backgroundColor || obj.fillColor;
    if (typeof obj.transparency === "number") p.fillOpacity = Math.max(0, Math.min(1, 1 - obj.transparency / 100));
    if (obj.fillBackground === false) p.fillOpacity = 0;
    if (obj.showBorder === false) p.lineOpacity = 0;
    if (typeof obj.linewidth === "number") p.lineWidth = Math.max(1, Math.min(4, obj.linewidth));
    if (obj.linestyle === 1 || obj.linestyle === 2) p.lineStyle = obj.linestyle === 1 ? "dot" : "dash";
    else if (obj.linestyle === 0) p.lineStyle = "solid";
    if (typeof obj.extendLeft === "boolean") p.extendLeft = obj.extendLeft;
    if (typeof obj.extendRight === "boolean") p.extendRight = obj.extendRight;
    if (typeof obj.showMidline === "boolean") p.showMidline = obj.showMidline;
    if (typeof obj.middleLine === "boolean") p.showMidline = obj.middleLine;
    if (obj.midlineColor) p.midlineColor = obj.midlineColor;
    if (typeof obj.midlineWidth === "number") p.midlineWidth = obj.midlineWidth;
    if (typeof obj.fontsize === "number") p.fontSize = obj.fontsize;
    if (typeof obj.bold === "boolean") p.boldText = obj.bold;
    if (typeof obj.italic === "boolean") p.italicText = obj.italic;
    if (obj.textcolor) p.textColor = obj.textcolor;
    if (toolId === "fibo" || toolId === "fibext") {
      if (typeof obj.showPrices === "boolean") p.showFibPrices = obj.showPrices;
      if (typeof obj.showCoeffs === "boolean") p.showFibLevels = obj.showCoeffs;
      if (typeof obj.reverse === "boolean") p.fibReverse = obj.reverse;
      const lvls = [];
      const cols = {};
      for (let i = 1; i <= 24; i++) {
        const lv = obj[`level${i}`];
        if (lv && typeof lv === "object" && typeof lv.coeff === "number" && lv.visible) {
          lvls.push(lv.coeff);
          if (lv.color) cols[String(lv.coeff)] = lv.color;
        }
      }
      if (lvls.length) {
        p.fibLevels = lvls;
        if (Object.keys(cols).length) p.fibColors = cols;
      }
    }
    return Object.keys(p).length ? p : null;
  }

  function nllLog(msg) {
    try {
      if (typeof window.tvDrawLog === "function") window.tvDrawLog(String(msg));
    } catch {}
  }

  function saveCloudTemplate(toolId, name, content) {
    if (!toolId || !name || !content || typeof content !== "object") {
      nllLog(`Template skipped (${toolId}/${name}): invalid content (${typeof content})`);
      return false;
    }
    const mapped = tvPropsToOverlayProps(content, toolId);
    if (!mapped) {
      nllLog(`Template skipped (${toolId}/${name}): raw=${JSON.stringify(content).slice(0, 160)}`);
      return false;
    }
    let existing = {};
    try {
      existing = JSON.parse(localStorage.getItem("tv_draw_templates_v1") || "{}");
    } catch {}
    if (!existing[toolId]) existing[toolId] = {};
    const isNew = !existing[toolId][name];
    existing[toolId][name] = mapped;
    try {
      localStorage.setItem("tv_draw_templates_v1", JSON.stringify(existing));
    } catch {}
    if (isNew) nllLog(`Synced TV template: ${toolId} / ${name}`);
    return true;
  }

  (function installTvCloudTemplateHook() {
    if (window.__nllFetchHooked) return;
    window.__nllFetchHooked = true;
    const origFetch = typeof window.fetch === "function" ? window.fetch.bind(window) : null;
    const fetchedKeys = new Set();
    let lastAuthHeader = "";
    let lastBaseOrigin = `${location.origin}/drawing-templates/`;
    let lastClient = "tradingview.com";
    let lastUser = "";
    let usePathApi = true;

    const TV_REVERSE_TOOL_MAP = {
      trend: "LineToolTrendLine",
      ray: "LineToolRay",
      ext: "LineToolExtended",
      arrow: "LineToolArrow",
      hline: "LineToolHorzLine",
      hray: "LineToolHorzRay",
      vline: "LineToolVertLine",
      cross: "LineToolCrossLine",
      fibo: "LineToolFibRetracement",
      fibext: "LineToolFibExtension",
      box: "LineToolRectangle",
      channel: "LineToolParallelChannel",
      gannbox: "LineToolGannSquare",
      long: "LineToolRiskRewardLong",
      short: "LineToolRiskRewardShort",
      measure: "LineToolPriceRange",
      brush: "LineToolBrush",
      path: "LineToolPath",
      text: "LineToolText",
    };

    function extractAuthFromHeaders(headers) {
      if (!headers) return "";
      if (typeof Headers !== "undefined" && headers instanceof Headers) {
        return headers.get("authorization") || "";
      }
      if (Array.isArray(headers)) {
        for (const pair of headers) {
          if (pair && pair[0] && String(pair[0]).toLowerCase() === "authorization" && pair[1]) {
            return String(pair[1]);
          }
        }
        return "";
      }
      return headers.Authorization || headers.authorization || "";
    }

    function detectAuthHeader() {
      return lastAuthHeader || "";
    }

    function parseTemplateUrl(reqUrl) {
      const u = new URL(reqUrl, location.origin);
      const pathIdx = u.pathname.indexOf("/drawing-templates/");
      if (pathIdx !== -1) {
        const prefix = u.pathname.slice(0, pathIdx + "/drawing-templates/".length);
        const rest = u.pathname.slice(pathIdx + "/drawing-templates/".length);
        const parts = rest.split("/").filter(Boolean);
        return {
          u,
          isPath: true,
          baseOrigin: `${u.origin}${prefix}`,
          tvTool: decodeURIComponent(parts[0] || ""),
          tplName: decodeURIComponent(parts[1] || u.searchParams.get("name") || ""),
        };
      }
      return {
        u,
        isPath: false,
        baseOrigin: `${u.origin}${u.pathname}`,
        tvTool: u.searchParams.get("tool") || "",
        tplName: u.searchParams.get("name") || "",
      };
    }

    function captureStorageParams(reqUrl) {
      try {
        const u = new URL(reqUrl, location.origin);
        if (u.hostname.includes("charts-storage") || u.pathname.includes("charts-storage")) {
          if (u.searchParams.get("client")) lastClient = u.searchParams.get("client");
          if (u.searchParams.get("user")) lastUser = u.searchParams.get("user");
        }
        if (u.pathname.includes("/drawing-templates/")) {
          const parsed = parseTemplateUrl(reqUrl);
          lastBaseOrigin = parsed.baseOrigin;
          usePathApi = true;
        } else if (u.pathname.includes("drawing_templates")) {
          lastBaseOrigin = `${u.origin}${u.pathname}`;
          usePathApi = false;
        }
      } catch {}
    }

    function fetchJsonWithAuth(url) {
      if (!origFetch) return Promise.resolve({ ok: false, status: 0, data: null });
      const auth = detectAuthHeader();
      const opts = auth ? { credentials: "include", headers: { Authorization: auth } } : { credentials: "include" };
      return origFetch(url, opts)
        .catch((err) => {
          if (auth) return origFetch(url, { credentials: "include" });
          throw err;
        })
        .then(async (r) => {
          if (!r) return { ok: false, status: 0, data: null };
          if (!r.ok) return { ok: false, status: r.status, data: null };
          const data = await r.json().catch(() => null);
          return { ok: true, status: r.status, data };
        });
    }

    function handleTemplatePayload(reqUrl, data) {
      try {
        const parsed = parseTemplateUrl(reqUrl);
        captureStorageParams(reqUrl);
        const { u, isPath, tvTool, tplName } = parsed;
        const toolId = mapTvToolId(tvTool);
        if (!toolId) return;
        let payload = data && data.data !== undefined ? data.data : data;
        if (payload && !Array.isArray(payload) && typeof payload === "object") {
          if (Array.isArray(payload.results)) payload = payload.results;
          else if (Array.isArray(payload.templates)) payload = payload.templates;
          else if (Array.isArray(payload.items)) payload = payload.items;
        }
        const shapeInfo = Array.isArray(payload)
          ? `array[${payload.length}] sample=${JSON.stringify(payload.slice(0, 2)).slice(0, 120)}`
          : payload && typeof payload === "object"
            ? `obj(${Object.keys(payload).slice(0, 8).join(",")})`
            : String(typeof payload);
        nllLog(`TV template payload (${toolId}${tplName ? "/" + tplName : ""}): ${shapeInfo}`);
        if (tplName && payload && typeof payload === "object" && !Array.isArray(payload)) {
          let parsedContent = payload.content || payload.template || payload;
          if (typeof parsedContent === "string") {
            try { parsedContent = JSON.parse(parsedContent); } catch {}
          }
          saveCloudTemplate(toolId, tplName, parsedContent);
        } else if (Array.isArray(payload)) {
          for (const item of payload) {
            const name = typeof item === "string" ? item : item && (item.name || item.title);
            if (!name) continue;
            if (item && typeof item === "object" && (item.content || item.template)) {
              let c = item.content || item.template;
              if (typeof c === "string") {
                try { c = JSON.parse(c); } catch {}
              }
              if (saveCloudTemplate(toolId, name, c)) continue;
            }
            const cacheKey = `${toolId}::${name}`;
            if (fetchedKeys.has(cacheKey)) continue;
            fetchedKeys.add(cacheKey);
            let itemUrlStr;
            if (isPath) {
              itemUrlStr = `${parsed.baseOrigin}${encodeURIComponent(tvTool)}/?name=${encodeURIComponent(name)}`;
            } else {
              const itemUrl = new URL(u.toString());
              itemUrl.searchParams.set("name", name);
              itemUrlStr = itemUrl.toString();
            }
            fetchJsonWithAuth(itemUrlStr)
              .then(async (res) => {
                if (res && res.ok && Array.isArray(res.data) && isPath) {
                  const candidates = [
                    `${parsed.baseOrigin}${encodeURIComponent(tvTool)}/?templateName=${encodeURIComponent(name)}`,
                    `${parsed.baseOrigin}?tool=${encodeURIComponent(tvTool)}&name=${encodeURIComponent(name)}`,
                  ];
                  for (const alt of candidates) {
                    const altRes = await fetchJsonWithAuth(alt);
                    if (altRes && altRes.ok && altRes.data && !Array.isArray(altRes.data)) {
                      res = altRes;
                      break;
                    }
                  }
                }
                if (!res || !res.ok || !res.data) {
                  nllLog(`Template item (${toolId}/${name}): HTTP ${res ? res.status : 0}`);
                  return;
                }
                const d = res.data;
                if (Array.isArray(d)) {
                  if (!fetchedKeys.has(`warn::${toolId}`)) {
                    fetchedKeys.add(`warn::${toolId}`);
                    nllLog(`Template item (${toolId}/${name}): got list instead of object`);
                  }
                  return;
                }
                nllLog(`TV item raw (${toolId}/${name}): ${JSON.stringify(d).slice(0, 200)}`);
                const inner = d && d.data !== undefined ? d.data : d;
                let c = inner && (inner.content || inner.template) ? (inner.content || inner.template) : inner;
                if (typeof c === "string") {
                  try { c = JSON.parse(c); } catch {}
                }
                if (!c || (typeof c === "object" && !Object.keys(c).length)) {
                  nllLog(`Template item (${toolId}/${name}) rawResp=${JSON.stringify(d).slice(0, 160)}`);
                  return;
                }
                saveCloudTemplate(toolId, name, c);
              })
              .catch((err) => {
                nllLog(`Template item (${toolId}/${name}) err: ${err && err.message ? err.message : err}`);
              });
          }
        } else if (payload && typeof payload === "object") {
          for (const [k, v] of Object.entries(payload)) {
            if (k === "status" || k === "ok" || k === "code") continue;
            let c = v && typeof v === "object" && (v.content || v.template) ? (v.content || v.template) : v;
            if (typeof c === "string") {
              try { c = JSON.parse(c); } catch {}
            }
            if (c && typeof c === "object") {
              saveCloudTemplate(toolId, k, c);
            }
          }
        }
      } catch {}
    }

    function isTplUrl(url) {
      const l = String(url || "").toLowerCase();
      if (l.endsWith(".js") || l.endsWith(".css") || l.endsWith(".svg") || l.endsWith(".png") || l.endsWith(".woff2")) return false;
      return l.includes("template") || l.includes("drawing") || l.includes("charts-storage");
    }

    function detectTvUserId() {
      if (lastUser) return lastUser;
      try {
        if (window.user && window.user.id) return String(window.user.id);
        if (window.initData && window.initData.user && window.initData.user.id) return String(window.initData.user.id);
        if (window.TV && window.TV.user && window.TV.user.id) return String(window.TV.user.id);
      } catch {}
      return "";
    }

    window.__nllSyncCloudTemplates = function (toolId) {
      const tvTool = TV_REVERSE_TOOL_MAP[toolId];
      if (!tvTool) return Promise.resolve(false);
      let syncUrl;
      if (usePathApi) {
        syncUrl = `${lastBaseOrigin}${encodeURIComponent(tvTool)}/`;
      } else {
        const uid = detectTvUserId();
        if (!uid) {
          nllLog(`Template sync (${toolId}): waiting for TV template request (no user ID yet)`);
          return Promise.resolve(false);
        }
        const u = new URL(lastBaseOrigin);
        u.searchParams.set("client", lastClient);
        u.searchParams.set("user", uid);
        u.searchParams.set("tool", tvTool);
        syncUrl = u.toString();
      }
      return fetchJsonWithAuth(syncUrl)
        .then((res) => {
          if (!res || !res.ok || !res.data) {
            const code = res && res.status ? `HTTP ${res.status}` : "empty/blocked";
            nllLog(`Template sync (${toolId}): ${code}`);
            return false;
          }
          handleTemplatePayload(syncUrl, res.data);
          return true;
        })
        .catch((e) => {
          nllLog(`Template sync (${toolId}) error: ${e && e.message ? e.message : e}`);
          return false;
        });
    };

    const seenNetUrls = new Set();
    if (origFetch) {
      window.fetch = function (input, init) {
        const reqUrl = typeof input === "string" ? input : (input && input.url) || "";
        const method = (init && init.method) || (typeof Request !== "undefined" && input instanceof Request && input.method) || "GET";
        captureStorageParams(reqUrl);
        const auth =
          extractAuthFromHeaders(init && init.headers) ||
          (typeof Request !== "undefined" && input instanceof Request ? extractAuthFromHeaders(input.headers) : "");
        if (auth) lastAuthHeader = auth;
        const p = origFetch(input, init);
        if (isTplUrl(reqUrl)) {
          const shortUrl = reqUrl.slice(0, 160);
          if (!seenNetUrls.has(shortUrl)) {
            seenNetUrls.add(shortUrl);
            nllLog(`TV fetch (${method}): ${shortUrl}`);
          }
          p.then((resp) => {
            if (!resp || !resp.ok) {
              nllLog(`TV fetch HTTP ${resp ? resp.status : "err"} (${shortUrl})`);
              return;
            }
            resp.clone().json().then((data) => handleTemplatePayload(reqUrl, data)).catch(() => {});
          }).catch(() => {});
        }
        return p;
      };
    }

    const origOpen = XMLHttpRequest.prototype.open;
    const origSetHeader = XMLHttpRequest.prototype.setRequestHeader;
    const origSend = XMLHttpRequest.prototype.send;
    XMLHttpRequest.prototype.open = function (method, url, ...rest) {
      this.__nllMethod = String(method || "GET").toUpperCase();
      this.__nllUrl = typeof url === "string" ? url : "";
      captureStorageParams(this.__nllUrl);
      return origOpen.apply(this, [method, url, ...rest]);
    };
    XMLHttpRequest.prototype.setRequestHeader = function (k, v) {
      if (String(k).toLowerCase() === "authorization" && v) lastAuthHeader = String(v);
      return origSetHeader.apply(this, arguments);
    };
    XMLHttpRequest.prototype.send = function (...args) {
      if (this.__nllUrl && isTplUrl(this.__nllUrl)) {
        const shortUrl = this.__nllUrl.slice(0, 160);
        if (!seenNetUrls.has(shortUrl)) {
          seenNetUrls.add(shortUrl);
          nllLog(`TV XHR (${this.__nllMethod || "GET"}): ${shortUrl}`);
        }
        this.addEventListener("load", function () {
          try {
            if (this.status >= 200 && this.status < 300 && this.responseText) {
              handleTemplatePayload(this.__nllUrl, JSON.parse(this.responseText));
            } else {
              nllLog(`TV XHR HTTP ${this.status} (${shortUrl})`);
            }
          } catch {}
        });
      }
      return origSend.apply(this, args);
    };

    async function scanIndexedDbForTemplates() {
      if (!window.indexedDB || typeof indexedDB.databases !== "function") {
        nllLog("IDB: databases() unavailable");
        return;
      }
      try {
        const dbs = await indexedDB.databases();
        const dbNames = dbs.map((d) => d && d.name).filter(Boolean);
        nllLog(`IDB dbs: ${dbNames.join(", ") || "none"}`);
        for (const name of dbNames) {
          await new Promise((resolve) => {
            try {
              const req = indexedDB.open(name);
              req.onerror = () => resolve();
              req.onsuccess = () => {
                const db = req.result;
                const stores = Array.from(db.objectStoreNames || []);
                if (stores.length) nllLog(`IDB[${name}] stores: ${stores.join(", ")}`);
                let pending = stores.length;
                if (!pending) {
                  db.close();
                  resolve();
                  return;
                }
                for (const sName of stores) {
                  try {
                    const tx = db.transaction(sName, "readonly");
                    const store = tx.objectStore(sName);
                    const allReq = store.getAll();
                    allReq.onsuccess = () => {
                      const vals = allReq.result || [];
                      let hits = 0;
                      for (const v of vals) {
                        if (!v || typeof v !== "object") continue;
                        const s = JSON.stringify(v);
                        if (s.includes("LineTool") || s.includes("linecolor") || s.includes("drawingTemplate") || s.includes("FVG") || s.includes("CISD")) {
                          if (hits < 3) nllLog(`IDB match [${name}/${sName}]: ${s.slice(0, 200)}`);
                          hits++;
                        }
                      }
                      if (hits > 3) nllLog(`IDB[${name}/${sName}] total matches: ${hits}`);
                      if (--pending === 0) {
                        db.close();
                        resolve();
                      }
                    };
                    allReq.onerror = () => {
                      if (--pending === 0) {
                        db.close();
                        resolve();
                      }
                    };
                  } catch {
                    if (--pending === 0) {
                      db.close();
                      resolve();
                    }
                  }
                }
              };
            } catch {
              resolve();
            }
          });
        }
      } catch (e) {
        nllLog(`IDB scan err: ${e && e.message ? e.message : e}`);
      }
    }

    function inspectTvApiTemplates() {
      try {
        const api = window.TradingViewApi;
        if (!api) {
          nllLog("TVApi: not found");
          return;
        }
        const apiKeys = Object.getOwnPropertyNames(Object.getPrototypeOf(api) || {})
          .concat(Object.keys(api))
          .filter((k) => /templ|draw|tool|stor/i.test(k));
        nllLog(`TVApi keys: ${apiKeys.join(", ") || "none"}`);
        const ch = api.activeChart && api.activeChart();
        if (ch) {
          const chKeys = Object.getOwnPropertyNames(Object.getPrototypeOf(ch) || {})
            .concat(Object.keys(ch))
            .filter((k) => /templ|draw|shape|tool|stor/i.test(k));
          nllLog(`TVChart keys: ${chKeys.join(", ") || "none"}`);
        }
      } catch {}
    }

    if (window === window.top && location.pathname.includes("/chart")) {
      setTimeout(() => {
        scanIndexedDbForTemplates();
        inspectTvApiTemplates();
        try {
          const resUrls = performance
            .getEntriesByType("resource")
            .map((r) => r.name)
            .filter((u) => {
              const l = u.toLowerCase();
              return (l.includes("template") || l.includes("charts-storage")) && !l.endsWith(".js") && !l.endsWith(".css");
            });
          if (resUrls.length) nllLog(`Perf urls: ${resUrls.slice(0, 6).join(" | ")}`);
        } catch {}
      }, 2500);
    }
  })();

  function syncTvTemplates() {
    let added = 0;
    let existing = {};
    try {
      existing = JSON.parse(localStorage.getItem("tv_draw_templates_v1") || "{}");
    } catch {}
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i) || "";
        const kl = k.toLowerCase();
        if (!kl.includes("template")) continue;
        if (kl === "tv_draw_templates_v1") continue;
        const raw = localStorage.getItem(k);
        if (!raw) continue;
        let parsed = null;
        try { parsed = JSON.parse(raw); } catch { continue; }
        if (!parsed || typeof parsed !== "object") continue;
        const keyTool = mapTvToolId(k);
        const entries = Array.isArray(parsed)
          ? parsed.map((it) => [it?.name, it?.content || it?.properties || it, mapTvToolId(it?.tool || it?.type || k)])
          : Object.entries(parsed).map(([name, val]) => [name, val?.content || val?.properties || val, mapTvToolId(val?.tool || val?.type || k)]);
        for (const [name, content, tid] of entries) {
          const toolId = tid || keyTool;
          if (!name || !toolId || !content || typeof content !== "object") continue;
          const mapped = tvPropsToOverlayProps(content, toolId);
          if (!mapped) continue;
          if (!existing[toolId]) existing[toolId] = {};
          if (!existing[toolId][name]) {
            existing[toolId][name] = mapped;
            added++;
          }
        }
      }
      if (added > 0) {
        localStorage.setItem("tv_draw_templates_v1", JSON.stringify(existing));
      }
    } catch {}
    return added;
  }

  function syncTvPresets() {
    const TV_TOOL_MAP = {
      trendline: "trend",
      ray: "ray",
      extended: "ext",
      arrow: "arrow",
      horzline: "hline",
      horzray: "hray",
      vertline: "vline",
      crossline: "cross",
      fibretracement: "fibo",
      rectangle: "box",
      parallelchannel: "channel",
      riskrewardlong: "long",
      riskrewardshort: "short",
      pricerange: "measure",
      brush: "brush",
      path: "path",
      text: "text",
    };

    const presets = {};
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i) || "";
        const kl = k.toLowerCase();
        for (const [tvKey, toolId] of Object.entries(TV_TOOL_MAP)) {
          if (!kl.includes(tvKey)) continue;
          const raw = localStorage.getItem(k);
          if (!raw) continue;
          try {
            const obj = JSON.parse(raw);
            const mapped = tvPropsToOverlayProps(obj, toolId);
            if (mapped) {
              presets[toolId] = Object.assign(presets[toolId] || {}, mapped);
            }
          } catch {}
        }
      }
    } catch {}
    let savedPresets = {};
    try {
      savedPresets = JSON.parse(localStorage.getItem(PRESETS_STORAGE_KEY) || "{}");
    } catch {}
    state.toolPresets = Object.assign({}, presets, savedPresets);
    syncTvTemplates();
    return Object.keys(state.toolPresets).length;
  }

  function mapTvToolId(raw) {
    const s = String(raw || "").toLowerCase().replace(/[^a-z0-9]/g, "");
    if (!s) return null;
    if (s.includes("infoline")) return "infoline";
    if (s.includes("trendangle")) return "trendangle";
    if (s.includes("horzray") || s.includes("horizontalray")) return "hray";
    if (s.includes("horzline") || s.includes("horizontalline")) return "hline";
    if (s.includes("vertline") || s.includes("verticalline")) return "vline";
    if (s.includes("crossline")) return "cross";
    if (s.includes("extended") || s === "linetoolextended") return "ext";
    if (s.includes("linetoolray") || s === "ray") return "ray";
    if (s.includes("trendline")) return "trend";
    if (s.includes("parallelchannel") || s.includes("regression") || s.includes("disjoint") || s.includes("flattop")) return "channel";
    if (s.includes("pitchfork")) return "pitchfork";
    if (s.includes("fibextension") || s.includes("trendbasedfibextension")) return "fibext";
    if (s.includes("fibtimezone")) return "fibtime";
    if (s.includes("fib")) return "fibo";
    if (s.includes("gannfan")) return "gannfan";
    if (s.includes("gann")) return "gannbox";
    if (s.includes("cyclic")) return "cyclic";
    if (s.includes("xabcd") || s.includes("cypher") || s.includes("abcd") || s.includes("elliott") || s.includes("pattern")) return "pattern";
    if (s.includes("longposition") || s.includes("riskrewardlong")) return "long";
    if (s.includes("shortposition") || s.includes("riskrewardshort")) return "short";
    if (s.includes("dateandprice")) return "datepricerange";
    if (s.includes("daterange")) return "daterange";
    if (s.includes("pricerange") || s.includes("measure")) return "measure";
    if (s.includes("highlighter")) return "highlighter";
    if (s.includes("brush")) return "brush";
    if (s.includes("arrowmarkup")) return "arrowup";
    if (s.includes("arrowmarkdown")) return "arrowdown";
    if (s.includes("arrow")) return "arrow";
    if (s.includes("triangle")) return "triangle";
    if (s.includes("circle")) return "circle";
    if (s.includes("ellipse")) return "ellipse";
    if (s.includes("rectangle") || s.includes("rect")) return "box";
    if (s.includes("path") || s.includes("polyline") || s.includes("curve") || s.includes("arc")) return "path";
    if (s.includes("pricelabel")) return "pricelabel";
    if (s.includes("callout") || s.includes("note") || s.includes("comment")) return "callout";
    if (s.includes("text")) return "text";
    return null;
  }

  function syncTvFavorites() {
    const found = [];
    const addId = (id) => {
      if (id && id !== "cursor" && !found.includes(id)) found.push(id);
    };
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i) || "";
        if (!k.toLowerCase().includes("favoritedrawings")) continue;
        const arr = JSON.parse(localStorage.getItem(k) || "[]");
        if (Array.isArray(arr)) {
          for (const item of arr) addId(mapTvToolId(item));
        }
      }
    } catch {}
    try {
      const domBtns = document.querySelectorAll('[data-name="favorite-drawings-toolbar"] button, [data-name="favorite-drawings-toolbar"] [role="button"], [class*="floating-toolbar" i] button, [class*="favorite" i] [data-name]');
      for (const b of domBtns) {
        const raw = [b.getAttribute("data-name"), b.getAttribute("aria-label"), b.getAttribute("data-tooltip"), b.getAttribute("title")].join(" ");
        addId(mapTvToolId(raw));
      }
    } catch {}
    if (!found.length) return false;
    state.config.favorites = found;
    saveConfig();
    return true;
  }

  const PRESET_SKIP_KEYS = new Set(["id", "tool", "pts", "text", "locked", "visible", "timeframes", "name"]);

  function clonePresetVal(v) {
    if (Array.isArray(v)) return v.map(clonePresetVal);
    if (v && typeof v === "object") {
      const out = {};
      for (const k of Object.keys(v)) out[k] = clonePresetVal(v[k]);
      return out;
    }
    return v;
  }

  function rememberToolPreset(shape) {
    if (!shape || !shape.tool) return;
    const p = Object.assign({}, state.toolPresets[shape.tool] || {});
    for (const k of Object.keys(shape)) {
      if (PRESET_SKIP_KEYS.has(k) || shape[k] === undefined) continue;
      p[k] = clonePresetVal(shape[k]);
    }
    state.toolPresets[shape.tool] = p;
    try {
      localStorage.setItem(PRESETS_STORAGE_KEY, JSON.stringify(state.toolPresets));
    } catch {}
  }

  function buildShapeFromPreset(tool, pts, extra) {
    const p = clonePresetVal(state.toolPresets[tool] || {});
    const s = Object.assign({}, p, {
      id: Date.now() + Math.random(),
      tool,
      color: p.color || state.config.color,
      fillColor: p.fillColor || state.config.fillColor,
      fillOpacity: p.fillOpacity ?? state.config.fillOpacity,
      lineOpacity: p.lineOpacity ?? state.config.lineOpacity,
      lineStyle: p.lineStyle || state.config.lineStyle,
      lineWidth: p.lineWidth || state.config.lineWidth,
      extendLeft: p.extendLeft ?? state.config.extendLeft,
      extendRight: p.extendRight ?? state.config.extendRight,
      showMidline: p.showMidline ?? state.config.showMidline,
      rrRatio: p.rrRatio || state.config.rrRatio,
      fontSize: p.fontSize || state.config.fontSize,
      textColor: p.textColor || state.config.textColor,
      pts,
    });
    if (extra) Object.assign(s, extra);
    return s;
  }

  function saveDb() {
    const raw = JSON.stringify(state.db);
    try {
      localStorage.setItem(STORAGE_KEY, raw);
    } catch {}
    if (typeof window.tvDrawBridge === "function") {
      try {
        window.tvDrawBridge(raw);
      } catch {}
    }
  }

  function getShapes() {
    if (!Array.isArray(state.db[state.ticker])) state.db[state.ticker] = [];
    return state.db[state.ticker];
  }

  function getSelectedShape() {
    if (!state.selectedId) return null;
    return getShapes().find((s) => s.id === state.selectedId) || null;
  }

  function getSelectedShapes() {
    const shapes = getShapes();
    if (state.selectedIds.size > 0) {
      return shapes.filter((s) => state.selectedIds.has(s.id));
    }
    return state.selectedId ? shapes.filter((s) => s.id === state.selectedId) : [];
  }

  function clearSelection() {
    state.selectedId = null;
    state.selectedIds.clear();
  }

  function setSingleSelection(id) {
    state.selectedId = id;
    state.selectedIds.clear();
    if (id !== null && id !== undefined) state.selectedIds.add(id);
  }

