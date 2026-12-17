import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useMotionValue, useScroll, useSpring, useTransform } from "motion/react";
import { i18n } from "./i18n.js";
import ShowcaseSandbox from "./ShowcaseSandbox.jsx";
import DownloadPage from "./DownloadPage.jsx";

function CssPurpleWaves() {
  return (
    <div className="css-waves" aria-hidden="true">
      <div className="wave-glow-top-left" />
      <div className="wave-glow-hero-right" />
      <div className="wave-ribbon-sweep" />
      <div className="wave-ribbon-under" />
    </div>
  );
}

function AmbientChartBg() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    let rafId = 0;

    const candleWidth = 9;
    const candleGap = 6;
    const stepX = candleWidth + candleGap;
    const candleDurationMs = 1700;

    let seed = 4219;
    function rand() {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    }

    let price = 0.54;
    let momentum = 0.004;
    let regimeTicks = 0;

    function nextCandle(openPrice) {
      if (regimeTicks <= 0) {
        momentum = (rand() - 0.48) * 0.014;
        regimeTicks = 4 + Math.floor(rand() * 8);
      }
      regimeTicks -= 1;

      const meanPull = (0.5 - openPrice) * 0.09;
      const shock = (rand() - 0.5) * 0.055;
      const bodyDelta = momentum + meanPull + shock;
      const closePrice = Math.max(0.18, Math.min(0.84, openPrice + bodyDelta));
      const wickUp = Math.abs(rand() * 0.026) + 0.004;
      const wickDown = Math.abs(rand() * 0.026) + 0.004;

      return {
        open: openPrice,
        close: closePrice,
        high: Math.min(0.92, Math.max(openPrice, closePrice) + wickUp),
        low: Math.max(0.1, Math.min(openPrice, closePrice) - wickDown)
      };
    }

    const historyCount = 130;
    const candles = [];
    for (let i = 0; i < historyCount; i++) {
      const c = nextCandle(price);
      candles.push(c);
      price = c.close;
    }

    let activeCandle = nextCandle(price);
    let activeTarget = activeCandle.close;
    let activeStart = performance.now();

    let lastFrame = 0;
    const frameIntervalMs = 38;

    function resize() {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    }

    function render(now) {
      rafId = requestAnimationFrame(render);
      if (document.hidden || now - lastFrame < frameIntervalMs) return;
      lastFrame = now;

      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      let elapsed = now - activeStart;
      if (elapsed >= candleDurationMs) {
        activeCandle.close = activeTarget;
        activeCandle.high = Math.max(activeCandle.high, activeCandle.open, activeCandle.close);
        activeCandle.low = Math.min(activeCandle.low, activeCandle.open, activeCandle.close);
        candles.push(activeCandle);
        if (candles.length > 180) candles.shift();

        price = activeCandle.close;
        activeCandle = nextCandle(price);
        activeTarget = activeCandle.close;
        activeStart = now;
        elapsed = 0;
      }

      const progress = elapsed / candleDurationMs;
      const microTick =
        Math.sin(now * 0.011) * 0.008 +
        Math.sin(now * 0.023 + 1.4) * 0.005;
      const liveClose = Math.max(
        0.16,
        Math.min(0.86, activeCandle.open + (activeTarget - activeCandle.open) * progress + microTick)
      );
      const liveHigh = Math.max(activeCandle.open, liveClose, activeCandle.high * (0.4 + 0.6 * progress) + activeCandle.open * (0.6 - 0.6 * progress));
      const liveLow = Math.min(activeCandle.open, liveClose, activeCandle.low * (0.4 + 0.6 * progress) + activeCandle.open * (0.6 - 0.6 * progress));

      const chartTop = h * 0.14;
      const chartHeight = h * 0.72;
      const toY = (val) => chartTop + (1 - val) * chartHeight;

      const rightAnchorX = w * 0.96 - progress * stepX;

      ctx.strokeStyle = "rgba(139, 92, 246, 0.045)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let g = 1; g <= 4; g++) {
        const gy = chartTop + (chartHeight / 5) * g;
        ctx.moveTo(0, gy);
        ctx.lineTo(w, gy);
      }
      ctx.stroke();

      const total = candles.length + 1;

      ctx.beginPath();
      let startedEma = false;
      let emaVal = candles[0].close;

      for (let idx = 0; idx < total; idx++) {
        const c = idx < candles.length ? candles[idx] : { open: activeCandle.open, close: liveClose, high: liveHigh, low: liveLow };
        const offsetFromEnd = total - 1 - idx;
        const x = rightAnchorX - offsetFromEnd * stepX;
        emaVal = emaVal * 0.86 + c.close * 0.14;
        if (x < -stepX || x > w + stepX) continue;

        const ey = toY(emaVal);
        if (!startedEma) {
          ctx.moveTo(x, ey);
          startedEma = true;
        } else {
          ctx.lineTo(x, ey);
        }
      }
      ctx.strokeStyle = "rgba(167, 139, 250, 0.12)";
      ctx.lineWidth = 1.4;
      ctx.stroke();

      const upRects = [];
      const downRects = [];

      ctx.lineWidth = 1.1;
      ctx.strokeStyle = "rgba(16, 185, 129, 0.14)";
      ctx.beginPath();
      for (let idx = 0; idx < total; idx++) {
        const c = idx < candles.length ? candles[idx] : { open: activeCandle.open, close: liveClose, high: liveHigh, low: liveLow };
        if (c.close < c.open) continue;
        const x = rightAnchorX - (total - 1 - idx) * stepX;
        if (x < -stepX || x > w + stepX) continue;
        const yHigh = toY(c.high);
        const yLow = toY(c.low);
        const yOpen = toY(c.open);
        const yClose = toY(c.close);
        ctx.moveTo(x, yHigh);
        ctx.lineTo(x, yLow);
        upRects.push(x - candleWidth * 0.5, Math.min(yOpen, yClose), candleWidth, Math.max(2.5, Math.abs(yClose - yOpen)));
      }
      ctx.stroke();

      ctx.strokeStyle = "rgba(139, 92, 246, 0.16)";
      ctx.beginPath();
      for (let idx = 0; idx < total; idx++) {
        const c = idx < candles.length ? candles[idx] : { open: activeCandle.open, close: liveClose, high: liveHigh, low: liveLow };
        if (c.close >= c.open) continue;
        const x = rightAnchorX - (total - 1 - idx) * stepX;
        if (x < -stepX || x > w + stepX) continue;
        const yHigh = toY(c.high);
        const yLow = toY(c.low);
        const yOpen = toY(c.open);
        const yClose = toY(c.close);
        ctx.moveTo(x, yHigh);
        ctx.lineTo(x, yLow);
        downRects.push(x - candleWidth * 0.5, Math.min(yOpen, yClose), candleWidth, Math.max(2.5, Math.abs(yClose - yOpen)));
      }
      ctx.stroke();

      ctx.fillStyle = "rgba(16, 185, 129, 0.09)";
      for (let i = 0; i < upRects.length; i += 4) {
        ctx.fillRect(upRects[i], upRects[i + 1], upRects[i + 2], upRects[i + 3]);
      }

      ctx.fillStyle = "rgba(139, 92, 246, 0.11)";
      for (let i = 0; i < downRects.length; i += 4) {
        ctx.fillRect(downRects[i], downRects[i + 1], downRects[i + 2], downRects[i + 3]);
      }

      const liveY = toY(liveClose);
      ctx.save();
      ctx.setLineDash([4, 6]);
      ctx.strokeStyle = liveClose >= activeCandle.open ? "rgba(16, 185, 129, 0.16)" : "rgba(167, 139, 250, 0.16)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, liveY);
      ctx.lineTo(w, liveY);
      ctx.stroke();
      ctx.restore();
    }

    resize();
    rafId = requestAnimationFrame(render);
    window.addEventListener("resize", resize);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return <canvas ref={canvasRef} className="ambient-canvas" aria-hidden="true" />;
}

const fadeUp = {
  hidden: { opacity: 0, y: 18 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] } }
};

function StatusCircleIcon({ active = true }) {
  return (
    <motion.span
      className={`float-check${active ? "" : " off"}`}
      aria-hidden="true"
      animate={{ scale: active ? 1 : 0.94, rotate: active ? 0 : 90 }}
      transition={{ type: "spring", stiffness: 420, damping: 26 }}
    >
      {active ? (
        <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
          <path d="M20 6 9 17l-5-5" />
        </svg>
      ) : (
        <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" style={{ transform: "rotate(-90deg)" }}>
          <path d="M18 6 6 18" />
          <path d="m6 6 12 12" />
        </svg>
      )}
    </motion.span>
  );
}

const CHART_ADS_POOL = [
  {
    kind: "limit",
    badge: "30 / 30",
    titleEn: "30 Drawings Limit Reached",
    titleVi: "Đã đạt giới hạn 30 hình vẽ",
    descEn: "Upgrade to Plus or Premium to keep drawing on this chart.",
    descVi: "Nâng cấp lên bản Plus hoặc Premium để tiếp tục vẽ.",
    ctaEn: "Upgrade Now",
    ctaVi: "Nâng cấp ngay"
  },
  {
    kind: "limit",
    badge: "2 / 2",
    titleEn: "2 Indicators Limit Reached",
    titleVi: "Đã đạt giới hạn 2 chỉ báo",
    descEn: "Free plan allows only 2 indicators per chart. Upgrade to add more.",
    descVi: "Bản Free chỉ cho phép 2 chỉ báo mỗi chart. Nâng cấp để thêm.",
    ctaEn: "Upgrade Now",
    ctaVi: "Nâng cấp ngay"
  },
  {
    kind: "banner",
    badge: "AD",
    titleEn: "70% OFF Black Friday Sale",
    titleVi: "Giảm 70% Gói Pro",
    descEn: "Unlock 25 indicators per chart & ad-free workspace.",
    descVi: "Mở khóa 25 chỉ báo & xóa quảng cáo vĩnh viễn.",
    ctaEn: "Claim Offer",
    ctaVi: "Nhận ưu đãi"
  },
  {
    kind: "trial",
    badge: "PRO",
    titleEn: "Start 30-Day Free Trial",
    titleVi: "Dùng thử Pro 30 ngày",
    descEn: "Tired of popups? Subscribe to TradingView Essential today.",
    descVi: "Mệt mỏi vì popup? Đăng ký gói trả phí ngay hôm nay.",
    ctaEn: "Try Free",
    ctaVi: "Dùng thử"
  },
  {
    kind: "unsaved",
    badge: "WARN",
    titleEn: "Drawings Not Synced",
    titleVi: "Hình vẽ chưa được lưu",
    descEn: "Local auto-save is off. Refreshing will lose annotations.",
    descVi: "Tự động lưu đang tắt. Tải lại trang sẽ mất hình vẽ.",
    ctaEn: "Save Plan",
    ctaVi: "Mua gói"
  }
];

const AD_SLOTS = [
  { top: "14%", left: "11%", rotate: -1.5 },
  { top: "48%", left: "16%", rotate: 1.2 },
  { top: "24%", left: "34%", rotate: 0.8 },
  { bottom: "11%", left: "10%", rotate: -0.8 },
  { top: "16%", right: "18%", rotate: 1.4 }
];

export default function App() {
  const [lang, setLang] = useState("en");
  const [menuOpen, setMenuOpen] = useState(false);
  const [releaseTag, setReleaseTag] = useState("");
  const [page, setPage] = useState(() => (window.location.hash === "#download" ? "download" : "home"));
  const [activeNav, setActiveNav] = useState(() => (window.location.hash === "#download" ? "download" : "home"));
  const [openFaq, setOpenFaq] = useState(0);
  const [panelEnabled, setPanelEnabled] = useState(true);
  const [panelChecks, setPanelChecks] = useState([true, true, true, true, true]);
  const [chartPopups, setChartPopups] = useState([]);
  const [disable3dTilt, setDisable3dTilt] = useState(() =>
    typeof window !== "undefined" &&
    window.matchMedia("(max-width: 960px), (hover: none), (pointer: coarse)").matches
  );
  const popupIdRef = useRef(1);
  const pickerRef = useRef(null);
  const t = i18n[lang];

  const { scrollYProgress } = useScroll();
  const scrollBarScaleX = useSpring(scrollYProgress, { stiffness: 160, damping: 28, restDelta: 0.001 });

  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const smoothX = useSpring(mouseX, { stiffness: 90, damping: 22 });
  const smoothY = useSpring(mouseY, { stiffness: 90, damping: 22 });

  const chartRotateY = useTransform(smoothX, [-0.5, 0.5], [-22, -13]);
  const chartRotateX = useTransform(smoothY, [-0.5, 0.5], [8, 2]);
  const chartTranslateX = useTransform(smoothX, [-0.5, 0.5], [-8, 8]);
  const chartTranslateY = useTransform(smoothY, [-0.5, 0.5], [-6, 6]);

  const panelRotateY = useTransform(smoothX, [-0.5, 0.5], [-19, -9]);
  const panelRotateX = useTransform(smoothY, [-0.5, 0.5], [7, 1]);
  const panelTranslateX = useTransform(smoothX, [-0.5, 0.5], [-16, 16]);
  const panelTranslateY = useTransform(smoothY, [-0.5, 0.5], [-12, 12]);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 960px), (hover: none), (pointer: coarse)");
    const update = () => setDisable3dTilt(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (!disable3dTilt || typeof window === "undefined" || !("DeviceOrientationEvent" in window)) {
      return;
    }
    let active = true;
    let listening = false;
    let baseBeta = null;
    let baseGamma = null;
    const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

    const onOrientation = (ev) => {
      if (!active || ev.beta == null || ev.gamma == null) return;
      if (baseBeta === null) baseBeta = ev.beta;
      if (baseGamma === null) baseGamma = ev.gamma;
      const dx = clamp((ev.gamma - baseGamma) / 48, -0.5, 0.5);
      const dy = clamp((ev.beta - baseBeta) / 48, -0.5, 0.5);
      mouseX.set(dx);
      mouseY.set(dy);
    };

    const startListening = () => {
      if (!active || listening) return;
      listening = true;
      window.addEventListener("deviceorientation", onOrientation, true);
    };

    const reqPerm = window.DeviceOrientationEvent.requestPermission;
    const onFirstGesture = () => {
      if (typeof reqPerm !== "function") return;
      reqPerm()
        .then((res) => {
          if (res === "granted") startListening();
        })
        .catch(() => {});
    };

    if (typeof reqPerm === "function") {
      window.addEventListener("touchend", onFirstGesture, { once: true, passive: true });
      window.addEventListener("click", onFirstGesture, { once: true, passive: true });
    } else {
      startListening();
    }

    return () => {
      active = false;
      window.removeEventListener("touchend", onFirstGesture);
      window.removeEventListener("click", onFirstGesture);
      if (listening) window.removeEventListener("deviceorientation", onOrientation, true);
      mouseX.set(0);
      mouseY.set(0);
    };
  }, [disable3dTilt, mouseX, mouseY]);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    let active = true;
    fetch("https://api.github.com/repos/KuroHere/NoLineLimit/releases/latest")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data && typeof data.tag_name === "string") {
          setReleaseTag(data.tag_name);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    function onDocClick(e) {
      if (pickerRef.current && !pickerRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener("click", onDocClick);
    return () => document.removeEventListener("click", onDocClick);
  }, []);

  useEffect(() => {
    function onHashChange() {
      if (window.location.hash === "#download") {
        setPage("download");
        setActiveNav("download");
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else {
        setPage("home");
        if (!window.location.hash) setActiveNav("home");
      }
    }
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  useEffect(() => {
    if (page !== "home") return;
    const sections = ["features", "showcase", "faq"];
    let cached = [];
    let ticking = false;
    let currentNav = "home";

    function measure() {
      cached = sections
        .map((id) => {
          const el = document.getElementById(id);
          return el ? { id, top: el.offsetTop } : null;
        })
        .filter(Boolean);
    }

    function updateNav() {
      ticking = false;
      if (cached.length === 0) measure();
      const offset = window.scrollY + 180;
      let next = "home";
      for (let i = 0; i < cached.length; i++) {
        if (cached[i].top <= offset) {
          next = cached[i].id;
        }
      }
      if (next !== currentNav) {
        currentNav = next;
        setActiveNav(next);
      }
    }

    function onScroll() {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(updateNav);
      }
    }

    measure();
    updateNav();
    const remeasureTimer = setTimeout(() => {
      measure();
      updateNav();
    }, 320);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", measure, { passive: true });
    return () => {
      clearTimeout(remeasureTimer);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", measure);
    };
  }, [lang, page]);

  function openDownloadPage(e) {
    if (e) e.preventDefault();
    setPage("download");
    setActiveNav("download");
    if (window.location.hash !== "#download") {
      window.history.pushState(null, "", "#download");
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function navigateTo(e, id, navKey) {
    if (e) e.preventDefault();
    if (id === "download" || navKey === "download") {
      openDownloadPage();
      return;
    }
    const wasDownload = page === "download";
    if (wasDownload) {
      setPage("home");
      if (window.location.hash === "#download") {
        window.history.pushState(null, "", window.location.pathname + window.location.search);
      }
    }
    if (navKey) setActiveNav(navKey);
    if (!id) {
      setActiveNav("home");
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    const scrollToTarget = () => {
      const target = document.getElementById(id);
      if (target) {
        target.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    };
    if (wasDownload) {
      requestAnimationFrame(() => requestAnimationFrame(scrollToTarget));
    } else {
      scrollToTarget();
    }
  }

  function onHeroMouseMove(e) {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    mouseX.set(nx);
    mouseY.set(ny);
  }

  function onHeroMouseLeave() {
    mouseX.set(0);
    mouseY.set(0);
  }

  function togglePanelItem(idx) {
    setPanelChecks((prev) => prev.map((v, i) => (i === idx ? !v : v)));
  }

  useEffect(() => {
    const offKinds = [];
    if (!panelEnabled || !panelChecks[0]) offKinds.push(0);
    if (!panelEnabled || !panelChecks[1]) offKinds.push(1);
    if (!panelEnabled || !panelChecks[2]) offKinds.push(2);
    if (!panelEnabled || !panelChecks[3]) offKinds.push(3);
    if (!panelEnabled || !panelChecks[4]) offKinds.push(4);

    if (offKinds.length === 0) {
      setChartPopups([]);
      return;
    }

    function spawnPopup() {
      const adIdx = offKinds[Math.floor(Math.random() * offKinds.length)];
      const slot = AD_SLOTS[Math.floor(Math.random() * AD_SLOTS.length)];
      const id = popupIdRef.current++;
      setChartPopups((prev) => {
        const next = [...prev.slice(-2), { id, adIdx, slot }];
        return next;
      });
    }

    spawnPopup();
    const timer = setInterval(spawnPopup, 1750);
    return () => clearInterval(timer);
  }, [panelEnabled, panelChecks]);

  function dismissChartPopup(id) {
    setChartPopups((prev) => prev.filter((p) => p.id !== id));
  }

  const navItems = [
    { key: "home", target: null, label: t.navHome },
    { key: "features", target: "features", label: t.navFeatures },
    { key: "showcase", target: "showcase", label: t.navShowcase },
    { key: "download", target: "download", label: t.navDownload }
  ];

  const featureItems = [
    {
      title: t.f1Title,
      desc: t.f1Desc,
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <path d="M18.178 8c5.096 0 5.096 8 0 8-5.095 0-7.133-8-12.739-8-4.585 0-4.585 8 0 8 5.606 0 7.644-8 12.74-8z" />
        </svg>
      )
    },
    {
      title: t.f2Title,
      desc: t.f2Desc,
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
          <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
          <line x1="12" y1="22.08" x2="12" y2="12" />
        </svg>
      )
    },
    {
      title: t.f3Title,
      desc: t.f3Desc,
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
        </svg>
      )
    },
    {
      title: t.f4Title,
      desc: t.f4Desc,
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 3v18h18" />
          <path d="M18 17V9" />
          <path d="M13 17V5" />
          <path d="M8 17v-3" />
        </svg>
      )
    },
    {
      title: t.f5Title,
      desc: t.f5Desc,
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z" />
        </svg>
      )
    },
    {
      title: t.f6Title,
      desc: t.f6Desc,
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8" />
          <path d="M21 3v5h-5" />
        </svg>
      )
    },
    {
      title: t.f7Title,
      desc: t.f7Desc,
      isNew: true,
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="16 18 22 12 16 6" />
          <polyline points="8 6 2 12 8 18" />
          <line x1="14" y1="4" x2="10" y2="20" />
        </svg>
      )
    },
    {
      title: t.f8Title,
      desc: t.f8Desc,
      isNew: true,
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <rect width="5" height="5" x="3" y="3" rx="1" />
          <rect width="5" height="5" x="16" y="3" rx="1" />
          <rect width="5" height="5" x="3" y="16" rx="1" />
          <path d="M21 16h-3a2 2 0 0 0-2 2v3" />
          <path d="M21 21v.01" />
          <path d="M12 7v3a2 2 0 0 1-2 2H7" />
          <path d="M3 12h.01" />
          <path d="M12 3h.01" />
          <path d="M12 16v.01" />
          <path d="M16 12h1" />
          <path d="M21 12v.01" />
          <path d="M12 21v-1" />
        </svg>
      )
    },
    {
      title: t.f9Title,
      desc: t.f9Desc,
      isNew: true,
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z" />
          <circle cx="12" cy="13" r="3" />
        </svg>
      )
    }
  ];

  const expList = [t.w1, t.w2, t.w3, t.w4, t.w5, t.w6];
  const panelLabels = [t.panel1, t.panel2, t.panel3, t.panel4, t.panel5];
  const faqItems = [
    { q: t.q1, a: t.a1 },
    { q: t.q2, a: t.a2 },
    { q: t.q3, a: t.a3 },
    { q: t.q4, a: t.a4 }
  ];

  return (
    <>
      <motion.div className="scroll-progress" style={{ scaleX: scrollBarScaleX }} aria-hidden="true" />
      <CssPurpleWaves />
      <AmbientChartBg />

      <motion.header initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
        <div className="nav glass">
          <motion.a
            href="#"
            className="brand"
            onClick={(e) => navigateTo(e, null, null)}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
          >
            <img src="app.ico" alt="NoLineLimit" width="28" height="28" />
            <span>NoLineLimit</span>
          </motion.a>
          <nav className="nav-links">
            {navItems.map((item) => {
              const isActive = activeNav === item.key;
              return (
                <a
                  key={item.key}
                  href={item.target ? `#${item.target}` : "#"}
                  className={`nav-link${isActive ? " active" : ""}`}
                  onClick={(e) => navigateTo(e, item.target, item.key)}
                >
                  <span>{item.label}</span>
                  {isActive && (
                    <motion.span
                      layoutId="navActiveBar"
                      className="nav-active-bar"
                      transition={{ type: "spring", stiffness: 360, damping: 30 }}
                    />
                  )}
                </a>
              );
            })}
          </nav>
          <div className="nav-actions">
            <div ref={pickerRef} className={`lang-picker${menuOpen ? " open" : ""}`}>
              <motion.button
                whileTap={{ scale: 0.96 }}
                className="lang-trigger"
                type="button"
                aria-haspopup="listbox"
                aria-expanded={menuOpen}
                onClick={(e) => {
                  e.stopPropagation();
                  setMenuOpen((prev) => !prev);
                }}
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="m5 8 6 6" />
                  <path d="m4 14 6-6 2-3" />
                  <path d="M2 5h12" />
                  <path d="M7 2h1" />
                  <path d="m22 22-5-10-5 10" />
                  <path d="M14 18h6" />
                </svg>
                <span>{t.label}</span>
                <motion.svg
                  width="13"
                  height="13"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  animate={{ rotate: menuOpen ? 180 : 0 }}
                  transition={{ duration: 0.2, ease: "easeOut" }}
                >
                  <path d="m6 9 6 6 6-6" />
                </motion.svg>
              </motion.button>
              <AnimatePresence>
                {menuOpen && (
                  <motion.div
                    className="lang-menu"
                    role="listbox"
                    style={{ display: "flex" }}
                    initial={{ opacity: 0, y: -8, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -8, scale: 0.95 }}
                    transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                  >
                    {["en", "vi"].map((code) => (
                      <motion.button
                        key={code}
                        whileHover={{ x: 2 }}
                        whileTap={{ scale: 0.98 }}
                        className={`lang-option${lang === code ? " active" : ""}`}
                        type="button"
                        onClick={() => {
                          setLang(code);
                          setMenuOpen(false);
                        }}
                      >
                        <span>{i18n[code].label}</span>
                        <span className="lang-check">
                          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M20 6 9 17l-5-5" />
                          </svg>
                        </span>
                      </motion.button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </motion.header>

      <AnimatePresence mode="wait">
        <motion.main
          key={`${page}-${lang}`}
          className="container"
          initial={{ opacity: 0.68, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0.68, y: -4 }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
        >
          {page === "download" ? (
            <DownloadPage
              t={t}
              releaseTag={releaseTag}
              onBack={(e) => navigateTo(e, null, "home")}
            />
          ) : (
            <>
          <motion.section
            className="hero"
            initial="hidden"
            animate="visible"
            variants={fadeUp}
            onMouseMove={onHeroMouseMove}
            onMouseLeave={onHeroMouseLeave}
          >
            <div className="hero-left">
              <div className="pill">
                <span className="pill-ring" aria-hidden="true">
                  <span className="pill-flash" />
                </span>
                <span className="pill-dot" />
                <span>{t.heroPill}</span>
              </div>
              <h1>
                <span className="hero-title-line">{t.heroTitleTop}</span>
                <span className="hero-title-line">
                  {t.heroTitleLead} <span className="hero-accent">{t.heroTitleAccent}</span>
                </span>
              </h1>
              <p className="hero-sub">{t.heroSub}</p>
              <div className="hero-cta">
                <motion.a
                  whileHover={{ scale: 1.03, y: -1 }}
                  whileTap={{ scale: 0.97 }}
                  href="#download"
                  onClick={openDownloadPage}
                  className="btn btn-liquid"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                    <polyline points="7 10 12 15 17 10" />
                    <line x1="12" x2="12" y1="15" y2="3" />
                  </svg>
                  <span>{t.ctaDownload}</span>
                </motion.a>
                <motion.a
                  whileHover={{ scale: 1.03, y: -1 }}
                  whileTap={{ scale: 0.97 }}
                  href="https://github.com/KuroHere/NoLineLimit"
                  target="_blank"
                  rel="noopener"
                  className="btn btn-glass"
                >
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2z" />
                  </svg>
                  <span>{t.ctaGithub}</span>
                </motion.a>
              </div>
              <div className="trust-row">
                <span className="trust-item">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1">
                    <path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z" />
                  </svg>
                  {t.trust1}
                </span>
                <span className="trust-sep" aria-hidden="true" />
                <span className="trust-item">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1">
                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                  </svg>
                  {t.trust2}
                </span>
                <span className="trust-sep" aria-hidden="true" />
                <span className="trust-item">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1">
                    <rect width="18" height="11" x="3" y="11" rx="2" />
                    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                  </svg>
                  {t.trust3}
                </span>
                <span className="trust-sep" aria-hidden="true" />
                <span className="trust-item">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="3 17 9 11 13 15 21 7" />
                    <polyline points="16 7 21 7 21 12" />
                  </svg>
                  {t.trust4}
                </span>
              </div>
            </div>

            <div className="hero-visual">
              <div className="hero-ambient-aura" aria-hidden="true" />
              <motion.div
                className="hero-chart-wrap"
                style={
                  disable3dTilt
                    ? {
                        x: chartTranslateX,
                        y: chartTranslateY
                      }
                    : {
                        rotateY: chartRotateY,
                        rotateX: chartRotateX,
                        x: chartTranslateX,
                        y: chartTranslateY,
                        transformPerspective: 950
                      }
                }
              >
                <motion.img
                  src="hero-chart.jpg"
                  alt="NoLineLimit TradingView Overlay"
                  className="hero-chart-img"
                  animate={{ y: [0, -7, 0] }}
                  transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
                />
                <AnimatePresence>
                  {chartPopups.map((popup) => {
                    const ad = CHART_ADS_POOL[popup.adIdx];
                    return (
                      <motion.div
                        key={popup.id}
                        className={`chart-ad-popup kind-${ad.kind}`}
                        style={{
                          top: popup.slot.top,
                          bottom: popup.slot.bottom,
                          left: popup.slot.left,
                          right: popup.slot.right
                        }}
                        initial={{ opacity: 0, scale: 0.82, y: 12, rotate: popup.slot.rotate }}
                        animate={{ opacity: 1, scale: 1, y: 0, rotate: popup.slot.rotate }}
                        exit={{ opacity: 0, scale: 0.85, y: -8 }}
                        transition={{ type: "spring", stiffness: 360, damping: 24 }}
                      >
                        <div className="chart-ad-top">
                          <span className="chart-ad-badge">{ad.badge}</span>
                          <button
                            type="button"
                            className="chart-ad-close"
                            aria-label="Close popup"
                            onClick={() => dismissChartPopup(popup.id)}
                          >
                            ×
                          </button>
                        </div>
                        <div className="chart-ad-title">{lang === "vi" ? ad.titleVi : ad.titleEn}</div>
                        <div className="chart-ad-desc">{lang === "vi" ? ad.descVi : ad.descEn}</div>
                        <div className="chart-ad-cta">{lang === "vi" ? ad.ctaVi : ad.ctaEn}</div>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              </motion.div>

              <motion.div
                className="hero-float-wrap"
                style={
                  disable3dTilt
                    ? {
                        x: panelTranslateX,
                        y: panelTranslateY
                      }
                    : {
                        rotateY: panelRotateY,
                        rotateX: panelRotateX,
                        x: panelTranslateX,
                        y: panelTranslateY,
                        transformPerspective: 950
                      }
                }
              >
                <motion.div
                  className="hero-float-panel"
                  animate={{ y: [0, -10, 0] }}
                  transition={{ duration: 5.2, repeat: Infinity, ease: "easeInOut", delay: 0.4 }}
                  whileHover={{ scale: 1.02 }}
                >
                  <div className="float-brand">
                    <img src="app.ico" alt="" width="18" height="18" />
                    <span>NoLineLimit</span>
                  </div>
                  <div className="float-head">
                    <span className={panelEnabled ? "status-on" : "status-off"}>
                      {panelEnabled ? t.panelEnabled : t.panelDisabled}
                    </span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={panelEnabled}
                      className={`toggle-pill${panelEnabled ? " on" : " off"}`}
                      onClick={() => setPanelEnabled((prev) => !prev)}
                    >
                      <motion.span
                        className="toggle-thumb"
                        layout
                        transition={{ type: "spring", stiffness: 500, damping: 32 }}
                      />
                    </button>
                  </div>
                  <div className={`float-list${panelEnabled ? "" : " disabled"}`}>
                    {panelLabels.map((label, idx) => (
                      <motion.button
                        key={idx}
                        type="button"
                        className="float-row-btn"
                        whileHover={{ x: 2 }}
                        whileTap={{ scale: 0.97 }}
                        onClick={() => togglePanelItem(idx)}
                      >
                        <StatusCircleIcon active={panelEnabled && panelChecks[idx]} />
                        <span>{label}</span>
                      </motion.button>
                    ))}
                  </div>
                  {releaseTag && <div className="float-ver">{releaseTag}</div>}
                </motion.div>
              </motion.div>
            </div>
          </motion.section>

          <motion.section id="features" className="features-section" initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.15 }} variants={fadeUp}>
            <div className="section-bar" />
            <h2 className="section-title">
              {t.featTitleLead} <span className="accent">{t.featTitleAccent}</span>
            </h2>
            <p className="section-sub">{t.featSub}</p>
            <div className="features-grid">
              {featureItems.map((item, idx) => (
                <motion.div
                  key={idx}
                  className="feature-card glass"
                  initial={{ opacity: 0, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.35, delay: idx * 0.05 }}
                  whileHover={{ y: -3, scale: 1.01 }}
                  whileTap={{ scale: 0.99 }}
                >
                  <div className="feature-icon">{item.icon}</div>
                  <div className="feature-body">
                    <div className="feature-title-row">
                      <h3>{item.title}</h3>
                      {item.isNew && <span className="feature-new-badge">{t.featNewBadge}</span>}
                    </div>
                    <p>{item.desc}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.section>

          <motion.section id="showcase" className="showcase-section" initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.12 }} variants={fadeUp}>
            <div className="section-bar" />
            <h2 className="section-title">
              {t.sbTitleLead} <span className="accent">{t.sbTitleAccent}</span>
            </h2>
            <p className="section-sub">{t.sbSub}</p>
            <div className="sandbox-sim-wrap">
              <div className="sandbox-sim-note">
                <span className="sim-note-dot" aria-hidden="true" />
                <span>{t.sbSimTag}</span>
              </div>
            </div>
            <ShowcaseSandbox t={t} lang={lang} />
          </motion.section>

          <motion.section id="experience" initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.15 }} variants={fadeUp}>
            <div className="exp-grid">
              <div>
                <div className="section-bar" style={{ margin: "0 0 12px" }} />
                <h2 className="section-title" style={{ textAlign: "left", marginBottom: "12px" }}>{t.expTitle}</h2>
                <p style={{ color: "var(--muted)", fontSize: "0.95rem" }}>{t.expSub}</p>
                <ul className="exp-list">
                  {expList.map((text, idx) => (
                    <motion.li
                      key={idx}
                      initial={{ opacity: 0, x: -8 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.3, delay: idx * 0.06 }}
                    >
                      <span className="exp-check">
                        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M20 6 9 17l-5-5" />
                        </svg>
                      </span>
                      <span>{text}</span>
                    </motion.li>
                  ))}
                </ul>
                <motion.a
                  whileHover={{ scale: 1.03, y: -1 }}
                  whileTap={{ scale: 0.97 }}
                  href="#download"
                  className="btn btn-liquid"
                  onClick={(e) => navigateTo(e, "download", "download")}
                >
                  <span>{t.expCta}</span>
                </motion.a>
              </div>

              <div className="exp-stack">
                <motion.div className="glass exp-card" whileHover={{ y: -2 }} transition={{ duration: 0.2 }} style={{ borderRadius: "14px", padding: "16px" }}>
                  <div className="mock-top">
                    <span>Popup &amp; Ad Blocker</span>
                    <span className="mock-badge badge-red">{t.sc2Badge}</span>
                  </div>
                  <div className="mock-rows">
                    <div className="mock-row"><strong>"30 drawings limit reached"</strong><span>HIDDEN</span></div>
                    <div className="mock-row"><strong>Upgrade / Trial Banner</strong><span>REMOVED</span></div>
                    <div className="mock-row"><strong>Bottom Chart Ad Overlay</strong><span>BLOCKED</span></div>
                  </div>
                </motion.div>

                <div className="bento-2" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                  <motion.div className="glass exp-card" whileHover={{ y: -2 }} transition={{ duration: 0.2 }} style={{ borderRadius: "14px", padding: "14px" }}>
                    <div className="mock-top">
                      <span>tv-drawings.json</span>
                      <span className="mock-badge badge-blue">Local Disk</span>
                    </div>
                    <div className="mock-rows">
                      <div className="mock-row"><strong>BTCUSDT</strong><span>42</span></div>
                      <div className="mock-row"><strong>XAUUSD</strong><span>28</span></div>
                    </div>
                  </motion.div>
                  <motion.div className="glass exp-card" whileHover={{ y: -2 }} transition={{ duration: 0.2 }} style={{ borderRadius: "14px", padding: "14px" }}>
                    <div className="mock-top">
                      <span>Launcher</span>
                      <span className="mock-badge badge-green">CDP :9222</span>
                    </div>
                    <div className="mock-rows">
                      <div className="mock-row"><strong>Desktop</strong><span>Connected</span></div>
                      <div className="mock-row"><strong>Tray</strong><span>Active</span></div>
                    </div>
                  </motion.div>
                </div>

                <motion.div className="glass exp-card" whileHover={{ y: -2 }} transition={{ duration: 0.2 }} style={{ borderRadius: "14px", padding: "14px 16px" }}>
                  <div className="mock-top">
                    <span>PineTS Engine &amp; QR Sync</span>
                    <span className="mock-badge badge-blue">v0.1.4</span>
                  </div>
                  <div className="mock-rows">
                    <div className="mock-row"><strong>Local Indicators</strong><span>SMC · Trend · Volume</span></div>
                    <div className="mock-row"><strong>2-Way Sync</strong><span>QR · D1/KV</span></div>
                  </div>
                </motion.div>
              </div>
            </div>
          </motion.section>

          <motion.section initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.2 }} variants={fadeUp}>
            <motion.div className="community-banner glass" whileHover={{ y: -2 }} transition={{ duration: 0.2 }}>
              <div className="community-left">
                <div className="feature-icon" style={{ width: "44px", height: "44px", borderRadius: "12px" }}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M3 3v18h18" />
                    <path d="M18 17V9" />
                    <path d="M13 17V5" />
                    <path d="M8 17v-3" />
                  </svg>
                </div>
                <div>
                  <h3 style={{ fontSize: "1.1rem", marginBottom: "4px" }}>
                    {t.communityTitleLead} <span className="accent">{t.communityTitleAccent}</span>
                  </h3>
                  <p style={{ color: "var(--muted)", fontSize: "0.9rem" }}>{t.communitySub}</p>
                </div>
              </div>
              <motion.a whileHover={{ scale: 1.03, y: -1 }} whileTap={{ scale: 0.97 }} href="https://github.com/KuroHere/NoLineLimit" target="_blank" rel="noopener" className="btn btn-glass">
                <span>{t.ctaGithub}</span>
              </motion.a>
            </motion.div>
          </motion.section>

          <motion.section id="faq" initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.2 }} variants={fadeUp}>
            <div className="section-bar" />
            <h2 className="section-title">{t.faqTitle}</h2>
            <div className="faq-list">
              {faqItems.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={idx} className={`faq-item glass${isOpen ? " open" : ""}`}>
                    <button
                      type="button"
                      className="faq-trigger"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    >
                      <span>{item.q}</span>
                      <motion.span
                        className="faq-icon"
                        animate={{ rotate: isOpen ? 45 : 0 }}
                        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                      >
                        +
                      </motion.span>
                    </button>
                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          className="faq-content"
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                        >
                          <p>{item.a}</p>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          </motion.section>
            </>
          )}
        </motion.main>
      </AnimatePresence>

      <footer>
        <div className="container">
          <p>{t.footerDisclaimer}</p>
          <p>MIT License · <a href="https://github.com/KuroHere/NoLineLimit" target="_blank" rel="noopener" style={{ color: "var(--text)" }}>KuroHere/NoLineLimit</a></p>
        </div>
      </footer>
    </>
  );
}
