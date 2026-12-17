use super::theme::{
    self, card_frame, draw_app_logo, draw_divider, draw_icon, icon_widget, log_tag_style, toggle_row, IconKind,
};
use super::{NoLineLimitApp, UiSnapshot};
use crate::config::{app_data_dir, LauncherConfig};
use crate::i18n::tr;
use crate::launcher::{spawn_launch_tradingview, spawn_open_tradingview_web};
use crate::platform::{open_data_folder, pick_tradingview_file, set_os_autostart};
use crate::state::{LogEntry, LogLevel};
use crate::updater::{spawn_apply_update, spawn_check_updates};
use eframe::egui;
use std::sync::Arc;
use std::time::Duration;

fn render_action_card(
    ui: &mut egui::Ui,
    size: egui::Vec2,
    icon: IconKind,
    title: &str,
    subtitle: &str,
    primary: bool,
    enabled: bool,
) -> egui::Response {
    let sense = if enabled { egui::Sense::click() } else { egui::Sense::hover() };
    let (rect, resp) = ui.allocate_exact_size(size, sense);
    let hovered = enabled && resp.hovered();

    let (fill, stroke_col, icon_col, title_col, sub_col) = if !enabled {
        (
            theme::BG_ELEVATED,
            theme::BORDER,
            theme::TEXT_DIM,
            theme::TEXT_MUTED,
            theme::TEXT_DIM,
        )
    } else if primary {
        (
            if hovered { theme::ACCENT_HOVER } else { theme::ACCENT },
            if hovered { theme::ACCENT_LIGHT } else { theme::ACCENT },
            egui::Color32::WHITE,
            egui::Color32::WHITE,
            egui::Color32::from_rgb(191, 219, 254),
        )
    } else {
        (
            if hovered { theme::BG_HOVER } else { theme::BG_SURFACE },
            if hovered { theme::BORDER_HOVER } else { theme::BORDER },
            theme::TEXT_MUTED,
            theme::TEXT_PRIMARY,
            theme::TEXT_MUTED,
        )
    };

    let p = ui.painter();
    p.rect_filled(rect, 11.0, fill);
    p.rect_stroke(rect, 11.0, egui::Stroke::new(1.0_f32, stroke_col));

    let icon_rect = egui::Rect::from_center_size(
        egui::pos2(rect.left() + 24.0, rect.center().y),
        egui::vec2(18.0, 18.0),
    );
    draw_icon(p, icon_rect, icon, icon_col);

    let text_x = rect.left() + 44.0;
    p.text(
        egui::pos2(text_x, rect.center().y - 8.5),
        egui::Align2::LEFT_CENTER,
        title,
        egui::FontId::proportional(13.5),
        title_col,
    );
    p.text(
        egui::pos2(text_x, rect.center().y + 9.0),
        egui::Align2::LEFT_CENTER,
        subtitle,
        egui::FontId::proportional(11.0),
        sub_col,
    );
    if hovered {
        ui.ctx().set_cursor_icon(egui::CursorIcon::PointingHand);
    }
    resp
}

fn render_icon_pill(
    ui: &mut egui::Ui,
    icon: IconKind,
    label: &str,
    fill: egui::Color32,
    border: egui::Color32,
    fg: egui::Color32,
    icon_col: egui::Color32,
) -> egui::Response {
    let font_id = egui::FontId::proportional(11.0);
    let galley = ui.painter().layout_no_wrap(label.to_string(), font_id, fg);
    let w = 8.0 + 12.0 + 5.0 + galley.size().x + 8.0;
    let h = 24.0;
    let (rect, resp) = ui.allocate_exact_size(egui::vec2(w, h), egui::Sense::click());
    let hovered = resp.hovered();
    let bg = if hovered { theme::BG_HOVER } else { fill };
    let stroke = if hovered { theme::BORDER_HOVER } else { border };
    let p = ui.painter();
    p.rect_filled(rect, 6.5, bg);
    p.rect_stroke(rect, 6.5, egui::Stroke::new(1.0_f32, stroke));
    let ico_rect = egui::Rect::from_center_size(
        egui::pos2(rect.left() + 14.0, rect.center().y),
        egui::vec2(12.0, 12.0),
    );
    draw_icon(p, ico_rect, icon, icon_col);
    p.galley(
        egui::pos2(rect.left() + 25.0, rect.center().y - galley.size().y * 0.5),
        galley,
        fg,
    );
    if hovered {
        ui.ctx().set_cursor_icon(egui::CursorIcon::PointingHand);
    }
    resp
}

impl NoLineLimitApp {
    pub(super) fn render_footer(&self, ctx: &egui::Context, vi: bool) {
        egui::TopBottomPanel::bottom("footer")
            .show_separator_line(false)
            .frame(
                egui::Frame::none()
                    .fill(theme::BG_BASE)
                    .stroke(egui::Stroke::new(1.0_f32, theme::BORDER_SUBTLE))
                    .inner_margin(egui::Margin { left: 18.0, right: 18.0, top: 10.0, bottom: 12.0 }),
            )
            .show(ctx, |ui| {
                ui.horizontal(|ui| {
                    let label = tr(vi, "Open Data Folder", "Mở thư mục dữ liệu");
                    let font_id = egui::FontId::proportional(12.0);
                    let galley = ui.painter().layout_no_wrap(label.to_string(), font_id, theme::TEXT_SECONDARY);
                    let btn_w = 12.0 + 14.0 + 7.0 + galley.size().x + 12.0;
                    let (rect, resp) = ui.allocate_exact_size(egui::vec2(btn_w, 32.0), egui::Sense::click());
                    let hovered = resp.hovered();
                    let p = ui.painter();
                    p.rect_filled(rect, 8.0, if hovered { theme::BG_HOVER } else { theme::BG_SURFACE });
                    p.rect_stroke(rect, 8.0, egui::Stroke::new(1.0_f32, if hovered { theme::BORDER_HOVER } else { theme::BORDER }));
                    let ico_rect = egui::Rect::from_center_size(
                        egui::pos2(rect.left() + 19.0, rect.center().y),
                        egui::vec2(14.0, 14.0),
                    );
                    draw_icon(p, ico_rect, IconKind::Folder, theme::TEXT_MUTED);
                    p.galley(
                        egui::pos2(rect.left() + 33.0, rect.center().y - galley.size().y * 0.5),
                        galley,
                        theme::TEXT_SECONDARY,
                    );
                    if hovered {
                        ui.ctx().set_cursor_icon(egui::CursorIcon::PointingHand);
                    }
                    if resp.clicked() {
                        open_data_folder();
                        if let Ok(mut st) = self.shared.lock() {
                            st.log(LogLevel::Info, "UI", format!("Opened data folder: {}", app_data_dir().display()));
                        }
                    }

                    ui.with_layout(egui::Layout::right_to_left(egui::Align::Center), |ui| {
                        ui.label(
                            egui::RichText::new(tr(vi, "Close (X) hides to system tray", "Bấm X để thu gọn chạy nền"))
                                .size(11.0)
                                .color(theme::TEXT_DIM),
                        );
                        icon_widget(ui, IconKind::TrayHide, 13.0, theme::TEXT_DIM);
                    });
                });
            });
    }

    pub(super) fn render_header(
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
                ui.spacing_mut().item_spacing.y = 2.0;
                ui.horizontal(|ui| {
                    ui.spacing_mut().item_spacing.x = 6.0;
                    ui.label(egui::RichText::new("NoLineLimit").size(19.0).strong().color(theme::TEXT_PRIMARY));
                    let has_upd = snap.upd_info.as_ref().is_some_and(|u| u.update_available);
                    let ver_btn = egui::Button::new(
                        egui::RichText::new(concat!("v", env!("CARGO_PKG_VERSION")))
                            .size(10.5)
                            .color(if has_upd { theme::ACCENT_LIGHT } else { theme::TEXT_MUTED }),
                    )
                    .fill(theme::BG_ELEVATED)
                    .stroke(egui::Stroke::new(1.0_f32, theme::BORDER))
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
                    .fill(theme::BG_SURFACE)
                    .stroke(egui::Stroke::new(1.0_f32, theme::BORDER))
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
                ui.spacing_mut().item_spacing.x = 8.0;
                let lang_text = if vi { "VI" } else { "EN" };
                let lang_resp = render_icon_pill(
                    ui,
                    IconKind::Globe,
                    lang_text,
                    theme::BG_SURFACE,
                    theme::BORDER,
                    theme::TEXT_PRIMARY,
                    theme::TEXT_MUTED,
                );
                if lang_resp.clicked() {
                    cfg.language = if vi { "en".to_string() } else { "vi".to_string() };
                    *cfg_changed = true;
                }

                let (status_txt, status_col, status_bg, status_border) = if snap.count > 0 {
                    (
                        format!("{} ({})", tr(vi, "Active", "Đang chạy"), snap.count),
                        theme::SUCCESS_BRIGHT,
                        egui::Color32::from_rgb(13, 38, 30),
                        egui::Color32::from_rgb(24, 92, 68),
                    )
                } else if snap.cdp_ok {
                    (
                        tr(vi, "Debug Ready", "Debug sẵn sàng").to_string(),
                        theme::ACCENT_LIGHT,
                        theme::NOTICE_BG,
                        theme::NOTICE_BORDER,
                    )
                } else {
                    (
                        tr(vi, "Waiting", "Đang chờ").to_string(),
                        theme::WARN,
                        egui::Color32::from_rgb(38, 28, 15),
                        egui::Color32::from_rgb(112, 76, 22),
                    )
                };
                let font_id = egui::FontId::proportional(11.5);
                let galley = ui.painter().layout_no_wrap(status_txt, font_id, status_col);
                let pill_w = 10.0 + 7.0 + 6.0 + galley.size().x + 10.0;
                let pill_h = 24.0;
                let (pill_rect, _) = ui.allocate_exact_size(egui::vec2(pill_w, pill_h), egui::Sense::hover());
                let p = ui.painter();
                p.rect_filled(pill_rect, pill_h * 0.5, status_bg);
                p.rect_stroke(pill_rect, pill_h * 0.5, egui::Stroke::new(1.0_f32, status_border));
                p.circle_filled(egui::pos2(pill_rect.left() + 13.5, pill_rect.center().y), 3.3, status_col);
                p.galley(
                    egui::pos2(pill_rect.left() + 23.0, pill_rect.center().y - galley.size().y * 0.5),
                    galley,
                    status_col,
                );
            });
        });
    }

    pub(super) fn render_update_banner(&mut self, ui: &mut egui::Ui, snap: &UiSnapshot) {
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
            .fill(theme::NOTICE_BG)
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
                        .fill(theme::BG_ELEVATED)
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

    pub(super) fn render_notice_card(ui: &mut egui::Ui, vi: bool) {
        egui::Frame::none()
            .fill(theme::NOTICE_BG)
            .stroke(egui::Stroke::new(1.0_f32, theme::NOTICE_BORDER))
            .rounding(12.0)
            .inner_margin(egui::Margin::symmetric(14.0, 12.0))
            .show(ui, |ui| {
                ui.horizontal_top(|ui| {
                    ui.add_space(2.0);
                    let (ico_r, _) = ui.allocate_exact_size(egui::vec2(20.0, 20.0), egui::Sense::hover());
                    draw_icon(ui.painter(), ico_r, IconKind::Info, theme::ACCENT_LIGHT);
                    ui.add_space(8.0);
                    ui.vertical(|ui| {
                        ui.spacing_mut().item_spacing.y = 3.0;
                        ui.label(
                            egui::RichText::new(tr(vi, "Before Injecting", "Lưu ý trước khi inject"))
                                .size(13.0)
                                .strong()
                                .color(theme::TEXT_PRIMARY),
                        );
                        ui.label(
                            egui::RichText::new(tr(
                                vi,
                                "NoLineLimit automatically detects and restarts TradingView into Debug Mode whenever needed, even if you close and reopen TradingView later. Minimize to the tray and forget it.",
                                "NoLineLimit tự động phát hiện và khởi động lại TradingView sang chế độ Debug khi cần, kể cả khi bạn tắt rồi mở lại TradingView. Chỉ cần mở 1 lần và thu nhỏ xuống khay hệ thống.",
                            ))
                            .size(11.5)
                            .color(theme::TEXT_BODY),
                        );
                    });
                });
            });
    }

    pub(super) fn render_launch_button(&self, ui: &mut egui::Ui, vi: bool, cdp_ok: bool, is_launching: bool, cdp_port: u16) {
        let avail_w = ui.available_width();
        let gap = 10.0;
        let card_w = ((avail_w - gap) * 0.5).max(120.0);
        let card_h = 56.0;

        let (app_title, app_sub, is_primary) = if is_launching {
            (
                tr(vi, "Starting App...", "Đang khởi động..."),
                tr(vi, "Launching desktop app", "Đang mở ứng dụng desktop"),
                false,
            )
        } else if cdp_ok {
            (
                tr(vi, "Restart App", "Khởi động lại App"),
                tr(vi, "Restart desktop app", "Khởi động lại ứng dụng"),
                true,
            )
        } else {
            (
                tr(vi, "Open App", "Mở App"),
                tr(vi, "Open desktop app", "Mở ứng dụng desktop"),
                true,
            )
        };

        ui.horizontal(|ui| {
            ui.spacing_mut().item_spacing.x = gap;
            let app_resp = render_action_card(
                ui,
                egui::vec2(card_w, card_h),
                IconKind::ArrowUpRight,
                app_title,
                app_sub,
                is_primary,
                !is_launching,
            );
            if app_resp.clicked() {
                spawn_launch_tradingview(
                    Arc::clone(&self.shared),
                    cdp_port,
                    cdp_ok,
                    if cdp_ok { "Restarted" } else { "Launched" },
                );
            }

            let web_resp = render_action_card(
                ui,
                egui::vec2(card_w, card_h),
                IconKind::Globe,
                tr(vi, "Open Web", "Mở Web"),
                tr(vi, "Open in browser", "Mở trên trình duyệt"),
                false,
                true,
            );
            if web_resp.clicked() {
                spawn_open_tradingview_web(Arc::clone(&self.shared), cdp_port);
            }
        });
    }

    pub(super) fn render_settings_card(&mut self, ctx: &egui::Context, ui: &mut egui::Ui, vi: bool, cfg: &mut LauncherConfig, cfg_changed: &mut bool) {
        ui.horizontal(|ui| {
            ui.spacing_mut().item_spacing.x = 8.0;
            icon_widget(ui, IconKind::Gear, 18.0, theme::TEXT_MUTED);
            ui.vertical(|ui| {
                ui.spacing_mut().item_spacing.y = 1.0;
                ui.label(egui::RichText::new(tr(vi, "Settings", "Cài đặt")).size(13.5).strong().color(theme::TEXT_PRIMARY));
                ui.label(
                    egui::RichText::new(tr(vi, "Automatic configuration", "Cấu hình tự động"))
                        .size(11.0)
                        .color(theme::TEXT_MUTED),
                );
            });
        });
        ui.add_space(10.0);

        card_frame().inner_margin(egui::Margin::symmetric(0.0, 2.0)).show(ui, |ui| {
            ui.set_min_width(ui.available_width());
            let row_margin = egui::Margin::symmetric(14.0, 9.0);
            egui::Frame::none().inner_margin(row_margin).show(ui, |ui| {
                if toggle_row(ui, IconKind::Refresh, &mut cfg.auto_inject, tr(vi, "Auto-inject whenever TradingView opens", "Tự động inject mỗi khi bật TradingView")) {
                    *cfg_changed = true;
                }
            });
            draw_divider(ui, theme::BORDER_SUBTLE);
            egui::Frame::none().inner_margin(row_margin).show(ui, |ui| {
                if toggle_row(ui, IconKind::Bug, &mut cfg.auto_launch_tv, tr(vi, "Auto-launch TradingView in Debug Mode on startup", "Tự mở TradingView chế độ Debug khi bật app")) {
                    *cfg_changed = true;
                }
            });
            draw_divider(ui, theme::BORDER_SUBTLE);
            egui::Frame::none().inner_margin(row_margin).show(ui, |ui| {
                if toggle_row(ui, IconKind::Monitor, &mut cfg.auto_launch_tv_on_os_boot, tr(vi, "Also auto-launch TradingView on OS reboot", "Tự mở luôn TradingView khi khởi động lại máy")) {
                    *cfg_changed = true;
                }
            });
            draw_divider(ui, theme::BORDER_SUBTLE);
            egui::Frame::none().inner_margin(row_margin).show(ui, |ui| {
                if toggle_row(ui, IconKind::Rocket, &mut cfg.auto_start_os, tr(vi, "Start NoLineLimit automatically with OS", "Tự khởi động NoLineLimit cùng hệ điều hành")) {
                    let enabled = cfg.auto_start_os;
                    let shared = Arc::clone(&self.shared);
                    std::thread::spawn(move || {
                        let res = set_os_autostart(enabled);
                        if let Ok(mut st) = shared.lock() {
                            match res {
                                Ok(()) => st.log(
                                    if enabled { LogLevel::Success } else { LogLevel::Warn },
                                    "CFG",
                                    if enabled { "OS autostart enabled" } else { "OS autostart disabled" },
                                ),
                                Err(e) => st.log(LogLevel::Error, "CFG", format!("Autostart error: {e}")),
                            }
                        }
                    });
                    *cfg_changed = true;
                }
            });
        });

        ui.add_space(10.0);

        card_frame().inner_margin(egui::Margin::symmetric(14.0, 11.0)).show(ui, |ui| {
            ui.spacing_mut().item_spacing.y = 10.0;
            let input_w = (ui.available_width() * 0.56).max(160.0);
            ui.horizontal(|ui| {
                ui.spacing_mut().item_spacing.x = 8.0;
                icon_widget(ui, IconKind::Hash, 15.0, theme::TEXT_MUTED);
                ui.label(egui::RichText::new(tr(vi, "CDP Debug Port", "Cổng Debug CDP")).size(12.5).color(theme::TEXT_PRIMARY));
                ui.with_layout(egui::Layout::right_to_left(egui::Align::Center), |ui| {
                    let resp = ui.add(
                        egui::TextEdit::singleline(&mut self.port_buf)
                            .desired_width(input_w)
                            .margin(egui::Margin::symmetric(10.0, 6.0)),
                    );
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

            ui.horizontal(|ui| {
                ui.spacing_mut().item_spacing.x = 8.0;
                icon_widget(ui, IconKind::Folder, 15.0, theme::TEXT_MUTED);
                ui.label(egui::RichText::new(tr(vi, "TradingView Path", "Đường dẫn TradingView")).size(12.5).color(theme::TEXT_PRIMARY));
                ui.with_layout(egui::Layout::right_to_left(egui::Align::Center), |ui| {
                    ui.spacing_mut().item_spacing.x = 6.0;
                    let browse_resp = render_icon_pill(
                        ui,
                        IconKind::Folder,
                        tr(vi, "Browse...", "Chọn..."),
                        theme::ACCENT_SOFT_BG,
                        theme::ACCENT_SOFT_BORDER,
                        theme::TEXT_PRIMARY,
                        theme::ACCENT_LIGHT,
                    );
                    if browse_resp.clicked() {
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
                    let path_w = (input_w - browse_resp.rect.width() - 6.0).max(90.0);
                    let resp = ui.add(
                        egui::TextEdit::singleline(&mut self.tv_path_buf)
                            .desired_width(path_w)
                            .margin(egui::Margin::symmetric(10.0, 6.0))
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

    pub(super) fn render_activity_card(&mut self, ctx: &egui::Context, ui: &mut egui::Ui, vi: bool) {
        let query = self.log_search.trim().to_lowercase();
        let filtered: Vec<&LogEntry> = self
            .cached_logs
            .iter()
            .filter(|e| {
                if !self.show_debug_logs && e.level == LogLevel::Debug {
                    return false;
                }
                if self.log_only_issues && !matches!(e.level, LogLevel::Warn | LogLevel::Error) {
                    return false;
                }
                if !query.is_empty() {
                    let hay_msg = e.message.to_lowercase();
                    let hay_tag = e.tag.to_lowercase();
                    if !hay_msg.contains(&query) && !hay_tag.contains(&query) {
                        return false;
                    }
                }
                true
            })
            .collect();

        card_frame().inner_margin(12.0).show(ui, |ui| {
            ui.horizontal(|ui| {
                ui.spacing_mut().item_spacing.x = 7.0;
                icon_widget(ui, IconKind::Terminal, 15.0, theme::TEXT_MUTED);
                ui.label(
                    egui::RichText::new(format!("{} ({})", tr(vi, "Activity", "Nhật ký"), filtered.len()))
                        .size(13.0)
                        .strong()
                        .color(theme::TEXT_PRIMARY),
                );
                ui.with_layout(egui::Layout::right_to_left(egui::Align::Center), |ui| {
                    ui.spacing_mut().item_spacing.x = 5.0;
                    let is_copied = self.copied_until.is_some_and(|until| std::time::Instant::now() < until);
                    let copy_label = if is_copied {
                        tr(vi, "Copied!", "Đã chép!")
                    } else {
                        tr(vi, "Copy", "Sao chép")
                    };
                    if render_icon_pill(
                        ui,
                        IconKind::Copy,
                        copy_label,
                        theme::BG_ELEVATED,
                        theme::BORDER,
                        if is_copied { theme::SUCCESS_BRIGHT } else { theme::TEXT_SECONDARY },
                        if is_copied { theme::SUCCESS_BRIGHT } else { theme::TEXT_MUTED },
                    )
                    .clicked()
                    {
                        let text: Vec<String> = filtered.iter().map(|e| e.format_line()).collect();
                        ctx.copy_text(text.join("\n"));
                        self.copied_until = Some(std::time::Instant::now() + Duration::from_millis(1500));
                        ctx.request_repaint_after(Duration::from_millis(1550));
                    }

                    if render_icon_pill(
                        ui,
                        IconKind::Trash,
                        tr(vi, "Clear", "Xóa"),
                        theme::BG_ELEVATED,
                        theme::BORDER,
                        theme::TEXT_SECONDARY,
                        theme::TEXT_MUTED,
                    )
                    .clicked()
                        && !self.cached_logs.is_empty()
                    {
                        if let Ok(mut st) = self.shared.lock() {
                            st.clear_logs();
                        }
                    }

                    if render_icon_pill(
                        ui,
                        IconKind::Warning,
                        tr(vi, "Warn/Err", "Cảnh báo"),
                        if self.log_only_issues { egui::Color32::from_rgb(45, 34, 18) } else { theme::BG_ELEVATED },
                        if self.log_only_issues { egui::Color32::from_rgb(112, 76, 22) } else { theme::BORDER },
                        if self.log_only_issues { theme::WARN } else { theme::TEXT_SECONDARY },
                        if self.log_only_issues { theme::WARN } else { theme::TEXT_MUTED },
                    )
                    .clicked()
                    {
                        self.log_only_issues = !self.log_only_issues;
                    }

                    if render_icon_pill(
                        ui,
                        IconKind::Bug,
                        "Debug",
                        if self.show_debug_logs { theme::ACCENT_SOFT_BG } else { theme::BG_ELEVATED },
                        if self.show_debug_logs { theme::ACCENT_SOFT_BORDER } else { theme::BORDER },
                        if self.show_debug_logs { theme::ACCENT_LIGHT } else { theme::TEXT_SECONDARY },
                        if self.show_debug_logs { theme::ACCENT_LIGHT } else { theme::TEXT_MUTED },
                    )
                    .clicked()
                    {
                        self.show_debug_logs = !self.show_debug_logs;
                    }
                });
            });

            ui.add_space(8.0);
            egui::Frame::none()
                .fill(theme::BG_INSET)
                .stroke(egui::Stroke::new(1.0_f32, theme::BORDER))
                .rounding(8.0)
                .inner_margin(egui::Margin::symmetric(9.0, 5.0))
                .show(ui, |ui| {
                    ui.horizontal(|ui| {
                        ui.spacing_mut().item_spacing.x = 7.0;
                        icon_widget(ui, IconKind::Search, 13.0, theme::TEXT_DIM);
                        ui.add(
                            egui::TextEdit::singleline(&mut self.log_search)
                                .frame(false)
                                .desired_width(ui.available_width())
                                .hint_text(tr(vi, "Filter by tag or message...", "Lọc theo thẻ hoặc nội dung...")),
                        );
                    });
                });

            ui.add_space(8.0);
            egui::Frame::none()
                .fill(theme::BG_INSET)
                .stroke(egui::Stroke::new(1.0_f32, theme::BORDER_SUBTLE))
                .rounding(8.0)
                .inner_margin(9.0)
                .show(ui, |ui| {
                    let log_h = ui.available_height().max(110.0);
                    if filtered.is_empty() {
                        egui::ScrollArea::vertical()
                            .min_scrolled_height(log_h)
                            .max_height(log_h)
                            .auto_shrink([false, false])
                            .show(ui, |ui| {
                                ui.label(
                                    egui::RichText::new(if self.cached_logs.is_empty() {
                                        tr(vi, "Waiting for TradingView...", "Đang chờ kết nối TradingView...")
                                    } else {
                                        tr(vi, "No matching log entries.", "Không có dòng nhật ký phù hợp.")
                                    })
                                    .size(11.5)
                                    .color(theme::TEXT_DIM),
                                );
                            });
                    } else {
                        egui::ScrollArea::vertical()
                            .min_scrolled_height(log_h)
                            .max_height(log_h)
                            .auto_shrink([false, false])
                            .stick_to_bottom(true)
                            .show_rows(ui, 19.0, filtered.len(), |ui, row_range| {
                                ui.set_max_width(ui.available_width());
                                for entry in &filtered[row_range] {
                                    ui.horizontal(|ui| {
                                        ui.spacing_mut().item_spacing.x = 6.0;
                                        ui.label(
                                            egui::RichText::new(&entry.time)
                                                .size(10.5)
                                                .monospace()
                                                .color(theme::TEXT_DIM),
                                        );
                                        let (tag_bg, tag_fg) = log_tag_style(&entry.tag, entry.level);
                                        egui::Frame::none()
                                            .fill(tag_bg)
                                            .rounding(4.0)
                                            .inner_margin(egui::Margin::symmetric(5.0, 1.0))
                                            .show(ui, |ui| {
                                                ui.label(
                                                    egui::RichText::new(format!("[{}]", entry.tag))
                                                        .size(10.0)
                                                        .monospace()
                                                        .strong()
                                                        .color(tag_fg),
                                                );
                                            });
                                        ui.add(
                                            egui::Label::new(
                                                egui::RichText::new(&entry.message)
                                                    .size(11.0)
                                                    .monospace()
                                                    .color(if entry.level == LogLevel::Debug { theme::TEXT_MUTED } else { theme::TEXT_SECONDARY }),
                                            )
                                            .truncate(),
                                        );
                                    });
                                }
                            });
                    }
                });
        });
    }
}
