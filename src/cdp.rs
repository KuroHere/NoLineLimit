use crate::launcher::{is_tradingview_process_running, spawn_launch_tradingview, web_cdp_port};
use crate::state::{storage_path, SharedState};
use futures_util::{SinkExt, StreamExt};
use serde::Deserialize;
use serde_json::{json, Value};
use std::collections::HashSet;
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
    include_str!("../assets/core/qr.js"),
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
pub struct CdpTarget {
    pub id: String,
    #[serde(default)]
    pub title: String,
    #[serde(default)]
    pub url: String,
    #[serde(rename = "type", default)]
    pub target_type: String,
    #[serde(rename = "webSocketDebuggerUrl")]
    pub ws_url: Option<String>,
}

pub fn is_tradingview_target(t: &CdpTarget) -> bool {
    if t.target_type != "page" && t.target_type != "webview" {
        return false;
    }
    let u = t.url.to_lowercase();
    if !(u.starts_with("http://") || u.starts_with("https://")) || u.contains("splashdata") {
        return false;
    }
    u.contains("tradingview.com") || t.title.to_lowercase().contains("tradingview")
}

static DISK_WRITE_LOCK: std::sync::OnceLock<Mutex<()>> = std::sync::OnceLock::new();

async fn write_drawings_atomic(payload: &str) {
    let _guard = DISK_WRITE_LOCK.get_or_init(|| Mutex::new(())).lock().await;
    let target = storage_path();
    let tmp = target.with_extension("json.tmp");
    if tokio::fs::write(&tmp, payload).await.is_ok()
        && tokio::fs::rename(&tmp, &target).await.is_err()
    {
        let _ = tokio::fs::write(&target, payload).await;
        let _ = tokio::fs::remove_file(&tmp).await;
    }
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
    let seed_json = {
        let trimmed = saved_json.trim();
        if trimmed.is_empty() || serde_json::from_str::<Value>(trimmed).is_err() {
            "{}"
        } else {
            trimmed
        }
    };
    let bootstrap = format!(
        "window.__TV_DRAW_DISK_SEED__ = {};\n{}",
        seed_json,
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
        if write.send(Message::Text(cmd.to_string())).await.is_err() {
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
    if write.send(Message::Text(eval_cmd.to_string())).await.is_err() {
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
                    write_drawings_atomic(payload).await;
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

pub fn start_cdp_watcher(shared: Arc<StdMutex<SharedState>>, start_hidden: bool) {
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
            let boot_tv_allowed = shared
                .lock()
                .map(|st| st.config.auto_launch_tv_on_os_boot)
                .unwrap_or(false);
            let mut auto_launched = start_hidden && !boot_tv_allowed;
            let mut auto_restarted_for_session = false;
            let mut last_connected_at: Option<std::time::Instant> = None;

            let mut idle_ticks: u32 = 0;

            loop {
                let (port, auto_inject, auto_launch_tv, is_launching) = {
                    let st = shared.lock().unwrap();
                    (st.config.cdp_port, st.config.auto_inject, st.config.auto_launch_tv, st.launching)
                };
                let endpoint = format!("http://127.0.0.1:{port}/json");
                let mut connected_now = false;
                let tv_running = is_tradingview_process_running();
                let should_probe = tv_running || idle_ticks.is_multiple_of(2);
                idle_ticks = idle_ticks.wrapping_add(1);

                if should_probe {
                    if let Ok(resp) = client.get(&endpoint).send().await {
                        connected_now = true;
                        auto_launched = true;
                        auto_restarted_for_session = false;
                        last_connected_at = Some(std::time::Instant::now());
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
                    }
                }
                if auto_inject {
                    let web_endpoint = format!("http://127.0.0.1:{}/json", web_cdp_port(port));
                    if let Ok(resp) = client.get(&web_endpoint).send().await {
                        if let Ok(targets) = resp.json::<Vec<CdpTarget>>().await {
                            for t in targets {
                                let mut guard = active_ids.lock().await;
                                if is_tradingview_target(&t) && !guard.contains(&t.id) {
                                    guard.insert(t.id.clone());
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
                }
                if !connected_now {
                    if let Ok(mut st) = shared.lock() {
                        if st.cdp_reachable {
                            st.cdp_reachable = false;
                            st.push_log(format!("CDP port {port} disconnected"));
                        }
                    }
                    if !tv_running {
                        auto_restarted_for_session = false;
                    }
                    let recently_disconnected = last_connected_at
                        .map(|t| t.elapsed() < Duration::from_secs(12))
                        .unwrap_or(false);
                    if !is_launching && auto_inject && tv_running && !recently_disconnected {
                        if !auto_restarted_for_session {
                            auto_restarted_for_session = true;
                            auto_launched = true;
                            spawn_launch_tradingview(Arc::clone(&shared), port, true, "Auto-restarted");
                        }
                    } else if !is_launching && auto_launch_tv && !auto_launched && !tv_running {
                        auto_launched = true;
                        auto_restarted_for_session = true;
                        spawn_launch_tradingview(Arc::clone(&shared), port, false, "Auto-launched");
                    }
                }

                tokio::time::sleep(Duration::from_secs(if connected_now { 3 } else if tv_running { 4 } else { 8 })).await;
            }
        });
    });
}
