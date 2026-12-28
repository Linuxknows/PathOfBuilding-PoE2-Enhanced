/* PoE 2 Build Studio — Built-in Debugger, Performance Profiler & Live Build Audit Drawer */
(function () {
  "use strict";

  const dv = {
    initialized: false,
    isOpen: false,
    activeTab: "logs",
    backdrop: null,
    serverLogs: null,
    auditData: null,
    auditLoading: false,
    logFilter: "all",
    logSearch: "",
    rpcSortKey: "ts",
    rpcSortDir: -1,
    fallbackClientLogs: [],
    fallbackAssetErrors: [],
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

  function fmtNum(n, dec) {
    if (bridge().fmtNum) return bridge().fmtNum(n, dec);
    const v = Number(n || 0);
    if (!Number.isFinite(v)) return "0";
    return dec != null ? v.toLocaleString(undefined, { maximumFractionDigits: dec, minimumFractionDigits: dec }) : Math.round(v).toLocaleString();
  }

  function showToast(html) {
    if (bridge().showToast) bridge().showToast(html);
  }

  async function copyText(text, label) {
    const val = String(text || "");
    if (!val) return;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(val);
        showToast(`<span class="txt-pos">Copied ${esc(label || "report")} to clipboard</span>`);
        return;
      }
    } catch (_) {}
    try {
      const ta = document.createElement("textarea");
      ta.value = val;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      showToast(`<span class="txt-pos">Copied ${esc(label || "report")} to clipboard</span>`);
    } catch (err) {
      showToast(`<span class="txt-neg">Copy failed: ${esc(err.message || err)}</span>`);
    }
  }

  function getTelemetry() {
    if (typeof bridge().getDebugTelemetry === "function") {
      return bridge().getDebugTelemetry() || {};
    }
    return {
      startupMs: null,
      rpcCalls: [],
      clientErrors: dv.fallbackClientLogs,
      assetErrors: dv.fallbackAssetErrors,
    };
  }

  function clearClientLogs() {
    if (typeof bridge().clearDebugTelemetry === "function") {
      bridge().clearDebugTelemetry();
    } else {
      const tel = getTelemetry();
      if (typeof tel.clear === "function") {
        tel.clear();
      } else {
        if (Array.isArray(tel.clientErrors)) tel.clientErrors.length = 0;
        if (Array.isArray(tel.errors)) tel.errors.length = 0;
        if (Array.isArray(tel.consoleLogs)) tel.consoleLogs.length = 0;
        if (Array.isArray(tel.assetErrors)) tel.assetErrors.length = 0;
      }
    }
    dv.fallbackClientLogs.length = 0;
    dv.fallbackAssetErrors.length = 0;
    updateBadge();
    renderLogsTab();
    renderPerfTab();
  }

  function installFallbackErrorHooks() {
    if (typeof bridge().getDebugTelemetry === "function") return;
    if (window.__pob2DebugFallbackHooks) return;
    window.__pob2DebugFallbackHooks = true;
    window.addEventListener("error", (ev) => {
      if (ev.target && ev.target !== window && (ev.target.src || ev.target.href)) {
        dv.fallbackAssetErrors.push({
          ts: Date.now(),
          level: "error",
          source: "asset",
          message: `Failed to load ${ev.target.tagName || "asset"}: ${ev.target.src || ev.target.href}`,
        });
      } else {
        dv.fallbackClientLogs.push({
          ts: Date.now(),
          level: "error",
          source: "window.onerror",
          message: ev.message || "Uncaught script error",
          detail: ev.filename ? `${ev.filename}:${ev.lineno || 0}` : "",
        });
      }
      updateBadge();
    }, true);
    window.addEventListener("unhandledrejection", (ev) => {
      dv.fallbackClientLogs.push({
        ts: Date.now(),
        level: "error",
        source: "promise",
        message: String(ev.reason && (ev.reason.message || ev.reason) || "Unhandled promise rejection"),
      });
      updateBadge();
    });
  }

  function getClientErrorCount() {
    const tel = getTelemetry();
    const errs = tel.clientErrors || tel.errors || [];
    const assets = tel.assetErrors || [];
    let cnt = 0;
    for (let i = 0; i < errs.length; i++) {
      const lv = String(errs[i].level || "error").toLowerCase();
      if (lv === "error" || lv === "err") cnt++;
    }
    cnt += assets.length;
    return cnt;
  }

  function updateBadge() {
    const count = getClientErrorCount();
    const tabCnt = dv.backdrop && dv.backdrop.querySelector("#dvLogErrPill");
    if (tabCnt) {
      tabCnt.textContent = String(count);
      tabCnt.classList.toggle("hidden", count === 0);
    }
    // When app.js supplies StudioBridge.getDebugTelemetry, app.js owns #debugBadge (including .warn-only state).
    if (typeof bridge().getDebugTelemetry !== "function") {
      const badges = document.querySelectorAll("#debugErrorBadge, #debugBadge, .debug-badge-count");
      badges.forEach((b) => {
        b.textContent = count > 99 ? "99+" : String(count);
        b.classList.toggle("hidden", count === 0);
      });
    }
  }

  function injectStyles() {
    if (document.getElementById("debugViewStyles")) return;
    const style = document.createElement("style");
    style.id = "debugViewStyles";
    style.textContent = `
      .dv-backdrop {
        position: fixed;
        inset: 0;
        background: rgba(5, 6, 10, 0.72);
        backdrop-filter: blur(3px);
        z-index: 9300;
        display: flex;
        justify-content: flex-end;
      }
      .dv-backdrop.hidden { display: none !important; }
      .dv-drawer {
        width: min(980px, 94vw);
        height: 100vh;
        background: linear-gradient(180deg, #131620 0%, #0b0d13 100%);
        border-left: 1px solid var(--border-gold, #5e4b2c);
        box-shadow: -16px 0 48px rgba(0, 0, 0, 0.85);
        display: flex;
        flex-direction: column;
        color: var(--text-main, #e4e0d5);
      }
      .dv-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 11px 16px;
        background: linear-gradient(180deg, #1a1813 0%, #12151e 100%);
        border-bottom: 1px solid var(--border-gold, #5e4b2c);
      }
      .dv-title {
        display: flex;
        align-items: center;
        gap: 9px;
        font-family: Georgia, "Times New Roman", serif;
        font-size: 15px;
        font-weight: 700;
        color: var(--gold-bright, #f5d89a);
      }
      .dv-tabs {
        display: flex;
        align-items: center;
        gap: 5px;
        padding: 8px 14px 0 14px;
        background: #0e1017;
        border-bottom: 1px solid var(--border-dim, #262a36);
      }
      .dv-tab {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        background: transparent;
        border: 1px solid transparent;
        border-bottom: none;
        border-radius: 5px 5px 0 0;
        color: var(--text-muted, #938e82);
        padding: 7px 13px;
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
      }
      .dv-tab:hover { color: #fff; background: rgba(255,255,255,0.03); }
      .dv-tab.active {
        background: #141824;
        border-color: var(--border-gold, #5e4b2c);
        color: var(--gold-bright, #f5d89a);
        position: relative;
        top: 1px;
      }
      .dv-pill {
        background: #a82a2a;
        color: #fff;
        font-size: 10px;
        font-weight: 700;
        border-radius: 99px;
        padding: 1px 6px;
      }
      .dv-body {
        flex: 1;
        overflow-y: auto;
        padding: 13px 16px 18px 16px;
        user-select: text;
      }
      .dv-pane { display: none; }
      .dv-pane.active { display: block; }
      .dv-toolbar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        flex-wrap: wrap;
        margin-bottom: 10px;
      }
      .dv-filter-pills { display: flex; gap: 5px; flex-wrap: wrap; }
      .dv-log-list {
        display: flex;
        flex-direction: column;
        gap: 5px;
        font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
        font-size: 11.5px;
      }
      .dv-log-row {
        display: grid;
        grid-template-columns: 74px 74px 1fr;
        gap: 8px;
        align-items: start;
        padding: 6px 9px;
        border-radius: 4px;
        background: #10131c;
        border: 1px solid #222634;
        border-left-width: 3px;
      }
      .dv-log-row.lvl-error { border-left-color: var(--neg, #f06565); background: rgba(240, 101, 101, 0.07); }
      .dv-log-row.lvl-warn { border-left-color: var(--warn, #e9a94c); background: rgba(233, 169, 76, 0.06); }
      .dv-log-row.lvl-server { border-left-color: #69b8f5; }
      .dv-log-row.lvl-asset { border-left-color: #c676f0; }
      .dv-log-ts { color: var(--text-dim, #68645c); font-size: 10.5px; }
      .dv-log-src {
        font-size: 10px;
        text-transform: uppercase;
        font-weight: 700;
        padding: 1px 5px;
        border-radius: 3px;
        text-align: center;
        background: #1a1f2e;
        color: var(--text-muted, #938e82);
      }
      .dv-log-row.lvl-error .dv-log-src { background: rgba(240,101,101,0.2); color: #ff9a9a; }
      .dv-log-row.lvl-warn .dv-log-src { background: rgba(233,169,76,0.2); color: #f6c978; }
      .dv-log-msg { word-break: break-word; white-space: pre-wrap; }

      /* KPI Cards */
      .dv-kpi-grid {
        display: grid;
        grid-template-columns: repeat(6, minmax(0, 1fr));
        gap: 8px;
        margin-bottom: 12px;
      }
      @media (max-width: 820px) {
        .dv-kpi-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
      }
      .dv-kpi {
        background: #121621;
        border: 1px solid #282d3d;
        border-radius: 6px;
        padding: 8px 10px;
      }
      .dv-kpi-lbl { font-size: 10px; text-transform: uppercase; letter-spacing: 0.4px; color: var(--text-muted, #938e82); }
      .dv-kpi-val { font-size: 16px; font-weight: 700; margin-top: 3px; font-variant-numeric: tabular-nums; color: var(--gold-bright, #f5d89a); }
      .dv-kpi-val.ok { color: var(--pos, #5bd98b); }
      .dv-kpi-val.warn { color: var(--warn, #e9a94c); }
      .dv-kpi-val.bad { color: var(--neg, #f06565); }

      /* RPC Table */
      .dv-table {
        width: 100%;
        border-collapse: collapse;
        font-size: 11.5px;
      }
      .dv-table th {
        text-align: left;
        padding: 6px 8px;
        background: #11141e;
        border-bottom: 1px solid var(--border-gold, #5e4b2c);
        color: var(--gold, #d6b271);
        font-size: 11px;
        text-transform: uppercase;
        letter-spacing: 0.4px;
        cursor: pointer;
        user-select: none;
      }
      .dv-table th:hover { color: var(--gold-bright, #f5d89a); }
      .dv-table td {
        padding: 5px 8px;
        border-bottom: 1px solid #1e2230;
        font-variant-numeric: tabular-nums;
      }
      .dv-table tr:hover td { background: rgba(255,255,255,0.025); }
      .dv-ms {
        display: inline-block;
        padding: 1px 7px;
        border-radius: 99px;
        font-weight: 700;
        font-size: 11px;
      }
      .dv-ms.fast { background: rgba(91,217,139,0.16); color: #6be89c; }
      .dv-ms.med { background: rgba(233,169,76,0.18); color: #f4c26b; }
      .dv-ms.slow { background: rgba(240,101,101,0.22); color: #ff8e8e; }

      /* Audit Cards */
      .dv-card {
        background: #12151f;
        border: 1px solid #262b3a;
        border-radius: 6px;
        padding: 11px 13px;
        margin-bottom: 12px;
      }
      .dv-card-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        font-size: 11.5px;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.5px;
        color: var(--gold, #d6b271);
        padding-bottom: 6px;
        margin-bottom: 8px;
        border-bottom: 1px solid rgba(255,255,255,0.06);
      }
      .dv-skill-grid {
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: 8px;
      }
      @media (max-width: 720px) {
        .dv-skill-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      }
      .dv-stat-cell {
        background: #0d1018;
        border: 1px solid #222634;
        border-radius: 4px;
        padding: 6px 8px;
      }
      .dv-stat-cell .k { font-size: 10px; color: var(--text-muted, #938e82); text-transform: uppercase; }
      .dv-stat-cell .v { font-size: 13px; font-weight: 700; color: var(--text-main, #e4e0d5); margin-top: 2px; }
      .dv-finding {
        display: flex;
        gap: 9px;
        align-items: flex-start;
        padding: 7px 9px;
        border-radius: 5px;
        background: #0e1119;
        border: 1px solid #232736;
        margin-bottom: 6px;
      }
      .dv-sev {
        font-size: 10px;
        font-weight: 700;
        text-transform: uppercase;
        padding: 2px 6px;
        border-radius: 3px;
        flex-shrink: 0;
        margin-top: 1px;
      }
      .dv-sev.error { background: rgba(240,101,101,0.22); color: #ff9494; border: 1px solid #7a2d2d; }
      .dv-sev.warn { background: rgba(233,169,76,0.20); color: #f5c66e; border: 1px solid #755320; }
      .dv-sev.info { background: rgba(102,184,245,0.16); color: #8ecfff; border: 1px solid #265173; }
      .dv-unsup-group {
        background: #0e1119;
        border: 1px solid #252a38;
        border-radius: 5px;
        margin-bottom: 8px;
        overflow: hidden;
      }
      .dv-unsup-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 6px 10px;
        background: #151926;
        border-bottom: 1px solid #232838;
        font-size: 12px;
        font-weight: 600;
        color: var(--gold-bright, #f5d89a);
      }
      .dv-unsup-line {
        display: flex;
        align-items: baseline;
        justify-content: space-between;
        gap: 10px;
        padding: 5px 10px;
        border-bottom: 1px solid rgba(255,255,255,0.04);
        font-size: 11.5px;
      }
      .dv-unsup-line:last-child { border-bottom: none; }
      .dv-unsup-reason {
        font-size: 10.5px;
        color: #f49b9b;
        background: rgba(240,101,101,0.12);
        padding: 1px 6px;
        border-radius: 3px;
        flex-shrink: 0;
      }
      .dv-foot {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding: 10px 16px;
        background: #0f1118;
        border-top: 1px solid var(--border-dim, #262a36);
      }
    `;
    document.head.appendChild(style);
  }

  function buildDom() {
    if (dv.backdrop) return;
    const backdrop = document.createElement("div");
    backdrop.id = "debugViewBackdrop";
    backdrop.className = "dv-backdrop hidden";
    backdrop.innerHTML = `
      <div class="dv-drawer" role="dialog" aria-modal="true" aria-label="Plan of Exile 2 Debugger">
        <div class="dv-head">
          <div class="dv-title">
            <span>🛠 Plan of Exile 2 Debugger &amp; Diagnostics</span>
          </div>
          <div style="display:flex;gap:6px;align-items:center">
            <button type="button" class="poe-btn xs" id="dvBtnRefreshAll">↻ Refresh</button>
            <button type="button" class="poe-btn xs" id="dvBtnClose">✕</button>
          </div>
        </div>
        <div class="dv-tabs" id="dvTabs">
          <button type="button" class="dv-tab active" data-dv-tab="logs">
            Errors &amp; Logs <span id="dvLogErrPill" class="dv-pill hidden">0</span>
          </button>
          <button type="button" class="dv-tab" data-dv-tab="perf">RPC &amp; Performance Profiler</button>
          <button type="button" class="dv-tab" data-dv-tab="audit">Build &amp; Engine Audit</button>
        </div>
        <div class="dv-body">
          <div class="dv-pane active" id="dvPane-logs"></div>
          <div class="dv-pane" id="dvPane-perf"></div>
          <div class="dv-pane" id="dvPane-audit"></div>
        </div>
        <div class="dv-foot">
          <span id="dvFootStatus" style="font-size:11px;color:var(--text-muted)">Ready</span>
          <div style="display:flex;gap:8px">
            <button type="button" class="poe-btn sm" id="dvBtnCopyReport">Copy Full Debug Report</button>
            <button type="button" class="poe-btn sm gold" id="dvBtnSaveSnapshot">Save Debug Snapshot</button>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(backdrop);
    dv.backdrop = backdrop;

    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) close();
    });
    backdrop.querySelector("#dvBtnClose").addEventListener("click", close);
    backdrop.querySelector("#dvBtnRefreshAll").addEventListener("click", refreshActiveTab);
    backdrop.querySelector("#dvTabs").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-dv-tab]");
      if (!btn) return;
      switchTab(btn.dataset.dvTab);
    });
    backdrop.querySelector("#dvBtnCopyReport").addEventListener("click", copyFullReport);
    backdrop.querySelector("#dvBtnSaveSnapshot").addEventListener("click", saveDebugSnapshot);

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && dv.isOpen) close();
    });
  }

  function setFootStatus(msg) {
    const el = dv.backdrop && dv.backdrop.querySelector("#dvFootStatus");
    if (el) el.textContent = msg;
  }

  function fmtTime(ts) {
    if (!ts) return "—";
    try {
      const d = new Date(ts > 1e12 ? ts : ts * 1000);
      return d.toTimeString().slice(0, 8);
    } catch (_) {
      return String(ts);
    }
  }

  function collectUnifiedLogs() {
    const items = [];
    const tel = getTelemetry();
    const rawClientErrs = tel.clientErrors || tel.errors || [];
    const isNewestFirstErrs =
      (Array.isArray(tel.errors) && rawClientErrs === tel.errors) ||
      (rawClientErrs.length >= 2 &&
        Number(rawClientErrs[0]?.ts || rawClientErrs[0]?.time || 0) >
          Number(rawClientErrs[rawClientErrs.length - 1]?.ts || rawClientErrs[rawClientErrs.length - 1]?.time || 0));
    const clientErrs = isNewestFirstErrs ? rawClientErrs.slice().reverse() : rawClientErrs;
    for (let i = 0; i < clientErrs.length; i++) {
      const e = clientErrs[i];
      const lv = String(e.level || "error").toLowerCase();
      const src = String(e.source || e.kind || "client");
      const isAsset = src.toLowerCase() === "asset";
      items.push({
        ts: e.ts || e.time || 0,
        level: isAsset ? "asset" : (lv.includes("warn") ? "warn" : "error"),
        source: src,
        message: `${e.message || e.msg || ""}${e.detail ? "\n" + e.detail : ""}`.trim(),
        bucket: isAsset ? "asset" : (lv.includes("warn") ? "warn" : "error"),
      });
    }
    const consoleLogs = tel.consoleLogs || [];
    for (let i = 0; i < consoleLogs.length; i++) {
      const c = consoleLogs[i];
      const lv = String(c.level || "warn").toLowerCase();
      items.push({
        ts: c.ts || c.time || 0,
        level: lv.includes("err") ? "error" : "warn",
        source: `console.${lv}`,
        message: String(c.message || c.msg || ""),
        bucket: lv.includes("err") ? "error" : "warn",
      });
    }
    const assetErrs = tel.assetErrors || [];
    for (let i = 0; i < assetErrs.length; i++) {
      const a = assetErrs[i];
      items.push({
        ts: a.ts || a.time || 0,
        level: "asset",
        source: "asset",
        message: a.message || `Broken asset: ${a.url || a.src || "unknown"}`,
        bucket: "asset",
      });
    }
    const srv = dv.serverLogs || {};
    const pushSrv = (arr, srcName) => {
      if (!Array.isArray(arr)) return;
      for (let i = 0; i < arr.length; i++) {
        const entry = arr[i];
        if (typeof entry === "string") {
          const low = entry.toLowerCase();
          items.push({
            ts: 0,
            level: low.includes("error") || low.includes("traceback") ? "error" : (low.includes("warn") ? "warn" : "server"),
            source: srcName,
            message: entry,
            bucket: "server",
          });
        } else if (entry && typeof entry === "object") {
          const msg = String(entry.message || entry.line || entry.text || "");
          const low = String(entry.level || msg).toLowerCase();
          items.push({
            ts: entry.ts || entry.time || 0,
            level: low.includes("err") ? "error" : (low.includes("warn") ? "warn" : "server"),
            source: entry.source || srcName,
            message: msg,
            bucket: "server",
          });
        }
      }
    };
    pushSrv(srv.server_logs || srv.serverLogs || srv.logs, "server");
    pushSrv(srv.engineLogs || srv.engine_logs || srv.engine_stderr || srv.engineStderr || srv.lua_logs || srv.luaLogs, "luajit");
    return items;
  }

  async function fetchServerLogs() {
    try {
      const r = await fetch("/api/debug/logs");
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const j = await r.json();
      dv.serverLogs = (j && (j.result || j)) || {};
    } catch (err) {
      dv.serverLogs = { server_logs: [`[debug] /api/debug/logs unavailable: ${err.message || err}`] };
    }
  }

  function buildFilteredLogsHtml(all) {
    const q = dv.logSearch.trim().toLowerCase();
    const filtered = all.filter((it) => {
      if (dv.logFilter === "error" && it.level !== "error") return false;
      if (dv.logFilter === "warn" && it.level !== "warn") return false;
      if (dv.logFilter === "server" && it.bucket !== "server") return false;
      if (dv.logFilter === "asset" && it.bucket !== "asset") return false;
      if (q && !(it.message.toLowerCase().includes(q) || it.source.toLowerCase().includes(q))) return false;
      return true;
    });
    if (filtered.length === 0) {
      return `<div style="padding:24px;text-align:center;color:var(--text-muted);background:#0f121a;border-radius:6px;border:1px solid #222634">No log entries match the current filter.</div>`;
    }
    return filtered.slice(-300).reverse().map((it) => `
      <div class="dv-log-row lvl-${esc(it.level)}">
        <span class="dv-log-ts">${esc(fmtTime(it.ts))}</span>
        <span class="dv-log-src">${esc(it.source)}</span>
        <div class="dv-log-msg">${esc(it.message)}</div>
      </div>
    `).join("");
  }

  function renderLogListOnly() {
    const listEl = dv.backdrop && dv.backdrop.querySelector("#dvPane-logs .dv-log-list");
    if (!listEl) return;
    listEl.innerHTML = buildFilteredLogsHtml(collectUnifiedLogs());
  }

  function renderLogsTab() {
    const pane = dv.backdrop && dv.backdrop.querySelector("#dvPane-logs");
    if (!pane) return;
    const all = collectUnifiedLogs();

    pane.innerHTML = `
      <div class="dv-toolbar">
        <div class="dv-filter-pills">
          ${[
            { id: "all", label: `All (${all.length})` },
            { id: "error", label: "Errors" },
            { id: "warn", label: "Warnings" },
            { id: "server", label: "Server / LuaJIT" },
            { id: "asset", label: "Assets" },
          ].map((f) => `<button type="button" class="poe-btn xs seg ${dv.logFilter === f.id ? "active" : ""}" data-log-filter="${f.id}">${esc(f.label)}</button>`).join("")}
        </div>
        <div style="display:flex;gap:6px;align-items:center">
          <input type="text" class="poe-input sm" id="dvLogSearch" placeholder="Filter logs…" value="${esc(dv.logSearch)}" style="width:185px" />
          <button type="button" class="poe-btn xs" id="dvBtnClearClient">Clear Client Logs</button>
        </div>
      </div>
      <div class="dv-log-list">${buildFilteredLogsHtml(all)}</div>
    `;

    pane.querySelectorAll("[data-log-filter]").forEach((b) => {
      b.addEventListener("click", () => {
        dv.logFilter = b.dataset.logFilter;
        renderLogsTab();
      });
    });
    const srch = pane.querySelector("#dvLogSearch");
    if (srch) {
      srch.addEventListener("input", () => {
        dv.logSearch = srch.value;
        renderLogListOnly();
      });
    }
    const clr = pane.querySelector("#dvBtnClearClient");
    if (clr) clr.addEventListener("click", clearClientLogs);
  }

  function renderPerfTab() {
    const pane = dv.backdrop && dv.backdrop.querySelector("#dvPane-perf");
    if (!pane) return;
    const tel = getTelemetry();
    const srv = dv.serverLogs || {};
    const rpcs = (Array.isArray(tel.rpcs) && tel.rpcs.length)
      ? tel.rpcs.slice()
      : (Array.isArray(tel.rpcCalls) && tel.rpcCalls.length)
        ? tel.rpcCalls.slice()
        : (Array.isArray(srv.recentRpcs) ? srv.recentRpcs.slice() : (Array.isArray(srv.recent_rpcs) ? srv.recent_rpcs.slice() : []));

    const startupMs = srv.startup_ms ?? srv.startupMs ?? tel.startupMs;
    const pyRssMb = srv.python_rss_mb ?? srv.rss_mb ?? srv.pythonRssMb ?? (srv.pythonRssKb ? (srv.pythonRssKb / 1024) : null);
    const luaMemKb = (dv.auditData && dv.auditData.luaMemKb) ?? srv.luaRssKb ?? srv.lua_mem_kb ?? srv.luaMemKb;
    const clientErrs = getClientErrorCount();

    let totalMs = 0;
    let slowCount = 0;
    for (let i = 0; i < rpcs.length; i++) {
      const ms = Number(rpcs[i].ms ?? rpcs[i].durationMs ?? rpcs[i].duration_ms ?? 0);
      totalMs += ms;
      if (ms > 150) slowCount++;
    }
    const avgMs = rpcs.length > 0 ? totalMs / rpcs.length : 0;

    rpcs.sort((a, b) => {
      const k = dv.rpcSortKey;
      let va, vb;
      if (k === "ms") {
        va = Number(a.ms ?? a.durationMs ?? a.duration_ms ?? 0);
        vb = Number(b.ms ?? b.durationMs ?? b.duration_ms ?? 0);
      } else if (k === "method") {
        va = String(a.method || "");
        vb = String(b.method || "");
        return va.localeCompare(vb) * dv.rpcSortDir;
      } else if (k === "ok") {
        va = a.ok === false ? 0 : 1;
        vb = b.ok === false ? 0 : 1;
      } else {
        va = Number(a.ts || a.time || 0);
        vb = Number(b.ts || b.time || 0);
      }
      return (va - vb) * dv.rpcSortDir;
    });

    const msClass = (ms) => (ms < 50 ? "fast" : ms <= 250 ? "med" : "slow");

    pane.innerHTML = `
      <div class="dv-kpi-grid">
        <div class="dv-kpi">
          <div class="dv-kpi-lbl">Cold Startup</div>
          <div class="dv-kpi-val">${startupMs != null ? esc(fmtNum(startupMs, 0)) + " ms" : "—"}</div>
        </div>
        <div class="dv-kpi">
          <div class="dv-kpi-lbl">Avg RPC (${rpcs.length})</div>
          <div class="dv-kpi-val ${avgMs < 50 ? "ok" : avgMs > 250 ? "bad" : "warn"}">${rpcs.length ? esc(avgMs.toFixed(1)) + " ms" : "—"}</div>
        </div>
        <div class="dv-kpi">
          <div class="dv-kpi-lbl">Slow (&gt;150ms)</div>
          <div class="dv-kpi-val ${slowCount > 0 ? "warn" : "ok"}">${esc(slowCount)}</div>
        </div>
        <div class="dv-kpi">
          <div class="dv-kpi-lbl">Python RSS</div>
          <div class="dv-kpi-val">${pyRssMb != null ? esc(Number(pyRssMb).toFixed(1)) + " MB" : "—"}</div>
        </div>
        <div class="dv-kpi">
          <div class="dv-kpi-lbl">LuaJIT Mem</div>
          <div class="dv-kpi-val">${luaMemKb != null ? esc(fmtNum(luaMemKb, 0)) + " KB" : "—"}</div>
        </div>
        <div class="dv-kpi">
          <div class="dv-kpi-lbl">Client Errors</div>
          <div class="dv-kpi-val ${clientErrs > 0 ? "bad" : "ok"}">${esc(clientErrs)}</div>
        </div>
      </div>

      <div class="dv-card" style="padding:0;overflow:hidden">
        <table class="dv-table">
          <thead>
            <tr>
              <th data-sort="ts" style="width:82px">Time</th>
              <th data-sort="method">RPC Method</th>
              <th data-sort="ms" style="width:96px">Duration</th>
              <th data-sort="ok" style="width:74px">Status</th>
              <th>Params Summary</th>
            </tr>
          </thead>
          <tbody>
            ${rpcs.length === 0
              ? `<tr><td colspan="5" style="text-align:center;padding:18px;color:var(--text-muted)">No RPC calls recorded yet.</td></tr>`
              : rpcs.slice(0, 120).map((r) => {
                  const ms = Number(r.ms ?? r.durationMs ?? r.duration_ms ?? 0);
                  const ok = r.ok !== false && !r.error;
                  let pSum = r.paramsSummary || "";
                  if (!pSum && r.params) {
                    try {
                      pSum = typeof r.params === "string" ? r.params : JSON.stringify(r.params);
                    } catch (_) {}
                  }
                  if (pSum.length > 90) pSum = pSum.slice(0, 87) + "…";
                  return `
                    <tr>
                      <td style="color:var(--text-dim)">${esc(fmtTime(r.ts || r.time))}</td>
                      <td style="font-family:monospace;color:var(--gold-bright)">${esc(r.method || "—")}</td>
                      <td><span class="dv-ms ${msClass(ms)}">${esc(ms.toFixed(1))} ms</span></td>
                      <td style="color:${ok ? "var(--pos)" : "var(--neg)"};font-weight:600">${ok ? "OK" : "ERR"}</td>
                      <td style="font-family:monospace;color:var(--text-muted);font-size:11px">${esc(r.error ? `ERR: ${r.error}` : pSum)}</td>
                    </tr>
                  `;
                }).join("")}
          </tbody>
        </table>
      </div>
    `;

    pane.querySelectorAll("th[data-sort]").forEach((th) => {
      th.addEventListener("click", () => {
        const k = th.dataset.sort;
        if (dv.rpcSortKey === k) dv.rpcSortDir *= -1;
        else {
          dv.rpcSortKey = k;
          dv.rpcSortDir = k === "method" ? 1 : -1;
        }
        renderPerfTab();
      });
    });
  }

  async function runAudit() {
    if (!bridge().rpc) return;
    dv.auditLoading = true;
    renderAuditTab();
    setFootStatus("Running live PoB2 engine audit…");
    try {
      dv.auditData = await bridge().rpc("debug_audit", {});
      setFootStatus(`Audit complete — ${dv.auditData.totalUnsupported || 0} unsupported mod(s), ${(dv.auditData.buildFindings || []).length} finding(s).`);
    } catch (err) {
      setFootStatus(`Audit failed: ${err.message || err}`);
      showToast(`<span class="txt-neg">Audit failed: ${esc(err.message || err)}</span>`);
    } finally {
      dv.auditLoading = false;
      renderAuditTab();
      renderPerfTab();
    }
  }

  function renderAuditTab() {
    const pane = dv.backdrop && dv.backdrop.querySelector("#dvPane-audit");
    if (!pane) return;
    const d = dv.auditData;

    if (dv.auditLoading && !d) {
      pane.innerHTML = `<div style="padding:26px;text-align:center;color:var(--text-muted)">Scanning equipped gear, allocated passives, gems, and PoB2 calculation output…</div>`;
      return;
    }

    if (!d) {
      pane.innerHTML = `
        <div style="padding:26px;text-align:center">
          <button type="button" class="poe-btn gold" id="dvBtnRunAuditEmpty">↻ Run Live Build &amp; Engine Audit</button>
        </div>
      `;
      pane.querySelector("#dvBtnRunAuditEmpty").addEventListener("click", runAudit);
      return;
    }

    const ms = d.mainSkillBreakdown || {};
    const findings = d.buildFindings || [];
    const unsup = d.unsupportedMods || [];
    const cs = d.cacheStats || {};

    // Group unsupported modifiers by source
    const grouped = new Map();
    for (let i = 0; i < unsup.length; i++) {
      const u = unsup[i];
      const key = `${u.category || "other"}::${u.source || "Unknown"}`;
      if (!grouped.has(key)) grouped.set(key, { source: u.source || "Unknown", category: u.category || "other", rows: [] });
      grouped.get(key).rows.push(u);
    }

    pane.innerHTML = `
      <div class="dv-toolbar">
        <div style="font-size:12px;color:var(--text-muted)">
          Build: <b style="color:var(--gold-bright)">${esc(d.buildName || "Build")}</b>
          · Rev #${esc(d.outputRevision || 0)}
          · LuaJIT: <b>${esc(fmtNum(d.luaMemKb || 0))} KB</b>
          · Gear: ${esc(cs.equippedCount || 0)} · Passives: ${esc(cs.allocatedNodes || 0)} · Skills: ${esc(cs.skillGroupCount || 0)}
        </div>
        <button type="button" class="poe-btn sm gold" id="dvBtnRunAudit" ${dv.auditLoading ? "disabled" : ""}>${dv.auditLoading ? "Auditing…" : "↻ Run Audit"}</button>
      </div>

      <!-- Main Skill Breakdown -->
      <div class="dv-card">
        <div class="dv-card-head">
          <span>Main Skill Calculation Breakdown — ${esc(ms.name || "None")}${ms.partName ? " (" + esc(ms.partName) + ")" : ""}</span>
          <span style="color:var(--text-muted);font-weight:400">Weapon Set ${esc(ms.weaponSet || 1)} · Repeats: ${esc(fmtNum(ms.repeats || 1, 2))}</span>
        </div>
        <div class="dv-skill-grid">
          <div class="dv-stat-cell"><div class="k">Combined DPS</div><div class="v" style="color:var(--gold-bright)">${esc(fmtNum(ms.combinedDps, 1))}</div></div>
          <div class="dv-stat-cell"><div class="k">Hit DPS</div><div class="v">${esc(fmtNum(ms.hitDps, 1))}</div></div>
          <div class="dv-stat-cell"><div class="k">DoT DPS</div><div class="v" style="color:var(--pos)">${esc(fmtNum(ms.dotDps, 1))}</div></div>
          <div class="dv-stat-cell"><div class="k">Attack / Cast Rate</div><div class="v">${esc(Number(ms.speed || 0).toFixed(2))}/s</div></div>
          <div class="dv-stat-cell"><div class="k">Hit Chance</div><div class="v">${esc(Number(ms.hitChance || 0).toFixed(1))}%</div></div>
          <div class="dv-stat-cell"><div class="k">Crit Chance</div><div class="v">${esc(Number(ms.critChance || 0).toFixed(2))}%</div></div>
          <div class="dv-stat-cell"><div class="k">Poison Stacks</div><div class="v">${esc(Number(ms.poisonStacks || 0).toFixed(1))} / ${esc(fmtNum(ms.maxPoisonStacks || 0, 0))}</div></div>
          <div class="dv-stat-cell"><div class="k">Mana Cost / s</div><div class="v" style="color:var(--mana)">${esc(fmtNum(ms.manaCost || 0, 0))} (${esc(Number(ms.manaPerSec || 0).toFixed(1))}/s)</div></div>
        </div>
      </div>

      <!-- Build & Calculation Findings -->
      <div class="dv-card">
        <div class="dv-card-head">
          <span>Build &amp; Calculation Findings</span>
          <span>${esc(findings.length)} item(s)</span>
        </div>
        ${findings.length === 0
          ? `<div style="color:var(--pos);font-size:12px">✓ No build issues detected.</div>`
          : findings.map((f) => `
            <div class="dv-finding">
              <span class="dv-sev ${esc(f.severity || "info")}">${esc(f.severity || "info")}</span>
              <div>
                <div style="font-weight:600;font-size:12px;color:var(--text-main)">
                  ${esc(f.title || "")}
                  <span style="font-size:10.5px;color:var(--text-muted);font-weight:400;margin-left:6px">[${esc(f.category || "General")}]</span>
                </div>
                <div style="font-size:11.5px;color:var(--text-muted);margin-top:2px">${esc(f.detail || "")}</div>
              </div>
            </div>
          `).join("")}
      </div>

      <!-- Unsupported / Unparsed Modifiers -->
      <div class="dv-card">
        <div class="dv-card-head">
          <span>Unsupported / Unparsed Modifiers</span>
          <span style="color:${(d.totalUnsupported || 0) > 0 ? "var(--warn)" : "var(--pos)"}">${esc(d.totalUnsupported || 0)} total${d.totalUnsupported > unsup.length ? ` (showing ${unsup.length})` : ""}</span>
        </div>
        ${grouped.size === 0
          ? `<div style="color:var(--pos);font-size:12px">✓ Every equipped item mod, allocated passive stat, and active/support gem stat parsed cleanly!</div>`
          : Array.from(grouped.values()).map((g) => `
            <div class="dv-unsup-group">
              <div class="dv-unsup-head">
                <span>${esc(g.source)}</span>
                <span style="font-size:10.5px;color:var(--text-muted);text-transform:uppercase">${esc(g.category)} · ${g.rows.length}</span>
              </div>
              ${g.rows.map((r) => `
                <div class="dv-unsup-line">
                  <span style="font-family:monospace;color:var(--text-main)">${esc(r.line)}</span>
                  <span class="dv-unsup-reason">${esc(r.reason || "Unsupported")}</span>
                </div>
              `).join("")}
            </div>
          `).join("")}
      </div>
    `;

    const btn = pane.querySelector("#dvBtnRunAudit");
    if (btn) btn.addEventListener("click", runAudit);
  }

  function buildMarkdownReport() {
    const tel = getTelemetry();
    const srv = dv.serverLogs || {};
    const d = dv.auditData || {};
    const hasNewestFirstRpcs = Array.isArray(tel.rpcs);
    const rpcs = hasNewestFirstRpcs
      ? tel.rpcs
      : (Array.isArray(tel.rpcCalls) ? tel.rpcCalls : (Array.isArray(srv.recentRpcs) ? srv.recentRpcs : []));
    const slow = rpcs.filter((r) => Number(r.ms ?? r.durationMs ?? 0) > 150);
    const logs = collectUnifiedLogs().filter((l) => l.level === "error" || l.level === "warn");
    const startupMs = srv.startupMs ?? srv.startup_ms ?? tel.startupMs;
    const pyRssMb = srv.python_rss_mb ?? srv.pythonRssMb ?? (srv.pythonRssKb != null ? (srv.pythonRssKb / 1024).toFixed(1) : null);

    const out = [];
    out.push(`# Plan of Exile 2 — Debug Report`);
    out.push(`- **Timestamp:** ${new Date().toISOString()}`);
    out.push(`- **Build:** ${d.buildName || (bridge().getState && bridge().getState()?.buildName) || "Unknown"} (Rev #${d.outputRevision || 0})`);
    out.push(`- **Cold Startup:** ${startupMs ?? "—"} ms | **LuaJIT Mem:** ${d.luaMemKb ?? srv.luaRssKb ?? "—"} KB | **Python RSS:** ${pyRssMb ?? "—"} MB`);
    out.push(`- **Client Errors:** ${getClientErrorCount()} | **RPC Calls:** ${rpcs.length} (${slow.length} slow >150ms)`);
    out.push("");

    if (d.mainSkillBreakdown) {
      const ms = d.mainSkillBreakdown;
      out.push(`## Main Skill Breakdown (${ms.name || "None"})`);
      out.push(`- Combined DPS: ${fmtNum(ms.combinedDps, 1)} (Hit: ${fmtNum(ms.hitDps, 1)}, DoT: ${fmtNum(ms.dotDps, 1)})`);
      out.push(`- Speed: ${Number(ms.speed || 0).toFixed(2)}/s | Hit: ${Number(ms.hitChance || 0).toFixed(1)}% | Crit: ${Number(ms.critChance || 0).toFixed(2)}% | Poison Stacks: ${Number(ms.poisonStacks || 0).toFixed(1)}/${ms.maxPoisonStacks || 0}`);
      out.push("");
    }

    if (logs.length > 0) {
      out.push(`## Errors & Warnings (${logs.length})`);
      logs.slice(-40).forEach((l) => out.push(`- [${l.level.toUpperCase()}][${l.source}] ${l.message.replace(/\n/g, " ")}`));
      out.push("");
    }

    if (slow.length > 0) {
      out.push(`## Slow RPC Calls (>150ms)`);
      const recentSlow = hasNewestFirstRpcs ? slow.slice(0, 25) : slow.slice(-25);
      recentSlow.forEach((r) => out.push(`- \`${r.method}\`: ${Number(r.ms ?? r.durationMs ?? 0).toFixed(1)} ms (${r.ok === false ? "ERR" : "OK"})`));
      out.push("");
    }

    if (Array.isArray(d.buildFindings) && d.buildFindings.length > 0) {
      out.push(`## Build Findings (${d.buildFindings.length})`);
      d.buildFindings.forEach((f) => out.push(`- **[${String(f.severity || "info").toUpperCase()}] ${f.title}** (${f.category}): ${f.detail}`));
      out.push("");
    }

    if (Array.isArray(d.unsupportedMods) && d.unsupportedMods.length > 0) {
      out.push(`## Unsupported / Unparsed Modifiers (${d.totalUnsupported || d.unsupportedMods.length})`);
      d.unsupportedMods.forEach((u) => out.push(`- **${u.source}** (${u.category}): \`${u.line}\` — _${u.reason}_`));
      out.push("");
    }

    return out.join("\n");
  }

  function isAuditStale() {
    const st = bridge().getState && bridge().getState();
    if (!dv.auditData) return true;
    if (st && (dv.auditData.buildName !== st.buildName || dv.auditData.outputRevision !== st.outputRevision)) {
      return true;
    }
    return false;
  }

  async function copyFullReport() {
    if (!dv.serverLogs) {
      await fetchServerLogs();
    }
    if (isAuditStale() && bridge().rpc) {
      await runAudit();
    }
    await copyText(buildMarkdownReport(), "Full Debug Report");
  }

  async function saveDebugSnapshot() {
    setFootStatus("Saving debug snapshot…");
    try {
      if (!dv.serverLogs) {
        await fetchServerLogs();
      }
      if (isAuditStale() && bridge().rpc) {
        try { dv.auditData = await bridge().rpc("debug_audit", {}); } catch (_) {}
      }
      const tel = getTelemetry();
      const srv = dv.serverLogs || {};
      const rpcs = Array.isArray(tel.rpcs)
        ? tel.rpcs.slice(0, 200)
        : (Array.isArray(tel.rpcCalls) ? tel.rpcCalls.slice(-200) : []);
      const payload = {
        timestamp: new Date().toISOString(),
        telemetry: {
          startupMs: srv.startupMs ?? srv.startup_ms ?? tel.startupMs ?? null,
          pythonRssKb: srv.pythonRssKb ?? null,
          rpcs,
          rpcCalls: rpcs,
          clientErrors: tel.clientErrors || tel.errors || [],
          consoleLogs: tel.consoleLogs || [],
          assetErrors: tel.assetErrors || [],
        },
        serverLogs: dv.serverLogs || null,
        audit: dv.auditData || null,
      };
      const resp = await fetch("/api/debug/snapshot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await resp.json();
      if (!resp.ok || json.ok === false) {
        throw new Error(json.error || `HTTP ${resp.status}`);
      }
      const savedPath = (json.result && json.result.path) || json.path || "/tmp/plan-of-exile-debug.json";
      setFootStatus(`Snapshot saved to ${savedPath}`);
      showToast(`<span class="txt-pos">Saved debug snapshot → ${esc(savedPath)}</span>`);
    } catch (err) {
      setFootStatus(`Snapshot failed: ${err.message || err}`);
      showToast(`<span class="txt-neg">Save snapshot failed: ${esc(err.message || err)}</span>`);
    }
  }

  async function refreshActiveTab() {
    if (dv.activeTab === "logs") {
      await fetchServerLogs();
      renderLogsTab();
    } else if (dv.activeTab === "perf") {
      await fetchServerLogs();
      renderPerfTab();
    } else if (dv.activeTab === "audit") {
      await runAudit();
    }
    updateBadge();
  }

  function switchTab(tabName) {
    const valid = ["logs", "perf", "audit"];
    const target = valid.includes(tabName) ? tabName : "logs";
    dv.activeTab = target;
    if (!dv.backdrop) return;
    dv.backdrop.querySelectorAll(".dv-tab").forEach((b) => {
      b.classList.toggle("active", b.dataset.dvTab === target);
    });
    dv.backdrop.querySelectorAll(".dv-pane").forEach((p) => {
      p.classList.toggle("active", p.id === `dvPane-${target}`);
    });
    refreshActiveTab();
  }

  function init() {
    if (dv.initialized) return;
    dv.initialized = true;
    installFallbackErrorHooks();
    injectStyles();
    buildDom();
    updateBadge();
  }

  function open(tabName) {
    if (!dv.initialized) init();
    dv.isOpen = true;
    dv.backdrop.classList.remove("hidden");
    switchTab(tabName || dv.activeTab || "logs");
  }

  function close() {
    dv.isOpen = false;
    if (dv.backdrop) dv.backdrop.classList.add("hidden");
  }

  function toggle() {
    if (dv.isOpen) close();
    else open();
  }

  window.DebugView = {
    init,
    open,
    close,
    toggle,
    updateBadge,
  };
})();
