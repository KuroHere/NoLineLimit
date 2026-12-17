use crate::state::LogLevel;
use eframe::egui;

pub const BG_BASE: egui::Color32 = egui::Color32::from_rgb(11, 15, 23);
pub const BG_SURFACE: egui::Color32 = egui::Color32::from_rgb(18, 24, 36);
pub const BG_INSET: egui::Color32 = egui::Color32::from_rgb(13, 18, 28);
pub const BG_ELEVATED: egui::Color32 = egui::Color32::from_rgb(23, 31, 46);
pub const BG_HOVER: egui::Color32 = egui::Color32::from_rgb(31, 41, 60);
pub const BORDER: egui::Color32 = egui::Color32::from_rgb(32, 42, 61);
pub const BORDER_SUBTLE: egui::Color32 = egui::Color32::from_rgb(25, 33, 49);
pub const BORDER_HOVER: egui::Color32 = egui::Color32::from_rgb(59, 75, 104);
pub const TEXT_PRIMARY: egui::Color32 = egui::Color32::from_rgb(241, 245, 249);
pub const TEXT_SECONDARY: egui::Color32 = egui::Color32::from_rgb(203, 213, 225);
pub const TEXT_BODY: egui::Color32 = egui::Color32::from_rgb(165, 178, 198);
pub const TEXT_MUTED: egui::Color32 = egui::Color32::from_rgb(132, 148, 172);
pub const TEXT_DIM: egui::Color32 = egui::Color32::from_rgb(94, 110, 134);
pub const ACCENT: egui::Color32 = egui::Color32::from_rgb(37, 99, 235);
pub const ACCENT_HOVER: egui::Color32 = egui::Color32::from_rgb(59, 130, 246);
pub const ACCENT_LIGHT: egui::Color32 = egui::Color32::from_rgb(96, 165, 250);
pub const ACCENT_SOFT_BG: egui::Color32 = egui::Color32::from_rgb(22, 42, 82);
pub const ACCENT_SOFT_BORDER: egui::Color32 = egui::Color32::from_rgb(46, 82, 153);
pub const NOTICE_BG: egui::Color32 = egui::Color32::from_rgb(15, 28, 52);
pub const NOTICE_BORDER: egui::Color32 = egui::Color32::from_rgb(30, 58, 110);
pub const WARNING: egui::Color32 = egui::Color32::from_rgb(251, 191, 36);
pub const SUCCESS_BRIGHT: egui::Color32 = egui::Color32::from_rgb(74, 222, 128);
pub const WARN: egui::Color32 = egui::Color32::from_rgb(245, 158, 11);
pub const DANGER: egui::Color32 = egui::Color32::from_rgb(248, 113, 113);

#[derive(Clone, Copy)]
pub enum IconKind {
    ArrowUpRight,
    Globe,
    Info,
    Gear,
    Refresh,
    Bug,
    Monitor,
    Rocket,
    Hash,
    Folder,
    Terminal,
    Warning,
    Trash,
    Copy,
    Search,
    TrayHide,
}

pub fn card_frame() -> egui::Frame {
    egui::Frame::none()
        .fill(BG_SURFACE)
        .stroke(egui::Stroke::new(1.0_f32, BORDER))
        .rounding(12.0)
}

pub fn draw_divider(ui: &mut egui::Ui, color: egui::Color32) {
    let rect = ui.available_rect_before_wrap();
    let y = rect.top();
    ui.painter().line_segment(
        [egui::pos2(rect.left(), y), egui::pos2(rect.right(), y)],
        egui::Stroke::new(1.0_f32, color),
    );
    ui.add_space(1.0);
}

pub fn draw_icon(painter: &egui::Painter, rect: egui::Rect, kind: IconKind, color: egui::Color32) {
    let c = rect.center();
    let r = rect.width().min(rect.height()) * 0.5;
    let s = egui::Stroke::new(1.45_f32, color);
    let thin = egui::Stroke::new(1.25_f32, color);

    match kind {
        IconKind::ArrowUpRight => {
            let d = r * 0.52;
            let p1 = egui::pos2(c.x - d, c.y + d);
            let p2 = egui::pos2(c.x + d, c.y - d);
            painter.line_segment([p1, p2], egui::Stroke::new(1.8_f32, color));
            painter.line_segment([p2, egui::pos2(p2.x - d * 1.15, p2.y)], egui::Stroke::new(1.8_f32, color));
            painter.line_segment([p2, egui::pos2(p2.x, p2.y + d * 1.15)], egui::Stroke::new(1.8_f32, color));
        }
        IconKind::Globe => {
            let gr = r * 0.78;
            painter.circle_stroke(c, gr, thin);
            painter.line_segment([egui::pos2(c.x - gr, c.y), egui::pos2(c.x + gr, c.y)], thin);
            painter.line_segment([egui::pos2(c.x, c.y - gr), egui::pos2(c.x, c.y + gr)], thin);
            let rx = gr * 0.48;
            let pts_l = [
                egui::pos2(c.x, c.y - gr),
                egui::pos2(c.x - rx, c.y - gr * 0.45),
                egui::pos2(c.x - rx, c.y + gr * 0.45),
                egui::pos2(c.x, c.y + gr),
            ];
            let pts_r = [
                egui::pos2(c.x, c.y - gr),
                egui::pos2(c.x + rx, c.y - gr * 0.45),
                egui::pos2(c.x + rx, c.y + gr * 0.45),
                egui::pos2(c.x, c.y + gr),
            ];
            painter.add(egui::Shape::line(pts_l.to_vec(), thin));
            painter.add(egui::Shape::line(pts_r.to_vec(), thin));
        }
        IconKind::Info => {
            let ir = r * 0.85;
            painter.circle_stroke(c, ir, egui::Stroke::new(1.5_f32, color));
            painter.circle_filled(egui::pos2(c.x, c.y - ir * 0.36), 1.1, color);
            painter.line_segment(
                [egui::pos2(c.x, c.y - ir * 0.05), egui::pos2(c.x, c.y + ir * 0.45)],
                egui::Stroke::new(1.6_f32, color),
            );
        }
        IconKind::Gear => {
            let gr = r * 0.56;
            painter.circle_stroke(c, gr * 0.5, thin);
            painter.circle_stroke(c, gr, thin);
            for i in 0..8 {
                let a = (i as f32) * std::f32::consts::FRAC_PI_4;
                let p1 = egui::pos2(c.x + a.cos() * gr, c.y + a.sin() * gr);
                let p2 = egui::pos2(c.x + a.cos() * (gr + r * 0.28), c.y + a.sin() * (gr + r * 0.28));
                painter.line_segment([p1, p2], egui::Stroke::new(1.7_f32, color));
            }
        }
        IconKind::Refresh => {
            let rr = r * 0.65;
            let mut top_arc = Vec::with_capacity(8);
            let mut bot_arc = Vec::with_capacity(8);
            for i in 0..=6 {
                let t = i as f32 / 6.0;
                let a1 = -std::f32::consts::PI * 0.85 + t * std::f32::consts::PI * 0.72;
                top_arc.push(egui::pos2(c.x + a1.cos() * rr, c.y + a1.sin() * rr));
                let a2 = std::f32::consts::PI * 0.15 + t * std::f32::consts::PI * 0.72;
                bot_arc.push(egui::pos2(c.x + a2.cos() * rr, c.y + a2.sin() * rr));
            }
            painter.add(egui::Shape::line(top_arc.clone(), thin));
            painter.add(egui::Shape::line(bot_arc.clone(), thin));
            if let Some(&tip) = top_arc.last() {
                painter.line_segment([tip, egui::pos2(tip.x - 3.0, tip.y - 1.5)], thin);
                painter.line_segment([tip, egui::pos2(tip.x - 0.5, tip.y - 3.5)], thin);
            }
            if let Some(&tip) = bot_arc.last() {
                painter.line_segment([tip, egui::pos2(tip.x + 3.0, tip.y + 1.5)], thin);
                painter.line_segment([tip, egui::pos2(tip.x + 0.5, tip.y + 3.5)], thin);
            }
        }
        IconKind::Bug => {
            let br = r * 0.52;
            let body = egui::Rect::from_center_size(egui::pos2(c.x, c.y + 1.0), egui::vec2(br * 1.6, br * 2.0));
            painter.rect_stroke(body, br * 0.75, thin);
            painter.line_segment([egui::pos2(c.x, body.top()), egui::pos2(c.x, body.bottom())], thin);
            painter.line_segment([egui::pos2(c.x - 2.0, body.top()), egui::pos2(c.x - 3.5, body.top() - 2.2)], thin);
            painter.line_segment([egui::pos2(c.x + 2.0, body.top()), egui::pos2(c.x + 3.5, body.top() - 2.2)], thin);
            for dy in [-2.2_f32, 0.5, 3.0] {
                painter.line_segment([egui::pos2(body.left(), c.y + dy), egui::pos2(body.left() - 2.5, c.y + dy)], thin);
                painter.line_segment([egui::pos2(body.right(), c.y + dy), egui::pos2(body.right() + 2.5, c.y + dy)], thin);
            }
        }
        IconKind::Monitor => {
            let screen = egui::Rect::from_center_size(egui::pos2(c.x, c.y - 1.2), egui::vec2(r * 1.55, r * 1.1));
            painter.rect_stroke(screen, 2.0, thin);
            painter.line_segment([egui::pos2(c.x, screen.bottom()), egui::pos2(c.x, screen.bottom() + 2.4)], thin);
            painter.line_segment(
                [egui::pos2(c.x - r * 0.45, screen.bottom() + 2.4), egui::pos2(c.x + r * 0.45, screen.bottom() + 2.4)],
                thin,
            );
        }
        IconKind::Rocket => {
            let d = r * 0.65;
            let nose = egui::pos2(c.x + d, c.y - d);
            let tail = egui::pos2(c.x - d * 0.55, c.y + d * 0.55);
            painter.line_segment([tail, nose], s);
            painter.line_segment([nose, egui::pos2(c.x + d * 0.1, c.y - d * 0.75)], thin);
            painter.line_segment([nose, egui::pos2(c.x + d * 0.75, c.y - d * 0.1)], thin);
            painter.line_segment([egui::pos2(c.x + d * 0.1, c.y - d * 0.75), egui::pos2(c.x - d * 0.65, c.y + d * 0.05)], thin);
            painter.line_segment([egui::pos2(c.x + d * 0.75, c.y - d * 0.1), egui::pos2(c.x - d * 0.05, c.y + d * 0.65)], thin);
            painter.line_segment([egui::pos2(c.x - d * 0.8, c.y + d * 0.8), tail], thin);
        }
        IconKind::Hash => {
            let d = r * 0.62;
            let o = r * 0.25;
            painter.line_segment([egui::pos2(c.x - o, c.y - d), egui::pos2(c.x - o - 1.0, c.y + d)], thin);
            painter.line_segment([egui::pos2(c.x + o + 1.0, c.y - d), egui::pos2(c.x + o, c.y + d)], thin);
            painter.line_segment([egui::pos2(c.x - d, c.y - o), egui::pos2(c.x + d, c.y - o)], thin);
            painter.line_segment([egui::pos2(c.x - d, c.y + o), egui::pos2(c.x + d, c.y + o)], thin);
        }
        IconKind::Folder => {
            let w = r * 1.5;
            let h = r * 1.15;
            let l = c.x - w * 0.5;
            let t = c.y - h * 0.5;
            let pts = [
                egui::pos2(l, t + h),
                egui::pos2(l, t),
                egui::pos2(l + w * 0.42, t),
                egui::pos2(l + w * 0.54, t + h * 0.22),
                egui::pos2(l + w, t + h * 0.22),
                egui::pos2(l + w, t + h),
                egui::pos2(l, t + h),
            ];
            painter.add(egui::Shape::line(pts.to_vec(), thin));
        }
        IconKind::Terminal => {
            let box_r = egui::Rect::from_center_size(c, egui::vec2(r * 1.55, r * 1.25));
            painter.rect_stroke(box_r, 2.5, thin);
            let l = box_r.left() + 3.0;
            painter.line_segment([egui::pos2(l, c.y - 2.2), egui::pos2(l + 2.6, c.y)], thin);
            painter.line_segment([egui::pos2(l + 2.6, c.y), egui::pos2(l, c.y + 2.2)], thin);
            painter.line_segment([egui::pos2(l + 4.0, c.y + 2.2), egui::pos2(box_r.right() - 2.8, c.y + 2.2)], thin);
        }
        IconKind::Warning => {
            let h = r * 0.72;
            let pts = [
                egui::pos2(c.x, c.y - h),
                egui::pos2(c.x + h * 1.05, c.y + h * 0.85),
                egui::pos2(c.x - h * 1.05, c.y + h * 0.85),
                egui::pos2(c.x, c.y - h),
            ];
            painter.add(egui::Shape::line(pts.to_vec(), thin));
            painter.line_segment([egui::pos2(c.x, c.y - h * 0.25), egui::pos2(c.x, c.y + h * 0.28)], thin);
            painter.circle_filled(egui::pos2(c.x, c.y + h * 0.56), 0.9, color);
        }
        IconKind::Trash => {
            let w = r * 1.15;
            let h = r * 1.25;
            let top = c.y - h * 0.42;
            painter.line_segment([egui::pos2(c.x - w * 0.65, top), egui::pos2(c.x + w * 0.65, top)], thin);
            painter.line_segment([egui::pos2(c.x - w * 0.25, top - 2.0), egui::pos2(c.x + w * 0.25, top - 2.0)], thin);
            let body = egui::Rect::from_min_max(
                egui::pos2(c.x - w * 0.45, top),
                egui::pos2(c.x + w * 0.45, c.y + h * 0.58),
            );
            painter.rect_stroke(body, 1.5, thin);
        }
        IconKind::Copy => {
            let sz = r * 1.0;
            let back = egui::Rect::from_center_size(egui::pos2(c.x - 1.4, c.y - 1.4), egui::vec2(sz, sz));
            let front = egui::Rect::from_center_size(egui::pos2(c.x + 1.6, c.y + 1.6), egui::vec2(sz, sz));
            painter.rect_stroke(back, 1.5, thin);
            painter.rect_filled(front, 1.5, BG_ELEVATED);
            painter.rect_stroke(front, 1.5, thin);
        }
        IconKind::Search => {
            let sr = r * 0.52;
            let sc = egui::pos2(c.x - 1.2, c.y - 1.2);
            painter.circle_stroke(sc, sr, thin);
            painter.line_segment(
                [egui::pos2(sc.x + sr * 0.72, sc.y + sr * 0.72), egui::pos2(c.x + r * 0.72, c.y + r * 0.72)],
                s,
            );
        }
        IconKind::TrayHide => {
            let d = r * 0.62;
            painter.line_segment([egui::pos2(c.x - d, c.y + d), egui::pos2(c.x + d, c.y + d)], thin);
            painter.line_segment([egui::pos2(c.x - d, c.y + d), egui::pos2(c.x - d, c.y + d * 0.35)], thin);
            painter.line_segment([egui::pos2(c.x + d, c.y + d), egui::pos2(c.x + d, c.y + d * 0.35)], thin);
            painter.line_segment([egui::pos2(c.x, c.y - d), egui::pos2(c.x, c.y + d * 0.4)], thin);
            painter.line_segment([egui::pos2(c.x - 2.6, c.y + d * 0.05), egui::pos2(c.x, c.y + d * 0.45)], thin);
            painter.line_segment([egui::pos2(c.x + 2.6, c.y + d * 0.05), egui::pos2(c.x, c.y + d * 0.45)], thin);
        }
    }
}

pub fn icon_widget(ui: &mut egui::Ui, kind: IconKind, size: f32, color: egui::Color32) {
    let (rect, _) = ui.allocate_exact_size(egui::vec2(size, size), egui::Sense::hover());
    draw_icon(ui.painter(), rect, kind, color);
}

pub fn toggle_row(ui: &mut egui::Ui, icon: IconKind, on: &mut bool, label: &str) -> bool {
    let mut changed = false;
    ui.horizontal(|ui| {
        ui.spacing_mut().item_spacing.x = 10.0;
        let icon_col = if *on { TEXT_MUTED } else { TEXT_DIM };
        icon_widget(ui, icon, 16.0, icon_col);

        let desired = egui::vec2(36.0, 20.0);
        let (rect, resp) = ui.allocate_exact_size(desired, egui::Sense::click());
        if resp.clicked() {
            *on = !*on;
            changed = true;
        }
        let how_on = ui.ctx().animate_bool(resp.id, *on);
        let bg = if *on {
            if resp.hovered() { ACCENT_HOVER } else { ACCENT }
        } else if resp.hovered() {
            BG_HOVER
        } else {
            egui::Color32::from_rgb(35, 44, 62)
        };
        let stroke_col = if *on {
            bg
        } else if resp.hovered() {
            BORDER_HOVER
        } else {
            BORDER
        };
        let radius = rect.height() * 0.5;
        ui.painter().rect_filled(rect, radius, bg);
        ui.painter().rect_stroke(rect, radius, egui::Stroke::new(1.0_f32, stroke_col));
        let circle_x = egui::lerp((rect.left() + radius)..=(rect.right() - radius), how_on);
        let center = egui::pos2(circle_x, rect.center().y);
        let thumb_col = if *on { egui::Color32::WHITE } else { egui::Color32::from_rgb(203, 213, 225) };
        ui.painter().circle_filled(center, radius - 2.8, thumb_col);

        let lbl_resp = ui.add(
            egui::Label::new(egui::RichText::new(label).size(12.5).color(TEXT_PRIMARY))
                .sense(egui::Sense::click()),
        );
        if lbl_resp.clicked() {
            *on = !*on;
            changed = true;
        }
    });
    changed
}

pub fn log_tag_style(tag: &str, level: LogLevel) -> (egui::Color32, egui::Color32) {
    match tag {
        "TV" => (egui::Color32::from_rgb(16, 46, 40), egui::Color32::from_rgb(52, 211, 153)),
        "APP" => (egui::Color32::from_rgb(20, 38, 72), egui::Color32::from_rgb(96, 165, 250)),
        "CFG" => (egui::Color32::from_rgb(35, 32, 64), egui::Color32::from_rgb(167, 139, 250)),
        _ => match level {
            LogLevel::Error => (egui::Color32::from_rgb(64, 22, 28), DANGER),
            LogLevel::Warn => (egui::Color32::from_rgb(56, 40, 16), WARN),
            LogLevel::Success => (egui::Color32::from_rgb(16, 46, 40), SUCCESS_BRIGHT),
            LogLevel::Info => (egui::Color32::from_rgb(20, 38, 72), ACCENT_LIGHT),
            LogLevel::Debug => (BG_ELEVATED, TEXT_MUTED),
        },
    }
}

pub fn load_system_font(ctx: &egui::Context) {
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

pub fn apply_visuals(ctx: &egui::Context) {
    let mut visuals = egui::Visuals::dark();
    visuals.window_fill = BG_BASE;
    visuals.panel_fill = BG_BASE;
    visuals.extreme_bg_color = BG_INSET;
    visuals.widgets.inactive.bg_fill = BG_ELEVATED;
    visuals.widgets.inactive.weak_bg_fill = BG_ELEVATED;
    visuals.widgets.inactive.bg_stroke = egui::Stroke::new(1.0_f32, BORDER);
    visuals.widgets.inactive.rounding = egui::Rounding::same(8.0);
    visuals.widgets.hovered.bg_fill = BG_HOVER;
    visuals.widgets.hovered.weak_bg_fill = BG_HOVER;
    visuals.widgets.hovered.bg_stroke = egui::Stroke::new(1.0_f32, BORDER_HOVER);
    visuals.widgets.hovered.rounding = egui::Rounding::same(8.0);
    visuals.widgets.active.bg_fill = BG_HOVER;
    visuals.widgets.active.bg_stroke = egui::Stroke::new(1.0_f32, ACCENT_LIGHT);
    visuals.widgets.active.rounding = egui::Rounding::same(8.0);
    visuals.selection.bg_fill = ACCENT;
    visuals.selection.stroke = egui::Stroke::new(1.0_f32, ACCENT_LIGHT);
    ctx.set_visuals(visuals);
}

pub fn draw_app_logo(ui: &mut egui::Ui) {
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

pub fn draw_chevron_button(ui: &mut egui::Ui, expanded: bool) -> bool {
    let (rect, resp) = ui.allocate_exact_size(egui::vec2(22.0, 20.0), egui::Sense::click());
    let col = if resp.hovered() { TEXT_PRIMARY } else { TEXT_MUTED };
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
