  function closeQrShareModal() {
    qrModalOpen = false;
    onSyncStateChange = null;
    modal.style.width = "";
    modalBackdrop.style.display = "none";
    if (typeof refreshStatus === "function") refreshStatus();
  }

  function openQrShareModal() {
    closePopover();
    modalCtx = null;
    qrModalOpen = true;
    qrActiveTab = "share";
    qrDesiredMode = syncState.active ? syncState.mode : "live";
    qrDesiredScope = syncState.active ? (syncState.shareScope || "all") : "all";
    modal.style.position = "";
    modal.style.left = "";
    modal.style.top = "";
    modal.style.margin = "";
    modalBackdrop.style.display = "flex";
    onSyncStateChange = () => {
      if (qrModalOpen) renderQrShareModal();
      if (typeof refreshStatus === "function") refreshStatus();
    };
    renderQrShareModal();
    if (!syncState.active) {
      createSyncShare(qrDesiredMode, syncState.joinRole || "view", qrDesiredScope);
    }
  }

  function renderQrShareModal() {
    if (!qrModalOpen) return;
    modal.className = "tvd-modal";
    modal.style.width = "min(410px, calc(100vw - 24px))";
    modal.innerHTML = "";

    const hdr = document.createElement("div");
    hdr.className = "tvd-modal-header";
    hdr.style.cssText = "padding:14px 18px;align-items:flex-start;gap:12px;border-bottom:1px solid var(--tvd-sep);";

    const leftHdr = document.createElement("div");
    leftHdr.style.cssText = "display:flex;align-items:center;gap:11px;min-width:0;flex:1;";

    const iconBadge = document.createElement("div");
    iconBadge.style.cssText = "width:36px;height:36px;border-radius:10px;background:rgba(91,108,246,0.16);border:1px solid rgba(91,108,246,0.28);display:flex;align-items:center;justify-content:center;flex-shrink:0;color:#7b8cff;";
    iconBadge.innerHTML = `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>`;

    const titleCol = document.createElement("div");
    titleCol.style.cssText = "display:flex;flex-direction:column;gap:2px;min-width:0;";
    const titleRow = document.createElement("div");
    titleRow.style.cssText = "display:flex;align-items:center;gap:7px;flex-wrap:wrap;";
    const title = document.createElement("span");
    title.style.cssText = "font-size:14.5px;font-weight:700;color:var(--tvd-text-strong);";
    title.textContent = tr("qrShareTitle");
    const tickerBadge = document.createElement("span");
    tickerBadge.style.cssText = "font-size:10.5px;font-weight:600;padding:1px 6px;border-radius:5px;background:var(--tvd-bg-input);color:var(--tvd-text-muted);border:1px solid var(--tvd-border);max-width:130px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;";
    const activeTicker = syncState.active && syncState.ticker ? syncState.ticker : state.ticker;
    const countSource = Array.isArray(state.db[state.ticker]) && sameTicker(state.ticker, activeTicker)
      ? state.db[state.ticker]
      : state.db[activeTicker];
    const activeShapesCount = Array.isArray(countSource) ? countSource.length : getShapes().length;
    tickerBadge.textContent = `${activeTicker} · ${activeShapesCount}`;
    titleRow.appendChild(title);
    titleRow.appendChild(tickerBadge);

    const sub = document.createElement("span");
    sub.style.cssText = "font-size:11.5px;color:var(--tvd-text-muted);line-height:1.35;";
    sub.textContent = tr("qrSubtitle");

    titleCol.appendChild(titleRow);
    titleCol.appendChild(sub);
    leftHdr.appendChild(iconBadge);
    leftHdr.appendChild(titleCol);

    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "tvd-modal-close";
    closeBtn.style.cssText = "width:28px;height:28px;border-radius:50%;background:var(--tvd-bg-input);border:1px solid var(--tvd-border);color:var(--tvd-text-muted);display:inline-flex;align-items:center;justify-content:center;cursor:pointer;flex-shrink:0;";
    closeBtn.innerHTML = ICONS.close;
    closeBtn.onclick = closeQrShareModal;

    hdr.appendChild(leftHdr);
    hdr.appendChild(closeBtn);
    attachModalDrag(hdr);
    modal.appendChild(hdr);

    const body = document.createElement("div");
    body.className = "tvd-modal-body";
    body.style.cssText = "display:flex;flex-direction:column;gap:12px;padding:14px 18px;";

    const noteBox = document.createElement("div");
    noteBox.style.cssText = "display:flex;align-items:flex-start;gap:10px;padding:10px 12px;border-radius:10px;background:var(--tvd-bg-sidebar);border:1px solid var(--tvd-border);font-size:12px;line-height:1.48;color:var(--tvd-text-nav);";
    noteBox.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#6c7cff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;margin-top:1px;"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg><span>${tr("qrDescNote")}</span>`;
    body.appendChild(noteBox);

    const tabRow = document.createElement("div");
    tabRow.style.cssText = "display:flex;gap:8px;width:100%;";
    const tabDefs = [
      {
        id: "share",
        label: tr("qrTabShare"),
        icon: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><path d="M14 14h3v3h-3z"/><path d="M17 17h4v4h-4z"/></svg>`,
      },
      {
        id: "join",
        label: tr("qrTabJoin"),
        icon: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="8.5" cy="7" r="4"/><line x1="20" y1="8" x2="20" y2="14"/><line x1="23" y1="11" x2="17" y2="11"/></svg>`,
      },
    ];
    tabDefs.forEach((t) => {
      const active = qrActiveTab === t.id;
      const b = document.createElement("button");
      b.type = "button";
      b.style.cssText = `display:inline-flex;align-items:center;justify-content:center;gap:6px;padding:7px 14px;border-radius:10px;font-size:12.5px;font-weight:600;cursor:pointer;transition:all 0.14s ease;border:1px solid ${active ? "#5b6cf6" : "var(--tvd-border)"};background:${active ? "#4e5ef0" : "var(--tvd-bg-input)"};color:${active ? "#ffffff" : "var(--tvd-text-nav)"};`;
      b.innerHTML = `${t.icon}<span>${t.label}</span>`;
      b.onclick = () => {
        if (qrActiveTab === t.id) return;
        qrActiveTab = t.id;
        renderQrShareModal();
      };
      tabRow.appendChild(b);
    });
    body.appendChild(tabRow);

    if (qrActiveTab === "share") {
      const qrCard = document.createElement("div");
      qrCard.style.cssText = "display:flex;flex-direction:column;align-items:center;gap:11px;padding:16px 14px;border-radius:12px;background:var(--tvd-bg-sidebar);border:1px solid var(--tvd-border);";

      const frameOuter = document.createElement("div");
      frameOuter.style.cssText = "position:relative;padding:10px;display:inline-flex;align-items:center;justify-content:center;";
      const bracketPositions = [
        "top:0;left:0;border-top:2.5px solid #5b6cf6;border-left:2.5px solid #5b6cf6;border-top-left-radius:10px;",
        "top:0;right:0;border-top:2.5px solid #5b6cf6;border-right:2.5px solid #5b6cf6;border-top-right-radius:10px;",
        "bottom:0;left:0;border-bottom:2.5px solid #5b6cf6;border-left:2.5px solid #5b6cf6;border-bottom-left-radius:10px;",
        "bottom:0;right:0;border-bottom:2.5px solid #5b6cf6;border-right:2.5px solid #5b6cf6;border-bottom-right-radius:10px;",
      ];
      bracketPositions.forEach((posCss) => {
        const br = document.createElement("span");
        br.className = "tvd-qr-corner";
        br.style.cssText = `position:absolute;width:18px;height:18px;pointer-events:none;${posCss}`;
        frameOuter.appendChild(br);
      });

      const qrWrap = document.createElement("div");
      qrWrap.style.cssText = "position:relative;overflow:hidden;width:196px;height:196px;border-radius:12px;background:#ffffff;display:flex;align-items:center;justify-content:center;padding:8px;";
      if (syncState.url) {
        const canvas = document.createElement("canvas");
        try {
          renderQrToCanvas(canvas, syncState.url, 180);
          qrWrap.appendChild(canvas);
          const scanLine = document.createElement("div");
          scanLine.className = "tvd-qr-scan-line";
          qrWrap.appendChild(scanLine);
        } catch {
          qrWrap.textContent = syncState.url;
          qrWrap.style.cssText += "color:#131722;font-size:11px;padding:12px;word-break:break-all;";
        }
      } else {
        const spin = document.createElement("span");
        spin.style.cssText = "font-size:12px;color:#434651;text-align:center;padding:10px;";
        spin.textContent = syncState.status === "error" ? syncState.error : tr("qrGenerating");
        qrWrap.appendChild(spin);
      }
      frameOuter.appendChild(qrWrap);
      qrCard.appendChild(frameOuter);

      const hint = document.createElement("div");
      hint.style.cssText = "display:inline-flex;align-items:center;gap:6px;font-size:11.5px;color:var(--tvd-text-muted);text-align:center;";
      hint.innerHTML = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg><span>${tr("qrScanHint")}</span>`;
      qrCard.appendChild(hint);

      const statusPill = document.createElement("div");
      statusPill.style.cssText = "display:inline-flex;align-items:center;gap:7px;padding:4px 12px;border-radius:999px;font-size:12px;font-weight:600;";
      if (syncState.status === "error") {
        statusPill.style.cssText += "background:rgba(242,54,69,0.14);border:1px solid rgba(242,54,69,0.3);color:#f23645;";
        statusPill.textContent = syncState.error;
      } else if (syncState.status === "syncing") {
        statusPill.style.cssText += "background:rgba(91,108,246,0.16);border:1px solid rgba(91,108,246,0.3);color:#7b8cff;";
        statusPill.textContent = tr("qrSyncing");
      } else if (syncState.id) {
        statusPill.style.cssText += "background:rgba(8,153,129,0.14);border:1px solid rgba(8,153,129,0.28);color:#26c281;";
        const statusLabel = syncState.peerConnected
          ? `${tr("qrSyncedVer")} (v${syncState.version}) · ${syncState.id}`
          : `${tr("qrReady")} · ${syncState.id}`;
        statusPill.innerHTML = `<span style="width:6px;height:6px;border-radius:50%;background:#26c281;"></span><span>${statusLabel}</span>`;
        const copyIdBtn = document.createElement("button");
        copyIdBtn.type = "button";
        copyIdBtn.title = tr("qrCopyLink");
        copyIdBtn.style.cssText = "display:inline-flex;align-items:center;justify-content:center;background:transparent;border:none;color:inherit;cursor:pointer;padding:0 2px;opacity:0.85;";
        copyIdBtn.innerHTML = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`;
        copyIdBtn.onclick = async () => {
          try {
            await navigator.clipboard.writeText(syncState.id);
          } catch {}
        };
        statusPill.appendChild(copyIdBtn);
      }
      qrCard.appendChild(statusPill);

      const peers = Array.isArray(syncState.peers) ? syncState.peers : [];
      if (syncState.active && syncState.mode === "live") {
        const secBox = document.createElement("div");
        secBox.style.cssText = "display:flex;flex-direction:column;gap:8px;width:100%;padding-top:8px;border-top:1px solid var(--tvd-border);";

        if (syncState.myRole === "host" && syncState.hostToken) {
          const ctrlRow = document.createElement("div");
          ctrlRow.style.cssText = "display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:11.5px;color:var(--tvd-text-muted);";

          const joinRoleBtn = document.createElement("button");
          joinRoleBtn.type = "button";
          joinRoleBtn.className = "tvd-btn-sec";
          joinRoleBtn.style.cssText = "height:26px;padding:0 9px;font-size:11px;border-radius:7px;";
          const isJoinEdit = syncState.joinRole === "edit";
          joinRoleBtn.textContent = `${tr("qrDefaultJoinRole")}: ${isJoinEdit ? tr("qrRoleEdit") : tr("qrRoleView")}`;
          joinRoleBtn.onclick = () => {
            manageSyncRoom({ action: "setJoinRole", joinRole: isJoinEdit ? "view" : "edit" });
          };

          const lockBtn = document.createElement("button");
          lockBtn.type = "button";
          lockBtn.className = "tvd-btn-sec";
          lockBtn.style.cssText = `height:26px;padding:0 9px;font-size:11px;border-radius:7px;${syncState.locked ? "color:#ff9800;border-color:rgba(255,152,0,0.45);background:rgba(255,152,0,0.1);" : ""}`;
          lockBtn.textContent = syncState.locked ? tr("qrRoomLocked") : tr("qrRoomOpen");
          lockBtn.onclick = () => {
            manageSyncRoom({ action: "setLocked", locked: !syncState.locked });
          };

          ctrlRow.appendChild(joinRoleBtn);
          ctrlRow.appendChild(lockBtn);
          secBox.appendChild(ctrlRow);
        } else {
          const roleInfo = document.createElement("div");
          roleInfo.style.cssText = "display:flex;align-items:center;justify-content:center;font-size:11.5px;font-weight:600;";
          const canEdit = syncState.myRole === "edit";
          roleInfo.style.color = canEdit ? "#26c281" : "#ff9800";
          roleInfo.textContent = `${tr("qrYourRole")}: ${canEdit ? tr("qrRoleEdit") : tr("qrRoleView")}`;
          secBox.appendChild(roleInfo);
        }

        if (peers.length > 0) {
          const listWrap = document.createElement("div");
          listWrap.style.cssText = "display:flex;flex-direction:column;gap:5px;max-height:110px;overflow-y:auto;";
          peers.forEach((p) => {
            const row = document.createElement("div");
            row.style.cssText = "display:flex;align-items:center;justify-content:space-between;gap:6px;padding:4px 8px;border-radius:8px;background:var(--tvd-bg-input);border:1px solid var(--tvd-border);font-size:11px;";

            const leftP = document.createElement("span");
            leftP.style.cssText = "overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--tvd-text-strong);";
            leftP.textContent = `${p.label || "Device"}${p.isSelf ? ` (${tr("qrYouTag")})` : ""}`;

            const rightP = document.createElement("div");
            rightP.style.cssText = "display:flex;align-items:center;gap:4px;flex-shrink:0;";

            const roleTag = document.createElement("span");
            const rLabel = p.role === "host" ? tr("qrRoleHost") : p.role === "edit" ? tr("qrRoleEdit") : tr("qrRoleView");
            const rCol = p.role === "host" ? "#7b8cff" : p.role === "edit" ? "#26c281" : "#9598a1";
            roleTag.style.cssText = `font-size:10.5px;font-weight:600;color:${rCol};padding:1px 5px;border-radius:5px;background:rgba(255,255,255,0.04);`;
            roleTag.textContent = rLabel;
            rightP.appendChild(roleTag);

            if (syncState.myRole === "host" && syncState.hostToken && !p.isSelf && p.cid) {
              const toggleBtn = document.createElement("button");
              toggleBtn.type = "button";
              toggleBtn.className = "tvd-btn-sec";
              toggleBtn.style.cssText = "height:20px;padding:0 6px;font-size:10px;border-radius:5px;";
              toggleBtn.textContent = p.role === "edit" ? tr("qrRoleView") : tr("qrRoleEdit");
              toggleBtn.onclick = () => {
                manageSyncRoom({ action: "setPeerRole", targetCid: p.cid, role: p.role === "edit" ? "view" : "edit" });
              };
              const kickBtn = document.createElement("button");
              kickBtn.type = "button";
              kickBtn.className = "tvd-btn-sec";
              kickBtn.style.cssText = "height:20px;padding:0 6px;font-size:10px;border-radius:5px;color:#f23645;border-color:rgba(242,54,69,0.35);";
              kickBtn.textContent = tr("qrKickBtn");
              kickBtn.onclick = () => {
                manageSyncRoom({ action: "kick", targetCid: p.cid });
              };
              rightP.appendChild(toggleBtn);
              rightP.appendChild(kickBtn);
            }

            row.appendChild(leftP);
            row.appendChild(rightP);
            listWrap.appendChild(row);
          });
          secBox.appendChild(listWrap);
        }
        qrCard.appendChild(secBox);
      }

      if (syncState.active && syncState.mode === "live" && syncState.ticker && !sameTicker(state.ticker, syncState.ticker)) {
        const awayBar = document.createElement("div");
        awayBar.style.cssText = "display:flex;align-items:center;justify-content:space-between;gap:8px;width:100%;padding:7px 10px;border-radius:8px;background:rgba(8,153,129,0.12);border:1px solid rgba(8,153,129,0.28);font-size:11.5px;color:#26c281;";
        const awayTxt = document.createElement("span");
        awayTxt.style.cssText = "overflow:hidden;text-overflow:ellipsis;white-space:nowrap;";
        awayTxt.textContent = tr("qrAwayNotice").replace("{ticker}", syncState.ticker);
        const backBtn = document.createElement("button");
        backBtn.type = "button";
        backBtn.className = "tvd-btn-sec";
        backBtn.style.cssText = "height:24px;padding:0 9px;font-size:11px;border-radius:6px;color:#26c281;border-color:rgba(8,153,129,0.45);flex-shrink:0;";
        backBtn.textContent = `↩ ${syncState.ticker}`;
        backBtn.onclick = () => {
          if (typeof backToSyncChart === "function") backToSyncChart();
          closeQrShareModal();
        };
        awayBar.appendChild(awayTxt);
        awayBar.appendChild(backBtn);
        qrCard.appendChild(awayBar);
      }

      body.appendChild(qrCard);

      const modeBox = document.createElement("div");
      modeBox.style.cssText = "display:flex;flex-direction:column;gap:7px;";
      const modeRow = document.createElement("div");
      modeRow.style.cssText = "display:flex;gap:8px;";
      [
        {
          id: "live",
          label: tr("qrModeLive"),
          icon: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/></svg>`,
        },
        {
          id: "snapshot",
          label: tr("qrModeSnapshot"),
          icon: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>`,
        },
      ].forEach((m) => {
        const active = qrDesiredMode === m.id;
        const b = document.createElement("button");
        b.type = "button";
        b.style.cssText = `flex:1;display:inline-flex;align-items:center;justify-content:center;gap:6px;padding:7px 10px;border-radius:10px;font-size:12px;font-weight:600;cursor:pointer;transition:all 0.14s ease;border:1px solid ${active ? "rgba(91,108,246,0.55)" : "var(--tvd-border)"};background:${active ? "rgba(91,108,246,0.16)" : "var(--tvd-bg-input)"};color:${active ? "#9aa6ff" : "var(--tvd-text-nav)"};`;
        b.innerHTML = `${m.icon}<span>${m.label}</span>`;
        b.onclick = () => {
          if (qrDesiredMode === m.id && syncState.active && sameTicker(syncState.ticker, state.ticker)) return;
          qrDesiredMode = m.id;
          createSyncShare(qrDesiredMode, syncState.joinRole || "view", qrDesiredScope);
        };
        modeRow.appendChild(b);
      });
      const modeDesc = document.createElement("div");
      modeDesc.style.cssText = "display:flex;align-items:center;justify-content:center;gap:5px;font-size:11.5px;color:var(--tvd-text-muted);text-align:center;";
      modeDesc.innerHTML = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg><span>${qrDesiredMode === "live" ? tr("qrModeLiveDesc") : tr("qrModeSnapDesc")}</span>`;
      modeBox.appendChild(modeRow);
      modeBox.appendChild(modeDesc);
      body.appendChild(modeBox);

      if (!syncState.active || syncState.myRole === "host") {
        const scopeBox = document.createElement("div");
        scopeBox.style.cssText = "display:flex;flex-direction:column;gap:6px;";
        const scopeRow = document.createElement("div");
        scopeRow.style.cssText = "display:flex;gap:8px;";
        [
          { id: "all", label: tr("qrScopeAll") },
          { id: "session", label: tr("qrScopeSession") },
        ].forEach((sc) => {
          const active = qrDesiredScope === sc.id;
          const b = document.createElement("button");
          b.type = "button";
          b.style.cssText = `flex:1;padding:6px 10px;border-radius:10px;font-size:12px;font-weight:600;cursor:pointer;transition:all 0.14s ease;border:1px solid ${active ? "rgba(8,153,129,0.55)" : "var(--tvd-border)"};background:${active ? "rgba(8,153,129,0.14)" : "var(--tvd-bg-input)"};color:${active ? "#26c281" : "var(--tvd-text-nav)"};`;
          b.textContent = sc.label;
          b.onclick = () => {
            if (qrDesiredScope === sc.id && syncState.active && sameTicker(syncState.ticker, state.ticker)) return;
            qrDesiredScope = sc.id;
            createSyncShare(qrDesiredMode, syncState.joinRole || "view", qrDesiredScope);
          };
          scopeRow.appendChild(b);
        });
        const scopeDesc = document.createElement("div");
        scopeDesc.style.cssText = "font-size:11.5px;color:var(--tvd-text-muted);text-align:center;";
        scopeDesc.textContent = qrDesiredScope === "session" ? tr("qrScopeSessionDesc") : tr("qrScopeAllDesc");
        scopeBox.appendChild(scopeRow);
        scopeBox.appendChild(scopeDesc);
        body.appendChild(scopeBox);
      }

      if (syncState.url) {
        const actRow = document.createElement("div");
        actRow.style.cssText = "display:flex;gap:8px;width:100%;";
        const copyBtn = document.createElement("button");
        copyBtn.type = "button";
        copyBtn.className = "tvd-btn-sec";
        copyBtn.style.cssText = "flex:1;display:inline-flex;align-items:center;justify-content:center;gap:6px;";
        const copyLabel = `<span>${tr("qrCopyLink")}</span>`;
        copyBtn.innerHTML = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>${copyLabel}`;
        copyBtn.onclick = async () => {
          try {
            await navigator.clipboard.writeText(syncState.url);
            copyBtn.textContent = tr("qrCopied");
            setTimeout(() => {
              if (qrModalOpen) renderQrShareModal();
            }, 1200);
          } catch {}
        };
        const newBtn = document.createElement("button");
        newBtn.type = "button";
        newBtn.className = "tvd-btn-sec";
        newBtn.style.cssText = "flex:1;display:inline-flex;align-items:center;justify-content:center;gap:6px;";
        newBtn.innerHTML = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg><span>${tr("qrNewRoom")}</span>`;
        newBtn.onclick = () => createSyncShare(qrDesiredMode, syncState.joinRole || "view", qrDesiredScope);
        actRow.appendChild(copyBtn);
        actRow.appendChild(newBtn);
        body.appendChild(actRow);
      }
    } else {
      const nickRow = document.createElement("div");
      nickRow.style.cssText = "display:flex;flex-direction:column;gap:4px;width:100%;";
      const nickLbl = document.createElement("span");
      nickLbl.style.cssText = "font-size:11.5px;color:var(--tvd-text-muted);font-weight:600;";
      nickLbl.textContent = tr("qrNickLabel");
      const nickInp = document.createElement("input");
      nickInp.type = "text";
      nickInp.className = "tvd-input";
      nickInp.style.cssText = "width:100%;height:34px;font-size:12.5px;border-radius:9px;";
      nickInp.placeholder = tr("qrNickPlaceholder");
      nickInp.value = typeof getSyncNickname === "function" ? getSyncNickname() : "";
      nickInp.onchange = () => {
        if (typeof setSyncNickname === "function") setSyncNickname(nickInp.value);
      };
      nickRow.appendChild(nickLbl);
      nickRow.appendChild(nickInp);
      body.appendChild(nickRow);

      const joinDesc = document.createElement("div");
      joinDesc.style.cssText = "font-size:12px;line-height:1.48;color:var(--tvd-text-muted);";
      joinDesc.textContent = tr("qrJoinDesc");
      body.appendChild(joinDesc);

      const joinInp = document.createElement("input");
      joinInp.type = "text";
      joinInp.className = "tvd-input";
      joinInp.style.cssText = "width:100%;height:36px;font-size:13px;";
      joinInp.placeholder = tr("qrJoinPlaceholder");
      body.appendChild(joinInp);

      const joinBtn = document.createElement("button");
      joinBtn.type = "button";
      joinBtn.className = "tvd-btn-pri";
      joinBtn.style.cssText = "width:100%;height:36px;";
      joinBtn.textContent = tr("qrJoinBtn");
      joinBtn.onclick = async () => {
        if (typeof setSyncNickname === "function") setSyncNickname(nickInp.value);
        if (!joinInp.value.trim()) return;
        const res = await joinSyncRoom(joinInp.value.trim());
        if (res) {
          qrActiveTab = "share";
          renderQrShareModal();
        }
      };
      body.appendChild(joinBtn);

      if (syncState.status === "error") {
        const err = document.createElement("div");
        err.style.cssText = "font-size:12px;color:#f23645;text-align:center;";
        err.textContent = syncState.error;
        body.appendChild(err);
      }
    }

    modal.appendChild(body);

    const ftr = document.createElement("div");
    ftr.className = "tvd-modal-footer";
    ftr.style.cssText = "justify-content:space-between;padding:12px 18px;";
    const bothSyncing = !!(syncState.active && syncState.mode === "live" && syncState.peerConnected);
    const stopBtn = document.createElement("button");
    stopBtn.type = "button";
    stopBtn.className = "tvd-btn-sec";
    stopBtn.style.cssText = "display:inline-flex;align-items:center;gap:6px;border-radius:10px;color:#f23645;border-color:rgba(242,54,69,0.4);background:rgba(242,54,69,0.08);";
    stopBtn.innerHTML = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="10" y1="15" x2="10" y2="9"/><line x1="14" y1="15" x2="14" y2="9"/></svg><span>${tr("qrStopSync")}</span>`;
    stopBtn.style.visibility = bothSyncing ? "visible" : "hidden";
    stopBtn.onclick = () => {
      stopSyncShare();
      closeQrShareModal();
    };
    const doneBtn = document.createElement("button");
    doneBtn.type = "button";
    doneBtn.className = "tvd-btn-pri";
    doneBtn.style.cssText = "border-radius:10px;padding:7px 18px;";
    doneBtn.textContent = tr("qrDone");
    doneBtn.onclick = closeQrShareModal;
    ftr.appendChild(stopBtn);
    ftr.appendChild(doneBtn);
    modal.appendChild(ftr);
  }

  let objectTreeOpen = false;

