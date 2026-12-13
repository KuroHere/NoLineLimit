use crate::i18n::{tr, tray_labels};
use crate::launcher::{is_tradingview_process_running, pick_tradingview_file, spawn_launch_tradingview, spawn_open_tradingview_web};
use crate::state::{app_data_dir, open_data_folder, save_launcher_config, set_os_autostart, trim_working_set, LauncherConfig, LogEntry, LogLevel, ReleaseInfo, SharedState};
#[cfg(target_os = "windows")]
use crate::state::{focus_existing_window, hide_main_window, set_dark_titlebar};
use crate::updater::{spawn_apply_update, spawn_check_updates};
use eframe::egui;
use std::sync::{Arc, Mutex as StdMutex};
use std::time::Duration;

struct TrayState {
    _tray: tray_icon::TrayIcon,
    show_item: tray_icon::menu::MenuItem,
    quit_item: tray_icon::menu::MenuItem,
}

struct UiSnapshot {
    vi: bool,
    cdp_ok: bool,
    count: usize,
    is_launching: bool,
    upd_checking: bool,
    upd_downloading: bool,
    upd_progress: Option<f32>,
    upd_info: Option<ReleaseInfo>,
    upd_err: Option<String>,
    cfg: LauncherConfig,
    logs: Vec<LogEntry>,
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
}

mod theme {
    use eframe::egui::Color32;

    pub const BG_BASE: Color32 = Color32::from_rgb(15, 18, 25);
    pub const BG_SURFACE: Color32 = Color32::from_rgb(22, 27, 38);
    pub const BG_INSET: Color32 = Color32::from_rgb(14, 17, 24);
    pub const BG_ELEVATED: Color32 = Color32::from_rgb(27, 32, 44);
    pub const BG_HOVER: Color32 = Color32::from_rgb(38, 43, 54);
    pub const BORDER: Color32 = Color32::from_rgb(38, 46, 64);
    pub const BORDER_HOVER: Color32 = Color32::from_rgb(70, 78, 96);
    pub const TEXT_PRIMARY: Color32 = Color32::from_rgb(241, 245, 249);
    pub const TEXT_SECONDARY: Color32 = Color32::from_rgb(203, 213, 225);
    pub const TEXT_BODY: Color32 = Color32::from_rgb(176, 185, 202);
    pub const TEXT_MUTED: Color32 = Color32::from_rgb(148, 163, 184);
    pub const TEXT_DIM: Color32 = Color32::from_rgb(100, 116, 139);
    pub const ACCENT: Color32 = Color32::from_rgb(41, 98, 255);
    pub const ACCENT_LIGHT: Color32 = Color32::from_rgb(96, 165, 250);
    pub const WARNING: Color32 = Color32::from_rgb(251, 191, 36);
    pub const SUCCESS: Color32 = Color32::from_rgb(16, 185, 129);
    pub const SUCCESS_BRIGHT: Color32 = Color32::from_rgb(74, 222, 128);
    pub const WARN: Color32 = Color32::from_rgb(245, 158, 11);
    pub const DANGER: Color32 = Color32::from_rgb(248, 113, 113);
}

fn card_frame() -> egui::Frame {
    egui::Frame::none()
        .fill(theme::BG_SURFACE)
        .stroke(egui::Stroke::new(1.0_f32, theme::BORDER))
        .rounding(11.0)
}

fn toggle_row(ui: &mut egui::Ui, on: &mut bool, label: &str) -> bool {
    let mut changed = false;
    ui.horizontal(|ui| {
        let desired = egui::vec2(34.0, 19.0);
        let (rect, resp) = ui.allocate_exact_size(desired, egui::Sense::click());
        if resp.clicked() {
            *on = !*on;
            changed = true;
        }
        let how_on = ui.ctx().animate_bool(resp.id, *on);
        let bg = if *on {
            theme::ACCENT
        } else if resp.hovered() {
            theme::BG_HOVER
        } else {
            theme::BG_ELEVATED
        };
        let stroke_col = if *on {
            theme::ACCENT
        } else if resp.hovered() {
            theme::BORDER_HOVER
        } else {
            theme::BORDER
        };
        let radius = rect.height() * 0.5;
        ui.painter().rect_filled(rect, radius, bg);
        ui.painter().rect_stroke(rect, radius, egui::Stroke::new(1.0_f32, stroke_col));
        let circle_x = egui::lerp((rect.left() + radius)..=(rect.right() - radius), how_on);
        let center = egui::pos2(circle_x, rect.center().y);
        let thumb_col = if *on { egui::Color32::WHITE } else { theme::TEXT_MUTED };
        ui.painter().circle_filled(center, radius - 3.0, thumb_col);
        ui.add_space(4.0);
        let lbl_resp = ui.add(
            egui::Label::new(egui::RichText::new(label).size(12.5).color(theme::TEXT_SECONDARY))
                .sense(egui::Sense::click()),
        );
        if lbl_resp.clicked() {
            *on = !*on;
            changed = true;
        }
    });
    changed
}

fn log_level_color(level: LogLevel) -> egui::Color32 {
    match level {
        LogLevel::Error => theme::DANGER,
        LogLevel::Warn => theme::WARN,
        LogLevel::Success => theme::SUCCESS,
        LogLevel::Info => theme::ACCENT_LIGHT,
    }
}

fn load_system_font(ctx: &egui::Context) {
    let prop_candidates: &[&str] = &[
        r"C:\Windows\Fonts\segoeui.ttf",
        r"C:\Windows\Fonts\arial.ttf",
        "/System/Library/Fonts/Supplemental/Arial.ttf",
        "/System/Library/Fonts/SFNS.ttf",
        "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
        "/usr/share/fonts/TTF/DejaVuSans.ttf",
    ];
    let mono_candidates: &[&str] = &[
        r"C:\Windows\Fonts\consola.ttf",
        "/System/Library/Fonts/SFNSMono.ttf",
        "/System/Library/Fonts/Menlo.ttc",
        "/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf",
    ];
    let mut fonts = egui::FontDefinitions::default();
    let mut loaded = false;
    for path in prop_candidates {
        if let Ok(bytes) = std::fs::read(path) {
            fonts.font_data.insert("sys_font".to_owned(), egui::FontData::from_owned(bytes));
            fonts.families.entry(egui::FontFamily::Proportional).or_default().insert(0, "sys_font".to_owned());
            loaded = true;
            break;
        }
    }
    for path in mono_candidates {
        if let Ok(bytes) = std::fs::read(path) {
            fonts.font_data.insert("sys_mono".to_owned(), egui::FontData::from_owned(bytes));
            fonts.families.entry(egui::FontFamily::Monospace).or_default().insert(0, "sys_mono".to_owned());
            loaded = true;
            break;
        }
    }
    if loaded {
        ctx.set_fonts(fonts);
    }
}

fn restore_main_window(ctx: &egui::Context) {
    #[cfg(target_os = "windows")]
    focus_existing_window();
    ctx.send_viewport_cmd(egui::ViewportCommand::Visible(true));
    ctx.send_viewport_cmd(egui::ViewportCommand::Minimized(false));
    ctx.send_viewport_cmd(egui::ViewportCommand::Focus);
    ctx.request_repaint();
}

fn build_tray_icon(ctx: &egui::Context, vi: bool) -> Option<TrayState> {
    use tray_icon::menu::{Menu, MenuEvent, MenuItem};
    use tray_icon::{Icon, MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};

    let png_icon = eframe::icon_data::from_png_bytes(&include_bytes!("../assets/app.ico")[22..]).ok()?;
    let icon = Icon::from_rgba(png_icon.rgba, png_icon.width, png_icon.height).ok()?;
    let menu = Menu::new();
    let (show_label, quit_label) = tray_labels(vi);
    let show_item = MenuItem::new(show_label, true, None);
    let quit_item = MenuItem::new(quit_label, true, None);
    let show_id = show_item.id().clone();
    let quit_id = quit_item.id().clone();
    let _ = menu.append(&show_item);
    let _ = menu.append(&quit_item);

    let ctx_menu = ctx.clone();
    MenuEvent::set_event_handler(Some(move |ev: MenuEvent| {
        if ev.id == show_id {
            restore_main_window(&ctx_menu);
        } else if ev.id == quit_id {
            std::process::exit(0);
        }
    }));

    let ctx_click = ctx.clone();
    TrayIconEvent::set_event_handler(Some(move |ev: TrayIconEvent| {
        if matches!(
            ev,
            TrayIconEvent::Click {
                button: MouseButton::Left,
                button_state: MouseButtonState::Up,
                ..
            } | TrayIconEvent::DoubleClick {
                button: MouseButton::Left,
                ..
            }
        ) {
            restore_main_window(&ctx_click);
        }
    }));

    let tray = TrayIconBuilder::new()
        .with_menu(Box::new(menu))
        .with_tooltip("NoLineLimit")
        .with_icon(icon)
        .build()
        .ok()?;
    Some(TrayState {
        _tray: tray,
        show_item,
        quit_item,
    })
}

fn draw_app_logo(ui: &mut egui::Ui) {
    let (rect, _) = ui.allocate_exact_size(egui::vec2(38.0, 38.0), egui::Sense::hover());
    let p = ui.painter();
    p.rect_filled(rect, 9.5, egui::Color32::from_rgb(37, 99, 235));
    let top_glow = egui::Rect::from_min_max(rect.min, egui::pos2(rect.max.x, rect.center().y));
    p.rect_filled(top_glow, 9.5, egui::Color32::from_rgba_unmultiplied(96, 165, 250, 48));
    p.rect_stroke(rect, 9.5, egui::Stroke::new(1.0_f32, egui::Color32::from_rgba_unmultiplied(147, 197, 253, 90)));
    let l = rect.left();
    let t = rect.top();
    let s = rect.width() / 28.0;
    let pt = |x: f32, y: f32| egui::pos2(l + x * s, t + y * s);
    let stroke = egui::Stroke::new(2.0_f32, egui::Color32::WHITE);
    p.line_segment([pt(7.5, 19.5), pt(11.5, 11.5)], stroke);
    p.line_segment([pt(11.5, 11.5), pt(16.0, 16.5)], stroke);
    p.line_segment([pt(16.0, 16.5), pt(20.5, 8.5)], stroke);
    for c in [pt(7.5, 19.5), pt(11.5, 11.5), pt(16.0, 16.5), pt(20.5, 8.5)] {
        p.circle_filled(c, 2.3 * s, egui::Color32::from_rgb(29, 78, 216));
        p.circle_stroke(c, 2.3 * s, egui::Stroke::new(1.4_f32, egui::Color32::WHITE));
    }
}

impl NoLineLimitApp {
    pub fn new(cc: &eframe::CreationContext<'_>, shared: Arc<StdMutex<SharedState>>, start_hidden: bool) -> Self {
        if start_hidden {
            cc.egui_ctx.send_viewport_cmd(egui::ViewportCommand::Visible(false));
            trim_working_set();
        }
        load_system_font(&cc.egui_ctx);
        let mut visuals = egui::Visuals::dark();
        visuals.window_fill = theme::BG_BASE;
        visuals.panel_fill = theme::BG_BASE;
        visuals.widgets.inactive.bg_fill = theme::BG_ELEVATED;
        visuals.widgets.inactive.bg_stroke = egui::Stroke::new(1.0_f32, theme::BORDER);
        visuals.widgets.hovered.bg_fill = theme::BG_HOVER;
        visuals.widgets.hovered.bg_stroke = egui::Stroke::new(1.0_f32, theme::BORDER_HOVER);
        visuals.selection.bg_fill = theme::ACCENT;
        cc.egui_ctx.set_visuals(visuals);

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
        }
    }

    fn render_footer(&self, ctx: &egui::Context, vi: bool) {
        egui::TopBottomPanel::bottom("footer")
            .show_separator_line(false)
            .frame(
                egui::Frame::none()
                    .fill(egui::Color32::from_rgb(15, 18, 25))
                    .inner_margin(egui::Margin { left: 18.0, right: 18.0, top: 8.0, bottom: 16.0 }),
            )
            .show(ctx, |ui| {
                ui.horizontal(|ui| {
                    if ui
                        .add(
                            egui::Button::new(tr(vi, "Open Data Folder", "Mở thư mục dữ liệu"))
                                .fill(egui::Color32::from_rgb(26, 31, 43))
                                .rounding(9.0)
                                .min_size(egui::vec2(150.0, 34.0)),
                        )
                        .clicked()
                    {
                        open_data_folder();
                        if let Ok(mut st) = self.shared.lock() {
                            st.push_log(format!("Opened data folder: {}", app_data_dir().display()));
                        }
                    }
                    ui.with_layout(egui::Layout::right_to_left(egui::Align::Center), |ui| {
                        ui.label(
                            egui::RichText::new(tr(vi, "Close (X) hides to system tray", "Bấm X để thu gọn chạy nền"))
                                .size(11.0)
                                .color(egui::Color32::from_rgb(100, 116, 139)),
                        );
                    });
                });
            });
    }

    fn render_header(
        &mut self,
        ui: &mut egui::Ui,
        snap: &UiSnapshot,
        cfg: &mut LauncherConfig,
        cfg_changed: &mut bool,
    ) {
        let vi = snap.vi;
        ui.horizontal(|ui| {
            draw_app_logo(ui);
            ui.add_space(10.0);
            ui.vertical(|ui| {
                ui.horizontal(|ui| {
                    ui.label(egui::RichText::new("NoLineLimit").size(19.0).strong().color(theme::TEXT_PRIMARY));
                    ui.add_space(4.0);
                    let has_upd = snap.upd_info.as_ref().is_some_and(|u| u.update_available);
                    let ver_btn = egui::Button::new(
                        egui::RichText::new(concat!("v", env!("CARGO_PKG_VERSION")))
                            .size(10.5)
                            .color(if has_upd { theme::ACCENT_LIGHT } else { theme::TEXT_MUTED }),
                    )
                    .fill(egui::Color32::from_rgb(30, 36, 51))
                    .rounding(99.0);
                    if ui.add(ver_btn).on_hover_text(tr(vi, "View Changelog & Updates", "Xem Changelog & Cập nhật")).clicked() {
                        self.show_changelog = true;
                        if snap.upd_info.is_none() && !snap.upd_checking {
                            spawn_check_updates(Arc::clone(&self.shared), true);
                        }
                    }
                    let cl_btn = egui::Button::new(
                        egui::RichText::new(tr(vi, "Changelog", "Nhật ký bản"))
                            .size(10.5)
                            .color(theme::TEXT_MUTED),
                    )
                    .fill(egui::Color32::from_rgb(24, 29, 42))
                    .rounding(99.0);
                    if ui.add(cl_btn).clicked() {
                        self.show_changelog = true;
                        if snap.upd_info.is_none() && !snap.upd_checking {
                            spawn_check_updates(Arc::clone(&self.shared), true);
                        }
                    }
                });
                ui.label(
                    egui::RichText::new(tr(vi, "Unlimited Drawing Overlay", "Công cụ vẽ không giới hạn"))
                        .size(11.5)
                        .color(theme::TEXT_MUTED),
                );
            });

            ui.with_layout(egui::Layout::right_to_left(egui::Align::Center), |ui| {
                let lang_btn = egui::Button::new(egui::RichText::new(if vi { "VI" } else { "EN" }).size(11.5).strong())
                    .fill(theme::BG_ELEVATED)
                    .rounding(8.0)
                    .min_size(egui::vec2(32.0, 28.0));
                if ui.add(lang_btn).clicked() {
                    cfg.language = if vi { "en".to_string() } else { "vi".to_string() };
                    *cfg_changed = true;
                }

                let (status_txt, status_col) = if snap.count > 0 {
                    (format!("{} ({})", tr(vi, "Active", "Đang chạy"), snap.count), theme::SUCCESS)
                } else if snap.cdp_ok {
                    (tr(vi, "Debug Ready", "Debug sẵn sàng").to_string(), egui::Color32::from_rgb(59, 130, 246))
                } else {
                    (tr(vi, "Waiting", "Đang chờ").to_string(), theme::WARN)
                };
                egui::Frame::none()
                    .fill(egui::Color32::from_rgb(19, 25, 40))
                    .stroke(egui::Stroke::new(1.0_f32, egui::Color32::from_rgba_unmultiplied(status_col.r(), status_col.g(), status_col.b(), 140)))
                    .rounding(99.0)
                    .inner_margin(egui::Margin::symmetric(11.0, 5.0))
                    .show(ui, |ui| {
                        ui.horizontal(|ui| {
                            ui.label(egui::RichText::new(status_txt).size(11.5).strong().color(status_col));
                            let (dot_r, _) = ui.allocate_exact_size(egui::vec2(7.0, 7.0), egui::Sense::hover());
                            ui.painter().circle_filled(dot_r.center(), 3.5, status_col);
                        });
                    });
            });
        });
    }

    fn render_update_banner(&mut self, ui: &mut egui::Ui, snap: &UiSnapshot) {
        let vi = snap.vi;
        let upd_downloading = snap.upd_downloading;
        let upd_progress = snap.upd_progress;
        let upd_err = &snap.upd_err;
        let Some(ref info) = snap.upd_info else {
            return;
        };
        if !info.update_available {
            return;
        }
        egui::Frame::none()
            .fill(egui::Color32::from_rgb(20, 33, 61))
            .stroke(egui::Stroke::new(1.0_f32, theme::ACCENT))
            .rounding(11.0)
            .inner_margin(11.0)
            .show(ui, |ui| {
                ui.horizontal(|ui| {
                    ui.vertical(|ui| {
                        let sha_suffix = if info.release_sha.is_empty() {
                            String::new()
                        } else {
                            format!(" · #{}", info.release_sha)
                        };
                        let banner_title = if info.is_push_update {
                            format!("{} ({}{})", tr(vi, "Push update ready:", "Có bản cập nhật mới (Push):"), info.tag_name, sha_suffix)
                        } else {
                            format!("{} {}{}", tr(vi, "Update ready:", "Có bản cập nhật mới:"), info.tag_name, sha_suffix)
                        };
                        ui.label(
                            egui::RichText::new(banner_title)
                                .size(12.5)
                                .strong()
                                .color(if info.is_push_update { egui::Color32::from_rgb(125, 211, 252) } else { egui::Color32::from_rgb(147, 197, 253) }),
                        );
                        if let Some(ref bsha) = info.building_sha {
                            ui.label(
                                egui::RichText::new(format!(
                                    "{} #{}",
                                    tr(vi, "GitHub CI is building newer push", "GitHub đang build bản mới"),
                                    bsha
                                ))
                                .size(10.5)
                                .color(theme::WARNING),
                            );
                        }
                        if let Some(ref err) = upd_err {
                            ui.label(egui::RichText::new(err).size(11.0).color(theme::DANGER));
                        }
                    });
                    ui.with_layout(egui::Layout::right_to_left(egui::Align::Center), |ui| {
                        let upd_label = if upd_downloading {
                            let pct = upd_progress.map(|p| (p * 100.0).round() as u32).unwrap_or(0);
                            if info.release_sha.is_empty() {
                                format!("{} {}%", tr(vi, "Updating", "Đang tải"), pct)
                            } else {
                                format!("{} #{} ({}%)", tr(vi, "Updating", "Đang tải"), info.release_sha, pct)
                            }
                        } else {
                            tr(vi, "Update & Restart", "Cập nhật ngay").to_string()
                        };
                        let upd_btn = egui::Button::new(egui::RichText::new(upd_label).size(11.5).color(egui::Color32::WHITE).strong())
                            .fill(theme::ACCENT)
                            .rounding(7.0);
                        if ui.add_enabled(!upd_downloading && !info.asset_url.is_empty(), upd_btn).clicked() {
                            spawn_apply_update(Arc::clone(&self.shared), info.asset_url.clone(), info.asset_stamp.clone());
                        }
                        let see_btn = egui::Button::new(
                            egui::RichText::new(tr(vi, "Changelog", "Xem thay đổi"))
                                .size(11.5)
                                .color(theme::TEXT_SECONDARY),
                        )
                        .fill(egui::Color32::from_rgb(30, 41, 59))
                        .rounding(7.0);
                        if ui.add(see_btn).clicked() {
                            self.show_changelog = true;
                        }
                    });
                });
                if upd_downloading {
                    ui.add_space(7.0);
                    let pct = upd_progress.unwrap_or(0.0).clamp(0.0, 1.0);
                    ui.add(
                        egui::ProgressBar::new(pct)
                            .desired_height(4.0)
                            .fill(theme::ACCENT_LIGHT),
                    );
                }
            });
        ui.add_space(10.0);
    }

    fn render_notice_card(ui: &mut egui::Ui, vi: bool) {
        card_frame().inner_margin(13.0).show(ui, |ui| {
            ui.horizontal(|ui| {
                let (ico_r, _) = ui.allocate_exact_size(egui::vec2(20.0, 20.0), egui::Sense::hover());
                ui.painter().circle_filled(ico_r.center(), 9.5, egui::Color32::from_rgb(14, 165, 233));
                ui.painter().text(
                    ico_r.center(),
                    egui::Align2::CENTER_CENTER,
                    "i",
                    egui::FontId::proportional(12.5),
                    egui::Color32::from_rgb(15, 18, 25),
                );
                ui.add_space(8.0);
                ui.vertical(|ui| {
                    ui.label(
                        egui::RichText::new(tr(vi, "Before Injecting", "Lưu ý trước khi inject"))
                            .size(13.0)
                            .strong()
                            .color(egui::Color32::from_rgb(56, 189, 248)),
                    );
                    ui.add_space(2.0);
                    ui.label(
                        egui::RichText::new(tr(
                            vi,
                            "NoLineLimit automatically detects and restarts TradingView into Debug Mode whenever needed, even if you close and reopen TradingView later. Minimize to the tray and forget it.",
                            "NoLineLimit tự động phát hiện và khởi động lại TradingView sang chế độ Debug khi cần, kể cả khi bạn tắt rồi mở lại TradingView. Chỉ cần mở 1 lần và thu nhỏ xuống khay hệ thống.",
                        ))
                        .size(11.5)
                        .color(egui::Color32::from_rgb(176, 185, 202)),
                    );
                });
            });
        });
    }

    fn render_launch_button(&self, ui: &mut egui::Ui, vi: bool, cdp_ok: bool, is_launching: bool, cdp_port: u16) {
        let avail_w = ui.available_width();
        let gap = 8.0;
        let app_w = ((avail_w - gap) * 0.62).max(120.0);
        let web_w = (avail_w - gap - app_w).max(90.0);
        let (btn_text, btn_fill, btn_fg) = if is_launching {
            (
                tr(vi, "Starting App...", "Đang khởi động App..."),
                egui::Color32::from_rgb(30, 41, 59),
                egui::Color32::from_rgb(148, 163, 184),
            )
        } else if cdp_ok {
            (
                tr(vi, "Restart App", "Khởi động lại App"),
                egui::Color32::from_rgb(26, 31, 43),
                egui::Color32::from_rgb(226, 232, 240),
            )
        } else {
            (
                tr(vi, "Open App", "Mở App"),
                egui::Color32::from_rgb(41, 98, 255),
                egui::Color32::WHITE,
            )
        };
        ui.horizontal(|ui| {
            ui.spacing_mut().item_spacing.x = gap;
            let smart_btn = egui::Button::new(egui::RichText::new(btn_text).size(13.0).color(btn_fg).strong())
                .fill(btn_fill)
                .rounding(9.0)
                .min_size(egui::vec2(app_w, 38.0));
            if ui.add_enabled(!is_launching, smart_btn).clicked() {
                let need_restart = cdp_ok || is_tradingview_process_running();
                spawn_launch_tradingview(
                    Arc::clone(&self.shared),
                    cdp_port,
                    need_restart,
                    if need_restart { "Restarted" } else { "Launched" },
                );
            }
            let web_btn = egui::Button::new(
                egui::RichText::new(tr(vi, "Open Web", "Mở Web"))
                    .size(13.0)
                    .color(egui::Color32::from_rgb(226, 232, 240))
                    .strong(),
            )
            .fill(egui::Color32::from_rgb(26, 31, 43))
            .stroke(egui::Stroke::new(1.0_f32, egui::Color32::from_rgb(51, 65, 85)))
            .rounding(9.0)
            .min_size(egui::vec2(web_w, 38.0));
            if ui.add(web_btn).clicked() {
                spawn_open_tradingview_web(Arc::clone(&self.shared), cdp_port, cdp_ok);
            }
        });
    }

    fn render_settings_card(&mut self, ctx: &egui::Context, ui: &mut egui::Ui, vi: bool, cfg: &mut LauncherConfig, cfg_changed: &mut bool) {
        card_frame().inner_margin(14.0).show(ui, |ui| {
            ui.label(egui::RichText::new(tr(vi, "Settings", "Cài đặt")).size(12.5).strong().color(theme::TEXT_PRIMARY));
            ui.add_space(10.0);
            if toggle_row(ui, &mut cfg.auto_inject, tr(vi, "Auto-inject whenever TradingView opens", "Tự động inject mỗi khi bật TradingView")) {
                *cfg_changed = true;
            }
            ui.add_space(7.0);
            if toggle_row(ui, &mut cfg.auto_launch_tv, tr(vi, "Auto-launch TradingView in Debug Mode on startup", "Tự mở TradingView chế độ Debug khi bật app")) {
                *cfg_changed = true;
            }
            ui.add_space(7.0);
            if toggle_row(ui, &mut cfg.auto_launch_tv_on_os_boot, tr(vi, "Also auto-launch TradingView on OS reboot", "Tự mở luôn TradingView khi khởi động lại máy")) {
                *cfg_changed = true;
            }
            ui.add_space(7.0);
            if toggle_row(ui, &mut cfg.auto_start_os, tr(vi, "Start NoLineLimit automatically with OS", "Tự khởi động NoLineLimit cùng hệ điều hành")) {
                let res = set_os_autostart(cfg.auto_start_os);
                if let Ok(mut st) = self.shared.lock() {
                    match res {
                        Ok(()) => st.push_log(if cfg.auto_start_os { "OS autostart enabled" } else { "OS autostart disabled" }),
                        Err(e) => st.push_log(format!("Autostart error: {e}")),
                    }
                }
                *cfg_changed = true;
            }
            ui.add_space(10.0);
            ui.separator();
            ui.add_space(8.0);
            ui.horizontal(|ui| {
                ui.label(egui::RichText::new(tr(vi, "CDP Debug Port", "Cổng Debug CDP")).color(egui::Color32::from_rgb(203, 213, 225)));
                ui.with_layout(egui::Layout::right_to_left(egui::Align::Center), |ui| {
                    let resp = ui.add(egui::TextEdit::singleline(&mut self.port_buf).desired_width(64.0));
                    if resp.changed() {
                        if let Ok(p) = self.port_buf.trim().parse::<u16>() {
                            if p > 0 {
                                cfg.cdp_port = p;
                                *cfg_changed = true;
                            }
                        }
                    }
                });
            });
            ui.add_space(6.0);
            ui.horizontal(|ui| {
                ui.label(egui::RichText::new(tr(vi, "TradingView Path", "Đường dẫn TradingView")).color(egui::Color32::from_rgb(203, 213, 225)));
                ui.with_layout(egui::Layout::right_to_left(egui::Align::Center), |ui| {
                    let browse_btn = egui::Button::new(
                        egui::RichText::new(tr(vi, "Browse...", "Chọn..."))
                            .size(11.5)
                            .color(egui::Color32::from_rgb(226, 232, 240)),
                    )
                    .fill(egui::Color32::from_rgb(30, 36, 51))
                    .rounding(6.0);
                    if ui.add(browse_btn).clicked() {
                        let slot = Arc::clone(&self.picked_path);
                        let ctx_clone = ctx.clone();
                        std::thread::spawn(move || {
                            if let Some(p) = pick_tradingview_file() {
                                if let Ok(mut g) = slot.lock() {
                                    *g = Some(p);
                                }
                                ctx_clone.request_repaint();
                            }
                        });
                    }
                    let path_w = (ui.available_width() - 6.0).max(90.0);
                    let resp = ui.add(
                        egui::TextEdit::singleline(&mut self.tv_path_buf)
                            .desired_width(path_w)
                            .hint_text(tr(vi, "Auto-detect", "Tự động tìm")),
                    );
                    if resp.changed() {
                        cfg.custom_tv_path = self.tv_path_buf.trim().to_string();
                        *cfg_changed = true;
                    }
                });
            });
        });
    }

    fn render_activity_card(&mut self, ctx: &egui::Context, ui: &mut egui::Ui, vi: bool, logs: &[LogEntry]) {
        card_frame().inner_margin(12.0).show(ui, |ui| {
            ui.horizontal(|ui| {
                ui.label(egui::RichText::new(tr(vi, "Activity", "Nhật ký")).size(12.0).strong().color(theme::TEXT_PRIMARY));
                ui.with_layout(egui::Layout::right_to_left(egui::Align::Center), |ui| {
                    let is_copied = self.copied_until.is_some_and(|until| std::time::Instant::now() < until);
                    let copy_label = if is_copied {
                        tr(vi, "Copied!", "Đã sao chép!")
                    } else {
                        tr(vi, "Copy Log", "Sao chép nhật ký")
                    };
                    let copy_btn = egui::Button::new(
                        egui::RichText::new(copy_label)
                            .size(11.0)
                            .color(if is_copied { theme::SUCCESS_BRIGHT } else { theme::TEXT_MUTED }),
                    )
                    .fill(theme::BG_ELEVATED)
                    .rounding(6.0);
                    if ui.add(copy_btn).clicked() {
                        let text: Vec<String> = logs.iter().map(LogEntry::format_line).collect();
                        ctx.copy_text(text.join("\n"));
                        self.copied_until = Some(std::time::Instant::now() + Duration::from_millis(1500));
                        ctx.request_repaint_after(Duration::from_millis(1550));
                    }
                    let clear_btn = egui::Button::new(
                        egui::RichText::new(tr(vi, "Clear", "Xóa"))
                            .size(11.0)
                            .color(theme::TEXT_MUTED),
                    )
                    .fill(theme::BG_ELEVATED)
                    .rounding(6.0);
                    if !logs.is_empty() && ui.add(clear_btn).clicked() {
                        if let Ok(mut st) = self.shared.lock() {
                            st.logs.clear();
                        }
                    }
                });
            });
            ui.add_space(6.0);
            egui::Frame::none()
                .fill(theme::BG_INSET)
                .rounding(8.0)
                .inner_margin(9.0)
                .show(ui, |ui| {
                    let log_h = ui.available_height().max(130.0);
                    egui::ScrollArea::vertical()
                        .min_scrolled_height(log_h)
                        .max_height(log_h)
                        .auto_shrink([false, false])
                        .stick_to_bottom(true)
                        .show(ui, |ui| {
                            ui.set_max_width(ui.available_width());
                            if logs.is_empty() {
                                ui.label(
                                    egui::RichText::new(tr(vi, "Waiting for TradingView...", "Đang chờ kết nối TradingView..."))
                                        .size(11.5)
                                        .color(theme::TEXT_DIM),
                                );
                            } else {
                                for entry in logs {
                                    ui.horizontal_top(|ui| {
                                        let (dr, _) = ui.allocate_exact_size(egui::vec2(6.0, 14.0), egui::Sense::hover());
                                        ui.painter().circle_filled(dr.center(), 2.4, log_level_color(entry.level));
                                        ui.label(
                                            egui::RichText::new(&entry.time)
                                                .size(10.5)
                                                .monospace()
                                                .color(theme::TEXT_DIM),
                                        );
                                        ui.add(egui::Label::new(egui::RichText::new(&entry.message).size(11.5).color(theme::TEXT_BODY)).wrap());
                                    });
                                }
                            }
                        });
                });
        });
    }

    fn draw_chevron_button(ui: &mut egui::Ui, expanded: bool) -> bool {
        let (rect, resp) = ui.allocate_exact_size(egui::vec2(22.0, 20.0), egui::Sense::click());
        let col = if resp.hovered() { theme::TEXT_PRIMARY } else { theme::TEXT_MUTED };
        let c = rect.center();
        let stroke = egui::Stroke::new(1.6_f32, col);
        let p = ui.painter();
        if expanded {
            p.line_segment([egui::pos2(c.x - 4.0, c.y - 2.0), egui::pos2(c.x, c.y + 2.5)], stroke);
            p.line_segment([egui::pos2(c.x, c.y + 2.5), egui::pos2(c.x + 4.0, c.y - 2.0)], stroke);
        } else {
            p.line_segment([egui::pos2(c.x - 2.0, c.y - 4.0), egui::pos2(c.x + 2.5, c.y)], stroke);
            p.line_segment([egui::pos2(c.x + 2.5, c.y), egui::pos2(c.x - 2.0, c.y + 4.0)], stroke);
        }
        resp.clicked()
    }

    fn render_release_markdown(ui: &mut egui::Ui, body: &str, empty_fallback: &str, max_w: f32) {
        let trimmed = body.trim();
        if trimmed.is_empty() {
            ui.add(egui::Label::new(egui::RichText::new(empty_fallback).size(11.5).color(egui::Color32::from_rgb(100, 116, 139))).wrap());
            return;
        }
        for raw_line in trimmed.lines() {
            let line = raw_line.trim();
            if line.is_empty() {
                ui.add_space(4.0);
                continue;
            }
            if let Some(heading) = line.strip_prefix("### ").or_else(|| line.strip_prefix("## ")).or_else(|| line.strip_prefix("# ")) {
                ui.add_space(3.0);
                ui.add(egui::Label::new(egui::RichText::new(heading.trim()).size(12.0).strong().color(egui::Color32::from_rgb(226, 232, 240))).wrap());
                ui.add_space(2.0);
            } else if let Some(bullet) = line.strip_prefix("- ").or_else(|| line.strip_prefix("* ")) {
                ui.horizontal_top(|ui| {
                    ui.add_space(2.0);
                    ui.label(egui::RichText::new("•").size(11.5).color(egui::Color32::from_rgb(96, 165, 250)));
                    ui.vertical(|ui| {
                        ui.set_max_width((max_w - 22.0).max(120.0));
                        ui.add(egui::Label::new(egui::RichText::new(bullet.trim()).size(11.5).color(egui::Color32::from_rgb(203, 213, 225))).wrap());
                    });
                });
            } else {
                ui.add(egui::Label::new(egui::RichText::new(line).size(11.5).color(egui::Color32::from_rgb(186, 198, 214))).wrap());
            }
        }
    }

    fn render_changelog_window(&mut self, ctx: &egui::Context, snap: &UiSnapshot) {
        let vi = snap.vi;
        let upd_checking = snap.upd_checking;
        let upd_downloading = snap.upd_downloading;
        let upd_progress = snap.upd_progress;
        let upd_info = &snap.upd_info;
        let upd_err = &snap.upd_err;
        if !self.show_changelog {
            return;
        }
        if ctx.input(|i| i.key_pressed(egui::Key::Escape)) {
            self.show_changelog = false;
            return;
        }
        let mut open = true;
        let screen = ctx.screen_rect();
        egui::Area::new(egui::Id::new("changelog_backdrop"))
            .fixed_pos(screen.min)
            .order(egui::Order::Middle)
            .show(ctx, |ui| {
                let (_, resp) = ui.allocate_exact_size(screen.size(), egui::Sense::click());
                ui.painter().rect_filled(screen, 0.0, egui::Color32::from_rgba_unmultiplied(6, 8, 13, 170));
                if resp.clicked() {
                    open = false;
                }
            });
        let win_w = (screen.width() - 28.0).clamp(300.0, 404.0);
        let win_h = (screen.height() - 44.0).clamp(300.0, 440.0);
        egui::Window::new(tr(vi, "Release Notes & Updates", "Nhật ký thay đổi & Cập nhật"))
            .order(egui::Order::Foreground)
            .open(&mut open)
            .collapsible(false)
            .resizable(false)
            .anchor(egui::Align2::CENTER_CENTER, egui::vec2(0.0, 0.0))
            .min_width(win_w)
            .max_width(win_w)
            .min_height(win_h)
            .max_height(win_h)
            .frame(
                egui::Frame::window(&ctx.style())
                    .fill(egui::Color32::from_rgb(18, 22, 32))
                    .stroke(egui::Stroke::new(1.0_f32, egui::Color32::from_rgb(42, 51, 70)))
                    .rounding(12.0)
                    .inner_margin(18.0),
            )
            .show(ctx, |ui| {
                ui.horizontal(|ui| {
                    let ver_txt = upd_info.as_ref().map(|u| u.tag_name.as_str()).unwrap_or(concat!("v", env!("CARGO_PKG_VERSION")));
                    ui.label(egui::RichText::new(format!("NoLineLimit {ver_txt}")).size(16.0).strong().color(egui::Color32::from_rgb(241, 245, 249)));
                    if let Some(ref info) = upd_info {
                        if !info.release_sha.is_empty() {
                            egui::Frame::none()
                                .fill(egui::Color32::from_rgb(15, 24, 38))
                                .stroke(egui::Stroke::new(1.0_f32, egui::Color32::from_rgb(30, 58, 95)))
                                .rounding(5.0)
                                .inner_margin(egui::Margin::symmetric(6.0, 2.0))
                                .show(ui, |ui| {
                                    ui.label(egui::RichText::new(format!("#{}", info.release_sha)).size(10.5).monospace().color(egui::Color32::from_rgb(56, 189, 248)));
                                });
                        } else if !info.published_at.is_empty() {
                            ui.label(egui::RichText::new(format!("· {}", info.published_at)).size(11.5).color(egui::Color32::from_rgb(148, 163, 184)));
                        }
                        ui.with_layout(egui::Layout::right_to_left(egui::Align::Center), |ui| {
                            let (badge, fg, bg) = if info.is_push_update {
                                (
                                    tr(vi, "Push Update", "Bản đẩy mới"),
                                    egui::Color32::from_rgb(56, 189, 248),
                                    egui::Color32::from_rgb(12, 36, 56),
                                )
                            } else if info.update_available {
                                (
                                    tr(vi, "New Release", "Phiên bản mới"),
                                    egui::Color32::from_rgb(96, 165, 250),
                                    egui::Color32::from_rgb(20, 33, 61),
                                )
                            } else {
                                (
                                    tr(vi, "Up to date", "Mới nhất"),
                                    egui::Color32::from_rgb(52, 211, 153),
                                    egui::Color32::from_rgb(11, 41, 32),
                                )
                            };
                            egui::Frame::none()
                                .fill(bg)
                                .rounding(99.0)
                                .inner_margin(egui::Margin { left: 9.0, right: 9.0, top: 3.0, bottom: 3.0 })
                                .show(ui, |ui| {
                                    ui.label(egui::RichText::new(badge).size(11.0).strong().color(fg));
                                });
                        });
                    }
                });
                ui.add_space(10.0);

                egui::ScrollArea::vertical().max_height((win_h - 115.0).max(180.0)).auto_shrink([false, false]).show(ui, |ui| {
                    let scroll_w = ui.available_width().max(200.0);
                    let card_inner_w = (scroll_w - 24.0).max(180.0);
                    ui.set_width(scroll_w);
                    ui.set_max_width(scroll_w);
                    if upd_checking {
                        ui.add_space(12.0);
                        ui.label(egui::RichText::new(tr(vi, "Checking GitHub Releases & main commits...", "Đang kiểm tra bản phát hành & thay đổi mới...")).color(egui::Color32::from_rgb(148, 163, 184)));
                    } else if let Some(ref err) = upd_err {
                        ui.label(egui::RichText::new(err).color(egui::Color32::from_rgb(248, 113, 113)));
                    } else if let Some(ref info) = upd_info {
                        if let Some(ref bsha) = info.building_sha {
                            egui::Frame::none()
                                .fill(egui::Color32::from_rgb(38, 30, 14))
                                .stroke(egui::Stroke::new(1.0_f32, egui::Color32::from_rgb(180, 118, 18)))
                                .rounding(8.0)
                                .inner_margin(egui::Margin::symmetric(10.0, 7.0))
                                .show(ui, |ui| {
                                    ui.set_width((scroll_w - 22.0).max(180.0));
                                    let rel_txt = if info.release_sha.is_empty() {
                                        String::new()
                                    } else {
                                        format!(" ({}: #{})", tr(vi, "current release", "bản release hiện tại"), info.release_sha)
                                    };
                                    ui.add(
                                        egui::Label::new(
                                            egui::RichText::new(format!(
                                                "{} #{}{}",
                                                tr(vi, "GitHub CI is building newer push", "GitHub đang build bản đẩy mới"),
                                                bsha,
                                                rel_txt
                                            ))
                                            .size(11.0)
                                            .color(egui::Color32::from_rgb(251, 191, 36)),
                                        )
                                        .wrap(),
                                    );
                                });
                            ui.add_space(8.0);
                        }
                        let main_active = info.update_available && !info.is_push_update;
                        egui::Frame::none()
                            .fill(egui::Color32::from_rgb(23, 29, 43))
                            .stroke(egui::Stroke::new(
                                1.0_f32,
                                if main_active { egui::Color32::from_rgb(41, 98, 255) } else { egui::Color32::from_rgb(40, 50, 71) },
                            ))
                            .rounding(10.0)
                            .inner_margin(12.0)
                            .show(ui, |ui| {
                                ui.set_width(card_inner_w);
                                ui.set_max_width(card_inner_w);
                                ui.horizontal(|ui| {
                                    egui::Frame::none()
                                        .fill(egui::Color32::from_rgb(20, 36, 68))
                                        .rounding(5.0)
                                        .inner_margin(egui::Margin { left: 7.0, right: 7.0, top: 2.0, bottom: 2.0 })
                                        .show(ui, |ui| {
                                            ui.label(egui::RichText::new(tr(vi, "MAIN RELEASE", "PHIÊN BẢN CHÍNH")).size(10.0).strong().color(egui::Color32::from_rgb(96, 165, 250)));
                                        });
                                    ui.add_space(6.0);
                                    let title = if info.release_name.is_empty() { info.tag_name.as_str() } else { info.release_name.as_str() };
                                    ui.add(egui::Label::new(egui::RichText::new(title).size(12.5).strong().color(egui::Color32::from_rgb(241, 245, 249))).wrap());
                                    ui.with_layout(egui::Layout::right_to_left(egui::Align::Center), |ui| {
                                        if Self::draw_chevron_button(ui, self.expand_main_notes) {
                                            self.expand_main_notes = !self.expand_main_notes;
                                        }
                                    });
                                });
                                if self.expand_main_notes {
                                    ui.add_space(8.0);
                                    Self::render_release_markdown(
                                        ui,
                                        &info.body,
                                        tr(vi, "No main release notes provided.", "Không có ghi chú cho phiên bản chính."),
                                        card_inner_w,
                                    );
                                }
                            });

                        ui.add_space(10.0);

                        egui::Frame::none()
                            .fill(egui::Color32::from_rgb(21, 27, 38))
                            .stroke(egui::Stroke::new(
                                1.0_f32,
                                if info.is_push_update { egui::Color32::from_rgb(56, 189, 248) } else { egui::Color32::from_rgb(38, 50, 72) },
                            ))
                            .rounding(10.0)
                            .inner_margin(12.0)
                            .show(ui, |ui| {
                                ui.set_width(card_inner_w);
                                ui.set_max_width(card_inner_w);
                                ui.horizontal(|ui| {
                                    egui::Frame::none()
                                        .fill(egui::Color32::from_rgb(12, 36, 56))
                                        .rounding(5.0)
                                        .inner_margin(egui::Margin { left: 7.0, right: 7.0, top: 2.0, bottom: 2.0 })
                                        .show(ui, |ui| {
                                            ui.label(egui::RichText::new(tr(vi, "PUSH UPDATE", "THAY ĐỔI ĐẨY MỚI")).size(10.0).strong().color(egui::Color32::from_rgb(56, 189, 248)));
                                        });
                                    ui.with_layout(egui::Layout::right_to_left(egui::Align::Center), |ui| {
                                        if Self::draw_chevron_button(ui, self.expand_push_notes) {
                                            self.expand_push_notes = !self.expand_push_notes;
                                        }
                                        ui.label(egui::RichText::new("branch: main").size(10.5).color(egui::Color32::from_rgb(100, 116, 139)));
                                    });
                                });
                                if self.expand_push_notes {
                                    ui.add_space(8.0);
                                    if info.push_changes.is_empty() {
                                        ui.label(
                                            egui::RichText::new(tr(vi, "No push commit logs available.", "Chưa có dữ liệu thay đổi từ push mới."))
                                                .size(12.0)
                                                .color(egui::Color32::from_rgb(100, 116, 139)),
                                        );
                                    } else {
                                        for (idx, c) in info.push_changes.iter().enumerate() {
                                            if idx > 0 {
                                                ui.add_space(5.0);
                                            }
                                            ui.horizontal_top(|ui| {
                                                let is_rel = !info.release_sha.is_empty() && c.sha == info.release_sha;
                                                egui::Frame::none()
                                                    .fill(if is_rel { egui::Color32::from_rgb(14, 42, 62) } else { egui::Color32::from_rgb(15, 22, 34) })
                                                    .stroke(egui::Stroke::new(
                                                        1.0_f32,
                                                        if is_rel { egui::Color32::from_rgb(56, 189, 248) } else { egui::Color32::from_rgb(30, 46, 70) },
                                                    ))
                                                    .rounding(4.0)
                                                    .inner_margin(egui::Margin { left: 5.0, right: 5.0, top: 1.0, bottom: 1.0 })
                                                    .show(ui, |ui| {
                                                        ui.label(egui::RichText::new(&c.sha).size(10.5).monospace().color(egui::Color32::from_rgb(56, 189, 248)));
                                                    });
                                                ui.add_space(6.0);
                                                ui.vertical(|ui| {
                                                    ui.set_max_width((card_inner_w - 78.0).max(120.0));
                                                    ui.add(egui::Label::new(egui::RichText::new(&c.message).size(11.5).color(egui::Color32::from_rgb(226, 232, 240))).wrap());
                                                    if !c.date.is_empty() {
                                                        let meta = if is_rel {
                                                            format!("{} · {}", c.date, tr(vi, "in release", "trong release"))
                                                        } else {
                                                            c.date.clone()
                                                        };
                                                        ui.label(egui::RichText::new(meta).size(10.0).color(if is_rel { egui::Color32::from_rgb(56, 189, 248) } else { egui::Color32::from_rgb(100, 116, 139) }));
                                                    }
                                                });
                                            });
                                        }
                                    }
                                }
                            });
                    } else {
                        ui.label(egui::RichText::new(tr(vi, "Click 'Check again' to load release notes.", "Bấm 'Kiểm tra lại' để tải nhật ký thay đổi.")).color(egui::Color32::from_rgb(148, 163, 184)));
                    }
                });

                ui.add_space(12.0);
                ui.horizontal(|ui| {
                    let chk_btn = egui::Button::new(egui::RichText::new(tr(vi, "Check again", "Kiểm tra lại")).size(12.0))
                        .fill(egui::Color32::from_rgb(30, 37, 54))
                        .rounding(8.0)
                        .min_size(egui::vec2(105.0, 32.0));
                    if ui.add_enabled(!upd_checking && !upd_downloading, chk_btn).clicked() {
                        spawn_check_updates(Arc::clone(&self.shared), true);
                    }
                    ui.with_layout(egui::Layout::right_to_left(egui::Align::Center), |ui| {
                        if let Some(ref info) = upd_info {
                            if info.update_available && !info.asset_url.is_empty() {
                                let upd_btn = egui::Button::new(
                                    egui::RichText::new(if upd_downloading {
                                        let pct = upd_progress.map(|p| (p * 100.0).round() as u32).unwrap_or(0);
                                        format!("{} {}%", tr(vi, "Updating", "Đang tải"), pct)
                                    } else {
                                        tr(vi, "Update & Restart", "Cập nhật & Khởi động lại").to_string()
                                    })
                                    .size(12.0)
                                    .color(egui::Color32::WHITE)
                                    .strong(),
                                )
                                .fill(theme::ACCENT)
                                .rounding(8.0)
                                .min_size(egui::vec2(150.0, 32.0));
                                if ui.add_enabled(!upd_downloading, upd_btn).clicked() {
                                    spawn_apply_update(Arc::clone(&self.shared), info.asset_url.clone(), info.asset_stamp.clone());
                                }
                            }
                        }
                    });
                });
            });
        if !open {
            self.show_changelog = false;
        }
    }
}

impl eframe::App for NoLineLimitApp {
    fn update(&mut self, ctx: &egui::Context, _frame: &mut eframe::Frame) {
        if self.tray.is_some() && ctx.input(|i| i.viewport().close_requested()) {
            ctx.send_viewport_cmd(egui::ViewportCommand::CancelClose);
            ctx.send_viewport_cmd(egui::ViewportCommand::Visible(false));
            #[cfg(target_os = "windows")]
            hide_main_window();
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
            self.dark_titlebar_applied = set_dark_titlebar();
        }
        let mut snap = {
            let st = self.shared.lock().unwrap_or_else(|e| e.into_inner());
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
                logs: st.logs.clone(),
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

        egui::CentralPanel::default()
            .frame(egui::Frame::none().fill(theme::BG_BASE).inner_margin(18.0))
            .show(ctx, |ui| {
                self.render_header(ui, &snap, &mut cfg, &mut cfg_changed);
                ui.add_space(14.0);
                self.render_update_banner(ui, &snap);
                Self::render_notice_card(ui, snap.vi);
                ui.add_space(12.0);
                self.render_launch_button(ui, snap.vi, snap.cdp_ok, snap.is_launching, cfg.cdp_port);
                ui.add_space(12.0);
                self.render_settings_card(ctx, ui, snap.vi, &mut cfg, &mut cfg_changed);
                ui.add_space(10.0);
                self.render_activity_card(ctx, ui, snap.vi, &snap.logs);
            });

        self.render_changelog_window(ctx, &snap);

        if cfg_changed {
            save_launcher_config(&cfg);
            if let Some(tray) = &self.tray {
                let (show_label, quit_label) = tray_labels(cfg.language == "vi");
                tray.show_item.set_text(show_label);
                tray.quit_item.set_text(quit_label);
            }
            if let Ok(mut st) = self.shared.lock() {
                st.config = cfg;
            }
        }
    }
}
