/* PoE 2 Build Studio — Configuration, Custom Modifiers, App Options & Build Export Modal */
(function () {
  "use strict";

  const DEFAULT_APP_OPTS = {
    treeShowAscBg: true,
    treeShowGroupArt: true,
    treeShowNodePower: false,
    treeShowLabels: false,
    showBeta: false,
    carryAugments: true,
    hoverSheetPreview: true,
  };

  const PLAYER_CONDITIONS = [
    { key: "conditionFullLife", label: "Full Life" },
    { key: "conditionLowLife", label: "Low Life" },
    { key: "conditionFullEnergyShield", label: "Full Energy Shield" },
    { key: "conditionMoving", label: "Moving" },
    { key: "conditionStationary", label: "Stationary" },
    { key: "conditionHitRecently", label: "Hit Recently" },
    { key: "conditionCritRecently", label: "Crit Recently" },
    { key: "conditionKilledRecently", label: "Killed Recently" },
    { key: "conditionUsedSkillRecently", label: "Used Skill Recently" },
    { key: "conditionLeeching", label: "Leeching" },
  ];

  const ENEMY_CONDITIONS = [
    { key: "conditionEnemyInPresence", label: "In Presence" },
    { key: "conditionEnemyIgnited", label: "Ignited", cls: "fire" },
    { key: "conditionEnemyShocked", label: "Shocked", cls: "light" },
    { key: "conditionEnemyChilled", label: "Chilled", cls: "cold" },
    { key: "conditionEnemyFrozen", label: "Frozen", cls: "cold" },
    { key: "conditionEnemyPoisoned", label: "Poisoned", cls: "pos" },
    { key: "conditionEnemyBleeding", label: "Bleeding", cls: "life" },
    { key: "conditionBleedAggravated", label: "Bleed Aggravated (2×)", cls: "life" },
    { key: "conditionEnemyMoving", label: "Enemy Moving (2× Bleed)", cls: "life" },
    { key: "conditionEnemyBlinded", label: "Blinded" },
    { key: "conditionEnemyIntimidated", label: "Intimidated" },
    { key: "conditionEnemyMaimed", label: "Maimed" },
  ];

  const CUSTOM_MOD_EXAMPLES = [
    "+50 to maximum Life",
    "20% more Damage",
    "+30% to all Elemental Resistances",
    "+30 to Spirit",
    "15% increased Attack and Cast Speed",
    "100% increased Critical Hit Chance",
  ];

  const APP_OPT_DEFS = [
    { key: "treeShowAscBg", label: "Show Ascendancy Medallions", desc: "Render PoE 2 ascendancy artwork & class emblems on the Passive Tree canvas." },
    { key: "treeShowGroupArt", label: "Show Passive Group Rings", desc: "Draw subtle ornate orbit rings behind passive skill clusters." },
    { key: "treeShowNodePower", label: "Show Node Power Heatmap Glow", desc: "Tint nearby notables by live DPS / EHP gain per point." },
    { key: "treeShowLabels", label: "Show Notable/Keystone Labels at High Zoom", desc: "Render crisp inline names beneath Notables & Keystones when zoomed in." },
    { key: "showBeta", label: "Show Beta / Legacy Items & Gems", desc: "Include datamined, beta, or no-longer-obtainable uniques and gems in catalogs." },
    { key: "carryAugments", label: "Carry Runes & Anoints when Swapping Gear", desc: "Automatically transfer existing Runes, Soul Cores, and Anoints onto newly equipped items." },
    { key: "hoverSheetPreview", label: "Live Hover Preview on Left Character Sheet", desc: "Preview live stat deltas on the left Character Sheet while hovering gear, gems, or tree nodes." },
  ];

  const om = {
    initialized: false,
    isOpen: false,
    activeTab: "config",
    backdrop: null,
    configData: null,
    exportData: null,
    oauthStatus: null,
    debounceTimers: {},
    draggingSlider: false,
    pendingConfigRender: false,
    busy: false,
  };

  function bridge() {
    return window.StudioBridge || {};
  }

  function esc(s) {
    if (bridge().esc) return bridge().esc(s);
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function showToast(html) {
    if (bridge().showToast) {
      bridge().showToast(html);
    }
  }

  function getAppOptions() {
    if (typeof bridge().getOptions === "function") {
      return Object.assign({}, DEFAULT_APP_OPTS, bridge().getOptions() || {});
    }
    try {
      const raw = localStorage.getItem("pob2_studio_options");
      const parsed = raw ? JSON.parse(raw) : {};
      return Object.assign({}, DEFAULT_APP_OPTS, parsed);
    } catch (_) {
      return Object.assign({}, DEFAULT_APP_OPTS);
    }
  }

  function setAppOption(key, val) {
    if (typeof bridge().setOption === "function") {
      bridge().setOption(key, val);
    } else {
      const cur = getAppOptions();
      cur[key] = val;
      try {
        localStorage.setItem("pob2_studio_options", JSON.stringify(cur));
      } catch (_) {}
      window.dispatchEvent(new CustomEvent("studio-option-changed", { detail: { key, value: val, options: cur } }));
    }
    // Keep topbar checkbox in sync if present
    if (key === "carryAugments") {
      const chk = document.getElementById("chkCarryAugments");
      if (chk && chk.checked !== Boolean(val)) {
        chk.checked = Boolean(val);
        chk.dispatchEvent(new Event("change", { bubbles: true }));
      }
    }
  }

  async function copyText(text, label) {
    const val = String(text || "");
    if (!val) return;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(val);
        showToast(`<span class="txt-pos">Copied ${esc(label || "text")} to clipboard</span>`);
        return;
      }
    } catch (_) {}
    // Fallback for WebKitGTK / non-secure contexts
    try {
      const ta = document.createElement("textarea");
      ta.value = val;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      showToast(`<span class="txt-pos">Copied ${esc(label || "text")} to clipboard</span>`);
    } catch (err) {
      showToast(`<span class="txt-neg">Copy failed: ${esc(err.message || err)}</span>`);
    }
  }

  function injectStyles() {
    if (document.getElementById("optionsModalStyles")) return;
    const style = document.createElement("style");
    style.id = "optionsModalStyles";
    style.textContent = `
      .om-backdrop {
        position: fixed;
        inset: 0;
        background: rgba(5, 6, 10, 0.78);
        backdrop-filter: blur(4px);
        z-index: 9200;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 18px;
      }
      .om-backdrop.hidden { display: none !important; }
      .om-card {
        width: min(940px, 95vw);
        max-height: 88vh;
        background: linear-gradient(180deg, #161822 0%, #0e1017 100%);
        border: 1px solid var(--border-gold, #5e4b2c);
        border-radius: 8px;
        box-shadow: 0 20px 64px rgba(0, 0, 0, 0.85), 0 0 0 1px rgba(214, 178, 113, 0.14) inset;
        display: flex;
        flex-direction: column;
        overflow: hidden;
        color: var(--text-main, #e4e0d5);
      }
      .om-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 11px 16px;
        background: linear-gradient(180deg, #1d1a14 0%, #13151d 100%);
        border-bottom: 1px solid var(--border-gold, #5e4b2c);
      }
      .om-title {
        display: flex;
        align-items: center;
        gap: 9px;
        font-family: Georgia, "Times New Roman", serif;
        font-size: 15px;
        font-weight: 700;
        color: var(--gold-bright, #f5d89a);
        letter-spacing: 0.3px;
      }
      .om-sub {
        font-family: system-ui, sans-serif;
        font-size: 11px;
        font-weight: 400;
        color: var(--text-muted, #938e82);
      }
      .om-tabs {
        display: flex;
        gap: 4px;
        padding: 8px 14px 0 14px;
        background: #101219;
        border-bottom: 1px solid var(--border-dim, #262a36);
      }
      .om-tab {
        background: transparent;
        border: 1px solid transparent;
        border-bottom: none;
        border-radius: 5px 5px 0 0;
        color: var(--text-muted, #938e82);
        padding: 7px 14px;
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
        transition: all 0.15s;
      }
      .om-tab:hover { color: var(--text-main, #e4e0d5); background: rgba(255,255,255,0.03); }
      .om-tab.active {
        background: #161923;
        border-color: var(--border-gold, #5e4b2c);
        color: var(--gold-bright, #f5d89a);
        position: relative;
        top: 1px;
      }
      .om-body {
        flex: 1;
        overflow-y: auto;
        padding: 14px 16px 18px 16px;
        user-select: text;
      }
      .om-pane { display: none; }
      .om-pane.active { display: block; }
      .om-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 12px;
      }
      @media (max-width: 760px) {
        .om-grid { grid-template-columns: 1fr; }
      }
      .om-section {
        background: #12151e;
        border: 1px solid var(--border-dim, #262a36);
        border-radius: 6px;
        padding: 11px 12px;
      }
      .om-sec-title {
        font-size: 11px;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.6px;
        color: var(--gold, #d6b271);
        margin-bottom: 10px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        border-bottom: 1px solid rgba(255,255,255,0.06);
        padding-bottom: 5px;
      }
      .om-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        margin-bottom: 7px;
      }
      .om-row:last-child { margin-bottom: 0; }
      .om-lbl {
        font-size: 12px;
        color: var(--text-main, #e4e0d5);
      }
      .om-lbl small {
        display: block;
        font-size: 10.5px;
        color: var(--text-muted, #938e82);
      }
      .om-num-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 7px 10px;
        margin-top: 8px;
      }
      .om-field {
        display: flex;
        flex-direction: column;
        gap: 3px;
      }
      .om-field label {
        font-size: 11px;
        color: var(--text-muted, #938e82);
      }
      .om-field input[type="number"], .om-num-sm {
        width: 100%;
        background: #0c0e14;
        color: var(--text-main, #e4e0d5);
        border: 1px solid #323748;
        border-radius: 4px;
        padding: 4px 7px;
        font-size: 12px;
        color-scheme: dark;
      }
      .om-field input:focus, .om-num-sm:focus {
        border-color: var(--border-gold-bright, #b69052);
        outline: none;
      }
      .om-num-sm { width: 64px; text-align: right; }
      .om-slider-row {
        display: flex;
        align-items: center;
        gap: 8px;
        flex: 1;
        max-width: 230px;
      }
      .om-slider-row input[type="range"] {
        flex: 1;
        accent-color: var(--gold, #d6b271);
        cursor: pointer;
      }
      .om-slider-val {
        min-width: 58px;
        text-align: right;
        font-size: 11.5px;
        font-variant-numeric: tabular-nums;
        color: var(--gold-bright, #f5d89a);
      }
      .om-chips {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
      }
      .om-cond-chip {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        padding: 4px 9px;
        border-radius: 99px;
        background: #171a24;
        border: 1px solid #303546;
        color: var(--text-muted, #938e82);
        font-size: 11.5px;
        cursor: pointer;
        transition: all 0.14s;
        user-select: none;
      }
      .om-cond-chip:hover { border-color: var(--border-gold, #5e4b2c); color: #fff; }
      .om-cond-chip.on {
        background: rgba(214, 178, 113, 0.18);
        border-color: var(--gold, #d6b271);
        color: var(--gold-bright, #f5d89a);
        box-shadow: 0 0 8px rgba(214, 178, 113, 0.18);
      }
      .om-cond-chip.on.fire { border-color: var(--fire, #e87a4a); color: #ffb28c; background: rgba(232,122,74,0.16); }
      .om-cond-chip.on.cold { border-color: var(--cold, #66b8f5); color: #a9d9ff; background: rgba(102,184,245,0.16); }
      .om-cond-chip.on.light { border-color: var(--light, #ebd25e); color: #fff0a8; background: rgba(235,210,94,0.16); }
      .om-cond-chip.on.pos { border-color: var(--pos, #5bd98b); color: #9cf2bd; background: rgba(91,217,139,0.15); }
      .om-cond-chip.on.life { border-color: var(--life, #e05a5a); color: #ffa3a3; background: rgba(224,90,90,0.16); }
      .om-cond-dot {
        width: 6px;
        height: 6px;
        border-radius: 50%;
        background: #484f63;
      }
      .om-cond-chip.on .om-cond-dot { background: currentColor; }

      /* Switch */
      .om-switch {
        position: relative;
        display: inline-block;
        width: 36px;
        height: 20px;
        flex-shrink: 0;
      }
      .om-switch input { opacity: 0; width: 0; height: 0; }
      .om-switch-track {
        position: absolute;
        inset: 0;
        background: #232736;
        border: 1px solid #3c4357;
        border-radius: 99px;
        transition: 0.16s;
        cursor: pointer;
      }
      .om-switch-track:before {
        content: "";
        position: absolute;
        width: 14px;
        height: 14px;
        left: 2px;
        top: 2px;
        border-radius: 50%;
        background: #8c92a4;
        transition: 0.16s;
      }
      .om-switch input:checked + .om-switch-track {
        background: rgba(214, 178, 113, 0.30);
        border-color: var(--gold, #d6b271);
      }
      .om-switch input:checked + .om-switch-track:before {
        transform: translateX(16px);
        background: var(--gold-bright, #f5d89a);
      }

      /* Custom Mods */
      .om-textarea {
        width: 100%;
        min-height: 190px;
        background: #0b0d13;
        color: var(--text-main, #e4e0d5);
        border: 1px solid #353b4d;
        border-radius: 5px;
        padding: 10px 12px;
        font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
        font-size: 12.5px;
        line-height: 1.5;
        resize: vertical;
        color-scheme: dark;
      }
      .om-textarea:focus { border-color: var(--border-gold-bright, #b69052); outline: none; }
      .om-example-chip {
        background: #181c28;
        border: 1px solid #343a4d;
        color: #9ec0ff;
        border-radius: 4px;
        padding: 3px 8px;
        font-size: 11px;
        cursor: pointer;
        transition: 0.13s;
      }
      .om-example-chip:hover { border-color: var(--gold, #d6b271); color: var(--gold-bright, #f5d89a); }
      .om-line-status {
        margin-top: 10px;
        display: flex;
        flex-direction: column;
        gap: 4px;
        max-height: 140px;
        overflow-y: auto;
      }
      .om-line-item {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        font-size: 11.5px;
        padding: 3px 8px;
        border-radius: 4px;
        background: #0f121a;
        border-left: 3px solid var(--pos, #5bd98b);
      }
      .om-line-item.bad { border-left-color: var(--neg, #f06565); color: #f6a0a0; }

      /* App options rows */
      .om-opt-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 14px;
        padding: 8px 10px;
        border-radius: 5px;
        background: #141822;
        border: 1px solid #242937;
        margin-bottom: 7px;
      }
      .om-oauth-card {
        margin-top: 12px;
        padding: 11px 13px;
        border-radius: 6px;
        background: linear-gradient(90deg, rgba(94, 75, 44, 0.18), rgba(18, 21, 30, 0.95));
        border: 1px solid var(--border-gold, #5e4b2c);
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
      }

      /* Export */
      .om-code-box {
        width: 100%;
        min-height: 78px;
        background: #0a0c12;
        border: 1px solid #353b4d;
        border-radius: 5px;
        padding: 8px 10px;
        font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
        font-size: 11px;
        color: var(--gold-bright, #f5d89a);
        word-break: break-all;
        resize: vertical;
        color-scheme: dark;
      }
      .om-foot {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding: 9px 16px;
        background: #0f1118;
        border-top: 1px solid var(--border-dim, #262a36);
        font-size: 11px;
        color: var(--text-muted, #938e82);
      }
      .om-charge-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        margin-bottom: 7px;
      }
    `;
    document.head.appendChild(style);
  }

  function buildDom() {
    if (om.backdrop) return;
    const backdrop = document.createElement("div");
    backdrop.id = "optionsModalBackdrop";
    backdrop.className = "om-backdrop hidden";
    backdrop.innerHTML = `
      <div class="om-card" role="dialog" aria-modal="true" aria-label="PoB2 Configuration and Options">
        <div class="om-head">
          <div class="om-title">
            <span>⚙ PoB2 Configuration &amp; Studio Options</span>
            <span class="om-sub" id="omBuildSub">Live Calculation Engine</span>
          </div>
          <button type="button" class="poe-btn xs" id="omBtnClose">✕</button>
        </div>
        <div class="om-tabs" id="omTabs">
          <button type="button" class="om-tab active" data-om-tab="config">Combat &amp; Enemy Config</button>
          <button type="button" class="om-tab" data-om-tab="custom">Custom Modifiers</button>
          <button type="button" class="om-tab" data-om-tab="options">App &amp; Tree Options</button>
          <button type="button" class="om-tab" data-om-tab="export">Export / Share Build</button>
        </div>
        <div class="om-body">
          <div class="om-pane active" id="omPane-config">
            <div style="padding:20px;color:var(--text-muted)">Loading live PoB2 configuration…</div>
          </div>
          <div class="om-pane" id="omPane-custom"></div>
          <div class="om-pane" id="omPane-options"></div>
          <div class="om-pane" id="omPane-export"></div>
        </div>
        <div class="om-foot">
          <span id="omStatusLine">Changes apply live to the PoB2 calculation engine.</span>
          <button type="button" class="poe-btn sm" id="omBtnDone">Done</button>
        </div>
      </div>
    `;
    document.body.appendChild(backdrop);
    om.backdrop = backdrop;

    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) close();
    });
    backdrop.querySelector("#omBtnClose").addEventListener("click", close);
    backdrop.querySelector("#omBtnDone").addEventListener("click", close);
    backdrop.querySelector("#omTabs").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-om-tab]");
      if (!btn) return;
      switchTab(btn.dataset.omTab);
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && om.isOpen) {
        close();
      }
    });

    const flushDeferredConfigRender = () => {
      if (!om.isOpen || !om.pendingConfigRender) return;
      const cfgPane = om.backdrop && om.backdrop.querySelector("#omPane-config");
      if (!isConfigInputActive(cfgPane)) {
        om.pendingConfigRender = false;
        renderConfigTab();
      }
    };
    const endSliderDrag = () => {
      if (!om.draggingSlider) return;
      om.draggingSlider = false;
      setTimeout(flushDeferredConfigRender, 0);
    };
    window.addEventListener("pointerup", endSliderDrag);
    window.addEventListener("pointercancel", endSliderDrag);
    backdrop.querySelector("#omPane-config").addEventListener("focusout", () => {
      setTimeout(flushDeferredConfigRender, 0);
    });
  }

  function setStatus(msg) {
    const el = om.backdrop && om.backdrop.querySelector("#omStatusLine");
    if (el) el.textContent = msg;
  }

  function clearDebounceTimers() {
    for (const k of Object.keys(om.debounceTimers)) {
      clearTimeout(om.debounceTimers[k]);
      delete om.debounceTimers[k];
    }
  }

  function isConfigInputActive(pane) {
    if (!pane) return false;
    if (om.draggingSlider) return true;
    const ae = document.activeElement;
    return !!(ae && pane.contains(ae) && ae.tagName === "INPUT" && ae.type !== "checkbox");
  }

  function syncConfigPaneInPlace(pane) {
    if (!pane || !om.configData) return;
    const v = om.configData.values || {};
    const ph = om.configData.placeholders || {};
    const ae = document.activeElement;

    const presLbl = pane.querySelector("#omEnemyPresLbl");
    if (presLbl) {
      presLbl.textContent = v.conditionEnemyInPresence ? "Inside Presence" : "Outside Presence";
    }
    const dist = v.enemyDistance != null ? Number(v.enemyDistance) : Number(ph.enemyDistance || 20);
    const distSlider = pane.querySelector("#omEnemyDist");
    const distLbl = pane.querySelector("#omEnemyDistVal");
    if (distSlider && ae !== distSlider && !om.draggingSlider) {
      distSlider.value = String(dist);
    }
    if (distLbl && (!distSlider || (ae !== distSlider && !om.draggingSlider))) {
      distLbl.textContent = `${(dist / 10).toFixed(1)}m (${dist})`;
    }
    const wither = v.multiplierWitheredStackCount != null ? Number(v.multiplierWitheredStackCount) : 0;
    const witherSlider = pane.querySelector("#omWitherSlider");
    const witherLbl = pane.querySelector("#omWitherVal");
    if (witherSlider && ae !== witherSlider && !om.draggingSlider) {
      witherSlider.value = String(wither);
    }
    if (witherLbl && (!witherSlider || (ae !== witherSlider && !om.draggingSlider))) {
      witherLbl.textContent = `${wither} / 10`;
    }
    const bossSel = pane.querySelector("#omEnemyBoss");
    if (bossSel && ae !== bossSel) {
      bossSel.value = v.enemyIsBoss || "None";
    }
    pane.querySelectorAll("[data-cfg-toggle]").forEach((btn) => {
      const k = btn.dataset.cfgToggle;
      btn.classList.toggle("on", Boolean(v[k]));
    });
    pane.querySelectorAll("[data-cfg-bool]").forEach((inp) => {
      const k = inp.dataset.cfgBool;
      inp.checked = Boolean(v[k]);
    });
    pane.querySelectorAll("[data-cfg-num]").forEach((inp) => {
      if (ae === inp) return;
      const k = inp.dataset.cfgNum;
      inp.value = v[k] != null ? String(v[k]) : "";
    });
  }

  async function applyConfigUpdate(key, value) {
    if (!bridge().rpc) return;
    om.busy = true;
    setStatus(`Updating ${key}…`);
    try {
      const res = await bridge().rpc("set_config_option", { key, value });
      if (res && res.config) {
        om.configData = res.config;
      }
      if (res && res.state && bridge().applyNewState) {
        bridge().applyNewState(res.state, res.delta);
      }
      const cfgPane = om.backdrop && om.backdrop.querySelector("#omPane-config");
      if (isConfigInputActive(cfgPane)) {
        om.pendingConfigRender = true;
        syncConfigPaneInPlace(cfgPane);
      } else {
        om.pendingConfigRender = false;
        renderConfigTab();
      }
      const customRendered = Boolean(om.backdrop && om.backdrop.querySelector("#omCustomModsText"));
      if (key === "customMods" || !customRendered) {
        renderCustomTab();
      }
      setStatus("Configuration updated live.");
    } catch (err) {
      setStatus(`Error: ${err.message || err}`);
      showToast(`<span class="txt-neg">Config update failed: ${esc(err.message || err)}</span>`);
    } finally {
      om.busy = false;
    }
  }

  function debouncedConfigUpdate(key, value, delayMs) {
    if (om.debounceTimers[key]) clearTimeout(om.debounceTimers[key]);
    om.debounceTimers[key] = setTimeout(() => {
      delete om.debounceTimers[key];
      applyConfigUpdate(key, value);
    }, delayMs || 260);
  }

  function renderConfigTab() {
    const pane = om.backdrop && om.backdrop.querySelector("#omPane-config");
    if (!pane) return;
    if (!om.configData) {
      pane.innerHTML = `<div style="padding:20px;color:var(--text-muted)">Loading live PoB2 configuration…</div>`;
      return;
    }
    const v = om.configData.values || {};
    const ph = om.configData.placeholders || {};
    const dist = v.enemyDistance != null ? Number(v.enemyDistance) : Number(ph.enemyDistance || 20);
    const presM = Number(ph.presenceRadius || 4);
    const distM = (dist / 10).toFixed(1);
    const wither = v.multiplierWitheredStackCount != null ? Number(v.multiplierWitheredStackCount) : 0;
    const rage = v.multiplierRage != null ? Number(v.multiplierRage) : "";

    const bossOptions = [
      { val: "None", label: "Standard Enemy (None)" },
      { val: "Boss", label: "Standard Boss (30% Ele Res)" },
      { val: "Pinnacle", label: "Guardian / Pinnacle Boss (50% Ele Res)" },
      { val: "Uber", label: "Uber Pinnacle Boss (70% Less Dmg Taken)" },
    ];

    pane.innerHTML = `
      <div class="om-grid">
        <!-- Enemy Settings -->
        <div class="om-section">
          <div class="om-sec-title">
            <span>Enemy Configuration</span>
            <span style="color:var(--text-muted);font-weight:400;text-transform:none">Presence: ${esc(presM.toFixed(1))}m</span>
          </div>
          <div class="om-row">
            <span class="om-lbl">Enemy Boss Tier</span>
            <select class="poe-select" id="omEnemyBoss" style="min-width:210px">
              ${bossOptions.map((o) => `<option value="${esc(o.val)}" ${(v.enemyIsBoss || "None") === o.val ? "selected" : ""}>${esc(o.label)}</option>`).join("")}
            </select>
          </div>
          <div class="om-row">
            <span class="om-lbl">Distance to Enemy<small id="omEnemyPresLbl">${v.conditionEnemyInPresence ? "Inside Presence" : "Outside Presence"}</small></span>
            <div class="om-slider-row">
              <input type="range" id="omEnemyDist" min="0" max="120" step="5" value="${esc(dist)}" />
              <span class="om-slider-val" id="omEnemyDistVal">${esc(distM)}m (${esc(dist)})</span>
            </div>
          </div>
          <div class="om-num-grid">
            <div class="om-field">
              <label for="omEnemyLevel">Enemy Level (default ${esc(ph.enemyLevel || 82)})</label>
              <input type="number" id="omEnemyLevel" min="1" max="100" placeholder="${esc(ph.enemyLevel || 82)}" value="${v.enemyLevel != null ? esc(v.enemyLevel) : ""}" data-cfg-num="enemyLevel" />
            </div>
            <div class="om-field">
              <label for="omEnemyPhysDR">Enemy Phys DR %</label>
              <input type="number" id="omEnemyPhysDR" min="-100" max="90" placeholder="${esc(ph.enemyPhysicalReduction || 0)}" value="${v.enemyPhysicalReduction != null ? esc(v.enemyPhysicalReduction) : ""}" data-cfg-num="enemyPhysicalReduction" />
            </div>
            <div class="om-field">
              <label for="omEnemyFire" style="color:var(--fire)">Enemy Fire Res %</label>
              <input type="number" id="omEnemyFire" min="-200" max="100" placeholder="${esc(ph.enemyFireResist || 0)}" value="${v.enemyFireResist != null ? esc(v.enemyFireResist) : ""}" data-cfg-num="enemyFireResist" />
            </div>
            <div class="om-field">
              <label for="omEnemyCold" style="color:var(--cold)">Enemy Cold Res %</label>
              <input type="number" id="omEnemyCold" min="-200" max="100" placeholder="${esc(ph.enemyColdResist || 0)}" value="${v.enemyColdResist != null ? esc(v.enemyColdResist) : ""}" data-cfg-num="enemyColdResist" />
            </div>
            <div class="om-field">
              <label for="omEnemyLight" style="color:var(--light)">Enemy Lightning Res %</label>
              <input type="number" id="omEnemyLight" min="-200" max="100" placeholder="${esc(ph.enemyLightningResist || 0)}" value="${v.enemyLightningResist != null ? esc(v.enemyLightningResist) : ""}" data-cfg-num="enemyLightningResist" />
            </div>
            <div class="om-field">
              <label for="omEnemyChaos" style="color:var(--chaos)">Enemy Chaos Res %</label>
              <input type="number" id="omEnemyChaos" min="-200" max="100" placeholder="${esc(ph.enemyChaosResist || 0)}" value="${v.enemyChaosResist != null ? esc(v.enemyChaosResist) : ""}" data-cfg-num="enemyChaosResist" />
            </div>
            <div class="om-field">
              <label for="omEnemyArmour">Enemy Armour</label>
              <input type="number" id="omEnemyArmour" min="0" placeholder="${esc(ph.enemyArmour || 0)}" value="${v.enemyArmour != null ? esc(v.enemyArmour) : ""}" data-cfg-num="enemyArmour" />
            </div>
            <div class="om-field">
              <label for="omEnemyEvasion">Enemy Evasion</label>
              <input type="number" id="omEnemyEvasion" min="0" placeholder="${esc(ph.enemyEvasion || 0)}" value="${v.enemyEvasion != null ? esc(v.enemyEvasion) : ""}" data-cfg-num="enemyEvasion" />
            </div>
          </div>
        </div>

        <!-- Charges & Resources -->
        <div class="om-section">
          <div class="om-sec-title"><span>Charges &amp; Resources</span></div>
          ${[
            { useKey: "usePowerCharges", ovKey: "overridePowerCharges", label: "Power Charges", color: "#7f9bff" },
            { useKey: "useFrenzyCharges", ovKey: "overrideFrenzyCharges", label: "Frenzy Charges", color: "#68e08f" },
            { useKey: "useEnduranceCharges", ovKey: "overrideEnduranceCharges", label: "Endurance Charges", color: "#f07a62" },
          ].map((ch) => `
            <div class="om-charge-row">
              <label style="display:flex;align-items:center;gap:8px;cursor:pointer">
                <span class="om-switch">
                  <input type="checkbox" data-cfg-bool="${esc(ch.useKey)}" ${v[ch.useKey] ? "checked" : ""} />
                  <span class="om-switch-track"></span>
                </span>
                <span class="om-lbl" style="color:${ch.color}">${esc(ch.label)}</span>
              </label>
              <div style="display:flex;align-items:center;gap:6px">
                <span style="font-size:11px;color:var(--text-muted)">Override #:</span>
                <input type="number" class="om-num-sm" min="0" max="20" placeholder="Max" value="${v[ch.ovKey] != null ? esc(v[ch.ovKey]) : ""}" data-cfg-num="${esc(ch.ovKey)}" ${v[ch.useKey] ? "" : "disabled"} />
              </div>
            </div>
          `).join("")}
          <div class="om-row" style="margin-top:10px;padding-top:8px;border-top:1px solid rgba(255,255,255,0.06)">
            <span class="om-lbl" style="color:var(--warn)">Rage Stacks<small>1% more Melee Damage per Rage</small></span>
            <input type="number" class="om-num-sm" min="0" max="100" placeholder="0" value="${esc(rage)}" data-cfg-num="multiplierRage" />
          </div>
          <div class="om-row" style="margin-top:10px;padding-top:8px;border-top:1px solid rgba(255,255,255,0.06)">
            <span class="om-lbl" style="color:var(--chaos)">Withered Stacks on Enemy<small>+5% Chaos damage taken per stack (0–10)</small></span>
            <div class="om-slider-row" style="max-width:170px">
              <input type="range" id="omWitherSlider" min="0" max="10" step="1" value="${esc(wither)}" />
              <span class="om-slider-val" id="omWitherVal">${esc(wither)} / 10</span>
            </div>
          </div>
        </div>

        <!-- Player Conditions -->
        <div class="om-section">
          <div class="om-sec-title"><span>Player Combat Conditions</span></div>
          <div class="om-chips">
            ${PLAYER_CONDITIONS.map((c) => `
              <button type="button" class="om-cond-chip ${v[c.key] ? "on" : ""}" data-cfg-toggle="${esc(c.key)}">
                <span class="om-cond-dot"></span>
                <span>${esc(c.label)}</span>
              </button>
            `).join("")}
          </div>
        </div>

        <!-- Enemy Ailments & Debuffs -->
        <div class="om-section">
          <div class="om-sec-title"><span>Enemy Ailments &amp; Conditions</span></div>
          <div class="om-chips">
            ${ENEMY_CONDITIONS.map((c) => `
              <button type="button" class="om-cond-chip ${v[c.key] ? "on" : ""} ${c.cls || ""}" data-cfg-toggle="${esc(c.key)}">
                <span class="om-cond-dot"></span>
                <span>${esc(c.label)}</span>
              </button>
            `).join("")}
          </div>
        </div>
      </div>
    `;

    // Wire events on config pane
    const bossSel = pane.querySelector("#omEnemyBoss");
    if (bossSel) {
      bossSel.addEventListener("change", () => applyConfigUpdate("enemyIsBoss", bossSel.value));
    }

    const distSlider = pane.querySelector("#omEnemyDist");
    const distLbl = pane.querySelector("#omEnemyDistVal");
    if (distSlider) {
      distSlider.addEventListener("pointerdown", () => { om.draggingSlider = true; });
      distSlider.addEventListener("input", () => {
        const d = Number(distSlider.value);
        if (distLbl) distLbl.textContent = `${(d / 10).toFixed(1)}m (${d})`;
        debouncedConfigUpdate("enemyDistance", d, 180);
      });
    }

    const witherSlider = pane.querySelector("#omWitherSlider");
    const witherLbl = pane.querySelector("#omWitherVal");
    if (witherSlider) {
      witherSlider.addEventListener("pointerdown", () => { om.draggingSlider = true; });
      witherSlider.addEventListener("input", () => {
        const w = Number(witherSlider.value);
        if (witherLbl) witherLbl.textContent = `${w} / 10`;
        debouncedConfigUpdate("multiplierWitheredStackCount", w, 160);
      });
    }

    pane.querySelectorAll("[data-cfg-bool]").forEach((inp) => {
      inp.addEventListener("change", () => {
        applyConfigUpdate(inp.dataset.cfgBool, inp.checked);
      });
    });

    pane.querySelectorAll("[data-cfg-num]").forEach((inp) => {
      inp.addEventListener("change", () => {
        const raw = inp.value.trim();
        applyConfigUpdate(inp.dataset.cfgNum, raw === "" ? null : Number(raw));
      });
    });

    pane.querySelectorAll("[data-cfg-toggle]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.dataset.cfgToggle;
        const cur = Boolean((om.configData && om.configData.values || {})[key]);
        applyConfigUpdate(key, !cur);
      });
    });
  }

  function renderCustomTab() {
    const pane = om.backdrop && om.backdrop.querySelector("#omPane-custom");
    if (!pane) return;
    const text = (om.configData && om.configData.values && om.configData.values.customMods) || "";
    const statuses = (om.configData && om.configData.customModsLineStatus) || [];

    pane.innerHTML = `
      <div class="om-section">
        <div class="om-sec-title">
          <span>Custom Modifiers (PoB2 Syntax — one modifier per line)</span>
          <span style="color:var(--text-muted);font-weight:400;text-transform:none">Parsed directly by PoB2 ModParser</span>
        </div>
        <textarea id="omCustomModsText" class="om-textarea" placeholder="Enter PoB2 modifiers, e.g.&#10;+50 to maximum Life&#10;20% more Damage&#10;+30% to all Elemental Resistances">${esc(text)}</textarea>
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:10px;flex-wrap:wrap">
          <div class="om-chips" style="flex:1">
            ${CUSTOM_MOD_EXAMPLES.map((ex) => `<button type="button" class="om-example-chip" data-add-mod="${esc(ex)}">+ ${esc(ex)}</button>`).join("")}
          </div>
          <div style="display:flex;gap:6px">
            <button type="button" class="poe-btn sm danger" id="omBtnClearCustom">Clear</button>
            <button type="button" class="poe-btn sm gold" id="omBtnApplyCustom">Apply Modifiers</button>
          </div>
        </div>
        ${statuses.length ? `
          <div class="om-line-status">
            ${statuses.map((st) => `
              <div class="om-line-item ${st.ok ? "" : "bad"}">
                <span>${esc(st.line)}</span>
                <span style="font-size:10.5px;opacity:0.85">${st.ok ? "✓ Parsed" : (st.extra ? `⚠ Partial (${esc(st.extra)})` : "✕ Unrecognized")}</span>
              </div>
            `).join("")}
          </div>
        ` : `<div style="margin-top:8px;font-size:11px;color:var(--text-muted)">No active custom modifiers. Click an example chip above or type any PoE 2 modifier line.</div>`}
      </div>
    `;

    const ta = pane.querySelector("#omCustomModsText");
    pane.querySelectorAll("[data-add-mod]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const line = btn.dataset.addMod;
        const cur = ta.value.trim();
        ta.value = cur ? `${cur}\n${line}` : line;
        ta.focus();
      });
    });
    pane.querySelector("#omBtnApplyCustom").addEventListener("click", () => {
      applyConfigUpdate("customMods", ta.value);
    });
    pane.querySelector("#omBtnClearCustom").addEventListener("click", () => {
      ta.value = "";
      applyConfigUpdate("customMods", "");
    });
  }

  function renderOptionsTab() {
    const pane = om.backdrop && om.backdrop.querySelector("#omPane-options");
    if (!pane) return;
    const opts = getAppOptions();
    const auth = om.oauthStatus;
    let authText = "Checking Path of Exile 2 OAuth connection…";
    let authBadge = "";
    if (auth) {
      if (auth.signedIn || auth.connected || auth.authenticated || auth.loggedIn || auth.accountName) {
        const acct = auth.accountName || auth.account || "Connected";
        authText = `Signed in as ${acct}`;
        authBadge = `<span style="color:var(--pos);font-weight:600">● Connected</span>`;
      } else {
        authText = auth.message || "Not signed in to Path of Exile 2 account.";
        authBadge = `<span style="color:var(--text-muted)">○ Disconnected</span>`;
      }
    }

    pane.innerHTML = `
      <div class="om-section">
        <div class="om-sec-title"><span>Studio &amp; Passive Tree Display Options</span></div>
        ${APP_OPT_DEFS.map((d) => `
          <div class="om-opt-row">
            <div class="om-lbl">
              ${esc(d.label)}
              <small>${esc(d.desc)}</small>
            </div>
            <label class="om-switch">
              <input type="checkbox" data-app-opt="${esc(d.key)}" ${opts[d.key] ? "checked" : ""} />
              <span class="om-switch-track"></span>
            </label>
          </div>
        `).join("")}

        <div class="om-oauth-card">
          <div>
            <div style="font-weight:600;color:var(--gold-bright);margin-bottom:2px">Path of Exile 2 Account OAuth ${authBadge}</div>
            <div style="font-size:11.5px;color:var(--text-muted)">${esc(authText)}</div>
          </div>
          <button type="button" class="poe-btn sm gold" id="omBtnOpenImport">Open Import / Account Modal</button>
        </div>
      </div>
    `;

    pane.querySelectorAll("[data-app-opt]").forEach((inp) => {
      inp.addEventListener("change", () => {
        setAppOption(inp.dataset.appOpt, inp.checked);
        setStatus(`Saved option: ${inp.dataset.appOpt} = ${inp.checked ? "ON" : "OFF"}`);
      });
    });

    const impBtn = pane.querySelector("#omBtnOpenImport");
    if (impBtn) {
      impBtn.addEventListener("click", () => {
        close();
        const topBtn = document.getElementById("btnImportPoe2");
        if (topBtn) topBtn.click();
      });
    }
  }

  function renderExportTab() {
    const pane = om.backdrop && om.backdrop.querySelector("#omPane-export");
    if (!pane) return;
    const exp = om.exportData;

    pane.innerHTML = `
      <div class="om-section">
        <div class="om-sec-title">
          <span>Export / Share Build (Path of Building 2 Format)</span>
          <button type="button" class="poe-btn xs gold" id="omBtnGenExport">↻ Regenerate Code</button>
        </div>
        ${!exp ? `
          <div style="padding:18px;text-align:center;color:var(--text-muted)">
            <button type="button" class="poe-btn gold" id="omBtnGenExportFirst">Generate PoB2 Share Code &amp; XML</button>
          </div>
        ` : `
          <div style="margin-bottom:12px">
            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:5px">
              <span class="om-lbl">PoB2 Share Code <small style="display:inline">(${esc((exp.code || "").length)} chars — compatible with PoB2 &amp; pobb.in)</small></span>
              <button type="button" class="poe-btn sm gold" id="omBtnCopyCode">Copy Share Code</button>
            </div>
            <textarea class="om-code-box" id="omShareCodeBox" readonly>${esc(exp.code || "")}</textarea>
          </div>
          <div>
            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:5px">
              <span class="om-lbl">Raw Build XML <small style="display:inline">(${esc(exp.name || "Build")}.xml · ${esc((exp.xml || "").length)} bytes)</small></span>
              <div style="display:flex;gap:6px">
                <button type="button" class="poe-btn sm" id="omBtnCopyXml">Copy XML</button>
                <button type="button" class="poe-btn sm" id="omBtnDownloadXml">Download .xml</button>
              </div>
            </div>
            <textarea class="om-textarea" id="omXmlBox" style="min-height:175px;font-size:11px" readonly>${esc(exp.xml || "")}</textarea>
          </div>
        `}
      </div>
    `;

    const gen = () => generateExportCode();
    const b1 = pane.querySelector("#omBtnGenExport");
    if (b1) b1.addEventListener("click", gen);
    const bFirst = pane.querySelector("#omBtnGenExportFirst");
    if (bFirst) bFirst.addEventListener("click", gen);

    if (exp) {
      pane.querySelector("#omBtnCopyCode").addEventListener("click", () => copyText(exp.code, "PoB2 Share Code"));
      pane.querySelector("#omBtnCopyXml").addEventListener("click", () => copyText(exp.xml, "Build XML"));
      pane.querySelector("#omBtnDownloadXml").addEventListener("click", () => {
        try {
          const blob = new Blob([exp.xml || ""], { type: "application/xml" });
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = url;
          a.download = `${(exp.name || "build").replace(/[^a-zA-Z0-9_-]/g, "_")}.xml`;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          setTimeout(() => URL.revokeObjectURL(url), 1000);
        } catch (err) {
          showToast(`<span class="txt-neg">Download failed: ${esc(err.message || err)}</span>`);
        }
      });
    }
  }

  async function loadConfigFromEngine() {
    if (!bridge().rpc) return;
    try {
      om.configData = await bridge().rpc("get_config_options", {});
      renderConfigTab();
      renderCustomTab();
    } catch (err) {
      setStatus(`Failed to load config: ${err.message || err}`);
    }
  }

  async function loadOAuthStatus() {
    try {
      const r = await fetch("/api/import/status");
      const j = await r.json();
      om.oauthStatus = (j && (j.result || j)) || null;
      renderOptionsTab();
    } catch (_) {
      om.oauthStatus = { connected: false, message: "Auth endpoint unavailable." };
      renderOptionsTab();
    }
  }

  async function generateExportCode() {
    if (!bridge().rpc) return;
    setStatus("Generating PoB2 share code…");
    try {
      om.exportData = await bridge().rpc("export_build_code", {});
      renderExportTab();
      setStatus(`Generated share code for ${om.exportData.name || "build"}.`);
    } catch (err) {
      setStatus(`Export error: ${err.message || err}`);
      showToast(`<span class="txt-neg">Export failed: ${esc(err.message || err)}</span>`);
    }
  }

  function switchTab(tabName) {
    const valid = ["config", "custom", "options", "export"];
    const target = valid.includes(tabName) ? tabName : "config";
    om.activeTab = target;
    if (!om.backdrop) return;
    om.backdrop.querySelectorAll(".om-tab").forEach((b) => {
      b.classList.toggle("active", b.dataset.omTab === target);
    });
    om.backdrop.querySelectorAll(".om-pane").forEach((p) => {
      p.classList.toggle("active", p.id === `omPane-${target}`);
    });
    if (target === "config" || target === "custom") {
      if (!om.configData) loadConfigFromEngine();
      else {
        if (target === "config") {
          const cfgPane = om.backdrop.querySelector("#omPane-config");
          if (!isConfigInputActive(cfgPane)) renderConfigTab();
        }
        if (target === "custom" && !om.backdrop.querySelector("#omCustomModsText")) {
          renderCustomTab();
        }
      }
    } else if (target === "options") {
      renderOptionsTab();
      loadOAuthStatus();
    } else if (target === "export") {
      renderExportTab();
      generateExportCode();
    }
  }

  function init() {
    if (om.initialized) return;
    om.initialized = true;
    injectStyles();
    buildDom();
  }

  function open(tabName) {
    if (!om.initialized) init();
    clearDebounceTimers();
    om.draggingSlider = false;
    om.pendingConfigRender = false;
    om.isOpen = true;
    om.configData = null;
    om.exportData = null;
    const customPane = om.backdrop && om.backdrop.querySelector("#omPane-custom");
    if (customPane) customPane.innerHTML = "";
    const st = bridge().getState && bridge().getState();
    const sub = om.backdrop.querySelector("#omBuildSub");
    if (sub && st) {
      sub.textContent = `${st.buildName || "Build"} · Rev #${st.outputRevision || 0}`;
    }
    om.backdrop.classList.remove("hidden");
    switchTab(tabName || om.activeTab || "config");
  }

  function close() {
    clearDebounceTimers();
    om.draggingSlider = false;
    om.pendingConfigRender = false;
    om.isOpen = false;
    if (om.backdrop) om.backdrop.classList.add("hidden");
  }

  window.OptionsModal = {
    init,
    open,
    close,
  };
})();
