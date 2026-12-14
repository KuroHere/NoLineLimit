  const REPLAY_SPEEDS = [
    { label: "0.5x", ms: 1000 },
    { label: "1x", ms: 500 },
    { label: "2x", ms: 250 },
    { label: "4x", ms: 120 },
    { label: "8x", ms: 60 },
  ];

  const replayBar = document.createElement("div");
  replayBar.id = "tv-draw-replaybar";
  replayBar.className = "tvd-bar";
  replayBar.style.display = "none";
  replayBar.style.left = uiSaved.replayLeft || "50%";
  replayBar.style.top = uiSaved.replayTop || "calc(100% - 110px)";
  if (!uiSaved.replayLeft) replayBar.style.transform = "translateX(-50%)";

  const replayDrag = document.createElement("div");
  replayDrag.className = "tvd-drag";
  replayDrag.innerHTML = ICONS.drag;
  replayBar.appendChild(replayDrag);

  const replayJumpBtn = document.createElement("button");
  replayJumpBtn.className = "tvd-btn";
  replayJumpBtn.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><line x1="20" y1="4" x2="8.12" y2="15.88"/><line x1="14.47" y1="14.48" x2="20" y2="20"/><line x1="8.12" y1="8.12" x2="12" y2="12"/></svg>`;
  replayJumpBtn.title = tr("replayJump");
  replayJumpBtn.onclick = () => startReplayPick();
  replayBar.appendChild(replayJumpBtn);

  const replayPrevBtn = document.createElement("button");
  replayPrevBtn.className = "tvd-btn";
  replayPrevBtn.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="19 20 9 12 19 4 19 20"/><line x1="5" y1="19" x2="5" y2="5"/></svg>`;
  replayPrevBtn.title = tr("replayPrev");
  replayPrevBtn.onclick = () => stepReplay(-1);
  replayBar.appendChild(replayPrevBtn);

  const replayPlayBtn = document.createElement("button");
  replayPlayBtn.className = "tvd-btn";
  replayPlayBtn.onclick = () => toggleReplayPlay();
  replayBar.appendChild(replayPlayBtn);

  const replayNextBtn = document.createElement("button");
  replayNextBtn.className = "tvd-btn";
  replayNextBtn.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="5 4 15 12 5 20 5 4"/><line x1="19" y1="5" x2="19" y2="19"/></svg>`;
  replayNextBtn.title = tr("replayNext");
  replayNextBtn.onclick = () => stepReplay(1);
  replayBar.appendChild(replayNextBtn);

  const replaySpeedBtn = document.createElement("button");
  replaySpeedBtn.className = "tvd-prop-btn";
  replaySpeedBtn.style.cssText = "font-size:11px;font-weight:600;padding:0 7px;height:22px;border-radius:4px;min-width:34px;";
  replaySpeedBtn.onclick = () => {
    state.replay.speedIdx = (state.replay.speedIdx + 1) % REPLAY_SPEEDS.length;
    if (state.replay.playing) {
      pauseReplay();
      playReplay();
    }
    refreshReplayBar();
  };
  replayBar.appendChild(replaySpeedBtn);

  const replayIndiBtn = document.createElement("button");
  replayIndiBtn.className = "tvd-prop-btn";
  replayIndiBtn.style.cssText = "font-size:11px;font-weight:600;padding:0 7px;height:22px;border-radius:4px;";
  replayIndiBtn.textContent = tr("replayIndiBadge");
  replayIndiBtn.title = tr("replayHideIndi");
  replayIndiBtn.onclick = () => {
    state.replay.hideIndicators = !state.replay.hideIndicators;
    refreshReplayBar();
  };
  replayBar.appendChild(replayIndiBtn);

  const replayInfo = document.createElement("span");
  replayInfo.style.cssText = "font-size:11px;color:#b2b5be;padding:0 6px;white-space:nowrap;font-variant-numeric:tabular-nums;";
  replayBar.appendChild(replayInfo);

  const replayCloseBtn = document.createElement("button");
  replayCloseBtn.className = "tvd-btn danger";
  replayCloseBtn.innerHTML = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`;
  replayCloseBtn.title = tr("replayExit");
  replayCloseBtn.onclick = () => stopReplay();
  replayBar.appendChild(replayCloseBtn);

  document.body.appendChild(replayBar);
  makeDraggable(replayDrag, replayBar, "replay");

  function formatReplayTime(ts) {
    if (ts == null || !Number.isFinite(ts)) return "";
    const d = new Date(ts * 1000);
    const pad = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  function refreshReplayBar() {
    const r = state.replay;
    pillReplayBtn.classList.toggle("active", !!r.active);
    if (!r.active) {
      replayBar.style.display = "none";
      return;
    }
    replayBar.style.display = "flex";
    replayJumpBtn.classList.toggle("active", !!r.picking);
    replayPlayBtn.innerHTML = r.playing
      ? `<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>`
      : `<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><polygon points="6 4 20 12 6 20 6 4"/></svg>`;
    replayPlayBtn.title = r.playing ? tr("replayPause") : tr("replayPlay");
    replaySpeedBtn.textContent = REPLAY_SPEEDS[r.speedIdx]?.label || "1x";
    replayIndiBtn.classList.toggle("active", r.hideIndicators !== false);
    replayIndiBtn.style.textDecoration = r.hideIndicators !== false ? "none" : "line-through";
    if (r.picking) {
      replayInfo.textContent = tr("replayPickHint");
    } else if (r.cutTime != null) {
      replayInfo.textContent = formatReplayTime(r.cutTime);
    } else {
      replayInfo.textContent = "";
    }
  }

  function pauseReplay() {
    if (state.replay.timer) {
      clearInterval(state.replay.timer);
      state.replay.timer = null;
    }
    state.replay.playing = false;
  }

  function playReplay() {
    if (!state.replay.active || state.replay.cutTime == null) return;
    pauseReplay();
    state.replay.playing = true;
    const ms = REPLAY_SPEEDS[state.replay.speedIdx]?.ms || 500;
    state.replay.timer = setInterval(() => {
      if (!stepReplay(1)) {
        pauseReplay();
        refreshReplayBar();
      }
    }, ms);
    refreshReplayBar();
  }

  function toggleReplayPlay() {
    if (state.replay.picking || state.replay.cutTime == null) return;
    if (state.replay.playing) {
      pauseReplay();
      refreshReplayBar();
    } else {
      playReplay();
    }
  }

  function startReplayPick() {
    pauseReplay();
    state.replay.active = true;
    state.replay.picking = true;
    state.replay.hoverIdx = null;
    selectTool("cursor");
    refreshReplayBar();
  }

  function setReplayCut(idx) {
    const tv = tvChart();
    if (!tv) return;
    const bars = tv.series.bars();
    const firstIdx = bars.firstIndex();
    const lastIdx = bars.lastIndex();
    const clamped = Math.max(firstIdx, Math.min(lastIdx, Math.round(idx)));
    const t = timeAtIndex(tv, clamped);
    if (t == null) return;
    state.replay.active = true;
    state.replay.picking = false;
    state.replay.cutTime = t;
    state.replay.hoverIdx = null;
    refreshReplayBar();
  }

  function stepReplay(delta) {
    const tv = tvChart();
    if (!tv || state.replay.cutTime == null) return false;
    const bars = tv.series.bars();
    const firstIdx = bars.firstIndex();
    const lastIdx = bars.lastIndex();
    const curIdx = timeToBarIndex(tv, state.replay.cutTime);
    if (curIdx == null) return false;
    const next = Math.max(firstIdx, Math.min(lastIdx, curIdx + delta));
    if (next === curIdx && delta > 0 && next >= lastIdx) return false;
    const nextT = timeAtIndex(tv, next);
    if (nextT == null) return false;
    state.replay.cutTime = nextT;
    try {
      const cutX = tv.ts.indexToCoordinate(next);
      if (Number.isFinite(cutX) && (cutX > chartRect.width - 70 || cutX < 40)) {
        const curRight = tv.ts.coordinateToFloatIndex(chartRect.width);
        const curLeft = tv.ts.coordinateToFloatIndex(0);
        const span = Math.max(10, curRight - curLeft);
        if (typeof tv.c.setVisibleRange === "function") {
          const fromIdx = Math.round(next - span * 0.65);
          const toIdx = Math.round(next + span * 0.35);
          const fromT = timeAtIndex(tv, Math.max(firstIdx, fromIdx)) || timeAtIndex(tv, firstIdx);
          const toT = timeAtIndex(tv, Math.min(lastIdx, toIdx)) || timeAtIndex(tv, lastIdx);
          if (fromT && toT && toT > fromT) tv.c.setVisibleRange({ from: fromT, to: toT });
        }
      }
    } catch {}
    refreshReplayBar();
    return next < lastIdx || delta < 0;
  }

  function stopReplay() {
    pauseReplay();
    state.replay.active = false;
    state.replay.picking = false;
    state.replay.cutTime = null;
    state.replay.hoverIdx = null;
    refreshReplayBar();
  }

