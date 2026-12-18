use crate::config::storage_path;
use crate::launcher::{spawn_launch_tradingview, web_cdp_port};
use crate::platform::is_tradingview_process_running;
use crate::state::{LogLevel, SharedState};
use futures_util::{SinkExt, StreamExt};
use serde::Deserialize;
use serde_json::{json, Value};
use std::collections::HashSet;
use std::sync::{Arc, Mutex as StdMutex};
use std::time::Duration;
use tokio::sync::Mutex;
use tokio_tungstenite::{connect_async, tungstenite::Message};

const OVERLAY_CSS: &str = include_str!("../overlay/src/ui/styles.css");

const OVERLAY_JS: &str = include_str!("../overlay/dist/overlay.bundle.js");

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

async fn write_drawings_atomic(payload: &str) -> Result<usize, String> {
    let _guard = DISK_WRITE_LOCK.get_or_init(|| Mutex::new(())).lock().await;
    let target = storage_path();
    let tmp = target.with_extension("json.tmp");
    if let Err(e) = tokio::fs::write(&tmp, payload).await {
        return Err(format!("write tmp failed: {e}"));
    }
    if tokio::fs::rename(&tmp, &target).await.is_err() {
        tokio::fs::write(&target, payload)
            .await
            .map_err(|e| format!("fallback write failed: {e}"))?;
        let _ = tokio::fs::remove_file(&tmp).await;
    }
    Ok(payload.len())
}

fn find_pine_runner() -> Option<std::path::PathBuf> {
    let cwd = std::path::PathBuf::from("overlay").join("pine_runner.cjs");
    if cwd.exists() {
        return Some(cwd);
    }
    if let Ok(exe) = std::env::current_exe() {
        let mut dir = exe.parent();
        for _ in 0..4 {
            if let Some(d) = dir {
                let p = d.join("overlay").join("pine_runner.cjs");
                if p.exists() {
                    return Some(p);
                }
                dir = d.parent();
            }
        }
    }
    None
}

fn run_pine_local(payload: &str) -> String {
    let Some(script_path) = find_pine_runner() else {
        return json!({ "ok": false, "error": "pine_runner.cjs not found" }).to_string();
    };
    let mut cmd = crate::platform::hidden_cmd("node");
    cmd.arg(&script_path)
        .stdin(std::process::Stdio::piped())
        .stdout(std::process::Stdio::piped())
        .stderr(std::process::Stdio::piped());
    let Ok(mut child) = cmd.spawn() else {
        return json!({ "ok": false, "error": "Failed to spawn node" }).to_string();
    };
    if let Some(mut stdin) = child.stdin.take() {
        use std::io::Write;
        let _ = stdin.write_all(payload.as_bytes());
    }
    let stdout_handle = child.stdout.take().map(|mut r| {
        std::thread::spawn(move || {
            let mut buf = String::new();
            let _ = std::io::Read::read_to_string(&mut r, &mut buf);
            buf
        })
    });
    let stderr_handle = child.stderr.take().map(|mut r| {
        std::thread::spawn(move || {
            let mut buf = String::new();
            let _ = std::io::Read::read_to_string(&mut r, &mut buf);
            buf
        })
    });
    let deadline = std::time::Instant::now() + Duration::from_secs(15);
    loop {
        match child.try_wait() {
            Ok(Some(_)) => break,
            Ok(None) => {
                if std::time::Instant::now() >= deadline {
                    let _ = child.kill();
                    let _ = child.wait();
                    return json!({ "ok": false, "error": "PineTS execution timed out (15s)" }).to_string();
                }
                std::thread::sleep(Duration::from_millis(20));
            }
            Err(e) => {
                let _ = child.kill();
                return json!({ "ok": false, "error": format!("PineTS wait error: {e}") }).to_string();
            }
        }
    }
    let stdout_str = stdout_handle
        .and_then(|h| h.join().ok())
        .unwrap_or_default();
    let s = stdout_str.trim();
    if s.is_empty() {
        let err = stderr_handle
            .and_then(|h| h.join().ok())
            .unwrap_or_default();
        let err = err.trim();
        json!({ "ok": false, "error": if err.is_empty() { "Empty PineTS output" } else { err } }).to_string()
    } else if serde_json::from_str::<Value>(s).is_ok() {
        s.to_string()
    } else {
        json!({ "ok": false, "error": "Invalid JSON output from PineTS" }).to_string()
    }
}

async fn attach_and_inject(
    target: CdpTarget,
    shared: Arc<StdMutex<SharedState>>,
    active_ids: Arc<Mutex<HashSet<String>>>,
) {
    let Some(ws_url) = target.ws_url else {
        if let Ok(mut st) = shared.lock() {
            st.log(LogLevel::Warn, "CDP", format!("Skipped target without WS URL: {}", target.title));
        }
        active_ids.lock().await.remove(&target.id);
        return;
    };

    let ws_stream = match connect_async(&ws_url).await {
        Ok((stream, _)) => stream,
        Err(e) => {
            if let Ok(mut st) = shared.lock() {
                st.log(LogLevel::Error, "CDP", format!("WS connect failed ({}): {e}", target.title));
            }
            active_ids.lock().await.remove(&target.id);
            return;
        }
    };

    let (write, mut read) = ws_stream.split();
    let mut next_id: u64 = 1;

    let saved_json = {
        let _guard = DISK_WRITE_LOCK.get_or_init(|| Mutex::new(())).lock().await;
        tokio::fs::read_to_string(storage_path())
            .await
            .unwrap_or_else(|_| "{}".to_string())
    };
    let seed_json = {
        let trimmed = saved_json.trim();
        if trimmed.is_empty() {
            "{}"
        } else if serde_json::from_str::<Value>(trimmed).is_err() {
            if let Ok(mut st) = shared.lock() {
                st.log(LogLevel::Warn, "DISK", "drawings.json is invalid JSON; seeding empty object");
            }
            "{}"
        } else {
            trimmed
        }
    };
    if let Ok(mut st) = shared.lock() {
        st.log(
            LogLevel::Debug,
            "DISK",
            format!("Loaded drawings seed ({} bytes) for {}", seed_json.len(), target.title),
        );
    }
    let css_json = serde_json::to_string(OVERLAY_CSS).unwrap_or_else(|_| "\"\"".to_string());
    let bootstrap = format!(
        "window.__TV_DRAW_DISK_SEED__ = {};\nwindow.__TV_DRAW_CSS__ = {};\n{}",
        seed_json,
        css_json,
        OVERLAY_JS
    );

    let add_script_req_id = next_id + 5;
    let init_cmds = [
        json!({ "id": next_id, "method": "Page.enable" }),
        json!({ "id": next_id + 1, "method": "Runtime.enable" }),
        json!({ "id": next_id + 2, "method": "Runtime.addBinding", "params": { "name": "tvDrawBridge" } }),
        json!({ "id": next_id + 3, "method": "Runtime.addBinding", "params": { "name": "tvDrawLog" } }),
        json!({ "id": next_id + 4, "method": "Runtime.addBinding", "params": { "name": "tvDrawRunPine" } }),
        json!({
            "id": add_script_req_id,
            "method": "Page.addScriptToEvaluateOnNewDocument",
            "params": { "source": bootstrap }
        }),
    ];
    next_id += 6;
    let mut pending_doc_script_req_id: Option<u64> = Some(add_script_req_id);
    let mut doc_script_id: Option<String> = None;

    let write = Arc::new(Mutex::new(write));

    for cmd in init_cmds {
        if let Err(e) = write.lock().await.send(Message::Text(cmd.to_string())).await {
            if let Ok(mut st) = shared.lock() {
                st.log(LogLevel::Error, "CDP", format!("Init command failed ({}): {e}", target.title));
            }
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
    if let Err(e) = write.lock().await.send(Message::Text(eval_cmd.to_string())).await {
        if let Ok(mut st) = shared.lock() {
            st.log(LogLevel::Error, "CDP", format!("Runtime.evaluate failed ({}): {e}", target.title));
        }
        active_ids.lock().await.remove(&target.id);
        return;
    }

    if let Ok(mut st) = shared.lock() {
        st.connected_count += 1;
        st.log(LogLevel::Success, "CDP", format!("Injected: {} ({})", target.title, target.url));
    }

    while let Some(msg) = read.next().await {
        let txt = match msg {
            Ok(Message::Text(t)) => t,
            Ok(_) => continue,
            Err(e) => {
                if let Ok(mut st) = shared.lock() {
                    st.log(LogLevel::Debug, "CDP", format!("WS closed ({}): {e}", target.title));
                }
                break;
            }
        };
        let Ok(val) = serde_json::from_str::<Value>(&txt) else {
            continue;
        };
        if let Some(req_id) = pending_doc_script_req_id {
            if val.get("id").and_then(|v| v.as_u64()) == Some(req_id) {
                if let Some(id_str) = val.pointer("/result/identifier").and_then(|v| v.as_str()) {
                    doc_script_id = Some(id_str.to_string());
                }
                pending_doc_script_req_id = None;
            }
        }
        if val.get("method").and_then(|m| m.as_str()) == Some("Runtime.bindingCalled") {
            let params = &val["params"];
            let bname = params.get("name").and_then(|n| n.as_str());
            if bname == Some("tvDrawBridge") {
                if let Some(payload) = params.get("payload").and_then(|p| p.as_str()) {
                    match write_drawings_atomic(payload).await {
                        Ok(bytes) => {
                            if let Ok(mut st) = shared.lock() {
                                st.log(LogLevel::Debug, "DISK", format!("Saved drawings.json ({bytes} bytes)"));
                            }
                            if serde_json::from_str::<Value>(payload).is_ok() {
                                if let Some(old_id) = doc_script_id.take() {
                                    next_id += 1;
                                    let rm_cmd = json!({
                                        "id": next_id,
                                        "method": "Page.removeScriptToEvaluateOnNewDocument",
                                        "params": { "identifier": old_id }
                                    });
                                    let _ = write.lock().await.send(Message::Text(rm_cmd.to_string())).await;
                                }
                                let updated_bootstrap = format!(
                                    "window.__TV_DRAW_DISK_SEED__ = {};\nwindow.__TV_DRAW_CSS__ = {};\n{}",
                                    payload,
                                    css_json,
                                    OVERLAY_JS
                                );
                                next_id += 1;
                                let new_req_id = next_id;
                                pending_doc_script_req_id = Some(new_req_id);
                                let add_cmd = json!({
                                    "id": new_req_id,
                                    "method": "Page.addScriptToEvaluateOnNewDocument",
                                    "params": { "source": updated_bootstrap }
                                });
                                let _ = write.lock().await.send(Message::Text(add_cmd.to_string())).await;
                            }
                        }
                        Err(e) => {
                            if let Ok(mut st) = shared.lock() {
                                st.log(LogLevel::Error, "DISK", format!("Failed to save drawings.json: {e}"));
                            }
                        }
                    }
                }
            } else if bname == Some("tvDrawLog") {
                if let Some(payload) = params.get("payload").and_then(|p| p.as_str()) {
                    if let Ok(mut st) = shared.lock() {
                        st.push_overlay_log(payload);
                    }
                }
            } else if bname == Some("tvDrawRunPine") {
                if let Some(payload) = params.get("payload").and_then(|p| p.as_str()) {
                    let payload_owned = payload.to_string();
                    let w = Arc::clone(&write);
                    next_id += 1;
                    let eval_id = next_id;
                    tokio::spawn(async move {
                        let out_json = tokio::task::spawn_blocking(move || run_pine_local(&payload_owned))
                            .await
                            .unwrap_or_else(|e| json!({ "ok": false, "error": e.to_string() }).to_string());
                        let expr = format!(
                            "window.__TV_DRAW_PINE_RESOLVE__ && window.__TV_DRAW_PINE_RESOLVE__({});",
                            out_json
                        );
                        let resp_cmd = json!({
                            "id": eval_id,
                            "method": "Runtime.evaluate",
                            "params": { "expression": expr, "includeCommandLineAPI": false }
                        });
                        let _ = w.lock().await.send(Message::Text(resp_cmd.to_string())).await;
                    });
                }
            }
        }
    }

    active_ids.lock().await.remove(&target.id);
    if let Ok(mut st) = shared.lock() {
        st.connected_count = st.connected_count.saturating_sub(1);
        st.log(LogLevel::Warn, "CDP", format!("Detached: {}", target.title));
    }
}

async fn spawn_matching_targets(
    targets: Vec<CdpTarget>,
    shared: &Arc<StdMutex<SharedState>>,
    active_ids: &Arc<Mutex<HashSet<String>>>,
) {
    for t in targets {
        let mut guard = active_ids.lock().await;
        if is_tradingview_target(&t) && !guard.contains(&t.id) {
            guard.insert(t.id.clone());
            drop(guard);
            let sh = Arc::clone(shared);
            let ids = Arc::clone(active_ids);
            tokio::spawn(async move {
                attach_and_inject(t, sh, ids).await;
            });
        }
    }
}

pub fn start_cdp_watcher(shared: Arc<StdMutex<SharedState>>, start_hidden: bool) {
    std::thread::spawn(move || {
        let Ok(rt) = tokio::runtime::Builder::new_current_thread().enable_all().build() else {
            return;
        };
        rt.block_on(async move {
            let client = reqwest::Client::builder()
                .timeout(Duration::from_millis(2500))
                .build()
                .unwrap_or_else(|_| reqwest::Client::new());
            let active_ids: Arc<Mutex<HashSet<String>>> = Arc::new(Mutex::new(HashSet::new()));
            let boot_tv_allowed = shared
                .lock()
                .map(|st| st.config.auto_launch_tv_on_os_boot)
                .unwrap_or(false);
            let mut auto_launched = start_hidden && !boot_tv_allowed;
            let mut auto_restarted_for_session = false;
            let mut had_cdp_session = false;
            let mut last_connected_at: Option<std::time::Instant> = None;

            let mut idle_ticks: u32 = 0;
            let mut was_connected = false;

            loop {
                let (port, auto_inject, auto_launch_tv, is_launching) = {
                    let st = shared.lock().unwrap_or_else(|e| e.into_inner());
                    (st.config.cdp_port, st.config.auto_inject, st.config.auto_launch_tv, st.launching)
                };
                let endpoint = format!("http://127.0.0.1:{port}/json");
                let mut connected_now = false;
                let mut tv_running = was_connected;
                let should_probe = was_connected || {
                    tv_running = is_tradingview_process_running();
                    tv_running || idle_ticks.is_multiple_of(2)
                };
                idle_ticks = idle_ticks.wrapping_add(1);

                if should_probe {
                    if let Ok(resp) = client.get(&endpoint).send().await {
                        connected_now = true;
                        auto_launched = true;
                        auto_restarted_for_session = false;
                        had_cdp_session = true;
                        last_connected_at = Some(std::time::Instant::now());
                        if let Ok(mut st) = shared.lock() {
                            if !st.cdp_reachable {
                                st.cdp_reachable = true;
                                st.log(LogLevel::Success, "CDP", format!("CDP port {port} connected"));
                            }
                        }
                        if auto_inject {
                            if let Ok(targets) = resp.json::<Vec<CdpTarget>>().await {
                                spawn_matching_targets(targets, &shared, &active_ids).await;
                            }
                        }
                    }
                }
                if auto_inject && (was_connected || idle_ticks.is_multiple_of(2)) {
                    let web_endpoint = format!("http://127.0.0.1:{}/json", web_cdp_port(port));
                    if let Ok(resp) = client.get(&web_endpoint).send().await {
                        connected_now = true;
                        last_connected_at = Some(std::time::Instant::now());
                        if let Ok(mut st) = shared.lock() {
                            if !st.cdp_reachable {
                                st.cdp_reachable = true;
                                st.log(LogLevel::Success, "CDP", format!("Web CDP port {} connected", web_cdp_port(port)));
                            }
                        }
                        if let Ok(targets) = resp.json::<Vec<CdpTarget>>().await {
                            spawn_matching_targets(targets, &shared, &active_ids).await;
                        }
                    }
                }
                if !connected_now {
                    if was_connected {
                        tv_running = is_tradingview_process_running();
                    }
                    if let Ok(mut st) = shared.lock() {
                        if st.cdp_reachable {
                            st.cdp_reachable = false;
                            st.log(LogLevel::Warn, "CDP", format!("CDP port {port} disconnected"));
                        }
                    }
                    if !tv_running {
                        auto_restarted_for_session = false;
                        had_cdp_session = false;
                    }
                    let has_active_ws = !active_ids.lock().await.is_empty();
                    let recently_disconnected = last_connected_at
                        .map(|t| t.elapsed() < Duration::from_secs(20))
                        .unwrap_or(false);
                    if !is_launching
                        && auto_inject
                        && tv_running
                        && !had_cdp_session
                        && !has_active_ws
                        && !recently_disconnected
                    {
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

                was_connected = connected_now;
                tokio::time::sleep(Duration::from_secs(if connected_now { 3 } else if tv_running { 4 } else { 8 })).await;
            }
        });
    });
}
