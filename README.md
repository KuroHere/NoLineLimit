<div align="center">

# NoLineLimit

**Local client-side canvas drawing overlay for TradingView Desktop & Web via CDP.**

![Rust](https://img.shields.io/badge/Rust-Stable-000000?style=for-the-badge&logo=rust&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-Overlay-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![CDP](https://img.shields.io/badge/CDP-Port%209222-2962FF?style=for-the-badge&logo=googlechrome&logoColor=white)
![Drawings](https://img.shields.io/badge/Drawings-%E2%88%9E%20Local%20JSON-089981?style=for-the-badge)
![Windows](https://img.shields.io/badge/Platform-Windows-0078D6?style=for-the-badge&logo=windows&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-2962FF?style=for-the-badge)

</div>

---

<div align="center">

<img src="assets/no-more-30-limit.png" alt="No more 30 drawings limit" width="380" />

> *"You've reached the limit of 30 drawings on your chart. Upgrade now."*  
> **Yeah, no thanks.** Keep your lines on your own hard drive instead of someone else's cloud.

</div>

---

## Setup Guide
https://github.com/user-attachments/assets/0ef28c39-309e-409c-8c5a-af0e3975793a

## Features
- **Native Toolbar & Shortcut Sync**: Pick tools directly from TradingView's left drawing bar (or shortcuts like `Alt+T`, `Alt+H`, `Alt+F`), and draw onto the local `<canvas>` overlay.
- **Unlimited Local Storage**: Drawings are saved per ticker in `tv-drawings.json` + `localStorage` — no 30-drawing cap.
- **Full Toolset**: Trendline, Ray, Extended, Arrow, H-Line, H-Ray, V-Line, Cross, Box (50% midline), Parallel Channel, Fibonacci OTE, Long/Short R:R, Measure (% & Price), Brush, Path, Text, Eraser.
- **Live Chart Sync**: Reads TradingView's Price Axis ticks and tracks pan/zoom/resize across Candles, Heikin Ashi, Line, Area, Renko, and Bar charts.

## Setup & Run (Windows)
1. Install Rust if not installed yet:
   ```powershell
   winget install Rustlang.Rustup
   ```
2. Launch TradingView Desktop (or Chrome/Edge) with CDP enabled:
   ```powershell
   # Chrome (isolated profile)
   & "C:\Program Files\Google\Chrome\Application\chrome.exe" --remote-debugging-port=9222 --user-data-dir="$env:LOCALAPPDATA\NoLineLimit_Chrome" "https://www.tradingview.com/chart/"
   ```
3. Build and run the injector:
   ```powershell
   cargo run --release
   ```

---

*Disclaimer: Unofficial local client-side canvas overlay tool, not affiliated with TradingView.*
