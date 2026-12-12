const i18n = {
  en: {
    label: "English",
    navWhat: "What it does",
    navFeatures: "Features",
    navShowcase: "Preview",
    navDownload: "Download",
    navCta: "Download",
    heroPill: "Open Source · MIT · Rust + CDP",
    heroTitle: "Unlimited Drawings & Ad-Free TradingView",
    heroSub: "Local client-side <canvas> overlay for TradingView Desktop & Web. Bypass the 30-drawing cap, block ads & upgrade popups, and save everything locally.",
    ctaDownload: "Download Latest Release",
    ctaGithub: "View on GitHub",
    whatTitle: "What it does",
    w1: "Bypass 30-drawing limit on Free plan",
    w2: "Block TradingView ads & upgrade popups",
    w3: "Save unlimited drawings in local JSON",
    w4: "Sync native toolbar & Alt+T/H/F shortcuts",
    w5: "Weak/Strong Magnet & Shift angle snap",
    w6: "Works on TradingView Desktop & Web",
    featTitle: "Features",
    f1: "Lines, Channels, Pitchforks & Regression",
    f2: "Fib, Gann Box/Square & Time Cycles",
    f3: "Harmonic XABCD & Elliott Wave tools",
    f4: "Long/Short R:R, VWAP & Volume Profile",
    f5: "Auto-sync saved TradingView templates",
    f6: "System tray mode & GitHub auto-updater",
    sc1: "Unlimited local drawings on canvas",
    sc2Badge: "Blocked",
    sc2: "Blocks ads & upgrade popups automatically",
    sc3: "Saved per ticker on your hard drive",
    sc4r1: "TradingView Desktop",
    sc4r2: "System Tray & Autostart",
    sc4r3: "Template Sync",
    sc4: "Lightweight tray app with live CDP sync",
    faqTitle: "FAQ",
    q1: "Does it block TradingView ads and upgrade popups?",
    a1: "Yes. NoLineLimit automatically hides upgrade modals, the 30-drawing limit prompt, and chart ad banners.",
    q2: "Windows says \"Windows protected your PC\"?",
    a2: "The binary isn't signed with a paid certificate yet. Click More info → Run anyway, or build from source with Rust.",
    q3: "Where are my drawings stored?",
    a3: "All drawings are saved locally per ticker in tv-drawings.json and localStorage, never uploaded to any cloud.",
    dlTitle: "Download & Run",
    dlBtn: "Download →",
    dlSource: "Or build from source with Rust:",
    footerDisclaimer: "Unofficial local client-side canvas overlay tool, not affiliated with TradingView."
  },
  vi: {
    label: "Tiếng Việt",
    navWhat: "Làm được gì",
    navFeatures: "Tính năng",
    navShowcase: "Xem trước",
    navDownload: "Tải về",
    navCta: "Tải về",
    heroPill: "Mã nguồn mở · MIT · Rust + CDP",
    heroTitle: "Vẽ Không Giới Hạn & Chặn Quảng Cáo TradingView",
    heroSub: "Lớp phủ <canvas> cục bộ cho TradingView Desktop & Web. Vượt giới hạn 30 hình vẽ, chặn quảng cáo & popup nâng cấp, lưu toàn bộ trên ổ cứng.",
    ctaDownload: "Tải bản mới nhất",
    ctaGithub: "Xem trên GitHub",
    whatTitle: "Làm được gì",
    w1: "Vượt giới hạn 30 hình vẽ trên bản Free",
    w2: "Chặn quảng cáo & popup nâng cấp TradingView",
    w3: "Lưu không giới hạn hình vẽ vào JSON cục bộ",
    w4: "Đồng bộ thanh công cụ & phím tắt Alt+T/H/F",
    w5: "Bắt điểm Magnet & giữ Shift khóa góc",
    w6: "Chạy trên cả TradingView Desktop & Web",
    featTitle: "Các tính năng",
    f1: "Đường, Kênh giá, Pitchfork & Regression",
    f2: "Fibonacci, Gann Box/Square & Chu kỳ",
    f3: "Mô hình Harmonic XABCD & Sóng Elliott",
    f4: "Long/Short R:R, VWAP & Volume Profile",
    f5: "Tự động đồng bộ template đã lưu",
    f6: "Chạy nền System Tray & tự cập nhật",
    sc1: "Vẽ không giới hạn trên lớp canvas cục bộ",
    sc2Badge: "Đã chặn",
    sc2: "Tự động chặn quảng cáo & popup nâng cấp",
    sc3: "Lưu theo từng mã ngay trên ổ cứng",
    sc4r1: "TradingView Desktop",
    sc4r2: "System Tray & Khởi động cùng máy",
    sc4r3: "Đồng bộ Template",
    sc4: "App khay hệ thống nhẹ, đồng bộ CDP tức thì",
    faqTitle: "Câu hỏi thường gặp",
    q1: "Có chặn được quảng cáo và popup nâng cấp TradingView không?",
    a1: "Có. NoLineLimit tự động ẩn các popup mời nâng cấp, thông báo giới hạn 30 hình vẽ và banner quảng cáo trên biểu đồ.",
    q2: "Windows báo \"Windows protected your PC\"?",
    a2: "File chạy chưa được ký chứng chỉ trả phí. Bấm More info → Run anyway, hoặc tự build từ mã nguồn bằng Rust.",
    q3: "Hình vẽ được lưu ở đâu?",
    a3: "Toàn bộ hình vẽ được lưu cục bộ theo từng mã trong tv-drawings.json và localStorage, không gửi lên cloud.",
    dlTitle: "Tải Về & Cài Đặt",
    dlBtn: "Tải xuống →",
    dlSource: "Hoặc build từ mã nguồn bằng Rust:",
    footerDisclaimer: "Công cụ lớp phủ canvas cục bộ không chính thức, không liên kết với TradingView."
  }
};

const picker = document.getElementById("langPicker");
const trigger = document.getElementById("langTrigger");
const currentLabel = document.getElementById("langCurrent");
const options = document.querySelectorAll(".lang-option");

function applyLang(lang) {
  document.documentElement.lang = lang;
  currentLabel.textContent = i18n[lang].label;
  options.forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.lang === lang);
  });
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const key = el.getAttribute("data-i18n");
    if (i18n[lang][key]) {
      el.textContent = i18n[lang][key];
    }
  });
}

trigger.addEventListener("click", (e) => {
  e.stopPropagation();
  picker.classList.toggle("open");
});

options.forEach((btn) => {
  btn.addEventListener("click", () => {
    applyLang(btn.dataset.lang);
    picker.classList.remove("open");
  });
});

document.addEventListener("click", (e) => {
  if (!picker.contains(e.target)) {
    picker.classList.remove("open");
  }
});

function drawMiniChart() {
  const canvas = document.getElementById("miniChart");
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

  ctx.strokeStyle = "#2962ff";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(24, 138);
  ctx.lineTo(w - 24, 44);
  ctx.stroke();
}

window.addEventListener("resize", drawMiniChart);
drawMiniChart();
