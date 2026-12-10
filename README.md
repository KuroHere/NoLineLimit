# NoLineLimit

Unlimited local drawing overlay & TradingView-style toolkit for **TradingView Desktop & Web** via Chrome DevTools Protocol (CDP).

## Features
- **Unlimited Local Drawings**: Draw freely on TradingView charts without hitting plan drawing limits, saved locally per ticker & timeframe.
- **Native TradingView Toolbar Sync**: Intercepts TradingView's left drawing toolbar and floating Favorites bar so you can use TradingView's own icons seamlessly.
- **Price & Time Anchoring**: Drawings stay anchored to price & bar timestamps across zoom, pan, resize, and timeframe switches.
- **Full TradingView-Grade Settings**:
  - Frosted-glass Settings modals (draggable header, inline rename, custom HSV + Alpha color picker, visual line-width & line-style pickers).
  - Dedicated config panels for Lines/Channels, Geometry (Rectangle with middle-line text gap & 8 resize handles), Fibonacci Retracement/Extension, Gann Box (Price & Time levels + opacity sliders), and Long/Short Position (Inputs & Style tabs).
  - Custom Templates (Save As, Rename, Delete, Set Default) & Global Settings (English / Tiếng Việt, General & Shape Shortcuts, Data & Sync, JSON Backup).
- **NoLineLimit Desktop Launcher**:
  - Clean dark GUI launcher (no terminal window on release).
  - Auto-launches TradingView in Debug Mode (`--remote-debugging-port=9222`), keeps watching in the background, and supports OS autostart (Windows, macOS, Linux).

## Quick Start
1. Download `NoLineLimit` from **Releases** (or build with `cargo build --release`).
2. Run `NoLineLimit`.
3. If TradingView was already open without Debug Mode, click **Restart (Debug)** once in the launcher.
4. Draw freely — your drawings are saved locally in your OS application data directory (`NoLineLimit/drawings.json`).

## Build from Source
```bash
cargo build --release
```
The compiled binary will be generated at `target/release/NoLineLimit.exe` (Windows) or `target/release/NoLineLimit` (Linux/macOS).
