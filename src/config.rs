use crate::platform::set_os_autostart;
use serde::{Deserialize, Serialize};
use std::path::PathBuf;

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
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
