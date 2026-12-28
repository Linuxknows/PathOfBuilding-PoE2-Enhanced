// Path of Exile 2 — Build Studio (1:1 Inventory, Stash, Drag-and-Drop Sockets & Live Roll Ranges)
// Backed by persistent headless PoB2 LuaJIT calculation engine over /api/rpc.

const SLOT_ICONS = {
  "Weapon 1": "/assets/icon_weapon.png",
  "Weapon 2": "/assets/icon_weapon_2.png",
  "Helmet": "/assets/icon_helmet.png",
  "Body Armour": "/assets/icon_body_armour.png",
  "Gloves": "/assets/icon_gloves.png",
  "Boots": "/assets/icon_boots.png",
  "Amulet": "/assets/icon_amulet.png",
  "Ring 1": "/assets/icon_ring_left.png",
  "Ring 2": "/assets/icon_ring_right.png",
  "Belt": "/assets/icon_belt.png",
  "Flask 1": "/assets/icon_flask.png",
  "Flask 2": "/assets/icon_flask.png",
  "Charm 1": "/assets/icon_jewel.png",
  "Charm 2": "/assets/icon_jewel.png",
  "Charm 3": "/assets/icon_jewel.png",
  "Weapon 1 Swap": "/assets/icon_weapon_swap.png",
  "Weapon 2 Swap": "/assets/icon_weapon_2_swap.png",
};

const SLOT_LABELS = {
  "Weapon 1": "Weapon 1",
  "Weapon 2": "Offhand",
  "Weapon 1 Swap": "Set II Main",
  "Weapon 2 Swap": "Set II Off",
  "Helmet": "Helmet",
  "Body Armour": "Body Armour",
  "Gloves": "Gloves",
  "Boots": "Boots",
  "Amulet": "Amulet",
  "Ring 1": "Ring 1",
  "Ring 2": "Ring 2",
  "Belt": "Belt",
  "Flask 1": "Life Flask",
  "Flask 2": "Mana Flask",
  "Charm 1": "Charm 1",
  "Charm 2": "Charm 2",
  "Charm 3": "Charm 3",
};

function itemIconUrl(item, slot = "") {
  if (!item) return SLOT_ICONS[slot] || "/assets/icon_weapon.png";
  const q = new URLSearchParams({
    name: item.title || item.name || "",
    base: item.baseName || "",
    rarity: item.rarity || "RARE",
    slot: slot || item.equippedIn || "",
  });
  return `/api/icon?${q.toString()}`;
}

function runeIconUrl(runeName, runeType = "RUNE") {
  const q = new URLSearchParams({ name: runeName || "", base: "", rarity: runeType || "RUNE", slot: "Charm 1" });
  return `/api/icon?${q.toString()}`;
}

const state = {
  build: null,
  builds: [],
  activeView: "equipment",
  selectedSlot: "Weapon 1",
  inspectedItemId: null, // can be an equipped item OR a stash item
  selectedSocketIdx: 1,
  activeTab: "catalog",
  catalogSource: "ALL_GEAR",
  catalogType: "ALL",
  catalogSearch: "",
  catalogSort: "score",
  catalogItems: [],
  catalogTypes: [],
  catalogScored: false,
  fitMyLevel: false,
  showBeta: false,
  runeKind: "ALL",
  runeSearch: "",
  validRunes: [],
  runesScored: false,
  stashType: "ALL",
  stashSearch: "",
  centerTab: "inventory",
  invSearch: "",
  invShowEquipped: false,
  selectedSkillIdx: 1,
  selectedSupportSocket: 1,
  compatibleSupports: [],
  supportSearch: "",
  dragPayload: null,
  toastTimer: null,
  rollTimers: {},
  previewCache: {},
  hoverTimer: null,
  hoverKey: null,
  lastMouseEv: null,
  isSheetPreviewing: false,
};

// ---------------- Persistent App & Tree Options ----------------
const DEFAULT_STUDIO_OPTIONS = {
  treeShowAscBg: true,
  treeShowGroupArt: true,
  treeShowNodePower: false,
  treeShowLabels: false,
  showBeta: false,
  carryAugments: true,
  hoverSheetPreview: true,
};

function loadStudioOptions() {
  try {
    const raw = localStorage.getItem("pob2_studio_opts_v1");
    if (raw) return { ...DEFAULT_STUDIO_OPTIONS, ...JSON.parse(raw) };
  } catch (_) {}
  return { ...DEFAULT_STUDIO_OPTIONS };
}

const studioOptions = loadStudioOptions();
const optionListeners = [];

function getOptions() {
  return { ...studioOptions };
}

function setOption(key, value) {
  studioOptions[key] = value;
  try {
    localStorage.setItem("pob2_studio_opts_v1", JSON.stringify(studioOptions));
  } catch (_) {}
  if (key === "carryAugments") {
    const el = document.getElementById("chkCarryAugments");
    if (el) el.checked = !!value;
  } else if (key === "showBeta") {
    state.showBeta = !!value;
    const el = document.getElementById("chkShowBeta");
    if (el) el.checked = !!value;
  }
  for (const fn of optionListeners) {
    try { fn(key, value, getOptions()); } catch (_) {}
  }
}

function onOptionChange(fn) {
  if (typeof fn === "function") optionListeners.push(fn);
}

// ---------------- Live Client Debug Telemetry ----------------
const debugTelemetry = {
  errors: [],
  rpcs: [],
  maxErrors: 200,
  maxRpcs: 250,
};

function recordClientError(level, source, message, detail = "") {
  debugTelemetry.errors.unshift({
    ts: Date.now(),
    level: level || "error",
    source: source || "client",
    message: String(message || ""),
    detail: detail ? String(detail).slice(0, 600) : "",
  });
  if (debugTelemetry.errors.length > debugTelemetry.maxErrors) {
    debugTelemetry.errors.length = debugTelemetry.maxErrors;
  }
  updateDebugBadge();
}

function recordClientRpc(method, ms, ok, errorMsg = "", paramsSummary = "") {
  debugTelemetry.rpcs.unshift({
    ts: Date.now(),
    method,
    ms: Number(ms.toFixed(1)),
    ok: !!ok,
    error: errorMsg || "",
    params: paramsSummary,
  });
  if (debugTelemetry.rpcs.length > debugTelemetry.maxRpcs) {
    debugTelemetry.rpcs.length = debugTelemetry.maxRpcs;
  }
  if (!ok) {
    recordClientError("error", `rpc:${method}`, errorMsg || "RPC failed", paramsSummary);
  }
}

function updateDebugBadge() {
  const badge = document.getElementById("debugBadge");
  if (!badge) return;
  const errCount = debugTelemetry.errors.filter((e) => e.level === "error").length;
  const warnCount = debugTelemetry.errors.filter((e) => e.level === "warn").length;
  const total = errCount + warnCount;
  if (total > 0) {
    badge.textContent = String(total > 99 ? "99+" : total);
    badge.classList.remove("hidden");
    badge.classList.toggle("warn-only", errCount === 0);
  } else {
    badge.classList.add("hidden");
  }
  if (window.DebugView && typeof window.DebugView.updateBadge === "function") {
    window.DebugView.updateBadge();
  }
}

// Hook global errors & console errors/warnings from millisecond 0
(function installErrorHooks() {
  window.addEventListener("error", (ev) => {
    if (ev.target && ev.target.tagName === "IMG") {
      recordClientError("warn", "asset", `Image failed to load: ${ev.target.src || ""}`);
      return;
    }
    recordClientError("error", "window.onerror", ev.message || "Uncaught error", `${ev.filename || ""}:${ev.lineno || 0}`);
  }, true);
  window.addEventListener("unhandledrejection", (ev) => {
    const r = ev.reason;
    recordClientError("error", "promise", r?.message || String(r || "Unhandled rejection"), r?.stack || "");
  });
  const origErr = console.error.bind(console);
  const origWarn = console.warn.bind(console);
  console.error = (...args) => {
    recordClientError("error", "console.error", args.map((a) => (a instanceof Error ? a.message : String(a))).join(" "));
    origErr(...args);
  };
  console.warn = (...args) => {
    recordClientError("warn", "console.warn", args.map(String).join(" "));
    origWarn(...args);
  };
})();

function summarizeParams(params) {
  if (!params || typeof params !== "object") return "";
  try {
    const s = JSON.stringify(params);
    return s.length > 140 ? s.slice(0, 140) + "…" : s;
  } catch (_) {
    return "";
  }
}

// ---------------- RPC Client ----------------
async function rpcQuiet(method, params = {}) {
  const t0 = performance.now();
  try {
    const res = await fetch("/api/rpc", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ method, params }),
    });
    const json = await res.json();
    const dt = performance.now() - t0;
    if (!json.ok) {
      recordClientRpc(method, dt, false, json.error || "RPC error", summarizeParams(params));
      throw new Error(json.error || "RPC error");
    }
    recordClientRpc(method, dt, true, "", summarizeParams(params));
    return json.result !== undefined ? json.result : json.data;
  } catch (err) {
    const dt = performance.now() - t0;
    if (!err._logged) {
      recordClientRpc(method, dt, false, err.message || "Network error", summarizeParams(params));
    }
    throw err;
  }
}

async function rpc(method, params = {}) {
  setStatus("busy", "Calculating…");
  const t0 = performance.now();
  try {
    const res = await fetch("/api/rpc", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ method, params }),
    });
    const json = await res.json();
    const dt = performance.now() - t0;
    if (!json.ok) {
      recordClientRpc(method, dt, false, json.error || "RPC error", summarizeParams(params));
      const e = new Error(json.error || "RPC error");
      e._logged = true;
      throw e;
    }
    recordClientRpc(method, dt, true, "", summarizeParams(params));
    setStatus("ready", "PoB2 Live");
    return json.result !== undefined ? json.result : json.data;
  } catch (err) {
    const dt = performance.now() - t0;
    if (!err._logged) {
      recordClientRpc(method, dt, false, err.message || "Error", summarizeParams(params));
    }
    setStatus("error", err.message || "Error");
    console.error("RPC failed:", method, err);
    showToast(`<span class="txt-neg">${esc(err.message)}</span>`);
    throw err;
  }
}

function setStatus(kind, text) {
  const el = document.getElementById("engineStatus");
  if (!el) return;
  el.className = `status-pill ${kind}`;
  el.querySelector(".status-text").textContent = text;
}

// ---------------- Formatters ----------------
function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function fmtNum(n) {
  n = Number(n) || 0;
  const a = Math.abs(n);
  if (a >= 1e6) return (n / 1e6).toFixed(2) + "M";
  if (a >= 1e4) return (n / 1e3).toFixed(1) + "k";
  if (a >= 1e3) return Math.round(n).toLocaleString();
  if (a >= 100) return Math.round(n).toString();
  return Number.isInteger(n) ? String(n) : n.toFixed(1);
}

function fmtPct(n, showPlus = true) {
  n = Number(n) || 0;
  const sign = showPlus && n > 0 ? "+" : "";
  return `${sign}${n.toFixed(1)}%`;
}

function showDeltaToast(delta) {
  if (!delta) return;
  const parts = [];
  if (Math.abs(delta.hitDpsPct || 0) >= 0.05) {
    const cls = delta.hitDpsPct >= 0 ? "txt-pos" : "txt-neg";
    parts.push(`<span class="${cls}">Hit ${fmtPct(delta.hitDpsPct)} (${delta.hitDps >= 0 ? "+" : ""}${fmtNum(delta.hitDps)})</span>`);
  }
  if (Math.abs(delta.dotDpsPct || 0) >= 0.05 || Math.abs(delta.dotDps || 0) >= 1) {
    const cls = (delta.dotDps || 0) >= 0 ? "txt-pos" : "txt-neg";
    parts.push(`<span class="${cls}">DoT ${fmtPct(delta.dotDpsPct || 0)} (${(delta.dotDps || 0) >= 0 ? "+" : ""}${fmtNum(delta.dotDps)})</span>`);
  } else if (Math.abs(delta.dpsPct || 0) >= 0.05 && parts.length === 0) {
    const cls = delta.dpsPct >= 0 ? "txt-pos" : "txt-neg";
    parts.push(`<span class="${cls}">DPS ${fmtPct(delta.dpsPct)}</span>`);
  }
  const fmtValPct = (val, pct, label) => {
    const cls = val >= 0 ? "txt-pos" : "txt-neg";
    const pctStr = Math.abs(pct || 0) >= 0.05 ? ` (${fmtPct(pct)})` : "";
    return `<span class="${cls}">${val > 0 ? "+" : ""}${fmtNum(val)} ${label}${pctStr}</span>`;
  };
  if (Math.abs(delta.life || 0) >= 1) {
    parts.push(fmtValPct(Math.round(delta.life), delta.lifePct, "Life"));
  }
  if (Math.abs(delta.armour || 0) >= 5) {
    parts.push(fmtValPct(delta.armour, delta.armourPct, "Arm"));
  }
  if (Math.abs(delta.evasion || 0) >= 5) {
    parts.push(fmtValPct(delta.evasion, delta.evasionPct, "Eva"));
  }
  if (Math.abs(delta.es || 0) >= 2) {
    parts.push(fmtValPct(delta.es, delta.esPct, "ES"));
  }
  if (Math.abs(delta.resGain || 0) >= 1) {
    parts.push(`<span class="${delta.resGain >= 0 ? "txt-pos" : "txt-neg"}">${delta.resGain > 0 ? "+" : ""}${Math.round(delta.resGain)}% Res</span>`);
  }
  if (Math.abs(delta.spiritGain || 0) >= 1) {
    parts.push(`<span class="${delta.spiritGain >= 0 ? "txt-pos" : "txt-neg"}">${delta.spiritGain > 0 ? "+" : ""}${Math.round(delta.spiritGain)} Spirit</span>`);
  }
  if (parts.length > 0) {
    showToast(parts.join(" &nbsp;·&nbsp; "));
  }
  // Flash separated KPI deltas on the Left Character Sheet!
  const flashNum = (id, val, suffix = "", pct = null) => {
    const el = document.getElementById(id);
    if (!el) return;
    if (Math.abs(val || 0) >= 0.5) {
      const pctStr = pct != null && Math.abs(pct) >= 0.05 ? ` (${fmtPct(pct)})` : "";
      el.innerHTML = `<span class="${val >= 0 ? "txt-pos" : "txt-neg"}">${val > 0 ? "+" : ""}${fmtNum(val)}${suffix}${pctStr}</span>`;
    } else {
      el.innerHTML = "";
    }
  };
  const flashPct = (id, pct, absVal) => {
    const el = document.getElementById(id);
    if (!el) return;
    if (Math.abs(pct || 0) >= 0.05) {
      el.innerHTML = `<span class="${pct >= 0 ? "txt-pos" : "txt-neg"}">${fmtPct(pct)} (${absVal >= 0 ? "+" : ""}${fmtNum(absVal)})</span>`;
    } else {
      el.innerHTML = "";
    }
  };
  flashPct("kpiHitDelta", delta.hitDpsPct, delta.hitDps);
  flashPct("kpiDotDelta", delta.dotDpsPct, delta.dotDps);
  flashPct("kpiDpsDelta", delta.dpsPct, delta.dps);
  flashPct("kpiEhpDelta", delta.ehpPct, delta.ehp);
  flashNum("deltaLife", delta.life, "", delta.lifePct);
  flashNum("deltaArmour", delta.armour, "", delta.armourPct);
  flashNum("deltaEvasion", delta.evasion, "", delta.evasionPct);
  flashNum("deltaEs", delta.es, "", delta.esPct);
  flashNum("deltaBlock", delta.block, "%");
}

function previewDeltaOnSheet(delta) {
  if (studioOptions.hoverSheetPreview === false) return;
  const panel = document.querySelector(".col-left");
  if (!delta || typeof delta !== "object") {
    clearSheetPreview();
    return;
  }
  state.isSheetPreviewing = true;
  if (panel) panel.classList.add("sheet-previewing");
  const setPct = (id, pct, absVal) => {
    const el = document.getElementById(id);
    if (!el) return;
    if (Math.abs(pct || 0) >= 0.05 || Math.abs(absVal || 0) >= 1) {
      const pos = (absVal != null ? absVal : pct) >= 0;
      el.innerHTML = `<span class="${pos ? "txt-pos" : "txt-neg"}">${pos ? "▲" : "▼"} ${fmtPct(pct || 0)} (${absVal >= 0 ? "+" : ""}${fmtNum(absVal || 0)})</span>`;
    } else {
      el.innerHTML = "";
    }
  };
  const setNum = (id, val, suffix = "", pct = null) => {
    const el = document.getElementById(id);
    if (!el) return;
    if (Math.abs(val || 0) >= 0.5) {
      const pos = val >= 0;
      const pctStr = pct != null && Math.abs(pct) >= 0.05 ? ` (${fmtPct(pct)})` : "";
      el.innerHTML = `<span class="${pos ? "txt-pos" : "txt-neg"}">${pos ? "▲ +" : "▼ "}${fmtNum(val)}${suffix}${pctStr}</span>`;
    } else {
      el.innerHTML = "";
    }
  };
  setPct("kpiHitDelta", delta.hitDpsPct, delta.hitDps);
  setPct("kpiDotDelta", delta.dotDpsPct, delta.dotDps);
  setPct("kpiDpsDelta", delta.dpsPct, delta.dps);
  setPct("kpiEhpDelta", delta.ehpPct, delta.ehp);
  setNum("deltaLife", delta.life, "", delta.lifePct);
  setNum("deltaArmour", delta.armour, "", delta.armourPct);
  setNum("deltaEvasion", delta.evasion, "", delta.evasionPct);
  setNum("deltaEs", delta.es, "", delta.esPct);
  setNum("deltaBlock", delta.block, "%");

  // Also live-preview Fire / Cold / Lightning / Chaos Resistance deltas in the 4 resist boxes!
  const resPairs = [
    ["resFire", delta.fireRes],
    ["resCold", delta.coldRes],
    ["resLight", delta.lightningRes ?? delta.lightRes],
    ["resChaos", delta.chaosRes],
  ];
  for (const [id, dv] of resPairs) {
    const el = document.getElementById(id);
    if (!el) continue;
    const oldTag = el.parentElement?.querySelector(".res-delta-preview");
    if (oldTag) oldTag.remove();
    if (Math.abs(dv || 0) >= 1) {
      const tag = document.createElement("span");
      tag.className = `res-delta-preview ${dv >= 0 ? "txt-pos" : "txt-neg"}`;
      tag.textContent = `${dv > 0 ? "▲ +" : "▼ "}${Math.round(dv)}%`;
      el.parentElement?.appendChild(tag);
    }
  }
}

function clearSheetPreview() {
  const panel = document.querySelector(".col-left");
  if (panel) panel.classList.remove("sheet-previewing");
  if (state.isSheetPreviewing) {
    state.isSheetPreviewing = false;
    for (const id of ["kpiHitDelta", "kpiDotDelta", "kpiDpsDelta", "kpiEhpDelta", "deltaLife", "deltaArmour", "deltaEvasion", "deltaEs", "deltaBlock"]) {
      const el = document.getElementById(id);
      if (el) el.innerHTML = "";
    }
    document.querySelectorAll(".res-delta-preview").forEach((n) => n.remove());
  }
}

function showToast(html) {
  const el = document.getElementById("deltaToast");
  if (!el) return;
  el.innerHTML = html;
  el.classList.remove("hidden");
  clearTimeout(state.toastTimer);
  state.toastTimer = setTimeout(() => el.classList.add("hidden"), 4500);
}

// ---------------- State Helpers ----------------
function getSkillGroups() {
  const sk = state.build && state.build.skills;
  if (!sk) return [];
  if (Array.isArray(sk)) return sk;
  return Array.isArray(sk.groups) ? sk.groups : [];
}

function getActiveSlotName(baseSlot) {
  const ws = state.build?.character?.weaponSet || 1;
  if (ws === 2 && (baseSlot === "Weapon 1" || baseSlot === "Weapon 2")) {
    return `${baseSlot} Swap`;
  }
  return baseSlot;
}

function getSlotObj(baseSlot) {
  const slots = state.build?.slots || {};
  return slots[getActiveSlotName(baseSlot)] || slots[baseSlot] || null;
}

function getInspectedItem() {
  if (!state.build) return null;
  if (state.inspectedItemId != null) {
    const st = (state.build.stash || []).find((i) => i.id === state.inspectedItemId);
    if (st) return st;
  }
  const slotObj = getSlotObj(state.selectedSlot);
  return slotObj ? slotObj.item : null;
}

function applyNewState(newState, delta = null, keepInspectedItem = null) {
  state.build = newState;
  state.previewCache = {};
  if (keepInspectedItem && keepInspectedItem.id != null) {
    state.inspectedItemId = keepInspectedItem.id;
  } else if (state.inspectedItemId != null) {
    const exists = (newState.stash || []).some((i) => i.id === state.inspectedItemId);
    if (!exists) {
      const slotObj = getSlotObj(state.selectedSlot);
      state.inspectedItemId = slotObj && slotObj.item ? slotObj.item.id : null;
    }
  }
  renderAll();
  if (delta) showDeltaToast(delta);
}

// ---------------- Renderers ----------------
function renderAll() {
  if (!state.build) return;
  renderTopBar();
  renderStatsPanel();
  renderPaperDoll();
  renderInventoryGrid();
  renderInspector();
  renderStashTab();
  renderSkillsTab();
  if (state.activeView === "skills" && window.SkillsView && typeof window.SkillsView.render === "function") {
    window.SkillsView.render();
  }
  if (state.activeView === "tree" && window.TreeView && typeof window.TreeView.render === "function") {
    window.TreeView.render();
  }
  if (state.activeView === "calcs" && window.CalcsView && typeof window.CalcsView.render === "function") {
    window.CalcsView.render();
  }
}

function renderTopBar() {
  const c = state.build.character || {};
  document.getElementById("btnWSet1").classList.toggle("active", (c.weaponSet || 1) === 1);
  document.getElementById("btnWSet2").classList.toggle("active", (c.weaponSet || 1) === 2);
  const uBtn = document.getElementById("btnUndo");
  const rBtn = document.getElementById("btnRedo");
  if (uBtn) uBtn.disabled = !state.build.canUndo;
  if (rBtn) rBtn.disabled = !state.build.canRedo;

  const ms = document.getElementById("mainSkillSelect");
  const skills = getSkillGroups();
  ms.innerHTML = skills.map((s) => {
    const idx = s.index ?? s.idx;
    const name = s.label || s.name || `Skill ${idx}`;
    return `<option value="${idx}" ${s.isMain ? "selected" : ""}>${esc(name)}${s.isMain ? " ★" : ""}</option>`;
  }).join("");
  document.getElementById("stashCountBadge").textContent = String((state.build.stash || []).length);
}

function renderStatsPanel() {
  const b = state.build;
  const c = b.character || {};
  const s = b.stats || {};

  document.getElementById("charTitle").textContent = b.buildName ? b.buildName.replace(/\.xml$/i, "") : "Build";
  document.getElementById("charMeta").textContent = `Level ${c.level || 1} ${c.ascendClassName && c.ascendClassName !== "None" ? c.ascendClassName : (c.className || "")} · Set ${c.weaponSet || 1}`;
  const inPres = s.enemyInPresence !== false && (s.enemyDistance || 20) <= (s.presenceRadius || 4) * 10;
  document.getElementById("btnRangeClose")?.classList.toggle("active", inPres);
  document.getElementById("btnRangeFar")?.classList.toggle("active", !inPres);
  const bossBtn = document.getElementById("btnBossToggle");
  if (bossBtn) {
    const isBoss = s.enemyIsBoss && s.enemyIsBoss !== "None";
    bossBtn.classList.toggle("active", isBoss);
    bossBtn.textContent = isBoss ? "Pinnacle" : "Standard";
  }

  const isMinion = (s.minionDps || 0) > 0 && (s.combinedDps || 0) <= (s.minionDps || 0);
  const dotDps = s.dotDps != null ? s.dotDps : ((s.poisonDps || 0) + (s.bleedDps || 0) + (s.igniteDps || 0));
  document.getElementById("kpiHitLabel").textContent = isMinion ? "Minion Hit DPS" : "Hit DPS (Weapon/Spell)";
  document.getElementById("kpiHitVal").textContent = fmtNum(isMinion ? s.minionDps : s.hitDps);
  const dotParts = [];
  if ((s.poisonDps || 0) > 0) dotParts.push("Poison");
  if ((s.bleedDps || 0) > 0) dotParts.push("Bleed");
  if ((s.igniteDps || 0) > 0) dotParts.push("Ignite");
  document.getElementById("kpiDotLabel").textContent = dotParts.length ? `DoT (${dotParts.join(" / ")})` : "Damage Over Time";
  document.getElementById("kpiDotVal").textContent = fmtNum(dotDps);
  document.getElementById("kpiDpsVal").textContent = fmtNum(isMinion ? s.minionDps : s.combinedDps);
  document.getElementById("kpiAvgHitVal").textContent = fmtNum(s.avgHit ?? s.averageDamage);
  document.getElementById("kpiEhpVal").textContent = fmtNum(s.ehp);

  document.getElementById("statLife").textContent = fmtNum(s.life);
  document.getElementById("statArmour").textContent = `${fmtNum(s.armour)}${(s.physDr || 0) > 0 ? ` (${Math.round(s.physDr)}%)` : ""}`;
  document.getElementById("statEvasion").textContent = `${fmtNum(s.evasion)} (${Math.round(s.evadeChance || 0)}%)`;
  document.getElementById("statEs").textContent = fmtNum(s.es ?? s.energyShield);
  document.getElementById("statBlockDefl").textContent = `${Math.round(s.blockChance || 0)}% Blk · ${Math.round(s.deflectChance || 0)}% Dfl`;
  document.getElementById("statMana").textContent = fmtNum(s.mana);
  const spEl = document.getElementById("statSpirit");
  spEl.textContent = `${Math.round(s.spiritUnreserved || 0)}/${Math.round(s.spirit || 0)}`;
  spEl.style.color = (s.spiritUnreserved || 0) < 0 ? "var(--neg)" : "var(--spirit)";

  const setAttr = (id, lbl, val, req) => {
    const el = document.getElementById(id);
    const short = (req || 0) > (val || 0);
    el.classList.toggle("deficit", short);
    el.innerHTML = `${lbl} <b>${Math.round(val || 0)}</b>${short ? `<span class="txt-neg">/${Math.round(req)}</span>` : ""}`;
  };
  setAttr("attrStr", "STR", s.str, s.reqStr);
  setAttr("attrDex", "DEX", s.dex, s.reqDex);
  setAttr("attrInt", "INT", s.int, s.reqInt);

  const setRes = (id, val, overcap, target = 75) => {
    const el = document.getElementById(id);
    const box = el.closest(".res-box");
    const v = Math.round(val || 0);
    const oc = Math.round(overcap || 0);
    el.innerHTML = oc > 0 ? `${v}%<span class="res-overcap">(+${oc}%)</span>` : `${v}%`;
    box.classList.toggle("uncapped", v < target);
    box.classList.toggle("capped", v >= target);
    box.title = `Effective: ${v}% · Overcap: +${oc}%`;
  };
  setRes("resFire", s.fireRes, s.fireResOverCap ?? s.fireOvercap, 75);
  setRes("resCold", s.coldRes, s.coldResOverCap ?? s.coldOvercap, 75);
  setRes("resLight", s.lightRes ?? s.lightningRes, s.lightningResOverCap ?? s.lightOvercap, 75);
  setRes("resChaos", s.chaosRes, s.chaosResOverCap ?? s.chaosOvercap, 0);

  const offRows = [
    (s.repeats || 1) > 1 ? ["Repeats / Action", `${Number(s.repeats).toFixed(s.repeats % 1 === 0 ? 0 : 2)}× Hits`] : null,
    s.poisonDps > 0 ? ["Poison DPS (Current)", fmtNum(s.poisonDps)] : null,
    s.poisonMaxStackDps > 0 ? [`Max-Stack Poison (${Math.round(s.poisonStacksMax || 1)}×)`, fmtNum(s.poisonMaxStackDps)] : null,
    s.poisonDuration > 0 && s.poisonDps > 0 ? ["Poison Duration / Chance", `${Number(s.poisonDuration).toFixed(2)}s · ${Math.round(s.poisonChance || 0)}%`] : null,
    s.bleedDps > 0 ? ["Bleed DPS", fmtNum(s.bleedDps)] : null,
    s.igniteDps > 0 ? ["Ignite DPS", fmtNum(s.igniteDps)] : null,
    s.impaleDps > 0 ? ["Impale DPS", fmtNum(s.impaleDps)] : null,
    s.cullingDps > 0 ? ["Culling DPS", fmtNum(s.cullingDps)] : null,
    s.aftershockChance > 0 ? ["Aftershock Chance", `${Math.round(s.aftershockChance)}%`] : null,
    ["Crit Chance / Multi", `${(s.critChance || 0).toFixed(1)}% × ${Math.round((s.critMulti ?? s.critMultiplier ?? 1) * 100)}%`],
    ["Attack / Cast Speed", `${(s.speed || 0).toFixed(2)}/s`],
    ["Hit Chance", `${Math.round(s.hitChance || 0)}%`],
    (s.manaCost || 0) > 0 ? ["Mana Cost", `${Math.round(s.manaCost)}${(s.manaPerSec || 0) > 0 ? ` (${Number(s.manaPerSec).toFixed(1)}/s)` : ""}`] : null,
    (s.aoeRadius || 0) > 0 ? ["AoE Radius", `${Number(s.aoeRadius).toFixed(1)}m`] : null,
    (s.cooldown || 0) > 0 ? ["Cooldown", `${Number(s.cooldown).toFixed(2)}s`] : null,
    s.fullDps > 0 ? ["Full DPS (All Toggled)", fmtNum(s.fullDps)] : null,
  ].filter(Boolean);
  document.getElementById("offenceRows").innerHTML = offRows
    .map(([k, v]) => `<div class="kv-row"><span class="k">${esc(k)}</span><span class="v">${esc(v)}</span></div>`).join("");

  const msPct = s.movementSpeed != null ? Math.round(s.movementSpeed) : Math.round(((s.moveSpeed || 1) - 1) * 100);
  const defRows = [
    ["Phys Max Hit", fmtNum(s.physMaxHit)],
    ["Ele Max Hit (F/C/L)", `${fmtNum(s.fireMaxHit)} / ${fmtNum(s.coldMaxHit)} / ${fmtNum(s.lightMaxHit)}`],
    ["Chaos Max Hit", fmtNum(s.chaosMaxHit)],
    (s.lifeRegen || 0) !== 0 ? ["Life Regen", `${s.lifeRegen > 0 ? "+" : ""}${Number(s.lifeRegen).toFixed(1)}/s`] : null,
    (s.lifeLeechRate || 0) > 0 ? ["Life Leech / On Hit", `${Number(s.lifeLeechRate).toFixed(1)}/s`] : null,
    (s.manaRegen || 0) !== 0 ? ["Mana Regen", `${s.manaRegen > 0 ? "+" : ""}${Number(s.manaRegen).toFixed(1)}/s`] : null,
    (s.esRegen || 0) !== 0 ? ["ES Regen", `${s.esRegen > 0 ? "+" : ""}${Number(s.esRegen).toFixed(1)}/s`] : null,
    (s.esRecharge || 0) > 0 && (s.es ?? s.energyShield ?? 0) > 0 ? ["ES Recharge", `${Number(s.esRecharge).toFixed(1)}/s (${Number(s.esRechargeDelay || 0).toFixed(2)}s)`] : null,
    (s.deflectionRating || 0) > 0 ? ["Deflection Rating", `${fmtNum(s.deflectionRating)} (${Math.round(s.deflectChance || 0)}%)`] : null,
    (s.spellBlockChance || 0) > 0 ? ["Spell Block", `${Math.round(s.spellBlockChance)}%`] : null,
    (s.spellSuppressionChance || 0) > 0 ? ["Spell Suppression", `${Math.round(s.spellSuppressionChance)}%`] : null,
    ["Move Speed", `${msPct >= 0 ? "+" : ""}${msPct}%`],
    s.skillMoveSpeed != null && Math.round(s.skillMoveSpeed) !== msPct ? ["Skill Move Speed", `${s.skillMoveSpeed >= 0 ? "+" : ""}${Math.round(s.skillMoveSpeed)}%`] : null,
    (s.presenceRadius || 0) > 0 ? ["Presence Radius", `${Number(s.presenceRadius).toFixed(1)}m`] : null,
  ].filter(Boolean);
  document.getElementById("defenceRows").innerHTML = defRows
    .map(([k, v]) => `<div class="kv-row"><span class="k">${esc(k)}</span><span class="v">${esc(v)}</span></div>`).join("");

  // Complete Original PoB2 Display Stats (exact BuildDisplayStats.lua sidebar rows)
  const fullBox = document.getElementById("pobDisplayRows");
  const fullSec = document.getElementById("pobFullStatsSection");
  if (fullBox && fullSec) {
    const rows = Array.isArray(s.displayRows) ? s.displayRows : [];
    const mRows = Array.isArray(s.minionRows) ? s.minionRows : [];
    if (rows.length || mRows.length) {
      fullSec.classList.remove("hidden");
      const renderRows = (arr) => arr.map((r) => {
        if (r.sep) return `<div class="pob-row-sep"></div>`;
        const cCls = r.color ? `pob-c-${esc(r.color)}` : "";
        const warnCls = r.warnText ? "pob-row-warn" : "";
        const val = `${esc(r.valueText || "")}${r.overCapText ? ` <span class="res-overcap">${esc(r.overCapText)}</span>` : ""}`;
        return `<div class="kv-row ${warnCls}" ${r.warnText ? `title="${esc(r.warnText)}"` : ""}><span class="k ${cCls}">${esc(r.label)}</span><span class="v ${r.warnText ? "txt-neg" : cCls}">${val}</span></div>`;
      }).join("");
      fullBox.innerHTML = renderRows(rows) + (mRows.length ? `<div class="pob-sub-hdr">Minion Stats</div>${renderRows(mRows)}` : "");
    } else {
      fullSec.classList.add("hidden");
    }
  }

  const alerts = b.alerts || [];
  document.getElementById("alertsList").innerHTML = alerts.length
    ? alerts.map((a) => `<div class="alert-item ${a.severity || "warn"}"><b>${esc(a.title)}</b>${esc(a.detail)}</div>`).join("")
    : `<div class="alert-item ok">No critical resistance, Spirit, or attribute deficits detected.</div>`;
}

function renderPaperDoll() {
  const ws = state.build?.character?.weaponSet || 1;
  document.getElementById("activeSlotBadge").textContent = `Selected: ${SLOT_LABELS[state.selectedSlot] || state.selectedSlot}`;

  document.querySelectorAll("#paperdollGrid .eq-slot").forEach((el) => {
    const rawSlot = el.dataset.slot;
    const isSwapPeek = el.dataset.swapSet != null;
    const altSet = ws === 1 ? 2 : 1;
    const lookupSlot = isSwapPeek
      ? (altSet === 2 ? rawSlot : rawSlot.replace(" Swap", ""))
      : getActiveSlotName(rawSlot);
    const slotObj = state.build?.slots?.[lookupSlot] || (!isSwapPeek ? getSlotObj(rawSlot) : null);
    const item = slotObj && slotObj.item;
    const isSelected = !isSwapPeek && state.selectedSlot === rawSlot;

    const slotCls = Array.from(el.classList).find((c) => c.startsWith("slot-")) || "";
    el.className = `eq-slot ${slotCls} ${isSelected ? "selected" : ""} ${item ? `rarity-${item.rarity}` : "empty"}`;
    el.draggable = !isSwapPeek && !!item;

    const roman = (rawSlot === "Weapon 1" || rawSlot === "Weapon 2")
      ? (ws === 1 ? "I" : "II")
      : (isSwapPeek ? (altSet === 1 ? "I" : "II") : "");

    const artSrc = item ? itemIconUrl(item, rawSlot) : (SLOT_ICONS[rawSlot] || "/assets/icon_weapon.png");
    const socketOverlayHtml = (!isSwapPeek && item && item.itemSocketCount > 0)
      ? `<div class="eq-socket-overlay">${(item.runes || []).map((r) => {
          const filled = r.name && r.name !== "None";
          return `<div class="eq-rune-circle ${filled ? `filled ${esc(r.type || "Rune")}` : ""}" title="${esc(filled ? `${r.name}: ${(r.lines || []).join(", ")}` : `Empty Socket #${r.socketIdx}`)}">
            ${filled ? `<img src="${runeIconUrl(r.name, r.type)}" alt="" loading="lazy" />` : ""}
          </div>`;
        }).join("")}</div>`
      : "";

    const isActivatable = !isSwapPeek && item && (rawSlot.startsWith("Flask ") || rawSlot.startsWith("Charm "));
    const isActiveSlot = !!(slotObj && slotObj.active);
    const activeToggleHtml = isActivatable
      ? `<button class="eq-slot-active-pill ${isActiveSlot ? "on" : ""}" data-toggle-slot-active="${esc(rawSlot)}" title="Toggle ${esc(rawSlot)} Active in calculations (like PoB2 Flask/Charm checkbox)">${isActiveSlot ? "ON" : "OFF"}</button>`
      : "";

    el.innerHTML = `
      ${roman ? `<span class="eq-slot-rom">${roman}</span>` : ""}
      ${activeToggleHtml}
      <img class="eq-art" src="${artSrc}" alt="${esc(item ? item.title : rawSlot)}" loading="lazy" />
      ${socketOverlayHtml}
      ${item && !isSwapPeek ? `<div class="eq-slot-caption txt-${esc(item.rarity)}">${esc(item.title || item.name)}</div>` : (!item && !isSwapPeek ? `<span class="eq-slot-empty-lbl">${esc(SLOT_LABELS[rawSlot] || rawSlot)}</span>` : "")}
    `;
  });
}

function getItemReqInfo(item) {
  const r = (item && item.requirements) || {};
  const level = Math.max(0, Math.round(Number(r.level || 0)));
  const str = Math.max(0, Math.round(Number(r.str || 0)));
  const dex = Math.max(0, Math.round(Number(r.dex || 0)));
  const intel = Math.max(0, Math.round(Number(r.int || 0)));
  const charLvl = Number(state.build?.character?.level || 100);
  const st = state.build?.stats || {};
  const charStr = Number(st.str ?? 9999);
  const charDex = Number(st.dex ?? 9999);
  const charInt = Number(st.int ?? 9999);
  const unmetLevel = level > charLvl;
  const unmetStr = str > charStr;
  const unmetDex = dex > charDex;
  const unmetInt = intel > charInt;
  return {
    level, str, dex, int: intel,
    unmetLevel, unmetStr, unmetDex, unmetInt,
    unmetAny: unmetLevel || unmetStr || unmetDex || unmetInt,
  };
}

function formatReqPillHtml(item) {
  const q = getItemReqInfo(item);
  if (q.level <= 0 && q.str <= 0 && q.dex <= 0 && q.int <= 0) {
    return `<span class="req-pill">Lv 1</span>`;
  }
  const bits = [];
  if (q.level > 0) bits.push(`Req Lv ${q.level}`);
  else bits.push(`Lv 1`);
  if (q.str > 0) bits.push(`${q.str} Str`);
  if (q.dex > 0) bits.push(`${q.dex} Dex`);
  if (q.int > 0) bits.push(`${q.int} Int`);
  return `<span class="req-pill ${q.unmetAny ? "unmet" : ""}" title="${q.unmetAny ? "Exceeds your character's current Level or Attributes" : "Requirements met"}">${bits.join(" · ")}</span>`;
}

function formatTooltipReqHtml(item) {
  const q = getItemReqInfo(item);
  const parts = [];
  if (q.level > 0) parts.push(`<span class="${q.unmetLevel ? "txt-neg" : ""}">Level <b>${q.level}</b></span>`);
  if (q.str > 0) parts.push(`<span class="${q.unmetStr ? "txt-neg" : ""}"><b>${q.str}</b> Str</span>`);
  if (q.dex > 0) parts.push(`<span class="${q.unmetDex ? "txt-neg" : ""}"><b>${q.dex}</b> Dex</span>`);
  if (q.int > 0) parts.push(`<span class="${q.unmetInt ? "txt-neg" : ""}"><b>${q.int}</b> Int</span>`);
  if (!parts.length) return "";
  return `<div class="tt-req">Requires: ${parts.join(", ")}</div>`;
}

function renderInspector() {
  const item = getInspectedItem();
  const emptyEl = document.getElementById("inspectorEmpty");
  const bodyEl = document.getElementById("inspectorBody");

  if (!item) {
    emptyEl.classList.remove("hidden");
    bodyEl.classList.add("hidden");
    const tabHint = document.getElementById("inspTabItemName");
    if (tabHint) tabHint.textContent = "";
    document.getElementById("runeTargetBanner").innerHTML = `Target: <b>Select a socketable item</b>`;
    return;
  }

  emptyEl.classList.add("hidden");
  bodyEl.classList.remove("hidden");
  const tabHint = document.getElementById("inspTabItemName");
  if (tabHint) tabHint.textContent = `· ${item.title || item.name}`;

  const hdr = document.getElementById("inspHeader");
  hdr.className = `poe-item-header rarity-${item.rarity || "RARE"}`;
  const artEl = document.getElementById("inspArt");
  if (artEl) artEl.src = itemIconUrl(item, item.equippedIn || state.selectedSlot);
  document.getElementById("inspTitle").className = `insp-title txt-${item.rarity || "RARE"}`;
  document.getElementById("inspTitle").textContent = item.title || item.name;
  document.getElementById("inspBase").textContent = item.baseName + (item.equippedIn ? ` · Equipped in ${SLOT_LABELS[item.equippedIn] || item.equippedIn}` : " · In Stash");
  document.getElementById("inspSetBadge").textContent = item.colShort || item.typeLabel || item.type;
  const reqInfo = getItemReqInfo(item);
  const reqEl = document.getElementById("inspReqLvl");
  if (reqEl) {
    reqEl.textContent = reqInfo.level > 0 ? `Req Lv ${reqInfo.level}` : "Req Lv 1";
    reqEl.classList.toggle("unmet", reqInfo.unmetLevel);
    reqEl.title = reqInfo.unmetLevel
      ? `Requires Level ${reqInfo.level} (your character is Level ${state.build?.character?.level || 1})`
      : `Requires Level ${reqInfo.level || 1}`;
  }
  const ilvlEl = document.getElementById("inspIlvl");
  if (ilvlEl) {
    ilvlEl.textContent = item.itemLevel > 0 ? `iLvl ${item.itemLevel}` : "";
    ilvlEl.classList.toggle("hidden", !(item.itemLevel > 0));
  }
  document.getElementById("btnUnequipItem").classList.toggle("hidden", !item.equippedIn);

  // Base weapon / armour numbers
  const statBits = [];
  if (reqInfo.str > 0 || reqInfo.dex > 0 || reqInfo.int > 0) {
    const rParts = [];
    if (reqInfo.str > 0) rParts.push(`<b class="${reqInfo.unmetStr ? "txt-neg" : ""}">${reqInfo.str} Str</b>`);
    if (reqInfo.dex > 0) rParts.push(`<b class="${reqInfo.unmetDex ? "txt-neg" : ""}">${reqInfo.dex} Dex</b>`);
    if (reqInfo.int > 0) rParts.push(`<b class="${reqInfo.unmetInt ? "txt-neg" : ""}">${reqInfo.int} Int</b>`);
    statBits.push(`Req ${rParts.join(" · ")}`);
  }
  if (item.weaponData) {
    const w = item.weaponData;
    if (w.totalDps > 0) statBits.push(`DPS <b>${fmtNum(w.totalDps)}</b>`);
    if (w.pDps > 0) statBits.push(`pDPS <b>${fmtNum(w.pDps)}</b>`);
    if (w.eDps > 0) statBits.push(`eDPS <b>${fmtNum(w.eDps)}</b>`);
    if (w.aps > 0) statBits.push(`APS <b>${w.aps.toFixed(2)}</b>`);
    if (w.crit > 0) statBits.push(`Crit <b>${w.crit.toFixed(1)}%</b>`);
  }
  if (item.armourData) {
    const a = item.armourData;
    if (a.armour > 0) statBits.push(`Armour <b>${Math.round(a.armour)}</b>`);
    if (a.evasion > 0) statBits.push(`Evasion <b>${Math.round(a.evasion)}</b>`);
    if (a.es > 0) statBits.push(`ES <b>${Math.round(a.es)}</b>`);
    if (a.blockChance > 0) statBits.push(`Block <b>${Math.round(a.blockChance)}%</b>`);
  }
  document.getElementById("inspBaseStats").innerHTML = statBits.map((s) => `<span>${s}</span>`).join("");

  // Quality
  const qWrap = document.getElementById("inspQualityWrap");
  qWrap.classList.toggle("hidden", !item.canHaveQuality);
  document.getElementById("inspQualityVal").textContent = `${item.quality || 0}%`;

  // Sockets Strip
  const sBar = document.getElementById("inspSocketsBar");
  const canSock = !!item.canHaveSockets;
  sBar.classList.toggle("hidden", !canSock);
  if (canSock) {
    const count = item.itemSocketCount || 0;
    document.getElementById("inspSocketCount").textContent = String(count);
    if (state.selectedSocketIdx > count) state.selectedSocketIdx = Math.max(1, count);
    const runes = item.runes || [];
    const tilesEl = document.getElementById("inspSocketTiles");
    if (count === 0) {
      tilesEl.innerHTML = `<div class="hint-line">0 sockets — click <b>+</b> to add up to ${Math.max(1, (item.socketLimit || 2) + 1)} sockets, then drag Runes or Soul Cores in.</div>`;
    } else {
      tilesEl.innerHTML = runes.map((r) => {
        const filled = r.name && r.name !== "None";
        const kind = r.type || "Rune";
        const sel = state.selectedSocketIdx === r.socketIdx ? "selected" : "";
        const eff = filled && r.lines && r.lines.length ? r.lines.join(" · ") : "Drop Rune / Soul Core here";
        return `
          <div class="socket-tile ${filled ? `filled ${esc(kind)}` : ""} ${sel}"
               data-socket-idx="${r.socketIdx}"
               draggable="${filled ? "true" : "false"}">
            <div class="socket-orb">${filled ? `<img src="${runeIconUrl(r.name, kind)}" alt="" loading="lazy" />` : r.socketIdx}</div>
            <div class="socket-info">
              <div class="socket-name">${filled ? esc(r.name) : `Socket #${r.socketIdx} (Empty)`}</div>
              <div class="socket-effect" title="${esc(eff)}">${esc(eff)}</div>
            </div>
            ${filled ? `<button class="socket-clear" data-clear-socket="${r.socketIdx}" title="Unsocket">✕</button>` : ""}
          </div>
        `;
      }).join("");
    }
    document.getElementById("runeTargetBanner").innerHTML =
      `Target: <b>${esc(item.title || item.name)}</b> · Socket #${Math.max(1, state.selectedSocketIdx)} (${count} socket${count === 1 ? "" : "s"})`;
  } else {
    document.getElementById("runeTargetBanner").innerHTML =
      `Target: <b>${esc(item.title || item.name)}</b> (This item base has no Rune sockets)`;
  }

  // Automatic Per-Item Conditional ("if ... / while ... / against ...") Toggle Pills
  const condBar = document.getElementById("inspConditionsBar");
  const condChips = document.getElementById("inspConditionChips");
  const conds = item.conditions || [];
  if (condBar && condChips) {
    condBar.classList.toggle("hidden", conds.length === 0);
    condChips.innerHTML = conds.map((c) => `
      <button class="cond-chip ${c.active ? "active" : ""}"
              data-cond-actor="${esc(c.actor)}"
              data-cond-var="${esc(c.var)}"
              data-cond-neg="${c.neg ? "1" : "0"}"
              data-cond-active="${c.active ? "1" : "0"}"
              title="${esc(c.modLine || c.label)}">
        <span class="cond-dot">${c.active ? "✓" : "○"}</span>
        <span>${esc(c.label)}</span>
      </button>
    `).join("");
  }

  // Mod Roll Editor with Visible (min-max) Ranges
  const mods = item.mods || [];
  const editableCount = mods.filter((m) => m.editable).length;
  document.getElementById("inspRollCount").textContent = `${editableCount} rollable / ${mods.length} total mods`;

  const sections = ["enchant", "rune", "implicit", "explicit"];
  const sectionTitles = { enchant: "Enchantments & Anoints", rune: "Socketed Runes / Soul Cores", implicit: "Implicit Modifiers", explicit: "Explicit Modifiers" };
  let html = "";
  for (const sec of sections) {
    const group = mods.filter((m) => m.section === sec);
    if (!group.length) continue;
    html += `<div class="mod-section-hdr">${sectionTitles[sec]}</div>`;
    group.forEach((m, gi) => {
      const rollPct = Math.round((m.roll ?? 0.5) * 100);
      const rangeBadge = m.minVal != null && m.maxVal != null
        ? `<span class="range-pill" title="Possible roll range for this tier">${m.minVal} – ${m.maxVal}</span>`
        : (m.editable ? `<span class="range-pill">Rollable</span>` : "");
      const tierBadge = m.tierLabel ? `<span class="tier-pill">${esc(m.tierLabel)}</span>` : "";
      const fracBadge = m.isFractured ? `<span class="tier-pill" style="color:var(--gold-bright)">Fractured</span>` : "";
      const handleAttr = m.editable && m.handle ? esc(JSON.stringify(m.handle)) : "";
      html += `
        <div class="mod-row section-${sec} ${m.isFractured ? "fractured" : ""} ${m.unsupported ? "unsupported" : ""}">
          <div class="mod-row-top">
            <span class="mod-rolled-text">${esc(m.rolledLine)}</span>
            <span class="mod-badges">${fracBadge}${tierBadge}${rangeBadge}</span>
          </div>
          ${m.editable ? `
            <div class="mod-slider-row">
              <span class="mod-range-template" title="${esc(m.rangeLine)}">${esc(m.rangeLine)}</span>
              <input type="range" class="roll-slider" min="0" max="100" step="1" value="${rollPct}"
                     data-item-id="${item.id}" data-handle="${handleAttr}" />
              <span class="roll-pct">${rollPct}%</span>
            </div>
          ` : ""}
        </div>
      `;
    });
  }
  document.getElementById("inspModsList").innerHTML = html || `<div class="hint-line">No modifiers on this item.</div>`;
}

// ---------------- Catalog Tab ----------------
async function loadCatalog(scoreLive = false) {
  state.catalogScored = scoreLive;
  const data = await rpc("query_catalog", {
    slotName: getActiveSlotName(state.selectedSlot),
    source: state.catalogSource,
    typeFilter: state.catalogType,
    search: state.catalogSearch,
    showBeta: state.showBeta,
    scoreLive,
    limit: 260,
  });
  state.catalogItems = data.items || [];
  state.catalogTypes = data.types || [];
  renderCatalogControls(data.total || state.catalogItems.length);
  renderCatalogList();
}

function renderCatalogControls(totalCount) {
  const sel = document.getElementById("catalogTypeSelect");
  const types = state.catalogTypes || [];
  const exists = types.some((t) => t.id === state.catalogType);
  if (!exists) state.catalogType = "ALL";
  sel.innerHTML = types.map((t) =>
    `<option value="${esc(t.id)}" ${t.id === state.catalogType ? "selected" : ""}>${esc(t.label)}</option>`
  ).join("");
  document.getElementById("catalogCount").textContent = `${state.catalogItems.length}/${totalCount}`;
}

function renderCatalogList() {
  const charLvl = Number(state.build?.character?.level || 100);
  const fitLbl = document.getElementById("lblFitMyLevel");
  if (fitLbl) fitLbl.textContent = `≤ Lv ${charLvl}`;
  let items = [...(state.catalogItems || [])];
  if (state.fitMyLevel) {
    items = items.filter((it) => getItemReqInfo(it).level <= charLvl);
  }
  if (state.catalogSort === "hitDps") items.sort((a, b) => (b.hitDpsPct || 0) - (a.hitDpsPct || 0));
  else if (state.catalogSort === "dotDps") items.sort((a, b) => (b.dotDpsPct || 0) - (a.dotDpsPct || 0));
  else if (state.catalogSort === "dps") items.sort((a, b) => (b.dpsPct || 0) - (a.dpsPct || 0));
  else if (state.catalogSort === "life") items.sort((a, b) => (b.lifeDelta || 0) - (a.lifeDelta || 0));
  else if (state.catalogSort === "armour") items.sort((a, b) => (b.armourDelta || 0) - (a.armourDelta || 0));
  else if (state.catalogSort === "evasion") items.sort((a, b) => (b.evasionDelta || 0) - (a.evasionDelta || 0));
  else if (state.catalogSort === "es") items.sort((a, b) => (b.esDelta || 0) - (a.esDelta || 0));
  else if (state.catalogSort === "res") items.sort((a, b) => (b.resDelta || 0) - (a.resDelta || 0));
  else if (state.catalogSort === "ehp") items.sort((a, b) => (b.ehpPct || 0) - (a.ehpPct || 0));
  else if (state.catalogSort === "reqLevel") items.sort((a, b) => getItemReqInfo(a).level - getItemReqInfo(b).level || (b.score || 0) - (a.score || 0));
  else if (state.catalogSort === "reqLevelDesc") items.sort((a, b) => getItemReqInfo(b).level - getItemReqInfo(a).level || (b.score || 0) - (a.score || 0));
  else if (state.catalogSort === "name") items.sort((a, b) => (a.title || "").localeCompare(b.title || ""));
  else if (state.catalogSort === "type") items.sort((a, b) => (a.colShort || "").localeCompare(b.colShort || "") || (b.score || 0) - (a.score || 0));
  else items.sort((a, b) => (b.score || 0) - (a.score || 0));

  const el = document.getElementById("catalogList");
  if (!items.length) {
    el.innerHTML = `<div class="inspector-empty">No items match this slot/type filter. Try switching source to <b>All Gear</b> or <b>All + Bases</b>.</div>`;
    return;
  }

  el.innerHTML = items.slice(0, 48).map((it, idx) => {
    const badges = [];
    if (it.hitDpsPct != null && Math.abs(it.hitDpsPct) >= 0.1) badges.push(`<span class="delta-badge ${it.hitDpsPct >= 0 ? "pos" : "neg"}">Hit ${fmtPct(it.hitDpsPct)}</span>`);
    if (it.dotDpsPct != null && Math.abs(it.dotDpsPct) >= 0.1) badges.push(`<span class="delta-badge ${it.dotDpsPct >= 0 ? "pos" : "neg"}">DoT ${fmtPct(it.dotDpsPct)}</span>`);
    if (!badges.length && it.dpsPct != null && Math.abs(it.dpsPct) >= 0.1) badges.push(`<span class="delta-badge ${it.dpsPct >= 0 ? "pos" : "neg"}">DPS ${fmtPct(it.dpsPct)}</span>`);
    if (it.lifeDelta != null && Math.abs(it.lifeDelta) >= 5) badges.push(`<span class="delta-badge ${it.lifeDelta >= 0 ? "pos" : "neg"}">${it.lifeDelta > 0 ? "+" : ""}${Math.round(it.lifeDelta)} Life</span>`);
    if (it.armourDelta != null && Math.abs(it.armourDelta) >= 20) badges.push(`<span class="delta-badge ${it.armourDelta >= 0 ? "pos" : "neg"}">${it.armourDelta > 0 ? "+" : ""}${fmtNum(it.armourDelta)} Arm</span>`);
    if (it.evasionDelta != null && Math.abs(it.evasionDelta) >= 20) badges.push(`<span class="delta-badge ${it.evasionDelta >= 0 ? "pos" : "neg"}">${it.evasionDelta > 0 ? "+" : ""}${fmtNum(it.evasionDelta)} Eva</span>`);
    if (it.esDelta != null && Math.abs(it.esDelta) >= 10) badges.push(`<span class="delta-badge ${it.esDelta >= 0 ? "pos" : "neg"}">${it.esDelta > 0 ? "+" : ""}${fmtNum(it.esDelta)} ES</span>`);
    const previewLines = (it.mods || []).filter((m) => m.section === "explicit" || m.section === "implicit").slice(0, 2)
      .map((m) => esc(m.rangeLine || m.rolledLine)).join("<br>");
    return `
      <div class="item-card rarity-${esc(it.rarity || "RARE")}"
           draggable="true"
           data-cat-idx="${idx}"
           data-cat-source="${esc(it.catalogSource)}"
           data-cat-key="${esc(it.catalogKey)}">
        <div class="card-top">
          <div style="display:flex;align-items:center;gap:8px;min-width:0">
            <img class="card-art" src="${itemIconUrl(it, state.selectedSlot)}" alt="" loading="lazy" />
            <div style="min-width:0">
              <div class="card-title txt-${esc(it.rarity || "RARE")}">${it.isBeta ? '<span style="color:#aaa">[Beta] </span>' : ""}${esc(it.title || it.name)}</div>
              <div class="card-sub">${esc(it.baseName)} · <span style="color:#a8c4e8">${esc(it.colShort || it.typeLabel)}</span> ${formatReqPillHtml(it)}</div>
            </div>
          </div>
          <div class="card-right" style="flex-wrap:wrap;justify-content:flex-end">${badges.slice(0, 3).join("")}</div>
        </div>
        ${previewLines ? `<div class="card-mods-preview">${previewLines}</div>` : ""}
        <div class="card-actions">
          <span class="hint" style="margin:0">Drag onto ${esc(SLOT_LABELS[state.selectedSlot] || state.selectedSlot)}</span>
          <div style="display:flex;gap:5px">
            <button class="poe-btn xs" data-add-stash="${idx}">+ Stash</button>
            <button class="poe-btn xs gold" data-equip-cat="${idx}">Equip</button>
          </div>
        </div>
      </div>
    `;
  }).join("") + (items.length > 48 ? `<button id="btnShowMoreCat" class="poe-btn" style="margin:6px auto">Show all ${items.length} items</button>` : "");
  state._renderedCatalog = items;
  const moreBtn = document.getElementById("btnShowMoreCat");
  if (moreBtn) {
    moreBtn.addEventListener("click", () => {
      moreBtn.remove();
      el.insertAdjacentHTML("beforeend", items.slice(48).map((it, oIdx) => {
        const idx = oIdx + 48;
        const previewLines = (it.mods || []).filter((m) => m.section === "explicit" || m.section === "implicit").slice(0, 2)
          .map((m) => esc(m.rangeLine || m.rolledLine)).join("<br>");
        return `
          <div class="item-card rarity-${esc(it.rarity || "RARE")}" draggable="true" data-cat-idx="${idx}" data-cat-source="${esc(it.catalogSource)}" data-cat-key="${esc(it.catalogKey)}">
            <div class="card-top">
              <div style="display:flex;align-items:center;gap:8px;min-width:0">
                <img class="card-art" src="${itemIconUrl(it, state.selectedSlot)}" alt="" loading="lazy" />
                <div style="min-width:0">
                  <div class="card-title txt-${esc(it.rarity || "RARE")}">${it.isBeta ? '<span style="color:#aaa">[Beta] </span>' : ""}${esc(it.title || it.name)}</div>
                  <div class="card-sub">${esc(it.baseName)} · <span style="color:#a8c4e8">${esc(it.colShort || it.typeLabel)}</span> ${formatReqPillHtml(it)}</div>
                </div>
              </div>
            </div>
            ${previewLines ? `<div class="card-mods-preview">${previewLines}</div>` : ""}
            <div class="card-actions">
              <span class="hint" style="margin:0">Drag onto ${esc(SLOT_LABELS[state.selectedSlot] || state.selectedSlot)}</span>
              <div style="display:flex;gap:5px">
                <button class="poe-btn xs" data-add-stash="${idx}">+ Stash</button>
                <button class="poe-btn xs gold" data-equip-cat="${idx}">Equip</button>
              </div>
            </div>
          </div>
        `;
      }).join(""));
    });
  }
}

// ---------------- Runes & Soul Cores Tab ----------------
async function loadValidRunes(scoreForSlot = false) {
  const item = getInspectedItem();
  if (!item || !item.canHaveSockets) {
    state.validRunes = [];
    renderRunesList();
    return;
  }
  state.runesScored = scoreForSlot;
  const data = await rpc("get_valid_runes", {
    itemId: item.id,
    scoreForSlot: scoreForSlot && item.equippedIn ? item.equippedIn : null,
    socketIdx: state.selectedSocketIdx,
  });
  state.validRunes = data.runes || [];
  renderRunesList();
}

function renderRunesList() {
  const q = (state.runeSearch || "").trim().toLowerCase();
  let list = (state.validRunes || []).filter((r) => {
    if (!r.name || r.name === "None") return false;
    if (state.runeKind !== "ALL" && r.type !== state.runeKind) return false;
    if (q) {
      const hay = `${r.name} ${r.type} ${(r.lines || []).join(" ")}`.toLowerCase();
      return q.split(/\s+/).every((tok) => hay.includes(tok));
    }
    return true;
  });

  if (state.runesScored) {
    list.sort((a, b) => (b.score || 0) - (a.score || 0));
  }

  const el = document.getElementById("runesList");
  if (!list.length) {
    el.innerHTML = `<div class="inspector-empty">No valid Runes / Soul Cores for the selected item (or none match your filter).</div>`;
    return;
  }

  el.innerHTML = list.map((r) => {
    const rb = [];
    if (r.hitDpsPct != null && Math.abs(r.hitDpsPct) >= 0.05) rb.push(`<span class="delta-badge ${r.hitDpsPct >= 0 ? "pos" : "neg"}">Hit ${fmtPct(r.hitDpsPct)}</span>`);
    if (r.dotDpsPct != null && Math.abs(r.dotDpsPct) >= 0.05) rb.push(`<span class="delta-badge ${r.dotDpsPct >= 0 ? "pos" : "neg"}">DoT ${fmtPct(r.dotDpsPct)}</span>`);
    if (!rb.length && r.dpsPct != null && Math.abs(r.dpsPct) >= 0.05) rb.push(`<span class="delta-badge ${r.dpsPct >= 0 ? "pos" : "neg"}">DPS ${fmtPct(r.dpsPct)}</span>`);
    if (r.lifeDelta != null && Math.abs(r.lifeDelta) >= 3) rb.push(`<span class="delta-badge ${r.lifeDelta >= 0 ? "pos" : "neg"}">${r.lifeDelta > 0 ? "+" : ""}${Math.round(r.lifeDelta)} Life</span>`);
    if (r.armourDelta != null && Math.abs(r.armourDelta) >= 15) rb.push(`<span class="delta-badge ${r.armourDelta >= 0 ? "pos" : "neg"}">${r.armourDelta > 0 ? "+" : ""}${fmtNum(r.armourDelta)} Arm</span>`);
    if (r.evasionDelta != null && Math.abs(r.evasionDelta) >= 15) rb.push(`<span class="delta-badge ${r.evasionDelta >= 0 ? "pos" : "neg"}">${r.evasionDelta > 0 ? "+" : ""}${fmtNum(r.evasionDelta)} Eva</span>`);
    if (r.esDelta != null && Math.abs(r.esDelta) >= 8) rb.push(`<span class="delta-badge ${r.esDelta >= 0 ? "pos" : "neg"}">${r.esDelta > 0 ? "+" : ""}${fmtNum(r.esDelta)} ES</span>`);
    if (r.resDelta != null && Math.abs(r.resDelta) >= 1) rb.push(`<span class="delta-badge ${r.resDelta >= 0 ? "pos" : "neg"}">${r.resDelta > 0 ? "+" : ""}${Math.round(r.resDelta)}% Res</span>`);
    return `
      <div class="item-card kind-${esc(r.type || "Rune")}"
           draggable="true"
           data-rune-name="${esc(r.name)}">
        <div class="card-top">
          <div style="display:flex;align-items:center;gap:8px;min-width:0">
            <img class="card-art" src="${runeIconUrl(r.name, r.type)}" alt="" loading="lazy" />
            <div style="min-width:0">
              <div class="card-title" style="color:var(--${r.type === "SoulCore" ? "soulcore" : (r.type === "Idol" ? "idol" : "rune")})">${esc(r.name)}</div>
              <div class="card-sub">${esc(r.type || "Rune")} · Slot: ${esc(r.slot || "")}${r.levelReq ? ` · Req Lv ${r.levelReq}` : ""}</div>
            </div>
          </div>
          <div class="card-right" style="flex-wrap:wrap;justify-content:flex-end">${rb.slice(0, 3).join("")}</div>
        </div>
        <div class="card-mods-preview">${(r.lines || []).map(esc).join("<br>")}</div>
        <div class="card-actions">
          <span class="hint" style="margin:0">Drag onto any socket · or click Slot</span>
          <button class="poe-btn xs gold" data-slot-rune-btn="${esc(r.name)}">Slot #${Math.max(1, state.selectedSocketIdx)}</button>
        </div>
      </div>
    `;
  }).join("");
}

// ---------------- Stash Tab ----------------
function setCenterTab(tabName) {
  state.centerTab = tabName === "inspector" ? "inspector" : "inventory";
  document.querySelectorAll("#centerSubTabs .ctab").forEach((b) => {
    b.classList.toggle("active", b.dataset.ctab === state.centerTab);
  });
  document.getElementById("ctab-inventory")?.classList.toggle("active", state.centerTab === "inventory");
  document.getElementById("ctab-inspector")?.classList.toggle("active", state.centerTab === "inspector");
  document.getElementById("invToolbar")?.classList.toggle("hidden", state.centerTab !== "inventory");
}

function getInventoryTileSpan(it) {
  const t = `${it.type || ""} ${it.typeLabel || ""} ${it.baseName || ""}`.toLowerCase();
  const allowed = it.allowedSlots || [];
  if (allowed.includes("Ring 1") || allowed.includes("Amulet") || allowed.includes("Charm 1") || t.includes("ring") || t.includes("amulet") || t.includes("charm") || t.includes("jewel")) {
    return { cols: 1, rows: 1 };
  }
  if (allowed.includes("Belt") || t.includes("belt")) {
    return { cols: 2, rows: 1 };
  }
  if (allowed.includes("Flask 1") || allowed.includes("Flask 2") || t.includes("flask") || t.includes("wand") || t.includes("dagger") || t.includes("claw")) {
    return { cols: 1, rows: 2 };
  }
  if (allowed.includes("Helmet") || allowed.includes("Gloves") || allowed.includes("Boots") || t.includes("focus") || t.includes("buckler")) {
    return { cols: 2, rows: 2 };
  }
  if (allowed.includes("Body Armour") || t.includes("bow") || t.includes("quiver") || t.includes("staff") || t.includes("two hand") || t.includes("shield") || t.includes("talisman")) {
    return { cols: 2, rows: 3 };
  }
  return { cols: 2, rows: 2 };
}

function renderInventoryGrid() {
  const grid = document.getElementById("invGrid");
  if (!grid || !state.build) return;
  const stash = state.build.stash || [];
  const unequippedCount = stash.filter((i) => !i.equippedIn).length;
  const badge = document.getElementById("invCountBadge");
  if (badge) badge.textContent = String(unequippedCount);

  const q = (state.invSearch || "").trim().toLowerCase();
  const items = stash.filter((it) => {
    if (!state.invShowEquipped && it.equippedIn) return false;
    if (q) {
      const hay = `${it.title} ${it.baseName} ${it.colShort} ${(it.mods || []).map((m) => m.rolledLine).join(" ")}`.toLowerCase();
      return q.split(/\s+/).every((tok) => hay.includes(tok));
    }
    return true;
  });

  if (!items.length) {
    grid.innerHTML = `<div class="inv-empty-msg">${
      q
        ? `No inventory items match "${esc(state.invSearch)}".`
        : `Your backpack inventory is empty — drag equipped gear down here to unequip, drag items from Gear Catalog, or click <b>+ Paste</b>.`
    }</div>`;
    return;
  }

  grid.innerHTML = items.map((it) => {
    const span = getInventoryTileSpan(it);
    const sockCount = it.itemSocketCount || 0;
    let pipsHtml = "";
    if (sockCount > 0) {
      const pips = [];
      for (let i = 0; i < sockCount; i++) {
        const r = (it.runes || [])[i];
        const filled = r && r.name && r.name !== "None";
        pips.push(`<span class="inv-pip ${filled ? "filled" : ""}"></span>`);
      }
      pipsHtml = `<div class="inv-tile-sockets">${pips.join("")}</div>`;
    }
    const selCls = state.inspectedItemId === it.id ? "selected" : "";
    const eqCls = it.equippedIn ? "is-equipped" : "";
    const rq = getItemReqInfo(it);
    const lvlTag = rq.level > 0
      ? `<span class="inv-lvl-tag ${rq.unmetLevel ? "unmet" : ""}">Lv ${rq.level}</span>`
      : "";
    return `
      <div class="inv-tile rarity-${esc(it.rarity || "RARE")} ${selCls} ${eqCls}"
           style="grid-column: span ${span.cols}; grid-row: span ${span.rows};"
           draggable="true"
           data-inv-id="${it.id}">
        ${it.equippedIn ? `<span class="inv-eq-tag">EQ</span>` : lvlTag}
        ${pipsHtml}
        <img src="${itemIconUrl(it, it.equippedIn || (it.allowedSlots || [])[0] || "")}" alt="${esc(it.title || it.name)}" loading="lazy" />
        <div class="inv-tile-name txt-${esc(it.rarity || "RARE")}">${esc(it.title || it.name)}</div>
      </div>
    `;
  }).join("");
}

function renderStashTab() {
  const stash = state.build ? (state.build.stash || []) : [];
  const counts = {};
  const labels = {};
  for (const it of stash) {
    const k = it.typeKey || it.type || "OTHER";
    counts[k] = (counts[k] || 0) + 1;
    labels[k] = it.typeLabel || it.type || k;
    if (it.setKey && it.setLabel) {
      counts[it.setKey] = (counts[it.setKey] || 0) + 1;
      labels[it.setKey] = `Set: ${it.setLabel}`;
    }
  }
  const typeSel = document.getElementById("stashTypeSelect");
  const opts = [{ id: "ALL", label: `All Stash (${stash.length})` }];
  Object.keys(counts).sort((a, b) => labels[a].localeCompare(labels[b])).forEach((k) => {
    opts.push({ id: k, label: `${labels[k]} (${counts[k]})` });
  });
  if (!opts.some((o) => o.id === state.stashType)) state.stashType = "ALL";
  typeSel.innerHTML = opts.map((o) => `<option value="${esc(o.id)}" ${o.id === state.stashType ? "selected" : ""}>${esc(o.label)}</option>`).join("");

  const q = (state.stashSearch || "").trim().toLowerCase();
  const filtered = stash.filter((it) => {
    if (state.stashType !== "ALL" && it.typeKey !== state.stashType && it.setKey !== state.stashType) return false;
    if (q) {
      const hay = `${it.title} ${it.baseName} ${it.colShort} ${(it.mods || []).map((m) => m.rolledLine).join(" ")}`.toLowerCase();
      return q.split(/\s+/).every((tok) => hay.includes(tok));
    }
    return true;
  });

  const el = document.getElementById("stashList");
  if (!filtered.length) {
    el.innerHTML = `<div class="inspector-empty">No items in Stash match this filter.</div>`;
    return;
  }
  el.innerHTML = filtered.map((it) => `
    <div class="item-card rarity-${esc(it.rarity || "RARE")} ${it.equippedIn ? "equipped-card" : ""}"
         draggable="true"
         data-stash-id="${it.id}">
      <div class="card-top">
        <div style="display:flex;align-items:center;gap:8px;min-width:0">
          <img class="card-art" src="${itemIconUrl(it, it.equippedIn || "")}" alt="" loading="lazy" />
          <div style="min-width:0">
            <div class="card-title txt-${esc(it.rarity || "RARE")}">${esc(it.title || it.name)}</div>
            <div class="card-sub">${esc(it.baseName)} · <span style="color:#a8c4e8">${esc(it.colShort || it.typeLabel)}</span> ${formatReqPillHtml(it)}</div>
          </div>
        </div>
        <div class="card-right">
          ${it.equippedIn ? `<span class="slot-pill">${esc(SLOT_LABELS[it.equippedIn] || it.equippedIn)}</span>` : ""}
        </div>
      </div>
      <div class="card-actions">
        <span class="hint" style="margin:0">${it.itemSocketCount || 0} sockets · ${(it.mods || []).filter((m) => m.editable).length} rollable mods</span>
        <div style="display:flex;gap:4px">
          <button class="poe-btn xs" data-inspect-stash="${it.id}">Inspect</button>
          <button class="poe-btn xs gold" data-equip-stash="${it.id}">Equip</button>
          ${!it.equippedIn ? `<button class="poe-btn xs danger" data-del-stash="${it.id}">Del</button>` : ""}
        </div>
      </div>
    </div>
  `).join("");
}

// ---------------- Skills Tab ----------------
function renderSkillsTab() {
  const skills = getSkillGroups();
  const el = document.getElementById("skillsList");
  el.innerHTML = skills.map((s) => {
    const idx = s.index ?? s.idx;
    const name = s.label || s.name || `Skill ${idx}`;
    const sel = state.selectedSkillIdx === idx;
    const gems = s.gems || [];
    const activeGem = gems.find((g) => !g.isSupport) || gems[0];
    const supports = s.supports || gems.filter((g) => g.isSupport).map((g, i) => ({ ...g, socketIdx: i + 1 }));
    const socketsHtml = [1, 2, 3, 4, 5].map((si) => {
      const sup = supports.find((x) => x.socketIdx === si);
      return `<div class="gem-sock ${sup ? "filled" : ""}" data-skill-idx="${idx}" data-sup-sock="${si}" draggable="${sup ? "true" : "false"}">${sup ? esc(sup.name) : `+ Sock ${si}`}</div>`;
    }).join("");
    return `
      <div class="skill-row-card ${sel ? "selected" : ""} ${s.isMain ? "is-main" : ""}" data-select-skill="${idx}">
        <div class="skill-row-head">
          <div>
            <span class="skill-name">${s.isMain ? "★ " : ""}${esc(name)}</span>
            <span class="hint">${activeGem ? `Lv ${activeGem.level}${activeGem.quality ? ` · ${activeGem.quality}%Q` : ""}` : ""}</span>
          </div>
          <div style="display:flex;align-items:center;gap:6px">
            ${s.isMain ? `<span class="skill-dps">Main Skill</span>` : `<button class="poe-btn xs gold" data-make-main="${idx}">Set Main</button>`}
          </div>
        </div>
        <div class="skill-sockets">${socketsHtml}</div>
      </div>
    `;
  }).join("");
  renderSupportsDrawer();
}

async function loadCompatibleSupports(groupIdx) {
  const data = await rpc("skill_action", { action: "list_supports", groupIdx });
  state.compatibleSupports = data.supports || [];
  renderSupportsDrawer();
}

function renderSupportsDrawer() {
  const q = (state.supportSearch || "").trim().toLowerCase();
  const list = (state.compatibleSupports || []).filter((g) => !q || g.name.toLowerCase().includes(q));
  const el = document.getElementById("supportsList");
  const sk = getSkillGroups().find((s) => (s.index ?? s.idx) === state.selectedSkillIdx);
  document.getElementById("supportsTitle").textContent = sk ? `Supports for ${sk.label || sk.name} (Drag onto sockets)` : "Compatible Supports";
  el.innerHTML = list.slice(0, 120).map((g) => `
    <div class="item-card" draggable="true" data-sup-gem-id="${esc(g.gemId)}">
      <div class="card-top">
        <div class="card-title">${esc(g.name)}</div>
        <div class="card-right">
          ${g.dpsPct != null ? `<span class="delta-badge ${g.dpsPct >= 0 ? "pos" : "neg"}">${fmtPct(g.dpsPct)} DPS</span>` : ""}
          <button class="poe-btn xs gold" data-slot-sup-id="${esc(g.gemId)}">Slot</button>
        </div>
      </div>
    </div>
  `).join("") || `<div class="hint-line" style="padding:8px">Click a skill above to load live-scored compatible supports.</div>`;
}

// ---------------- Rich Authentic PoE 2 Floating Hover Tooltip ----------------
const tooltipEl = document.getElementById("poeTooltip");

function buildCompareRowsHtml(delta, compareCtx = null) {
  if (delta === "loading") {
    const hdr = compareCtx ? `<div class="tt-cmp-hdr">${esc(compareCtx)}</div>` : "";
    return `<div class="tt-delta">${hdr}<div class="tt-cmp-loading">Calculating live stat comparison…</div></div>`;
  }
  if (!delta || typeof delta !== "object") return "";

  const hdr = compareCtx ? `<div class="tt-cmp-hdr">${esc(compareCtx)}</div>` : "";

  // Prefer original PoB2 full cascading BuildDisplayStats comparison lines when provided!
  if (Array.isArray(delta.compareLines) && delta.compareLines.length > 0) {
    const better = [];
    const worse = [];
    const neutral = [];
    for (const ln of delta.compareLines) {
      const txt = ln.text || `${ln.label || ""}`;
      if (ln.isBetter) {
        better.push(`<div class="tt-cmp-row txt-pos"><span class="tt-cmp-arrow">▲</span><span class="tt-cmp-lbl">${esc(txt)}</span></div>`);
      } else if (ln.isWorse) {
        worse.push(`<div class="tt-cmp-row txt-neg"><span class="tt-cmp-arrow">▼</span><span class="tt-cmp-lbl">${esc(txt)}</span></div>`);
      } else {
        neutral.push(`<div class="tt-cmp-row" style="color:var(--text-muted)"><span class="tt-cmp-arrow">•</span><span class="tt-cmp-lbl">${esc(txt)}</span></div>`);
      }
    }
    return `<div class="tt-delta">${hdr}${better.join("")}${worse.join("")}${neutral.join("")}</div>`;
  }

  const better = [];
  const worse = [];
  const pushRow = (isBetter, label, text) => {
    const html = `<div class="tt-cmp-row ${isBetter ? "txt-pos" : "txt-neg"}"><span class="tt-cmp-arrow">${isBetter ? "▲" : "▼"}</span><span class="tt-cmp-lbl">${label}</span><span class="tt-cmp-val">${text}</span></div>`;
    (isBetter ? better : worse).push(html);
  };

  if (Math.abs(delta.dpsPct || 0) >= 0.05 || Math.abs(delta.dps || 0) >= 1) {
    const pos = (delta.dps || delta.dpsPct || 0) >= 0;
    pushRow(pos, "Combined DPS", `${fmtPct(delta.dpsPct || 0)} (${pos ? "+" : ""}${fmtNum(delta.dps || 0)})`);
  }
  if (Math.abs(delta.hitDpsPct || 0) >= 0.05 || Math.abs(delta.hitDps || 0) >= 1) {
    const pos = (delta.hitDps || delta.hitDpsPct || 0) >= 0;
    pushRow(pos, "Hit DPS", `${fmtPct(delta.hitDpsPct || 0)} (${pos ? "+" : ""}${fmtNum(delta.hitDps || 0)})`);
  }
  if (Math.abs(delta.dotDpsPct || 0) >= 0.05 || Math.abs(delta.dotDps || 0) >= 1) {
    const pos = (delta.dotDps || delta.dotDpsPct || 0) >= 0;
    pushRow(pos, "DoT (Poison/Bleed/Ignite)", `${fmtPct(delta.dotDpsPct || 0)} (${pos ? "+" : ""}${fmtNum(delta.dotDps || 0)})`);
  }
  if (Math.abs(delta.poisonMaxPct || 0) >= 0.05 && Math.abs((delta.poisonMaxPct || 0) - (delta.dotDpsPct || 0)) >= 0.2) {
    const pos = (delta.poisonMax || delta.poisonMaxPct || 0) >= 0;
    pushRow(pos, "Max-Stack Poison", `${fmtPct(delta.poisonMaxPct || 0)} (${pos ? "+" : ""}${fmtNum(delta.poisonMax || 0)})`);
  }
  if (Math.abs(delta.ehpPct || 0) >= 0.05 || Math.abs(delta.ehp || 0) >= 5) {
    const pos = (delta.ehp || delta.ehpPct || 0) >= 0;
    pushRow(pos, "Total EHP", `${fmtPct(delta.ehpPct || 0)} (${pos ? "+" : ""}${fmtNum(delta.ehp || 0)})`);
  }
  if (Math.abs(delta.life || 0) >= 1) {
    const pos = delta.life >= 0;
    const pctStr = Math.abs(delta.lifePct || 0) >= 0.05 ? ` (${fmtPct(delta.lifePct)})` : "";
    pushRow(pos, "Max Life", `${pos ? "+" : ""}${Math.round(delta.life)}${pctStr}`);
  }
  if (Math.abs(delta.armour || 0) >= 1) {
    const pos = delta.armour >= 0;
    const pctStr = Math.abs(delta.armourPct || 0) >= 0.05 ? ` (${fmtPct(delta.armourPct)})` : "";
    pushRow(pos, "Armour", `${pos ? "+" : ""}${fmtNum(delta.armour)}${pctStr}`);
  }
  if (Math.abs(delta.evasion || 0) >= 1) {
    const pos = delta.evasion >= 0;
    const pctStr = Math.abs(delta.evasionPct || 0) >= 0.05 ? ` (${fmtPct(delta.evasionPct)})` : "";
    pushRow(pos, "Evasion", `${pos ? "+" : ""}${fmtNum(delta.evasion)}${pctStr}`);
  }
  if (Math.abs(delta.es || 0) >= 1) {
    const pos = delta.es >= 0;
    const pctStr = Math.abs(delta.esPct || 0) >= 0.05 ? ` (${fmtPct(delta.esPct)})` : "";
    pushRow(pos, "Energy Shield", `${pos ? "+" : ""}${fmtNum(delta.es)}${pctStr}`);
  }
  if (Math.abs(delta.block || 0) >= 0.5) {
    const pos = delta.block >= 0;
    pushRow(pos, "Block Chance", `${pos ? "+" : ""}${Math.round(delta.block)}%`);
  }
  const resMap = [
    ["Fire Res", delta.fireRes],
    ["Cold Res", delta.coldRes],
    ["Lightning Res", delta.lightningRes ?? delta.lightRes],
    ["Chaos Res", delta.chaosRes],
  ];
  let anyIndRes = false;
  for (const [lbl, val] of resMap) {
    if (Math.abs(val || 0) >= 1) {
      anyIndRes = true;
      pushRow(val >= 0, lbl, `${val > 0 ? "+" : ""}${Math.round(val)}%`);
    }
  }
  if (!anyIndRes && Math.abs(delta.resGain || 0) >= 1) {
    pushRow(delta.resGain >= 0, "Total Resists", `${delta.resGain > 0 ? "+" : ""}${Math.round(delta.resGain)}%`);
  }
  const sp = delta.spiritGain ?? delta.spirit;
  if (Math.abs(sp || 0) >= 1) {
    pushRow(sp >= 0, "Spirit", `${sp > 0 ? "+" : ""}${Math.round(sp)}`);
  }

  if (!better.length && !worse.length) {
    return `<div class="tt-delta">${hdr}<div class="tt-cmp-loading">No stat change vs currently equipped item</div></div>`;
  }
  return `<div class="tt-delta">${hdr}${better.join("")}${worse.join("")}</div>`;
}

function showItemTooltip(item, ev, delta = null, compareCtx = null) {
  if (!item) return;
  const props = [];
  if (item.weaponData) {
    const w = item.weaponData;
    if (w.totalDps > 0) props.push(`Total DPS: <b>${fmtNum(w.totalDps)}</b> (pDPS ${fmtNum(w.pDps)}${w.eDps > 0 ? ` / eDPS ${fmtNum(w.eDps)}` : ""})`);
    if (w.aps > 0) props.push(`Attacks/sec: <b>${w.aps.toFixed(2)}</b> · Crit: <b>${w.crit.toFixed(1)}%</b>`);
  }
  if (item.armourData) {
    const a = item.armourData;
    if (a.armour > 0) props.push(`Armour: <b>${Math.round(a.armour)}</b>`);
    if (a.evasion > 0) props.push(`Evasion: <b>${Math.round(a.evasion)}</b>`);
    if (a.es > 0) props.push(`Energy Shield: <b>${Math.round(a.es)}</b>`);
    if (a.blockChance > 0) props.push(`Block Chance: <b>${Math.round(a.blockChance)}%</b>`);
  }
  if (item.quality > 0) props.push(`Quality: <b style="color:#88aaff">+${item.quality}%</b>`);
  if (item.itemSocketCount > 0) {
    const filled = (item.runes || []).filter((r) => r.name && r.name !== "None").map((r) => r.name);
    props.push(`Sockets: <b>${item.itemSocketCount}</b>${filled.length ? ` (${esc(filled.join(", "))})` : ""}`);
  }

  if (item.itemLevel > 0) {
    props.push(`Item Level: <b>${item.itemLevel}</b>`);
  }
  const reqHtml = formatTooltipReqHtml(item);

  const modsHtml = (item.mods || []).map((m) => {
    const rng = m.minVal != null && m.maxVal != null ? `<span class="tt-mod-range">[${m.minVal}–${m.maxVal}]</span>` : "";
    return `<div class="tt-mod ${esc(m.section)}">${esc(m.rolledLine)}${rng}</div>`;
  }).join("");

  const deltaHtml = buildCompareRowsHtml(delta, compareCtx);

  tooltipEl.innerHTML = `
    <div class="tt-hdr ${esc(item.rarity || "RARE")}">
      <div class="tt-title txt-${esc(item.rarity || "RARE")}">${esc(item.title || item.name)}</div>
      <div class="tt-base">${esc(item.baseName || "")}</div>
    </div>
    <div class="tt-body">
      <img class="tt-art" src="${itemIconUrl(item, item.equippedIn || state.selectedSlot)}" alt="" />
      ${props.length ? props.map((p) => `<div class="tt-prop">${p}</div>`).join("") + `<div class="tt-sep"></div>` : ""}
      ${reqHtml ? reqHtml + `<div class="tt-sep"></div>` : ""}
      ${modsHtml || `<div class="tt-prop">Normal Base Item</div>`}
    </div>
    ${deltaHtml}
  `;
  tooltipEl.classList.remove("hidden");
  positionTooltip(ev);
}

function showRuneTooltip(rune, ev, delta = null, compareCtx = null) {
  if (!rune) return;
  const deltaHtml = buildCompareRowsHtml(delta, compareCtx);
  const modLines = Array.isArray(rune.lines) && rune.lines.length
    ? rune.lines.map((l) => `<div class="tt-mod rune">${esc(l)}</div>`).join("")
    : (rune.modText ? `<div class="tt-mod rune">${esc(rune.modText)}</div>` : "");
  tooltipEl.innerHTML = `
    <div class="tt-hdr MAGIC">
      <div class="tt-title" style="color:var(--gold-bright)">${esc(rune.name)}</div>
      <div class="tt-base">${esc(rune.type || rune.kind || "Rune / Soul Core")}${rune.levelReq ? ` · Req Lv ${rune.levelReq}` : ""}</div>
    </div>
    <div class="tt-body">
      <img class="tt-art" src="${runeIconUrl(rune.name, rune.type || rune.kind || "RUNE")}" alt="" />
      ${modLines}
    </div>
    ${deltaHtml}
  `;
  tooltipEl.classList.remove("hidden");
  positionTooltip(ev);
}

function scheduleHoverPreview({ cacheKey, ev, renderWith, fetcher }) {
  if (state.activeView !== "equipment") return;
  state.lastMouseEv = ev;
  const cached = state.previewCache[cacheKey];
  if (state.hoverKey === cacheKey && !tooltipEl.classList.contains("hidden")) {
    positionTooltip(ev);
    return;
  }
  state.hoverKey = cacheKey;
  clearTimeout(state.hoverTimer);

  if (cached && cached !== "pending") {
    renderWith(cached.delta, cached.compareCtx, ev);
    previewDeltaOnSheet(cached.delta);
    return;
  }

  renderWith("loading", "Comparing live stats…", ev);
  state.hoverTimer = setTimeout(async () => {
    if (state.hoverKey !== cacheKey || state.activeView !== "equipment") return;
    if (state.previewCache[cacheKey] === "pending") return;
    state.previewCache[cacheKey] = "pending";
    try {
      const res = await fetcher();
      const entry = {
        delta: res.delta,
        compareCtx: res.compareCtx || (res.slotName
          ? `Equipping in ${res.slotName}${res.replacedName ? ` (vs ${res.replacedName})` : ""}`
          : "Live Comparison"),
      };
      state.previewCache[cacheKey] = entry;
      if (state.hoverKey === cacheKey && state.activeView === "equipment" && !tooltipEl.classList.contains("hidden")) {
        renderWith(entry.delta, entry.compareCtx, state.lastMouseEv || ev);
        previewDeltaOnSheet(entry.delta);
      }
    } catch (_) {
      delete state.previewCache[cacheKey];
    }
  }, 35);
}

function positionTooltip(ev) {
  if (tooltipEl.classList.contains("hidden")) return;
  const pad = 16;
  const tw = tooltipEl.offsetWidth || 360;
  const th = tooltipEl.offsetHeight || 220;
  let x = ev.clientX + pad;
  let y = ev.clientY + pad;
  if (x + tw > window.innerWidth - 8) x = Math.max(8, ev.clientX - tw - pad);
  if (y + th > window.innerHeight - 8) y = Math.max(8, window.innerHeight - th - 8);
  tooltipEl.style.left = `${x}px`;
  tooltipEl.style.top = `${y}px`;
}

function hideTooltip() {
  clearTimeout(state.hoverTimer);
  state.hoverKey = null;
  tooltipEl.classList.add("hidden");
  clearSheetPreview();
}

// ---------------- Event Wiring (Drag-and-Drop + Sliders + Controls) ----------------
function wireEvents() {
  // Top-Level View Tabs (Equipment | Skills & Weapons | Passive Tree)
  document.getElementById("mainViewTabs")?.addEventListener("click", (e) => {
    const btn = e.target.closest(".vtab");
    if (!btn) return;
    const view = btn.dataset.view;
    state.activeView = view;
    document.querySelectorAll("#mainViewTabs .vtab").forEach((b) => b.classList.toggle("active", b === btn));
    document.querySelectorAll(".view-pane").forEach((p) => p.classList.toggle("active", p.id === `view-${view}`));
    hideTooltip();
    if (view === "skills" && window.SkillsView) {
      window.SkillsView.render();
    } else if (view === "tree" && window.TreeView) {
      if (window.TreeView.onActivated) window.TreeView.onActivated();
      else window.TreeView.render();
    } else if (view === "calcs" && window.CalcsView) {
      window.CalcsView.render();
    } else if (view === "economy" && window.PoB2EconomyView) {
      window.PoB2EconomyView.mount();
    }
  });

  // Import from PoE 2 Modal (Account Characters + Share Code / URL / XML)
  const impModal = document.getElementById("importModal");
  let selectedImportChar = null;
  const openImport = async () => {
    impModal.classList.remove("hidden");
    try {
      const r = await fetch("/api/import/status").then((x) => x.json());
      const st = r.result || {};
      document.getElementById("importAuthStatus").innerHTML = st.signedIn
        ? `<span class="txt-pos">Signed in${st.accountName ? ` as <b>${esc(st.accountName)}</b>` : " (PoB2 OAuth token found)"}</span>`
        : `<span style="color:var(--warn)">Not signed in — click Sign in with Path of Exile</span>`;
    } catch (_) {}
  };
  const closeImport = () => impModal.classList.add("hidden");
  document.getElementById("btnImportPoe2")?.addEventListener("click", openImport);
  document.getElementById("btnCloseImport")?.addEventListener("click", closeImport);
  document.getElementById("btnCancelImport")?.addEventListener("click", closeImport);
  document.getElementById("btnCancelImport2")?.addEventListener("click", closeImport);
  document.querySelectorAll(".itab").forEach((b) => {
    b.addEventListener("click", () => {
      document.querySelectorAll(".itab").forEach((x) => x.classList.toggle("active", x === b));
      document.querySelectorAll(".import-pane").forEach((p) => p.classList.toggle("active", p.id === `itab-${b.dataset.itab}`));
    });
  });
  document.getElementById("btnPoeSignIn")?.addEventListener("click", async () => {
    const r = await fetch("/api/import/signin", { method: "POST" }).then((x) => x.json());
    if (r.ok) {
      showToast(`<span class="txt-pos">Opened Path of Exile OAuth in your browser — complete sign-in, then click Load Characters.</span>`);
    } else {
      showToast(`<span class="txt-neg">${esc(r.error || "Sign-in failed")}</span>`);
    }
  });
  document.getElementById("btnLoadChars")?.addEventListener("click", async () => {
    const listEl = document.getElementById("importCharList");
    listEl.innerHTML = `<div class="hint-line" style="padding:12px">Loading characters from api.pathofexile.com…</div>`;
    try {
      const r = await fetch("/api/import/characters").then((x) => x.json());
      if (!r.ok) {
        listEl.innerHTML = `<div class="alert-item danger">${esc(r.error || "Failed to load characters")}</div>`;
        return;
      }
      const chars = r.result?.characters || [];
      if (!chars.length) {
        listEl.innerHTML = `<div class="hint-line" style="padding:12px">No Path of Exile 2 characters found on this account.</div>`;
        return;
      }
      selectedImportChar = chars[0].name;
      listEl.innerHTML = chars.map((c, idx) => `
        <div class="char-pick-row ${idx === 0 ? "selected" : ""}" data-char-name="${esc(c.name)}">
          <div><b style="color:var(--gold-bright)">${esc(c.name)}</b> <span class="hint">Lv ${c.level} ${esc(c.class)}</span></div>
          <span class="type-pill">${esc(c.league)}</span>
        </div>
      `).join("");
    } catch (err) {
      listEl.innerHTML = `<div class="alert-item danger">${esc(err.message)}</div>`;
    }
  });
  document.getElementById("importCharList")?.addEventListener("click", (e) => {
    const row = e.target.closest(".char-pick-row");
    if (!row) return;
    selectedImportChar = row.dataset.charName;
    document.querySelectorAll("#importCharList .char-pick-row").forEach((r) => r.classList.toggle("selected", r === row));
  });
  const refreshBuildsList = async (activeName) => {
    const bList = await rpc("list_builds", {});
    state.builds = bList.builds || [];
    const sel = document.getElementById("buildSelect");
    sel.innerHTML = state.builds.map((b) => `<option value="${esc(b)}" ${b === (activeName || bList.currentBuild) ? "selected" : ""}>${esc(b.replace(/\.xml$/i, ""))}</option>`).join("");
  };
  document.getElementById("btnConfirmImportChar")?.addEventListener("click", async () => {
    if (!selectedImportChar) { showToast(`<span class="txt-neg">Select a character first.</span>`); return; }
    setStatus("busy", "Importing character…");
    try {
      const r = await fetch("/api/import/character", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          characterName: selectedImportChar,
          importTree: document.getElementById("chkImpTree").checked,
          importItems: document.getElementById("chkImpItems").checked,
          save: document.getElementById("chkImpSave").checked,
          buildName: document.getElementById("impBuildName").value.trim() || selectedImportChar,
        }),
      }).then((x) => x.json());
      if (!r.ok) throw new Error(r.error || "Import failed");
      const data = r.result || r.data;
      closeImport();
      state.inspectedItemId = null;
      applyNewState(data.state);
      await refreshBuildsList(data.name);
      await loadCatalog(false);
      showToast(`<span class="txt-pos">Imported ${esc(data.name || selectedImportChar)} from Path of Exile 2!</span>`);
    } catch (err) {
      setStatus("error", err.message);
      showToast(`<span class="txt-neg">${esc(err.message)}</span>`);
    }
  });
  document.getElementById("btnConfirmImportCode")?.addEventListener("click", async () => {
    const code = document.getElementById("importCodeArea").value.trim();
    if (!code) return;
    setStatus("busy", "Importing build…");
    try {
      const r = await fetch("/api/import/code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code,
          buildName: document.getElementById("impCodeName").value.trim() || "Imported",
          save: true,
        }),
      }).then((x) => x.json());
      if (!r.ok) throw new Error(r.error || "Import failed");
      const data = r.result || r.data;
      closeImport();
      state.inspectedItemId = null;
      applyNewState(data.state);
      await refreshBuildsList(data.name);
      await loadCatalog(false);
      showToast(`<span class="txt-pos">Imported ${esc(data.name || "build")}!</span>`);
    } catch (err) {
      setStatus("error", err.message);
      showToast(`<span class="txt-neg">${esc(err.message)}</span>`);
    }
  });

  // Build selector & save
  document.getElementById("buildSelect").addEventListener("change", async (e) => {
    const st = await rpc("load_build", { name: e.target.value });
    state.inspectedItemId = null;
    applyNewState(st);
    await loadCatalog(false);
    await loadValidRunes(false);
  });

  document.getElementById("btnSaveBuild").addEventListener("click", async () => {
    const res = await rpc("save_build", {});
    showToast(`<span class="txt-pos">Saved ${esc(res.name || "build")}</span>`);
  });

  const doUndoRedo = async (action) => {
    try {
      const r = await rpc("undo_redo", { action });
      if (r && r.state) {
        applyNewState(r.state, r.delta);
        showToast(`<span class="txt-pos">${action === "undo" ? "Undone" : "Redone"}</span>`);
      }
    } catch (_) {}
  };
  document.getElementById("btnUndo")?.addEventListener("click", () => doUndoRedo("undo"));
  document.getElementById("btnRedo")?.addEventListener("click", () => doUndoRedo("redo"));
  document.addEventListener("keydown", (e) => {
    const tag = (e.target && e.target.tagName) || "";
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === "z") {
      if (state.build?.canUndo) { e.preventDefault(); doUndoRedo("undo"); }
    } else if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === "y" || (e.shiftKey && e.key.toLowerCase() === "z"))) {
      if (state.build?.canRedo) { e.preventDefault(); doUndoRedo("redo"); }
    }
  });

  // Weapon Sets
  const switchWeaponSet = async (ws) => {
    const r = await rpc("set_weapon_set", { weaponSet: ws });
    if (state.selectedSlot === "Weapon 1" || state.selectedSlot === "Weapon 2") {
      const slotKey = ws === 2 ? `${state.selectedSlot} Swap` : state.selectedSlot;
      const newItem = r.state?.slots?.[slotKey]?.item || null;
      state.inspectedItemId = newItem ? newItem.id : null;
    }
    applyNewState(r.state, r.delta);
    await loadCatalog(false);
    if (state.activeTab === "runes") await loadValidRunes(false);
  };
  document.getElementById("btnWSet1").addEventListener("click", () => switchWeaponSet(1));
  document.getElementById("btnWSet2").addEventListener("click", () => switchWeaponSet(2));

  // Combat Distance (In Presence vs Ranged) & Boss Toggle
  document.getElementById("btnRangeClose")?.addEventListener("click", async () => {
    const r = await rpc("set_combat_config", { enemyDistance: 20 });
    applyNewState(r.state, r.delta);
  });
  document.getElementById("btnRangeFar")?.addEventListener("click", async () => {
    const r = await rpc("set_combat_config", { enemyDistance: 60 });
    applyNewState(r.state, r.delta);
  });
  document.getElementById("btnBossToggle")?.addEventListener("click", async () => {
    const cur = state.build?.stats?.enemyIsBoss || "None";
    const next = cur === "None" ? "Pinnacle" : "None";
    const r = await rpc("set_combat_config", { enemyIsBoss: next });
    applyNewState(r.state, r.delta);
  });

  // Main Skill
  document.getElementById("mainSkillSelect").addEventListener("change", async (e) => {
    const r = await rpc("skill_action", { action: "set_main", groupIdx: Number(e.target.value) });
    applyNewState(r.state, r.delta);
  });

  // Right Tabs
  document.querySelectorAll(".rtab").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.activeTab = btn.dataset.tab;
      document.querySelectorAll(".rtab").forEach((b) => b.classList.toggle("active", b === btn));
      document.querySelectorAll(".tab-pane").forEach((p) => p.classList.toggle("active", p.id === `tab-${state.activeTab}`));
      if (state.activeTab === "runes") loadValidRunes(false);
      if (state.activeTab === "skills") loadCompatibleSupports(state.selectedSkillIdx);
    });
  });

  // Paper-Doll Clicks, Tooltips & Drag-and-Drop
  const pd = document.getElementById("paperdollGrid");
  pd.addEventListener("click", async (e) => {
    const actBtn = e.target.closest("[data-toggle-slot-active]");
    if (actBtn) {
      e.stopPropagation();
      const sName = actBtn.dataset.toggleSlotActive;
      const r = await rpc("toggle_slot_active", { slotName: sName });
      applyNewState(r.state, r.delta);
      return;
    }
    const slotEl = e.target.closest(".eq-slot");
    if (!slotEl) return;
    if (slotEl.dataset.swapSet != null) {
      const ws = state.build?.character?.weaponSet || 1;
      const nextWs = ws === 1 ? 2 : 1;
      const r = await rpc("set_weapon_set", { weaponSet: nextWs });
      if (state.selectedSlot === "Weapon 1" || state.selectedSlot === "Weapon 2") {
        const slotKey = nextWs === 2 ? `${state.selectedSlot} Swap` : state.selectedSlot;
        const newItem = r.state?.slots?.[slotKey]?.item || null;
        state.inspectedItemId = newItem ? newItem.id : null;
      }
      applyNewState(r.state, r.delta);
      await loadCatalog(false);
      if (state.activeTab === "runes") await loadValidRunes(false);
      return;
    }
    state.selectedSlot = slotEl.dataset.slot;
    const item = getSlotObj(state.selectedSlot)?.item;
    state.inspectedItemId = item ? item.id : null;
    state.selectedSocketIdx = 1;
    renderPaperDoll();
    renderInventoryGrid();
    renderInspector();
    await loadCatalog(false);
    if (state.activeTab === "runes") await loadValidRunes(false);
  });

  pd.addEventListener("dblclick", (e) => {
    const slotEl = e.target.closest(".eq-slot");
    if (!slotEl || slotEl.dataset.swapSet != null) return;
    const item = getSlotObj(slotEl.dataset.slot)?.item;
    if (item) {
      state.inspectedItemId = item.id;
      renderInspector();
      setCenterTab("inspector");
    }
  });

  pd.addEventListener("mousemove", (e) => {
    const slotEl = e.target.closest(".eq-slot");
    if (!slotEl) { hideTooltip(); return; }
    const item = getSlotObj(slotEl.dataset.slot)?.item;
    if (item) showItemTooltip(item, e);
    else hideTooltip();
  });
  pd.addEventListener("mouseleave", hideTooltip);

  const isDropAllowedOnEqSlot = (payload, baseSlot) => {
    if (!payload || !baseSlot) return false;
    if (payload.kind === "CATALOG_ITEM" || payload.kind === "STASH_ITEM") {
      return Array.isArray(payload.allowedSlots) && payload.allowedSlots.includes(baseSlot);
    }
    if (payload.kind === "EQUIPPED_SLOT") {
      const targetSlot = getActiveSlotName(baseSlot);
      if (payload.slotName === targetSlot) return false;
      if (!Array.isArray(payload.allowedSlots) || !payload.allowedSlots.includes(baseSlot)) return false;
      // If destination slot already holds an item, that item must also fit back in the source slot!
      const dstItem = getSlotObj(baseSlot)?.item;
      if (dstItem) {
        const dstAllowed = dstItem.allowedSlots || [];
        if (!dstAllowed.includes(payload.sourceBaseSlot)) return false;
      }
      return true;
    }
    if (payload.kind === "RUNE") {
      const dstItem = getSlotObj(baseSlot)?.item;
      if (!dstItem || !dstItem.canHaveSockets) return false;
      if (Array.isArray(payload.compatibleBaseSlots)) {
        return payload.compatibleBaseSlots.includes(baseSlot);
      }
      return false;
    }
    return false;
  };

  const applyDragTargetHints = (payload) => {
    document.querySelectorAll(".eq-slot").forEach((el) => {
      const baseSlot = el.dataset.slot;
      const ok = isDropAllowedOnEqSlot(payload, baseSlot);
      el.classList.toggle("drag-target-allowed", ok);
      el.classList.toggle("drag-target-blocked", !!payload && !ok);
    });
    const inspItem = getInspectedItem();
    document.querySelectorAll("#inspSocketTiles .socket-tile").forEach((tile) => {
      let ok = false;
      if (payload?.kind === "RUNE" && inspItem?.canHaveSockets) {
        ok = true; // runesList only shows runes valid for the currently inspected item
      } else if (
        payload?.kind === "ITEM_SOCKET" &&
        inspItem &&
        payload.itemId === inspItem.id &&
        Number(tile.dataset.socketIdx) !== payload.socketIdx
      ) {
        ok = true;
      }
      tile.classList.toggle("drag-target-allowed", ok);
      tile.classList.toggle("drag-target-blocked", !!payload && !ok);
    });
    const invWrap = document.getElementById("invGridWrap");
    if (invWrap) {
      const allowInvDrop = payload?.kind === "EQUIPPED_SLOT" || payload?.kind === "CATALOG_ITEM";
      invWrap.classList.toggle("drag-target-allowed", !!allowInvDrop);
    }
  };

  const clearDragTargetHints = () => {
    document.querySelectorAll(".drag-target-allowed, .drag-target-blocked, .drag-over-valid, .drag-over-invalid").forEach((el) => {
      el.classList.remove("drag-target-allowed", "drag-target-blocked", "drag-over-valid", "drag-over-invalid");
    });
  };

  // Center Sub-Tabs (Inventory Grid | Item Inspector)
  document.getElementById("centerSubTabs")?.addEventListener("click", (e) => {
    const btn = e.target.closest(".ctab");
    if (!btn) return;
    setCenterTab(btn.dataset.ctab);
  });
  document.getElementById("invSearchInput")?.addEventListener("input", (e) => {
    state.invSearch = e.target.value || "";
    renderInventoryGrid();
  });
  document.getElementById("chkInvShowEquipped")?.addEventListener("change", (e) => {
    state.invShowEquipped = !!e.target.checked;
    renderInventoryGrid();
  });

  // 1:1 PoE 2 Inventory Grid Interactions (Drag UP to equip, Drag DOWN to unequip, Hover live diff, Double-click to inspect)
  const invGrid = document.getElementById("invGrid");
  const invWrap = document.getElementById("invGridWrap");
  invGrid?.addEventListener("dragstart", (e) => {
    const tile = e.target.closest(".inv-tile");
    if (!tile) return;
    const id = Number(tile.dataset.invId);
    const it = (state.build?.stash || []).find((x) => x.id === id);
    if (!it) { e.preventDefault(); return; }
    state.dragPayload = {
      kind: "STASH_ITEM",
      itemId: id,
      allowedSlots: it.allowedSlots || [],
    };
    e.dataTransfer.effectAllowed = "move";
    hideTooltip();
    applyDragTargetHints(state.dragPayload);
  });
  invGrid?.addEventListener("click", async (e) => {
    const tile = e.target.closest(".inv-tile");
    if (!tile) return;
    const id = Number(tile.dataset.invId);
    const it = (state.build?.stash || []).find((x) => x.id === id);
    if (!it) return;
    if (e.ctrlKey && !it.equippedIn) {
      const allowed = it.allowedSlots || [];
      if (allowed.length) {
        const baseSlot = allowed.includes(state.selectedSlot) ? state.selectedSlot : allowed[0];
        const r = await rpc("equip_item", { slotName: getActiveSlotName(baseSlot), itemId: id });
        state.selectedSlot = baseSlot;
        applyNewState(r.state, r.delta, { id });
      }
      return;
    }
    state.inspectedItemId = id;
    renderInventoryGrid();
    renderInspector();
  });
  invGrid?.addEventListener("dblclick", (e) => {
    const tile = e.target.closest(".inv-tile");
    if (!tile) return;
    state.inspectedItemId = Number(tile.dataset.invId);
    renderInspector();
    setCenterTab("inspector");
  });
  invGrid?.addEventListener("mousemove", (e) => {
    const tile = e.target.closest(".inv-tile");
    if (!tile) { hideTooltip(); return; }
    const id = Number(tile.dataset.invId);
    const it = (state.build?.stash || []).find((x) => x.id === id);
    if (!it) { hideTooltip(); return; }
    if (it.equippedIn) {
      showItemTooltip(it, e);
      return;
    }
    const allowed = it.allowedSlots || [];
    const targetBase = allowed.includes(state.selectedSlot) ? state.selectedSlot : (allowed[0] || state.selectedSlot);
    const slotName = getActiveSlotName(targetBase);
    const cacheKey = `inv|${slotName}|${id}`;
    scheduleHoverPreview({
      cacheKey,
      ev: e,
      renderWith: (delta, cmpCtx, evObj) => showItemTooltip(it, evObj, delta, cmpCtx),
      fetcher: () => rpcQuiet("preview_delta", { slotName, itemId: id, skipItem: true }),
    });
  });
  invGrid?.addEventListener("mouseleave", hideTooltip);

  invWrap?.addEventListener("dragover", (e) => {
    if (!state.dragPayload) return;
    if (state.dragPayload.kind === "EQUIPPED_SLOT" || state.dragPayload.kind === "CATALOG_ITEM") {
      e.preventDefault();
      invWrap.classList.add("drag-over-valid");
    }
  });
  invWrap?.addEventListener("dragleave", (e) => {
    if (e.target === invWrap) invWrap.classList.remove("drag-over-valid");
  });
  invWrap?.addEventListener("drop", async (e) => {
    if (!state.dragPayload) return;
    const payload = state.dragPayload;
    if (payload.kind !== "EQUIPPED_SLOT" && payload.kind !== "CATALOG_ITEM") return;
    e.preventDefault();
    clearDragTargetHints();
    state.dragPayload = null;
    if (payload.kind === "EQUIPPED_SLOT") {
      const r = await rpc("unequip_slot", { slotName: payload.slotName });
      applyNewState(r.state, r.delta);
      showToast(`<span class="txt-pos">Moved to Inventory</span>`);
    } else if (payload.kind === "CATALOG_ITEM") {
      const r = await rpc("add_catalog_to_stash", { source: payload.source, key: payload.key });
      applyNewState(r.state, null, r.item);
      showToast(`<span class="txt-pos">Added ${esc(r.item?.title || "Item")} to Inventory</span>`);
    }
  });

  document.addEventListener("dragend", () => {
    state.dragPayload = null;
    clearDragTargetHints();
  });

  pd.addEventListener("dragstart", (e) => {
    const slotEl = e.target.closest(".eq-slot");
    if (!slotEl) return;
    const baseSlot = slotEl.dataset.slot;
    const slotName = getActiveSlotName(baseSlot);
    const item = getSlotObj(baseSlot)?.item;
    if (!item) { e.preventDefault(); return; }
    state.dragPayload = {
      kind: "EQUIPPED_SLOT",
      slotName,
      sourceBaseSlot: baseSlot,
      itemId: item.id,
      allowedSlots: item.allowedSlots || [],
    };
    e.dataTransfer.effectAllowed = "move";
    hideTooltip();
    applyDragTargetHints(state.dragPayload);
  });

  pd.addEventListener("dragover", (e) => {
    const slotEl = e.target.closest(".eq-slot");
    if (!slotEl || !state.dragPayload) return;
    const ok = isDropAllowedOnEqSlot(state.dragPayload, slotEl.dataset.slot);
    if (ok) {
      e.preventDefault();
      slotEl.classList.add("drag-over-valid");
      slotEl.classList.remove("drag-over-invalid");
    } else {
      slotEl.classList.add("drag-over-invalid");
      slotEl.classList.remove("drag-over-valid");
    }
  });
  pd.addEventListener("dragleave", (e) => {
    const slotEl = e.target.closest(".eq-slot");
    if (slotEl) slotEl.classList.remove("drag-over-valid", "drag-over-invalid");
  });
  pd.addEventListener("drop", async (e) => {
    const slotEl = e.target.closest(".eq-slot");
    if (!slotEl || !state.dragPayload) return;
    const baseSlot = slotEl.dataset.slot;
    const payload = state.dragPayload;
    if (!isDropAllowedOnEqSlot(payload, baseSlot)) {
      clearDragTargetHints();
      state.dragPayload = null;
      return;
    }
    e.preventDefault();
    clearDragTargetHints();
    const targetSlot = getActiveSlotName(baseSlot);
    state.dragPayload = null;
    const carry = document.getElementById("chkCarryAugments").checked;

    if (payload.kind === "CATALOG_ITEM") {
      const r = await rpc("equip_catalog_item", { slotName: targetSlot, source: payload.source, key: payload.key, carryAugments: carry });
      state.selectedSlot = baseSlot;
      applyNewState(r.state, r.delta, r.item);
    } else if (payload.kind === "STASH_ITEM") {
      const r = await rpc("equip_item", { slotName: targetSlot, itemId: payload.itemId });
      state.selectedSlot = baseSlot;
      applyNewState(r.state, r.delta, { id: payload.itemId });
    } else if (payload.kind === "EQUIPPED_SLOT" && payload.slotName !== targetSlot) {
      const r = await rpc("swap_slots", { slotA: payload.slotName, slotB: targetSlot });
      state.selectedSlot = baseSlot;
      applyNewState(r.state, r.delta);
    } else if (payload.kind === "RUNE") {
      const dstItem = getSlotObj(baseSlot)?.item;
      if (dstItem && dstItem.canHaveSockets) {
        let count = dstItem.itemSocketCount || 0;
        if (count === 0) {
          const rs = await rpc("set_item_socket_count", { itemId: dstItem.id, count: 1 });
          applyNewState(rs.state, rs.delta, rs.item);
          count = 1;
        }
        const curItem = getSlotObj(baseSlot)?.item || dstItem;
        const emptySock = (curItem.runes || []).find((x) => !x.name || x.name === "None");
        const sockIdx = emptySock ? emptySock.socketIdx : 1;
        const r = await rpc("slot_rune", { itemId: curItem.id, socketIdx: sockIdx, runeName: payload.runeName });
        state.selectedSlot = baseSlot;
        applyNewState(r.state, r.delta, r.item);
      }
    }
  });

  // Inspector: Quality, Socket Count, Roll Presets, Unequip
  document.getElementById("btnUnequipItem").addEventListener("click", async () => {
    const item = getInspectedItem();
    if (!item || !item.equippedIn) return;
    const r = await rpc("unequip_slot", { slotName: item.equippedIn });
    applyNewState(r.state, r.delta, item);
  });

  const adjustQuality = async (delta) => {
    const item = getInspectedItem();
    if (!item || !item.canHaveQuality) return;
    const q = Math.max(0, Math.min(30, (item.quality || 0) + delta));
    const r = await rpc("set_item_quality", { itemId: item.id, quality: q });
    applyNewState(r.state, r.delta, r.item);
  };
  document.getElementById("btnQualMinus").addEventListener("click", () => adjustQuality(-5));
  document.getElementById("btnQualPlus").addEventListener("click", () => adjustQuality(5));

  const adjustSockets = async (delta) => {
    const item = getInspectedItem();
    if (!item || !item.canHaveSockets) return;
    const c = Math.max(0, Math.min(6, (item.itemSocketCount || 0) + delta));
    const r = await rpc("set_item_socket_count", { itemId: item.id, count: c });
    applyNewState(r.state, r.delta, r.item);
  };
  document.getElementById("btnSockMinus").addEventListener("click", () => adjustSockets(-1));
  document.getElementById("btnSockPlus").addEventListener("click", () => adjustSockets(1));

  document.querySelectorAll(".roll-presets button").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const item = getInspectedItem();
      if (!item) return;
      const r = await rpc("set_all_rolls", { itemId: item.id, preset: btn.dataset.preset });
      applyNewState(r.state, r.delta, r.item);
    });
  });

  // Inspector Socket Tiles: Click to target, Right-click/X to clear, Drag-and-Drop Runes & Socket-to-Socket Swap!
  const sockTiles = document.getElementById("inspSocketTiles");
  sockTiles.addEventListener("click", async (e) => {
    const clearBtn = e.target.closest("[data-clear-socket]");
    if (clearBtn) {
      e.stopPropagation();
      const item = getInspectedItem();
      if (!item) return;
      const r = await rpc("slot_rune", { itemId: item.id, socketIdx: Number(clearBtn.dataset.clearSocket), runeName: "None" });
      applyNewState(r.state, r.delta, r.item);
      return;
    }
    const tile = e.target.closest(".socket-tile");
    if (!tile) return;
    state.selectedSocketIdx = Number(tile.dataset.socketIdx);
    renderInspector();
    // Auto-switch right pane to Runes & Cores so user can immediately drag/slot!
    document.querySelector('.rtab[data-tab="runes"]').click();
  });

  sockTiles.addEventListener("contextmenu", async (e) => {
    const tile = e.target.closest(".socket-tile");
    if (!tile) return;
    e.preventDefault();
    const item = getInspectedItem();
    if (!item) return;
    const r = await rpc("slot_rune", { itemId: item.id, socketIdx: Number(tile.dataset.socketIdx), runeName: "None" });
    applyNewState(r.state, r.delta, r.item);
  });

  sockTiles.addEventListener("dragstart", (e) => {
    const tile = e.target.closest(".socket-tile");
    if (!tile || !tile.classList.contains("filled")) { e.preventDefault(); return; }
    const item = getInspectedItem();
    state.dragPayload = { kind: "ITEM_SOCKET", itemId: item.id, socketIdx: Number(tile.dataset.socketIdx) };
    e.dataTransfer.effectAllowed = "move";
    applyDragTargetHints(state.dragPayload);
  });

  sockTiles.addEventListener("dragover", (e) => {
    const tile = e.target.closest(".socket-tile");
    if (!tile || !state.dragPayload) return;
    const item = getInspectedItem();
    const ok =
      (state.dragPayload.kind === "RUNE" && item?.canHaveSockets) ||
      (state.dragPayload.kind === "ITEM_SOCKET" &&
        item &&
        state.dragPayload.itemId === item.id &&
        Number(tile.dataset.socketIdx) !== state.dragPayload.socketIdx);
    if (ok) {
      e.preventDefault();
      tile.classList.add("drag-over-valid");
    }
  });
  sockTiles.addEventListener("dragleave", (e) => {
    const tile = e.target.closest(".socket-tile");
    if (tile) tile.classList.remove("drag-over-valid");
  });
  sockTiles.addEventListener("drop", async (e) => {
    const tile = e.target.closest(".socket-tile");
    if (!tile || !state.dragPayload) return;
    e.preventDefault();
    tile.classList.remove("drag-over-valid");
    const dstSock = Number(tile.dataset.socketIdx);
    const payload = state.dragPayload;
    state.dragPayload = null;
    const item = getInspectedItem();
    if (!item) return;

    if (payload.kind === "RUNE") {
      const r = await rpc("slot_rune", { itemId: item.id, socketIdx: dstSock, runeName: payload.runeName });
      state.selectedSocketIdx = dstSock;
      applyNewState(r.state, r.delta, r.item);
    } else if (payload.kind === "ITEM_SOCKET" && payload.itemId === item.id && payload.socketIdx !== dstSock) {
      const r = await rpc("swap_runes", { itemId: item.id, socketA: payload.socketIdx, socketB: dstSock });
      state.selectedSocketIdx = dstSock;
      applyNewState(r.state, r.delta, r.item);
    }
  });

  // Inspector Per-Item Condition Toggle Pills ("if ... / while ... / against ...")
  document.getElementById("inspConditionChips")?.addEventListener("click", async (e) => {
    const chip = e.target.closest(".cond-chip");
    if (!chip) return;
    const item = getInspectedItem();
    const curActive = chip.dataset.condActive === "1";
    const r = await rpc("toggle_item_condition", {
      actor: chip.dataset.condActor,
      var: chip.dataset.condVar,
      neg: chip.dataset.condNeg === "1",
      active: !curActive,
    });
    applyNewState(r.state, r.delta, item);
  });

  // Inspector Manual Roll Sliders (Debounced live recalculation while dragging + immediate commit on change!)
  const modsList = document.getElementById("inspModsList");
  const commitRoll = async (slider) => {
    const itemId = Number(slider.dataset.itemId);
    const handle = JSON.parse(slider.dataset.handle);
    const roll = Number(slider.value) / 100;
    const r = await rpc("set_mod_roll", { itemId, handle, roll });
    applyNewState(r.state, r.delta, r.item);
  };
  modsList.addEventListener("input", (e) => {
    const slider = e.target.closest(".roll-slider");
    if (!slider) return;
    const pctEl = slider.parentElement.querySelector(".roll-pct");
    if (pctEl) pctEl.textContent = `${slider.value}%`;
    const key = slider.dataset.handle;
    clearTimeout(state.rollTimers[key]);
    state.rollTimers[key] = setTimeout(() => commitRoll(slider), 80);
  });
  modsList.addEventListener("change", (e) => {
    const slider = e.target.closest(".roll-slider");
    if (!slider) return;
    clearTimeout(state.rollTimers[slider.dataset.handle]);
    commitRoll(slider);
  });

  // Catalog Filters & Cards
  document.getElementById("catalogSourcePills").addEventListener("click", (e) => {
    const p = e.target.closest(".pill");
    if (!p) return;
    state.catalogSource = p.dataset.source;
    document.querySelectorAll("#catalogSourcePills .pill").forEach((b) => b.classList.toggle("active", b === p));
    loadCatalog(false);
  });
  let catSearchTimer = null;
  document.getElementById("catalogSearch").addEventListener("input", (e) => {
    state.catalogSearch = e.target.value;
    clearTimeout(catSearchTimer);
    catSearchTimer = setTimeout(() => loadCatalog(false), 160);
  });
  document.getElementById("catalogTypeSelect").addEventListener("change", (e) => {
    state.catalogType = e.target.value;
    loadCatalog(false);
  });
  document.getElementById("catalogSortSelect").addEventListener("change", (e) => {
    state.catalogSort = e.target.value;
    renderCatalogList();
  });
  document.getElementById("chkFitMyLevel")?.addEventListener("change", (e) => {
    state.fitMyLevel = e.target.checked;
    renderCatalogList();
  });
  document.getElementById("btnScoreCatalog").addEventListener("click", () => loadCatalog(true));
  document.getElementById("chkShowBeta").addEventListener("change", (e) => {
    state.showBeta = e.target.checked;
    loadCatalog(false);
  });

  const catList = document.getElementById("catalogList");
  catList.addEventListener("click", async (e) => {
    const eqBtn = e.target.closest("[data-equip-cat]");
    const stBtn = e.target.closest("[data-add-stash]");
    if (eqBtn) {
      const it = state._renderedCatalog[Number(eqBtn.dataset.equipCat)];
      const carry = document.getElementById("chkCarryAugments").checked;
      const r = await rpc("equip_catalog_item", { slotName: getActiveSlotName(state.selectedSlot), source: it.catalogSource, key: it.catalogKey, carryAugments: carry });
      applyNewState(r.state, r.delta, r.item);
    } else if (stBtn) {
      const it = state._renderedCatalog[Number(stBtn.dataset.addStash)];
      const r = await rpc("add_catalog_to_stash", { source: it.catalogSource, key: it.catalogKey });
      applyNewState(r.state, null, r.item);
      showToast(`<span class="txt-pos">Added ${esc(it.title || it.name)} to Stash</span>`);
    }
  });
  catList.addEventListener("dragstart", (e) => {
    const card = e.target.closest(".item-card");
    if (!card) return;
    const it = state._renderedCatalog?.[Number(card.dataset.catIdx)];
    state.dragPayload = {
      kind: "CATALOG_ITEM",
      source: card.dataset.catSource,
      key: card.dataset.catKey,
      allowedSlots: (it && it.allowedSlots) || [],
    };
    e.dataTransfer.effectAllowed = "copy";
    hideTooltip();
    applyDragTargetHints(state.dragPayload);
  });
  catList.addEventListener("mousemove", (e) => {
    const card = e.target.closest(".item-card");
    if (!card) { hideTooltip(); return; }
    const it = state._renderedCatalog?.[Number(card.dataset.catIdx)];
    if (!it) return;
    const slotName = getActiveSlotName(state.selectedSlot);
    const carry = document.getElementById("chkCarryAugments")?.checked ? 1 : 0;
    const cacheKey = `cat|${slotName}|${carry}|${it.catalogSource}|${it.catalogKey}`;
    if (it.delta && Array.isArray(it.delta.compareLines) && !state.previewCache[cacheKey]) {
      const curItem = getSlotObj(state.selectedSlot)?.item;
      const curName = curItem ? (curItem.title || curItem.name) : null;
      state.previewCache[cacheKey] = {
        delta: it.delta,
        compareCtx: `Equipping in ${slotName}${curName ? ` (vs ${curName})` : ""}`,
      };
    }
    scheduleHoverPreview({
      cacheKey,
      ev: e,
      renderWith: (delta, cmpCtx, evObj) => showItemTooltip(it, evObj, delta, cmpCtx),
      fetcher: () => rpcQuiet("preview_delta", {
        slotName,
        catalogSource: it.catalogSource,
        catalogKey: it.catalogKey,
        carryAugments: !!carry,
        skipItem: true,
      }),
    });
  });
  catList.addEventListener("mouseleave", hideTooltip);

  // Runes Tab Events (Drag-and-Drop + Click to Slot)
  document.getElementById("runeKindPills").addEventListener("click", (e) => {
    const p = e.target.closest(".pill");
    if (!p) return;
    state.runeKind = p.dataset.kind;
    document.querySelectorAll("#runeKindPills .pill").forEach((b) => b.classList.toggle("active", b === p));
    renderRunesList();
  });
  document.getElementById("runeSearch").addEventListener("input", (e) => {
    state.runeSearch = e.target.value;
    renderRunesList();
  });
  document.getElementById("btnScoreRunes").addEventListener("click", () => loadValidRunes(true));

  const rList = document.getElementById("runesList");
  rList.addEventListener("dragstart", (e) => {
    const card = e.target.closest(".item-card");
    if (!card) return;
    const rune = (state.validRunes || []).find((x) => x.name === card.dataset.runeName);
    state.dragPayload = {
      kind: "RUNE",
      runeName: card.dataset.runeName,
      compatibleBaseSlots: (rune && rune.compatibleBaseSlots) || [],
    };
    e.dataTransfer.effectAllowed = "copy";
    hideTooltip();
    applyDragTargetHints(state.dragPayload);
  });
  rList.addEventListener("click", async (e) => {
    const btn = e.target.closest("[data-slot-rune-btn]");
    if (!btn) return;
    const item = getInspectedItem();
    if (!item || !item.canHaveSockets) return;
    let cur = item;
    if ((cur.itemSocketCount || 0) === 0) {
      const rs = await rpc("set_item_socket_count", { itemId: cur.id, count: 1 });
      applyNewState(rs.state, rs.delta, rs.item);
      cur = rs.item;
    }
    const sockIdx = Math.max(1, Math.min(cur.itemSocketCount || 1, state.selectedSocketIdx || 1));
    const r = await rpc("slot_rune", { itemId: cur.id, socketIdx: sockIdx, runeName: btn.dataset.slotRuneBtn });
    applyNewState(r.state, r.delta, r.item);
  });
  rList.addEventListener("mousemove", (e) => {
    const card = e.target.closest(".item-card");
    if (!card) { hideTooltip(); return; }
    const runeName = card.dataset.runeName;
    const rune = (state.validRunes || []).find((x) => x.name === runeName);
    const item = getInspectedItem();
    if (!rune || !item || !item.canHaveSockets) { hideTooltip(); return; }
    const sockIdx = Math.max(1, Math.min(Math.max(1, item.itemSocketCount || 1), state.selectedSocketIdx || 1));
    const cacheKey = `rune|${item.id}|${sockIdx}|${runeName}`;
    if (rune.delta && Array.isArray(rune.delta.compareLines) && !state.previewCache[cacheKey]) {
      state.previewCache[cacheKey] = {
        delta: rune.delta,
        compareCtx: `Slotting in ${item.title || item.name} · Socket #${sockIdx}`,
      };
    }
    scheduleHoverPreview({
      cacheKey,
      ev: e,
      renderWith: (delta, cmpCtx, evObj) => showRuneTooltip(rune, evObj, delta, cmpCtx),
      fetcher: async () => {
        const res = await rpcQuiet("preview_delta", {
          itemId: item.id,
          socketIdx: sockIdx,
          runeName,
          skipItem: true,
        });
        return {
          ...res,
          compareCtx: `Slotting in ${item.title || item.name} · Socket #${sockIdx}`,
        };
      },
    });
  });
  rList.addEventListener("mouseleave", hideTooltip);

  // Stash Tab Events
  document.getElementById("stashSearch").addEventListener("input", (e) => { state.stashSearch = e.target.value; renderStashTab(); });
  document.getElementById("stashTypeSelect").addEventListener("change", (e) => { state.stashType = e.target.value; renderStashTab(); });
  const stList = document.getElementById("stashList");
  stList.addEventListener("dragstart", (e) => {
    const card = e.target.closest(".item-card");
    if (!card) return;
    const id = Number(card.dataset.stashId);
    const it = (state.build?.stash || []).find((x) => x.id === id);
    state.dragPayload = {
      kind: "STASH_ITEM",
      itemId: id,
      allowedSlots: (it && it.allowedSlots) || [],
    };
    e.dataTransfer.effectAllowed = "move";
    hideTooltip();
    applyDragTargetHints(state.dragPayload);
  });
  stList.addEventListener("click", async (e) => {
    const inspBtn = e.target.closest("[data-inspect-stash]");
    const eqBtn = e.target.closest("[data-equip-stash]");
    const delBtn = e.target.closest("[data-del-stash]");
    if (inspBtn) {
      state.inspectedItemId = Number(inspBtn.dataset.inspectStash);
      renderInspector();
      setCenterTab("inspector");
    } else if (eqBtn) {
      const id = Number(eqBtn.dataset.equipStash);
      const it = (state.build?.stash || []).find((x) => x.id === id);
      const allowed = (it && it.allowedSlots) || [];
      const baseSlot = allowed.includes(state.selectedSlot) ? state.selectedSlot : (allowed[0] || state.selectedSlot);
      const r = await rpc("equip_item", { slotName: getActiveSlotName(baseSlot), itemId: id });
      state.selectedSlot = baseSlot;
      applyNewState(r.state, r.delta, { id });
    } else if (delBtn) {
      const id = Number(delBtn.dataset.delStash);
      const r = await rpc("delete_stash_item", { itemId: id });
      applyNewState(r.state);
    }
  });
  stList.addEventListener("mousemove", (e) => {
    const card = e.target.closest(".item-card");
    if (!card) { hideTooltip(); return; }
    const it = (state.build?.stash || []).find((x) => x.id === Number(card.dataset.stashId));
    if (!it) return;
    const ws = state.build?.character?.weaponSet || 1;
    const cacheKey = `stash|${ws}|${it.id}`;
    scheduleHoverPreview({
      cacheKey,
      ev: e,
      renderWith: (delta, cmpCtx, evObj) => showItemTooltip(it, evObj, delta, cmpCtx),
      fetcher: () => rpcQuiet("preview_delta", {
        slotName: "AUTO",
        itemId: it.id,
        skipItem: true,
      }),
    });
  });
  stList.addEventListener("mouseleave", hideTooltip);

  // Skills Tab Drag-and-Drop Supports
  const skBoard = document.getElementById("skillsList");
  skBoard.addEventListener("click", async (e) => {
    const mainBtn = e.target.closest("[data-make-main]");
    if (mainBtn) {
      e.stopPropagation();
      const r = await rpc("skill_action", { action: "set_main", groupIdx: Number(mainBtn.dataset.makeMain) });
      applyNewState(r.state, r.delta);
      return;
    }
    const card = e.target.closest("[data-select-skill]");
    if (!card) return;
    state.selectedSkillIdx = Number(card.dataset.selectSkill);
    const sock = e.target.closest(".gem-sock");
    if (sock) state.selectedSupportSocket = Number(sock.dataset.supSock);
    renderSkillsTab();
    await loadCompatibleSupports(state.selectedSkillIdx);
  });
  skBoard.addEventListener("contextmenu", async (e) => {
    const sock = e.target.closest(".gem-sock.filled");
    if (!sock) return;
    e.preventDefault();
    const r = await rpc("skill_action", { action: "remove_support", groupIdx: Number(sock.dataset.skillIdx), socketIdx: Number(sock.dataset.supSock) });
    applyNewState(r.state, r.delta);
  });
  skBoard.addEventListener("dragover", (e) => {
    const sock = e.target.closest(".gem-sock");
    if (!sock || state.dragPayload?.kind !== "SUPPORT_GEM") return;
    e.preventDefault();
    sock.classList.add("drag-over-valid");
  });
  skBoard.addEventListener("dragleave", (e) => {
    const sock = e.target.closest(".gem-sock");
    if (sock) sock.classList.remove("drag-over-valid");
  });
  skBoard.addEventListener("drop", async (e) => {
    const sock = e.target.closest(".gem-sock");
    if (!sock || state.dragPayload?.kind !== "SUPPORT_GEM") return;
    e.preventDefault();
    sock.classList.remove("drag-over-valid");
    const gemId = state.dragPayload.gemId;
    state.dragPayload = null;
    const r = await rpc("skill_action", { action: "slot_support", groupIdx: Number(sock.dataset.skillIdx), socketIdx: Number(sock.dataset.supSock), gemId });
    applyNewState(r.state, r.delta);
  });

  document.getElementById("supportSearch").addEventListener("input", (e) => { state.supportSearch = e.target.value; renderSupportsDrawer(); });
  const supList = document.getElementById("supportsList");
  supList.addEventListener("dragstart", (e) => {
    const card = e.target.closest("[data-sup-gem-id]");
    if (!card) return;
    state.dragPayload = { kind: "SUPPORT_GEM", gemId: card.dataset.supGemId };
  });
  supList.addEventListener("click", async (e) => {
    const btn = e.target.closest("[data-slot-sup-id]");
    if (!btn) return;
    const r = await rpc("skill_action", { action: "slot_support", groupIdx: state.selectedSkillIdx, socketIdx: state.selectedSupportSocket, gemId: btn.dataset.slotSupId });
    applyNewState(r.state, r.delta);
  });

  document.getElementById("btnOptionsModal")?.addEventListener("click", () => {
    if (window.OptionsModal && window.OptionsModal.open) window.OptionsModal.open();
  });
  document.getElementById("btnDebugView")?.addEventListener("click", () => {
    if (window.DebugView && window.DebugView.toggle) window.DebugView.toggle();
  });
  document.getElementById("chkCarryAugments")?.addEventListener("change", (e) => {
    setOption("carryAugments", e.target.checked);
  });

  // Paste Item Modal
  const modal = document.getElementById("pasteModal");
  const openPaste = () => { modal.classList.remove("hidden"); document.getElementById("pasteTextarea").focus(); };
  const closePaste = () => { modal.classList.add("hidden"); document.getElementById("pasteTextarea").value = ""; };
  document.getElementById("btnPasteItem").addEventListener("click", openPaste);
  document.getElementById("btnClosePaste").addEventListener("click", closePaste);
  document.getElementById("btnCancelPaste").addEventListener("click", closePaste);
  document.getElementById("btnConfirmPaste").addEventListener("click", async () => {
    const raw = document.getElementById("pasteTextarea").value.trim();
    if (!raw) return;
    const equipSlot = document.getElementById("chkPasteEquip").checked ? state.selectedSlot : null;
    const r = await rpc("paste_item_text", { rawText: raw, equipSlot });
    closePaste();
    applyNewState(r.state, r.delta, r.item);
    showToast(`<span class="txt-pos">Imported ${esc(r.item?.title || "Item")}</span>`);
  });
}

// ---------------- Boot ----------------
async function waitForEngineReady() {
  setStatus("busy", "Starting PoB2…");
  for (let i = 0; i < 180; i++) {
    try {
      const r = await fetch("/api/health");
      const j = await r.json();
      if (j && j.engine_ready) return true;
    } catch (_) {}
    await new Promise((res) => setTimeout(res, 80));
  }
  return false;
}

// Expose shared bridge for modular views (SkillsView & TreeView)
window.StudioBridge = {
  rpc,
  rpcQuiet,
  getState: () => state.build,
  getSelectedSlot: () => state.selectedSlot,
  applyNewState,
  showToast,
  previewDeltaOnSheet,
  clearSheetPreview,
  getOptions,
  setOption,
  onOptionChange,
  getDebugTelemetry: () => ({
    errors: debugTelemetry.errors.slice(),
    rpcs: debugTelemetry.rpcs.slice(),
  }),
  clearDebugTelemetry: () => {
    debugTelemetry.errors.length = 0;
    debugTelemetry.rpcs.length = 0;
    updateDebugBadge();
  },
  recordClientError,
  openOptions: (tab) => window.OptionsModal?.open?.(tab),
  openDebugger: (tab) => window.DebugView?.open?.(tab),
  openImport: () => document.getElementById("btnImportPoe2")?.click(),
  esc,
  fmtNum,
  fmtPct,
  itemIconUrl,
  gemIconUrl: (gemName) => {
    const q = new URLSearchParams({ name: gemName || "", base: "", rarity: "UNIQUE", slot: "Charm 1" });
    return `/api/icon?${q.toString()}`;
  },
};

async function init() {
  // Apply persisted UI checkboxes
  const chkCarry = document.getElementById("chkCarryAugments");
  if (chkCarry) chkCarry.checked = studioOptions.carryAugments !== false;
  const chkBeta = document.getElementById("chkShowBeta");
  if (chkBeta) {
    chkBeta.checked = !!studioOptions.showBeta;
    state.showBeta = !!studioOptions.showBeta;
  }

  wireEvents();
  if (window.SkillsView && window.SkillsView.init) {
    window.SkillsView.init(document.getElementById("view-skills"));
  }
  if (window.TreeView && window.TreeView.init) {
    window.TreeView.init(document.getElementById("view-tree"));
  }
  if (window.CalcsView && window.CalcsView.init) {
    window.CalcsView.init(document.getElementById("view-calcs"));
  }
  if (window.OptionsModal && window.OptionsModal.init) {
    window.OptionsModal.init();
  }
  if (window.DebugView && window.DebugView.init) {
    window.DebugView.init();
  }
  try {
    await waitForEngineReady();
    const [bList, st] = await Promise.all([
      rpc("list_builds", {}),
      rpc("get_state", {}),
    ]);
    state.builds = bList.builds || [];
    const sel = document.getElementById("buildSelect");
    sel.innerHTML = state.builds.map((b) => `<option value="${esc(b)}" ${b === bList.currentBuild ? "selected" : ""}>${esc(b.replace(/\.xml$/i, ""))}</option>`).join("");

    const w1 = st.slots && st.slots["Weapon 1"] && st.slots["Weapon 1"].item;
    state.inspectedItemId = w1 ? w1.id : null;
    applyNewState(st);
    // Load catalog right after the character paper doll & stats are already painted!
    loadCatalog(false);
  } catch (err) {
    console.error("Boot failed:", err);
  }
}

init();
