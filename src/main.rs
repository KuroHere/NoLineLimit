#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod cdp;
mod i18n;
mod launcher;
mod state;
mod ui;
mod updater;

use cdp::start_cdp_watcher;
use eframe::egui;
use state::{acquire_single_instance, load_launcher_config, LogEntry, SharedState};
use std::sync::{Arc, Mutex as StdMutex};
use ui::NoLineLimitApp;
use updater::spawn_check_updates;

fn main() -> eframe::Result<()> {
    let start_hidden = std::env::args().any(|a| a == "--background");
    let Some(_instance_guard) = acquire_single_instance(!start_hidden) else {
        return Ok(());
    };
    let cfg = load_launcher_config();
    let init_port = cfg.cdp_port;
    let shared = Arc::new(StdMutex::new(SharedState {
        config: cfg,
        cdp_reachable: false,
        connected_count: 0,
        logs: vec![LogEntry::new(format!(
            "NoLineLimit v{} started (CDP port {})",
            env!("CARGO_PKG_VERSION"),
            init_port
        ))],
        launching: false,
        update_checking: false,
        update_downloading: false,
        update_progress: None,
        update_info: None,
        update_error: None,
        egui_ctx: None,
    }));
    start_cdp_watcher(Arc::clone(&shared), start_hidden);
    spawn_check_updates(Arc::clone(&shared), false);

    let mut viewport = egui::ViewportBuilder::default()
        .with_inner_size([464.0, 748.0])
        .with_min_inner_size([430.0, 620.0])
        .with_visible(!start_hidden)
        .with_title("NoLineLimit");
    if let Ok(icon) = eframe::icon_data::from_png_bytes(&include_bytes!("../assets/app.ico")[22..]) {
        viewport = viewport.with_icon(Arc::new(icon));
    }

    let options = eframe::NativeOptions {
        viewport,
        ..Default::default()
    };

    eframe::run_native(
        "NoLineLimit",
        options,
        Box::new(move |cc| Ok(Box::new(NoLineLimitApp::new(cc, shared, start_hidden)))),
    )
}

#[cfg(test)]
mod tests {
    use crate::cdp::{is_tradingview_target, CdpTarget};
    use crate::updater::parse_semver;

    #[test]
    fn semver_parses_with_and_without_v_prefix() {
        assert_eq!(parse_semver("v1.2.3"), (1, 2, 3));
        assert_eq!(parse_semver("0.10.2"), (0, 10, 2));
        assert!(parse_semver("v0.2.0") > parse_semver("0.1.9"));
    }

    #[test]
    fn tradingview_target_filter_accepts_chart_pages_and_rejects_splash() {
        let valid = CdpTarget {
            id: "1".into(),
            title: "BTCUSDT".into(),
            url: "https://www.tradingview.com/chart/abc".into(),
            target_type: "page".into(),
            ws_url: None,
        };
        let splash = CdpTarget {
            id: "2".into(),
            title: "TradingView".into(),
            url: "https://www.tradingview.com/splashdata".into(),
            target_type: "page".into(),
            ws_url: None,
        };
        let worker = CdpTarget {
            id: "3".into(),
            title: "TradingView".into(),
            url: "https://www.tradingview.com/".into(),
            target_type: "service_worker".into(),
            ws_url: None,
        };
        assert!(is_tradingview_target(&valid));
        assert!(!is_tradingview_target(&splash));
        assert!(!is_tradingview_target(&worker));
    }
}
