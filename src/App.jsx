import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { i18n } from "./i18n.js";

function AmbientChartBg() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    let rafId = 0;

    const candles = Array.from({ length: 28 }, (_, i) => ({
      xNorm: (i + 0.5) / 28,
      baseY: 0.25 + Math.sin(i * 0.55) * 0.16 + ((i % 5) - 2) * 0.04,
      bodyH: 22 + (i % 4) * 12,
      wickH: 46 + (i % 3) * 18,
      up: i % 3 !== 0,
      speed: 0.00018 + (i % 4) * 0.00004,
      phase: i * 0.7
    }));

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function render(t) {
      const w = window.innerWidth;
      const h = window.innerHeight;
      ctx.clearRect(0, 0, w, h);

      const g1 = ctx.createRadialGradient(w * 0.12, h * 0.34, 10, w * 0.12, h * 0.34, w * 0.45);
      g1.addColorStop(0, "rgba(124, 92, 255, 0.18)");
      g1.addColorStop(1, "transparent");
      ctx.fillStyle = g1;
      ctx.fillRect(0, 0, w, h);

      const g2 = ctx.createRadialGradient(w * 0.88, h * 0.18, 10, w * 0.88, h * 0.18, w * 0.42);
      g2.addColorStop(0, "rgba(8, 153, 129, 0.12)");
      g2.addColorStop(1, "transparent");
      ctx.fillStyle = g2;
      ctx.fillRect(0, 0, w, h);

      const waves = [
        { amp: 28, freq: 0.0032, speed: 0.00035, yOff: 0.44, color: "rgba(124, 92, 255, 0.14)" },
        { amp: 22, freq: 0.0044, speed: -0.00028, yOff: 0.56, color: "rgba(157, 133, 255, 0.10)" },
        { amp: 34, freq: 0.0024, speed: 0.00022, yOff: 0.68, color: "rgba(8, 153, 129, 0.09)" }
      ];

      waves.forEach((wave) => {
        ctx.beginPath();
        for (let x = 0; x <= w; x += 14) {
          const y = h * wave.yOff + Math.sin(x * wave.freq + t * wave.speed) * wave.amp;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = wave.color;
        ctx.lineWidth = 1.6;
        ctx.stroke();
      });

      candles.forEach((c) => {
        const x = ((c.xNorm + t * c.speed) % 1.08 - 0.04) * w;
        const y = h * c.baseY + Math.sin(t * 0.00045 + c.phase) * 14;
        ctx.strokeStyle = c.up ? "rgba(8, 153, 129, 0.16)" : "rgba(124, 92, 255, 0.18)";
        ctx.fillStyle = c.up ? "rgba(8, 153, 129, 0.10)" : "rgba(124, 92, 255, 0.12)";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(x, y - c.wickH * 0.5);
        ctx.lineTo(x, y + c.wickH * 0.5);
        ctx.stroke();
        ctx.fillRect(x - 4.5, y - c.bodyH * 0.5, 9, c.bodyH);
      });

      rafId = requestAnimationFrame(render);
    }

    resize();
    rafId = requestAnimationFrame(render);
    window.addEventListener("resize", resize);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return <canvas ref={canvasRef} className="ambient-canvas" />;
}

function MiniChart() {
  const canvasRef = useRef(null);

  useEffect(() => {
    function draw() {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.parentElement.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      const ctx = canvas.getContext("2d");
      ctx.scale(dpr, dpr);

      const w = rect.width;
      const h = rect.height;
      ctx.clearRect(0, 0, w, h);

      const candles = [
        [130, 120, 136, 114], [120, 126, 130, 112], [126, 108, 128, 102],
        [108, 114, 118, 104], [114, 96, 116, 90], [96, 102, 106, 92],
        [102, 82, 105, 78], [82, 88, 92, 76], [88, 68, 90, 62],
        [68, 74, 78, 60], [74, 52, 76, 46], [52, 58, 64, 48]
      ];
      const step = (w - 40) / candles.length;
      candles.forEach((c, i) => {
        const x = 20 + i * step + step * 0.5;
        const up = c[1] < c[0];
        ctx.strokeStyle = up ? "#089981" : "#f23645";
        ctx.fillStyle = up ? "#089981" : "#f23645";
        ctx.beginPath();
        ctx.moveTo(x, c[2]);
        ctx.lineTo(x, c[3]);
        ctx.stroke();
        ctx.fillRect(x - 3.5, Math.min(c[0], c[1]), 7, Math.max(4, Math.abs(c[1] - c[0])));
      });

      ctx.strokeStyle = "#7c5cff";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(24, 138);
      ctx.lineTo(w - 24, 44);
      ctx.stroke();

      ctx.strokeStyle = "rgba(124, 92, 255, 0.5)";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(24, 102);
      ctx.lineTo(w - 24, 16);
      ctx.stroke();

      ctx.fillStyle = "rgba(124, 92, 255, 0.16)";
      ctx.fillRect(w * 0.48, h * 0.48, w * 0.32, 18);
      ctx.strokeStyle = "#7c5cff";
      ctx.lineWidth = 1.2;
      ctx.strokeRect(w * 0.48, h * 0.48, w * 0.32, 18);

      ctx.beginPath();
      ctx.arc(w * 0.66, h * 0.48 + 9, 12, 0, Math.PI * 2);
      ctx.stroke();
    }

    draw();
    window.addEventListener("resize", draw);
    return () => window.removeEventListener("resize", draw);
  }, []);

  return <canvas ref={canvasRef} />;
}

const fadeUp = {
  hidden: { opacity: 0, y: 18 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] } }
};

export default function App() {
  const [lang, setLang] = useState("en");
  const [menuOpen, setMenuOpen] = useState(false);
  const pickerRef = useRef(null);
  const t = i18n[lang];

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    function onDocClick(e) {
      if (pickerRef.current && !pickerRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener("click", onDocClick);
    return () => document.removeEventListener("click", onDocClick);
  }, []);

  const whatItems = [
    {
      text: t.w1,
      icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M18.178 8c5.096 0 5.096 8 0 8-5.095 0-7.133-8-12.739-8-4.585 0-4.585 8 0 8 5.606 0 7.644-8 12.74-8z"/></svg>
    },
    {
      text: t.w2,
      icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>
    },
    {
      text: t.w3,
      icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/><path d="M3 12c0 1.66 4 3 9 3s9-1.34 9-3"/></svg>
    },
    {
      text: t.w4,
      icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M15 6v12a3 3 0 1 0 3-3H6a3 3 0 1 0 3 3V6a3 3 0 1 0-3 3h12a3 3 0 1 0-3-3"/></svg>
    },
    {
      text: t.w5,
      icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="m6 15-4-4 6.75-6.77a7.79 7.79 0 0 1 11 11L13 22l-4-4 6.39-6.36a2.14 2.14 0 0 0-3-3L6 15"/></svg>
    },
    {
      text: t.w6,
      icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect width="20" height="14" x="2" y="3" rx="2"/><line x1="8" x2="16" y1="21" y2="21"/><line x1="12" x2="12" y1="17" y2="21"/></svg>
    }
  ];

  const featureItems = [
    {
      text: t.f1,
      icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M21.3 15.3a2.4 2.4 0 0 1 0 3.4l-2.6 2.6a2.4 2.4 0 0 1-3.4 0L2.7 8.7a2.41 2.41 0 0 1 0-3.4l2.6-2.6a2.41 2.41 0 0 1 3.4 0Z"/><path d="m14.5 12.5 2-2"/><path d="m11.5 9.5 2-2"/><path d="m8.5 6.5 2-2"/></svg>
    },
    {
      text: t.f2,
      icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/></svg>
    },
    {
      text: t.f3,
      icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>
    },
    {
      text: t.f4,
      icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M3 3v18h18"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/></svg>
    },
    {
      text: t.f5,
      icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/></svg>
    },
    {
      text: t.f6,
      icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/></svg>
    }
  ];

  return (
    <>
      <AmbientChartBg />

      <motion.header initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
        <div className="nav glass">
          <a href="#" className="brand">
            <img src="app.ico" alt="NoLineLimit" width="28" height="28" />
            <span>NoLineLimit</span>
          </a>
          <nav className="nav-links">
            <a href="#what">{t.navWhat}</a>
            <a href="#features">{t.navFeatures}</a>
            <a href="#showcase">{t.navShowcase}</a>
            <a href="#download">{t.navDownload}</a>
          </nav>
          <div className="nav-actions">
            <div ref={pickerRef} className={`lang-picker${menuOpen ? " open" : ""}`}>
              <button
                className="lang-trigger"
                type="button"
                aria-haspopup="listbox"
                onClick={(e) => {
                  e.stopPropagation();
                  setMenuOpen((prev) => !prev);
                }}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="m5 8 6 6"/><path d="m4 14 6-6 2-3"/><path d="M2 5h12"/><path d="M7 2h1"/><path d="m22 22-5-10-5 10"/><path d="M14 18h6"/></svg>
                <span>{t.label}</span>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6"/></svg>
              </button>
              <AnimatePresence>
                {menuOpen && (
                  <motion.div
                    className="lang-menu"
                    role="listbox"
                    style={{ display: "flex" }}
                    initial={{ opacity: 0, y: -6, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -6, scale: 0.96 }}
                    transition={{ duration: 0.16 }}
                  >
                    {["en", "vi"].map((code) => (
                      <button
                        key={code}
                        className={`lang-option${lang === code ? " active" : ""}`}
                        type="button"
                        onClick={() => {
                          setLang(code);
                          setMenuOpen(false);
                        }}
                      >
                        <span>{i18n[code].label}</span>
                        <span className="lang-check">
                          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5"/></svg>
                        </span>
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
            <a href="https://github.com/KuroHere/NoLineLimit/releases/latest" target="_blank" rel="noopener" className="btn btn-primary" style={{ padding: "7px 16px", fontSize: "0.84rem" }}>
              {t.navCta}
            </a>
          </div>
        </div>
      </motion.header>

      <main className="container">
        <motion.section className="hero" initial="hidden" animate="visible" variants={fadeUp}>
          <div className="hero-left">
            <div className="pill">
              <span className="pill-dot" />
              <span>{t.heroPill}</span>
            </div>
            <h1>
              {t.heroTitleTop} <span className="hero-accent">{t.heroTitleAccent}</span>
            </h1>
            <p className="hero-sub">{t.heroSub}</p>
            <div className="hero-cta">
              <motion.a
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                href="https://github.com/KuroHere/NoLineLimit/releases/latest"
                target="_blank"
                rel="noopener"
                className="btn btn-liquid"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/></svg>
                <span>{t.ctaDownload}</span>
              </motion.a>
              <motion.a
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                href="https://github.com/KuroHere/NoLineLimit"
                target="_blank"
                rel="noopener"
                className="btn btn-glass"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2z"/></svg>
                <span>{t.ctaGithub}</span>
              </motion.a>
            </div>
            <div className="trust-row">
              <span className="trust-item"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/></svg>100% Local</span>
              <span className="trust-item"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>No Ads</span>
              <span className="trust-item"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect width="18" height="11" x="3" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>Your Data</span>
            </div>
          </div>

          <div className="hero-visual">
            <div className="hero-chart-card glass">
              <div className="tv-topbar">
                <div className="tv-ticker">
                  <img src="app.ico" alt="" width="16" height="16" style={{ borderRadius: "4px" }} />
                  <strong>MNQ!</strong>
                </div>
                <div className="tv-tfs">
                  <span>1m</span><span>5m</span><span>15m</span><span className="active">1h</span><span>4h</span><span>D</span>
                </div>
                <span className="mock-badge badge-green">∞ Local</span>
              </div>
              <div className="tv-body">
                <div className="tv-leftbar">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 5v14M5 12h14"/></svg>
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 20 20 4"/></svg>
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 17h18M3 12h18M3 7h18"/></svg>
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 7V4h16v3M9 20h6M12 4v16"/></svg>
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="9"/></svg>
                </div>
                <div className="chart-mini" style={{ marginTop: 0, flex: 1 }}><MiniChart /></div>
              </div>
            </div>
            <div className="hero-float-panel">
              <div className="float-head">
                <span>NoLineLimit</span>
                <span className="toggle-pill" />
              </div>
              <div className="float-list">
                <div><span className="float-dot" /><span>Unlimited Drawings</span></div>
                <div><span className="float-dot" /><span>Ad Blocker</span></div>
                <div><span className="float-dot" /><span>Popup Blocker</span></div>
                <div><span className="float-dot" /><span>Auto-save JSON</span></div>
              </div>
            </div>
          </div>
        </motion.section>

        <motion.section id="what" initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.2 }} variants={fadeUp}>
          <div className="section-bar" />
          <h2 className="section-title">{t.whatTitle}</h2>
          <div className="compact-grid">
            {whatItems.map((item, idx) => (
              <motion.div
                key={idx}
                className="compact-card glass"
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.35, delay: idx * 0.05 }}
                whileHover={{ y: -2 }}
              >
                <div className="compact-icon">{item.icon}</div>
                <span>{item.text}</span>
              </motion.div>
            ))}
          </div>
        </motion.section>

        <motion.section id="features" initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.2 }} variants={fadeUp}>
          <div className="section-bar" />
          <h2 className="section-title">{t.featTitle}</h2>
          <div className="compact-grid">
            {featureItems.map((item, idx) => (
              <motion.div
                key={idx}
                className="compact-card glass"
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.35, delay: idx * 0.05 }}
                whileHover={{ y: -2 }}
              >
                <div className="compact-icon">{item.icon}</div>
                <span>{item.text}</span>
              </motion.div>
            ))}
          </div>
        </motion.section>

        <motion.section id="showcase" initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.15 }} variants={fadeUp}>
          <div className="exp-grid">
            <div>
              <div className="section-bar" style={{ margin: "0 0 12px" }} />
              <h2 className="section-title" style={{ textAlign: "left", marginBottom: "12px" }}>A Better TradingView Experience</h2>
              <p style={{ color: "var(--muted)", fontSize: "0.95rem" }}>
                Block ads, remove popups, and unlock the full potential of TradingView with NoLineLimit.
              </p>
              <ul className="exp-list">
                {whatItems.slice(0, 4).map((item, idx) => (
                  <li key={idx}>
                    <span className="exp-check">
                      <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5"/></svg>
                    </span>
                    <span>{item.text}</span>
                  </li>
                ))}
              </ul>
              <a href="#download" className="btn btn-liquid">
                <span>See More Features →</span>
              </a>
            </div>

            <div className="exp-stack">
              <div className="glass" style={{ borderRadius: "14px", padding: "16px" }}>
                <div className="mock-top">
                  <span>Popup &amp; Ad Blocker</span>
                  <span className="mock-badge badge-red">{t.sc2Badge}</span>
                </div>
                <div className="mock-rows">
                  <div className="mock-row"><strong>"30 drawings limit reached"</strong><span>HIDDEN</span></div>
                  <div className="mock-row"><strong>Upgrade / Trial Banner</strong><span>REMOVED</span></div>
                  <div className="mock-row"><strong>Bottom Chart Ad Overlay</strong><span>BLOCKED</span></div>
                </div>
              </div>

              <div className="bento-2" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                <div className="glass" style={{ borderRadius: "14px", padding: "14px" }}>
                  <div className="mock-top">
                    <span>tv-drawings.json</span>
                    <span className="mock-badge badge-blue">Local Disk</span>
                  </div>
                  <div className="mock-rows">
                    <div className="mock-row"><strong>BTCUSDT</strong><span>42</span></div>
                    <div className="mock-row"><strong>XAUUSD</strong><span>28</span></div>
                  </div>
                </div>
                <div className="glass" style={{ borderRadius: "14px", padding: "14px" }}>
                  <div className="mock-top">
                    <span>Launcher</span>
                    <span className="mock-badge badge-green">CDP :9222</span>
                  </div>
                  <div className="mock-rows">
                    <div className="mock-row"><strong>Desktop</strong><span>Connected</span></div>
                    <div className="mock-row"><strong>Tray</strong><span>Active</span></div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </motion.section>

        <motion.section initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.2 }} variants={fadeUp}>
          <div className="community-banner glass">
            <div className="community-left">
              <div className="compact-icon" style={{ width: "44px", height: "44px", borderRadius: "12px" }}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M3 3v18h18"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/></svg>
              </div>
              <div>
                <h3 style={{ fontSize: "1.1rem", marginBottom: "4px" }}>Open Source &amp; Community <span style={{ color: "var(--blue)" }}>Driven</span></h3>
                <p style={{ color: "var(--muted)", fontSize: "0.9rem" }}>NoLineLimit is open source. Join our community, contribute, or fork the project on GitHub.</p>
              </div>
            </div>
            <a href="https://github.com/KuroHere/NoLineLimit" target="_blank" rel="noopener" className="btn btn-glass">
              <span>{t.ctaGithub}</span>
            </a>
          </div>
        </motion.section>

        <motion.section id="faq" initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.2 }} variants={fadeUp}>
          <div className="section-bar" />
          <h2 className="section-title">{t.faqTitle}</h2>
          <div className="faq-list">
            <details className="faq-item glass">
              <summary>{t.q1}</summary>
              <p>{t.a1}</p>
            </details>
            <details className="faq-item glass">
              <summary>{t.q2}</summary>
              <p>{t.a2}</p>
            </details>
            <details className="faq-item glass">
              <summary>{t.q3}</summary>
              <p>{t.a3}</p>
            </details>
          </div>
        </motion.section>

        <motion.section id="download" initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.2 }} variants={fadeUp}>
          <div className="dl-card glass">
            <h2 className="section-title" style={{ marginBottom: "16px" }}>{t.dlTitle}</h2>
            <div className="bento-3">
              <div className="glass" style={{ padding: "16px", borderRadius: "12px" }}>
                <h4>Windows</h4>
                <p style={{ margin: "6px 0 10px" }}><code>NoLineLimit.exe</code></p>
                <a href="https://github.com/KuroHere/NoLineLimit/releases/latest" target="_blank" rel="noopener" style={{ color: "#9d85ff", fontWeight: 600, fontSize: "0.88rem" }}>{t.dlBtn}</a>
              </div>
              <div className="glass" style={{ padding: "16px", borderRadius: "12px" }}>
                <h4>macOS</h4>
                <p style={{ margin: "6px 0 10px" }}><code>arm64</code> / <code>x86_64</code></p>
                <a href="https://github.com/KuroHere/NoLineLimit/releases/latest" target="_blank" rel="noopener" style={{ color: "#9d85ff", fontWeight: 600, fontSize: "0.88rem" }}>{t.dlBtn}</a>
              </div>
              <div className="glass" style={{ padding: "16px", borderRadius: "12px" }}>
                <h4>Linux</h4>
                <p style={{ margin: "6px 0 10px" }}><code>NoLineLimit-linux-x86_64</code></p>
                <a href="https://github.com/KuroHere/NoLineLimit/releases/latest" target="_blank" rel="noopener" style={{ color: "#9d85ff", fontWeight: 600, fontSize: "0.88rem" }}>{t.dlBtn}</a>
              </div>
            </div>
            <p style={{ color: "var(--muted)", fontSize: "0.88rem", marginTop: "16px" }}>{t.dlSource}</p>
            <div className="code-block">cargo run --release</div>
          </div>
        </motion.section>
      </main>

      <footer>
        <div className="container">
          <p>{t.footerDisclaimer}</p>
          <p>MIT License · <a href="https://github.com/KuroHere/NoLineLimit" target="_blank" rel="noopener" style={{ color: "var(--text)" }}>KuroHere/NoLineLimit</a></p>
        </div>
      </footer>
    </>
  );
}
