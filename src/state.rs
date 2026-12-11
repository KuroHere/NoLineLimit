use eframe::egui;
use serde::{Deserialize, Serialize};
use std::path::PathBuf;
use std::process::Command;

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(default)]
pub struct LauncherConfig {
    pub cdp_port: u16,
    pub auto_inject: bool,
    pub auto_launch_tv: bool,
    pub auto_launch_tv_on_os_boot: bool,
    pub auto_start_os: bool,
    pub language: String,
    pub custom_tv_path: String,
    pub last_release_stamp: String,
}

impl Default for LauncherConfig {
    fn default() -> Self {
        Self {
            cdp_port: 9222,
            auto_inject: true,
            auto_launch_tv: false,
            auto_launch_tv_on_os_boot: false,
            auto_start_os: true,
            language: "vi".to_string(),
            custom_tv_path: String::new(),
            last_release_stamp: String::new(),
        }
    }
}

#[derive(Clone, Default)]
pub struct PushCommitInfo {
    pub sha: String,
    pub message: String,
    pub date: String,
}

#[derive(Clone, Default)]
pub struct ReleaseInfo {
    pub tag_name: String,
    pub release_name: String,
    pub body: String,
    pub published_at: String,
    pub asset_url: String,
    pub asset_stamp: String,
    pub release_sha: String,
    pub building_sha: Option<String>,
    pub update_available: bool,
    pub is_push_update: bool,
    pub push_changes: Vec<PushCommitInfo>,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum LogLevel {
    Info,
    Success,
    Warn,
    Error,
}

impl LogLevel {
    pub fn classify(msg: &str) -> Self {
        let lower = msg.to_lowercase();
        if lower.contains("error") || lower.contains("failed") {
            Self::Error
        } else if lower.contains("disconnected") || lower.contains("detached") || lower.contains("disabled") {
            Self::Warn
        } else if lower.contains("injected")
            || lower.contains("connected")
            || lower.contains("up to date")
            || lower.contains("update available")
            || lower.contains("enabled")
            || lower.contains("launched")
            || lower.contains("restarted")
        {
            Self::Success
        } else {
            Self::Info
        }
    }
}

#[derive(Debug, Clone)]
pub struct LogEntry {
    pub time: String,
    pub level: LogLevel,
    pub message: String,
}

impl LogEntry {
    pub fn new(message: impl Into<String>) -> Self {
        let msg = message.into();
        let level = LogLevel::classify(&msg);
        Self {
            time: local_hms(),
            level,
            message: msg,
        }
    }

    pub fn format_line(&self) -> String {
        format!("[{}] {}", self.time, self.message)
    }
}

#[derive(Default)]
pub struct SharedState {
    pub config: LauncherConfig,
    pub cdp_reachable: bool,
    pub connected_count: usize,
    pub logs: Vec<LogEntry>,
    pub launching: bool,
    pub update_checking: bool,
    pub update_downloading: bool,
    pub update_progress: Option<f32>,
    pub update_info: Option<ReleaseInfo>,
    pub update_error: Option<String>,
    pub egui_ctx: Option<egui::Context>,
}

impl SharedState {
    pub fn wake_ui(&self) {
        if let Some(ctx) = &self.egui_ctx {
            ctx.request_repaint();
        }
    }

    pub fn push_log(&mut self, msg: impl Into<String>) {
        self.logs.push(LogEntry::new(msg));
        if self.logs.len() > 200 {
            let excess = self.logs.len() - 200;
            self.logs.drain(0..excess);
        }
        self.wake_ui();
    }
}

pub fn local_hms() -> String {
    #[cfg(target_os = "windows")]
    {
        #[repr(C)]
        struct SystemTime {
            w_year: u16,
            w_month: u16,
            w_day_of_week: u16,
            w_day: u16,
            w_hour: u16,
            w_minute: u16,
            w_second: u16,
            w_milliseconds: u16,
        }
        #[link(name = "kernel32")]
        extern "system" {
            fn GetLocalTime(lpSystemTime: *mut SystemTime);
        }
        unsafe {
            let mut st = std::mem::zeroed::<SystemTime>();
            GetLocalTime(&mut st);
            return format!("{:02}:{:02}:{:02}", st.w_hour, st.w_minute, st.w_second);
        }
    }
    #[cfg(not(target_os = "windows"))]
    {
        let secs = std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .map(|d| d.as_secs() % 86400)
            .unwrap_or(0);
        return format!("{:02}:{:02}:{:02}", secs / 3600, (secs % 3600) / 60, secs % 60);
    }
}

pub fn app_data_dir() -> PathBuf {
    let base = dirs::data_dir().unwrap_or_else(|| std::env::current_dir().unwrap_or_else(|_| PathBuf::from(".")));
    let dir = base.join("NoLineLimit");
    let _ = std::fs::create_dir_all(&dir);
    dir
}

pub fn storage_path() -> PathBuf {
    let p = app_data_dir().join("drawings.json");
    if !p.exists() {
        let legacy = std::env::current_dir()
            .unwrap_or_else(|_| PathBuf::from("."))
            .join("tv-drawings.json");
        if legacy.exists() {
            let _ = std::fs::copy(&legacy, &p);
        }
    }
    p
}

pub fn config_path() -> PathBuf {
    app_data_dir().join("launcher_config.json")
}

pub fn load_launcher_config() -> LauncherConfig {
    let path = config_path();
    if let Ok(raw) = std::fs::read_to_string(&path) {
        if let Ok(cfg) = serde_json::from_str::<LauncherConfig>(&raw) {
            if cfg.auto_start_os {
                let _ = set_os_autostart(true);
            }
            return cfg;
        }
    }
    let cfg = LauncherConfig::default();
    save_launcher_config(&cfg);
    if cfg.auto_start_os {
        let _ = set_os_autostart(true);
    }
    cfg
}

pub fn save_launcher_config(cfg: &LauncherConfig) {
    if let Ok(txt) = serde_json::to_string_pretty(cfg) {
        let _ = std::fs::write(config_path(), txt);
    }
}

pub fn hidden_cmd(program: &str) -> Command {
    let mut cmd = Command::new(program);
    #[cfg(target_os = "windows")]
    {
        use std::os::windows::process::CommandExt;
        cmd.creation_flags(0x08000000);
    }
    cmd
}

pub fn open_data_folder() {
    let dir = app_data_dir();
    #[cfg(target_os = "windows")]
    let _ = Command::new("explorer").arg(&dir).spawn();
    #[cfg(target_os = "macos")]
    let _ = Command::new("open").arg(&dir).spawn();
    #[cfg(target_os = "linux")]
    let _ = Command::new("xdg-open").arg(&dir).spawn();
}

pub fn set_os_autostart(enabled: bool) -> Result<(), String> {
    let exe = std::env::current_exe().map_err(|e| e.to_string())?;
    let exe_str = exe.to_string_lossy().to_string();

    #[cfg(target_os = "windows")]
    {
        let _ = std::fs::remove_file(format!("{exe_str}:Zone.Identifier"));
        let key = r"HKCU\Software\Microsoft\Windows\CurrentVersion\Run";
        if enabled {
            let out = hidden_cmd("reg")
                .args(["add", key, "/v", "NoLineLimit", "/t", "REG_SZ", "/d", &format!("\"{exe_str}\" --background"), "/f"])
                .output()
                .map_err(|e| e.to_string())?;
            if !out.status.success() {
                return Err(String::from_utf8_lossy(&out.stderr).to_string());
            }
            let _ = hidden_cmd("reg")
                .args([
                    "add",
                    r"HKCU\Software\Microsoft\Windows\CurrentVersion\Explorer\StartupApproved\Run",
                    "/v",
                    "NoLineLimit",
                    "/t",
                    "REG_BINARY",
                    "/d",
                    "020000000000000000000000",
                    "/f",
                ])
                .output();
        } else {
            let _ = hidden_cmd("reg")
                .args(["delete", key, "/v", "NoLineLimit", "/f"])
                .output();
        }
        return Ok(());
    }

    #[cfg(target_os = "macos")]
    {
        let plist = dirs::home_dir()
            .unwrap_or_else(|| PathBuf::from("."))
            .join("Library/LaunchAgents/com.nolinelimit.app.plist");
        if enabled {
            if let Some(parent) = plist.parent() {
                let _ = std::fs::create_dir_all(parent);
            }
            let body = format!(
                "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n<!DOCTYPE plist PUBLIC \"-//Apple//DTD PLIST 1.0//EN\" \"http://www.apple.com/DTDs/PropertyList-1.0.dtd\">\n<plist version=\"1.0\"><dict><key>Label</key><string>com.nolinelimit.app</string><key>ProgramArguments</key><array><string>{exe_str}</string><string>--background</string></array><key>RunAtLoad</key><true/></dict></plist>"
            );
            std::fs::write(&plist, body).map_err(|e| e.to_string())?;
        } else {
            let _ = std::fs::remove_file(&plist);
        }
        return Ok(());
    }

    #[cfg(target_os = "linux")]
    {
        let desktop = dirs::config_dir()
            .unwrap_or_else(|| PathBuf::from("~/.config"))
            .join("autostart/nolinelimit.desktop");
        if enabled {
            if let Some(parent) = desktop.parent() {
                let _ = std::fs::create_dir_all(parent);
            }
            let body = format!(
                "[Desktop Entry]\nType=Application\nName=NoLineLimit\nExec=\"{exe_str}\" --background\nX-GNOME-Autostart-enabled=true\n"
            );
            std::fs::write(&desktop, body).map_err(|e| e.to_string())?;
        } else {
            let _ = std::fs::remove_file(&desktop);
        }
        return Ok(());
    }

    #[allow(unreachable_code)]
    Ok(())
}

#[cfg(target_os = "windows")]
pub fn trim_working_set() {
    #[link(name = "kernel32")]
    extern "system" {
        fn GetCurrentProcess() -> isize;
        fn SetProcessWorkingSetSize(hProcess: isize, dwMinimumWorkingSetSize: usize, dwMaximumWorkingSetSize: usize) -> i32;
    }
    unsafe {
        SetProcessWorkingSetSize(GetCurrentProcess(), usize::MAX, usize::MAX);
    }
}

#[cfg(not(target_os = "windows"))]
pub fn trim_working_set() {}

#[cfg(target_os = "windows")]
pub fn hide_main_window() {
    #[link(name = "user32")]
    extern "system" {
        fn EnumWindows(lpEnumFunc: extern "system" fn(isize, isize) -> i32, lParam: isize) -> i32;
        fn GetWindowThreadProcessId(hWnd: isize, lpdwProcessId: *mut u32) -> u32;
        fn GetWindowTextW(hWnd: isize, lpString: *mut u16, nMaxCount: i32) -> i32;
        fn ShowWindow(hWnd: isize, nCmdShow: i32) -> i32;
    }
    #[link(name = "kernel32")]
    extern "system" {
        fn GetCurrentProcessId() -> u32;
    }
    extern "system" fn enum_cb(hwnd: isize, lparam: isize) -> i32 {
        let mut pid: u32 = 0;
        unsafe {
            GetWindowThreadProcessId(hwnd, &mut pid);
            if pid == lparam as u32 {
                let mut buf = [0u16; 64];
                let len = GetWindowTextW(hwnd, buf.as_mut_ptr(), buf.len() as i32);
                if len > 0 {
                    let title = String::from_utf16_lossy(&buf[..len as usize]);
                    if title == "NoLineLimit" {
                        ShowWindow(hwnd, 0);
                    }
                }
            }
        }
        1
    }
    unsafe {
        let pid = GetCurrentProcessId();
        EnumWindows(enum_cb, pid as isize);
    }
}

#[cfg(target_os = "windows")]
pub fn set_dark_titlebar() -> bool {
    #[link(name = "user32")]
    extern "system" {
        fn FindWindowW(lpClassName: *const u16, lpWindowName: *const u16) -> isize;
    }
    #[link(name = "dwmapi")]
    extern "system" {
        fn DwmSetWindowAttribute(hwnd: isize, dw_attribute: u32, pv_attribute: *const i32, cb_attribute: u32) -> i32;
    }
    let title: Vec<u16> = "NoLineLimit\0".encode_utf16().collect();
    unsafe {
        let hwnd = FindWindowW(std::ptr::null(), title.as_ptr());
        if hwnd == 0 {
            return false;
        }
        let dark: i32 = 1;
        let _ = DwmSetWindowAttribute(hwnd, 20, &dark, std::mem::size_of::<i32>() as u32);
        true
    }
}

#[cfg(target_os = "windows")]
pub fn focus_existing_window() {
    #[link(name = "user32")]
    extern "system" {
        fn FindWindowW(lpClassName: *const u16, lpWindowName: *const u16) -> isize;
        fn ShowWindow(hWnd: isize, nCmdShow: i32) -> i32;
        fn SetForegroundWindow(hWnd: isize) -> i32;
    }
    let title: Vec<u16> = "NoLineLimit\0".encode_utf16().collect();
    unsafe {
        let hwnd = FindWindowW(std::ptr::null(), title.as_ptr());
        if hwnd != 0 {
            ShowWindow(hwnd, 5);
            ShowWindow(hwnd, 9);
            SetForegroundWindow(hwnd);
        }
    }
}

#[cfg(target_os = "windows")]
pub struct SingleInstanceGuard(isize);

#[cfg(target_os = "windows")]
impl Drop for SingleInstanceGuard {
    fn drop(&mut self) {
        #[link(name = "kernel32")]
        extern "system" {
            fn CloseHandle(hObject: isize) -> i32;
        }
        if self.0 != 0 {
            unsafe {
                CloseHandle(self.0);
            }
        }
    }
}

#[cfg(target_os = "windows")]
pub fn acquire_single_instance(restore_if_exists: bool) -> Option<SingleInstanceGuard> {
    #[link(name = "kernel32")]
    extern "system" {
        fn CreateMutexW(lpMutexAttributes: *mut std::ffi::c_void, bInitialOwner: i32, lpName: *const u16) -> isize;
        fn GetLastError() -> u32;
        fn CloseHandle(hObject: isize) -> i32;
    }
    let name: Vec<u16> = "Local\\NoLineLimitSingleInstanceMutex\0".encode_utf16().collect();
    unsafe {
        let handle = CreateMutexW(std::ptr::null_mut(), 0, name.as_ptr());
        if handle == 0 {
            return Some(SingleInstanceGuard(0));
        }
        if GetLastError() == 183 {
            CloseHandle(handle);
            if restore_if_exists {
                focus_existing_window();
            }
            return None;
        }
        Some(SingleInstanceGuard(handle))
    }
}

#[cfg(not(target_os = "windows"))]
pub struct SingleInstanceGuard;

#[cfg(not(target_os = "windows"))]
pub fn acquire_single_instance(_restore_if_exists: bool) -> Option<SingleInstanceGuard> {
    let lock_path = app_data_dir().join("nolinelimit.pid");
    if let Ok(pid_str) = std::fs::read_to_string(&lock_path) {
        if let Ok(pid) = pid_str.trim().parse::<u32>() {
            if Command::new("kill")
                .args(["-0", &pid.to_string()])
                .output()
                .map(|o| o.status.success())
                .unwrap_or(false)
            {
                return None;
            }
        }
    }
    let _ = std::fs::write(&lock_path, std::process::id().to_string());
    Some(SingleInstanceGuard)
}
