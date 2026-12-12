use crate::state::{hidden_cmd, SharedState};
use std::path::PathBuf;
use std::process::Command;
use std::sync::{Arc, Mutex as StdMutex};
use std::time::Duration;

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

pub fn pick_tradingview_file() -> Option<String> {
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

#[cfg(target_os = "windows")]
fn append_err(last_err: &mut String, msg: String) {
    if msg.is_empty() {
        return;
    }
    if last_err.is_empty() {
        *last_err = msg;
    } else {
        *last_err = format!("{last_err}; {msg}");
    }
}

pub fn launch_tradingview_debug(port: u16, restart: bool, custom_tv_path: &str) -> Result<(), String> {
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
                append_err(&mut last_err, String::from_utf8_lossy(&out.stderr).trim().to_string());
            }
        }

        if let Some(ref exe) = exe_opt {
            if Command::new(exe).arg(&flag).spawn().is_ok() {
                return Ok(());
            }
            append_err(&mut last_err, format!("Direct EXE failed: {}", exe.display()));
        }

        let aumid_opt = find_tradingview_aumid().or_else(|| {
            if exe_opt.as_ref().is_some_and(|p| p.to_string_lossy().contains("WindowsApps")) {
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
                        append_err(&mut last_err, format!("InvokePackage: {err}"));
                    }
                }
            }
            match activate_msix_app(&aumid, &flag) {
                Ok(()) => return Ok(()),
                Err(e) => append_err(&mut last_err, e),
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
                    append_err(&mut last_err, String::from_utf8_lossy(&out.stderr).trim().to_string());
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

#[cfg(target_os = "windows")]
fn is_process_running_win(exe_name: &str) -> bool {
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
                if name.eq_ignore_ascii_case(exe_name) {
                    found = true;
                    break;
                }
                if Process32NextW(snap, &mut pe) == 0 {
                    break;
                }
            }
        }
        CloseHandle(snap);
        found
    }
}

pub fn is_tradingview_process_running() -> bool {
    #[cfg(target_os = "windows")]
    {
        return is_process_running_win("TradingView.exe");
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

pub fn spawn_launch_tradingview(shared: Arc<StdMutex<SharedState>>, port: u16, restart: bool, log_prefix: &'static str) {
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

#[cfg(target_os = "windows")]
fn find_default_browser_exe_win() -> Option<PathBuf> {
    let reg_keys = [
        r"HKCU\Software\Microsoft\Windows\Shell\Associations\UrlAssociations\https\UserChoiceLatest\ProgId",
        r"HKCU\Software\Microsoft\Windows\Shell\Associations\UrlAssociations\https\UserChoice",
    ];
    let mut prog_id = None;
    for key in reg_keys {
        if let Ok(out) = hidden_cmd("reg").args(["query", key, "/v", "ProgId"]).output() {
            let stdout = String::from_utf8_lossy(&out.stdout);
            if let Some(id) = stdout
                .lines()
                .find_map(|l| l.split("REG_SZ").nth(1))
                .map(str::trim)
                .filter(|s| !s.is_empty())
            {
                prog_id = Some(id.to_string());
                break;
            }
        }
    }
    let prog_id = prog_id?;
    let cmd_out = hidden_cmd("reg")
        .args(["query", &format!(r"HKCR\{prog_id}\shell\open\command"), "/ve"])
        .output()
        .ok()?;
    let cmd_str = String::from_utf8_lossy(&cmd_out.stdout);
    let raw = cmd_str.split("REG_SZ").nth(1)?.trim();
    let exe = if let Some(rest) = raw.strip_prefix('"') {
        rest.split('"').next()?
    } else {
        raw.split_whitespace().next()?
    };
    let path = PathBuf::from(exe);
    if path.exists() { Some(path) } else { None }
}

pub fn web_cdp_port(app_port: u16) -> u16 {
    app_port.wrapping_add(1)
}

pub fn spawn_open_tradingview_web(shared: Arc<StdMutex<SharedState>>, port: u16, cdp_ok: bool) {
    std::thread::spawn(move || {
        const TV_WEB_URL: &str = "https://www.tradingview.com/chart/";
        #[cfg(target_os = "windows")]
        {
            if let Some(browser_exe) = find_default_browser_exe_win() {
                let fname = browser_exe.file_name().and_then(|s| s.to_str()).unwrap_or("browser");
                let lower = fname.to_ascii_lowercase();
                let is_chromium = ["chrome.exe", "msedge.exe", "brave.exe", "vivaldi.exe", "opera.exe"].contains(&lower.as_str());
                let _ = cdp_ok;
                let mut cmd = Command::new(&browser_exe);
                if is_chromium {
                    let profile = crate::state::app_data_dir().join("web-profile");
                    cmd.arg(format!("--remote-debugging-port={}", web_cdp_port(port)));
                    cmd.arg(format!("--user-data-dir={}", profile.display()));
                    cmd.arg("--no-first-run");
                }
                cmd.arg(TV_WEB_URL);
                if cmd.spawn().is_ok() {
                    if let Ok(mut st) = shared.lock() {
                        st.push_log(format!("Opened TradingView Web in {fname}"));
                    }
                    return;
                }
            }
            let res = hidden_cmd("cmd").args(["/C", "start", "", TV_WEB_URL]).spawn();
            if let Ok(mut st) = shared.lock() {
                match res {
                    Ok(_) => st.push_log("Opened TradingView Web in default browser"),
                    Err(e) => st.push_log(format!("Failed to open browser: {e}")),
                }
            }
        }
        #[cfg(target_os = "macos")]
        {
            let res = Command::new("open").arg(TV_WEB_URL).spawn();
            if let Ok(mut st) = shared.lock() {
                match res {
                    Ok(_) => st.push_log("Opened TradingView Web in default browser"),
                    Err(e) => st.push_log(format!("Failed to open browser: {e}")),
                }
            }
        }
        #[cfg(target_os = "linux")]
        {
            let res = Command::new("xdg-open").arg(TV_WEB_URL).spawn();
            if let Ok(mut st) = shared.lock() {
                match res {
                    Ok(_) => st.push_log("Opened TradingView Web in default browser"),
                    Err(e) => st.push_log(format!("Failed to open browser: {e}")),
                }
            }
        }
    });
}
