// Path of Exile 2 — Build Studio: Authentic PoE 2 Skills & Weapons View ("G" Screen)
// Inspired 1:1 by PoB2's SkillSlotsTab.lua & in-game PoE 2 Skill Gem Menu + Tooltip.
// Exports window.SkillsView = { init(rootEl), render() }
// Relies on window.StudioBridge exposed by app.js.

(() => {
  "use strict";

  const B = () => window.StudioBridge || {};
  const esc = (s) =>
    B().esc
      ? B().esc(s)
      : String(s ?? "").replace(/[&<>"']/g, (c) => ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        }[c]));
  const fmtNum = (n) =>
    B().fmtNum ? B().fmtNum(n) : fmtCompact(n);
  const fmtPct = (n, showPlus = true) =>
    B().fmtPct
      ? B().fmtPct(n, showPlus)
      : `${showPlus && Number(n) > 0 ? "+" : ""}${(Number(n) || 0).toFixed(1)}%`;
  const gemIconUrl = (name) =>
    B().gemIconUrl
      ? B().gemIconUrl(name)
      : `/api/icon?name=${encodeURIComponent(name || "")}&base=&rarity=UNIQUE&slot=Charm+1`;

  function fmtCompact(n) {
    const v = Number(n) || 0;
    const abs = Math.abs(v);
    if (abs >= 1e6) return `${(v / 1e6).toFixed(2)}M`;
    if (abs >= 1e4) return `${(v / 1e3).toFixed(1)}k`;
    if (abs >= 1e3) return `${(v / 1e3).toFixed(2)}k`;
    if (abs >= 100) return `${Math.round(v)}`;
    if (abs >= 10) return `${v.toFixed(1)}`;
    return `${v.toFixed(2)}`;
  }

  function fmtInt(n) {
    return Math.round(Number(n) || 0).toLocaleString("en-US");
  }

  function makeMonogram(name) {
    const clean = String(name || "").replace(/\s+Support$/i, "");
    const words = clean.match(/[A-Za-z0-9]+/g) || [];
    if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase();
    if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
    return "?";
  }

  function shortGemLabel(name) {
    return String(name || "").replace(/\s+Support$/i, "").trim();
  }

  const sv = {
    rootEl: null,
    tooltipEl: null,
    initialized: false,
    selectedGroupIdx: null,
    selectedSocketIdx: 1,
    boardSearch: "",
    rightMode: "supports", // "supports" | "suggested" | "cut"
    supportSearch: "",
    supportSort: "dps", // "dps" | "hit" | "dot" | "ehp" | "name"
    showBeta: false,
    gemStatsExpanded: false,

    // Compatible Supports (cached per outputRevision + groupIdx + beta)
    compatibleSupports: [],
    supportsCache: new Map(),
    supportsLoadedKey: null,
    supportsLoading: false,

    // Suggested Active & Spirit Skills (cached per outputRevision + beta)
    suggestedSkills: [],
    suggestedCache: new Map(),
    suggestedLoadedKey: null,
    suggestedLoading: false,
    suggestedFilter: "all", // "all" | "active" | "spirit"
    suggestedSearch: "",

    // Full Cut Gem Catalog
    activeGems: [],
    activeGemsLoaded: false,
    activeGemsBeta: null,
    activeGemsLoading: false,
    cutCategory: "all", // "all" | "active" | "spirit"
    cutSearch: "",

    dragPayload: null,
    lastRev: -1,
    lastBuildName: null,
    _supportReqSeq: 0,
    _suggestReqSeq: 0,
    _hoverKey: null,
  };

  function injectStyles() {
    if (document.getElementById("skills-view-styles")) return;
    const style = document.createElement("style");
    style.id = "skills-view-styles";
    style.textContent = `
      /* ================= PoE 2 Skills & Weapons View ("G" Screen) ================= */
      .sv-workspace {
        display: grid;
        grid-template-columns: minmax(0, 1.32fr) minmax(350px, 0.88fr);
        gap: 10px;
        width: 100%;
        height: 100%;
        min-height: 0;
        overflow: hidden;
      }
      .sv-col {
        display: flex;
        flex-direction: column;
        min-height: 0;
        overflow: hidden;
      }
      .sv-right-col {
        display: flex;
        flex-direction: column;
        gap: 8px;
        min-height: 0;
        overflow: hidden;
      }

      /* Left Board Top Ornate Header */
      .sv-board-topbar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 8px 12px;
        background: linear-gradient(180deg, #191713 0%, #11131b 100%);
        border-bottom: 2px solid #7d6235;
        flex-shrink: 0;
        flex-wrap: wrap;
      }
      .sv-board-title-group {
        display: flex;
        align-items: center;
        gap: 8px;
        min-width: 0;
      }
      .sv-board-title {
        font-family: Georgia, "Times New Roman", serif;
        font-size: 14.5px;
        font-weight: 700;
        letter-spacing: 0.6px;
        color: var(--gold-bright);
        text-transform: uppercase;
        text-shadow: 0 1px 6px rgba(214, 178, 113, 0.25);
      }
      .sv-board-actions {
        display: flex;
        align-items: center;
        gap: 6px;
        flex-wrap: wrap;
      }
      .sv-board-search {
        width: 165px;
        min-width: 110px;
        padding: 3px 8px !important;
        font-size: 11.5px !important;
        background: #0b0d14 !important;
        border-color: #3a3428 !important;
      }
      .sv-board-search:focus {
        border-color: var(--gold) !important;
      }
      .sv-spirit-meter {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 3px 9px;
        border-radius: 99px;
        font-size: 11px;
        font-weight: 700;
        font-variant-numeric: tabular-nums;
        background: radial-gradient(circle at 18% 50%, rgba(92, 222, 222, 0.22), rgba(12, 18, 26, 0.92));
        border: 1px solid rgba(92, 222, 222, 0.5);
        color: #93f0ee;
        box-shadow: inset 0 0 8px rgba(92, 222, 222, 0.14);
        white-space: nowrap;
        cursor: pointer;
        transition: border-color 0.14s, box-shadow 0.14s;
      }
      .sv-spirit-meter:hover {
        border-color: #93f0ee;
        box-shadow: 0 0 10px rgba(92, 222, 222, 0.35), inset 0 0 8px rgba(92, 222, 222, 0.2);
      }
      /* Combo Full DPS Summary Strip */
      .sv-combo-bar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        flex-wrap: wrap;
        padding: 6px 12px;
        background: linear-gradient(90deg, rgba(64, 118, 196, 0.14) 0%, rgba(16, 20, 30, 0.96) 55%, rgba(16, 19, 28, 0.98) 100%);
        border-bottom: 1px solid rgba(92, 146, 224, 0.35);
        flex-shrink: 0;
      }
      .sv-combo-total {
        display: inline-flex;
        align-items: baseline;
        gap: 6px;
        font-variant-numeric: tabular-nums;
        white-space: nowrap;
      }
      .sv-combo-lbl {
        font-size: 10px;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.5px;
        color: #8cb8f5;
      }
      .sv-combo-val {
        font-family: Georgia, serif;
        font-size: 14px;
        font-weight: 700;
        color: var(--gold-bright);
      }
      .sv-combo-chips {
        display: flex;
        align-items: center;
        gap: 4px;
        flex-wrap: wrap;
        flex: 1;
        justify-content: flex-end;
      }
      .sv-combo-chip {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        padding: 2px 7px;
        border-radius: 99px;
        font-size: 10.5px;
        font-weight: 600;
        background: #121622;
        border: 1px solid #2e364c;
        color: var(--text-muted);
        cursor: pointer;
        transition: all 0.12s;
        white-space: nowrap;
      }
      .sv-combo-chip:hover { border-color: #6ea8ff; color: #fff; }
      .sv-combo-chip.active {
        background: rgba(74, 146, 232, 0.22);
        border-color: rgba(110, 178, 255, 0.72);
        color: #c2e0ff;
      }
      .sv-combo-chip .sv-cc-dps {
        font-size: 9.5px;
        color: var(--gold);
        font-variant-numeric: tabular-nums;
      }
      /* Spirit Reservation Breakdown Popover */
      .sv-spirit-popover {
        position: fixed;
        z-index: 10060;
        width: 310px;
        max-width: 92vw;
        background: linear-gradient(180deg, #141a24 0%, #0b0e15 100%);
        border: 1px solid rgba(92, 222, 222, 0.65);
        border-radius: 6px;
        box-shadow: 0 14px 36px rgba(0, 0, 0, 0.88), 0 0 16px rgba(92, 222, 222, 0.18);
        padding: 9px 11px;
        color: var(--text-main);
        font-size: 11.5px;
      }
      .sv-spirit-popover.hidden { display: none !important; }
      .sv-sp-hdr {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding-bottom: 6px;
        margin-bottom: 6px;
        border-bottom: 1px solid rgba(92, 222, 222, 0.25);
        font-family: Georgia, serif;
        font-size: 12.5px;
        font-weight: 700;
        color: #8ef2f2;
      }
      .sv-sp-list {
        display: flex;
        flex-direction: column;
        gap: 4px;
        max-height: 220px;
        overflow-y: auto;
      }
      .sv-sp-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 4px 6px;
        border-radius: 4px;
        background: rgba(18, 24, 34, 0.85);
        border: 1px solid #242e40;
      }
      .sv-sp-row.off { opacity: 0.52; }
      .sv-sp-name {
        font-weight: 600;
        color: var(--text-main);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        min-width: 0;
        flex: 1;
      }
      .sv-sp-cost {
        font-weight: 700;
        color: #7eeaea;
        font-variant-numeric: tabular-nums;
        white-space: nowrap;
      }
      .sv-sp-foot {
        margin-top: 7px;
        padding-top: 6px;
        border-top: 1px solid rgba(255, 255, 255, 0.08);
        display: flex;
        justify-content: space-between;
        font-size: 11px;
        font-variant-numeric: tabular-nums;
      }
      .sv-spirit-meter .sv-spirit-orb-dot {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        background: radial-gradient(circle at 35% 35%, #e6ffff, #3ac7c7 65%, #165e64);
        box-shadow: 0 0 7px rgba(92, 222, 222, 0.85);
        flex-shrink: 0;
      }
      .sv-spirit-meter.deficit {
        background: rgba(240, 101, 101, 0.18);
        border-color: var(--neg);
        color: #ffaaaa;
      }
      .sv-spirit-meter.deficit .sv-spirit-orb-dot {
        background: #ff6b6b;
        box-shadow: 0 0 7px rgba(255, 107, 107, 0.9);
      }

      /* Board Column Strip */
      .sv-board-colstrip {
        display: grid;
        grid-template-columns: minmax(155px, 1fr) minmax(210px, 1.32fr) minmax(105px, 0.72fr);
        align-items: center;
        gap: 8px;
        padding: 5px 14px;
        background: #131620;
        border-bottom: 1px solid rgba(150, 120, 68, 0.45);
        font-family: Georgia, "Times New Roman", serif;
        font-size: 10.5px;
        font-weight: 700;
        letter-spacing: 0.55px;
        color: #c8b084;
        text-transform: uppercase;
        flex-shrink: 0;
      }
      .sv-board-colstrip .col-mid {
        text-align: center;
      }
      .sv-board-colstrip .col-mid span {
        font-family: "Inter", "Segoe UI", system-ui, sans-serif;
        font-weight: 500;
        font-size: 10px;
        letter-spacing: 0;
        text-transform: none;
        color: #7c7568;
        margin-left: 4px;
      }
      .sv-board-colstrip .col-right {
        text-align: right;
      }

      /* Scrollable Skill Board */
      .sv-board-scroll {
        flex: 1;
        min-height: 0;
        overflow-y: auto;
        padding: 9px 10px 14px;
        display: flex;
        flex-direction: column;
        gap: 12px;
        background: #0c0e14;
      }
      .sv-section {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .sv-section-hdr {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        flex-wrap: wrap;
        padding: 5px 10px;
        border-radius: 4px;
        background: linear-gradient(90deg, rgba(214, 178, 113, 0.14) 0%, rgba(18, 21, 30, 0.9) 78%);
        border: 1px solid rgba(138, 108, 58, 0.55);
      }
      .sv-section-hdr.weapon {
        background: linear-gradient(90deg, rgba(200, 111, 45, 0.18) 0%, rgba(18, 21, 30, 0.9) 78%);
        border-color: rgba(200, 111, 45, 0.55);
      }
      .sv-section-title-wrap {
        display: flex;
        align-items: center;
        gap: 7px;
      }
      .sv-section-title {
        font-family: Georgia, "Times New Roman", serif;
        font-size: 12px;
        font-weight: 700;
        letter-spacing: 0.4px;
        color: var(--gold-bright);
        text-transform: uppercase;
      }
      .sv-section-hdr.weapon .sv-section-title {
        color: #f2b47c;
      }
      .sv-section-sub {
        font-size: 10.5px;
        color: var(--text-muted);
      }

      /* Authentic PoE 2 Skill Gem Row */
      .sv-skill-row {
        display: grid;
        grid-template-columns: minmax(155px, 1fr) minmax(210px, 1.32fr) minmax(105px, 0.72fr);
        align-items: center;
        gap: 8px;
        padding: 7px 10px 7px 9px;
        border-radius: 5px;
        background: linear-gradient(180deg, #151924 0%, #10131c 100%);
        border: 1px solid #2b2824;
        border-left: 3px solid #484f66;
        cursor: pointer;
        transition: border-color 0.13s, background 0.13s, box-shadow 0.13s;
        position: relative;
      }
      .sv-skill-row:hover {
        background: linear-gradient(180deg, #1b202e 0%, #131722 100%);
        border-color: #6b5633;
      }
      .sv-skill-row.is-weapon {
        border-left-color: var(--unique);
      }
      .sv-skill-row.is-main {
        border-left: 4px solid #ebb955;
        background: linear-gradient(90deg, rgba(84, 62, 24, 0.34) 0%, #131621 48%, #10131c 100%);
        border-color: #6c5731;
      }
      .sv-skill-row.selected {
        border-color: var(--gold-bright);
        background: linear-gradient(180deg, rgba(64, 52, 28, 0.42) 0%, #141722 100%);
        box-shadow: 0 0 0 1px rgba(245, 216, 154, 0.35), 0 4px 16px rgba(0, 0, 0, 0.55);
      }
      .sv-skill-row.is-disabled {
        opacity: 0.52;
        filter: saturate(0.55);
      }

      /* Left Zone: Gem Icon + Title + Badges + Compact Toggles */
      .sv-row-ident {
        display: flex;
        align-items: center;
        gap: 9px;
        min-width: 0;
      }
      .sv-gem-icon-frame {
        position: relative;
        width: 44px;
        height: 44px;
        border-radius: 6px;
        background: radial-gradient(circle at 38% 32%, #24293a, #0a0c12 78%);
        border: 2px solid #596075;
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        overflow: hidden;
        box-shadow: inset 0 0 10px rgba(0, 0, 0, 0.72), 0 2px 6px rgba(0, 0, 0, 0.5);
      }
      .sv-gem-icon-frame.attr-str { border-color: #cc4c44; box-shadow: inset 0 0 10px rgba(204, 76, 68, 0.32); }
      .sv-gem-icon-frame.attr-dex { border-color: #42b568; box-shadow: inset 0 0 10px rgba(66, 181, 104, 0.32); }
      .sv-gem-icon-frame.attr-int { border-color: #4d88e6; box-shadow: inset 0 0 10px rgba(77, 136, 230, 0.32); }
      .sv-gem-icon-frame.attr-spirit { border-color: #5cdede; box-shadow: inset 0 0 10px rgba(92, 222, 222, 0.35); }
      .sv-gem-icon-frame.is-main { border-color: #f0ca75; box-shadow: 0 0 8px rgba(240, 202, 117, 0.35), inset 0 0 10px rgba(240, 202, 117, 0.25); }
      .sv-gem-icon-frame img {
        width: 88%;
        height: 88%;
        object-fit: contain;
        pointer-events: none;
      }
      .sv-gem-lvl-tag {
        position: absolute;
        bottom: 1px;
        right: 1px;
        padding: 0 3px;
        font-size: 9px;
        font-weight: 800;
        line-height: 12px;
        border-radius: 2px;
        background: rgba(8, 9, 14, 0.88);
        color: #f0deb4;
        border: 1px solid rgba(180, 145, 82, 0.45);
        font-variant-numeric: tabular-nums;
      }
      .sv-gem-fallback {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 100%;
        height: 100%;
        font-family: Georgia, serif;
        font-size: 12px;
        font-weight: 700;
        color: #f5e6c4;
        background: radial-gradient(circle at 35% 30%, rgba(212, 175, 96, 0.32), rgba(14, 17, 26, 0.94));
      }
      .sv-gem-fallback.attr-str { background: radial-gradient(circle at 35% 30%, rgba(215, 72, 62, 0.48), #170d10); color: #ffc8c2; }
      .sv-gem-fallback.attr-dex { background: radial-gradient(circle at 35% 30%, rgba(62, 185, 98, 0.46), #0d1912); color: #c4ffd7; }
      .sv-gem-fallback.attr-int { background: radial-gradient(circle at 35% 30%, rgba(72, 132, 232, 0.48), #0d1322); color: #c8e0ff; }
      .sv-gem-fallback.attr-spirit { background: radial-gradient(circle at 35% 30%, rgba(82, 214, 214, 0.48), #0b191d); color: #d4ffff; }

      .sv-row-meta {
        min-width: 0;
        flex: 1;
        display: flex;
        flex-direction: column;
        gap: 3px;
      }
      .sv-row-name-line {
        display: flex;
        align-items: center;
        gap: 5px;
        min-width: 0;
      }
      .sv-row-name {
        font-family: Georgia, "Times New Roman", serif;
        font-size: 13.5px;
        font-weight: 700;
        color: #ece0c8;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        line-height: 1.2;
      }
      .sv-skill-row.is-main .sv-row-name { color: var(--gold-bright); }
      .sv-row-badges {
        display: flex;
        align-items: center;
        gap: 4px;
        flex-wrap: wrap;
      }
      .sv-badge-src {
        font-size: 9.5px;
        font-weight: 700;
        padding: 0 5px;
        line-height: 15px;
        border-radius: 3px;
        background: rgba(200, 111, 45, 0.18);
        border: 1px solid rgba(200, 111, 45, 0.52);
        color: #f3b57c;
        max-width: 145px;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .sv-badge-spirit {
        font-size: 9.5px;
        font-weight: 700;
        padding: 0 5px;
        line-height: 15px;
        border-radius: 3px;
        background: rgba(92, 222, 222, 0.14);
        border: 1px solid rgba(92, 222, 222, 0.48);
        color: #7eeaea;
        white-space: nowrap;
      }
      .sv-badge-mana {
        font-size: 9.5px;
        font-weight: 600;
        padding: 0 5px;
        line-height: 15px;
        border-radius: 3px;
        background: rgba(85, 136, 235, 0.14);
        border: 1px solid rgba(85, 136, 235, 0.42);
        color: #8cb7ff;
        white-space: nowrap;
      }
      .sv-badge-part {
        font-size: 9.5px;
        font-weight: 600;
        padding: 0 5px;
        line-height: 15px;
        border-radius: 3px;
        background: rgba(214, 178, 113, 0.13);
        border: 1px solid rgba(182, 144, 82, 0.52);
        color: #ecd6a8;
        max-width: 120px;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      /* Compact Micro-Pills (ON / Main / Full / Set / x) */
      .sv-micro-bar {
        display: flex;
        align-items: center;
        gap: 3px;
        flex-wrap: wrap;
        margin-top: 1px;
      }
      .sv-mpill {
        padding: 1px 5px;
        border-radius: 3px;
        font-size: 9.5px;
        font-weight: 700;
        line-height: 13px;
        border: 1px solid #353b4e;
        background: #10131c;
        color: #8f8a80;
        cursor: pointer;
        transition: all 0.11s;
        white-space: nowrap;
      }
      .sv-mpill:hover { border-color: var(--gold); color: #fff; }
      .sv-mpill.on { background: rgba(65, 175, 102, 0.18); border-color: rgba(82, 200, 122, 0.65); color: #82f0a2; }
      .sv-mpill.off { background: rgba(185, 62, 62, 0.2); border-color: rgba(215, 82, 82, 0.6); color: #f58c8c; }
      .sv-mpill.main-on { background: rgba(214, 165, 72, 0.24); border-color: #e6bf6a; color: #fae19e; }
      .sv-mpill.full-on { background: rgba(82, 152, 232, 0.2); border-color: rgba(110, 178, 255, 0.68); color: #9cd0ff; }
      .sv-mpill.wset { color: #b5c3e0; border-color: #3a4460; }
      .sv-mpill.wset.locked { opacity: 0.55; cursor: not-allowed; }
      .sv-mpill.wset.locked:hover { border-color: #3a4460; color: #b5c3e0; }
      .sv-mpill.del { color: #e27a7a; border-color: #5b2929; background: rgba(110, 32, 32, 0.25); padding: 1px 4px; }
      .sv-mpill.del:hover { background: #7a2626; border-color: #e05a5a; color: #fff; }

      /* Center Zone: Iconic PoE 2 5 Linked Support Sockets with Horizontal Golden/Iron Link Bar */
      .sv-link-chain {
        position: relative;
        display: grid;
        grid-template-columns: repeat(5, minmax(0, 1fr));
        align-items: start;
        gap: 4px;
        padding: 2px 2px 0;
      }
      .sv-link-track {
        position: absolute;
        top: 19px;
        left: 10%;
        right: 10%;
        height: 6px;
        border-radius: 3px;
        background: linear-gradient(180deg, #1b1815 0%, #383024 45%, #161412 100%);
        border: 1px solid #483c28;
        pointer-events: none;
        z-index: 0;
      }
      .sv-link-gold-fill {
        position: absolute;
        top: 20px;
        left: 10%;
        height: 4px;
        border-radius: 2px;
        background: linear-gradient(180deg, #ffe5a1 0%, #c89842 55%, #7c5920 100%);
        box-shadow: 0 0 8px rgba(236, 190, 96, 0.55);
        pointer-events: none;
        z-index: 1;
        transition: width 0.18s ease;
      }
      .sv-sup-sock {
        position: relative;
        z-index: 2;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 3px;
        cursor: pointer;
        min-width: 0;
        padding: 1px;
        border-radius: 5px;
        transition: transform 0.11s;
      }
      .sv-sup-sock:hover { transform: translateY(-1px); }
      .sv-sup-sock.filled { cursor: grab; }
      .sv-sup-sock.filled:active { cursor: grabbing; }
      .sv-sock-orb {
        position: relative;
        width: 36px;
        height: 36px;
        border-radius: 50%;
        background: radial-gradient(circle at 38% 32%, #1d212e 0%, #090b10 82%);
        border: 2px solid #494136;
        box-shadow: inset 0 0 8px rgba(0, 0, 0, 0.85), 0 2px 6px rgba(0, 0, 0, 0.65);
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 11px;
        font-weight: 700;
        color: #625c52;
        overflow: hidden;
        transition: border-color 0.13s, box-shadow 0.13s, background 0.13s;
      }
      .sv-sup-sock:not(.filled) .sv-sock-orb::after {
        content: "";
        position: absolute;
        inset: 4px;
        border-radius: 50%;
        border: 1px dashed rgba(132, 118, 92, 0.35);
        pointer-events: none;
      }
      .sv-sup-sock:hover .sv-sock-orb {
        border-color: #c8a258;
        box-shadow: 0 0 9px rgba(214, 178, 113, 0.35), inset 0 0 8px rgba(0, 0, 0, 0.75);
      }
      .sv-sup-sock.target .sv-sock-orb {
        border-color: #fae09b !important;
        box-shadow: 0 0 0 2px rgba(245, 216, 154, 0.35), 0 0 13px rgba(245, 216, 154, 0.55) !important;
      }
      .sv-sup-sock.filled .sv-sock-orb {
        border-color: #7c8fb8;
        background: radial-gradient(circle at 35% 30%, #242d42, #0d1018 82%);
      }
      .sv-sup-sock.filled.attr-str .sv-sock-orb {
        border-color: #de5c52;
        background: radial-gradient(circle at 35% 30%, #3d1b1d, #12090b 84%);
        box-shadow: 0 0 8px rgba(222, 92, 82, 0.35), inset 0 0 8px rgba(222, 92, 82, 0.25);
      }
      .sv-sup-sock.filled.attr-dex .sv-sock-orb {
        border-color: #4cc876;
        background: radial-gradient(circle at 35% 30%, #193823, #0a120d 84%);
        box-shadow: 0 0 8px rgba(76, 200, 118, 0.35), inset 0 0 8px rgba(76, 200, 118, 0.25);
      }
      .sv-sup-sock.filled.attr-int .sv-sock-orb {
        border-color: #5b98f2;
        background: radial-gradient(circle at 35% 30%, #182a4a, #0a0f1a 84%);
        box-shadow: 0 0 8px rgba(91, 152, 242, 0.35), inset 0 0 8px rgba(91, 152, 242, 0.25);
      }
      .sv-sup-sock.filled.attr-lineage .sv-sock-orb {
        border-color: #e8b856;
        background: radial-gradient(circle at 35% 30%, #3d2d14, #140f08 84%);
        box-shadow: 0 0 9px rgba(232, 184, 86, 0.45), inset 0 0 8px rgba(232, 184, 86, 0.25);
      }
      .sv-sup-sock.drag-over .sv-sock-orb {
        border-color: var(--pos) !important;
        box-shadow: 0 0 0 2px rgba(91, 217, 139, 0.5), 0 0 16px rgba(91, 217, 139, 0.7) !important;
        transform: scale(1.08);
      }
      .sv-sock-orb img {
        width: 82%;
        height: 82%;
        object-fit: contain;
        pointer-events: none;
      }
      .sv-sock-lbl {
        width: 100%;
        text-align: center;
        font-size: 9.5px;
        font-weight: 600;
        line-height: 1.15;
        color: #c8d2ea;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        padding: 0 1px;
      }
      .sv-sup-sock:not(.filled) .sv-sock-lbl {
        color: #5e5a52;
        font-weight: 500;
      }
      .sv-sup-sock.filled.attr-str .sv-sock-lbl { color: #f2b4ae; }
      .sv-sup-sock.filled.attr-dex .sv-sock-lbl { color: #a7ebc0; }
      .sv-sup-sock.filled.attr-int .sv-sock-lbl { color: #b2d2ff; }
      .sv-sock-remove {
        position: absolute;
        top: -2px;
        right: calc(50% - 21px);
        z-index: 4;
        width: 15px;
        height: 15px;
        border-radius: 50%;
        border: 1px solid rgba(220, 95, 95, 0.75);
        background: rgba(16, 10, 12, 0.92);
        color: #f5a0a0;
        font-size: 9px;
        line-height: 1;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        opacity: 0;
        transition: opacity 0.12s, background 0.12s;
      }
      .sv-sup-sock.filled:hover .sv-sock-remove { opacity: 1; }
      .sv-sock-remove:hover { background: #c93b3b; color: #fff; border-color: #ff9c9c; }

      /* Right Zone: Live Gear DPS Column */
      .sv-row-dps {
        display: flex;
        flex-direction: column;
        align-items: flex-end;
        gap: 2px;
        font-variant-numeric: tabular-nums;
        text-align: right;
        min-width: 0;
      }
      .sv-dps-primary {
        font-family: Georgia, "Times New Roman", serif;
        font-size: 14px;
        font-weight: 700;
        color: var(--gold-bright);
        white-space: nowrap;
      }
      .sv-dps-primary.spirit { color: var(--spirit); font-size: 12.5px; }
      .sv-dps-primary.util { color: #a49c8c; font-size: 12px; }
      .sv-dps-secondary {
        font-size: 10.5px;
        font-weight: 600;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        max-width: 100%;
      }
      .sv-dps-secondary.poison { color: #cb82f7; }
      .sv-dps-secondary.bleed { color: #ea6c6c; }
      .sv-dps-secondary.ignite { color: #f59445; }
      .sv-dps-secondary.hit { color: #cfc09f; }
      .sv-dps-secondary.active-on { color: #7ae89b; }
      .sv-dps-secondary.active-off { color: #e27272; }
      .sv-dps-tertiary {
        font-size: 10px;
        color: #8c867a;
        white-space: nowrap;
      }

      /* ================= Right Top: Selected Skill Full Live Inspector Card ================= */
      .sv-inspector-panel {
        flex: 0 0 auto;
        max-height: 52%;
        display: flex;
        flex-direction: column;
        overflow: hidden;
        border: 1px solid #6b5632 !important;
        background: linear-gradient(180deg, #151721 0%, #0e1017 100%) !important;
      }
      .sv-insp-scroll {
        overflow-y: auto;
        display: flex;
        flex-direction: column;
      }
      .sv-insp-banner {
        position: relative;
        display: flex;
        align-items: center;
        gap: 11px;
        padding: 10px 12px 9px;
        background: linear-gradient(100deg, rgba(84, 64, 28, 0.34) 0%, rgba(20, 22, 32, 0.96) 62%, rgba(44, 34, 18, 0.42) 100%);
        border-bottom: 1px solid rgba(182, 144, 82, 0.6);
      }
      .sv-insp-banner.attr-str { background: linear-gradient(100deg, rgba(132, 42, 36, 0.36) 0%, rgba(18, 20, 29, 0.96) 68%); }
      .sv-insp-banner.attr-dex { background: linear-gradient(100deg, rgba(34, 112, 62, 0.34) 0%, rgba(18, 20, 29, 0.96) 68%); }
      .sv-insp-banner.attr-int { background: linear-gradient(100deg, rgba(42, 78, 146, 0.36) 0%, rgba(18, 20, 29, 0.96) 68%); }
      .sv-insp-banner.attr-spirit { background: linear-gradient(100deg, rgba(38, 116, 122, 0.36) 0%, rgba(18, 20, 29, 0.96) 68%); }
      .sv-insp-art {
        width: 50px;
        height: 50px;
        border-radius: 6px;
        background: radial-gradient(circle at 35% 30%, #262c3d, #090b10);
        border: 2px solid var(--border-gold-bright);
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        overflow: hidden;
        box-shadow: 0 3px 12px rgba(0, 0, 0, 0.6);
      }
      .sv-insp-art img { width: 88%; height: 88%; object-fit: contain; }
      .sv-insp-head-text {
        min-width: 0;
        flex: 1;
        display: flex;
        flex-direction: column;
        gap: 2px;
      }
      .sv-insp-title-row {
        display: flex;
        align-items: center;
        gap: 6px;
        flex-wrap: wrap;
      }
      .sv-insp-title {
        font-family: Georgia, "Times New Roman", serif;
        font-size: 16px;
        font-weight: 700;
        color: #f6e1b2;
        line-height: 1.15;
      }
      .sv-insp-tags {
        font-size: 11px;
        color: #a49c8c;
        line-height: 1.25;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .sv-insp-links-row {
        display: flex;
        align-items: center;
        gap: 6px;
        margin-top: 2px;
        font-size: 11px;
        color: #c8b084;
      }
      .sv-insp-links-row b { color: #fff; }
      .sv-link-pips {
        display: inline-flex;
        align-items: center;
        gap: 3px;
      }
      .sv-link-pip {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        border: 1px solid #595246;
        background: #12151e;
      }
      .sv-link-pip.filled { background: #9db0d8; border-color: #d6e2ff; }
      .sv-link-pip.filled.attr-str { background: #dc5c52; border-color: #ffa69e; }
      .sv-link-pip.filled.attr-dex { background: #48c674; border-color: #9effbf; }
      .sv-link-pip.filled.attr-int { background: #5a96f2; border-color: #a6ccff; }

      .sv-insp-controls {
        display: flex;
        flex-direction: column;
        gap: 6px;
        padding: 8px 10px 6px;
      }
      .sv-insp-ctrl-row {
        display: flex;
        align-items: center;
        gap: 6px;
        flex-wrap: wrap;
      }
      .sv-stepper {
        display: inline-flex;
        align-items: center;
        gap: 3px;
        background: #0b0d14;
        border: 1px solid #353027;
        border-radius: 4px;
        padding: 2px 4px;
      }
      .sv-stepper-lbl {
        font-size: 10.5px;
        font-weight: 600;
        color: #c8b084;
        padding: 0 2px;
      }
      .sv-stepper-val {
        font-size: 11.5px;
        font-weight: 700;
        color: #f3e4c2;
        min-width: 24px;
        text-align: center;
        font-variant-numeric: tabular-nums;
      }
      .sv-stepper-val.qual { color: #7eb8ff; }
      .sv-stepper-btn {
        background: #1d2130;
        border: 1px solid #3c4258;
        color: var(--text-main);
        border-radius: 3px;
        width: 19px;
        height: 19px;
        line-height: 1;
        padding: 0;
        font-size: 12px;
        font-weight: 700;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
      }
      .sv-stepper-btn:hover { border-color: var(--gold); color: #fff; background: #2c3348; }
      .sv-insp-part-select {
        flex: 1;
        min-width: 115px;
        padding: 3px 24px 3px 7px !important;
        font-size: 11px !important;
      }
      .sv-insp-toggles {
        display: grid;
        grid-template-columns: repeat(5, minmax(0, 1fr));
        gap: 4px;
      }
      .sv-insp-toggles.no-del {
        grid-template-columns: repeat(4, minmax(0, 1fr));
      }
      .sv-itog {
        padding: 4px 4px;
        border-radius: 4px;
        font-size: 10.5px;
        font-weight: 700;
        text-align: center;
        border: 1px solid #363c4f;
        background: linear-gradient(180deg, #1d212e 0%, #141722 100%);
        color: var(--text-muted);
        cursor: pointer;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        transition: all 0.12s;
      }
      .sv-itog:hover { border-color: var(--border-gold-bright); color: #fff; }
      .sv-itog.main-on { background: linear-gradient(180deg, #594320 0%, #362612 100%); border-color: var(--gold-bright); color: var(--gold-bright); }
      .sv-itog.en-on { background: rgba(65, 175, 102, 0.18); border-color: rgba(88, 206, 128, 0.65); color: #a7f5be; }
      .sv-itog.en-off { background: rgba(185, 62, 62, 0.2); border-color: rgba(215, 82, 82, 0.6); color: #f59c9c; }
      .sv-itog.full-on { background: rgba(74, 146, 232, 0.2); border-color: rgba(108, 178, 255, 0.68); color: #a6d4ff; }
      .sv-itog.wset { color: #c4d2ef; border-color: #424d6b; }
      .sv-itog.wset.locked { opacity: 0.55; cursor: not-allowed; }
      .sv-itog.wset.locked:hover { border-color: #424d6b; color: #c4d2ef; }
      .sv-itog.del { border-color: #6b2b2b; color: #f59c9c; }
      .sv-itog.del:hover { background: #5a1f1f; border-color: #e05a5a; color: #fff; }

      /* Live Calculation 2-Column Dense Stat Box */
      .sv-calc-box {
        margin: 2px 10px 8px;
        border-radius: 4px;
        background: #0a0c12;
        border: 1px solid #4c3e26;
        overflow: hidden;
      }
      .sv-calc-hdr {
        padding: 4px 8px;
        background: linear-gradient(90deg, rgba(184, 144, 72, 0.18) 0%, rgba(18, 20, 28, 0.95) 85%);
        border-bottom: 1px solid rgba(154, 122, 66, 0.45);
        font-family: Georgia, "Times New Roman", serif;
        font-size: 10.5px;
        font-weight: 700;
        letter-spacing: 0.45px;
        color: #d6bc8a;
        text-transform: uppercase;
      }
      .sv-calc-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
      .sv-calc-cell {
        display: flex;
        align-items: baseline;
        justify-content: space-between;
        gap: 6px;
        padding: 3.5px 8px;
        font-size: 11px;
        border-bottom: 1px solid rgba(255, 255, 255, 0.04);
        font-variant-numeric: tabular-nums;
      }
      .sv-calc-cell:nth-child(odd) {
        border-right: 1px solid rgba(150, 124, 78, 0.16);
      }
      .sv-calc-cell:nth-child(4n+1),
      .sv-calc-cell:nth-child(4n+2) {
        background: rgba(24, 27, 38, 0.48);
      }
      .sv-calc-lbl {
        color: #9e9687;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .sv-calc-val {
        font-weight: 700;
        color: #ece6d8;
        white-space: nowrap;
      }
      .sv-calc-val.gold { color: var(--gold-bright); }
      .sv-calc-val.poison { color: #cd84f7; }
      .sv-calc-val.bleed { color: #ec6d6d; }
      .sv-calc-val.ignite { color: #f69648; }
      .sv-calc-val.mana { color: #7cb2ff; }
      .sv-calc-val.life { color: #f07676; }
      .sv-calc-val.spirit { color: #6ae6e6; }

      /* Collapsible Skill Gem Stats */
      .sv-gem-stats-wrap {
        margin: 0 10px 8px;
        border: 1px solid #2b3042;
        border-radius: 4px;
        background: #0c0e15;
      }
      .sv-gem-stats-toggle {
        width: 100%;
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 4px 8px;
        background: transparent;
        border: none;
        color: #c8b084;
        font-size: 11px;
        font-weight: 700;
        cursor: pointer;
        text-align: left;
      }
      .sv-gem-stats-toggle:hover { color: var(--gold-bright); background: rgba(255, 255, 255, 0.03); }
      .sv-gem-stats-body {
        padding: 5px 9px 7px;
        border-top: 1px solid #232838;
        display: flex;
        flex-direction: column;
        gap: 3px;
        font-size: 11px;
        line-height: 1.32;
      }
      .sv-gem-stat-desc { color: #c7bda8; font-style: italic; margin-bottom: 2px; }
      .sv-gem-stat-line { color: #88a8ff; }

      /* ================= Right Bottom: Support Cutter & Suggested Skills ================= */
      .sv-cutter-panel {
        flex: 1;
        min-height: 210px;
        display: flex;
        flex-direction: column;
        overflow: hidden;
        border: 1px solid #5e4b2c !important;
      }
      .sv-mode-bar {
        display: grid;
        grid-template-columns: 1.2fr 1.1fr 0.85fr;
        border-bottom: 1px solid var(--border-gold);
        background: #0d0f16;
        flex-shrink: 0;
      }
      .sv-mode-btn {
        background: transparent;
        border: none;
        border-bottom: 2px solid transparent;
        color: var(--text-muted);
        padding: 7px 6px;
        font-size: 11px;
        font-weight: 700;
        cursor: pointer;
        transition: all 0.14s;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 4px;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .sv-mode-btn:hover { color: var(--text-main); background: rgba(255, 255, 255, 0.03); }
      .sv-mode-btn.active {
        color: var(--gold-bright);
        border-bottom-color: var(--gold-bright);
        background: rgba(214, 178, 113, 0.1);
      }
      .sv-cutter-toolbar {
        padding: 6px 8px;
        background: #11141d;
        border-bottom: 1px solid #242938;
        display: flex;
        flex-direction: column;
        gap: 5px;
        flex-shrink: 0;
      }
      .sv-cutter-list {
        flex: 1;
        min-height: 0;
        overflow-y: auto;
        padding: 7px 8px;
        display: flex;
        flex-direction: column;
        gap: 5px;
        background: #0c0e14;
      }

      /* Cutter Gem Card */
      .sv-gem-card {
        background: linear-gradient(180deg, #171b26 0%, #12151f 100%);
        border: 1px solid #292f42;
        border-left: 3px solid #58627a;
        border-radius: 5px;
        padding: 6px 8px;
        display: flex;
        flex-direction: column;
        gap: 4px;
        transition: border-color 0.12s, background 0.12s;
      }
      .sv-gem-card.draggable-sup { cursor: grab; }
      .sv-gem-card.draggable-sup:active { cursor: grabbing; }
      .sv-gem-card:hover {
        background: linear-gradient(180deg, #1d2231 0%, #151926 100%);
        border-color: var(--border-gold-bright);
      }
      .sv-gem-card.attr-str { border-left-color: #d85c52; }
      .sv-gem-card.attr-dex { border-left-color: #4ec273; }
      .sv-gem-card.attr-int { border-left-color: #5b93e8; }
      .sv-gem-card.attr-spirit { border-left-color: var(--spirit); }
      .sv-gem-card.attr-lineage { border-left-color: #e8b856; }
      .sv-gem-card-top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
      }
      .sv-gem-card-left {
        display: flex;
        align-items: center;
        gap: 8px;
        min-width: 0;
        flex: 1;
      }
      .sv-gem-card-art-wrap {
        width: 30px;
        height: 30px;
        border-radius: 50%;
        background: radial-gradient(circle at 35% 30%, #23283a, #0b0d13);
        border: 1.5px solid #47506a;
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        overflow: hidden;
      }
      .sv-gem-card.attr-str .sv-gem-card-art-wrap { border-color: #d85c52; }
      .sv-gem-card.attr-dex .sv-gem-card-art-wrap { border-color: #4ec273; }
      .sv-gem-card.attr-int .sv-gem-card-art-wrap { border-color: #5b93e8; }
      .sv-gem-card.attr-spirit .sv-gem-card-art-wrap { border-color: var(--spirit); }
      .sv-gem-card-art-wrap img { width: 84%; height: 84%; object-fit: contain; pointer-events: none; }
      .sv-gem-card-name {
        font-size: 12px;
        font-weight: 700;
        color: #ede6d8;
        line-height: 1.2;
        display: flex;
        align-items: center;
        gap: 5px;
        flex-wrap: wrap;
      }
      .sv-cost-mult-pill {
        font-size: 9.5px;
        font-weight: 700;
        padding: 0 4px;
        border-radius: 3px;
        background: rgba(114, 168, 248, 0.14);
        border: 1px solid rgba(114, 168, 248, 0.35);
        color: #96c0ff;
      }
      .sv-tag-row {
        display: flex;
        flex-wrap: wrap;
        gap: 3px;
        margin-top: 2px;
      }
      .sv-tag-chip {
        font-size: 9px;
        padding: 0 4px;
        border-radius: 2px;
        background: #0e111b;
        border: 1px solid #283046;
        color: #9ba8c4;
      }
      .sv-pct-strip {
        display: flex;
        flex-wrap: wrap;
        gap: 4px;
      }
      .sv-gem-desc {
        font-size: 10.5px;
        color: #95a4cc;
        line-height: 1.28;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .sv-empty-note {
        padding: 16px 12px;
        text-align: center;
        color: var(--text-muted);
        font-size: 11.5px;
        border: 1px dashed #2e3448;
        border-radius: 5px;
        background: rgba(12, 14, 20, 0.6);
      }

      /* ================= Floating PoE 2 Authentic Gem Hover Tooltip ================= */
      #svGemTooltip {
        position: fixed;
        z-index: 10050;
        width: 368px;
        max-width: 92vw;
        max-height: 88vh;
        overflow: hidden;
        pointer-events: none;
        background: rgba(8, 10, 15, 0.98);
        border: 1px solid #c29b56;
        border-radius: 5px;
        box-shadow: 0 14px 42px rgba(0, 0, 0, 0.9), inset 0 0 0 1px rgba(214, 178, 113, 0.18);
        font-size: 12px;
        color: var(--text-main);
      }
      #svGemTooltip.hidden { display: none !important; }
      .sv-tt-hdr {
        padding: 7px 11px;
        text-align: center;
        border-bottom: 1px solid #8a6c39;
        background: linear-gradient(90deg, rgba(72, 58, 30, 0.55) 0%, rgba(22, 20, 18, 0.96) 50%, rgba(72, 58, 30, 0.55) 100%);
      }
      .sv-tt-hdr.attr-str {
        border-bottom-color: #b84840;
        background: linear-gradient(90deg, rgba(132, 42, 36, 0.58) 0%, rgba(30, 16, 17, 0.96) 50%, rgba(132, 42, 36, 0.58) 100%);
      }
      .sv-tt-hdr.attr-dex {
        border-bottom-color: #3d9e5e;
        background: linear-gradient(90deg, rgba(32, 108, 58, 0.56) 0%, rgba(15, 28, 20, 0.96) 50%, rgba(32, 108, 58, 0.56) 100%);
      }
      .sv-tt-hdr.attr-int {
        border-bottom-color: #467bd4;
        background: linear-gradient(90deg, rgba(40, 76, 148, 0.58) 0%, rgba(15, 22, 36, 0.96) 50%, rgba(40, 76, 148, 0.58) 100%);
      }
      .sv-tt-hdr.attr-spirit {
        border-bottom-color: #48b8b8;
        background: linear-gradient(90deg, rgba(36, 114, 118, 0.56) 0%, rgba(13, 28, 31, 0.96) 50%, rgba(36, 114, 118, 0.56) 100%);
      }
      .sv-tt-hdr.attr-lineage {
        border-bottom-color: #c87b2d;
        background: linear-gradient(90deg, rgba(138, 76, 22, 0.6) 0%, rgba(38, 24, 12, 0.96) 50%, rgba(138, 76, 22, 0.6) 100%);
      }
      .sv-tt-name {
        font-family: Georgia, "Times New Roman", serif;
        font-size: 14.5px;
        font-weight: 700;
        color: #f5e2b5;
        line-height: 1.2;
      }
      .sv-tt-hdr.attr-str .sv-tt-name { color: #ffb4ac; }
      .sv-tt-hdr.attr-dex .sv-tt-name { color: #9cf0b8; }
      .sv-tt-hdr.attr-int .sv-tt-name { color: #a8ccff; }
      .sv-tt-hdr.attr-spirit .sv-tt-name { color: #9bf5f5; }
      .sv-tt-type {
        font-size: 10px;
        font-weight: 700;
        letter-spacing: 0.9px;
        text-transform: uppercase;
        color: #b8aa8e;
        margin-top: 2px;
      }
      .sv-tt-body {
        padding: 8px 11px;
        text-align: center;
      }
      .sv-tt-tags {
        font-size: 11px;
        color: #a8a090;
        margin-bottom: 4px;
      }
      .sv-tt-props {
        display: flex;
        flex-wrap: wrap;
        justify-content: center;
        gap: 4px 10px;
        font-size: 11.5px;
        color: #9e9686;
      }
      .sv-tt-props b { color: #ece6d8; }
      .sv-tt-props b.blue { color: #88a8ff; }
      .sv-tt-props b.spirit { color: #6ce6e6; }
      .sv-tt-sep {
        height: 1px;
        margin: 6px 0;
        background: linear-gradient(90deg, transparent, #8c6e3b 25%, #d6b271 50%, #8c6e3b 75%, transparent);
      }
      .sv-tt-desc {
        font-size: 11.5px;
        color: #cec3ad;
        line-height: 1.35;
        margin-bottom: 4px;
      }
      .sv-tt-statline {
        font-size: 11.5px;
        color: #88a8ff;
        line-height: 1.35;
      }
      .sv-tt-live-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 2px 10px;
        text-align: left;
        font-size: 11px;
        font-variant-numeric: tabular-nums;
        margin-top: 2px;
      }
      .sv-tt-live-row {
        display: flex;
        justify-content: space-between;
        gap: 4px;
      }
      .sv-tt-live-row span { color: #9a9284; }
      .sv-tt-live-row b { color: #f0e6d2; }
      .sv-tt-cmp {
        text-align: left;
        background: #0c1018;
        border-top: 1px solid #7d6235;
        padding: 7px 11px 8px;
        font-size: 11.5px;
        font-variant-numeric: tabular-nums;
      }
      .sv-tt-cmp-hdr {
        font-size: 10px;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.45px;
        color: var(--gold-bright);
        margin-bottom: 5px;
        padding-bottom: 3px;
        border-bottom: 1px solid rgba(200, 168, 100, 0.25);
      }
      .sv-tt-cmp-row {
        display: flex;
        align-items: baseline;
        justify-content: space-between;
        gap: 8px;
        padding: 1.5px 0;
        line-height: 1.28;
      }
      .sv-tt-cmp-arrow {
        width: 11px;
        flex-shrink: 0;
        font-size: 9px;
      }
      .sv-tt-cmp-lbl {
        flex: 1;
        color: #ded8ca;
      }
      .sv-tt-cmp-val {
        font-weight: 700;
        white-space: nowrap;
      }
      .sv-tt-cmp-pos { color: var(--pos); }
      .sv-tt-cmp-neg { color: var(--neg); }
      .sv-tt-cmp-none {
        color: var(--text-muted);
        font-style: italic;
        font-size: 11px;
      }
      .sv-tt-price {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 6px 10px;
        background: linear-gradient(90deg, rgba(207, 164, 92, 0.13), rgba(14, 12, 10, 0.94));
        border-top: 1px solid rgba(207, 164, 92, 0.28);
        font-size: 11px;
      }
      .sv-tt-price .lbl { color: #cbb78c; font-weight: 600; }
      .sv-tt-price .val { color: #f6dba0; font-weight: 700; font-variant-numeric: tabular-nums; }
      .sv-tt-foot-hint {
        padding: 4px 10px;
        background: #090b10;
        border-top: 1px solid rgba(255, 255, 255, 0.05);
        font-size: 10px;
        color: #7c766a;
        text-align: center;
      }
    `;
    document.head.appendChild(style);
  }

  function ensureTooltipEl() {
    let el = document.getElementById("svGemTooltip");
    if (!el) {
      el = document.createElement("div");
      el.id = "svGemTooltip";
      el.className = "hidden";
      document.body.appendChild(el);
    }
    sv.tooltipEl = el;
    return el;
  }

  function getBuildRev() {
    return B().getState?.()?.outputRevision ?? 0;
  }

  function getBaseStats() {
    return B().getState?.()?.stats || {};
  }

  function getGroups() {
    const st = B().getState ? B().getState() : null;
    if (!st || !st.skills) return [];
    if (Array.isArray(st.skills)) return st.skills;
    return Array.isArray(st.skills.groups) ? st.skills.groups : [];
  }

  function getGroupIdx(g) {
    return Number(g?.index ?? g?.idx ?? 1);
  }

  function getSelectedGroup() {
    const groups = getGroups();
    return groups.find((g) => getGroupIdx(g) === sv.selectedGroupIdx) || groups[0] || null;
  }

  function getActiveGem(g) {
    if (g?.activeGem) return g.activeGem;
    const gems = g?.gems || [];
    return gems.find((x) => !x.isSupport) || gems[0] || null;
  }

  function getNormalizedSupports(g) {
    const map = {};
    if (Array.isArray(g?.supports) && g.supports.length > 0) {
      g.supports.forEach((s, i) => {
        const si = Number(s.socketIdx || i + 1);
        if (si >= 1 && si <= 5) map[si] = { ...s, socketIdx: si };
      });
      return map;
    }
    const supGems = (g?.gems || []).filter((x) => x.isSupport);
    supGems.forEach((s, i) => {
      const si = Number(s.socketIdx || i + 1);
      if (si >= 1 && si <= 5) map[si] = { ...s, socketIdx: si };
    });
    return map;
  }

  function isWeaponOrItemGroup(g) {
    return Boolean(g?.isWeaponSkill || g?.isTreeSkill || g?.source || g?.fromItem);
  }

  function isSpiritSkill(g) {
    if (!g) return false;
    if (typeof g.isSpirit === "boolean") return g.isSpirit;
    if (
      g.isSpiritGem ||
      g.category === "spirit" ||
      Number(g.spiritCost || g.spiritReserved || g.reservation || 0) > 0
    ) {
      return true;
    }
    const ag = g.activeGem;
    if (ag && Number(ag.spiritCost || 0) > 0) return true;
    const tags = g.tags || ag?.tags || [];
    return tags.some((t) => /spirit|persistent|aura|herald/i.test(String(t)));
  }

  function getGemAttrClass(obj) {
    if (!obj) return "neutral";
    if (obj.isLineage) return "lineage";
    if (isSpiritSkill(obj)) return "spirit";
    const c = String(obj.color || obj.activeGem?.color || "").toLowerCase();
    if (c === "str" || c === "1" || c === "red") return "str";
    if (c === "dex" || c === "2" || c === "green") return "dex";
    if (c === "int" || c === "3" || c === "blue") return "int";
    return "neutral";
  }

  function getWeaponSetLabel(g) {
    if (g?.weaponSetLabel) return g.weaponSetLabel;
    if (g?.weaponSet === 1 || g?.weaponSet === "I" || g?.weaponSet === "1") return "Set I";
    if (g?.weaponSet === 2 || g?.weaponSet === "II" || g?.weaponSet === "2") return "Set II";
    const s1 = g?.set1 !== false && g?.enableGlobal1 !== false;
    const s2 = g?.set2 !== false && g?.enableGlobal2 !== false;
    if (s1 && !s2) return "Set I";
    if (!s1 && s2) return "Set II";
    return "Both";
  }

  function findFirstEmptySocket(g) {
    const map = getNormalizedSupports(g);
    for (let i = 1; i <= 5; i++) {
      if (!map[i]) return i;
    }
    return 1;
  }

  function getPartOptions(g) {
    const opts = [];
    const activeSkills = Array.isArray(g?.activeSkills) ? g.activeSkills : [];
    const curActiveIdx = Number(g?.mainActiveSkill || 1);
    const curActive =
      activeSkills.find((a) => Number(a.index) === curActiveIdx) || activeSkills[0] || null;

    if (activeSkills.length > 1) {
      activeSkills.forEach((a) => {
        const aIdx = Number(a.index || 1);
        const sSets = Array.isArray(a.statSets) && a.statSets.length > 1 ? a.statSets : null;
        const parts = Array.isArray(a.parts) && a.parts.length > 1 ? a.parts : null;
        if (sSets) {
          sSets.forEach((ss) => {
            const ssIdx = Number(ss.index || 1);
            opts.push({
              value: `a:${aIdx}|s:${ssIdx}|p:1`,
              label: `${a.name} — ${ss.label}`,
              shortLabel: ss.label || a.name,
              selected: aIdx === curActiveIdx && ssIdx === Number(a.selectedStatSet || 1),
            });
          });
        } else if (parts) {
          const selP = Number(a.selectedPart || 1);
          parts.forEach((p) => {
            const pIdx = Number(p.index || 1);
            const pLbl = p.name || p.label || `Part ${pIdx}`;
            opts.push({
              value: `a:${aIdx}|s:1|p:${pIdx}`,
              label: `${a.name || `Skill ${aIdx}`} — ${pLbl}`,
              shortLabel: pLbl,
              selected: aIdx === curActiveIdx && pIdx === selP,
            });
          });
        } else {
          opts.push({
            value: `a:${aIdx}|s:1|p:1`,
            label: a.name || `Skill ${aIdx}`,
            shortLabel: a.name || `Skill ${aIdx}`,
            selected: aIdx === curActiveIdx,
          });
        }
      });
      return opts;
    }

    if (curActive) {
      const aIdx = Number(curActive.index || 1);
      const sSets = Array.isArray(curActive.statSets) ? curActive.statSets : [];
      const parts = Array.isArray(curActive.parts) ? curActive.parts : [];
      if (sSets.length > 1) {
        const selSS = Number(curActive.selectedStatSet || 1);
        sSets.forEach((ss) => {
          const ssIdx = Number(ss.index || 1);
          opts.push({
            value: `a:${aIdx}|s:${ssIdx}|p:${Number(curActive.selectedPart || 1)}`,
            label: ss.label || `Part ${ssIdx}`,
            shortLabel: ss.label || `Part ${ssIdx}`,
            selected: ssIdx === selSS,
          });
        });
        return opts;
      }
      if (parts.length > 1) {
        const selP = Number(curActive.selectedPart || 1);
        parts.forEach((p) => {
          const pIdx = Number(p.index || 1);
          opts.push({
            value: `a:${aIdx}|s:${Number(curActive.selectedStatSet || 1)}|p:${pIdx}`,
            label: p.name || p.label || `Part ${pIdx}`,
            shortLabel: p.name || p.label || `Part ${pIdx}`,
            selected: pIdx === selP,
          });
        });
        return opts;
      }
    }

    if (Array.isArray(g?.statSets) && g.statSets.length > 1) {
      const selSS = Number(g.selectedStatSet || 1);
      g.statSets.forEach((ss, idx) => {
        const ssIdx = Number(ss.index || idx + 1);
        opts.push({
          value: `a:1|s:${ssIdx}|p:1`,
          label: ss.label || ss.name || `Part ${ssIdx}`,
          shortLabel: ss.label || ss.name || `Part ${ssIdx}`,
          selected: ssIdx === selSS,
        });
      });
      return opts;
    }

    if (Array.isArray(g?.parts) && g.parts.length > 1) {
      const selP = Number(g.selectedPart || 1);
      g.parts.forEach((p, idx) => {
        const pIdx = Number(p.index || idx + 1);
        opts.push({
          value: `a:1|s:1|p:${pIdx}`,
          label: p.name || p.label || `Part ${pIdx}`,
          shortLabel: p.name || p.label || `Part ${pIdx}`,
          selected: pIdx === selP,
        });
      });
    }
    return opts;
  }

  function resolveSkillLiveStats(g) {
    if (!g) return {};
    const isMain = Boolean(g.isMain);
    const st = isMain ? getBaseStats() : {};
    const pick = (a, b, fb = 0) => {
      if (a != null && Number.isFinite(Number(a))) return Number(a);
      if (b != null && Number.isFinite(Number(b))) return Number(b);
      return fb;
    };

    const hitDps = pick(g.hitDps, st.hitDps);
    const dotDps = pick(g.dotDps, st.dotDps);
    const combinedDps = pick(g.combinedDps ?? g.dps, st.combinedDps, hitDps + dotDps);
    const avgHit = pick(g.avgHit ?? g.averageDamage, st.avgHit ?? st.averageDamage);
    const speed = pick(g.speed, st.speed);
    const critChance = pick(g.critChance, st.critChance);
    const rawCritMulti = pick(g.critMulti ?? g.critMultiplier, st.critMulti ?? st.critMultiplier);
    const critMultiPct = rawCritMulti > 0 ? (rawCritMulti <= 20 ? rawCritMulti * 100 : rawCritMulti) : 0;
    const hitChance = pick(g.hitChance, st.hitChance);
    const repeats = pick(g.repeats ?? g.totalHitsPerUse, st.repeats, 1);

    const poisonDps = pick(g.poisonDps, st.poisonDps);
    const poisonMaxStackDps = pick(g.poisonMaxStackDps, st.poisonMaxStackDps);
    const rawStacks = pick(g.poisonStacksMax ?? g.maxPoisonStacks, st.poisonStacksMax);
    const poisonStacksMax =
      rawStacks > 0
        ? Math.round(rawStacks)
        : poisonMaxStackDps > 0 && poisonDps > 0
          ? Math.max(1, Math.round(poisonMaxStackDps / poisonDps))
          : 0;
    const poisonDuration = pick(g.poisonDuration, st.poisonDuration);
    const poisonChance = pick(g.poisonChance ?? g.poisonChancePerHit, st.poisonChance);

    const bleedDps = pick(g.bleedDps, st.bleedDps);
    const bleedDuration = pick(g.bleedDuration, st.bleedDuration);
    const bleedChance = pick(g.bleedChance ?? g.bleedChancePerHit, st.bleedChance);
    const bleedDamage = pick(g.bleedDamage, st.bleedDamage);
    const igniteDps = pick(g.igniteDps, st.igniteDps);
    const impaleDps = pick(g.impaleDps, st.impaleDps);

    const manaCost = pick(g.manaCost, st.manaCost);
    const manaCostPerSec = pick(
      g.manaPerSec ?? g.manaCostPerSec,
      st.manaPerSec ?? st.manaCostPerSec,
      manaCost > 0 && speed > 0 ? manaCost * speed : 0
    );
    const lifeCost = pick(g.lifeCost, st.lifeCost);
    const spiritCost = pick(g.spiritCost ?? g.spiritReserved ?? g.activeGem?.spiritCost, 0);

    const aoeRadius = pick(g.aoeRadius ?? g.areaOfEffectRadius, st.aoeRadius);
    const duration = pick(g.duration ?? g.skillDuration, st.duration);
    const cooldown = pick(g.cooldown ?? g.skillCooldown, st.cooldown);
    const projectiles = pick(g.projectiles ?? g.projectileCount, st.projectiles);

    return {
      isMinion: Boolean(g.isMinion || (isMain && st.isMinionDps)),
      combinedDps,
      hitDps,
      dotDps,
      avgHit,
      speed,
      critChance,
      critMultiPct,
      hitChance,
      repeats,
      poisonDps,
      poisonMaxStackDps,
      poisonStacksMax,
      poisonDuration,
      poisonChance,
      bleedDps,
      bleedDuration,
      bleedChance,
      bleedDamage,
      igniteDps,
      impaleDps,
      manaCost,
      manaCostPerSec,
      lifeCost,
      spiritCost,
      aoeRadius,
      duration,
      cooldown,
      projectiles,
    };
  }

  function resolvePct(explicitPct, flatDelta, baseVal) {
    if (explicitPct != null && Number.isFinite(Number(explicitPct))) {
      return Number(explicitPct);
    }
    if (flatDelta != null && Number.isFinite(Number(flatDelta)) && Number(baseVal) > 0) {
      return (Number(flatDelta) / Number(baseVal)) * 100;
    }
    return 0;
  }

  function buildStatPctBadges(obj, maxBadges = 6) {
    if (!obj) return [];
    const d = obj.delta || obj;
    const base = getBaseStats();
    const badges = [];

    const pushPct = (pct, label, flatVal = null, unit = "") => {
      if (!Number.isFinite(pct) || Math.abs(pct) < 0.05) return;
      const cls = pct >= 0 ? "pos" : "neg";
      const tip =
        flatVal != null && Math.abs(flatVal) >= 0.5
          ? ` title="${esc(`${label}: ${flatVal > 0 ? "+" : ""}${fmtNum(flatVal)}${unit}`)}"`
          : "";
      badges.push(`<span class="delta-badge ${cls}"${tip}>${fmtPct(pct)} ${esc(label)}</span>`);
    };

    const hitPct = resolvePct(d.hitDpsPct ?? d.hitPct, d.hitDps ?? d.hitDpsDelta, base.hitDps);
    const dotPct = resolvePct(d.dotDpsPct ?? d.dotPct ?? d.poisonMaxPct, d.dotDps ?? d.dotDpsDelta, base.dotDps);
    const dpsPct = resolvePct(d.dpsPct ?? d.combinedDpsPct, d.dps ?? d.dpsDelta, base.combinedDps);
    const ehpPct = resolvePct(d.ehpPct, d.ehp ?? d.ehpDelta, base.ehp);
    const lifePct = resolvePct(d.lifePct, d.life ?? d.lifeDelta, base.life);
    const evaPct = resolvePct(d.evasionPct, d.evasion ?? d.evasionDelta, base.evasion);
    const armPct = resolvePct(d.armourPct, d.armour ?? d.armourDelta, base.armour);
    const esPct = resolvePct(d.esPct ?? d.energyShieldPct, d.es ?? d.esDelta, base.es ?? base.energyShield);

    pushPct(hitPct, "Hit", d.hitDps ?? d.hitDpsDelta);
    pushPct(dotPct, "DoT", d.dotDps ?? d.dotDpsDelta);
    pushPct(dpsPct, "DPS", d.dps ?? d.dpsDelta);
    pushPct(ehpPct, "EHP", d.ehp ?? d.ehpDelta);
    pushPct(lifePct, "Life", d.life ?? d.lifeDelta);
    pushPct(evaPct, "Evasion", d.evasion ?? d.evasionDelta);
    pushPct(armPct, "Armour", d.armour ?? d.armourDelta);
    pushPct(esPct, "ES", d.es ?? d.esDelta);

    const resGain = d.resGain ?? d.resDelta;
    if (resGain != null && Math.abs(Number(resGain)) >= 1) {
      const r = Math.round(Number(resGain));
      badges.push(`<span class="delta-badge ${r >= 0 ? "pos" : "neg"}">${r > 0 ? "+" : ""}${r}% Res</span>`);
    }

    return badges.slice(0, maxBadges);
  }

  function gemImgHtml(name, attrCls) {
    const mono = makeMonogram(name);
    const attrVal = attrCls ? ` attr-${attrCls}` : "";
    return `<img src="${esc(gemIconUrl(name))}" alt="" loading="lazy" data-sv-gem-mono="${esc(mono)}" data-sv-gem-attr="${esc(attrVal)}" />`;
  }

  // ==================== Authentic PoE 2 Floating Gem Tooltip ====================

  function buildPoB2ComparisonHtml(delta, headerText) {
    if (!delta || typeof delta !== "object") return "";
    const hdr = headerText ? `<div class="sv-tt-cmp-hdr">${esc(headerText)}</div>` : "";
    if (Array.isArray(delta.compareLines) && delta.compareLines.length > 0) {
      const better = [];
      const worse = [];
      const neutral = [];
      for (const ln of delta.compareLines) {
        const txt = ln.text || `${ln.label || ""}`;
        if (ln.isBetter) {
          better.push(`<div class="sv-tt-cmp-row sv-tt-cmp-pos"><span class="sv-tt-cmp-arrow">▲</span><span class="sv-tt-cmp-lbl">${esc(txt)}</span></div>`);
        } else if (ln.isWorse) {
          worse.push(`<div class="sv-tt-cmp-row sv-tt-cmp-neg"><span class="sv-tt-cmp-arrow">▼</span><span class="sv-tt-cmp-lbl">${esc(txt)}</span></div>`);
        } else {
          neutral.push(`<div class="sv-tt-cmp-row" style="color:var(--text-muted)"><span class="sv-tt-cmp-arrow">•</span><span class="sv-tt-cmp-lbl">${esc(txt)}</span></div>`);
        }
      }
      return `<div class="sv-tt-cmp">${hdr}${better.join("")}${worse.join("")}${neutral.join("")}</div>`;
    }
    const better = [];
    const worse = [];

    const pushRow = (isGood, label, valStr) => {
      const row = `
        <div class="sv-tt-cmp-row ${isGood ? "sv-tt-cmp-pos" : "sv-tt-cmp-neg"}">
          <span class="sv-tt-cmp-arrow">${isGood ? "▲" : "▼"}</span>
          <span class="sv-tt-cmp-lbl">${esc(label)}</span>
          <span class="sv-tt-cmp-val">${esc(valStr)}</span>
        </div>
      `;
      if (isGood) better.push(row);
      else worse.push(row);
    };

    const pushSigned = (val, pct, label, opts = {}) => {
      const v = Number(val);
      const p = pct != null && Number.isFinite(Number(pct)) ? Number(pct) : null;
      const minAbs = opts.minAbs ?? 0.5;
      const minPct = opts.minPct ?? 0.05;
      if ((!Number.isFinite(v) || Math.abs(v) < minAbs) && (p == null || Math.abs(p) < minPct)) return;
      const numVal = Number.isFinite(v) ? v : 0;
      const signPositive = numVal !== 0 ? numVal > 0 : (p || 0) >= 0;
      const isGood = opts.invert ? !signPositive : signPositive;
      const sign = numVal > 0 ? "+" : "";
      const valTxt = opts.fmt ? opts.fmt(numVal) : `${sign}${fmtCompact(numVal)}${opts.unit || ""}`;
      const pctTxt = p != null && Math.abs(p) >= 0.05 ? ` (${fmtPct(p)})` : "";
      pushRow(isGood, label, `${valTxt}${pctTxt}`);
    };

    // Offence
    pushSigned(delta.avgDamage ?? delta.averageDamage ?? delta.avgHit, delta.avgDamagePct ?? delta.avgHitPct, "Average Damage", { minAbs: 0.5 });
    pushSigned(delta.hitDps, delta.hitDpsPct, "Hit DPS", { minAbs: 0.5 });

    const dotVal = delta.dotDps ?? delta.bleedDps ?? delta.poisonDps;
    const dotPct = delta.dotDpsPct ?? delta.bleedDpsPct ?? delta.poisonDpsPct;
    const dAbs = Math.abs(delta.dotDps || 0);
    let dotLabel = "DoT DPS";
    if (delta.bleedDps && Math.abs(delta.bleedDps) >= dAbs * 0.8) dotLabel = "Bleed / DoT DPS";
    else if (delta.poisonDps && Math.abs(delta.poisonDps) >= dAbs * 0.8) dotLabel = "Poison / DoT DPS";
    else if (delta.igniteDps && Math.abs(delta.igniteDps) >= dAbs * 0.8) dotLabel = "Ignite / DoT DPS";
    pushSigned(dotVal, dotPct, dotLabel, { minAbs: 0.5 });

    const pMaxVal = delta.poisonMaxDps ?? delta.poisonMax;
    const pMaxPct = delta.poisonMaxPct;
    pushSigned(pMaxVal, pMaxPct, "Max-Stack Poison", { minAbs: 0.5 });

    pushSigned(delta.dps, delta.dpsPct, "Combined DPS", { minAbs: 0.5 });

    if (delta.speed != null && (Math.abs(delta.speed) >= 0.01 || Math.abs(delta.speedPct || 0) >= 0.1)) {
      const s = Number(delta.speed);
      pushSigned(s, delta.speedPct, "Attack / Cast Speed", {
        minAbs: 0.01,
        fmt: (x) => `${x > 0 ? "+" : ""}${x.toFixed(2)}/s`,
      });
    }

    // Costs (INVERTED: higher cost is RED worse!)
    if (delta.manaCost != null && Math.abs(Number(delta.manaCost)) >= 0.5) {
      pushSigned(delta.manaCost, delta.manaCostPct, "Mana Cost", {
        invert: true,
        minAbs: 0.5,
        fmt: (x) => `${x > 0 ? "+" : ""}${Math.round(x)}`,
      });
    }
    const mps = delta.manaPerSec ?? delta.manaCostPerSec;
    if (mps != null && Math.abs(Number(mps)) >= 0.2) {
      pushSigned(mps, delta.manaPerSecPct ?? delta.manaCostPerSecPct, "Mana Cost/sec", {
        invert: true,
        minAbs: 0.2,
        fmt: (x) => `${x > 0 ? "+" : ""}${x.toFixed(1)}/s`,
      });
    }

    // Defence & Max Hits
    pushSigned(delta.ehp, delta.ehpPct, "Total EHP", { minAbs: 5 });
    pushSigned(delta.physMaxHit, delta.physMaxHitPct, "Phys Max Hit", { minAbs: 5 });
    pushSigned(delta.fireMaxHit, delta.fireMaxHitPct, "Fire Max Hit", { minAbs: 5 });
    pushSigned(delta.coldMaxHit, delta.coldMaxHitPct, "Cold Max Hit", { minAbs: 5 });
    pushSigned(delta.lightMaxHit ?? delta.lightningMaxHit, delta.lightMaxHitPct ?? delta.lightningMaxHitPct, "Lightning Max Hit", { minAbs: 5 });
    pushSigned(delta.chaosMaxHit, delta.chaosMaxHitPct, "Chaos Max Hit", { minAbs: 5 });

    pushSigned(delta.life, delta.lifePct, "Max Life", { minAbs: 1, fmt: (x) => `${x > 0 ? "+" : ""}${fmtInt(x)}` });
    pushSigned(delta.armour, delta.armourPct, "Armour", { minAbs: 1, fmt: (x) => `${x > 0 ? "+" : ""}${fmtInt(x)}` });
    pushSigned(delta.evasion, delta.evasionPct, "Evasion", { minAbs: 1, fmt: (x) => `${x > 0 ? "+" : ""}${fmtInt(x)}` });
    pushSigned(delta.es, delta.esPct, "Energy Shield", { minAbs: 1, fmt: (x) => `${x > 0 ? "+" : ""}${fmtInt(x)}` });

    if (delta.block != null && Math.abs(Number(delta.block)) >= 0.5) {
      const b = Number(delta.block);
      pushRow(b >= 0, "Block Chance", `${b > 0 ? "+" : ""}${b.toFixed(1)}%`);
    }

    // Resistances
    const resList = [
      ["Fire Resistance", delta.fireRes],
      ["Cold Resistance", delta.coldRes],
      ["Lightning Resistance", delta.lightningRes ?? delta.lightRes],
      ["Chaos Resistance", delta.chaosRes],
    ];
    let anyRes = false;
    for (const [lbl, val] of resList) {
      if (val != null && Math.abs(Number(val)) >= 1) {
        anyRes = true;
        const r = Math.round(Number(val));
        pushRow(r >= 0, lbl, `${r > 0 ? "+" : ""}${r}%`);
      }
    }
    if (!anyRes && delta.resGain != null && Math.abs(Number(delta.resGain)) >= 1) {
      const r = Math.round(Number(delta.resGain));
      pushRow(r >= 0, "Total Resistances", `${r > 0 ? "+" : ""}${r}%`);
    }

    // Spirit
    const sp = delta.spiritGain ?? delta.spirit;
    if (sp != null && Math.abs(Number(sp)) >= 1) {
      const v = Math.round(Number(sp));
      pushRow(v >= 0, "Unreserved Spirit", `${v > 0 ? "+" : ""}${v}`);
    }

    if (!better.length && !worse.length) {
      return `<div class="sv-tt-cmp">${hdr}<div class="sv-tt-cmp-none">No direct DPS or EHP change (utility / conditional effect)</div></div>`;
    }
    return `<div class="sv-tt-cmp">${hdr}${better.join("")}${worse.join("")}</div>`;
  }

  function showGemTooltip(spec, ev) {
    const el = ensureTooltipEl();
    if (!spec) {
      hideGemTooltip();
      return;
    }

    const attrCls = spec.attrCls || "neutral";
    const tags = Array.isArray(spec.tags) ? spec.tags.filter(Boolean) : [];
    const props = [];
    if (spec.level != null && Number(spec.level) > 0) {
      props.push(`<span>Level: <b>${Math.round(Number(spec.level))}</b></span>`);
    }
    if (spec.quality != null && Number(spec.quality) > 0) {
      props.push(`<span>Quality: <b class="blue">+${Math.round(Number(spec.quality))}%</b></span>`);
    }
    if (spec.costMultiplier != null && Number(spec.costMultiplier) > 0 && Number(spec.costMultiplier) !== 100) {
      props.push(`<span>Cost Multiplier: <b>${Math.round(Number(spec.costMultiplier))}%</b></span>`);
    }
    if (spec.manaCost != null && Number(spec.manaCost) > 0) {
      props.push(`<span>Mana Cost: <b class="blue">${Math.round(Number(spec.manaCost))}</b></span>`);
    }
    if (spec.spiritCost != null && Number(spec.spiritCost) > 0) {
      props.push(`<span>Spirit: <b class="spirit">${Math.round(Number(spec.spiritCost))}</b></span>`);
    }
    if (spec.reqLevel != null && Number(spec.reqLevel) > 1) {
      props.push(`<span>Req Lv: <b>${Math.round(Number(spec.reqLevel))}</b></span>`);
    }
    if (spec.weaponRequirements) {
      props.push(`<span>Requires: <b>${esc(spec.weaponRequirements)}</b></span>`);
    }

    const statLines = Array.isArray(spec.statLines) ? spec.statLines.filter(Boolean) : [];
    const desc = spec.description || spec.reason || "";

    let liveHtml = "";
    if (spec.liveStats) {
      const ls = spec.liveStats;
      const rows = [];
      if (ls.combinedDps > 0.5) rows.push([ls.isMinion ? "Minion DPS" : "Combined DPS", fmtCompact(ls.combinedDps)]);
      if (ls.hitDps > 0.5) rows.push(["Hit DPS", fmtCompact(ls.hitDps)]);
      if (ls.poisonMaxStackDps > 0.5) {
        rows.push(["Max Poison", `${fmtCompact(ls.poisonMaxStackDps)}${ls.poisonStacksMax > 1 ? ` (${ls.poisonStacksMax}×)` : ""}`]);
      } else if (ls.dotDps > 0.5) {
        rows.push(["DoT DPS", fmtCompact(ls.dotDps)]);
      }
      if (ls.avgHit > 0.5) rows.push(["Avg Hit", fmtCompact(ls.avgHit)]);
      if (ls.speed > 0) rows.push(["Speed", `${ls.speed.toFixed(2)}/s`]);
      if (ls.critChance > 0) {
        rows.push(["Crit", `${ls.critChance.toFixed(1)}%${ls.critMultiPct > 0 ? ` × ${Math.round(ls.critMultiPct)}%` : ""}`]);
      }
      if (ls.hitChance > 0 && ls.hitChance < 100.5) rows.push(["Hit Chance", `${Math.round(ls.hitChance)}%`]);
      if (ls.manaCost > 0) rows.push(["Mana Cost", `${Math.round(ls.manaCost)}`]);
      if (rows.length) {
        liveHtml = `
          <div class="sv-tt-sep"></div>
          <div class="sv-tt-live-grid">
            ${rows.slice(0, 8).map(([l, v]) => `<div class="sv-tt-live-row"><span>${esc(l)}</span><b>${esc(v)}</b></div>`).join("")}
          </div>
        `;
      }
    }

    const cmpHtml = spec.delta ? buildPoB2ComparisonHtml(spec.delta, spec.compareHeader) : "";

    let gemPriceHtml = "";
    const pricing = B()?.pricing;
    if (pricing && spec.name) {
      const exactGem = pricing.lookupBundle?.(spec.name);
      const isSupportGem = Boolean(spec.isSupport || /support/i.test(String(spec.typeLabel || "")));
      if (exactGem && exactGem.exaltedValue > 0) {
        gemPriceHtml = `<div class="sv-tt-price"><span class="lbl">💰 Avg Cost (poe.ninja)</span><span class="val">${esc(pricing.fmtCost(exactGem.exaltedValue))}</span></div>`;
      } else if (isSupportGem) {
        const romanMap = { I: 1, II: 2, III: 3, IV: 4, V: 5 };
        const rMatch = String(spec.name || "").trim().match(/\s+(I|II|III|IV|V)$/);
        const tier = rMatch ? romanMap[rMatch[1]] : Math.max(1, Math.min(5, Number(spec.tier || 3)));
        const uncutSup = pricing.lookupUncutGem?.("support", tier);
        if (uncutSup && uncutSup.exaltedValue > 0) {
          gemPriceHtml = `<div class="sv-tt-price"><span class="lbl">💰 Uncut Support (Tier ${uncutSup.matchedLevel})</span><span class="val">${esc(pricing.fmtCost(uncutSup.exaltedValue))}</span></div>`;
        }
      } else {
        const isSp = /spirit|persistent/i.test(String(spec.typeLabel || "") + " " + tags.join(" "));
        const uncut = pricing.lookupUncutGem?.(isSp ? "spirit" : "skill", spec.level || 1);
        if (uncut && uncut.exaltedValue > 0) {
          gemPriceHtml = `<div class="sv-tt-price"><span class="lbl">💰 Uncut ${isSp ? "Spirit" : "Skill"} (Lv ${uncut.matchedLevel})</span><span class="val">${esc(pricing.fmtCost(uncut.exaltedValue))}</span></div>`;
        }
      }
    }

    el.innerHTML = `
      <div class="sv-tt-hdr attr-${esc(attrCls)}">
        <div class="sv-tt-name">${spec.isBeta ? "[Beta] " : ""}${esc(spec.name || "Skill Gem")}</div>
        <div class="sv-tt-type">${esc(spec.typeLabel || "SKILL GEM")}</div>
      </div>
      <div class="sv-tt-body">
        ${tags.length ? `<div class="sv-tt-tags">${esc(tags.join(", "))}</div>` : ""}
        ${props.length ? `<div class="sv-tt-props">${props.join("")}</div>` : ""}
        ${desc || statLines.length ? `<div class="sv-tt-sep"></div>` : ""}
        ${desc ? `<div class="sv-tt-desc">${esc(desc)}</div>` : ""}
        ${statLines.map((ln) => `<div class="sv-tt-statline">${esc(ln)}</div>`).join("")}
        ${liveHtml}
      </div>
      ${gemPriceHtml}
      ${cmpHtml}
      ${spec.footHint ? `<div class="sv-tt-foot-hint">${esc(spec.footHint)}</div>` : ""}
    `;

    el.classList.remove("hidden");
    positionGemTooltip(ev);

    if (spec.delta && B().previewDeltaOnSheet) {
      B().previewDeltaOnSheet(spec.delta);
    } else if (B().clearSheetPreview) {
      B().clearSheetPreview();
    }
  }

  function positionGemTooltip(ev) {
    const el = sv.tooltipEl;
    if (!el || el.classList.contains("hidden") || !ev) return;
    const pad = 16;
    const tw = el.offsetWidth || 368;
    const th = el.offsetHeight || 220;
    let x = ev.clientX + pad;
    let y = ev.clientY + pad;
    if (x + tw > window.innerWidth - 10) x = Math.max(8, ev.clientX - tw - pad);
    if (y + th > window.innerHeight - 10) y = Math.max(8, window.innerHeight - th - 10);
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
  }

  function hideGemTooltip() {
    sv._hoverKey = null;
    if (sv.tooltipEl) sv.tooltipEl.classList.add("hidden");
    if (B().clearSheetPreview) B().clearSheetPreview();
  }

  // ==================== Left Column: PoE 2 Skill Gem Board ====================

  function renderSkillRow(g, isWeapon) {
    const idx = getGroupIdx(g);
    const activeGem = getActiveGem(g);
    const name = activeGem?.name || g.activeSkillName || g.label || g.name || `Skill ${idx}`;
    const noteTag = (g.label && activeGem?.name && g.label.trim().toLowerCase() !== activeGem.name.trim().toLowerCase()) ? g.label.trim() : "";
    const iconName = activeGem?.name || g.activeSkillName || name;
    const selected = sv.selectedGroupIdx === idx;
    const enabled = g.enabled !== false;
    const fullDps = Boolean(g.includeInFullDPS || g.fullDps);
    const spiritSkill = isSpiritSkill(g);
    const attrCls = getGemAttrClass(g);
    const lvl = Number(activeGem?.level ?? g.level ?? 1);
    const wsLbl = getWeaponSetLabel(g);
    const ls = resolveSkillLiveStats(g);

    const partOpts = getPartOptions(g);
    const selPart = partOpts.length > 1 ? partOpts.find((o) => o.selected) || partOpts[0] : null;

    let badgesHtml = "";
    if (isWeapon) {
      const slotLbl = g.sourceLabel || g.sourceSlot || g.slot || (g.isTreeSkill ? "Passive Tree" : "Weapon");
      const itemLbl = g.sourceItemName || g.itemName || "";
      const txt = itemLbl && !String(slotLbl).includes(itemLbl) ? `${slotLbl} · ${itemLbl}` : slotLbl;
      badgesHtml += `<span class="sv-badge-src" title="${esc(txt)}">${esc(txt)}</span>`;
    }
    if (ls.spiritCost > 0) {
      badgesHtml += `<span class="sv-badge-spirit">${Math.round(ls.spiritCost)} Sp</span>`;
    } else if (ls.manaCost > 0) {
      badgesHtml += `<span class="sv-badge-mana">${Math.round(ls.manaCost)} Mn</span>`;
    }
    if (selPart) {
      badgesHtml += `<span class="sv-badge-part" title="Active Part / StatSet: ${esc(selPart.label)}">${esc(selPart.shortLabel || selPart.label)}</span>`;
    }
    if (noteTag) {
      badgesHtml += `<span class="sv-badge-src" title="${esc(noteTag)}">${esc(noteTag)}</span>`;
    }

    // 5 Linked Support Sockets + Gold Link Bar Width
    const supportsMap = getNormalizedSupports(g);
    let maxFilledSock = 0;
    for (let i = 1; i <= 5; i++) {
      if (supportsMap[i]) maxFilledSock = i;
    }
    // 5 equal columns: socket centers sit at 10%, 30%, 50%, 70%, 90%
    const goldFillPct = maxFilledSock >= 2 ? (maxFilledSock - 1) * 20 : 0;

    const socketsHtml = [1, 2, 3, 4, 5]
      .map((si) => {
        const sup = supportsMap[si];
        const isTarget = selected && sv.selectedSocketIdx === si;
        const supAttr = sup ? getGemAttrClass(sup) : "";
        const label = sup ? shortGemLabel(sup.name) : `#${si}`;
        return `
          <div class="sv-sup-sock ${sup ? `filled attr-${esc(supAttr)}` : ""} ${isTarget ? "target" : ""}"
               data-sv-group="${idx}"
               data-sv-socket="${si}"
               data-sv-gem-idx="${sup?.gemIdx || ""}"
               data-sv-tt-kind="${sup ? "socket" : ""}"
               draggable="${sup ? "true" : "false"}">
            <div class="sv-sock-orb">
              ${sup ? gemImgHtml(sup.name, supAttr) : si}
            </div>
            <div class="sv-sock-lbl">${esc(label)}</div>
            ${sup ? `<button class="sv-sock-remove" data-sv-rm-sup="${idx}:${si}" data-sv-rm-gem="${sup.gemIdx || ""}" title="Unsocket Support">✕</button>` : ""}
          </div>
        `;
      })
      .join("");

    // Right DPS column
    let dpsHtml = "";
    if (ls.combinedDps > 0.5 || ls.hitDps > 0.5 || ls.dotDps > 0.5) {
      const suffix = ls.isMinion ? " MinDPS" : " DPS";
      let secondLine = "";
      if (ls.poisonMaxStackDps > 0.5) {
        const stk = ls.poisonStacksMax > 1 ? ` (${ls.poisonStacksMax}×)` : "";
        secondLine = `<div class="sv-dps-secondary poison">Max Psn: ${fmtCompact(ls.poisonMaxStackDps)}${stk}</div>`;
      } else if (ls.bleedDps > 0.5) {
        secondLine = `<div class="sv-dps-secondary bleed">Bleed: ${fmtCompact(ls.bleedDps)}</div>`;
      } else if (ls.igniteDps > 0.5) {
        secondLine = `<div class="sv-dps-secondary ignite">Ignite: ${fmtCompact(ls.igniteDps)}</div>`;
      } else if (ls.hitDps > 0.5 && ls.dotDps > 0.5) {
        secondLine = `<div class="sv-dps-secondary hit">Hit ${fmtCompact(ls.hitDps)} · DoT ${fmtCompact(ls.dotDps)}</div>`;
      } else if (ls.avgHit > 0.5) {
        secondLine = `<div class="sv-dps-secondary hit">Avg ${fmtCompact(ls.avgHit)}${ls.critChance > 0 ? ` · ${ls.critChance.toFixed(1)}%c` : ""}</div>`;
      }

      const thirdBits = [];
      if (ls.speed > 0) thirdBits.push(`${ls.speed.toFixed(2)}/s`);
      if (ls.hitChance > 0) thirdBits.push(`${Math.round(ls.hitChance)}% Hit`);

      dpsHtml = `
        <div class="sv-dps-primary">${fmtCompact(ls.combinedDps)}${suffix}</div>
        ${secondLine}
        ${thirdBits.length ? `<div class="sv-dps-tertiary">${thirdBits.join(" · ")}</div>` : ""}
      `;
    } else if (spiritSkill || ls.spiritCost > 0) {
      dpsHtml = `
        <div class="sv-dps-primary spirit">Spirit Buff</div>
        <div class="sv-dps-secondary ${enabled ? "active-on" : "active-off"}">${enabled ? "● Active" : "○ Disabled"}</div>
        ${ls.spiritCost > 0 ? `<div class="sv-dps-tertiary">${Math.round(ls.spiritCost)} Spirit</div>` : ""}
      `;
    } else {
      dpsHtml = `
        <div class="sv-dps-primary util">Utility / Buff</div>
        <div class="sv-dps-secondary ${enabled ? "active-on" : "active-off"}">${enabled ? "● Active" : "○ Disabled"}</div>
      `;
    }

    return `
      <div class="sv-skill-row ${selected ? "selected" : ""} ${g.isMain ? "is-main" : ""} ${isWeapon ? "is-weapon" : ""} ${!enabled ? "is-disabled" : ""}"
           data-sv-select-group="${idx}">
        <div class="sv-row-ident" data-sv-tt-kind="active" data-sv-group="${idx}">
          <div class="sv-gem-icon-frame attr-${esc(attrCls)} ${g.isMain ? "is-main" : ""}">
            ${gemImgHtml(iconName, attrCls)}
            <span class="sv-gem-lvl-tag">${lvl}</span>
          </div>
          <div class="sv-row-meta">
            <div class="sv-row-name-line">
              <span class="sv-row-name" title="${esc(name)}">${g.isMain ? "★ " : ""}${esc(name)}</span>
            </div>
            ${badgesHtml ? `<div class="sv-row-badges">${badgesHtml}</div>` : ""}
            <div class="sv-micro-bar">
              <button class="sv-mpill ${enabled ? "on" : "off"}" data-sv-enable="${idx}" title="Enable or disable skill">${enabled ? "ON" : "OFF"}</button>
              <button class="sv-mpill ${g.isMain ? "main-on" : ""}" data-sv-main="${idx}" title="Set as Main Skill">${g.isMain ? "★ Main" : "Main"}</button>
              <button class="sv-mpill ${fullDps ? "full-on" : ""}" data-sv-fulldps="${idx}" title="Include in Full DPS">Full</button>
              ${
                g.weaponSetLocked
                  ? `<button class="sv-mpill wset locked" disabled title="Locked to weapon slot">${esc(wsLbl)}</button>`
                  : `<button class="sv-mpill wset" data-sv-wset="${idx}" title="Cycle Weapon Set (Both / Set I / Set II)">${esc(wsLbl)}</button>`
              }
              ${!isWeapon ? `<button class="sv-mpill del" data-sv-del="${idx}" title="Delete Skill">✕</button>` : ""}
            </div>
          </div>
        </div>

        <div class="sv-link-chain">
          <div class="sv-link-track"></div>
          ${goldFillPct > 0 ? `<div class="sv-link-gold-fill" style="width:${goldFillPct}%"></div>` : ""}
          ${socketsHtml}
        </div>

        <div class="sv-row-dps" data-sv-tt-kind="active" data-sv-group="${idx}">
          ${dpsHtml}
        </div>
      </div>
    `;
  }

  function renderBoard() {
    const boardEl = sv.rootEl?.querySelector("#svSkillBoard");
    if (!boardEl) return;

    const prevScroll = boardEl.scrollTop;
    const groups = getGroups();

    // Update top Spirit Meter
    const stats = getBaseStats();
    const spiritTotal = Math.round(Number(stats.spirit || 0));
    const spiritUnres = Math.round(Number(stats.spiritUnreserved ?? spiritTotal));
    const spiritUsed = Math.max(0, spiritTotal - spiritUnres);
    const spiritDeficit = spiritUnres < 0;

    const meterEl = sv.rootEl.querySelector("#svSpiritMeter");
    if (meterEl) {
      meterEl.classList.toggle("deficit", spiritDeficit);
      meterEl.title = `Spirit Reserved: ${spiritUsed} / ${spiritTotal} (${spiritUnres} unreserved) · Click for reservation breakdown`;
      meterEl.innerHTML = `<span class="sv-spirit-orb-dot"></span><span>Spirit ${spiritUsed} / ${spiritTotal} ▾</span>`;
    }

    // Combo Full DPS Summary Strip
    const comboEl = sv.rootEl.querySelector("#svComboFullDpsBar");
    if (comboEl) {
      const dmgGroups = groups.filter((g) => {
        const ls = resolveSkillLiveStats(g);
        return ls.combinedDps > 0.5 || ls.hitDps > 0.5 || ls.dotDps > 0.5 || Boolean(g.includeInFullDPS || g.fullDps);
      });
      const fullDpsVal = Number(stats.fullDps || 0);
      const includedCount = dmgGroups.filter((g) => Boolean(g.includeInFullDPS || g.fullDps) && g.enabled !== false).length;
      if (dmgGroups.length > 0) {
        comboEl.classList.remove("hidden");
        comboEl.innerHTML = `
          <div class="sv-combo-total" title="Combined Full DPS across all skills toggled into Full DPS">
            <span class="sv-combo-lbl">Combo Full DPS (${includedCount})</span>
            <span class="sv-combo-val">${fullDpsVal > 0 ? fmtCompact(fullDpsVal) : "—"}</span>
          </div>
          <div class="sv-combo-chips">
            ${dmgGroups.slice(0, 8).map((g) => {
              const gIdx = getGroupIdx(g);
              const ag = getActiveGem(g);
              const nm = ag?.name || g.activeSkillName || g.label || g.name || `Skill ${gIdx}`;
              const ls = resolveSkillLiveStats(g);
              const on = Boolean(g.includeInFullDPS || g.fullDps);
              return `
                <button type="button" class="sv-combo-chip ${on ? "active" : ""}" data-sv-fulldps="${gIdx}" title="${on ? "Remove from" : "Include in"} Combo Full DPS">
                  <span>${on ? "✓" : "+"} ${esc(nm)}</span>
                  ${ls.combinedDps > 0.5 ? `<span class="sv-cc-dps">${fmtCompact(ls.combinedDps)}</span>` : ""}
                </button>
              `;
            }).join("")}
          </div>
        `;
      } else {
        comboEl.classList.add("hidden");
      }
    }

    // Refresh Spirit popover if currently open
    refreshSpiritPopover();

    if (!groups.length) {
      boardEl.innerHTML = `<div class="sv-empty-note">No skills loaded yet. Click <b>+ Cut New Skill</b> above to add an Active or Spirit skill gem.</div>`;
      return;
    }

    if (!groups.some((g) => getGroupIdx(g) === sv.selectedGroupIdx)) {
      const mainG = groups.find((g) => g.isMain) || groups[0];
      sv.selectedGroupIdx = getGroupIdx(mainG);
      sv.selectedSocketIdx = findFirstEmptySocket(mainG);
    }

    const q = (sv.boardSearch || "").trim().toLowerCase();
    const matchesBoard = (g) => {
      if (!q) return true;
      const ag = getActiveGem(g);
      const sups = Object.values(getNormalizedSupports(g));
      const hay = [
        g.label,
        g.name,
        g.activeSkillName,
        g.source,
        g.slot,
        ag?.name,
        ...(ag?.tags || []),
        ...sups.map((s) => s.name),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return q.split(/\s+/).every((tok) => hay.includes(tok));
    };

    const filteredGroups = groups.filter(matchesBoard);
    const weaponGroups = filteredGroups.filter((g) => isWeaponOrItemGroup(g));
    const activeGroups = filteredGroups.filter((g) => !isWeaponOrItemGroup(g));

    boardEl.innerHTML = `
      <section class="sv-section">
        <div class="sv-section-hdr weapon">
          <div class="sv-section-title-wrap">
            <span class="sv-section-title">Weapon &amp; Item-Granted Skills</span>
            <span class="tab-count">${weaponGroups.length}</span>
          </div>
          <span class="sv-section-sub">Granted by equipped gear &amp; tree · 5 Linked Support Sockets</span>
        </div>
        ${
          weaponGroups.length
            ? weaponGroups.map((g) => renderSkillRow(g, true)).join("")
            : `<div class="sv-empty-note">${q ? "No weapon or item skills match your search." : "No weapon or item-granted skills on currently equipped gear."}</div>`
        }
      </section>

      <section class="sv-section">
        <div class="sv-section-hdr">
          <div class="sv-section-title-wrap">
            <span class="sv-section-title">Active &amp; Spirit Skill Gems</span>
            <span class="tab-count">${activeGroups.length}</span>
          </div>
          <span class="sv-section-sub">Click socket to target · Drag to slot/swap · Right-click to unsocket</span>
        </div>
        ${
          activeGroups.length
            ? activeGroups.map((g) => renderSkillRow(g, false)).join("")
            : `<div class="sv-empty-note">${q ? "No active or spirit skills match your search." : "No Active or Spirit Skill Gems cut yet. Click <b>+ Cut New Skill</b> to add one."}</div>`
        }
      </section>
    `;

    boardEl.scrollTop = prevScroll;
  }

  // ==================== Right Top: Selected Skill Inspector Card ====================

  function renderInspector() {
    const el = sv.rootEl?.querySelector("#svSkillInspector");
    if (!el) return;
    const g = getSelectedGroup();
    if (!g) {
      el.innerHTML = `<div class="sv-empty-note" style="margin:12px">Select a skill row on the left to inspect its live PoB2 stats.</div>`;
      return;
    }

    const idx = getGroupIdx(g);
    const isWeapon = isWeaponOrItemGroup(g);
    const activeGem = getActiveGem(g);
    const name = activeGem?.name || g.activeSkillName || g.label || g.name || `Skill ${idx}`;
    const noteTag = (g.label && activeGem?.name && g.label.trim().toLowerCase() !== activeGem.name.trim().toLowerCase()) ? g.label.trim() : "";
    const iconName = activeGem?.name || g.activeSkillName || name;
    const attrCls = getGemAttrClass(g);
    const enabled = g.enabled !== false;
    const fullDps = Boolean(g.includeInFullDPS || g.fullDps);
    const wsLbl = getWeaponSetLabel(g);
    const lvl = Number(activeGem?.level ?? g.level ?? 1);
    const qual = Number(activeGem?.quality ?? g.quality ?? 0);
    const activeGemIdx = activeGem?.gemIdx || 1;
    const isBeta = Boolean(activeGem?.isBeta || g.isBeta);

    const supportsMap = getNormalizedSupports(g);
    const linkedCount = Object.keys(supportsMap).length;
    const pipsHtml = [1, 2, 3, 4, 5]
      .map((i) => {
        const s = supportsMap[i];
        return `<span class="sv-link-pip ${s ? `filled attr-${esc(getGemAttrClass(s))}` : ""}" title="${s ? esc(s.name) : `Socket #${i} (Empty)`}"></span>`;
      })
      .join("");

    const tags = activeGem?.tags || g.tags || [];
    const tagLine = tags.length
      ? tags.map((t) => String(t).replace(/^\w/, (c) => c.toUpperCase())).join(", ")
      : g.source || "Skill Gem";

    const partOpts = getPartOptions(g);
    const partSelectHtml =
      partOpts.length > 1
        ? `<select class="poe-select sm sv-insp-part-select" data-sv-part="${idx}" title="Select Skill Part / StatSet">
            ${partOpts.map((o) => `<option value="${esc(o.value)}" ${o.selected ? "selected" : ""}>${esc(o.label)}</option>`).join("")}
           </select>`
        : `<span class="sv-badge-part" style="margin-left:auto">${esc(partOpts[0]?.label || "Single Part")}</span>`;

    const lvlQualHtml = isWeapon
      ? `<span class="sv-stepper" title="Granted by item/weapon"><span class="sv-stepper-lbl">Lv</span><span class="sv-stepper-val">${lvl}</span>${qual > 0 ? `<span class="sv-stepper-lbl">Q</span><span class="sv-stepper-val qual">${qual}%</span>` : ""}</span>`
      : `
        <span class="sv-stepper" title="Adjust Skill Gem Level">
          <span class="sv-stepper-lbl">Lv</span>
          <button class="sv-stepper-btn" data-sv-lvl="${idx}:${activeGemIdx}:${lvl - 1}">−</button>
          <span class="sv-stepper-val">${lvl}</span>
          <button class="sv-stepper-btn" data-sv-lvl="${idx}:${activeGemIdx}:${lvl + 1}">+</button>
        </span>
        <span class="sv-stepper" title="Adjust Skill Gem Quality">
          <span class="sv-stepper-lbl">Qual</span>
          <button class="sv-stepper-btn" data-sv-qual="${idx}:${activeGemIdx}:${qual - 5}">−</button>
          <span class="sv-stepper-val qual">${qual}%</span>
          <button class="sv-stepper-btn" data-sv-qual="${idx}:${activeGemIdx}:${qual + 5}">+</button>
        </span>
      `;

    // Build Live 2-Column Stat Cells (only non-zero / relevant rows!)
    const ls = resolveSkillLiveStats(g);
    const cells = [];
    const addCell = (label, value, cls = "") => {
      cells.push(
        `<div class="sv-calc-cell"><span class="sv-calc-lbl">${esc(label)}</span><span class="sv-calc-val ${cls}">${esc(value)}</span></div>`
      );
    };

    const hasDmg = ls.combinedDps > 0.5 || ls.hitDps > 0.5 || ls.dotDps > 0.5 || ls.avgHit > 0.5;
    if (hasDmg) {
      addCell(ls.isMinion ? "Minion DPS" : "Combined DPS", fmtCompact(ls.combinedDps), "gold");
      if (ls.hitDps > 0.5) addCell("Hit DPS", fmtCompact(ls.hitDps));
      if (ls.avgHit > 0.5) addCell("Avg Hit / Damage", fmtCompact(ls.avgHit));
      if (ls.speed > 0) addCell("Attack / Cast Rate", `${ls.speed.toFixed(2)}/s`);
      if (ls.critChance > 0) {
        const cm = ls.critMultiPct > 0 ? ` × ${Math.round(ls.critMultiPct)}%` : "";
        addCell("Crit Chance × Multi", `${ls.critChance.toFixed(1)}%${cm}`);
      }
      if (ls.hitChance > 0) addCell("Hit Chance", `${Math.round(ls.hitChance)}%`);
      if (ls.repeats > 1.01) addCell("Repeats / Hits", `${Number(ls.repeats).toFixed(ls.repeats % 1 ? 1 : 0)}×`);
    }

    // Ailments / DoTs (only if > 0)
    if (ls.poisonMaxStackDps > 0.5) {
      const stk = ls.poisonStacksMax > 0 ? ` (${ls.poisonStacksMax}×)` : "";
      addCell("Max-Stack Poison", `${fmtCompact(ls.poisonMaxStackDps)}${stk}`, "poison");
    }
    if (ls.poisonDps > 0.5) addCell("Poison DPS", fmtCompact(ls.poisonDps), "poison");
    if (ls.poisonDuration > 0.05) addCell("Poison Duration", `${ls.poisonDuration.toFixed(2)}s`, "poison");
    if (ls.poisonChance > 0.5) addCell("Poison Chance", `${Math.round(ls.poisonChance)}%`, "poison");
    if (ls.bleedDps > 0.5) {
      addCell("Bleed DPS", fmtCompact(ls.bleedDps), "bleed");
      const bDur = Number(ls.bleedDuration || 0);
      const bCh = Math.round(Number(ls.bleedChance || 0));
      if (bDur > 0 || bCh > 0) addCell("Bleed Dur / Chance", `${bDur > 0 ? `${bDur.toFixed(2)}s` : "—"}${bCh > 0 ? ` · ${bCh}%` : ""}`, "bleed");
      const bDmg = Number(ls.bleedDamage || 0);
      if (bDmg > 0.5) addCell("Total Dmg / Bleed", fmtCompact(bDmg), "bleed");
    }
    if (ls.igniteDps > 0.5) addCell("Ignite DPS", fmtCompact(ls.igniteDps), "ignite");
    if (ls.impaleDps > 0.5) addCell("Impale DPS", fmtCompact(ls.impaleDps));

    // Costs & Skill Geometry
    if (ls.manaCost > 0.5) {
      const mps = ls.manaCostPerSec > 0.5 ? ` (${ls.manaCostPerSec.toFixed(1)}/s)` : "";
      addCell("Mana Cost", `${Math.round(ls.manaCost)}${mps}`, "mana");
    }
    if (ls.lifeCost > 0.5) addCell("Life Cost", `${Math.round(ls.lifeCost)}`, "life");
    if (ls.spiritCost > 0.5) addCell("Spirit Cost", `${Math.round(ls.spiritCost)} Sp`, "spirit");
    if (ls.aoeRadius > 0.05) addCell("AoE Radius", `${ls.aoeRadius.toFixed(1)}m`);
    if (ls.duration > 0.05) addCell("Duration", `${ls.duration.toFixed(2)}s`);
    if (ls.cooldown > 0.05) addCell("Cooldown", `${ls.cooldown.toFixed(2)}s`);
    if (ls.projectiles > 1) addCell("Projectiles", `${Math.round(ls.projectiles)}`);

    if (!cells.length) {
      addCell("Status", enabled ? "Active Buff / Utility" : "Disabled", enabled ? "spirit" : "");
      addCell("Linked Supports", `${linkedCount} / 5`);
    }

    // Collapsible Skill Gem Stats (if activeGem.statLines or description present)
    const statLines = activeGem?.statLines || g.statLines || [];
    const desc = activeGem?.description || g.description || "";
    const hasGemStats = Boolean(desc || (Array.isArray(statLines) && statLines.length > 0));
    const gemStatsHtml = hasGemStats
      ? `
        <div class="sv-gem-stats-wrap">
          <button class="sv-gem-stats-toggle" id="svBtnToggleGemStats">
            <span>${sv.gemStatsExpanded ? "▾" : "▸"} Skill Gem Stats${statLines.length ? ` (${statLines.length})` : ""}</span>
            <span style="font-size:10px;color:#7f7a70">${sv.gemStatsExpanded ? "Hide" : "Expand"}</span>
          </button>
          ${
            sv.gemStatsExpanded
              ? `<div class="sv-gem-stats-body">
                  ${desc ? `<div class="sv-gem-stat-desc">${esc(desc)}</div>` : ""}
                  ${statLines.map((ln) => `<div class="sv-gem-stat-line">${esc(ln)}</div>`).join("")}
                </div>`
              : ""
          }
        </div>
      `
      : "";

    el.innerHTML = `
      <div class="sv-insp-scroll">
        <div class="sv-insp-banner attr-${esc(attrCls)}" data-sv-tt-kind="active" data-sv-group="${idx}">
          <div class="sv-insp-art">${gemImgHtml(iconName, attrCls)}</div>
          <div class="sv-insp-head-text">
            <div class="sv-insp-title-row">
              <span class="sv-insp-title">${g.isMain ? "★ " : ""}${esc(name)}</span>
              ${isBeta ? `<span class="sv-badge-src" style="color:#ccc;border-color:#666">Beta</span>` : ""}
              ${isWeapon ? `<span class="sv-badge-src">${esc(g.source || g.slot || "Item Skill")}</span>` : ""}
            </div>
            <div class="sv-insp-tags" title="${esc(tagLine)}">${esc(tagLine)}</div>
            <div class="sv-insp-links-row">
              <span>Linked Supports: <b>${linkedCount} / 5</b></span>
              <span class="sv-link-pips">${pipsHtml}</span>
            </div>
          </div>
        </div>

        <div class="sv-insp-controls">
          <div class="sv-insp-ctrl-row">
            ${lvlQualHtml}
            ${partSelectHtml}
          </div>
          <div class="sv-insp-toggles ${isWeapon ? "no-del" : ""}">
            <button class="sv-itog ${g.isMain ? "main-on" : ""}" data-sv-main="${idx}">${g.isMain ? "★ Main Skill" : "Set Main"}</button>
            <button class="sv-itog ${enabled ? "en-on" : "en-off"}" data-sv-enable="${idx}">${enabled ? "✓ Enabled" : "○ Disabled"}</button>
            <button class="sv-itog ${fullDps ? "full-on" : ""}" data-sv-fulldps="${idx}">${fullDps ? "★ Full DPS" : "Full DPS"}</button>
            ${
              g.weaponSetLocked
                ? `<button class="sv-itog wset locked" disabled title="Locked to weapon slot">Wpn: ${esc(wsLbl)}</button>`
                : `<button class="sv-itog wset" data-sv-wset="${idx}" title="Cycle Weapon Set">Wpn: ${esc(wsLbl)}</button>`
            }
            ${!isWeapon ? `<button class="sv-itog del" data-sv-del="${idx}" title="Delete Skill Group">✕ Delete</button>` : ""}
          </div>
        </div>

        <div class="sv-calc-box">
          <div class="sv-calc-hdr">Live Calculation with Equipped Gear &amp; Tree</div>
          <div class="sv-calc-grid">${cells.join("")}</div>
        </div>

        ${gemStatsHtml}
      </div>
    `;
  }

  // ==================== Right Bottom: Support Cutter & Suggested Skills ====================

  function getFilteredSuggestedSkills() {
    const q = (sv.suggestedSearch || "").trim().toLowerCase();
    return (sv.suggestedSkills || []).filter((g) => {
      if (!sv.showBeta && g.isBeta) return false;
      const spirit = isSpiritSkill(g);
      if (sv.suggestedFilter === "spirit" && !spirit) return false;
      if (sv.suggestedFilter === "active" && spirit) return false;
      if (q) {
        const hay = `${g.name || ""} ${(g.tags || []).join(" ")} ${g.description || ""} ${g.reason || ""}`.toLowerCase();
        return q.split(/\s+/).every((tok) => hay.includes(tok));
      }
      return true;
    });
  }

  function renderCutterTabsAndToolbars() {
    if (!sv.rootEl) return;

    const supTabBtn = sv.rootEl.querySelector('[data-sv-mode="supports"]');
    if (supTabBtn) {
      supTabBtn.textContent = `Support Cutter (Socket #${sv.selectedSocketIdx})`;
    }
    sv.rootEl.querySelectorAll(".sv-mode-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.svMode === sv.rightMode);
    });
    const badgeEl = sv.rootEl.querySelector("#svSuggestedTabCount");
    if (badgeEl) badgeEl.textContent = String(sv.suggestedSkills.length || 0);

    sv.rootEl.querySelector("#svSupportsToolbar")?.classList.toggle("hidden", sv.rightMode !== "supports");
    sv.rootEl.querySelector("#svSuggestedToolbar")?.classList.toggle("hidden", sv.rightMode !== "suggested");
    sv.rootEl.querySelector("#svCutToolbar")?.classList.toggle("hidden", sv.rightMode !== "cut");

    const betaSup = sv.rootEl.querySelector("#svBetaCheck");
    if (betaSup) betaSup.checked = sv.showBeta;
    const betaCut = sv.rootEl.querySelector("#svBetaCheckCut");
    if (betaCut) betaCut.checked = sv.showBeta;

    if (sv.rightMode === "supports") renderSupportsList();
    else if (sv.rightMode === "suggested") renderSuggestedList();
    else renderCutList();
  }

  function renderSupportsList() {
    const listEl = sv.rootEl?.querySelector("#svCutterList");
    if (!listEl) return;

    const selGroup = getSelectedGroup();
    const selName = selGroup ? selGroup.activeSkillName || selGroup.label || selGroup.name || `Skill ${sv.selectedGroupIdx}` : "Select a skill";
    const existingSup = selGroup ? getNormalizedSupports(selGroup)[sv.selectedSocketIdx] : null;

    if (sv.supportsLoading) {
      listEl.innerHTML = `<div class="sv-empty-note">Scoring compatible support gems for <b>${esc(selName)}</b>…</div>`;
      return;
    }

    const q = (sv.supportSearch || "").trim().toLowerCase();
    let list = (sv.compatibleSupports || []).filter((g) => {
      if (!sv.showBeta && g.isBeta) return false;
      if (!q) return true;
      const hay = `${g.name || ""} ${(g.tags || []).join(" ")} ${g.description || ""} ${(g.statLines || []).join(" ")}`.toLowerCase();
      return q.split(/\s+/).every((tok) => hay.includes(tok));
    });

    const getHitPct = (g) => Number(g.hitDpsPct ?? g.hitPct ?? 0);
    const getDotPct = (g) => Number(g.dotDpsPct ?? g.dotPct ?? g.poisonMaxPct ?? 0);
    const getCombPct = (g) => Number(g.dpsPct ?? g.combinedDpsPct ?? 0);
    const getEhpPct = (g) => Number(g.ehpPct ?? 0);

    list = [...list];
    if (sv.supportSort === "hit") {
      list.sort((a, b) => getHitPct(b) - getHitPct(a) || getCombPct(b) - getCombPct(a));
    } else if (sv.supportSort === "dot") {
      list.sort((a, b) => getDotPct(b) - getDotPct(a) || getCombPct(b) - getCombPct(a));
    } else if (sv.supportSort === "ehp") {
      list.sort((a, b) => getEhpPct(b) - getEhpPct(a) || getCombPct(b) - getCombPct(a));
    } else if (sv.supportSort === "name") {
      list.sort((a, b) => String(a.name || "").localeCompare(String(b.name || "")));
    } else {
      list.sort((a, b) => getCombPct(b) - getCombPct(a) || getDotPct(b) - getDotPct(a) || getEhpPct(b) - getEhpPct(a));
    }

    const countEl = sv.rootEl.querySelector("#svSupportCount");
    if (countEl) countEl.textContent = `${list.length} supports`;

    if (!list.length) {
      listEl.innerHTML = `<div class="sv-empty-note">${sv.compatibleSupports.length ? "No support gems match your search." : "Click any skill or socket on the left to load compatible supports."}</div>`;
      return;
    }

    const actionLabel = existingSup ? `⇄ Swap #${sv.selectedSocketIdx}` : `+ Slot #${sv.selectedSocketIdx}`;

    listEl.innerHTML = list
      .slice(0, 120)
      .map((g) => {
        const attrCls = getGemAttrClass(g);
        const badges = buildStatPctBadges(g, 6);
        const tags = (g.tags || []).slice(0, 5);
        const key = String(g.gemId || g.name);
        const mult = Number(g.costMultiplier || 0);
        return `
          <div class="sv-gem-card draggable-sup attr-${esc(attrCls)}"
               draggable="true"
               data-sv-drag-sup="${esc(key)}"
               data-sv-tt-kind="cutter-support"
               data-sv-tt-key="${esc(key)}">
            <div class="sv-gem-card-top">
              <div class="sv-gem-card-left">
                <div class="sv-gem-card-art-wrap">${gemImgHtml(g.name, attrCls)}</div>
                <div style="min-width:0">
                  <div class="sv-gem-card-name">
                    ${g.isBeta ? '<span style="color:#aaa">[Beta]</span>' : ""}
                    <span>${esc(g.name)}</span>
                    ${mult > 0 && mult !== 100 ? `<span class="sv-cost-mult-pill">${Math.round(mult)}%</span>` : ""}
                  </div>
                  ${tags.length ? `<div class="sv-tag-row">${tags.map((t) => `<span class="sv-tag-chip">${esc(t)}</span>`).join("")}</div>` : ""}
                </div>
              </div>
              <button class="poe-btn xs gold" data-sv-slot-sup="${esc(key)}">${actionLabel}</button>
            </div>
            ${badges.length ? `<div class="sv-pct-strip">${badges.join("")}</div>` : ""}
            ${g.description ? `<div class="sv-gem-desc">${esc(g.description)}</div>` : ""}
          </div>
        `;
      })
      .join("");
  }

  function renderSuggestedList() {
    const listEl = sv.rootEl?.querySelector("#svCutterList");
    if (!listEl) return;

    sv.rootEl.querySelectorAll("#svRightSugPills .pill").forEach((p) => {
      p.classList.toggle("active", p.dataset.svSugFilter === sv.suggestedFilter);
    });

    if (sv.suggestedLoading) {
      listEl.innerHTML = `<div class="sv-empty-note">Scoring recommended Active Skills &amp; Spirit Buffs for your build…</div>`;
      return;
    }

    const list = getFilteredSuggestedSkills();
    const countEl = sv.rootEl.querySelector("#svSugCount");
    if (countEl) countEl.textContent = `${list.length} suggested`;

    if (!list.length) {
      listEl.innerHTML = `<div class="sv-empty-note">No suggested skills match this filter.</div>`;
      return;
    }

    listEl.innerHTML = list
      .slice(0, 80)
      .map((g) => {
        const spirit = isSpiritSkill(g);
        const spCost = Number(g.spiritCost ?? g.spiritReserved ?? g.reservation ?? 0);
        const attrCls = getGemAttrClass(g);
        const tags = (g.tags || []).slice(0, 4);
        const badges = buildStatPctBadges(g, 6);
        const key = String(g.gemId || g.id || g.name);
        return `
          <div class="sv-gem-card attr-${esc(attrCls)}"
               data-sv-tt-kind="suggested"
               data-sv-tt-key="${esc(key)}">
            <div class="sv-gem-card-top">
              <div class="sv-gem-card-left">
                <div class="sv-gem-card-art-wrap">${gemImgHtml(g.name, attrCls)}</div>
                <div style="min-width:0">
                  <div class="sv-gem-card-name">
                    ${g.isBeta ? '<span style="color:#aaa">[Beta]</span>' : ""}
                    <span>${esc(g.name)}</span>
                  </div>
                  <div class="sv-tag-row">
                    ${spirit ? `<span class="sv-badge-spirit">${spCost > 0 ? `${Math.round(spCost)} Spirit` : "Spirit Buff"}</span>` : ""}
                    ${tags.map((t) => `<span class="sv-tag-chip">${esc(t)}</span>`).join("")}
                  </div>
                </div>
              </div>
              <button class="poe-btn xs gold" data-sv-add-skill="${esc(key)}">+ Add</button>
            </div>
            ${badges.length ? `<div class="sv-pct-strip">${badges.join("")}</div>` : ""}
            ${g.reason || g.description ? `<div class="sv-gem-desc">${esc(g.reason || g.description)}</div>` : ""}
          </div>
        `;
      })
      .join("");
  }

  function renderCutList() {
    const listEl = sv.rootEl?.querySelector("#svCutterList");
    if (!listEl) return;

    sv.rootEl.querySelectorAll("#svCutPills .pill").forEach((p) => {
      p.classList.toggle("active", p.dataset.svCutCat === sv.cutCategory);
    });

    if (sv.activeGemsLoading) {
      listEl.innerHTML = `<div class="sv-empty-note">Loading PoE 2 Active &amp; Spirit Skill Gems…</div>`;
      return;
    }

    const q = (sv.cutSearch || "").trim().toLowerCase();
    const list = (sv.activeGems || []).filter((g) => {
      if (!sv.showBeta && g.isBeta) return false;
      const spirit = isSpiritSkill(g);
      if (sv.cutCategory === "spirit" && !spirit) return false;
      if (sv.cutCategory === "active" && spirit) return false;
      if (!q) return true;
      const hay = `${g.name || ""} ${(g.tags || []).join(" ")} ${g.description || ""} ${g.weaponRequirements || ""} ${g.gemFamily || ""}`.toLowerCase();
      return q.split(/\s+/).every((tok) => hay.includes(tok));
    });

    const countEl = sv.rootEl.querySelector("#svCutCount");
    if (countEl) countEl.textContent = `${list.length} gems`;

    if (!list.length) {
      listEl.innerHTML = `<div class="sv-empty-note">No Active or Spirit Skill Gems match your filter.</div>`;
      return;
    }

    listEl.innerHTML = list
      .slice(0, 140)
      .map((g) => {
        const spirit = isSpiritSkill(g);
        const spCost = Number(g.spiritCost ?? g.reservation ?? 0);
        const attrCls = getGemAttrClass(g);
        const tags = (g.tags || []).slice(0, 5);
        const key = String(g.gemId || g.id || g.name);
        return `
          <div class="sv-gem-card attr-${esc(attrCls)}"
               data-sv-tt-kind="cut"
               data-sv-tt-key="${esc(key)}">
            <div class="sv-gem-card-top">
              <div class="sv-gem-card-left">
                <div class="sv-gem-card-art-wrap">${gemImgHtml(g.name, attrCls)}</div>
                <div style="min-width:0">
                  <div class="sv-gem-card-name">
                    ${g.isBeta ? '<span style="color:#aaa">[Beta]</span>' : ""}
                    <span>${esc(g.name)}</span>
                  </div>
                  <div class="sv-tag-row">
                    ${spirit ? `<span class="sv-badge-spirit">${spCost > 0 ? `${Math.round(spCost)} Spirit` : "Spirit Gem"}</span>` : ""}
                    ${tags.map((t) => `<span class="sv-tag-chip">${esc(t)}</span>`).join("")}
                  </div>
                </div>
              </div>
              <button class="poe-btn xs gold" data-sv-add-skill="${esc(key)}">+ Cut</button>
            </div>
            ${g.description ? `<div class="sv-gem-desc">${esc(g.description)}</div>` : ""}
          </div>
        `;
      })
      .join("");
  }

  // ==================== Data Loading (Cached per outputRevision) ====================

  async function loadCompatibleSupports(groupIdx, force = false) {
    if (!groupIdx) return;
    const rev = getBuildRev();
    const targetSock = sv.selectedSocketIdx || 1;
    const key = `${rev}:${groupIdx}:${targetSock}:${sv.showBeta ? 1 : 0}`;
    if (!force && sv.supportsCache.has(key)) {
      sv.compatibleSupports = sv.supportsCache.get(key);
      sv.supportsLoadedKey = key;
      renderCutterTabsAndToolbars();
      return;
    }
    const seq = ++sv._supportReqSeq;
    sv.supportsLoading = true;
    renderCutterTabsAndToolbars();
    try {
      const res = await B().rpc("skill_action", {
        action: "list_supports",
        groupIdx,
        socketIdx: targetSock,
        showBeta: sv.showBeta,
        limit: 160,
      });
      if (seq !== sv._supportReqSeq) return;
      const list = res?.supports || [];
      sv.compatibleSupports = list;
      sv.supportsCache.set(key, list);
      sv.supportsLoadedKey = key;
    } catch (_) {
      if (seq !== sv._supportReqSeq) return;
    } finally {
      if (seq === sv._supportReqSeq) {
        sv.supportsLoading = false;
        renderCutterTabsAndToolbars();
      }
    }
  }

  async function loadSuggestedSkills(force = false) {
    const rev = getBuildRev();
    const key = `${rev}:${sv.showBeta ? 1 : 0}`;
    if (!force && sv.suggestedCache.has(key)) {
      sv.suggestedSkills = sv.suggestedCache.get(key);
      sv.suggestedLoadedKey = key;
      renderCutterTabsAndToolbars();
      return;
    }
    const seq = ++sv._suggestReqSeq;
    sv.suggestedLoading = true;
    renderCutterTabsAndToolbars();
    try {
      const res = await B().rpc("skill_action", {
        action: "suggest_skills",
        showBeta: sv.showBeta,
        limit: 40,
      });
      if (seq !== sv._suggestReqSeq) return;
      const list = res?.suggestions || res?.skills || res?.gems || [];
      sv.suggestedSkills = list;
      sv.suggestedCache.set(key, list);
      sv.suggestedLoadedKey = key;
    } catch (_) {
      if (seq !== sv._suggestReqSeq) return;
    } finally {
      if (seq === sv._suggestReqSeq) {
        sv.suggestedLoading = false;
        renderCutterTabsAndToolbars();
      }
    }
  }

  async function loadActiveGems(force = false) {
    if (!force && sv.activeGemsLoaded && sv.activeGemsBeta === sv.showBeta) {
      renderCutterTabsAndToolbars();
      return;
    }
    sv.activeGemsLoading = true;
    renderCutterTabsAndToolbars();
    try {
      const res = await B().rpc("skill_action", {
        action: "list_active_gems",
        showBeta: sv.showBeta,
      });
      sv.activeGems = res?.gems || res?.skills || res?.activeGems || [];
      sv.activeGemsLoaded = true;
      sv.activeGemsBeta = sv.showBeta;
    } catch (_) {
      // handled by StudioBridge.rpc
    } finally {
      sv.activeGemsLoading = false;
      renderCutterTabsAndToolbars();
    }
  }

  async function runSkillAction(params, opts = {}) {
    hideGemTooltip();
    const r = await B().rpc("skill_action", params);
    if (opts.invalidateCaches) {
      sv.supportsCache.clear();
      sv.suggestedCache.clear();
      sv.supportsLoadedKey = null;
      sv.suggestedLoadedKey = null;
    }
    if (typeof opts.beforeApply === "function") {
      try { opts.beforeApply(r); } catch (_) {}
    }
    if (r?.state) {
      B().applyNewState(r.state, r.delta);
    }
    return r;
  }

  // ==================== Spirit Reservation Breakdown Popover ====================

  function ensureSpiritPopover() {
    let pop = document.getElementById("svSpiritPopover");
    if (!pop) {
      pop = document.createElement("div");
      pop.id = "svSpiritPopover";
      pop.className = "sv-spirit-popover hidden";
      document.body.appendChild(pop);
      pop.addEventListener("click", async (e) => {
        const closeBtn = e.target.closest("#svSpCloseBtn");
        if (closeBtn) {
          pop.classList.add("hidden");
          return;
        }
        const togBtn = e.target.closest("[data-sp-toggle-group]");
        if (togBtn) {
          const gIdx = Number(togBtn.dataset.spToggleGroup);
          const curEn = togBtn.dataset.spEnabled === "1";
          try {
            await runSkillAction({ action: "toggle_enabled", groupIdx: gIdx, enabled: !curEn }, { invalidateCaches: true });
            renderSpiritPopoverContent(pop);
          } catch (_) {}
        }
      });
      document.addEventListener("click", (e) => {
        if (pop.classList.contains("hidden")) return;
        if (pop.contains(e.target)) return;
        if (e.target.closest("#svSpiritMeter, #vitalSpiritPill, #statSpirit")) return;
        pop.classList.add("hidden");
      });
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && !pop.classList.contains("hidden")) {
          pop.classList.add("hidden");
        }
      });
    }
    return pop;
  }

  function renderSpiritPopoverContent(pop) {
    const st = B().getState ? B().getState() : null;
    const stats = getBaseStats();
    const ws = Number(st?.character?.weaponSet || 1);
    const spiritTotal = Math.round(Number(stats.spirit || 0));
    const spiritUnres = Math.round(Number(stats.spiritUnreserved ?? spiritTotal));
    const spiritUsed = Math.max(0, spiritTotal - spiritUnres);
    const groups = getGroups();
    const spiritRows = groups
      .map((g) => {
        const idx = getGroupIdx(g);
        const ag = getActiveGem(g);
        const name = ag?.name || g.activeSkillName || g.label || g.name || `Skill ${idx}`;
        const cost = Math.round(Number(g.spiritCost ?? g.spiritReserved ?? g.reservation ?? ag?.spiritCost ?? 0));
        const isSp = isSpiritSkill(g) || cost > 0;
        if (!isSp) return null;
        const inActiveSet = ws === 1 ? g.set1 !== false : g.set2 !== false;
        return {
          idx,
          name,
          cost,
          enabled: g.enabled !== false,
          inActiveSet,
          wsLbl: getWeaponSetLabel(g),
        };
      })
      .filter(Boolean);

    const activeReservedSum = spiritRows
      .filter((r) => r.enabled && r.inActiveSet)
      .reduce((acc, r) => acc + r.cost, 0);
    const extraRes = Math.max(0, spiritUsed - activeReservedSum);

    pop.innerHTML = `
      <div class="sv-sp-hdr">
        <span>Spirit Reservation Breakdown</span>
        <button type="button" class="poe-btn xs" id="svSpCloseBtn">✕</button>
      </div>
      <div class="sv-sp-list">
        ${spiritRows.length === 0
          ? `<div style="padding:10px;text-align:center;color:var(--text-muted)">No Spirit skills socketed in this build.</div>`
          : spiritRows.map((r) => `
              <div class="sv-sp-row ${r.enabled && r.inActiveSet ? "" : "off"}">
                <span class="sv-sp-name" title="${esc(r.name)}">${esc(r.name)} <span style="font-size:9.5px;color:var(--text-muted)">(${esc(r.wsLbl)})</span>${!r.inActiveSet ? ` <span style="font-size:9px;padding:0 4px;border-radius:3px;border:1px solid rgba(180,145,82,0.45);color:#d4b47c;background:rgba(180,145,82,0.12)" title="Not active on Weapon Set ${ws === 2 ? "II" : "I"}">Inactive Set</span>` : ""}</span>
                <span class="sv-sp-cost">${r.cost > 0 ? `${r.cost} Sp` : "0 Sp"}</span>
                <button type="button" class="sv-mpill ${r.enabled ? "on" : "off"}" data-sp-toggle-group="${r.idx}" data-sp-enabled="${r.enabled ? "1" : "0"}">${r.enabled ? "ON" : "OFF"}</button>
              </div>
            `).join("")}
        ${extraRes > 0 ? `
          <div class="sv-sp-row">
            <span class="sv-sp-name" style="color:var(--text-muted)">Support / Minion / Other Reservations</span>
            <span class="sv-sp-cost">${extraRes} Sp</span>
          </div>
        ` : ""}
      </div>
      <div class="sv-sp-foot">
        <span>Reserved: <b style="color:#7eeaea">${spiritUsed} / ${spiritTotal}</b></span>
        <span>Remaining: <b style="color:${spiritUnres < 0 ? "var(--neg)" : "var(--pos)"}">${spiritUnres}</b></span>
      </div>
    `;
  }

  function refreshSpiritPopover() {
    const spPop = document.getElementById("svSpiritPopover");
    if (spPop && !spPop.classList.contains("hidden")) {
      renderSpiritPopoverContent(spPop);
    }
  }

  function toggleSpiritPopover(anchorEl) {
    const pop = ensureSpiritPopover();
    const isSameAnchor = pop._anchor === anchorEl && !pop.classList.contains("hidden");
    if (isSameAnchor) {
      pop.classList.add("hidden");
      return;
    }
    pop._anchor = anchorEl;
    renderSpiritPopoverContent(pop);
    pop.classList.remove("hidden");
    if (anchorEl && anchorEl.getBoundingClientRect) {
      const rect = anchorEl.getBoundingClientRect();
      const pw = pop.offsetWidth || 310;
      const ph = pop.offsetHeight || 200;
      let left = rect.left;
      let top = rect.bottom + 6;
      if (left + pw > window.innerWidth - 10) left = Math.max(10, window.innerWidth - pw - 10);
      if (top + ph > window.innerHeight - 10) top = Math.max(10, rect.top - ph - 6);
      pop.style.left = `${Math.round(left)}px`;
      pop.style.top = `${Math.round(top)}px`;
    }
  }

  // ==================== Shell Construction ====================

  function buildShell() {
    sv.rootEl.innerHTML = `
      <div class="sv-workspace">
        <!-- LEFT (~56%): Authentic PoE 2 Skill Gem Board -->
        <section class="panel sv-col">
          <div class="sv-board-topbar">
            <div class="sv-board-title-group">
              <span class="sv-board-title">Skills &amp; Weapons</span>
              <span id="svSpiritMeter" class="sv-spirit-meter" role="button" tabindex="0" title="Spirit Reserved / Total · Click for breakdown">
                <span class="sv-spirit-orb-dot"></span>
                <span>Spirit 0 / 0 ▾</span>
              </span>
            </div>
            <div class="sv-board-actions">
              <input id="svBoardSearch" class="poe-input sv-board-search" type="text" placeholder="Filter skills &amp; supports…" />
              <button class="poe-btn xs gold" id="svBtnOpenCut">+ Cut New Skill</button>
            </div>
          </div>

          <div id="svComboFullDpsBar" class="sv-combo-bar hidden"></div>

          <div class="sv-board-colstrip">
            <div>Skill Gem</div>
            <div class="col-mid">5 Linked Support Sockets <span>(Click · Drag · R-Click)</span></div>
            <div class="col-right">Gear DPS</div>
          </div>

          <div id="svSkillBoard" class="sv-board-scroll"></div>
        </section>

        <!-- RIGHT (~44%): Top Live Skill Inspector + Bottom Support Cutter & Suggested Skills -->
        <aside class="sv-right-col">
          <!-- TOP CARD: Selected Skill Inspector -->
          <section id="svSkillInspector" class="panel sv-inspector-panel"></section>

          <!-- BOTTOM CARD: Support Gem Cutter & Suggested Skills -->
          <section class="panel sv-cutter-panel">
            <div class="sv-mode-bar">
              <button class="sv-mode-btn active" data-sv-mode="supports">Support Cutter (Socket #1)</button>
              <button class="sv-mode-btn" data-sv-mode="suggested">⚡ Suggested Skills &amp; Buffs <span id="svSuggestedTabCount" class="tab-count">0</span></button>
              <button class="sv-mode-btn" data-sv-mode="cut">+ Cut New Gem</button>
            </div>

            <!-- Supports Mode Toolbar -->
            <div id="svSupportsToolbar" class="sv-cutter-toolbar">
              <div class="filter-row">
                <input id="svSupportSearch" class="poe-input" type="text" placeholder="Search compatible supports, tags, stats…" />
                <button class="poe-btn xs" id="svBtnRefreshSupports" title="Re-score compatible support gems">↻</button>
              </div>
              <div class="filter-row sub">
                <select id="svSupportSort" class="poe-select sm">
                  <option value="dps">Sort: Combined DPS %</option>
                  <option value="hit">Sort: Hit DPS %</option>
                  <option value="dot">Sort: DoT %</option>
                  <option value="ehp">Sort: EHP %</option>
                  <option value="name">Sort: Name</option>
                </select>
                <label class="poe-check sm">
                  <input type="checkbox" id="svBetaCheck" />
                  <span>Beta</span>
                </label>
                <span id="svSupportCount" class="muted-count">0 supports</span>
              </div>
            </div>

            <!-- Suggested Skills Toolbar -->
            <div id="svSuggestedToolbar" class="sv-cutter-toolbar hidden">
              <div class="pill-row" id="svRightSugPills">
                <button class="pill active" data-sv-sug-filter="all">All</button>
                <button class="pill" data-sv-sug-filter="active">Active Skills</button>
                <button class="pill" data-sv-sug-filter="spirit">Spirit Buffs</button>
              </div>
              <div class="filter-row">
                <input id="svSuggestedSearch" class="poe-input" type="text" placeholder="Filter suggested skills &amp; buffs…" />
                <button id="svBtnRefreshSuggested" class="poe-btn xs" title="Re-score suggested skills">↻</button>
                <span id="svSugCount" class="muted-count">0</span>
              </div>
            </div>

            <!-- Cut New Skill Toolbar -->
            <div id="svCutToolbar" class="sv-cutter-toolbar hidden">
              <div class="pill-row" id="svCutPills">
                <button class="pill active" data-sv-cut-cat="all">All</button>
                <button class="pill" data-sv-cut-cat="active">Active</button>
                <button class="pill" data-sv-cut-cat="spirit">Spirit</button>
                <label class="poe-check sm" style="margin-left:auto">
                  <input type="checkbox" id="svBetaCheckCut" />
                  <span>Beta</span>
                </label>
              </div>
              <div class="filter-row">
                <input id="svCutSearch" class="poe-input" type="text" placeholder="Search all PoE 2 active &amp; spirit gems…" />
                <span id="svCutCount" class="muted-count">0</span>
              </div>
            </div>

            <div id="svCutterList" class="sv-cutter-list"></div>
          </section>
        </aside>
      </div>
    `;
  }

  // ==================== Tooltip Target Resolution ====================

  function buildTooltipSpecFromElement(targetEl) {
    const kind = targetEl?.dataset?.svTtKind;
    if (!kind) return null;

    if (kind === "active") {
      const gIdx = Number(targetEl.dataset.svGroup);
      const g = getGroups().find((x) => getGroupIdx(x) === gIdx);
      if (!g) return null;
      const ag = getActiveGem(g);
      const isWeapon = isWeaponOrItemGroup(g);
      const spirit = isSpiritSkill(g);
      const ls = resolveSkillLiveStats(g);
      return {
        hoverKey: `active:${gIdx}`,
        name: g.activeSkillName || g.label || g.name || ag?.name || `Skill ${gIdx}`,
        typeLabel: isWeapon ? "WEAPON / ITEM SKILL" : spirit ? "SPIRIT BUFF GEM" : "ACTIVE SKILL GEM",
        attrCls: getGemAttrClass(g),
        tags: ag?.tags || g.tags || [],
        level: ag?.level ?? g.level ?? 1,
        quality: ag?.quality ?? g.quality ?? 0,
        manaCost: ls.manaCost,
        spiritCost: ls.spiritCost,
        description: ag?.description || g.description || "",
        statLines: ag?.statLines || g.statLines || [],
        isBeta: Boolean(ag?.isBeta || g.isBeta),
        liveStats: ls,
        footHint: "Click row to inspect & edit supports",
      };
    }

    if (kind === "socket") {
      const gIdx = Number(targetEl.dataset.svGroup);
      const sIdx = Number(targetEl.dataset.svSocket);
      const g = getGroups().find((x) => getGroupIdx(x) === gIdx);
      const sup = g ? getNormalizedSupports(g)[sIdx] : null;
      if (!sup) return null;
      return {
        hoverKey: `socket:${gIdx}:${sIdx}:${sup.gemId || sup.name}`,
        name: sup.name,
        typeLabel: `SUPPORT GEM · SOCKET #${sIdx}`,
        attrCls: getGemAttrClass(sup),
        tags: sup.tags || [],
        level: sup.level,
        quality: sup.quality,
        costMultiplier: sup.costMultiplier,
        description: sup.description || "",
        statLines: sup.statLines || [],
        isBeta: Boolean(sup.isBeta),
        footHint: "Click to replace · Drag onto another socket to swap · Right-click to unsocket",
      };
    }

    if (kind === "cutter-support") {
      const key = targetEl.dataset.svTtKey;
      const sup = (sv.compatibleSupports || []).find((x) => String(x.gemId || x.name) === key);
      if (!sup) return null;
      const selG = getSelectedGroup();
      const existing = selG ? getNormalizedSupports(selG)[sv.selectedSocketIdx] : null;
      const cmpHdr = existing
        ? `Swapping into Socket #${sv.selectedSocketIdx} (replacing ${shortGemLabel(existing.name)}) will give you:`
        : `Swapping into Socket #${sv.selectedSocketIdx} will give you:`;
      return {
        hoverKey: `csup:${key}:${sv.selectedGroupIdx}:${sv.selectedSocketIdx}`,
        name: sup.name,
        typeLabel: "SUPPORT GEM",
        attrCls: getGemAttrClass(sup),
        tags: sup.tags || [],
        level: sup.level,
        quality: sup.quality,
        costMultiplier: sup.costMultiplier,
        description: sup.description || "",
        statLines: sup.statLines || [],
        isBeta: Boolean(sup.isBeta),
        delta: sup.delta || null,
        compareHeader: cmpHdr,
        footHint: `Click "+ Slot #${sv.selectedSocketIdx}" or drag onto any skill socket`,
      };
    }

    if (kind === "suggested") {
      const key = targetEl.dataset.svTtKey;
      const sg = (sv.suggestedSkills || []).find((x) => String(x.gemId || x.id || x.name) === key);
      if (!sg) return null;
      const spirit = isSpiritSkill(sg);
      return {
        hoverKey: `sug:${key}`,
        name: sg.name,
        typeLabel: spirit ? "SPIRIT BUFF GEM" : "ACTIVE SKILL GEM",
        attrCls: getGemAttrClass(sg),
        tags: sg.tags || [],
        level: sg.level,
        quality: sg.quality,
        reqLevel: sg.reqLevel,
        spiritCost: sg.spiritCost,
        weaponRequirements: sg.weaponRequirements,
        description: sg.description || sg.reason || "",
        statLines: sg.statLines || [],
        isBeta: Boolean(sg.isBeta),
        delta: sg.delta || null,
        compareHeader: "Adding this skill will give you:",
        footHint: 'Click "+ Add" to cut and add this skill to your board',
      };
    }

    if (kind === "cut") {
      const key = targetEl.dataset.svTtKey;
      const cg = (sv.activeGems || []).find((x) => String(x.gemId || x.id || x.name) === key);
      if (!cg) return null;
      const spirit = isSpiritSkill(cg);
      return {
        hoverKey: `cut:${key}`,
        name: cg.name,
        typeLabel: spirit ? "SPIRIT BUFF GEM" : "ACTIVE SKILL GEM",
        attrCls: getGemAttrClass(cg),
        tags: cg.tags || [],
        reqLevel: cg.reqLevel,
        spiritCost: cg.spiritCost,
        weaponRequirements: cg.weaponRequirements,
        description: cg.description || "",
        statLines: cg.statLines || [],
        isBeta: Boolean(cg.isBeta),
        footHint: 'Click "+ Cut" to add this skill gem to your build',
      };
    }

    return null;
  }

  // ==================== Event Wiring ====================

  function wireEvents() {
    const root = sv.rootEl;

    // CSP-safe delegated image fallback (replaces inline onerror attribute)
    root.addEventListener("error", (e) => {
      const img = e.target;
      if (!img || img.tagName !== "IMG" || !img.hasAttribute("data-sv-gem-mono")) return;
      const span = document.createElement("span");
      const attrCls = img.getAttribute("data-sv-gem-attr") || "";
      span.className = `sv-gem-fallback${attrCls}`;
      span.textContent = img.getAttribute("data-sv-gem-mono") || "?";
      img.replaceWith(span);
    }, true);

    root.addEventListener("click", async (e) => {
      try {
      // Right Cutter Mode Tabs
      const modeBtn = e.target.closest(".sv-mode-btn");
      if (modeBtn) {
        hideGemTooltip();
        sv.rightMode = modeBtn.dataset.svMode;
        renderCutterTabsAndToolbars();
        if (sv.rightMode === "cut") loadActiveGems(false);
        else if (sv.rightMode === "suggested") loadSuggestedSkills(false);
        else loadCompatibleSupports(sv.selectedGroupIdx, false);
        return;
      }

      if (e.target.closest("#svBtnOpenCut")) {
        hideGemTooltip();
        sv.rightMode = "cut";
        renderCutterTabsAndToolbars();
        loadActiveGems(false);
        setTimeout(() => root.querySelector("#svCutSearch")?.focus(), 30);
        return;
      }

      if (e.target.closest("#svBtnRefreshSupports")) {
        loadCompatibleSupports(sv.selectedGroupIdx, true);
        return;
      }

      if (e.target.closest("#svBtnRefreshSuggested")) {
        loadSuggestedSkills(true);
        return;
      }

      if (e.target.closest("#svBtnToggleGemStats")) {
        sv.gemStatsExpanded = !sv.gemStatsExpanded;
        renderInspector();
        return;
      }

      const sugPill = e.target.closest("[data-sv-sug-filter]");
      if (sugPill) {
        sv.suggestedFilter = sugPill.dataset.svSugFilter;
        renderSuggestedList();
        return;
      }

      const cutPill = e.target.closest("[data-sv-cut-cat]");
      if (cutPill) {
        sv.cutCategory = cutPill.dataset.svCutCat;
        renderCutList();
        return;
      }

      // Spirit Meter Popover
      const spMeter = e.target.closest("#svSpiritMeter");
      if (spMeter) {
        e.stopPropagation();
        toggleSpiritPopover(spMeter);
        return;
      }

      // Add Active / Spirit Skill
      const addBtn = e.target.closest("[data-sv-add-skill]");
      if (addBtn) {
        const gemId = addBtn.dataset.svAddSkill;
        let addedLabel = "Skill";
        await runSkillAction(
          { action: "add_skill", gemId },
          {
            invalidateCaches: true,
            beforeApply: (r) => {
              const sk = r?.state?.skills;
              const nextGroups = Array.isArray(sk) ? sk : (Array.isArray(sk?.groups) ? sk.groups : []);
              const added = r?.groupIdx
                ? nextGroups.find((g) => getGroupIdx(g) === Number(r.groupIdx))
                : nextGroups[nextGroups.length - 1];
              if (added) {
                sv.selectedGroupIdx = getGroupIdx(added);
                sv.selectedSocketIdx = findFirstEmptySocket(added);
                sv.rightMode = "supports";
                addedLabel = added.label || added.name || "Skill";
              }
            },
          }
        );
        B().showToast?.(`<span class="txt-pos">Added ${esc(addedLabel)} to Build</span>`);
        return;
      }

      // Slot Support from Cutter
      const slotSupBtn = e.target.closest("[data-sv-slot-sup]");
      if (slotSupBtn) {
        const gemId = slotSupBtn.dataset.svSlotSup;
        const groupIdx = sv.selectedGroupIdx;
        const socketIdx = sv.selectedSocketIdx;
        const grp = getGroups().find((g) => getGroupIdx(g) === groupIdx);
        const existing = grp ? getNormalizedSupports(grp)[socketIdx] : null;
        const payload = { action: "slot_support", groupIdx, socketIdx, gemId };
        if (existing?.gemIdx) payload.gemIdx = Number(existing.gemIdx);
        await runSkillAction(payload, {
          invalidateCaches: true,
          beforeApply: (r) => {
            const sk = r?.state?.skills;
            const nextGroups = Array.isArray(sk) ? sk : (Array.isArray(sk?.groups) ? sk.groups : []);
            const updatedGrp = nextGroups.find((g) => getGroupIdx(g) === groupIdx);
            if (updatedGrp) sv.selectedSocketIdx = findFirstEmptySocket(updatedGrp);
          },
        });
        return;
      }

      // Unsocket Support Button
      const rmSupBtn = e.target.closest("[data-sv-rm-sup]");
      if (rmSupBtn) {
        e.stopPropagation();
        const [gStr, sStr] = rmSupBtn.dataset.svRmSup.split(":");
        const payload = { action: "remove_support", groupIdx: Number(gStr), socketIdx: Number(sStr) };
        if (rmSupBtn.dataset.svRmGem) payload.gemIdx = Number(rmSupBtn.dataset.svRmGem);
        await runSkillAction(payload, { invalidateCaches: true });
        return;
      }

      // Set Main Skill
      const mainBtn = e.target.closest("[data-sv-main]");
      if (mainBtn) {
        e.stopPropagation();
        const gIdx = Number(mainBtn.dataset.svMain);
        sv.selectedGroupIdx = gIdx;
        await runSkillAction({ action: "set_main", groupIdx: gIdx }, { invalidateCaches: true });
        return;
      }

      // Enable / Disable Skill
      const enBtn = e.target.closest("[data-sv-enable]");
      if (enBtn) {
        e.stopPropagation();
        const gIdx = Number(enBtn.dataset.svEnable);
        const grp = getGroups().find((g) => getGroupIdx(g) === gIdx);
        const cur = grp ? grp.enabled !== false : true;
        await runSkillAction({ action: "toggle_enabled", groupIdx: gIdx, enabled: !cur }, { invalidateCaches: true });
        return;
      }

      // Toggle Full DPS
      const fdBtn = e.target.closest("[data-sv-fulldps]");
      if (fdBtn) {
        e.stopPropagation();
        const gIdx = Number(fdBtn.dataset.svFulldps);
        const grp = getGroups().find((g) => getGroupIdx(g) === gIdx);
        const cur = Boolean(grp?.includeInFullDPS || grp?.fullDps);
        await runSkillAction({ action: "toggle_full_dps", groupIdx: gIdx, enabled: !cur });
        return;
      }

      // Cycle Weapon Set (Both / Set I / Set II)
      const wsBtn = e.target.closest("[data-sv-wset]");
      if (wsBtn) {
        e.stopPropagation();
        const gIdx = Number(wsBtn.dataset.svWset);
        const grp = getGroups().find((g) => getGroupIdx(g) === gIdx);
        if (grp?.weaponSetLocked) return;
        await runSkillAction({ action: "cycle_weapon_set", groupIdx: gIdx });
        return;
      }

      // Delete Skill Group
      const delBtn = e.target.closest("[data-sv-del]");
      if (delBtn) {
        e.stopPropagation();
        const gIdx = Number(delBtn.dataset.svDel);
        await runSkillAction({ action: "delete_skill", groupIdx: gIdx }, { invalidateCaches: true });
        return;
      }

      // Adjust Level / Quality
      const lvlBtn = e.target.closest("[data-sv-lvl]");
      if (lvlBtn) {
        e.stopPropagation();
        const [gStr, gemStr, valStr] = lvlBtn.dataset.svLvl.split(":");
        const lvl = Math.max(1, Math.min(40, Number(valStr) || 1));
        await runSkillAction({ action: "adjust_gem", groupIdx: Number(gStr), gemIdx: Number(gemStr), level: lvl });
        return;
      }

      const qualBtn = e.target.closest("[data-sv-qual]");
      if (qualBtn) {
        e.stopPropagation();
        const [gStr, gemStr, valStr] = qualBtn.dataset.svQual.split(":");
        const qual = Math.max(0, Math.min(30, Number(valStr) || 0));
        await runSkillAction({ action: "adjust_gem", groupIdx: Number(gStr), gemIdx: Number(gemStr), quality: qual });
        return;
      }

      // Click Support Socket -> target group + socket and open Support Cutter
      const sockEl = e.target.closest(".sv-sup-sock");
      if (sockEl) {
        e.stopPropagation();
        hideGemTooltip();
        const gIdx = Number(sockEl.dataset.svGroup);
        const sIdx = Number(sockEl.dataset.svSocket);
        sv.selectedGroupIdx = gIdx;
        sv.selectedSocketIdx = sIdx;
        sv.rightMode = "supports";
        renderBoard();
        renderInspector();
        renderCutterTabsAndToolbars();
        loadCompatibleSupports(gIdx, false);
        return;
      }

      // Click Skill Row -> select skill, refresh inspector, load compatible supports
      const rowEl = e.target.closest("[data-sv-select-group]");
      if (rowEl && !e.target.closest("select, button, input")) {
        hideGemTooltip();
        const gIdx = Number(rowEl.dataset.svSelectGroup);
        const changedGroup = sv.selectedGroupIdx !== gIdx;
        sv.selectedGroupIdx = gIdx;
        if (changedGroup) {
          const grp = getGroups().find((g) => getGroupIdx(g) === gIdx);
          sv.selectedSocketIdx = grp ? findFirstEmptySocket(grp) : 1;
        }
        renderBoard();
        renderInspector();
        renderCutterTabsAndToolbars();
        if (sv.rightMode === "supports") {
          loadCompatibleSupports(gIdx, false);
        }
      }
      } catch (_) {}
    });

    root.addEventListener("change", async (e) => {
      try {
      const partSel = e.target.closest("[data-sv-part]");
      if (partSel) {
        e.stopPropagation();
        const gIdx = Number(partSel.dataset.svPart);
        const raw = String(partSel.value || "");
        const mA = raw.match(/a:(\d+)/);
        const mS = raw.match(/s:(\d+)/);
        const mP = raw.match(/p:(\d+)/);
        await runSkillAction(
          {
            action: "set_part",
            groupIdx: gIdx,
            activeSkillIdx: mA ? Number(mA[1]) : 1,
            statSetIdx: mS ? Number(mS[1]) : 1,
            partIdx: mP ? Number(mP[1]) : 1,
          },
          { invalidateCaches: true }
        );
        return;
      }

      if (e.target.id === "svSupportSort") {
        sv.supportSort = e.target.value;
        renderSupportsList();
        return;
      }

      if (e.target.id === "svBetaCheck" || e.target.id === "svBetaCheckCut") {
        sv.showBeta = e.target.checked;
        if (typeof B().setOption === "function") {
          B().setOption("showBeta", sv.showBeta);
        }
        renderCutterTabsAndToolbars();
        if (sv.rightMode === "supports") loadCompatibleSupports(sv.selectedGroupIdx, true);
        else if (sv.rightMode === "suggested") loadSuggestedSkills(true);
        else loadActiveGems(true);
      }
      } catch (_) {}
    });

    root.addEventListener("input", (e) => {
      if (e.target.id === "svBoardSearch") {
        sv.boardSearch = e.target.value;
        renderBoard();
      } else if (e.target.id === "svSupportSearch") {
        sv.supportSearch = e.target.value;
        renderSupportsList();
      } else if (e.target.id === "svSuggestedSearch") {
        sv.suggestedSearch = e.target.value;
        renderSuggestedList();
      } else if (e.target.id === "svCutSearch") {
        sv.cutSearch = e.target.value;
        renderCutList();
      }
    });

    // Right-click filled support socket to unsocket
    root.addEventListener("contextmenu", async (e) => {
      const sock = e.target.closest(".sv-sup-sock.filled");
      if (!sock) return;
      e.preventDefault();
      const groupIdx = Number(sock.dataset.svGroup);
      const socketIdx = Number(sock.dataset.svSocket);
      const payload = { action: "remove_support", groupIdx, socketIdx };
      if (sock.dataset.svGemIdx) payload.gemIdx = Number(sock.dataset.svGemIdx);
      try {
        await runSkillAction(payload, { invalidateCaches: true });
      } catch (_) {}
    });

    // Drag-and-Drop Support Gems & Socket-to-Socket Swap
    root.addEventListener("dragstart", (e) => {
      hideGemTooltip();
      const supCard = e.target.closest("[data-sv-drag-sup]");
      if (supCard) {
        sv.dragPayload = { kind: "CUTTER_SUPPORT", gemId: supCard.dataset.svDragSup };
        e.dataTransfer.effectAllowed = "copy";
        try {
          e.dataTransfer.setData("text/plain", supCard.dataset.svDragSup);
        } catch (_) {}
        return;
      }
      const sock = e.target.closest(".sv-sup-sock.filled");
      if (sock) {
        sv.dragPayload = {
          kind: "SOCKET_SUPPORT",
          groupIdx: Number(sock.dataset.svGroup),
          socketIdx: Number(sock.dataset.svSocket),
          gemIdx: sock.dataset.svGemIdx ? Number(sock.dataset.svGemIdx) : null,
        };
        e.dataTransfer.effectAllowed = "move";
        try {
          e.dataTransfer.setData("text/plain", `sock:${sock.dataset.svGroup}:${sock.dataset.svSocket}`);
        } catch (_) {}
      }
    });

    root.addEventListener("dragend", () => {
      sv.dragPayload = null;
      root.querySelectorAll(".sv-sup-sock.drag-over").forEach((el) => el.classList.remove("drag-over"));
    });

    root.addEventListener("dragover", (e) => {
      const sock = e.target.closest(".sv-sup-sock");
      if (!sock || !sv.dragPayload) return;
      const dstGroup = Number(sock.dataset.svGroup);
      const dstSock = Number(sock.dataset.svSocket);
      const dstGemIdx = sock.dataset.svGemIdx ? Number(sock.dataset.svGemIdx) : null;
      if (sv.dragPayload.kind === "CUTTER_SUPPORT") {
        e.preventDefault();
        sock.classList.add("drag-over");
      } else if (
        sv.dragPayload.kind === "SOCKET_SUPPORT" &&
        sv.dragPayload.groupIdx === dstGroup &&
        sv.dragPayload.socketIdx !== dstSock &&
        sv.dragPayload.gemIdx &&
        dstGemIdx
      ) {
        e.preventDefault();
        sock.classList.add("drag-over");
      }
    });

    root.addEventListener("dragleave", (e) => {
      const sock = e.target.closest(".sv-sup-sock");
      if (sock) sock.classList.remove("drag-over");
    });

    root.addEventListener("drop", async (e) => {
      const sock = e.target.closest(".sv-sup-sock");
      if (!sock || !sv.dragPayload) return;
      e.preventDefault();
      sock.classList.remove("drag-over");
      const dstGroup = Number(sock.dataset.svGroup);
      const dstSock = Number(sock.dataset.svSocket);
      const dstGemIdx = sock.dataset.svGemIdx ? Number(sock.dataset.svGemIdx) : null;
      const payload = sv.dragPayload;
      sv.dragPayload = null;

      try {
        if (payload.kind === "CUTTER_SUPPORT") {
          sv.selectedGroupIdx = dstGroup;
          sv.selectedSocketIdx = dstSock;
          const rpcParams = { action: "slot_support", groupIdx: dstGroup, socketIdx: dstSock, gemId: payload.gemId };
          if (dstGemIdx) rpcParams.gemIdx = dstGemIdx;
          await runSkillAction(rpcParams, { invalidateCaches: true });
        } else if (
          payload.kind === "SOCKET_SUPPORT" &&
          payload.groupIdx === dstGroup &&
          payload.socketIdx !== dstSock &&
          payload.gemIdx &&
          dstGemIdx
        ) {
          sv.selectedGroupIdx = dstGroup;
          sv.selectedSocketIdx = dstSock;
          await runSkillAction({
            action: "swap_support",
            groupIdx: dstGroup,
            socketA: payload.socketIdx,
            socketB: dstSock,
            gemIdxA: payload.gemIdx,
            gemIdxB: dstGemIdx,
          });
        }
      } catch (_) {}
    });

    // Authentic PoE 2 Floating Gem Tooltip + Live Character Sheet Delta Preview
    root.addEventListener("mousemove", (e) => {
      if (sv.dragPayload) {
        hideGemTooltip();
        return;
      }
      if (e.target.closest("button, select, input")) {
        // Keep tooltip if hovering the action button inside a cutter card, hide for board micro-buttons
        if (!e.target.closest(".sv-gem-card")) {
          hideGemTooltip();
          return;
        }
      }
      const ttTarget = e.target.closest("[data-sv-tt-kind]");
      if (!ttTarget || !ttTarget.dataset.svTtKind) {
        if (sv._hoverKey !== null) hideGemTooltip();
        return;
      }
      const spec = buildTooltipSpecFromElement(ttTarget);
      if (!spec) {
        if (sv._hoverKey !== null) hideGemTooltip();
        return;
      }
      if (sv._hoverKey === spec.hoverKey && sv.tooltipEl && !sv.tooltipEl.classList.contains("hidden")) {
        positionGemTooltip(e);
        return;
      }
      sv._hoverKey = spec.hoverKey;
      showGemTooltip(spec, e);
    });

    root.addEventListener("mouseleave", () => {
      hideGemTooltip();
    });

    // Clear tooltip & sheet preview on any inner scroll
    root.addEventListener(
      "scroll",
      () => {
        if (sv._hoverKey !== null) hideGemTooltip();
      },
      true
    );
  }

  // ==================== Public API ====================

  function init(rootEl) {
    if (!rootEl) return;
    sv.rootEl = rootEl;
    sv.showBeta = Boolean(B().getOptions?.()?.showBeta);
    injectStyles();
    ensureTooltipEl();
    buildShell();
    wireEvents();
    if (typeof B().onOptionChange === "function") {
      B().onOptionChange((key, val) => {
        if (key === "showBeta") {
          const next = Boolean(val);
          if (sv.showBeta !== next) {
            sv.showBeta = next;
            sv.supportsLoadedKey = null;
            sv.suggestedLoadedKey = null;
            if (sv.rootEl && sv.rootEl.classList.contains("active")) {
              renderCutterTabsAndToolbars();
              if (sv.rightMode === "supports") loadCompatibleSupports(sv.selectedGroupIdx, true);
              else if (sv.rightMode === "suggested") loadSuggestedSkills(true);
              else loadActiveGems(true);
            }
          }
        }
      });
    }
    sv.initialized = true;
    render();
  }

  function render() {
    if (!sv.initialized || !sv.rootEl) return;
    hideGemTooltip();

    const st = B().getState ? B().getState() : null;
    const rev = getBuildRev();
    const bName = st?.buildName || null;
    const buildChanged = Boolean(bName && sv.lastBuildName && bName !== sv.lastBuildName);
    if (bName) sv.lastBuildName = bName;

    if (rev !== sv.lastRev || buildChanged) {
      sv.lastRev = rev;
      sv.supportsCache.clear();
      sv.suggestedCache.clear();
      sv.supportsLoadedKey = null;
      sv.suggestedLoadedKey = null;
    }

    const groups = getGroups();
    if (buildChanged || !groups.length) {
      sv._supportReqSeq++;
      sv._suggestReqSeq++;
      sv.supportsLoading = false;
      sv.suggestedLoading = false;
      sv.compatibleSupports = [];
      sv.suggestedSkills = [];
      if (!groups.length) {
        sv.selectedGroupIdx = null;
      }
    }
    if (groups.length) {
      const hasSel = groups.some((g) => getGroupIdx(g) === sv.selectedGroupIdx);
      if (buildChanged || !hasSel) {
        const mainGrp = groups.find((g) => g.isMain) || groups[0];
        sv.selectedGroupIdx = getGroupIdx(mainGrp);
        sv.selectedSocketIdx = 1;
      }
    }

    renderBoard();
    renderInspector();
    renderCutterTabsAndToolbars();

    if (sv.rightMode === "cut" && (!sv.activeGemsLoaded || sv.activeGemsBeta !== sv.showBeta)) {
      loadActiveGems(false);
    }

    if (!groups.length) return;

    const activeGrp = getSelectedGroup();
    const activeGrpIdx = activeGrp ? getGroupIdx(activeGrp) : sv.selectedGroupIdx;
    const supKey = `${rev}:${activeGrpIdx}:${sv.selectedSocketIdx || 1}:${sv.showBeta ? 1 : 0}`;
    if (sv.rightMode === "supports" && activeGrpIdx && sv.supportsLoadedKey !== supKey) {
      loadCompatibleSupports(activeGrpIdx, false);
    }

    const sugKey = `${rev}:${sv.showBeta ? 1 : 0}`;
    if (sv.rightMode === "suggested" && sv.suggestedLoadedKey !== sugKey) {
      loadSuggestedSkills(false);
    }
  }

  window.SkillsView = { init, render, toggleSpiritPopover, refreshSpiritPopover };
})();
