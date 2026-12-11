pub fn tr<'a>(vi: bool, en: &'a str, v: &'a str) -> &'a str {
    if vi { v } else { en }
}

pub fn tray_labels(vi: bool) -> (&'static str, &'static str) {
    if vi {
        ("Mở NoLineLimit", "Thoát")
    } else {
        ("Open NoLineLimit", "Quit")
    }
}
