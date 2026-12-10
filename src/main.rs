#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use eframe::egui;
use futures_util::{SinkExt, StreamExt};
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use std::collections::HashSet;
use std::path::PathBuf;
use std::process::Command;
use std::sync::{Arc, Mutex as StdMutex};
use std::time::Duration;
use tokio::sync::Mutex;
use tokio_tungstenite::{connect_async, tungstenite::Message};

const OVERLAY_JS: &str = concat!(
    include_str!("../assets/core/state.js"),
    "\n",
    include_str!("../assets/i18n/en.js"),
    "\n",
    include_str!("../assets/i18n/vi.js"),
    "\n",
    include_str!("../assets/core/anchor.js"),
    "\n",
    include_str!("../assets/ui/styles.js"),
    "\n",
    include_str!("../assets/ui/bars.js"),
    "\n",
    include_str!("../assets/ui/shapes/lines.js"),
    "\n",
    include_str!("../assets/ui/shapes/geometry.js"),
    "\n",
    include_str!("../assets/ui/shapes/fib.js"),
    "\n",
    include_str!("../assets/ui/shapes/trading.js"),
    "\n",
    include_str!("../assets/ui/modal.js"),
    "\n",
    include_str!("../assets/draw/hit.js"),
    "\n",
    include_str!("../assets/draw/render.js"),
    "\n",
    include_str!("../assets/core/events.js"),
);

#[derive(Debug, Deserialize)]
struct CdpTarget {
    id: String,
    #[serde(default)]
    title: String,
    #[serde(default)]
    url: String,
    #[serde(rename = "type", default)]
    target_type: String,
    #[serde(rename = "webSocketDebuggerUrl")]
    ws_url: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(default)]
struct LauncherConfig {
    cdp_port: u16,
    auto_inject: bool,
    auto_launch_tv: bool,
    auto_start_os: bool,
    language: String,
    custom_tv_path: String,
    last_release_stamp: String,
}

impl Default for LauncherConfig {
    fn default() -> Self {
        Self {
            cdp_port: 9222,
            auto_inject: true,
            auto_launch_tv: true,
            auto_start_os: true,
            language: "vi".to_string(),
            custom_tv_path: String::new(),
            last_release_stamp: String::new(),
        }
    }
}

#[derive(Clone, Default)]
struct ReleaseInfo {
    tag_name: String,
    title: String,
    body: String,
    published_at: String,
    asset_url: String,
    asset_stamp: String,
    update_available: bool,
}

#[derive(Default)]
struct SharedState {
    config: LauncherConfig,
    cdp_reachable: bool,
    connected_count: usize,
    logs: Vec<String>,
    launching: bool,
    update_checking: bool,
    update_downloading: bool,
    update_info: Option<ReleaseInfo>,
    update_error: Option<String>,
    egui_ctx: Option<egui::Context>,
}

fn local_hms() -> String {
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

impl SharedState {
    fn wake_ui(&self) {
        if let Some(ctx) = &self.egui_ctx {
            ctx.request_repaint();
        }
    }

    fn push_log(&mut self, msg: impl Into<String>) {
        let line = format!("[{}] {}", local_hms(), msg.into());
        self.logs.push(line);
        if self.logs.len() > 40 {
            let excess = self.logs.len() - 40;
            self.logs.drain(0..excess);
        }
        self.wake_ui();
    }
}

fn app_data_dir() -> PathBuf {
    let base = dirs::data_dir().unwrap_or_else(|| std::env::current_dir().unwrap_or_else(|_| PathBuf::from(".")));
    let dir = base.join("NoLineLimit");
    let _ = std::fs::create_dir_all(&dir);
    dir
}

fn storage_path() -> PathBuf {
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

fn config_path() -> PathBuf {
    app_data_dir().join("launcher_config.json")
}

fn load_launcher_config() -> LauncherConfig {
    let path = config_path();
    if let Ok(raw) = std::fs::read_to_string(&path) {
        if let Ok(cfg) = serde_json::from_str::<LauncherConfig>(&raw) {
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

fn save_launcher_config(cfg: &LauncherConfig) {
    if let Ok(txt) = serde_json::to_string_pretty(cfg) {
        let _ = std::fs::write(config_path(), txt);
    }
}

fn hidden_cmd(program: &str) -> Command {
    let mut cmd = Command::new(program);
    #[cfg(target_os = "windows")]
    {
        use std::os::windows::process::CommandExt;
        cmd.creation_flags(0x08000000);
    }
    cmd
}

fn set_os_autostart(enabled: bool) -> Result<(), String> {
    let exe = std::env::current_exe().map_err(|e| e.to_string())?;
    let exe_str = exe.to_string_lossy().to_string();

    #[cfg(target_os = "windows")]
    {
        let key = r"HKCU\Software\Microsoft\Windows\CurrentVersion\Run";
        if enabled {
            let out = hidden_cmd("reg")
                .args(["add", key, "/v", "NoLineLimit", "/t", "REG_SZ", "/d", &format!("\"{exe_str}\" --background"), "/f"])
                .output()
                .map_err(|e| e.to_string())?;
            if !out.status.success() {
                return Err(String::from_utf8_lossy(&out.stderr).to_string());
            }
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
fn find_running_tradingview_exe() -> Option<PathBuf> {
    if let Ok(out) = hidden_cmd("powershell")
        .args([
            "-NoProfile",
            "-Command",
            "(Get-Process TradingView -ErrorAction SilentlyContinue | Select-Object -First 1).Path",
        ])
        .output()
    {
        if out.status.success() {
            let p = String::from_utf8_lossy(&out.stdout).trim().to_string();
            if !p.is_empty() {
                return Some(PathBuf::from(p));
            }
        }
    }
    None
}

#[cfg(target_os = "windows")]
fn find_tradingview_exe() -> Option<PathBuf> {
    if let Some(p) = find_running_tradingview_exe() {
        return Some(p);
    }
    let local_app = std::env::var("LOCALAPPDATA").unwrap_or_default();
    let candidates = [
        PathBuf::from(&local_app).join("TradingView/TradingView.exe"),
        PathBuf::from(&local_app).join("Programs/TradingView/TradingView.exe"),
        PathBuf::from(r"C:\Program Files\TradingView\TradingView.exe"),
    ];
    for path in candidates {
        if path.exists() {
            return Some(path);
        }
    }
    if let Ok(out) = hidden_cmd("powershell")
        .args([
            "-NoProfile",
            "-Command",
            "$p = (Get-AppxPackage *TradingView* | Select-Object -First 1).InstallLocation; if ($p) { Join-Path $p 'TradingView.exe' }",
        ])
        .output()
    {
        if out.status.success() {
            let exe = String::from_utf8_lossy(&out.stdout).trim().to_string();
            if !exe.is_empty() {
                return Some(PathBuf::from(exe));
            }
        }
    }
    None
}

#[cfg(target_os = "windows")]
fn find_tradingview_aumid() -> Option<String> {
    if let Ok(out) = hidden_cmd("powershell")
        .args([
            "-NoProfile",
            "-Command",
            "$apps = @(Get-StartApps *TradingView*); $pick = $apps | Where-Object { $_.AppID -like 'TradingView.Desktop*' } | Select-Object -First 1; if (-not $pick) { $pick = $apps | Where-Object { $_.AppID -notmatch '^(Chrome|MSEdge|Brave|Firefox|Opera)' } | Select-Object -First 1 }; if ($pick) { $pick.AppID }",
        ])
        .output()
    {
        if out.status.success() {
            let id = String::from_utf8_lossy(&out.stdout).trim().to_string();
            if !id.is_empty() {
                return Some(id);
            }
        }
    }
    None
}

#[cfg(target_os = "windows")]
fn activate_msix_app(aumid: &str, args: &str) -> Result<(), String> {
    #[repr(C)]
    struct Guid {
        data1: u32,
        data2: u16,
        data3: u16,
        data4: [u8; 8],
    }
    #[link(name = "ole32")]
    extern "system" {
        fn CoInitializeEx(pv_reserved: *mut std::ffi::c_void, dw_co_init: u32) -> i32;
        fn CoCreateInstance(
            rclsid: *const Guid,
            p_unk_outer: *mut std::ffi::c_void,
            dw_cls_context: u32,
            riid: *const Guid,
            ppv: *mut *mut std::ffi::c_void,
        ) -> i32;
        fn CoUninitialize();
    }
    let clsid = Guid {
        data1: 0x45ba127d,
        data2: 0x10a8,
        data3: 0x46ea,
        data4: [0x8a, 0xb7, 0x56, 0xea, 0x90, 0x78, 0x94, 0x3c],
    };
    let iid = Guid {
        data1: 0x2e941141,
        data2: 0x7f97,
        data3: 0x4756,
        data4: [0xba, 0x1d, 0x9d, 0xec, 0xde, 0x89, 0x4a, 0x3d],
    };
    let aumid_w: Vec<u16> = aumid.encode_utf16().chain(std::iter::once(0)).collect();
    let args_w: Vec<u16> = args.encode_utf16().chain(std::iter::once(0)).collect();
    unsafe {
        let co_hr = CoInitializeEx(std::ptr::null_mut(), 0x2);
        let mut mgr: *mut std::ffi::c_void = std::ptr::null_mut();
        let hr = CoCreateInstance(&clsid, std::ptr::null_mut(), 0x5, &iid, &mut mgr);
        if hr < 0 || mgr.is_null() {
            if co_hr >= 0 {
                CoUninitialize();
            }
            return Err(format!("CoCreateInstance failed: 0x{:08X}", hr as u32));
        }
        let vtbl = *(mgr as *const *const usize);
        let activate: extern "system" fn(*mut std::ffi::c_void, *const u16, *const u16, u32, *mut u32) -> i32 =
            std::mem::transmute(*vtbl.add(3));
        let release: extern "system" fn(*mut std::ffi::c_void) -> u32 = std::mem::transmute(*vtbl.add(2));
        let mut pid: u32 = 0;
        let act_hr = activate(mgr, aumid_w.as_ptr(), args_w.as_ptr(), 0, &mut pid);
        release(mgr);
        if co_hr >= 0 {
            CoUninitialize();
        }
        if act_hr < 0 {
            return Err(format!("ActivateApplication failed: 0x{:08X}", act_hr as u32));
        }
        Ok(())
    }
}

fn pick_tradingview_file() -> Option<String> {
    #[cfg(target_os = "windows")]
    {
        #[repr(C)]
        struct OpenFileNameW {
            l_struct_size: u32,
            hwnd_owner: isize,
            h_instance: isize,
            lpstr_filter: *const u16,
            lpstr_custom_filter: *mut u16,
            n_max_custom_filter: u32,
            n_filter_index: u32,
            lpstr_file: *mut u16,
            n_max_file: u32,
            lpstr_file_title: *mut u16,
            n_max_file_title: u32,
            lpstr_initial_dir: *const u16,
            lpstr_title: *const u16,
            flags: u32,
            n_file_offset: u16,
            n_file_extension: u16,
            lpstr_def_ext: *const u16,
            l_cust_data: isize,
            lpfn_hook: isize,
            lp_template_name: *const u16,
            pv_reserved: *mut std::ffi::c_void,
            dw_reserved: u32,
            flags_ex: u32,
        }
        #[link(name = "comdlg32")]
        extern "system" {
            fn GetOpenFileNameW(lpofn: *mut OpenFileNameW) -> i32;
        }
        let filter: Vec<u16> = "Executable (*.exe)\0*.exe\0All Files (*.*)\0*.*\0\0".encode_utf16().collect();
        let title: Vec<u16> = "Select TradingView.exe\0".encode_utf16().collect();
        let mut file_buf = vec![0u16; 1024];
        let mut ofn = unsafe { std::mem::zeroed::<OpenFileNameW>() };
        ofn.l_struct_size = std::mem::size_of::<OpenFileNameW>() as u32;
        ofn.lpstr_filter = filter.as_ptr();
        ofn.n_filter_index = 1;
        ofn.lpstr_file = file_buf.as_mut_ptr();
        ofn.n_max_file = file_buf.len() as u32;
        ofn.lpstr_title = title.as_ptr();
        ofn.flags = 0x00081800 | 0x00000008;
        let ok = unsafe { GetOpenFileNameW(&mut ofn) };
        if ok != 0 {
            let len = file_buf.iter().position(|&c| c == 0).unwrap_or(0);
            let p = String::from_utf16_lossy(&file_buf[..len]);
            if !p.trim().is_empty() {
                return Some(p);
            }
        }
        return None;
    }
    #[cfg(target_os = "macos")]
    {
        if let Ok(out) = Command::new("osascript")
            .args(["-e", "POSIX path of (choose file with prompt \"Select TradingView\")"])
            .output()
        {
            if out.status.success() {
                let p = String::from_utf8_lossy(&out.stdout).trim().to_string();
                if !p.is_empty() {
                    return Some(p);
                }
            }
        }
        return None;
    }
    #[cfg(target_os = "linux")]
    {
        for (prog, args) in [
            ("zenity", vec!["--file-selection", "--title=Select TradingView"]),
            ("kdialog", vec!["--getopenfilename", "."]),
        ] {
            if let Ok(out) = Command::new(prog).args(&args).output() {
                if out.status.success() {
                    let p = String::from_utf8_lossy(&out.stdout).trim().to_string();
                    if !p.is_empty() {
                        return Some(p);
                    }
                }
            }
        }
        return None;
    }
    #[allow(unreachable_code)]
    None
}

fn launch_tradingview_debug(port: u16, restart: bool, custom_tv_path: &str) -> Result<(), String> {
    let flag = format!("--remote-debugging-port={port}");
    let custom = custom_tv_path.trim();

    #[cfg(target_os = "windows")]
    {
        let exe_opt = find_tradingview_exe();
        if restart {
            let _ = hidden_cmd("taskkill").args(["/IM", "TradingView.exe", "/F"]).output();
            for _ in 0..30 {
                if !is_tradingview_process_running() {
                    break;
                }
                std::thread::sleep(Duration::from_millis(100));
            }
            std::thread::sleep(Duration::from_millis(250));
        }

        let mut last_err = String::new();

        if !custom.is_empty() {
            if Command::new(custom).arg(&flag).spawn().is_ok() {
                return Ok(());
            }
            if let Ok(out) = hidden_cmd("cmd").args(["/c", "start", "", custom, &flag]).output() {
                if out.status.success() {
                    return Ok(());
                }
            }
            let esc = custom.replace('\'', "''");
            let ps_cmd = format!("Start-Process -FilePath '{esc}' -ArgumentList '{flag}'");
            if let Ok(out) = hidden_cmd("powershell").args(["-NoProfile", "-Command", &ps_cmd]).output() {
                if out.status.success() {
                    return Ok(());
                }
                let err = String::from_utf8_lossy(&out.stderr).trim().to_string();
                if !err.is_empty() {
                    last_err = err;
                }
            }
        }

        if let Some(ref exe) = exe_opt {
            if Command::new(exe).arg(&flag).spawn().is_ok() {
                return Ok(());
            }
            last_err = format!("Direct EXE failed: {}", exe.display());
        }

        let aumid_opt = find_tradingview_aumid().or_else(|| {
            if exe_opt.as_ref().map_or(false, |p| p.to_string_lossy().contains("WindowsApps")) {
                Some("TradingView.Desktop_n534cwy3pjxzj!TradingView.Desktop".to_string())
            } else {
                None
            }
        });
        if let Some(aumid) = aumid_opt {
            if let Some((pkg_family, app_id)) = aumid.split_once('!') {
                let invoke_cmd = format!(
                    "Invoke-CommandInDesktopPackage -PackageFamilyName '{pkg_family}' -AppId '{app_id}' -Command 'TradingView.exe' -Args '{flag}'"
                );
                if let Ok(out) = hidden_cmd("powershell").args(["-NoProfile", "-Command", &invoke_cmd]).output() {
                    if out.status.success() {
                        return Ok(());
                    }
                    let err = String::from_utf8_lossy(&out.stderr).trim().to_string();
                    if !err.is_empty() {
                        last_err = format!("InvokePackage: {err}");
                    }
                }
            }
            match activate_msix_app(&aumid, &flag) {
                Ok(()) => return Ok(()),
                Err(e) => last_err = e,
            }
        }

        if let Some(ref exe) = exe_opt {
            let exe_str = exe.to_string_lossy();
            if !exe_str.contains("WindowsApps") {
                let exe_escaped = exe_str.replace('\'', "''");
                let ps_cmd = format!("Start-Process -FilePath '{exe_escaped}' -ArgumentList '{flag}'");
                if let Ok(out) = hidden_cmd("powershell").args(["-NoProfile", "-Command", &ps_cmd]).output() {
                    if out.status.success() {
                        return Ok(());
                    }
                    let err = String::from_utf8_lossy(&out.stderr).trim().to_string();
                    if !err.is_empty() {
                        last_err = err;
                    }
                }
            }
        }

        if Command::new("TradingView.exe").arg(&flag).spawn().is_ok() {
            return Ok(());
        }

        if !last_err.is_empty() {
            return Err(format!("Launch failed ({last_err}). Set TradingView path in Settings if needed."));
        }
        return Err("TradingView Desktop not found. Select TradingView path in Settings.".to_string());
    }

    #[cfg(target_os = "macos")]
    {
        if restart {
            let _ = Command::new("pkill").args(["-x", "TradingView"]).output();
            std::thread::sleep(Duration::from_millis(600));
        }
        if !custom.is_empty() {
            if Command::new("open").args(["-a", custom, "--args", &flag]).spawn().is_ok() {
                return Ok(());
            }
            if Command::new(custom).arg(&flag).spawn().is_ok() {
                return Ok(());
            }
        }
        if Command::new("open").args(["-a", "TradingView", "--args", &flag]).spawn().is_ok() {
            return Ok(());
        }
        let home = dirs::home_dir().unwrap_or_else(|| PathBuf::from("."));
        for bin in [
            PathBuf::from("/Applications/TradingView.app/Contents/MacOS/TradingView"),
            home.join("Applications/TradingView.app/Contents/MacOS/TradingView"),
        ] {
            if bin.exists() && Command::new(&bin).arg(&flag).spawn().is_ok() {
                return Ok(());
            }
        }
        return Err("TradingView Desktop not found. Select TradingView path in Settings.".to_string());
    }

    #[cfg(target_os = "linux")]
    {
        if restart {
            let _ = Command::new("pkill").args(["-f", "tradingview"]).output();
            std::thread::sleep(Duration::from_millis(600));
        }
        if !custom.is_empty() && Command::new(custom).arg(&flag).spawn().is_ok() {
            return Ok(());
        }
        if Command::new("tradingview").arg(&flag).spawn().is_ok() {
            return Ok(());
        }
        if Command::new("flatpak").args(["run", "com.tradingview.TradingView", &flag]).spawn().is_ok() {
            return Ok(());
        }
        if Command::new("snap").args(["run", "tradingview", &flag]).spawn().is_ok() {
            return Ok(());
        }
        for bin in ["/opt/TradingView/tradingview", "/usr/bin/tradingview"] {
            if PathBuf::from(bin).exists() && Command::new(bin).arg(&flag).spawn().is_ok() {
                return Ok(());
            }
        }
        return Err("TradingView binary not found. Select TradingView path in Settings.".to_string());
    }

    #[allow(unreachable_code)]
    Ok(())
}

fn open_data_folder() {
    let dir = app_data_dir();
    #[cfg(target_os = "windows")]
    let _ = Command::new("explorer").arg(&dir).spawn();
    #[cfg(target_os = "macos")]
    let _ = Command::new("open").arg(&dir).spawn();
    #[cfg(target_os = "linux")]
    let _ = Command::new("xdg-open").arg(&dir).spawn();
}

fn is_tradingview_target(t: &CdpTarget) -> bool {
    if t.target_type != "page" && t.target_type != "webview" {
        return false;
    }
    let u = t.url.to_lowercase();
    if !(u.starts_with("http://") || u.starts_with("https://")) || u.contains("splashdata") {
        return false;
    }
    u.contains("tradingview.com") || t.title.to_lowercase().contains("tradingview")
}

async fn attach_and_inject(
    target: CdpTarget,
    shared: Arc<StdMutex<SharedState>>,
    active_ids: Arc<Mutex<HashSet<String>>>,
) {
    let Some(ws_url) = target.ws_url else {
        active_ids.lock().await.remove(&target.id);
        return;
    };

    let Ok((ws_stream, _)) = connect_async(&ws_url).await else {
        active_ids.lock().await.remove(&target.id);
        return;
    };

    let (mut write, mut read) = ws_stream.split();
    let mut next_id: u64 = 1;

    let saved_json = tokio::fs::read_to_string(storage_path())
        .await
        .unwrap_or_else(|_| "{}".to_string());
    let bootstrap = format!(
        "window.__TV_DRAW_DISK_SEED__ = {};\n{}",
        if saved_json.trim().is_empty() { "{}" } else { saved_json.trim() },
        OVERLAY_JS
    );

    let init_cmds = [
        json!({ "id": next_id, "method": "Page.enable" }),
        json!({ "id": next_id + 1, "method": "Runtime.enable" }),
        json!({ "id": next_id + 2, "method": "Runtime.addBinding", "params": { "name": "tvDrawBridge" } }),
        json!({ "id": next_id + 3, "method": "Runtime.addBinding", "params": { "name": "tvDrawLog" } }),
        json!({
            "id": next_id + 4,
            "method": "Page.addScriptToEvaluateOnNewDocument",
            "params": { "source": bootstrap }
        }),
    ];
    next_id += 5;

    for cmd in init_cmds {
        if write.send(Message::Text(cmd.to_string().into())).await.is_err() {
            active_ids.lock().await.remove(&target.id);
            return;
        }
    }

    let eval_cmd = json!({
        "id": next_id,
        "method": "Runtime.evaluate",
        "params": {
            "expression": bootstrap,
            "includeCommandLineAPI": false
        }
    });
    if write.send(Message::Text(eval_cmd.to_string().into())).await.is_err() {
        active_ids.lock().await.remove(&target.id);
        return;
    }

    if let Ok(mut st) = shared.lock() {
        st.connected_count += 1;
        st.push_log(format!("Injected: {} ({})", target.title, target.url));
    }

    while let Some(msg) = read.next().await {
        let Ok(Message::Text(txt)) = msg else {
            continue;
        };
        let Ok(val) = serde_json::from_str::<Value>(&txt) else {
            continue;
        };
        if val.get("method").and_then(|m| m.as_str()) == Some("Runtime.bindingCalled") {
            let params = &val["params"];
            let bname = params.get("name").and_then(|n| n.as_str());
            if bname == Some("tvDrawBridge") {
                if let Some(payload) = params.get("payload").and_then(|p| p.as_str()) {
                    let _ = tokio::fs::write(storage_path(), payload).await;
                }
            } else if bname == Some("tvDrawLog") {
                if let Some(payload) = params.get("payload").and_then(|p| p.as_str()) {
                    if let Ok(mut st) = shared.lock() {
                        st.push_log(payload.to_string());
                    }
                }
            }
        }
    }

    active_ids.lock().await.remove(&target.id);
    if let Ok(mut st) = shared.lock() {
        st.connected_count = st.connected_count.saturating_sub(1);
        st.push_log(format!("Detached: {}", target.title));
    }
}

fn is_tradingview_process_running() -> bool {
    #[cfg(target_os = "windows")]
    {
        #[repr(C)]
        struct ProcessEntry32W {
            dw_size: u32,
            cnt_usage: u32,
            th32_process_id: u32,
            th32_default_heap_id: usize,
            th32_module_id: u32,
            cnt_threads: u32,
            th32_parent_process_id: u32,
            pc_pri_class_base: i32,
            dw_flags: u32,
            sz_exe_file: [u16; 260],
        }
        #[link(name = "kernel32")]
        extern "system" {
            fn CreateToolhelp32Snapshot(dwFlags: u32, th32ProcessID: u32) -> isize;
            fn Process32FirstW(hSnapshot: isize, lppe: *mut ProcessEntry32W) -> i32;
            fn Process32NextW(hSnapshot: isize, lppe: *mut ProcessEntry32W) -> i32;
            fn CloseHandle(hObject: isize) -> i32;
        }
        unsafe {
            let snap = CreateToolhelp32Snapshot(0x00000002, 0);
            if snap == -1 || snap == 0 {
                return false;
            }
            let mut pe = std::mem::zeroed::<ProcessEntry32W>();
            pe.dw_size = std::mem::size_of::<ProcessEntry32W>() as u32;
            let mut found = false;
            if Process32FirstW(snap, &mut pe) != 0 {
                loop {
                    let len = pe.sz_exe_file.iter().position(|&c| c == 0).unwrap_or(260);
                    let name = String::from_utf16_lossy(&pe.sz_exe_file[..len]);
                    if name.eq_ignore_ascii_case("TradingView.exe") {
                        found = true;
                        break;
                    }
                    if Process32NextW(snap, &mut pe) == 0 {
                        break;
                    }
                }
            }
            CloseHandle(snap);
            return found;
        }
    }
    #[cfg(target_os = "macos")]
    {
        return Command::new("pgrep")
            .args(["-x", "TradingView"])
            .output()
            .map(|o| o.status.success())
            .unwrap_or(false);
    }
    #[cfg(target_os = "linux")]
    {
        return Command::new("pgrep")
            .args(["-f", "tradingview"])
            .output()
            .map(|o| o.status.success())
            .unwrap_or(false);
    }
    #[allow(unreachable_code)]
    false
}

fn spawn_launch_tradingview(shared: Arc<StdMutex<SharedState>>, port: u16, restart: bool, log_prefix: &'static str) {
    let custom_tv_path = {
        let Ok(mut st) = shared.lock() else {
            return;
        };
        if st.launching {
            return;
        }
        st.launching = true;
        st.push_log(format!(
            "{} TradingView (port {}, restart={})...",
            if restart { "Restarting" } else { "Launching" },
            port,
            restart
        ));
        st.config.custom_tv_path.clone()
    };
    std::thread::spawn(move || {
        let res = launch_tradingview_debug(port, restart, &custom_tv_path);
        if let Ok(mut st) = shared.lock() {
            st.launching = false;
            match res {
                Ok(()) => st.push_log(format!("{log_prefix} TradingView (Debug Mode)")),
                Err(e) => st.push_log(e),
            }
        }
    });
}

fn start_cdp_watcher(shared: Arc<StdMutex<SharedState>>) {
    std::thread::spawn(move || {
        let Ok(rt) = tokio::runtime::Builder::new_current_thread().enable_all().build() else {
            return;
        };
        rt.block_on(async move {
            let client = reqwest::Client::builder()
                .timeout(Duration::from_millis(900))
                .build()
                .unwrap_or_else(|_| reqwest::Client::new());
            let active_ids: Arc<Mutex<HashSet<String>>> = Arc::new(Mutex::new(HashSet::new()));
            let mut auto_launched = false;
            let mut auto_restarted_for_session = false;

            loop {
                let (port, auto_inject, auto_launch_tv, is_launching) = {
                    let st = shared.lock().unwrap();
                    (st.config.cdp_port, st.config.auto_inject, st.config.auto_launch_tv, st.launching)
                };
                let endpoint = format!("http://127.0.0.1:{port}/json");
                let mut connected_now = false;

                if let Ok(resp) = client.get(&endpoint).send().await {
                    connected_now = true;
                    auto_restarted_for_session = false;
                    if let Ok(mut st) = shared.lock() {
                        if !st.cdp_reachable {
                            st.cdp_reachable = true;
                            st.push_log(format!("CDP port {port} connected"));
                        }
                    }
                    if auto_inject {
                        if let Ok(targets) = resp.json::<Vec<CdpTarget>>().await {
                            for t in targets {
                                let mut guard = active_ids.lock().await;
                                if is_tradingview_target(&t) && !guard.contains(&t.id) {
                                    let id = t.id.clone();
                                    guard.insert(id.clone());
                                    drop(guard);
                                    let sh = Arc::clone(&shared);
                                    let ids = Arc::clone(&active_ids);
                                    tokio::spawn(async move {
                                        attach_and_inject(t, sh, ids).await;
                                    });
                                }
                            }
                        }
                    }
                } else {
                    if let Ok(mut st) = shared.lock() {
                        if st.cdp_reachable {
                            st.cdp_reachable = false;
                            st.push_log(format!("CDP port {port} disconnected"));
                        }
                    }
                    let tv_running = is_tradingview_process_running();
                    if !tv_running {
                        auto_restarted_for_session = false;
                    }
                    if !is_launching && auto_inject && tv_running {
                        if !auto_restarted_for_session {
                            auto_restarted_for_session = true;
                            auto_launched = true;
                            spawn_launch_tradingview(Arc::clone(&shared), port, true, "Auto-restarted");
                        }
                    } else if !is_launching && auto_launch_tv && !auto_launched {
                        auto_launched = true;
                        auto_restarted_for_session = true;
                        spawn_launch_tradingview(Arc::clone(&shared), port, false, "Auto-launched");
                    }
                }

                tokio::time::sleep(Duration::from_secs(if connected_now { 3 } else { 4 })).await;
            }
        });
    });
}

fn load_system_font(ctx: &egui::Context) {
    let candidates: &[&str] = &[
        r"C:\Windows\Fonts\segoeui.ttf",
        r"C:\Windows\Fonts\arial.ttf",
        "/System/Library/Fonts/Supplemental/Arial.ttf",
        "/System/Library/Fonts/SFNS.ttf",
        "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
        "/usr/share/fonts/TTF/DejaVuSans.ttf",
    ];
    for path in candidates {
        if let Ok(bytes) = std::fs::read(path) {
            let mut fonts = egui::FontDefinitions::default();
            fonts.font_data.insert("sys_font".to_owned(), egui::FontData::from_owned(bytes));
            fonts.families.entry(egui::FontFamily::Proportional).or_default().insert(0, "sys_font".to_owned());
            ctx.set_fonts(fonts);
            break;
        }
    }
}

fn parse_semver(tag: &str) -> (u64, u64, u64) {
    let clean = tag.trim().trim_start_matches('v');
    let mut parts = clean.split('.').map(|s| s.parse::<u64>().unwrap_or(0));
    (
        parts.next().unwrap_or(0),
        parts.next().unwrap_or(0),
        parts.next().unwrap_or(0),
    )
}

fn expected_asset_names() -> &'static [&'static str] {
    #[cfg(target_os = "windows")]
    {
        return &["NoLineLimit.exe", "NoLineLimit-windows-x86_64.exe"];
    }
    #[cfg(all(target_os = "macos", target_arch = "aarch64"))]
    {
        return &["NoLineLimit-macos-arm64", "NoLineLimit"];
    }
    #[cfg(all(target_os = "macos", target_arch = "x86_64"))]
    {
        return &["NoLineLimit-macos-x86_64", "NoLineLimit"];
    }
    #[cfg(target_os = "linux")]
    {
        return &["NoLineLimit-linux-x86_64", "NoLineLimit"];
    }
    #[allow(unreachable_code)]
    &[]
}

fn spawn_check_updates(shared: Arc<StdMutex<SharedState>>, manual: bool) {
    let saved_stamp = {
        let Ok(mut st) = shared.lock() else {
            return;
        };
        if st.update_checking || st.update_downloading {
            return;
        }
        st.update_checking = true;
        st.update_error = None;
        if manual {
            st.push_log("Checking GitHub Releases for updates...");
        } else {
            st.wake_ui();
        }
        st.config.last_release_stamp.clone()
    };
    std::thread::spawn(move || {
        let Ok(rt) = tokio::runtime::Builder::new_current_thread().enable_all().build() else {
            return;
        };
        let res: Result<ReleaseInfo, String> = rt.block_on(async move {
            let client = reqwest::Client::builder()
                .timeout(Duration::from_secs(10))
                .build()
                .map_err(|e| e.to_string())?;
            let resp = client
                .get("https://api.github.com/repos/KuroHere/NoLineLimit/releases/latest")
                .header("User-Agent", "NoLineLimit")
                .header("Accept", "application/vnd.github+json")
                .send()
                .await
                .map_err(|e| e.to_string())?;
            if !resp.status().is_success() {
                return Err(format!("HTTP {}", resp.status()));
            }
            let val: Value = resp.json().await.map_err(|e| e.to_string())?;
            let tag_name = val.get("tag_name").and_then(|v| v.as_str()).unwrap_or("v0.1.0").to_string();
            let title = val.get("name").and_then(|v| v.as_str()).unwrap_or(&tag_name).to_string();
            let body = val.get("body").and_then(|v| v.as_str()).unwrap_or("").to_string();
            let published_at = val
                .get("published_at")
                .and_then(|v| v.as_str())
                .unwrap_or("")
                .chars()
                .take(10)
                .collect::<String>();

            let mut asset_url = String::new();
            let mut asset_stamp = String::new();
            if let Some(assets) = val.get("assets").and_then(|v| v.as_array()) {
                for want in expected_asset_names() {
                    if let Some(a) = assets.iter().find(|a| a.get("name").and_then(|n| n.as_str()) == Some(*want)) {
                        asset_url = a.get("browser_download_url").and_then(|u| u.as_str()).unwrap_or("").to_string();
                        asset_stamp = a.get("updated_at").and_then(|u| u.as_str()).unwrap_or("").to_string();
                        break;
                    }
                }
            }

            let cur_ver = parse_semver(env!("CARGO_PKG_VERSION"));
            let rem_ver = parse_semver(&tag_name);
            let update_available = if rem_ver > cur_ver {
                true
            } else if rem_ver == cur_ver && !saved_stamp.is_empty() && !asset_stamp.is_empty() {
                asset_stamp != saved_stamp
            } else {
                false
            };

            Ok(ReleaseInfo {
                tag_name,
                title,
                body,
                published_at,
                asset_url,
                asset_stamp,
                update_available,
            })
        });

        if let Ok(mut st) = shared.lock() {
            st.update_checking = false;
            match res {
                Ok(info) => {
                    if st.config.last_release_stamp.is_empty() && !info.asset_stamp.is_empty() {
                        st.config.last_release_stamp = info.asset_stamp.clone();
                        save_launcher_config(&st.config);
                    }
                    if info.update_available {
                        st.push_log(format!("Update available: {}", info.tag_name));
                    } else if manual {
                        st.push_log(format!("Up to date ({})", info.tag_name));
                    }
                    st.update_info = Some(info);
                }
                Err(e) => {
                    st.update_error = Some(e.clone());
                    if manual {
                        st.push_log(format!("Update check failed: {e}"));
                    }
                }
            }
            st.wake_ui();
        }
    });
}

fn spawn_apply_update(shared: Arc<StdMutex<SharedState>>, asset_url: String, asset_stamp: String) {
    if asset_url.is_empty() {
        return;
    }
    {
        let Ok(mut st) = shared.lock() else {
            return;
        };
        if st.update_downloading {
            return;
        }
        st.update_downloading = true;
        st.update_error = None;
        st.push_log("Downloading update...");
    }
    std::thread::spawn(move || {
        let Ok(rt) = tokio::runtime::Builder::new_current_thread().enable_all().build() else {
            return;
        };
        let sh_inner = Arc::clone(&shared);
        let res: Result<(), String> = rt.block_on(async move {
            let cur_exe = std::env::current_exe().map_err(|e| e.to_string())?;
            let new_exe = if cfg!(target_os = "windows") {
                std::env::temp_dir().join("NoLineLimit_update.exe")
            } else {
                std::env::temp_dir().join("NoLineLimit_update")
            };

            let client = reqwest::Client::builder()
                .timeout(Duration::from_secs(120))
                .build()
                .map_err(|e| e.to_string())?;
            let resp = client
                .get(&asset_url)
                .header("User-Agent", "NoLineLimit")
                .send()
                .await
                .map_err(|e| e.to_string())?;
            if !resp.status().is_success() {
                return Err(format!("Download HTTP {}", resp.status()));
            }
            let bytes = resp.bytes().await.map_err(|e| e.to_string())?;
            tokio::fs::write(&new_exe, &bytes).await.map_err(|e| e.to_string())?;

            if let Ok(mut st) = sh_inner.lock() {
                if !asset_stamp.is_empty() {
                    st.config.last_release_stamp = asset_stamp.clone();
                    save_launcher_config(&st.config);
                }
            }

            #[cfg(target_os = "windows")]
            {
                let cur_s = cur_exe.to_string_lossy().trim_start_matches(r"\\?\").to_string().replace('\'', "''");
                let new_s = new_exe.to_string_lossy().trim_start_matches(r"\\?\").to_string().replace('\'', "''");
                let ps_script = format!(
                    "for ($i=0; $i -lt 20; $i++) {{ try {{ Move-Item -Force '{new_s}' '{cur_s}' -ErrorAction Stop; Start-Process '{cur_s}'; break }} catch {{ Start-Sleep -Milliseconds 250 }} }}"
                );
                hidden_cmd("powershell")
                    .args(["-NoProfile", "-WindowStyle", "Hidden", "-Command", &ps_script])
                    .spawn()
                    .map_err(|e| e.to_string())?;
                std::process::exit(0);
            }

            #[cfg(not(target_os = "windows"))]
            {
                use std::os::unix::fs::PermissionsExt;
                let mut perms = std::fs::metadata(&new_exe).map_err(|e| e.to_string())?.permissions();
                perms.set_mode(0o755);
                std::fs::set_permissions(&new_exe, perms).map_err(|e| e.to_string())?;
                std::fs::rename(&new_exe, &cur_exe).map_err(|e| e.to_string())?;
                Command::new(&cur_exe).spawn().map_err(|e| e.to_string())?;
                std::process::exit(0);
            }

            #[allow(unreachable_code)]
            Ok(())
        });

        if let Err(e) = res {
            if let Ok(mut st) = shared.lock() {
                st.update_downloading = false;
                st.update_error = Some(e.clone());
                st.push_log(format!("Update failed: {e}"));
            }
        }
    });
}

struct TrayState {
    _tray: tray_icon::TrayIcon,
    show_item: tray_icon::menu::MenuItem,
    quit_item: tray_icon::menu::MenuItem,
}

struct NoLineLimitApp {
    shared: Arc<StdMutex<SharedState>>,
    port_buf: String,
    tv_path_buf: String,
    picked_path: Arc<StdMutex<Option<String>>>,
    tray: Option<TrayState>,
    copied_until: Option<std::time::Instant>,
    show_changelog: bool,
}

fn restore_main_window(ctx: &egui::Context) {
    #[cfg(target_os = "windows")]
    {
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
    ctx.send_viewport_cmd(egui::ViewportCommand::Visible(true));
    ctx.send_viewport_cmd(egui::ViewportCommand::Minimized(false));
    ctx.send_viewport_cmd(egui::ViewportCommand::Focus);
    ctx.request_repaint();
}

fn tray_labels(vi: bool) -> (&'static str, &'static str) {
    if vi {
        ("Mở NoLineLimit", "Thoát")
    } else {
        ("Open NoLineLimit", "Quit")
    }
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

impl NoLineLimitApp {
    fn new(cc: &eframe::CreationContext<'_>, shared: Arc<StdMutex<SharedState>>) -> Self {
        load_system_font(&cc.egui_ctx);
        let mut visuals = egui::Visuals::dark();
        visuals.window_fill = egui::Color32::from_rgb(15, 17, 22);
        visuals.panel_fill = egui::Color32::from_rgb(15, 17, 22);
        visuals.widgets.inactive.bg_fill = egui::Color32::from_rgb(28, 32, 40);
        visuals.widgets.inactive.bg_stroke = egui::Stroke::new(1.0_f32, egui::Color32::from_rgb(44, 50, 62));
        visuals.widgets.hovered.bg_fill = egui::Color32::from_rgb(38, 43, 54);
        visuals.widgets.hovered.bg_stroke = egui::Stroke::new(1.0_f32, egui::Color32::from_rgb(70, 78, 96));
        visuals.selection.bg_fill = egui::Color32::from_rgb(41, 98, 255);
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
        }
    }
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

impl eframe::App for NoLineLimitApp {
    fn update(&mut self, ctx: &egui::Context, _frame: &mut eframe::Frame) {
        if self.tray.is_some() && ctx.input(|i| i.viewport().close_requested()) {
            ctx.send_viewport_cmd(egui::ViewportCommand::CancelClose);
            ctx.send_viewport_cmd(egui::ViewportCommand::Visible(false));
            return;
        }
        let (vi, cdp_ok, count, is_launching, upd_checking, upd_downloading, upd_info, upd_err, mut cfg, logs) = {
            let st = self.shared.lock().unwrap();
            (
                st.config.language == "vi",
                st.cdp_reachable,
                st.connected_count,
                st.launching,
                st.update_checking,
                st.update_downloading,
                st.update_info.clone(),
                st.update_error.clone(),
                st.config.clone(),
                st.logs.clone(),
            )
        };

        let t = |en: &'static str, v: &'static str| if vi { v } else { en };
        let mut cfg_changed = false;

        if let Ok(mut picked) = self.picked_path.lock() {
            if let Some(p) = picked.take() {
                self.tv_path_buf = p.clone();
                cfg.custom_tv_path = p;
                cfg_changed = true;
            }
        }

        egui::TopBottomPanel::bottom("footer")
            .show_separator_line(false)
            .frame(egui::Frame::none().fill(egui::Color32::from_rgb(15, 18, 25)).inner_margin(egui::Margin { left: 18.0, right: 18.0, top: 8.0, bottom: 16.0 }))
            .show(ctx, |ui| {
                ui.horizontal(|ui| {
                    if ui.add(
                        egui::Button::new(t("Open Data Folder", "Mở thư mục dữ liệu"))
                            .fill(egui::Color32::from_rgb(26, 31, 43))
                            .rounding(9.0)
                            .min_size(egui::vec2(150.0, 34.0))
                    ).clicked() {
                        open_data_folder();
                        if let Ok(mut st) = self.shared.lock() {
                            st.push_log(format!("Opened data folder: {}", app_data_dir().display()));
                        }
                    }
                    ui.with_layout(egui::Layout::right_to_left(egui::Align::Center), |ui| {
                        ui.label(
                            egui::RichText::new(t("Close (X) hides to system tray", "Bấm X để thu gọn chạy nền"))
                                .size(11.0)
                                .color(egui::Color32::from_rgb(100, 116, 139)),
                        );
                    });
                });
            });

        egui::CentralPanel::default()
            .frame(egui::Frame::none().fill(egui::Color32::from_rgb(15, 18, 25)).inner_margin(18.0))
            .show(ctx, |ui| {
                ui.horizontal(|ui| {
                    draw_app_logo(ui);
                    ui.add_space(10.0);
                    ui.vertical(|ui| {
                        ui.horizontal(|ui| {
                            ui.label(egui::RichText::new("NoLineLimit").size(19.0).strong().color(egui::Color32::from_rgb(241, 245, 249)));
                            ui.add_space(4.0);
                            let has_upd = upd_info.as_ref().map_or(false, |u| u.update_available);
                            let ver_btn = egui::Button::new(
                                egui::RichText::new(concat!("v", env!("CARGO_PKG_VERSION")))
                                    .size(10.5)
                                    .color(if has_upd { egui::Color32::from_rgb(96, 165, 250) } else { egui::Color32::from_rgb(148, 163, 184) }),
                            )
                            .fill(egui::Color32::from_rgb(30, 36, 51))
                            .rounding(99.0);
                            if ui.add(ver_btn).on_hover_text(t("View Changelog & Updates", "Xem Changelog & Cập nhật")).clicked() {
                                self.show_changelog = true;
                                if upd_info.is_none() && !upd_checking {
                                    spawn_check_updates(Arc::clone(&self.shared), true);
                                }
                            }
                            let cl_btn = egui::Button::new(
                                egui::RichText::new(t("Changelog", "Nhật ký bản"))
                                    .size(10.5)
                                    .color(egui::Color32::from_rgb(148, 163, 184)),
                            )
                            .fill(egui::Color32::from_rgb(24, 29, 42))
                            .rounding(99.0);
                            if ui.add(cl_btn).clicked() {
                                self.show_changelog = true;
                                if upd_info.is_none() && !upd_checking {
                                    spawn_check_updates(Arc::clone(&self.shared), true);
                                }
                            }
                        });
                        ui.label(egui::RichText::new(t("Unlimited Drawing Overlay", "Công cụ vẽ không giới hạn")).size(11.5).color(egui::Color32::from_rgb(148, 163, 184)));
                    });

                    ui.with_layout(egui::Layout::right_to_left(egui::Align::Center), |ui| {
                        let lang_btn = egui::Button::new(egui::RichText::new(if vi { "VI" } else { "EN" }).size(11.5).strong())
                            .fill(egui::Color32::from_rgb(27, 32, 44))
                            .rounding(8.0)
                            .min_size(egui::vec2(32.0, 28.0));
                        if ui.add(lang_btn).clicked() {
                            cfg.language = if vi { "en".to_string() } else { "vi".to_string() };
                            cfg_changed = true;
                        }

                        let (status_txt, status_col) = if count > 0 {
                            (format!("{} ({count})", t("Active", "Đang chạy")), egui::Color32::from_rgb(16, 185, 129))
                        } else if cdp_ok {
                            (t("Debug Ready", "Debug sẵn sàng").to_string(), egui::Color32::from_rgb(59, 130, 246))
                        } else {
                            (t("Waiting", "Đang chờ").to_string(), egui::Color32::from_rgb(245, 158, 11))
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

                ui.add_space(14.0);

                if let Some(ref info) = upd_info {
                    if info.update_available {
                        egui::Frame::none()
                            .fill(egui::Color32::from_rgb(20, 33, 61))
                            .stroke(egui::Stroke::new(1.0_f32, egui::Color32::from_rgb(41, 98, 255)))
                            .rounding(11.0)
                            .inner_margin(11.0)
                            .show(ui, |ui| {
                                ui.horizontal(|ui| {
                                    ui.vertical(|ui| {
                                        ui.label(
                                            egui::RichText::new(format!(
                                                "{} {}",
                                                t("Update ready:", "Có bản cập nhật mới:"),
                                                info.tag_name
                                            ))
                                            .size(12.5)
                                            .strong()
                                            .color(egui::Color32::from_rgb(147, 197, 253)),
                                        );
                                        if let Some(ref err) = upd_err {
                                            ui.label(egui::RichText::new(err).size(11.0).color(egui::Color32::from_rgb(248, 113, 113)));
                                        }
                                    });
                                    ui.with_layout(egui::Layout::right_to_left(egui::Align::Center), |ui| {
                                        let upd_label = if upd_downloading {
                                            t("Updating...", "Đang tải...")
                                        } else {
                                            t("Update & Restart", "Cập nhật ngay")
                                        };
                                        let upd_btn = egui::Button::new(egui::RichText::new(upd_label).size(11.5).color(egui::Color32::WHITE).strong())
                                            .fill(egui::Color32::from_rgb(41, 98, 255))
                                            .rounding(7.0);
                                        if ui.add_enabled(!upd_downloading && !info.asset_url.is_empty(), upd_btn).clicked() {
                                            spawn_apply_update(Arc::clone(&self.shared), info.asset_url.clone(), info.asset_stamp.clone());
                                        }
                                        let see_btn = egui::Button::new(egui::RichText::new(t("Changelog", "Xem thay đổi")).size(11.5).color(egui::Color32::from_rgb(203, 213, 225)))
                                            .fill(egui::Color32::from_rgb(30, 41, 59))
                                            .rounding(7.0);
                                        if ui.add(see_btn).clicked() {
                                            self.show_changelog = true;
                                        }
                                    });
                                });
                            });
                        ui.add_space(10.0);
                    }
                }

                egui::Frame::none()
                    .fill(egui::Color32::from_rgb(22, 27, 38))
                    .stroke(egui::Stroke::new(1.0_f32, egui::Color32::from_rgb(38, 46, 64)))
                    .rounding(11.0)
                    .inner_margin(13.0)
                    .show(ui, |ui| {
                        ui.horizontal(|ui| {
                            let (ico_r, _) = ui.allocate_exact_size(egui::vec2(20.0, 20.0), egui::Sense::hover());
                            ui.painter().circle_filled(ico_r.center(), 9.5, egui::Color32::from_rgb(14, 165, 233));
                            ui.painter().text(ico_r.center(), egui::Align2::CENTER_CENTER, "i", egui::FontId::proportional(12.5), egui::Color32::from_rgb(15, 18, 25));
                            ui.add_space(8.0);
                            ui.vertical(|ui| {
                                ui.label(egui::RichText::new(t("Before Injecting", "Lưu ý trước khi inject")).size(13.0).strong().color(egui::Color32::from_rgb(56, 189, 248)));
                                ui.add_space(2.0);
                                ui.label(
                                    egui::RichText::new(t(
                                        "NoLineLimit automatically detects and restarts TradingView into Debug Mode whenever needed, even if you close and reopen TradingView later. Minimize to the tray and forget it.",
                                        "NoLineLimit tự động phát hiện và khởi động lại TradingView sang chế độ Debug khi cần, kể cả khi bạn tắt rồi mở lại TradingView. Chỉ cần mở 1 lần và thu nhỏ xuống khay hệ thống."
                                    ))
                                    .size(11.5)
                                    .color(egui::Color32::from_rgb(176, 185, 202)),
                                );
                            });
                        });
                    });

                ui.add_space(12.0);

                let avail_w = ui.available_width();
                let (btn_text, btn_fill, btn_fg) = if is_launching {
                    (
                        t("Starting TradingView...", "Đang khởi động TradingView..."),
                        egui::Color32::from_rgb(30, 41, 59),
                        egui::Color32::from_rgb(148, 163, 184),
                    )
                } else if cdp_ok {
                    (
                        t("Restart TradingView", "Khởi động lại TradingView"),
                        egui::Color32::from_rgb(26, 31, 43),
                        egui::Color32::from_rgb(226, 232, 240),
                    )
                } else {
                    (
                        t("Open TradingView", "Mở TradingView"),
                        egui::Color32::from_rgb(41, 98, 255),
                        egui::Color32::WHITE,
                    )
                };
                let smart_btn = egui::Button::new(
                    egui::RichText::new(btn_text).size(13.0).color(btn_fg).strong(),
                )
                .fill(btn_fill)
                .rounding(9.0)
                .min_size(egui::vec2(avail_w, 38.0));
                if ui.add_enabled(!is_launching, smart_btn).clicked() {
                    let need_restart = cdp_ok || is_tradingview_process_running();
                    spawn_launch_tradingview(
                        Arc::clone(&self.shared),
                        cfg.cdp_port,
                        need_restart,
                        if need_restart { "Restarted" } else { "Launched" },
                    );
                }

                ui.add_space(12.0);

                egui::Frame::none()
                    .fill(egui::Color32::from_rgb(22, 27, 38))
                    .stroke(egui::Stroke::new(1.0_f32, egui::Color32::from_rgb(38, 46, 64)))
                    .rounding(11.0)
                    .inner_margin(14.0)
                    .show(ui, |ui| {
                        ui.label(egui::RichText::new(t("Settings", "Cài đặt")).size(12.5).strong().color(egui::Color32::from_rgb(226, 232, 240)));
                        ui.add_space(8.0);
                        if ui.checkbox(&mut cfg.auto_inject, t("Auto-inject whenever TradingView opens", "Tự động inject mỗi khi bật TradingView")).changed() {
                            cfg_changed = true;
                        }
                        ui.add_space(5.0);
                        if ui.checkbox(&mut cfg.auto_launch_tv, t("Auto-launch TradingView in Debug Mode on startup", "Tự mở TradingView chế độ Debug khi bật app")).changed() {
                            cfg_changed = true;
                        }
                        ui.add_space(5.0);
                        if ui.checkbox(&mut cfg.auto_start_os, t("Start NoLineLimit automatically with OS", "Tự khởi động NoLineLimit cùng hệ điều hành")).changed() {
                            let res = set_os_autostart(cfg.auto_start_os);
                            if let Ok(mut st) = self.shared.lock() {
                                match res {
                                    Ok(()) => st.push_log(if cfg.auto_start_os { "OS autostart enabled" } else { "OS autostart disabled" }),
                                    Err(e) => st.push_log(format!("Autostart error: {e}")),
                                }
                            }
                            cfg_changed = true;
                        }
                        ui.add_space(10.0);
                        ui.separator();
                        ui.add_space(8.0);
                        ui.horizontal(|ui| {
                            ui.label(egui::RichText::new(t("CDP Debug Port", "Cổng Debug CDP")).color(egui::Color32::from_rgb(203, 213, 225)));
                            ui.with_layout(egui::Layout::right_to_left(egui::Align::Center), |ui| {
                                let resp = ui.add(egui::TextEdit::singleline(&mut self.port_buf).desired_width(64.0));
                                if resp.changed() {
                                    if let Ok(p) = self.port_buf.trim().parse::<u16>() {
                                        if p > 0 {
                                            cfg.cdp_port = p;
                                            cfg_changed = true;
                                        }
                                    }
                                }
                            });
                        });
                        ui.add_space(6.0);
                        ui.horizontal(|ui| {
                            ui.label(egui::RichText::new(t("TradingView Path", "Đường dẫn TradingView")).color(egui::Color32::from_rgb(203, 213, 225)));
                            ui.with_layout(egui::Layout::right_to_left(egui::Align::Center), |ui| {
                                let browse_btn = egui::Button::new(
                                    egui::RichText::new(t("Browse...", "Chọn...")).size(11.5).color(egui::Color32::from_rgb(226, 232, 240)),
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
                                        .hint_text(t("Auto-detect", "Tự động tìm")),
                                );
                                if resp.changed() {
                                    cfg.custom_tv_path = self.tv_path_buf.trim().to_string();
                                    cfg_changed = true;
                                }
                            });
                        });
                    });

                ui.add_space(10.0);

                egui::Frame::none()
                    .fill(egui::Color32::from_rgb(22, 27, 38))
                    .stroke(egui::Stroke::new(1.0_f32, egui::Color32::from_rgb(38, 46, 64)))
                    .rounding(11.0)
                    .inner_margin(12.0)
                    .show(ui, |ui| {
                        ui.horizontal(|ui| {
                            ui.label(egui::RichText::new(t("Activity", "Nhật ký")).size(12.0).strong().color(egui::Color32::from_rgb(226, 232, 240)));
                            ui.with_layout(egui::Layout::right_to_left(egui::Align::Center), |ui| {
                                let is_copied = self.copied_until.map_or(false, |until| std::time::Instant::now() < until);
                                let copy_label = if is_copied {
                                    t("Copied!", "Đã sao chép!")
                                } else {
                                    t("Copy Log", "Sao chép nhật ký")
                                };
                                let copy_btn = egui::Button::new(
                                    egui::RichText::new(copy_label)
                                        .size(11.0)
                                        .color(if is_copied { egui::Color32::from_rgb(74, 222, 128) } else { egui::Color32::from_rgb(148, 163, 184) }),
                                )
                                .fill(egui::Color32::from_rgb(28, 34, 48))
                                .rounding(6.0);
                                if ui.add(copy_btn).clicked() {
                                    ctx.copy_text(logs.join("\n"));
                                    self.copied_until = Some(std::time::Instant::now() + Duration::from_millis(1500));
                                    ctx.request_repaint_after(Duration::from_millis(1550));
                                }
                            });
                        });
                        ui.add_space(6.0);
                        egui::Frame::none()
                            .fill(egui::Color32::from_rgb(14, 17, 24))
                            .rounding(8.0)
                            .inner_margin(9.0)
                            .show(ui, |ui| {
                                egui::ScrollArea::vertical().max_height(82.0).auto_shrink([false, true]).stick_to_bottom(true).show(ui, |ui| {
                                    ui.set_max_width(ui.available_width());
                                    if logs.is_empty() {
                                        ui.label(egui::RichText::new(t("Waiting for TradingView...", "Đang chờ kết nối TradingView...")).size(11.5).color(egui::Color32::from_rgb(134, 137, 147)));
                                    } else {
                                        for line in &logs {
                                            ui.horizontal(|ui| {
                                                let (dr, _) = ui.allocate_exact_size(egui::vec2(6.0, 12.0), egui::Sense::hover());
                                                ui.painter().circle_filled(dr.center(), 2.3, egui::Color32::from_rgb(59, 130, 246));
                                                ui.add(egui::Label::new(egui::RichText::new(line).size(11.5).color(egui::Color32::from_rgb(176, 185, 202))).truncate()).on_hover_text(line);
                                            });
                                        }
                                    }
                                });
                            });
                    });
            });

        if self.show_changelog {
            let mut open = true;
            egui::Window::new(t("Release Notes & Updates", "Nhật ký thay đổi & Cập nhật"))
                .open(&mut open)
                .collapsible(false)
                .resizable(false)
                .anchor(egui::Align2::CENTER_CENTER, egui::vec2(0.0, 0.0))
                .fixed_size(egui::vec2(400.0, 390.0))
                .frame(
                    egui::Frame::window(&ctx.style())
                        .fill(egui::Color32::from_rgb(20, 24, 34))
                        .stroke(egui::Stroke::new(1.0_f32, egui::Color32::from_rgb(46, 56, 78)))
                        .rounding(12.0)
                        .inner_margin(16.0),
                )
                .show(ctx, |ui| {
                    ui.horizontal(|ui| {
                        let ver_txt = upd_info.as_ref().map(|u| u.tag_name.as_str()).unwrap_or(concat!("v", env!("CARGO_PKG_VERSION")));
                        ui.label(egui::RichText::new(format!("NoLineLimit {ver_txt}")).size(15.0).strong().color(egui::Color32::from_rgb(241, 245, 249)));
                        if let Some(ref info) = upd_info {
                            if !info.published_at.is_empty() {
                                ui.label(egui::RichText::new(format!("· {}", info.published_at)).size(11.5).color(egui::Color32::from_rgb(148, 163, 184)));
                            }
                            ui.with_layout(egui::Layout::right_to_left(egui::Align::Center), |ui| {
                                let (badge, col) = if info.update_available {
                                    (t("Update available", "Có bản mới"), egui::Color32::from_rgb(59, 130, 246))
                                } else {
                                    (t("Up to date", "Mới nhất"), egui::Color32::from_rgb(16, 185, 129))
                                };
                                ui.label(egui::RichText::new(badge).size(11.5).strong().color(col));
                            });
                        }
                    });
                    ui.add_space(8.0);
                    ui.separator();
                    ui.add_space(8.0);

                    egui::ScrollArea::vertical().max_height(260.0).auto_shrink([false, false]).show(ui, |ui| {
                        if upd_checking {
                            ui.label(egui::RichText::new(t("Checking GitHub Releases...", "Đang kiểm tra bản cập nhật...")).color(egui::Color32::from_rgb(148, 163, 184)));
                        } else if let Some(ref err) = upd_err {
                            ui.label(egui::RichText::new(err).color(egui::Color32::from_rgb(248, 113, 113)));
                        } else if let Some(ref info) = upd_info {
                            let text = if info.body.trim().is_empty() {
                                t("No release notes provided.", "Không có ghi chú phát hành.")
                            } else {
                                info.body.as_str()
                            };
                            ui.label(egui::RichText::new(text).size(12.0).color(egui::Color32::from_rgb(203, 213, 225)));
                        } else {
                            ui.label(egui::RichText::new(t("Click 'Check again' to load release notes.", "Bấm 'Kiểm tra lại' để tải nhật ký thay đổi.")).color(egui::Color32::from_rgb(148, 163, 184)));
                        }
                    });

                    ui.add_space(10.0);
                    ui.horizontal(|ui| {
                        let chk_btn = egui::Button::new(egui::RichText::new(t("Check again", "Kiểm tra lại")).size(12.0))
                            .fill(egui::Color32::from_rgb(30, 36, 51))
                            .rounding(8.0);
                        if ui.add_enabled(!upd_checking && !upd_downloading, chk_btn).clicked() {
                            spawn_check_updates(Arc::clone(&self.shared), true);
                        }
                        ui.with_layout(egui::Layout::right_to_left(egui::Align::Center), |ui| {
                            if let Some(ref info) = upd_info {
                                if info.update_available && !info.asset_url.is_empty() {
                                    let upd_btn = egui::Button::new(
                                        egui::RichText::new(if upd_downloading { t("Updating...", "Đang tải...") } else { t("Update & Restart", "Cập nhật & Khởi động lại") })
                                            .size(12.0)
                                            .color(egui::Color32::WHITE)
                                            .strong(),
                                    )
                                    .fill(egui::Color32::from_rgb(41, 98, 255))
                                    .rounding(8.0);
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

#[cfg(target_os = "windows")]
struct SingleInstanceGuard(isize);

#[cfg(target_os = "windows")]
impl Drop for SingleInstanceGuard {
    fn drop(&mut self) {
        #[link(name = "kernel32")]
        extern "system" {
            fn CloseHandle(hObject: isize) -> i32;
        }
        if self.0 != 0 {
            unsafe { CloseHandle(self.0); }
        }
    }
}

#[cfg(target_os = "windows")]
fn acquire_single_instance(restore_if_exists: bool) -> Option<SingleInstanceGuard> {
    #[link(name = "kernel32")]
    extern "system" {
        fn CreateMutexW(lpMutexAttributes: *mut std::ffi::c_void, bInitialOwner: i32, lpName: *const u16) -> isize;
        fn GetLastError() -> u32;
        fn CloseHandle(hObject: isize) -> i32;
    }
    #[link(name = "user32")]
    extern "system" {
        fn FindWindowW(lpClassName: *const u16, lpWindowName: *const u16) -> isize;
        fn ShowWindow(hWnd: isize, nCmdShow: i32) -> i32;
        fn SetForegroundWindow(hWnd: isize) -> i32;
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
                let title: Vec<u16> = "NoLineLimit\0".encode_utf16().collect();
                let hwnd = FindWindowW(std::ptr::null(), title.as_ptr());
                if hwnd != 0 {
                    ShowWindow(hwnd, 5);
                    ShowWindow(hwnd, 9);
                    SetForegroundWindow(hwnd);
                }
            }
            return None;
        }
        Some(SingleInstanceGuard(handle))
    }
}

#[cfg(not(target_os = "windows"))]
struct SingleInstanceGuard;

#[cfg(not(target_os = "windows"))]
fn acquire_single_instance(_restore_if_exists: bool) -> Option<SingleInstanceGuard> {
    let lock_path = app_data_dir().join("nolinelimit.pid");
    if let Ok(pid_str) = std::fs::read_to_string(&lock_path) {
        if let Ok(pid) = pid_str.trim().parse::<u32>() {
            if Command::new("kill").args(["-0", &pid.to_string()]).output().map(|o| o.status.success()).unwrap_or(false) {
                return None;
            }
        }
    }
    let _ = std::fs::write(&lock_path, std::process::id().to_string());
    Some(SingleInstanceGuard)
}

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
        logs: vec![format!("[{}] NoLineLimit v{} started (CDP port {})", local_hms(), env!("CARGO_PKG_VERSION"), init_port)],
        launching: false,
        update_checking: false,
        update_downloading: false,
        update_info: None,
        update_error: None,
        egui_ctx: None,
    }));
    start_cdp_watcher(Arc::clone(&shared));
    spawn_check_updates(Arc::clone(&shared), false);

    let mut viewport = egui::ViewportBuilder::default()
        .with_inner_size([464.0, 678.0])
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
        Box::new(|cc| Ok(Box::new(NoLineLimitApp::new(cc, shared)))),
    )
}
