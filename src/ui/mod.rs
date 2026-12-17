mod changelog_modal;
mod main_panel;
mod theme;
mod tray;

use crate::config::{save_launcher_config, LauncherConfig};
use crate::i18n::tray_labels;
use crate::platform::trim_working_set;
use crate::state::{LogEntry, LogLevel, ReleaseInfo, SharedState};
use eframe::egui;
use std::sync::{Arc, Mutex as StdMutex};
use tray::{build_tray_icon, TrayState};

struct UiSnapshot {
    pub vi: bool,
    pub cdp_ok: bool,
    pub count: usize,
    pub is_launching: bool,
    pub upd_checking: bool,
    pub upd_downloading: bool,
    pub upd_progress: Option<f32>,
    pub upd_info: Option<ReleaseInfo>,
    pub upd_err: Option<String>,
    pub cfg: LauncherConfig,
}

pub struct NoLineLimitApp {
    shared: Arc<StdMutex<SharedState>>,
    port_buf: String,
    tv_path_buf: String,
    picked_path: Arc<StdMutex<Option<String>>>,
    tray: Option<TrayState>,
    copied_until: Option<std::time::Instant>,
    show_changelog: bool,
    expand_main_notes: bool,
    expand_push_notes: bool,
    dark_titlebar_applied: bool,
    show_debug_logs: bool,
    log_only_issues: bool,
    log_search: String,
    cached_logs: Vec<LogEntry>,
    cached_log_version: u64,
}

impl NoLineLimitApp {
    pub fn new(cc: &eframe::CreationContext<'_>, shared: Arc<StdMutex<SharedState>>, start_hidden: bool) -> Self {
        if start_hidden {
            cc.egui_ctx.send_viewport_cmd(egui::ViewportCommand::Visible(false));
            trim_working_set();
        }
        theme::load_system_font(&cc.egui_ctx);
        theme::apply_visuals(&cc.egui_ctx);

        let (port_buf, tv_path_buf, vi) = if let Ok(mut st) = shared.lock() {
            st.egui_ctx = Some(cc.egui_ctx.clone());
            (st.config.cdp_port.to_string(), st.config.custom_tv_path.clone(), st.config.language == "vi")
        } else {
            ("9222".to_string(), String::new(), false)
        };
        let tray = build_tray_icon(&cc.egui_ctx, vi);
        Self {
            shared,
            port_buf,
            tv_path_buf,
            picked_path: Arc::new(StdMutex::new(None)),
            tray,
            copied_until: None,
            show_changelog: false,
            expand_main_notes: true,
            expand_push_notes: true,
            dark_titlebar_applied: false,
            show_debug_logs: false,
            log_only_issues: false,
            log_search: String::new(),
            cached_logs: Vec::new(),
            cached_log_version: u64::MAX,
        }
    }
}

impl eframe::App for NoLineLimitApp {
    fn update(&mut self, ctx: &egui::Context, _frame: &mut eframe::Frame) {
        let allow_close = self
            .tray
            .as_ref()
            .map(|t| t.quit_requested.load(std::sync::atomic::Ordering::SeqCst))
            .unwrap_or(true);
        if !allow_close && ctx.input(|i| i.viewport().close_requested()) {
            ctx.send_viewport_cmd(egui::ViewportCommand::CancelClose);
            ctx.send_viewport_cmd(egui::ViewportCommand::Visible(false));
            #[cfg(target_os = "windows")]
            crate::platform::hide_main_window();
            ctx.request_repaint();
            trim_working_set();
            return;
        }
        let is_minimized = ctx.input(|i| i.viewport().minimized.unwrap_or(false));
        if is_minimized {
            return;
        }
        #[cfg(target_os = "windows")]
        if !self.dark_titlebar_applied {
            self.dark_titlebar_applied = crate::platform::set_dark_titlebar();
        }
        let mut snap = {
            let st = self.shared.lock().unwrap_or_else(|e| e.into_inner());
            if st.log_version != self.cached_log_version {
                self.cached_logs = st.logs.clone();
                self.cached_log_version = st.log_version;
            }
            UiSnapshot {
                vi: st.config.language == "vi",
                cdp_ok: st.cdp_reachable,
                count: st.connected_count,
                is_launching: st.launching,
                upd_checking: st.update_checking,
                upd_downloading: st.update_downloading,
                upd_progress: st.update_progress,
                upd_info: st.update_info.clone(),
                upd_err: st.update_error.clone(),
                cfg: st.config.clone(),
            }
        };

        let mut cfg_changed = false;
        if let Ok(mut picked) = self.picked_path.lock() {
            if let Some(p) = picked.take() {
                self.tv_path_buf = p.clone();
                snap.cfg.custom_tv_path = p;
                cfg_changed = true;
            }
        }

        let mut cfg = snap.cfg.clone();
        self.render_footer(ctx, snap.vi);

        egui::TopBottomPanel::top("header")
            .show_separator_line(false)
            .frame(
                egui::Frame::none()
                    .fill(theme::BG_BASE)
                    .stroke(egui::Stroke::new(1.0_f32, theme::BORDER_SUBTLE))
                    .inner_margin(egui::Margin { left: 18.0, right: 18.0, top: 14.0, bottom: 14.0 }),
            )
            .show(ctx, |ui| {
                self.render_header(ui, &snap, &mut cfg, &mut cfg_changed);
            });

        egui::CentralPanel::default()
            .frame(
                egui::Frame::none()
                    .fill(theme::BG_BASE)
                    .inner_margin(egui::Margin { left: 18.0, right: 18.0, top: 14.0, bottom: 14.0 }),
            )
            .show(ctx, |ui| {
                self.render_update_banner(ui, &snap);
                self.render_launch_button(ui, snap.vi, snap.cdp_ok, snap.is_launching, cfg.cdp_port);
                ui.add_space(12.0);
                Self::render_notice_card(ui, snap.vi);
                ui.add_space(16.0);
                self.render_settings_card(ctx, ui, snap.vi, &mut cfg, &mut cfg_changed);
                ui.add_space(12.0);
                self.render_activity_card(ctx, ui, snap.vi);
            });

        self.render_changelog_window(ctx, &snap);

        if cfg_changed {
            if let Some(tray) = &self.tray {
                let (show_label, quit_label) = tray_labels(cfg.language == "vi");
                tray.show_item.set_text(show_label);
                tray.quit_item.set_text(quit_label);
            }
            let merged_cfg = if let Ok(mut st) = self.shared.lock() {
                let old_port = st.config.cdp_port;
                if old_port != cfg.cdp_port {
                    st.log(LogLevel::Info, "CFG", format!("CDP port changed: {} -> {}", old_port, cfg.cdp_port));
                }
                if st.config.auto_inject != cfg.auto_inject {
                    st.log(LogLevel::Info, "CFG", format!("Auto-inject: {}", cfg.auto_inject));
                }
                if st.config.auto_launch_tv != cfg.auto_launch_tv {
                    st.log(LogLevel::Info, "CFG", format!("Auto-launch TV: {}", cfg.auto_launch_tv));
                }
                if st.config.auto_launch_tv_on_os_boot != cfg.auto_launch_tv_on_os_boot {
                    st.log(LogLevel::Info, "CFG", format!("Auto-launch TV on boot: {}", cfg.auto_launch_tv_on_os_boot));
                }
                if st.config.language != cfg.language {
                    st.log(LogLevel::Info, "CFG", format!("Language changed: {}", cfg.language));
                }
                if st.config.custom_tv_path != cfg.custom_tv_path {
                    st.log(LogLevel::Info, "CFG", format!("TradingView path updated: {}", if cfg.custom_tv_path.is_empty() { "auto" } else { &cfg.custom_tv_path }));
                }
                st.config.cdp_port = cfg.cdp_port;
                st.config.auto_inject = cfg.auto_inject;
                st.config.auto_launch_tv = cfg.auto_launch_tv;
                st.config.auto_launch_tv_on_os_boot = cfg.auto_launch_tv_on_os_boot;
                st.config.auto_start_os = cfg.auto_start_os;
                st.config.language = cfg.language;
                st.config.custom_tv_path = cfg.custom_tv_path;
                st.config.clone()
            } else {
                cfg
            };
            save_launcher_config(&merged_cfg);
        }
    }
}
