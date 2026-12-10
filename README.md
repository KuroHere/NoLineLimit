# NoLineLimit

NoLineLimit adds a local drawing overlay to TradingView Desktop and TradingView Web using the Chrome DevTools Protocol (CDP). Your drawings are stored on your own machine instead of TradingView's servers, so you are not restricted by plan drawing limits.

## What it does

- Intercepts TradingView's left drawing toolbar and favorites bar so you can keep using the native icons you are already familiar with.
- Anchors drawings to bar timestamps and prices, keeping them aligned when you zoom, pan, resize the window, or switch timeframes.
- Includes style and input panels for trend lines, channels, rectangles, Fibonacci retracements and extensions, Gann boxes, and long/short position tools.
- Saves templates, custom shortcuts, and per-ticker drawings locally in your OS application data folder (`NoLineLimit/drawings.json`), with JSON export and import.
- Runs as a background desktop launcher (with English and Vietnamese UI) that watches for TradingView and attaches automatically whenever you open it.

## Getting started

1. Download the binary for your OS from the [Releases](https://github.com/KuroHere/NoLineLimit/releases) page, or build it yourself.
2. Open `NoLineLimit`.
3. If TradingView was already running without remote debugging enabled, click **Restart (Debug)** once in the launcher. After that, you can minimize NoLineLimit and it will attach automatically whenever TradingView starts.

## Building from source

Requires Rust (`1.75+`). On Linux, install the GTK/X11/Wayland development headers (`libgtk-3-dev`, `libxkbcommon-dev`, `libxcb-render0-dev`, `libxcb-shape0-dev`, `libxcb-xfixes0-dev`, `libssl-dev`).

```bash
cargo build --release
```

The compiled executable will be at `target/release/NoLineLimit.exe` on Windows or `target/release/NoLineLimit` on Linux and macOS.
