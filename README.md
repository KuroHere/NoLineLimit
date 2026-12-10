# NoLineLimit

NoLineLimit adds a local drawing overlay to TradingView Desktop and TradingView Web using the Chrome DevTools Protocol (CDP). Your drawings are stored on your own machine instead of TradingView's servers, so you are not restricted by plan drawing limits.

## What it does

- Intercepts TradingView's left drawing toolbar and favorites bar so you can keep using the native icons you are already familiar with.
- Anchors drawings to bar timestamps and prices, keeping them aligned when you zoom, pan, resize the window, or switch timeframes.
- Includes style and input panels for trend lines, channels, rectangles, Fibonacci retracements and extensions, Gann boxes, and long/short position tools.
- Saves templates, custom shortcuts, and per-ticker drawings locally in your OS application data folder (`NoLineLimit/drawings.json`), with JSON export and import.
- Runs as a background desktop launcher (defaulting to Vietnamese, with English toggle) that watches for TradingView and attaches automatically whenever you open it.

## Installation & Setup

### 1. Download the release

Go to the [Releases](https://github.com/KuroHere/NoLineLimit/releases) page (or click the latest release in the right sidebar) and download the binary for your OS under **Assets** (for Windows, download `NoLineLimit.exe`).

### 2. Bypass Windows SmartScreen (Windows only)

Because `NoLineLimit.exe` is an unsigned indie build, Windows may show a **Windows protected your PC** prompt the first time you run it:

1. Click **More info**.
2. Click **Run anyway**.

*(Alternatively, right-click `NoLineLimit.exe` → **Properties** → check **Unblock** → **OK**, or build from source.)*

### 3. Run once & forget

1. Open `NoLineLimit`.
2. On first launch, NoLineLimit automatically enables OS autostart (running silently in the system tray via `--background` on reboot) and detects TradingView:
   - If TradingView is closed, it launches TradingView in Debug Mode automatically.
   - If TradingView is already open in normal mode (or if you close and reopen TradingView later), NoLineLimit detects it and restarts it into Debug Mode + injects automatically.
3. Wait a few seconds for TradingView to load — the launcher status turns green (`Running (1)` / `Đang chạy (1)`) once the overlay attaches.

### 4. Draw & run in the background

- Use TradingView's drawing bar or the floating **Overlay** toolbar directly on the chart.
- Click **Minimize to Background** (`Thu nhỏ chạy nền`) to hide the launcher from the taskbar into the system tray. Left-click the tray icon to reopen the window, or right-click it for **Open NoLineLimit** / **Quit**.
- If you run into an issue, click **Copy Log** (`Sao chép nhật ký`) in the Activity panel to copy the log lines for bug reports.

### TradingView Web (Browser)

To use NoLineLimit with TradingView in Chrome or Edge instead of the Desktop app, start your browser with remote debugging enabled:

```bash
chrome.exe --remote-debugging-port=9222
```

## Building from source

Requires Rust (`1.75+`). On Linux, install the GTK, X11/Wayland, and tray dependencies first:

```bash
sudo apt-get install -y libgtk-3-dev libxkbcommon-dev libxcb-render0-dev libxcb-shape0-dev libxcb-xfixes0-dev libssl-dev libxdo-dev libayatana-appindicator3-dev
```

Then build:

```bash
cargo build --release
```

The compiled executable will be at `target/release/NoLineLimit.exe` on Windows or `target/release/NoLineLimit` on Linux and macOS.
