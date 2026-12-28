// Path of Exile 2 — Build Studio: 1:1 Official Passive Skill Tree Canvas Renderer
// Exports window.TreeView = { init(rootEl), render(), onActivated() }
// Relies on window.StudioBridge exposed by app.js and official WebP sprite atlases
// served at /api/tree/manifest, /api/tree/atlas/<file>, and /api/tree/bg/<key>.

(() => {
  "use strict";

  const B = () => window.StudioBridge || {};
  const esc = (s) => (B().esc ? B().esc(s) : String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])));
  const fmtNum = (n) => (B().fmtNum ? B().fmtNum(n) : String(Math.round(Number(n) || 0)));
  const fmtPct = (n, showPlus = true) => (B().fmtPct ? B().fmtPct(n, showPlus) : `${showPlus && n > 0 ? "+" : ""}${(Number(n) || 0).toFixed(1)}%`);

  const PI2 = Math.PI * 2;
  const DEFAULT_ORBIT_RADII = [0, 82, 162, 335, 493, 662, 846, 251, 1080, 1322];

  const FALLBACK_CLASSES = [
    { id: 1, name: "Ranger", ascendancies: [{ id: 1, name: "Deadeye" }, { id: 2, name: "Pathfinder" }] },
    { id: 2, name: "Huntress", ascendancies: [{ id: 1, name: "Amazon" }, { id: 2, name: "Spirit Walker" }, { id: 3, name: "Ritualist" }] },
    { id: 3, name: "Warrior", ascendancies: [{ id: 1, name: "Titan" }, { id: 2, name: "Warbringer" }, { id: 3, name: "Smith of Kitava" }] },
    { id: 4, name: "Duelist", ascendancies: [{ id: 1, name: "Master at Arms" }, { id: 2, name: "Knight" }] },
    { id: 5, name: "Mercenary", ascendancies: [{ id: 1, name: "Tactician" }, { id: 2, name: "Witchhunter" }, { id: 3, name: "Gemling Legionnaire" }] },
    { id: 6, name: "Druid", ascendancies: [{ id: 1, name: "Oracle" }, { id: 2, name: "Shaman" }] },
    { id: 7, name: "Witch", ascendancies: [{ id: 1, name: "Infernalist" }, { id: 2, name: "Blood Mage" }, { id: 3, name: "Lich" }, { id: 4, name: "Abyssal Lich" }] },
    { id: 8, name: "Sorceress", ascendancies: [{ id: 1, name: "Stormweaver" }, { id: 2, name: "Chronomancer" }, { id: 3, name: "Disciple of Varashta" }] },
    { id: 9, name: "Shadow", ascendancies: [{ id: 1, name: "Assassin" }, { id: 2, name: "Infiltrator" }] },
    { id: 10, name: "Monk", ascendancies: [{ id: 1, name: "Martial Artist" }, { id: 2, name: "Invoker" }, { id: 3, name: "Acolyte of Chayula" }] },
  ];

  const TYPE_LABELS = {
    K: "Keystone",
    N: "Notable",
    J: "Jewel Socket",
    C: "Class Start",
    A: "Ascendancy Start",
    S: "Passive",
  };

  // Exact PoE 2 / PassiveTree.lua GetNodeTargetSize half-extents (multiplied by scaleImage).
  // In PassiveTreeView.lua:DrawAsset, width/height are half-sizes (drawn 2*w x 2*h).
  function getNodeRadii(node, scaleImage) {
    const s = scaleImage || 1;
    if (node.t === "A") {
      return { iconR: 0, frameR: 50 * s };
    }
    if (node.t === "K") {
      return { iconR: 82 * s, frameR: 120 * s };
    }
    if (node.t === "J") {
      return { iconR: 0, frameR: 76 * s };
    }
    if (node.t === "C") {
      return { iconR: 0, frameR: 54 * s };
    }
    if (node.asc) {
      if (node.t === "N") {
        return { iconR: 54 * s, frameR: 100 * s };
      }
      return { iconR: 37 * s, frameR: 80 * s };
    }
    if (node.t === "N") {
      return { iconR: 54 * s, frameR: 80 * s };
    }
    return { iconR: 37 * s, frameR: 54 * s };
  }

  const tv = {
    rootEl: null,
    canvas: null,
    ctx: null,
    tooltipEl: null,
    initialized: false,
    activated: false,
    graphLoading: false,
    graphLoaded: false,

    // Tree graph data
    scaleImage: 1,
    orbitRadii: DEFAULT_ORBIT_RADII.slice(),
    nodes: [],
    nodeMap: new Map(), // String(id) -> node
    edges: [],
    groups: [],
    groupMap: new Map(), // String(id) -> group
    allocSet: new Set(), // Set<string>
    canAllocSet: new Set(), // Set<string> (unallocated frontier adjacent to allocSet)
    jewelMap: new Map(), // String(nodeId) -> { itemId, name, title, rarity, baseName, mods }
    lastBuildName: null,
    lastTreeVersion: null,
    classes: FALLBACK_CLASSES,
    hasRichClassBg: false,
    bounds: { minX: -24000, maxX: 24000, minY: -24000, maxY: 24000, span: 48000 },
    curClassId: null,
    curClassName: "",
    curAscId: 0,
    curAscName: "None",

    // Sprite Atlas & Background Cache
    manifest: null,
    manifestLoading: false,
    bgKeyLookup: new Map(), // lowercase -> exact manifest key
    atlasImages: Object.create(null), // filename -> HTMLImageElement | HTMLCanvasElement
    bgImages: Object.create(null), // key -> HTMLImageElement | "loading" | "failed"

    // Camera state
    cam: { x: 0, y: 0, scale: 0.04 },
    camAnim: null,
    viewW: 800,
    viewH: 600,
    dpr: 1,
    hasFittedInitial: false,
    sideCollapsed: false,

    // Pointer / drag state
    dragging: false,
    dragStartX: 0,
    dragStartY: 0,
    dragCamX: 0,
    dragCamY: 0,
    dragDist: 0,
    lastMouseX: 0,
    lastMouseY: 0,

    // Hover & Selection & Path preview
    hoveredNodeId: null,
    selectedNodeId: null,
    hoverPathIds: [],
    hoverPathSet: new Set(),
    hoverPathEdgeSet: new Set(),
    hoverDetail: null,
    hoverIsRefund: false,
    hoverTimer: null,
    detailCache: new Map(), // `${rev}:${nodeId}` -> detail
    detailInFlight: new Map(), // `${rev}:${nodeId}` -> Promise
    lastBuildRev: -1,

    // Search
    searchQuery: "",
    searchMatches: [],
    searchMatchSet: new Set(),
    searchCursor: 0,

    // Locate beacon animation
    locateTarget: null,
    pendingLocateNodeId: null,
    pendingSearchQuery: null,

    // Auto-Suggested Tree Modifiers (right panel) + Node Power Heatmap map
    rankFocus: "overall",
    rankRange: 10,
    rankSearch: "",
    rankedNodes: [],
    powerMap: new Map(), // nodeId -> { off, def, intensity }
    rankingLoading: false,
    rankCache: new Map(),
    rankLoadedKey: null,
    rankTimer: null,
    _rankReqSeq: 0,
    previewCardNodeId: null,

    // Render loop
    rafId: null,
    needsDraw: true,
    resizeObserver: null,
    optionUnsub: null,
  };

  function getTreeOptions() {
    const raw = (B().getOptions && B().getOptions()) || {};
    return {
      showAscBg: raw.treeShowAscBg !== false,
      showGroupArt: raw.treeShowGroupArt !== false,
      showNodePower: raw.treeShowNodePower === true,
      showLabels: raw.treeShowLabels === true,
    };
  }

  function injectStyles() {
    if (document.getElementById("tree-view-styles")) return;
    const style = document.createElement("style");
    style.id = "tree-view-styles";
    style.textContent = `
      .tv-workspace {
        display: grid;
        grid-template-columns: minmax(0, 2.08fr) minmax(335px, 1fr);
        gap: 10px;
        width: 100%;
        height: 100%;
        min-height: 0;
        overflow: hidden;
      }
      .tv-workspace.side-collapsed {
        grid-template-columns: minmax(0, 1fr);
      }
      .tv-workspace.side-collapsed .tv-side-panel {
        display: none;
      }
      .tv-canvas-panel {
        position: relative;
        display: flex;
        flex-direction: column;
        min-height: 0;
        overflow: hidden;
        background: radial-gradient(circle at 50% 48%, #121114 0%, #09090c 58%, #050507 100%);
      }
      .tv-overlay-bar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        flex-wrap: wrap;
        padding: 7px 10px;
        background: rgba(11, 11, 14, 0.95);
        border-bottom: 1px solid var(--border-gold);
        z-index: 6;
        flex-shrink: 0;
      }
      .tv-bar-group { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
      .tv-lvl-wrap {
        display: inline-flex;
        align-items: center;
        gap: 3px;
        background: #0b0c10;
        border: 1px solid #33302b;
        border-radius: 4px;
        padding: 2px 4px;
      }
      .tv-lvl-lbl { font-size: 10.5px; color: var(--text-muted); padding: 0 3px; }
      .tv-lvl-val { font-size: 12px; font-weight: 700; color: var(--gold-bright); min-width: 22px; text-align: center; font-variant-numeric: tabular-nums; }
      .tv-points-pill {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 3px 9px;
        border-radius: 99px;
        background: rgba(214, 178, 113, 0.12);
        border: 1px solid var(--border-gold);
        font-size: 11px;
        color: var(--text-main);
        font-variant-numeric: tabular-nums;
        white-space: nowrap;
      }
      .tv-points-pill b { color: var(--gold-bright); }
      .tv-points-pill.over-budget {
        background: rgba(240, 101, 101, 0.16);
        border-color: rgba(240, 101, 101, 0.65);
        color: #ffbbbb;
      }
      .tv-points-pill.over-budget b { color: #ff8e8e; }
      .tv-quick-pills {
        display: inline-flex;
        align-items: center;
        gap: 3px;
        flex-wrap: wrap;
      }
      .tv-qpill {
        background: #141824;
        border: 1px solid #2b3145;
        color: var(--text-muted);
        border-radius: 99px;
        padding: 2px 7px;
        font-size: 10px;
        font-weight: 600;
        cursor: pointer;
        transition: all 0.12s;
      }
      .tv-qpill:hover { border-color: var(--border-gold); color: #fff; }
      .tv-qpill.active {
        background: rgba(214, 178, 113, 0.2);
        border-color: var(--gold);
        color: var(--gold-bright);
      }
      .tv-search-wrap { display: inline-flex; align-items: center; gap: 4px; min-width: 195px; }
      .tv-match-badge { font-size: 10.5px; color: var(--gold-bright); white-space: nowrap; font-variant-numeric: tabular-nums; }
      .tv-canvas-stage { position: relative; flex: 1; min-height: 0; overflow: hidden; }
      .tv-canvas { display: block; width: 100%; height: 100%; cursor: grab; }
      .tv-canvas.dragging { cursor: grabbing; }
      .tv-canvas.hovering { cursor: pointer; }
      .tv-canvas-hud {
        position: absolute;
        left: 10px;
        bottom: 10px;
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 4px 10px;
        border-radius: 5px;
        background: rgba(9, 9, 12, 0.84);
        border: 1px solid rgba(185, 148, 86, 0.28);
        font-size: 10.5px;
        color: var(--text-muted);
        pointer-events: none;
      }
      .tv-hud-dot { display: inline-block; width: 8px; height: 8px; border-radius: 50%; margin-right: 4px; vertical-align: middle; }
      .tv-canvas-loading {
        position: absolute;
        inset: 0;
        display: flex;
        align-items: center;
        justify-content: center;
        background: rgba(6, 7, 10, 0.78);
        color: var(--gold-bright);
        font-family: Georgia, serif;
        font-size: 14px;
        z-index: 5;
      }

      /* Right Panel: Suggested Tree Modifiers & Selected Node Inspector */
      .tv-side-panel { display: flex; flex-direction: column; min-height: 0; overflow: hidden; }
      .tv-inspector-box {
        padding: 8px 10px;
        border-bottom: 1px solid var(--border-gold);
        background: linear-gradient(180deg, rgba(46, 38, 22, 0.28) 0%, #10131b 100%);
        flex-shrink: 0;
      }
      .tv-insp-top { display: flex; align-items: flex-start; justify-content: space-between; gap: 8px; }
      .tv-insp-name { font-family: Georgia, serif; font-size: 13.5px; font-weight: 700; color: var(--gold-bright); }
      .tv-insp-type {
        font-size: 10px;
        padding: 1px 6px;
        border-radius: 3px;
        background: #1a2030;
        border: 1px solid #35405c;
        color: #b5c6e8;
        white-space: nowrap;
      }
      .tv-insp-type.K { border-color: var(--gold); color: var(--gold-bright); background: rgba(214, 178, 113, 0.14); }
      .tv-insp-type.J { border-color: var(--soulcore); color: var(--soulcore); background: rgba(96, 216, 216, 0.12); }
      .tv-insp-type.A, .tv-insp-type.asc { border-color: #c88cf5; color: #e2b8ff; background: rgba(198, 118, 240, 0.14); }
      .tv-insp-stats { margin-top: 5px; font-size: 11px; color: #9fb0e0; line-height: 1.35; max-height: 84px; overflow-y: auto; }
      .tv-insp-deltas { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 6px; }
      .tv-insp-actions { display: flex; align-items: center; justify-content: space-between; gap: 6px; margin-top: 7px; }
      .tv-attr-switch {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 6px;
        margin-top: 6px;
        padding: 5px 7px;
        border-radius: 4px;
        background: rgba(16, 19, 28, 0.88);
        border: 1px solid rgba(214, 178, 113, 0.28);
      }
      .tv-attr-lbl { font-size: 10.5px; color: var(--text-muted); font-weight: 600; }
      .tv-attr-btns { display: inline-flex; gap: 4px; }
      .tv-attr-btn {
        font-size: 10.5px;
        font-weight: 700;
        padding: 2px 9px;
        border-radius: 3px;
        border: 1px solid #353b4d;
        background: #141824;
        color: #b8c2db;
        cursor: pointer;
        transition: all 0.12s;
      }
      .tv-attr-btn:hover { border-color: var(--border-gold-bright); color: #fff; }
      .tv-attr-btn.str.active { background: rgba(214, 78, 56, 0.24); border-color: #e66b55; color: #ffb3a6; }
      .tv-attr-btn.dex.active { background: rgba(70, 196, 114, 0.22); border-color: #5bd98b; color: #b5ffd0; }
      .tv-attr-btn.int.active { background: rgba(74, 146, 240, 0.24); border-color: #6ea8ff; color: #bed9ff; }
      .tv-unlock-box {
        margin-top: 6px;
        padding: 6px 8px;
        border-radius: 4px;
        background: rgba(54, 38, 14, 0.42);
        border: 1px solid rgba(236, 176, 72, 0.48);
        font-size: 11px;
        line-height: 1.36;
      }
      .tv-unlock-box.locked {
        background: linear-gradient(180deg, rgba(78, 48, 14, 0.48) 0%, rgba(36, 22, 10, 0.62) 100%);
        border-color: rgba(244, 184, 76, 0.72);
      }
      .tv-unlock-box.quest {
        background: rgba(34, 48, 30, 0.42);
        border-color: rgba(120, 204, 134, 0.45);
      }
      .tv-unlock-box.asc {
        background: rgba(56, 28, 76, 0.38);
        border-color: rgba(200, 140, 245, 0.50);
      }
      .tv-unlock-hdr {
        font-weight: 700;
        color: #f6c96b;
        margin-bottom: 2px;
      }
      .tv-unlock-box.quest .tv-unlock-hdr { color: #a7ebae; }
      .tv-unlock-box.asc .tv-unlock-hdr { color: #e2b8ff; }
      .tv-unlock-where { color: #e2d8c5; }
      .tv-anoint-strip {
        margin-top: 6px;
        padding: 4px 8px;
        border-radius: 4px;
        background: linear-gradient(90deg, rgba(24, 72, 82, 0.42) 0%, rgba(44, 36, 18, 0.48) 100%);
        border: 1px solid rgba(96, 212, 212, 0.42);
        font-size: 10.8px;
        color: #9ceeee;
        line-height: 1.32;
      }
      .tv-anoint-strip b { color: #f5d89a; font-weight: 700; }
      .tv-rank-list {
        flex: 1;
        min-height: 0;
        overflow-y: auto;
        padding: 8px 10px;
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .tv-rank-card {
        background: var(--bg-card);
        border: 1px solid #262c3d;
        border-left: 3px solid #6e5a34;
        border-radius: 5px;
        padding: 7px 9px;
        display: flex;
        flex-direction: column;
        gap: 5px;
        transition: all 0.13s;
      }
      .tv-rank-card:hover { background: var(--bg-card-hover); border-color: var(--border-gold-bright); }
      .tv-rank-card.type-K { border-left-color: var(--gold-bright); }
      .tv-rank-card.type-J { border-left-color: var(--soulcore); }
      .tv-rank-card.allocated { border-left-color: var(--pos); opacity: 0.78; }
      .tv-rank-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 6px; }
      .tv-rank-title { font-size: 12.5px; font-weight: 700; color: var(--text-main); line-height: 1.2; }
      .tv-rank-meta { display: flex; align-items: center; gap: 5px; flex-wrap: wrap; margin-top: 2px; font-size: 10.5px; color: var(--text-muted); }
      .tv-cost-col { display: flex; flex-direction: column; align-items: flex-end; gap: 3px; flex-shrink: 0; }
      .tv-pts-badge {
        font-size: 10.5px;
        font-weight: 700;
        padding: 1px 6px;
        border-radius: 3px;
        background: rgba(91, 217, 139, 0.13);
        border: 1px solid rgba(91, 217, 139, 0.4);
        color: #b7f7ce;
        white-space: nowrap;
        font-variant-numeric: tabular-nums;
      }
      .tv-perpt-badge {
        font-size: 10px;
        font-weight: 600;
        color: var(--gold-bright);
        white-space: nowrap;
        font-variant-numeric: tabular-nums;
      }
      .tv-rank-badges { display: flex; flex-wrap: wrap; gap: 4px; }
      .tv-rank-stats {
        font-size: 10.5px;
        color: #9ba8d6;
        line-height: 1.3;
        overflow: hidden;
        text-overflow: ellipsis;
        display: -webkit-box;
        -webkit-line-clamp: 2;
        -webkit-box-orient: vertical;
      }
      .tv-rank-foot { display: flex; align-items: center; justify-content: flex-end; gap: 5px; }

      /* Original PoB2 Cascading Multi-Node Passive Tooltip */
      .tv-node-tooltip {
        position: fixed;
        z-index: 9998;
        width: 392px;
        max-width: 92vw;
        max-height: 86vh;
        overflow-y: auto;
        background: rgba(8, 8, 11, 0.97);
        border: 1px solid var(--border-gold-bright);
        border-radius: 5px;
        box-shadow: 0 14px 40px rgba(0, 0, 0, 0.92), 0 0 0 1px rgba(0, 0, 0, 0.7);
        pointer-events: none;
        font-size: 12px;
      }
      .tv-tt-hdr {
        padding: 8px 11px;
        text-align: center;
        border-bottom: 1px solid var(--border-gold);
        background: linear-gradient(90deg, rgba(64, 52, 24, 0.52) 0%, rgba(24, 21, 16, 0.96) 50%, rgba(64, 52, 24, 0.52) 100%);
      }
      .tv-tt-hdr.K {
        border-bottom-color: var(--gold-bright);
        background: linear-gradient(90deg, rgba(140, 94, 28, 0.58) 0%, rgba(42, 29, 12, 0.97) 50%, rgba(140, 94, 28, 0.58) 100%);
      }
      .tv-tt-hdr.J {
        border-bottom-color: var(--soulcore);
        background: linear-gradient(90deg, rgba(28, 110, 120, 0.48) 0%, rgba(14, 28, 34, 0.96) 50%, rgba(28, 110, 120, 0.48) 100%);
      }
      .tv-tt-hdr.A {
        border-bottom-color: #c88cf5;
        background: linear-gradient(90deg, rgba(96, 48, 126, 0.52) 0%, rgba(26, 16, 36, 0.97) 50%, rgba(96, 48, 126, 0.52) 100%);
      }
      .tv-tt-title { font-family: Georgia, serif; font-size: 14.5px; font-weight: 700; color: var(--gold-bright); letter-spacing: 0.01em; }
      .tv-tt-sub { font-size: 10.5px; color: var(--text-muted); margin-top: 2px; }
      .tv-tt-body { padding: 8px 11px; }
      .tv-tt-stat { color: #88a8ff; line-height: 1.38; margin-bottom: 2px; }
      .tv-tt-cascade {
        margin-top: 7px;
        padding-top: 7px;
        border-top: 1px solid rgba(214, 178, 113, 0.24);
      }
      .tv-tt-cascade-hdr {
        font-size: 11px;
        font-weight: 700;
        color: #e6d4ad;
        margin-bottom: 4px;
      }
      .tv-tt-cascade-hdr.refund { color: #f49b9b; }
      .tv-tt-cascade-node {
        margin-bottom: 4px;
        padding-left: 6px;
        border-left: 2px solid rgba(214, 178, 113, 0.35);
      }
      .tv-tt-cascade-node.major {
        border-left-color: var(--gold-bright);
      }
      .tv-tt-cascade-node.refund {
        border-left-color: rgba(232, 90, 90, 0.6);
      }
      .tv-tt-cascade-name {
        font-size: 11px;
        font-weight: 700;
        color: #dcd4c0;
      }
      .tv-tt-cascade-node.major .tv-tt-cascade-name {
        color: var(--gold-bright);
      }
      .tv-tt-cascade-sd {
        font-size: 11px;
        color: #88a8ff;
        line-height: 1.3;
      }
      .tv-tt-cascade-more {
        font-size: 10.5px;
        color: var(--text-muted);
        font-style: italic;
        margin-top: 2px;
      }
      .tv-tt-delta {
        background: #0d1017;
        border-top: 1px solid rgba(214, 178, 113, 0.26);
        padding: 7px 11px;
        font-size: 11.5px;
        font-variant-numeric: tabular-nums;
        display: flex;
        flex-direction: column;
        gap: 2px;
      }
      .tv-tt-delta-hdr {
        font-size: 11px;
        font-weight: 700;
        color: #e6d4ad;
        margin-bottom: 3px;
      }
      .tv-tt-delta-hdr.refund { color: #f49b9b; }
      .tv-tt-cmp-row {
        display: flex;
        align-items: baseline;
        gap: 5px;
        line-height: 1.32;
      }
      .tv-tt-cmp-arrow {
        font-size: 9.5px;
        flex-shrink: 0;
      }
      .tv-tt-foot {
        padding: 5px 11px 7px;
        border-top: 1px solid rgba(255, 255, 255, 0.08);
        background: rgba(14, 14, 18, 0.95);
        font-size: 11px;
        font-weight: 600;
        color: #9be8b8;
        text-align: center;
      }
      .tv-tt-foot.refund { color: #f08484; }
      .tv-tt-foot.muted { color: var(--text-muted); font-weight: 400; }
    `;
    document.head.appendChild(style);
  }

  // ---------------- Sprite Atlas & Background Loader ----------------
  function buildCircularMaskedAtlas(img, iconMap, atlasName) {
    const off = document.createElement("canvas");
    off.width = img.naturalWidth || img.width;
    off.height = img.naturalHeight || img.height;
    if (!off.width || !off.height) return img;
    const octx = off.getContext("2d");
    octx.drawImage(img, 0, 0);
    octx.globalCompositeOperation = "destination-in";
    octx.beginPath();
    let count = 0;
    if (iconMap) {
      for (const key in iconMap) {
        const entry = iconMap[key];
        if (!entry || entry[0] !== atlasName) continue;
        const x = entry[1];
        const y = entry[2];
        const w = entry[3];
        const h = entry[4];
        const cx = x + w * 0.5;
        const cy = y + h * 0.5;
        const r = Math.min(w, h) * 0.482;
        octx.moveTo(cx + r, cy);
        octx.arc(cx, cy, r, 0, PI2);
        count++;
      }
    }
    if (count === 0) {
      // Fallback 72x72 uniform grid
      const cell = 72;
      for (let gy = 0; gy < off.height; gy += cell) {
        for (let gx = 0; gx < off.width; gx += cell) {
          const cx = gx + cell * 0.5;
          const cy = gy + cell * 0.5;
          const r = cell * 0.482;
          octx.moveTo(cx + r, cy);
          octx.arc(cx, cy, r, 0, PI2);
        }
      }
    }
    octx.fillStyle = "#ffffff";
    octx.fill();
    octx.globalCompositeOperation = "source-over";
    return off;
  }

  function loadTreeManifest() {
    if (tv.manifest || tv.manifestLoading) return;
    tv.manifestLoading = true;
    fetch("/api/tree/manifest")
      .then((res) => (res.ok ? res.json() : null))
      .then((raw) => {
        tv.manifestLoading = false;
        const mf = raw && raw.result ? raw.result : raw;
        if (!mf || typeof mf !== "object") return;
        tv.manifest = mf;
        tv.bgKeyLookup.clear();
        if (Array.isArray(mf.backgrounds)) {
          for (const bk of mf.backgrounds) {
            tv.bgKeyLookup.set(String(bk).toLowerCase(), String(bk));
          }
        }
        const atlases = Array.isArray(mf.atlases) ? mf.atlases : [];
        for (const fname of atlases) {
          if (tv.atlasImages[fname]) continue;
          const img = new Image();
          img.decoding = "async";
          img.onload = () => {
            if (fname.startsWith("skills_active")) {
              tv.atlasImages[fname] = buildCircularMaskedAtlas(img, mf.activeIcons, fname);
            } else if (fname.startsWith("skills_disabled")) {
              tv.atlasImages[fname] = buildCircularMaskedAtlas(img, mf.disabledIcons, fname);
            } else {
              tv.atlasImages[fname] = img;
            }
            requestRedraw();
          };
          img.onerror = () => {
            tv.atlasImages[fname] = null;
          };
          img.src = `/api/tree/atlas/${encodeURIComponent(fname)}`;
        }
        // Pre-warm center tree wheel assets immediately
        getBgImage("BGTree");
        getBgImage("BGTreeActive");
        prewarmCurrentClassBg();
        requestRedraw();
      })
      .catch(() => {
        tv.manifestLoading = false;
      });
  }

  function resolveBgKey(rawKey) {
    if (!rawKey) return null;
    const str = String(rawKey);
    if (tv.bgKeyLookup.size > 0) {
      return tv.bgKeyLookup.get(str.toLowerCase()) || null;
    }
    return str;
  }

  function getBgImage(rawKey) {
    const key = resolveBgKey(rawKey);
    if (!key) return null;
    const existing = tv.bgImages[key];
    if (existing === "loading" || existing === "failed") return null;
    if (existing) return existing;
    tv.bgImages[key] = "loading";
    const img = new Image();
    img.decoding = "async";
    img.onload = () => {
      tv.bgImages[key] = img;
      requestRedraw();
    };
    img.onerror = () => {
      tv.bgImages[key] = "failed";
    };
    img.src = `/api/tree/bg/${encodeURIComponent(key)}`;
    return null;
  }

  function prewarmCurrentClassBg() {
    const cls = getCurrentClassObj();
    if (cls?.background?.image) getBgImage(cls.background.image);
    else if (tv.curClassName) getBgImage(`Classes${tv.curClassName}`);
    const asc = getCurrentAscObj(cls);
    if (asc?.background?.image) getBgImage(asc.background.image);
    else if (tv.curAscName && tv.curAscName !== "None") getBgImage(`Classes${tv.curAscName}`);
  }

  function getFrameEntry(name) {
    const frames = tv.manifest?.frames;
    if (!frames || !name) return null;
    return frames[name] || frames[String(name).toLowerCase()] || null;
  }

  function getNodeFrameEntry(node, state) {
    // state: "alloc" | "path" | "canAlloc" | "unalloc"
    const isCan = state === "path" || state === "canAlloc";
    if (node.t === "A") {
      return getFrameEntry("AscendancyMiddle");
    }
    if (node.nodeOverlay) {
      const ovKey = state === "alloc" ? node.nodeOverlay.alloc : (isCan ? node.nodeOverlay.path : node.nodeOverlay.unalloc);
      const found = getFrameEntry(ovKey);
      if (found) return found;
    }
    if (node.t === "K") {
      return getFrameEntry(
        state === "alloc" ? "KeystoneFrameAllocated" : (isCan ? "KeystoneFrameCanAllocate" : "KeystoneFrameUnallocated")
      );
    }
    if (node.t === "J") {
      return getFrameEntry(
        state === "alloc" ? "JewelFrameAllocated" : (isCan ? "JewelFrameCanAllocate" : "JewelFrameUnallocated")
      );
    }
    if (node.asc) {
      const sz = node.t === "N" ? "Large" : "Small";
      const suffix = state === "alloc" ? "Allocated" : (isCan ? "CanAllocate" : "Normal");
      const ascFrame = getFrameEntry(`${node.asc}Frame${sz}${suffix}`);
      if (ascFrame) return ascFrame;
    }
    if (node.t === "N") {
      return getFrameEntry(
        state === "alloc" ? "NotableFrameAllocated" : (isCan ? "NotableFrameCanAllocate" : "NotableFrameUnallocated")
      );
    }
    return getFrameEntry(
      state === "alloc" ? "PSSkillFrameActive" : (isCan ? "PSSkillFrameHighlighted" : "PSSkillFrame")
    );
  }

  function getNodeIconEntry(node, useActive) {
    if (!tv.manifest || !node.iconKey) return null;
    if (useActive) {
      return tv.manifest.activeIcons?.[node.iconKey] || tv.manifest.disabledIcons?.[node.iconKey] || null;
    }
    return tv.manifest.disabledIcons?.[node.iconKey] || tv.manifest.activeIcons?.[node.iconKey] || null;
  }

  // ---------------- Graph Normalization & Helpers ----------------
  function normType(raw, nodeObj = null) {
    const s = String(raw || "S").toUpperCase();
    const isAscStart = Boolean(nodeObj && (nodeObj.isAscStart || nodeObj.isAscendancyStart));
    const hasAsc = Boolean(nodeObj && (nodeObj.asc || nodeObj.ascendancyName || nodeObj.ascendancy));
    if (s === "A" || s === "ASCENDCLASSSTART" || isAscStart) return "A";
    if (s === "K" || s.startsWith("KEY")) return "K";
    if (s === "N" || s.startsWith("NOT")) return "N";
    if (s === "J" || s.includes("JEWEL") || s.includes("SOCK")) return "J";
    if (s === "C" || s.includes("START") || s === "CLASS") {
      return hasAsc ? "A" : "C";
    }
    return "S";
  }

  function edgeKey(a, b) {
    const sa = String(a);
    const sb = String(b);
    return sa < sb ? `${sa}|${sb}` : `${sb}|${sa}`;
  }

  function getBuildRev() {
    return B().getState?.()?.outputRevision ?? 0;
  }

  function getBaseStats() {
    return B().getState?.()?.stats || {};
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

  function extractNodeDeltas(raw) {
    const d = raw?.delta || raw || {};
    const base = getBaseStats();
    const hitFlat = Number(d.hitDps ?? d.hitDpsDelta ?? 0);
    const dotFlat = Number(d.dotDps ?? d.dotDpsDelta ?? 0);
    const bleedFlat = Number(d.bleedDps ?? raw?.bleedDps ?? 0);
    const bleedDmgFlat = Number(d.bleedDamage ?? 0);
    const bleedChanceFlat = Number(d.bleedChance ?? raw?.bleedChance ?? 0);
    const bleedDurFlat = Number(d.bleedDuration ?? raw?.bleedDuration ?? 0);
    const poisonFlat = Number(d.poisonDps ?? 0);
    const igniteFlat = Number(d.igniteDps ?? 0);
    const combFlat = Number(d.dps ?? d.combinedDps ?? d.dpsDelta ?? 0);
    const lifeFlat = Number(d.life ?? d.lifeDelta ?? 0);
    const lifeRegenFlat = Number(d.lifeRegen ?? 0);
    const manaRegenFlat = Number(d.manaRegen ?? 0);
    const esRegenFlat = Number(d.esRegen ?? 0);
    const moveSpeedFlat = Number(d.moveSpeed ?? 0);
    const armFlat = Number(d.armour ?? d.armourDelta ?? 0);
    const evaFlat = Number(d.evasion ?? d.evasionDelta ?? 0);
    const esFlat = Number(d.es ?? d.energyShield ?? d.esDelta ?? 0);
    const ehpFlat = Number(d.ehp ?? d.ehpDelta ?? 0);
    const resFlat = Number(d.resGain ?? d.resDelta ?? ((d.fireRes || 0) + (d.coldRes || 0) + (d.lightRes || 0) + (d.chaosRes || 0)));

    return {
      hitFlat,
      dotFlat,
      bleedFlat,
      bleedDmgFlat,
      bleedChanceFlat,
      bleedDurFlat,
      poisonFlat,
      igniteFlat,
      combFlat,
      lifeFlat,
      lifeRegenFlat,
      manaRegenFlat,
      esRegenFlat,
      moveSpeedFlat,
      armFlat,
      evaFlat,
      esFlat,
      ehpFlat,
      resFlat,
      hitPct: resolvePct(d.hitDpsPct ?? d.hitPct, hitFlat, base.hitDps),
      dotPct: resolvePct(d.dotDpsPct ?? d.dotPct, dotFlat, base.dotDps),
      bleedPct: resolvePct(d.bleedDpsPct ?? raw?.bleedDpsPct, bleedFlat, base.bleedDps),
      bleedDmgPct: resolvePct(d.bleedDamagePct ?? raw?.bleedDamagePct, bleedDmgFlat, base.bleedDamage),
      bleedDurPct: resolvePct(d.bleedDurationPct, bleedDurFlat, base.bleedDuration),
      combPct: resolvePct(d.dpsPct ?? d.combinedDpsPct, combFlat, base.combinedDps),
      lifePct: resolvePct(d.lifePct, lifeFlat, base.life),
      armPct: resolvePct(d.armourPct, armFlat, base.armour),
      evaPct: resolvePct(d.evasionPct, evaFlat, base.evasion),
      esPct: resolvePct(d.esPct ?? d.energyShieldPct, esFlat, base.es ?? base.energyShield),
      ehpPct: resolvePct(d.ehpPct, ehpFlat, base.ehp),
    };
  }

  function normalizeClasses(raw, preserveExistingBg = false) {
    if (!raw) return tv.classes || FALLBACK_CLASSES;
    const prevByName = new Map();
    if (preserveExistingBg && Array.isArray(tv.classes)) {
      for (const c of tv.classes) {
        prevByName.set(String(c.name || "").toLowerCase(), c);
      }
    }

    const mapAsc = (a, ai, prevAscList) => {
      const name = typeof a === "string" ? a : (a.name || String(a));
      const prevAsc = prevAscList?.find((p) => String(p.name || "").toLowerCase() === name.toLowerCase());
      return {
        id: typeof a === "string" ? ai + 1 : (a.id ?? ai + 1),
        name,
        startNodeId: (typeof a === "object" && a.startNodeId != null) ? a.startNodeId : prevAsc?.startNodeId,
        background: (typeof a === "object" && a.background) ? a.background : prevAsc?.background || null,
      };
    };

    if (Array.isArray(raw)) {
      return raw.map((c, idx) => {
        const name = c.name || String(c);
        const prev = prevByName.get(name.toLowerCase());
        return {
          id: c.id ?? idx,
          name,
          startNodeId: c.startNodeId != null ? c.startNodeId : prev?.startNodeId,
          background: c.background || prev?.background || null,
          ascendancies: Array.isArray(c.ascendancies)
            ? c.ascendancies.map((a, ai) => mapAsc(a, ai, prev?.ascendancies))
            : (prev?.ascendancies || []),
        };
      });
    }
    if (typeof raw === "object") {
      return Object.keys(raw).map((name, idx) => {
        const prev = prevByName.get(name.toLowerCase());
        return {
          id: idx,
          name,
          startNodeId: prev?.startNodeId,
          background: prev?.background || null,
          ascendancies: (raw[name] || []).map((a, ai) => mapAsc(a, ai, prev?.ascendancies)),
        };
      });
    }
    return FALLBACK_CLASSES;
  }

  function getCurrentClassObj() {
    if (!Array.isArray(tv.classes) || !tv.classes.length) return null;
    if (tv.curClassId != null) {
      const byId = tv.classes.find((c) => Number(c.id) === Number(tv.curClassId));
      if (byId) return byId;
    }
    if (tv.curClassName) {
      const low = tv.curClassName.toLowerCase();
      const byName = tv.classes.find((c) => String(c.name || "").toLowerCase() === low);
      if (byName) return byName;
    }
    return tv.classes[0];
  }

  function getCurrentAscObj(clsObj = null) {
    const cls = clsObj || getCurrentClassObj();
    if (!cls || !Array.isArray(cls.ascendancies)) return null;
    if (tv.curAscName && tv.curAscName !== "None") {
      const low = tv.curAscName.toLowerCase();
      const byName = cls.ascendancies.find((a) => String(a.name || "").toLowerCase() === low);
      if (byName) return byName;
    }
    if (tv.curAscId && Number(tv.curAscId) > 0) {
      const byId = cls.ascendancies.find((a) => Number(a.id) === Number(tv.curAscId));
      if (byId) return byId;
    }
    return null;
  }

  function rebuildCanAllocSet() {
    tv.canAllocSet.clear();
    if (!tv.allocSet.size || !tv.edges.length) return;
    for (let i = 0; i < tv.edges.length; i++) {
      const e = tv.edges[i];
      const aAlloc = tv.allocSet.has(e.a);
      const bAlloc = tv.allocSet.has(e.b);
      if (aAlloc && !bAlloc) tv.canAllocSet.add(e.b);
      else if (bAlloc && !aAlloc) tv.canAllocSet.add(e.a);
    }
  }

  function syncJewelMap(jewelsObj) {
    tv.jewelMap.clear();
    if (!jewelsObj || typeof jewelsObj !== "object") return;
    for (const [nid, info] of Object.entries(jewelsObj)) {
      if (info && typeof info === "object") {
        tv.jewelMap.set(String(nid), info);
      }
    }
  }

  function syncAllocFromState(explicitAllocIds = null, explicitJewels = null, explicitTreeVersion = null) {
    const st = B().getState ? B().getState() : null;
    const rev = st?.outputRevision ?? 0;
    const revChanged = rev !== tv.lastBuildRev;
    const curBuildName = st?.buildName || null;
    const buildChanged = Boolean(curBuildName && tv.lastBuildName && curBuildName !== tv.lastBuildName);
    if (curBuildName) tv.lastBuildName = curBuildName;

    const ch = st?.character || {};
    const tr = st?.tree || {};
    const nextTreeVer = explicitTreeVersion || tr.treeVersion || null;
    const treeVersionChanged = Boolean(nextTreeVer && tv.lastTreeVersion && nextTreeVer !== tv.lastTreeVersion);
    if (nextTreeVer) tv.lastTreeVersion = nextTreeVer;

    const prevClassId = tv.curClassId;
    const nextClassId = (ch.classId != null || tr.classId != null) ? (ch.classId ?? tr.classId) : prevClassId;
    const classChanged = prevClassId !== null && nextClassId !== null && nextClassId !== prevClassId;

    if (revChanged || buildChanged || treeVersionChanged || classChanged) {
      tv.lastBuildRev = rev;
      tv.detailCache.clear();
      tv.detailInFlight.clear();
      tv.rankCache.clear();
      tv.rankLoadedKey = null;
    }
    if (buildChanged || treeVersionChanged) {
      tv.selectedNodeId = null;
      tv.hoveredNodeId = null;
      tv.hoverDetail = null;
      clearPathPreview();
      hideNodeTooltip();
    }
    if (buildChanged || treeVersionChanged || classChanged) {
      tv.graphLoaded = false;
    }
    if (buildChanged || treeVersionChanged) {
      tv.hasFittedInitial = false;
    }

    if (ch.classId != null || tr.classId != null) tv.curClassId = ch.classId ?? tr.classId;
    if (ch.className || tr.className) tv.curClassName = ch.className || tr.className;
    if (ch.ascendClassId != null || tr.ascendClassId != null) tv.curAscId = ch.ascendClassId ?? tr.ascendClassId;
    if (ch.ascendClassName || tr.ascendClassName) tv.curAscName = ch.ascendClassName || tr.ascendClassName;

    const ids = explicitAllocIds || tr.allocIds || st?.allocIds || null;
    if (Array.isArray(ids)) {
      tv.allocSet = new Set(ids.map((id) => String(id)));
      rebuildCanAllocSet();
    }
    if (explicitJewels !== null && explicitJewels !== undefined) {
      syncJewelMap(explicitJewels);
    } else if (tr.jewels && typeof tr.jewels === "object") {
      syncJewelMap(tr.jewels);
    } else if (buildChanged) {
      tv.jewelMap.clear();
    }
    if (tv.nodes.length > 0) {
      for (let i = 0; i < tv.nodes.length; i++) {
        const node = tv.nodes[i];
        if (!node.attr) continue;
        node.name = node.baseName ?? node.name;
        node.stats = Array.isArray(node.baseStats) ? node.baseStats.slice() : node.stats;
        node.icon = node.baseIcon ?? "";
        node.iconKey = node.baseIconKey ?? "";
        node.searchBlob = `${node.name} ${node.asc} ${node.stats.join(" ")} ${node.unlockHint || ""} ${node.recipe ? node.recipe.join(" ") : ""}`.toLowerCase();
      }
      if (tr.attrNodes && typeof tr.attrNodes === "object") {
        for (const [nid, info] of Object.entries(tr.attrNodes)) {
          const node = tv.nodeMap.get(String(nid));
          if (!node || !info) continue;
          if (info.dn) node.name = String(info.dn);
          if (Array.isArray(info.sd)) node.stats = info.sd.map(String);
          if (info.icon) {
            node.icon = String(info.icon);
            node.iconKey = node.icon.toLowerCase();
          }
          node.searchBlob = `${node.name} ${node.asc} ${node.stats.join(" ")} ${node.unlockHint || ""} ${node.recipe ? node.recipe.join(" ") : ""}`.toLowerCase();
        }
      }
    }
    const cls = tr.classes;
    if (Array.isArray(cls) && cls.length > 0) {
      tv.classes = normalizeClasses(cls, true);
    }
    prewarmCurrentClassBg();
    return { revChanged, buildChanged, treeVersionChanged, classChanged };
  }

  function buildArcGeometry(cx, cy, r, ax, ay, bx, by) {
    const a1 = Math.atan2(ay - cy, ax - cx);
    const a2 = Math.atan2(by - cy, bx - cx);
    const diff = ((a2 - a1) % PI2 + PI2) % PI2;
    let start, end;
    if (diff <= Math.PI) {
      start = a1;
      end = a1 + diff;
    } else {
      start = a2;
      end = a2 + (PI2 - diff);
    }
    const sx = cx + Math.cos(start) * r;
    const sy = cy + Math.sin(start) * r;

    // Tight-enough bounding box for fast frustum culling (endpoints + midpoint of arc)
    const mid = (start + end) * 0.5;
    const mx = cx + Math.cos(mid) * r;
    const my = cy + Math.sin(mid) * r;
    const pad = 40 * tv.scaleImage;
    const minX = Math.min(ax, bx, mx) - pad;
    const maxX = Math.max(ax, bx, mx) + pad;
    const minY = Math.min(ay, by, my) - pad;
    const maxY = Math.max(ay, by, my) + pad;

    return { kind: "arc", cx, cy, r, start, end, sx, sy, minX, maxX, minY, maxY };
  }

  function computeEdgeGeometry(na, nb, orbitVal) {
    const s = tv.scaleImage || 1;
    const ax = na.x, ay = na.y, bx = nb.x, by = nb.y;
    const orb = Number(orbitVal) || 0;

    // Case 1: Explicit curved orbital connection (PassiveTree.lua:660-687)
    if (orb !== 0) {
      const absOrb = Math.abs(orb);
      const rawR = tv.orbitRadii[absOrb];
      if (rawR && rawR > 0) {
        const r = rawR * s;
        const dx = bx - ax;
        const dy = by - ay;
        const dist = Math.hypot(dx, dy);
        if (dist > 0.001 && dist < r * 2 - 0.001) {
          const perp = Math.sqrt(Math.max(0, r * r - (dist * dist) * 0.25)) * (orb > 0 ? 1 : -1);
          const cx = ax + dx * 0.5 + perp * (dy / dist);
          const cy = ay + dy * 0.5 - perp * (dx / dist);
          return buildArcGeometry(cx, cy, r, ax, ay, bx, by);
        }
      }
    }

    // Case 2: Same group & same orbit curved ring (PassiveTree.lua:711-742)
    if (orb === 0 && na.group != null && na.group === nb.group && na.orbit != null && na.orbit === nb.orbit && na.orbit > 0) {
      const grp = tv.groupMap.get(String(na.group));
      const rawR = tv.orbitRadii[na.orbit];
      if (grp && rawR && rawR > 0) {
        const r = rawR * s;
        const cx = grp.x * s;
        const cy = grp.y * s;
        const da = Math.hypot(ax - cx, ay - cy);
        const db = Math.hypot(bx - cx, by - cy);
        if (Math.abs(da - r) < r * 0.12 && Math.abs(db - r) < r * 0.12) {
          return buildArcGeometry(cx, cy, r, ax, ay, bx, by);
        }
      }
    }

    // Case 3: Straight connector
    return {
      kind: "line",
      ax,
      ay,
      bx,
      by,
      minX: Math.min(ax, bx),
      maxX: Math.max(ax, bx),
      minY: Math.min(ay, by),
      maxY: Math.max(ay, by),
    };
  }

  function normalizeGraph(data) {
    tv.nodes = [];
    tv.nodeMap.clear();
    tv.edges = [];
    tv.groups = [];
    tv.groupMap.clear();

    tv.scaleImage = Number(data?.scaleImage) > 0 ? Number(data.scaleImage) : 1;
    if (Array.isArray(data?.orbitRadii) && data.orbitRadii.length > 0) {
      tv.orbitRadii = data.orbitRadii.map((v) => Number(v) || 0);
    } else {
      tv.orbitRadii = DEFAULT_ORBIT_RADII.slice();
    }

    // Parse groups
    const rawGroups = data?.groups || [];
    const groupList = Array.isArray(rawGroups) ? rawGroups : Object.values(rawGroups);
    for (const rg of groupList) {
      if (!rg || rg.id == null) continue;
      const g = {
        id: String(rg.id),
        x: Number(rg.x) || 0,
        y: Number(rg.y) || 0,
        bg: rg.bg || rg.background || null,
      };
      tv.groups.push(g);
      tv.groupMap.set(g.id, g);
    }

    // Parse nodes
    const rawNodes = data?.nodes || [];
    const nodeList = Array.isArray(rawNodes) ? rawNodes : Object.values(rawNodes);
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;

    for (const rn of nodeList) {
      if (!rn) continue;
      const isArr = Array.isArray(rn);
      const id = isArr ? rn[0] : (rn.id ?? rn.nodeId);
      if (id == null) continue;
      const x = Number(isArr ? rn[1] : rn.x) || 0;
      const y = Number(isArr ? rn[2] : rn.y) || 0;
      const asc = String(isArr ? (rn[6] || "") : (rn.asc ?? rn.ascendancyName ?? rn.ascendancy ?? ""));
      const t = normType(isArr ? rn[3] : (rn.t ?? rn.type), isArr ? { asc } : rn);
      const name = String(isArr ? (rn[4] || "") : (rn.dn ?? rn.n ?? rn.name ?? ""));
      const rawStats = isArr ? (rn[5] || []) : (rn.s ?? rn.stats ?? rn.sd ?? []);
      const stats = Array.isArray(rawStats) ? rawStats.map(String) : (rawStats ? String(rawStats).split("\n") : []);
      const icon = !isArr && rn.icon ? String(rn.icon) : "";
      const iconKey = icon ? icon.toLowerCase() : "";
      const rawRecipe = !isArr && Array.isArray(rn.recipe) ? rn.recipe.map(String).filter(Boolean) : null;
      const unlockHint = !isArr && rn.unlockHint ? String(rn.unlockHint) : "";

      const node = {
        id: String(id),
        numId: Number(id),
        x,
        y,
        t,
        name,
        stats,
        baseName: name,
        baseStats: stats.slice(),
        baseIcon: icon,
        baseIconKey: iconKey,
        asc,
        start: !isArr && Boolean(rn.start),
        isAscStart: !isArr && Boolean(rn.isAscStart || rn.isAscendancyStart || t === "A"),
        attr: !isArr && Boolean(rn.attr),
        locked: !isArr && Boolean(rn.locked),
        isQuest: !isArr && Boolean(rn.isQuest || rn.isQuestReward),
        recipe: rawRecipe && rawRecipe.length ? rawRecipe : null,
        unlockHint,
        icon,
        iconKey,
        group: !isArr && rn.group != null ? String(rn.group) : null,
        orbit: !isArr && rn.orbit != null ? Number(rn.orbit) : null,
        orbitIndex: !isArr && rn.orbitIndex != null ? Number(rn.orbitIndex) : null,
        size: !isArr && Number(rn.size) > 0 ? Number(rn.size) : 0,
        nodeOverlay: !isArr && rn.nodeOverlay ? rn.nodeOverlay : null,
        searchBlob: `${name} ${asc} ${stats.join(" ")} ${unlockHint} ${rawRecipe ? rawRecipe.join(" ") : ""}`.toLowerCase(),
        rawOut: !isArr && Array.isArray(rn.out) ? rn.out : (!isArr && Array.isArray(rn.linked) ? rn.linked : null),
      };
      const radii = getNodeRadii(node, tv.scaleImage);
      node.iconR = radii.iconR;
      node.frameR = radii.frameR;

      tv.nodes.push(node);
      tv.nodeMap.set(node.id, node);

      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }

    if (data?.bounds && Number.isFinite(Number(data.bounds.minX))) {
      minX = Number(data.bounds.minX);
      maxX = Number(data.bounds.maxX);
      minY = Number(data.bounds.minY);
      maxY = Number(data.bounds.maxY);
    } else if (!Number.isFinite(minX)) {
      minX = -24000; maxX = 24000; minY = -24000; maxY = 24000;
    }
    const span = Math.max(maxX - minX, maxY - minY, 2000);
    tv.bounds = { minX, maxX, minY, maxY, span };

    // Parse edges with exact orbital curve precomputation
    const seenEdge = new Set();
    const rawEdges = data?.edges || [];
    const addEdge = (a, b, orbit = 0, asc = "") => {
      const na = tv.nodeMap.get(String(a));
      const nb = tv.nodeMap.get(String(b));
      if (!na || !nb || na.id === nb.id) return;
      // Match PassiveTree.lua:327-333: skip cross-ascendancy & ClassStart hub spokes
      if (na.asc !== nb.asc) return;
      if (na.t === "C" || nb.t === "C") return;
      const k = edgeKey(na.id, nb.id);
      if (seenEdge.has(k)) return;
      seenEdge.add(k);
      const geom = computeEdgeGeometry(na, nb, orbit);
      tv.edges.push({
        key: k,
        a: na.id,
        b: nb.id,
        asc: asc || na.asc || nb.asc || "",
        orbit: Number(orbit) || 0,
        ...geom,
      });
    };

    if (Array.isArray(rawEdges) && rawEdges.length > 0) {
      for (const e of rawEdges) {
        if (Array.isArray(e)) {
          addEdge(e[0], e[1], e[2] || 0, e[3] || "");
        } else if (e && typeof e === "object") {
          addEdge(e.a ?? e.from ?? e.u, e.b ?? e.to ?? e.v, e.orbit ?? 0, e.asc ?? "");
        }
      }
    } else {
      for (const n of tv.nodes) {
        if (n.rawOut) {
          for (const target of n.rawOut) addEdge(n.id, target, 0, n.asc);
        }
      }
    }

    if (data?.classId != null) tv.curClassId = data.classId;
    if (data?.className) tv.curClassName = data.className;
    if (data?.ascendClassId != null) tv.curAscId = data.ascendClassId;
    if (data?.ascendClassName) tv.curAscName = data.ascendClassName;

    if (Array.isArray(data?.allocIds)) {
      tv.allocSet = new Set(data.allocIds.map((id) => String(id)));
    }
    if (data?.jewels) {
      syncJewelMap(data.jewels);
    }
    if (data?.treeVersion) {
      tv.lastTreeVersion = data.treeVersion;
    }
    if (data?.classes) {
      tv.classes = normalizeClasses(data.classes, false);
      tv.hasRichClassBg = tv.classes.some((c) => Boolean(c.background));
    }
    rebuildCanAllocSet();
    prewarmCurrentClassBg();
    tv.graphLoaded = true;
  }

  // ---------------- Camera & Hit Testing ----------------
  function getScaleLimits() {
    const s = tv.scaleImage || 1;
    const minScale = Math.max(0.008, Math.min(tv.viewW, tv.viewH) / (tv.bounds.span * 1.14));
    const maxScale = 1.65 / s;
    return { minScale, maxScale };
  }

  function screenToWorld(sx, sy) {
    return {
      x: (sx - tv.viewW / 2) / tv.cam.scale + tv.cam.x,
      y: (sy - tv.viewH / 2) / tv.cam.scale + tv.cam.y,
    };
  }

  function animateCameraTo(tx, ty, ts, dur = 320) {
    const { minScale, maxScale } = getScaleLimits();
    const clampedS = Math.max(minScale, Math.min(maxScale, ts));
    tv.camAnim = {
      sx: tv.cam.x,
      sy: tv.cam.y,
      ss: tv.cam.scale,
      tx,
      ty,
      ts: clampedS,
      start: performance.now(),
      dur,
    };
    requestRedraw();
  }

  function centerOnBuild(animate = true) {
    const s = tv.scaleImage || 1;
    const allocNodes = [];
    for (const id of tv.allocSet) {
      const n = tv.nodeMap.get(id);
      if (n && n.t !== "C") allocNodes.push(n);
    }
    if (allocNodes.length === 0) {
      // Frame the center class wheel + starting branches
      const cls = getCurrentClassObj();
      const startNode = cls?.startNodeId != null ? tv.nodeMap.get(String(cls.startNodeId)) : null;
      const cx = startNode ? startNode.x * 0.55 : 0;
      const cy = startNode ? startNode.y * 0.55 : 0;
      const { minScale, maxScale } = getScaleLimits();
      const scale = Math.max(minScale, Math.min(maxScale, 0.14 / s));
      if (animate) animateCameraTo(cx, cy, scale, 340);
      else {
        tv.cam.x = cx;
        tv.cam.y = cy;
        tv.cam.scale = scale;
        requestRedraw();
      }
      return;
    }

    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const n of allocNodes) {
      if (n.x < minX) minX = n.x;
      if (n.x > maxX) maxX = n.x;
      if (n.y < minY) minY = n.y;
      if (n.y > maxY) maxY = n.y;
    }
    const cx = (minX + maxX) * 0.5;
    const cy = (minY + maxY) * 0.5;
    const pad = 720 * s;
    const bw = Math.max(maxX - minX + pad * 2, 2400 * s);
    const bh = Math.max(maxY - minY + pad * 2, 2000 * s);
    const { minScale, maxScale } = getScaleLimits();
    const scale = Math.max(minScale, Math.min(0.42 / s, maxScale, Math.min(tv.viewW / bw, tv.viewH / bh)));
    if (animate) animateCameraTo(cx, cy, scale, 340);
    else {
      tv.cam.x = cx;
      tv.cam.y = cy;
      tv.cam.scale = scale;
      requestRedraw();
    }
  }

  function resetZoom(animate = true) {
    const cx = (tv.bounds.minX + tv.bounds.maxX) * 0.5;
    const cy = (tv.bounds.minY + tv.bounds.maxY) * 0.5;
    const { minScale } = getScaleLimits();
    const scale = minScale * 1.04;
    if (animate) animateCameraTo(cx, cy, scale, 340);
    else {
      tv.cam.x = cx;
      tv.cam.y = cy;
      tv.cam.scale = scale;
      requestRedraw();
    }
  }

  function locateNode(nodeId, pathIdsOverride = null) {
    if (!tv.graphLoaded) {
      tv.pendingLocateNodeId = String(nodeId);
      return;
    }
    const n = tv.nodeMap.get(String(nodeId));
    if (!n) return;
    tv.selectedNodeId = n.id;
    tv.locateTarget = { id: n.id, until: performance.now() + 2600 };
    const targetScale = Math.max(tv.cam.scale, 0.34 / (tv.scaleImage || 1));
    animateCameraTo(n.x, n.y, targetScale, 360);
    if (Array.isArray(pathIdsOverride) && pathIdsOverride.length > 0) {
      updatePathPreview(pathIdsOverride, tv.allocSet.has(n.id));
    }
    fetchNodeDetail(n.id, false).then((det) => {
      if (det?.pathIds && tv.selectedNodeId === n.id) {
        updatePathPreview(det.pathIds, tv.allocSet.has(n.id));
      }
    });
    renderSelectedInspector();
  }

  function zoomBy(factor, anchorX = tv.viewW / 2, anchorY = tv.viewH / 2) {
    tv.camAnim = null;
    const before = screenToWorld(anchorX, anchorY);
    const { minScale, maxScale } = getScaleLimits();
    const nextScale = Math.max(minScale, Math.min(maxScale, tv.cam.scale * factor));
    tv.cam.scale = nextScale;
    tv.cam.x = before.x - (anchorX - tv.viewW / 2) / nextScale;
    tv.cam.y = before.y - (anchorY - tv.viewH / 2) / nextScale;
    requestRedraw();
  }

  function findNodeAtScreen(sx, sy) {
    const w = screenToWorld(sx, sy);
    let best = null;
    let bestDistSq = Infinity;
    const minHitWorld = 12 / tv.cam.scale;
    for (let i = 0; i < tv.nodes.length; i++) {
      const n = tv.nodes[i];
      if (n.t === "C") continue; // ClassStart hub is covered by center wheel
      const r = Math.max(n.frameR * 1.05, minHitWorld);
      const dx = w.x - n.x;
      if (Math.abs(dx) > r) continue;
      const dy = w.y - n.y;
      if (Math.abs(dy) > r) continue;
      const d2 = dx * dx + dy * dy;
      if (d2 <= r * r && d2 < bestDistSq) {
        bestDistSq = d2;
        best = n;
      }
    }
    return best;
  }

  function updatePathPreview(pathIds, isRefund = false) {
    const arr = Array.isArray(pathIds) ? pathIds.map((x) => String(x)) : [];
    tv.hoverPathIds = arr;
    tv.hoverPathSet = new Set(arr);
    tv.hoverPathEdgeSet = new Set();
    tv.hoverIsRefund = Boolean(isRefund);

    if (arr.length > 0) {
      for (let i = 0; i < arr.length - 1; i++) {
        tv.hoverPathEdgeSet.add(edgeKey(arr[i], arr[i + 1]));
      }
      for (let i = 0; i < tv.edges.length; i++) {
        const e = tv.edges[i];
        const aIn = tv.hoverPathSet.has(e.a);
        const bIn = tv.hoverPathSet.has(e.b);
        if (isRefund) {
          if (aIn && bIn) tv.hoverPathEdgeSet.add(e.key);
          else if ((aIn && tv.allocSet.has(e.b)) || (bIn && tv.allocSet.has(e.a))) {
            tv.hoverPathEdgeSet.add(e.key);
          }
        } else if ((aIn && bIn) || (aIn && tv.allocSet.has(e.b)) || (bIn && tv.allocSet.has(e.a))) {
          tv.hoverPathEdgeSet.add(e.key);
        }
      }
    }
    requestRedraw();
  }

  function clearPathPreview() {
    tv.hoverPathIds = [];
    tv.hoverPathSet.clear();
    tv.hoverPathEdgeSet.clear();
    tv.hoverDetail = null;
    tv.hoverIsRefund = false;
    requestRedraw();
  }

  function rebuildPowerMap() {
    tv.powerMap.clear();
    if (!tv.rankedNodes || !tv.rankedNodes.length) return;
    let maxOff = 0.01;
    let maxDef = 0.01;
    const raw = [];
    for (const item of tv.rankedNodes) {
      const id = String(item.nodeId ?? item.id);
      const m = extractNodeDeltas(item);
      const pts = Math.max(1, Number(item.pathCost ?? item.points ?? item.dist ?? 1));
      const off = Math.max(0, m.combPct, m.hitPct, m.dotPct, m.bleedPct) / Math.sqrt(pts);
      const def = Math.max(0, m.ehpPct, m.lifePct, m.evaPct * 0.6, m.armPct * 0.6, m.esPct * 0.8) / Math.sqrt(pts);
      if (off > maxOff) maxOff = off;
      if (def > maxDef) maxDef = def;
      raw.push({ id, off, def });
    }
    for (const r of raw) {
      const offNorm = Math.min(1, r.off / maxOff);
      const defNorm = Math.min(1, r.def / maxDef);
      const intensity = Math.max(offNorm, defNorm);
      if (intensity > 0.08) {
        tv.powerMap.set(r.id, { off: offNorm, def: defNorm, intensity });
      }
    }
  }

  // ---------------- 1:1 PoE 2 Canvas Renderer ----------------
  function traceEdge(ctx, e) {
    if (e.kind === "arc") {
      ctx.moveTo(e.sx, e.sy);
      ctx.arc(e.cx, e.cy, e.r, e.start, e.end, false);
    } else {
      ctx.moveTo(e.ax, e.ay);
      ctx.lineTo(e.bx, e.by);
    }
  }

  function drawCenterClassWheel(ctx, visMinX, visMaxX, visMinY, visMaxY) {
    const s = tv.scaleImage || 1;
    const cls = getCurrentClassObj();
    const asc = getCurrentAscObj(cls);
    const cbg = cls?.background || null;

    const cx = (cbg?.x ?? 0) * s;
    const cy = (cbg?.y ?? 0) * s;
    const portW = (cbg?.width ?? 1500) * s;
    const portH = (cbg?.height ?? 1500) * s;
    const bgW = (cbg?.bgWidth ?? cbg?.bg?.width ?? 2000) * s;
    const bgH = (cbg?.bgHeight ?? cbg?.bg?.height ?? 2000) * s;
    const actW = (cbg?.activeWidth ?? cbg?.active?.width ?? 2000) * s;
    const actH = (cbg?.activeHeight ?? cbg?.active?.height ?? 2000) * s;

    const maxR = Math.max(bgW, actW, portW);
    if (cx + maxR < visMinX || cx - maxR > visMaxX || cy + maxR < visMinY || cy - maxR > visMaxY) {
      return;
    }

    // 1. Class or active Ascendancy portrait artwork
    let portraitKey = cbg?.image || (cls?.name ? `Classes${cls.name}` : null);
    if (asc && tv.curAscId !== 0 && tv.curAscName && tv.curAscName !== "None") {
      portraitKey = asc.background?.image || `Classes${asc.name}`;
    }
    const portraitImg = portraitKey ? getBgImage(portraitKey) : null;
    if (portraitImg) {
      ctx.drawImage(portraitImg, cx - portW, cy - portH, portW * 2, portH * 2);
    }

    // 2. BGTreeActive rotated towards class.startNodeId (exact PassiveTreeView.lua:643-649)
    const activeImg = getBgImage("BGTreeActive");
    if (activeImg) {
      const startNode = cls?.startNodeId != null ? tv.nodeMap.get(String(cls.startNodeId)) : null;
      if (startNode) {
        const angleRad = Math.PI * 0.5 + Math.atan2(startNode.y - cy, startNode.x - cx);
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(angleRad);
        ctx.drawImage(activeImg, -actW, -actH, actW * 2, actH * 2);
        ctx.restore();
      } else {
        ctx.drawImage(activeImg, cx - actW, cy - actH, actW * 2, actH * 2);
      }
    }

    // 3. BGTree outer wheel ring on top (exact PassiveTreeView.lua:651-653)
    const wheelImg = getBgImage("BGTree");
    if (wheelImg) {
      ctx.drawImage(wheelImg, cx - bgW, cy - bgH, bgW * 2, bgH * 2);
    }
  }

  function drawAscendancyMedallions(ctx, visMinX, visMaxX, visMinY, visMaxY) {
    const s = tv.scaleImage || 1;
    const curAscLow = (tv.curAscName && tv.curAscName !== "None") ? tv.curAscName.toLowerCase() : "";
    const drawnKeys = new Set();

    for (let ci = 0; ci < tv.classes.length; ci++) {
      const cls = tv.classes[ci];
      const ascs = cls?.ascendancies;
      if (!Array.isArray(ascs)) continue;
      for (let ai = 0; ai < ascs.length; ai++) {
        const asc = ascs[ai];
        const bg = asc?.background;
        if (!bg || !bg.image) continue;
        const ax = Number(bg.x) * s;
        const ay = Number(bg.y) * s;
        const aw = (Number(bg.width) || 1500) * s;
        const ah = (Number(bg.height) || 1500) * s;
        if (!Number.isFinite(ax) || !Number.isFinite(ay)) continue;

        const dedup = `${bg.image}|${Math.round(ax)}|${Math.round(ay)}`;
        if (drawnKeys.has(dedup)) continue;
        drawnKeys.add(dedup);

        // Frustum cull before requesting on-demand background image
        if (ax + aw < visMinX || ax - aw > visMaxX || ay + ah < visMinY || ay - ah > visMaxY) {
          continue;
        }

        const img = getBgImage(bg.image);
        if (!img) continue;
        const isCurrent = Boolean(curAscLow && String(asc.name || "").toLowerCase() === curAscLow);
        ctx.save();
        ctx.globalAlpha = isCurrent ? 1.0 : 0.42;
        ctx.drawImage(img, ax - aw, ay - ah, aw * 2, ah * 2);
        ctx.restore();
      }
    }
  }

  function drawGroupBackgrounds(ctx, visMinX, visMaxX, visMinY, visMaxY) {
    if (!tv.groups.length || !tv.manifest?.frames) return;
    const s = tv.scaleImage || 1;
    for (let i = 0; i < tv.groups.length; i++) {
      const g = tv.groups[i];
      const bg = g.bg;
      if (!bg || !bg.image) continue;
      const entry = getFrameEntry(bg.image);
      if (!entry) continue;
      const atlas = tv.atlasImages[entry[0]];
      if (!atlas) continue;

      const gx = (bg.offsetX != null) ? (g.x * s + Number(bg.offsetX) * s) : (g.x * s);
      const gy = (bg.offsetY != null) ? (g.y * s + Number(bg.offsetY) * s) : (g.y * s);
      const hw = (entry[5] || entry[3]) * s;
      const hh = (entry[6] || entry[4]) * s;
      const isHalf = Boolean(bg.isHalfImage);
      const maxH = isHalf ? hh * 2 : hh;

      if (gx + hw < visMinX || gx - hw > visMaxX || gy + maxH < visMinY || gy - maxH > visMaxY) {
        continue;
      }

      if (isHalf) {
        // Exact PassiveTreeView.lua:1424-1426 mirrored top + bottom halves
        ctx.drawImage(atlas, entry[1], entry[2], entry[3], entry[4], gx - hw, gy - hh * 2, hw * 2, hh * 2);
        ctx.save();
        ctx.translate(gx, gy + hh * 2);
        ctx.scale(1, -1);
        ctx.drawImage(atlas, entry[1], entry[2], entry[3], entry[4], -hw, 0, hw * 2, hh * 2);
        ctx.restore();
      } else {
        ctx.drawImage(atlas, entry[1], entry[2], entry[3], entry[4], gx - hw, gy - hh, hw * 2, hh * 2);
      }
    }
  }

  function drawConnectors(ctx, visMinX, visMaxX, visMinY, visMaxY, invScale) {
    const s = tv.scaleImage || 1;
    const curAscLow = (tv.curAscName && tv.curAscName !== "None") ? tv.curAscName.toLowerCase() : "";

    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // 4a. Unallocated Other-Ascendancy edges (dimmed)
    if (curAscLow) {
      let hasDimAsc = false;
      ctx.beginPath();
      for (let i = 0; i < tv.edges.length; i++) {
        const e = tv.edges[i];
        if (!e.asc || e.asc.toLowerCase() === curAscLow) continue;
        if (e.maxX < visMinX || e.minX > visMaxX || e.maxY < visMinY || e.minY > visMaxY) continue;
        if (tv.allocSet.has(e.a) && tv.allocSet.has(e.b)) continue;
        if (tv.hoverPathEdgeSet.has(e.key)) continue;
        traceEdge(ctx, e);
        hasDimAsc = true;
      }
      if (hasDimAsc) {
        ctx.save();
        ctx.globalAlpha = 0.45;
        ctx.strokeStyle = "#2a2c35";
        ctx.lineWidth = Math.max(1.25 * invScale, 11 * s);
        ctx.stroke();
        ctx.restore();
      }
    }

    // 4b. Unallocated Normal / Active-Ascendancy edges (weathered PoE 2 iron-bronze with carved dark outline)
    let hasUnalloc = false;
    ctx.beginPath();
    for (let i = 0; i < tv.edges.length; i++) {
      const e = tv.edges[i];
      if (curAscLow && e.asc && e.asc.toLowerCase() !== curAscLow) continue;
      if (e.maxX < visMinX || e.minX > visMaxX || e.maxY < visMinY || e.minY > visMaxY) continue;
      if (tv.allocSet.has(e.a) && tv.allocSet.has(e.b)) continue;
      if (tv.hoverPathEdgeSet.has(e.key)) continue;
      traceEdge(ctx, e);
      hasUnalloc = true;
    }
    if (hasUnalloc) {
      ctx.strokeStyle = "#141210";
      ctx.lineWidth = Math.max(2.4 * invScale, 18 * s);
      ctx.stroke();
      ctx.strokeStyle = "#3f3a34";
      ctx.lineWidth = Math.max(1.35 * invScale, 11 * s);
      ctx.stroke();
    }

    // 4c. Allocated edges (warm molten PoE 2 gold + crisp inner filament)
    let hasAlloc = false;
    ctx.beginPath();
    for (let i = 0; i < tv.edges.length; i++) {
      const e = tv.edges[i];
      if (e.maxX < visMinX || e.minX > visMaxX || e.maxY < visMinY || e.minY > visMaxY) continue;
      if (!(tv.allocSet.has(e.a) && tv.allocSet.has(e.b))) continue;
      if (tv.hoverPathEdgeSet.has(e.key) && tv.hoverIsRefund) continue;
      traceEdge(ctx, e);
      hasAlloc = true;
    }
    if (hasAlloc) {
      ctx.strokeStyle = "rgba(214, 168, 79, 0.28)";
      ctx.lineWidth = Math.max(5.4 * invScale, 32 * s);
      ctx.stroke();
      ctx.strokeStyle = "#d6a84f";
      ctx.lineWidth = Math.max(2.6 * invScale, 17 * s);
      ctx.stroke();
      ctx.strokeStyle = "#fae2a0";
      ctx.lineWidth = Math.max(1.15 * invScale, 6.8 * s);
      ctx.stroke();
    }

    // 4d. Hover / Preview Shortest Path (allocate: luminous emerald-gold; refund: vivid crimson)
    if (tv.hoverPathEdgeSet.size > 0) {
      let hasPath = false;
      ctx.beginPath();
      for (let i = 0; i < tv.edges.length; i++) {
        const e = tv.edges[i];
        if (!tv.hoverPathEdgeSet.has(e.key)) continue;
        if (e.maxX < visMinX || e.minX > visMaxX || e.maxY < visMinY || e.minY > visMaxY) continue;
        traceEdge(ctx, e);
        hasPath = true;
      }
      if (hasPath) {
        if (tv.hoverIsRefund) {
          ctx.strokeStyle = "rgba(232, 90, 90, 0.36)";
          ctx.lineWidth = Math.max(6.2 * invScale, 36 * s);
          ctx.stroke();
          ctx.strokeStyle = "#e85a5a";
          ctx.lineWidth = Math.max(3.0 * invScale, 19 * s);
          ctx.stroke();
          ctx.strokeStyle = "#ffd1d1";
          ctx.lineWidth = Math.max(1.2 * invScale, 7 * s);
          ctx.stroke();
        } else {
          ctx.strokeStyle = "rgba(91, 217, 139, 0.36)";
          ctx.lineWidth = Math.max(6.2 * invScale, 36 * s);
          ctx.stroke();
          ctx.strokeStyle = "#5bd98b";
          ctx.lineWidth = Math.max(3.0 * invScale, 19 * s);
          ctx.stroke();
          ctx.strokeStyle = "#dcffea";
          ctx.lineWidth = Math.max(1.2 * invScale, 7 * s);
          ctx.stroke();
        }
      }
    }
  }

  function drawNodePowerHeatmap(ctx, visMinX, visMaxX, visMinY, visMaxY) {
    if (!tv.powerMap.size) return;
    for (let i = 0; i < tv.nodes.length; i++) {
      const n = tv.nodes[i];
      if (n.t === "C") continue;
      if (tv.allocSet.has(n.id)) continue;
      const p = tv.powerMap.get(n.id);
      if (!p) continue;
      const gr = n.frameR * 2.35;
      if (n.x + gr < visMinX || n.x - gr > visMaxX || n.y + gr < visMinY || n.y - gr > visMaxY) continue;

      const rCol = Math.round(60 + 195 * p.off);
      const gCol = Math.round(90 + 115 * Math.max(p.off * 0.45, p.def * 0.72));
      const bCol = Math.round(52 + 203 * p.def);
      const alpha = (0.18 + 0.44 * p.intensity).toFixed(3);
      const grad = ctx.createRadialGradient(n.x, n.y, n.frameR * 0.3, n.x, n.y, gr);
      grad.addColorStop(0, `rgba(${rCol}, ${gCol}, ${bCol}, ${alpha})`);
      grad.addColorStop(0.6, `rgba(${rCol}, ${gCol}, ${bCol}, ${(Number(alpha) * 0.45).toFixed(3)})`);
      grad.addColorStop(1, `rgba(${rCol}, ${gCol}, ${bCol}, 0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(n.x, n.y, gr, 0, PI2);
      ctx.fill();
    }
  }

  function drawNodeFallback(ctx, n, isAlloc, isPath, isCanAlloc, invScale) {
    const r = n.frameR * 0.85;
    ctx.beginPath();
    ctx.arc(n.x, n.y, r, 0, PI2);
    ctx.fillStyle = isAlloc ? "#2d2312" : (isPath ? "#163022" : "#121114");
    ctx.fill();
    ctx.lineWidth = Math.max(1.5 * invScale, n.t === "K" ? 12 : (n.t === "N" ? 9 : 6));
    ctx.strokeStyle = isAlloc ? "#e0b35a" : (isPath ? "#5bd98b" : (isCanAlloc ? "#8c7244" : "#443d34"));
    ctx.stroke();
  }

  function drawFrame(now) {
    tv.rafId = null;
    if (!tv.ctx || !tv.canvas) return;

    let keepAnimating = false;

    if (tv.camAnim) {
      const t = Math.min(1, (now - tv.camAnim.start) / tv.camAnim.dur);
      const ease = 1 - Math.pow(1 - t, 3);
      tv.cam.x = tv.camAnim.sx + (tv.camAnim.tx - tv.camAnim.sx) * ease;
      tv.cam.y = tv.camAnim.sy + (tv.camAnim.ty - tv.camAnim.sy) * ease;
      tv.cam.scale = tv.camAnim.ss + (tv.camAnim.ts - tv.camAnim.ss) * ease;
      if (t >= 1) tv.camAnim = null;
      else keepAnimating = true;
    }

    if (tv.searchMatches.length > 0) keepAnimating = true;
    if (tv.locateTarget) {
      if (now < tv.locateTarget.until) keepAnimating = true;
      else tv.locateTarget = null;
    }

    const ctx = tv.ctx;
    const w = tv.viewW;
    const h = tv.viewH;
    const opts = getTreeOptions();

    ctx.save();
    ctx.setTransform(tv.dpr, 0, 0, tv.dpr, 0, 0);

    // Layer 0: Deep PoE 2 obsidian backdrop with warm charcoal radial depth
    const bg = ctx.createRadialGradient(w * 0.5, h * 0.48, 24, w * 0.5, h * 0.5, Math.max(w, h) * 0.78);
    bg.addColorStop(0, "#131215");
    bg.addColorStop(0.55, "#0a0a0d");
    bg.addColorStop(1, "#06070a");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    if (!tv.nodes.length) {
      ctx.restore();
      return;
    }

    ctx.translate(w * 0.5, h * 0.5);
    ctx.scale(tv.cam.scale, tv.cam.scale);
    ctx.translate(-tv.cam.x, -tv.cam.y);

    const s = tv.scaleImage || 1;
    const padW = 240 * s;
    const visMinX = tv.cam.x - (w * 0.5) / tv.cam.scale - padW;
    const visMaxX = tv.cam.x + (w * 0.5) / tv.cam.scale + padW;
    const visMinY = tv.cam.y - (h * 0.5) / tv.cam.scale - padW;
    const visMaxY = tv.cam.y + (h * 0.5) / tv.cam.scale + padW;
    const invScale = 1 / tv.cam.scale;
    const pulse01 = 0.5 + 0.5 * Math.sin(now * 0.0065);

    // Layer 1: Center Tree Wheel (Classes<Name> portrait + BGTreeActive + BGTree)
    drawCenterClassWheel(ctx, visMinX, visMaxX, visMinY, visMaxY);

    // Layer 2: Ascendancy Circular Medallions
    if (opts.showAscBg) {
      drawAscendancyMedallions(ctx, visMinX, visMaxX, visMinY, visMaxY);
    }

    // Layer 3: Group Background Rings (PSGroupBackground1/2/3, mirrored isHalfImage)
    if (opts.showGroupArt) {
      drawGroupBackgrounds(ctx, visMinX, visMaxX, visMinY, visMaxY);
    }

    // Layer 4: Curved Orbital & Straight Connectors
    drawConnectors(ctx, visMinX, visMaxX, visMinY, visMaxY, invScale);

    // Layer 5: Optional Node Power Heatmap Glow
    if (opts.showNodePower) {
      drawNodePowerHeatmap(ctx, visMinX, visMaxX, visMinY, visMaxY);
    }

    // Layer 6: Official PoE 2 Node Icons + Ornate Frames (frustum-culled)
    const curAscLow = (tv.curAscName && tv.curAscName !== "None") ? tv.curAscName.toLowerCase() : "";
    const showLabels = opts.showLabels === true && tv.cam.scale * s >= 0.28;
    const labelQueue = showLabels ? [] : null;

    for (let i = 0; i < tv.nodes.length; i++) {
      const n = tv.nodes[i];
      if (n.t === "C") continue; // ClassStart hidden cleanly under center wheel
      const fr = n.frameR;
      if (n.x + fr < visMinX || n.x - fr > visMaxX || n.y + fr < visMinY || n.y - fr > visMaxY) continue;

      const isAlloc = tv.allocSet.has(n.id);
      const isPath = tv.hoverPathSet.has(n.id);
      const isCanAlloc = !isAlloc && tv.canAllocSet.has(n.id);
      const isHovered = tv.hoveredNodeId === n.id || tv.previewCardNodeId === n.id;
      const isSelected = tv.selectedNodeId === n.id;
      const isMatch = tv.searchMatchSet.has(n.id);
      const isOtherAsc = Boolean(curAscLow && n.asc && n.asc.toLowerCase() !== curAscLow && !isAlloc);

      const frameState = isAlloc ? "alloc" : (isPath ? "path" : (isCanAlloc ? "canAlloc" : "unalloc"));
      const useActiveIcon = isAlloc || isHovered || isPath;

      // Subtle warm glow beneath allocated Notables / Keystones
      if (isAlloc && (n.t === "K" || n.t === "N")) {
        ctx.beginPath();
        ctx.arc(n.x, n.y, fr * 1.18, 0, PI2);
        ctx.fillStyle = n.t === "K" ? "rgba(232, 184, 86, 0.20)" : "rgba(214, 168, 79, 0.16)";
        ctx.fill();
      } else if (isPath) {
        ctx.beginPath();
        ctx.arc(n.x, n.y, fr * 1.24, 0, PI2);
        ctx.fillStyle = tv.hoverIsRefund ? "rgba(232, 90, 90, 0.30)" : "rgba(91, 217, 139, 0.26)";
        ctx.fill();
      }

      if (isOtherAsc) {
        ctx.save();
        ctx.globalAlpha = 0.52;
      }

      const frameEntry = getNodeFrameEntry(n, frameState);
      const frameAtlas = frameEntry ? tv.atlasImages[frameEntry[0]] : null;

      // Draw circularly masked real PoE 2 skill icon inside the frame
      if (n.iconR > 0) {
        const iconEntry = getNodeIconEntry(n, useActiveIcon);
        const iconAtlas = iconEntry ? tv.atlasImages[iconEntry[0]] : null;
        if (iconAtlas) {
          const ir = n.iconR;
          ctx.drawImage(iconAtlas, iconEntry[1], iconEntry[2], iconEntry[3], iconEntry[4], n.x - ir, n.y - ir, ir * 2, ir * 2);
        } else if (frameAtlas) {
          // Dark obsidian backing disc while icon atlas streams in
          ctx.beginPath();
          ctx.arc(n.x, n.y, n.iconR, 0, PI2);
          ctx.fillStyle = isAlloc ? "#2c2212" : "#111013";
          ctx.fill();
        }
      }

      // Draw official PoE 2 ornate frame on top
      if (frameAtlas) {
        ctx.drawImage(frameAtlas, frameEntry[1], frameEntry[2], frameEntry[3], frameEntry[4], n.x - fr, n.y - fr, fr * 2, fr * 2);
      } else {
        drawNodeFallback(ctx, n, isAlloc, isPath, isCanAlloc, invScale);
      }

      // Draw glowing gem facet inside socketed Jewel Sockets so jewels stand out on the Passive Tree
      if (n.t === "J" && isAlloc) {
        const jw = tv.jewelMap.get(n.id);
        if (jw) {
          const baseLow = String(jw.baseName || "").toLowerCase();
          const rar = String(jw.rarity || "RARE").toUpperCase();
          let fillCol = "#facc15";
          let edgeCol = "#fef08a";
          if (rar === "UNIQUE") { fillCol = "#e88a3c"; edgeCol = "#fde68a"; }
          else if (baseLow.includes("emerald")) { fillCol = "#22c55e"; edgeCol = "#bbf7d0"; }
          else if (baseLow.includes("ruby")) { fillCol = "#ef4444"; edgeCol = "#fecaca"; }
          else if (baseLow.includes("sapphire")) { fillCol = "#3b82f6"; edgeCol = "#bfdbfe"; }
          else if (baseLow.includes("diamond")) { fillCol = "#e5e7eb"; edgeCol = "#ffffff"; }
          const jr = fr * 0.56;
          ctx.save();
          ctx.beginPath();
          ctx.moveTo(n.x, n.y - jr);
          ctx.lineTo(n.x + jr * 0.85, n.y);
          ctx.lineTo(n.x, n.y + jr);
          ctx.lineTo(n.x - jr * 0.85, n.y);
          ctx.closePath();
          ctx.fillStyle = fillCol;
          ctx.fill();
          ctx.strokeStyle = edgeCol;
          ctx.lineWidth = Math.max(1.4 * invScale, 6 * s);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(n.x, n.y, fr * 1.05, 0, PI2);
          ctx.strokeStyle = fillCol;
          ctx.globalAlpha = 0.72;
          ctx.lineWidth = Math.max(1.6 * invScale, 7 * s);
          ctx.stroke();
          ctx.restore();
        }
      }

      if (isOtherAsc) {
        ctx.restore();
      }

      // Subtle amber lock ring + padlock badge on locked unallocated nodes when zoomed in
      const isLocked = n.asc ? (!curAscLow || n.asc.toLowerCase() !== curAscLow) : Boolean(n.locked);
      if (!isAlloc && isLocked && tv.cam.scale * s >= 0.14) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(n.x, n.y, fr * 1.06, 0, PI2);
        ctx.strokeStyle = "rgba(240, 178, 72, 0.78)";
        ctx.lineWidth = Math.max(1.5 * invScale, 6.5 * s);
        ctx.stroke();

        const br = Math.max(fr * 0.30, 5.8 * invScale);
        const bx = n.x + fr * 0.66;
        const by = n.y + fr * 0.66;
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, PI2);
        ctx.fillStyle = "rgba(18, 13, 8, 0.94)";
        ctx.fill();
        ctx.strokeStyle = "#f0b248";
        ctx.lineWidth = Math.max(1.1 * invScale, br * 0.14);
        ctx.stroke();

        // Crisp mini vector padlock inside badge
        const bw = br * 0.92;
        const bh = br * 0.72;
        ctx.beginPath();
        ctx.arc(bx, by - bh * 0.16, bw * 0.32, Math.PI, 0, false);
        ctx.strokeStyle = "#f7cf78";
        ctx.lineWidth = Math.max(1.1 * invScale, br * 0.17);
        ctx.stroke();
        ctx.fillStyle = "#f0b248";
        ctx.fillRect(bx - bw * 0.48, by - bh * 0.12, bw * 0.96, bh * 0.80);
        ctx.restore();
      }

      // Refund crimson ring / Path emerald-gold ring
      if (isPath) {
        ctx.beginPath();
        ctx.arc(n.x, n.y, fr * 1.06, 0, PI2);
        ctx.strokeStyle = tv.hoverIsRefund ? "rgba(232, 90, 90, 0.92)" : "rgba(91, 217, 139, 0.90)";
        ctx.lineWidth = Math.max(2.2 * invScale, 9 * s);
        ctx.stroke();
      }

      // Hover / Selected crisp highlight ring
      if (isHovered || isSelected) {
        ctx.beginPath();
        ctx.arc(n.x, n.y, fr * 1.14, 0, PI2);
        ctx.strokeStyle = isHovered ? "#fff3cc" : "#d6a84f";
        ctx.lineWidth = Math.max(2.4 * invScale, 10 * s);
        ctx.stroke();
      }

      // Pulsing golden ring around Search Matches
      if (isMatch) {
        const ringR = Math.max(fr * (1.32 + pulse01 * 0.28), 16 * invScale);
        ctx.beginPath();
        ctx.arc(n.x, n.y, ringR, 0, PI2);
        ctx.strokeStyle = `rgba(248, 208, 104, ${(0.65 + pulse01 * 0.35).toFixed(2)})`;
        ctx.lineWidth = Math.max(3.0 * invScale, 14 * s);
        ctx.stroke();
      }

      // Expanding golden beacon for Locate target
      if (tv.locateTarget && tv.locateTarget.id === n.id) {
        const rem = Math.max(0, (tv.locateTarget.until - now) / 2600);
        const beaconR = Math.max(fr * (1.35 + (1 - rem) * 1.8), 20 * invScale);
        ctx.beginPath();
        ctx.arc(n.x, n.y, beaconR, 0, PI2);
        ctx.strokeStyle = `rgba(250, 224, 150, ${(rem * 0.95).toFixed(2)})`;
        ctx.lineWidth = Math.max(3.5 * invScale, 16 * s);
        ctx.stroke();
      }

      if (labelQueue && (n.t === "K" || n.t === "N") && n.name) {
        labelQueue.push(n);
      }
    }

    // Layer 7: ZERO labels by default; optional subtle Keystone/Notable labels only if treeShowLabels === true at high zoom
    if (labelQueue && labelQueue.length > 0) {
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      for (let i = 0; i < labelQueue.length; i++) {
        const n = labelQueue[i];
        const isAlloc = tv.allocSet.has(n.id);
        const fontSize = Math.max(10 * invScale, (n.t === "K" ? 28 : 22) * s);
        ctx.font = `600 ${fontSize}px Georgia, serif`;
        const ly = n.y + n.frameR + 6 * invScale;
        ctx.fillStyle = "rgba(5, 5, 8, 0.88)";
        ctx.fillText(n.name, n.x + 1.2 * invScale, ly + 1.2 * invScale);
        ctx.fillStyle = isAlloc ? "#fae2a0" : (n.t === "K" ? "#e0be78" : "#c8c2b6");
        ctx.fillText(n.name, n.x, ly);
      }
    }

    ctx.restore();
    tv.needsDraw = false;
    if (keepAnimating && tv.activated) {
      tv.rafId = requestAnimationFrame(drawFrame);
    }
  }

  function requestRedraw() {
    tv.needsDraw = true;
    if (!tv.activated || !tv.canvas) return;
    if (!tv.rafId) {
      tv.rafId = requestAnimationFrame(drawFrame);
    }
  }

  function resizeCanvas() {
    if (!tv.canvas) return;
    const stage = tv.canvas.parentElement;
    if (!stage) return;
    const rect = stage.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) return;
    tv.viewW = rect.width;
    tv.viewH = rect.height;
    tv.dpr = Math.min(window.devicePixelRatio || 1, 2);
    tv.canvas.width = Math.round(tv.viewW * tv.dpr);
    tv.canvas.height = Math.round(tv.viewH * tv.dpr);
    if (tv.graphLoaded && !tv.hasFittedInitial) {
      tv.hasFittedInitial = true;
      centerOnBuild(false);
    } else {
      requestRedraw();
    }
  }

  // ---------------- Percentage Delta Formatters ----------------
  function formatDeltaLines(raw) {
    if (!raw) return [];
    const m = extractNodeDeltas(raw);
    const lines = [];
    const pushLine = (label, pct, flat, minFlat = 1) => {
      const hasPct = Math.abs(pct) >= 0.05;
      const hasFlat = Math.abs(flat) >= minFlat;
      if (!hasPct && !hasFlat) return;
      const signVal = hasPct ? pct : flat;
      const cls = signVal >= 0 ? "txt-pos" : "txt-neg";
      const pctPart = hasPct ? fmtPct(pct) : "";
      const flatPart = hasFlat ? `${flat > 0 ? "+" : ""}${fmtNum(flat)}` : "";
      const txt = pctPart && flatPart ? `${label}: ${pctPart} (${flatPart})` : `${label}: ${pctPart || flatPart}`;
      lines.push({ cls, text: txt, isBetter: signVal >= 0 });
    };

    pushLine("Bleed DPS", m.bleedPct, m.bleedFlat, 1);
    if (Math.abs(m.bleedDmgPct) >= 0.05 || Math.abs(m.bleedDmgFlat) >= 10) {
      pushLine("Total Dmg / Bleed", m.bleedDmgPct, m.bleedDmgFlat, 10);
    }
    if (Math.abs(m.bleedChanceFlat) >= 0.5) {
      lines.push({
        cls: m.bleedChanceFlat >= 0 ? "txt-pos" : "txt-neg",
        text: `Bleed Chance: ${m.bleedChanceFlat > 0 ? "+" : ""}${m.bleedChanceFlat.toFixed(1)}%`,
        isBetter: m.bleedChanceFlat >= 0,
      });
    }
    if (Math.abs(m.bleedDurFlat) >= 0.05) {
      lines.push({
        cls: m.bleedDurFlat >= 0 ? "txt-pos" : "txt-neg",
        text: `Bleed Duration: ${m.bleedDurFlat > 0 ? "+" : ""}${m.bleedDurFlat.toFixed(2)}s${Math.abs(m.bleedDurPct) >= 0.05 ? ` (${fmtPct(m.bleedDurPct)})` : ""}`,
        isBetter: m.bleedDurFlat >= 0,
      });
    }
    pushLine("Hit DPS", m.hitPct, m.hitFlat, 1);
    if (Math.abs(m.dotFlat - m.bleedFlat) >= 1 || (Math.abs(m.bleedPct) < 0.05 && Math.abs(m.bleedFlat) < 1)) {
      pushLine("DoT", m.dotPct, m.dotFlat, 1);
    }
    pushLine("Combined DPS", m.combPct, m.combFlat, 1);
    pushLine("Max Life", m.lifePct, m.lifeFlat, 1);
    if (Math.abs(m.lifeRegenFlat) >= 0.05) {
      lines.push({
        cls: m.lifeRegenFlat >= 0 ? "txt-pos" : "txt-neg",
        text: `Life Regen: ${m.lifeRegenFlat > 0 ? "+" : ""}${m.lifeRegenFlat.toFixed(1)}/s`,
        isBetter: m.lifeRegenFlat >= 0,
      });
    }
    if (Math.abs(m.manaRegenFlat) >= 0.05) {
      lines.push({
        cls: m.manaRegenFlat >= 0 ? "txt-pos" : "txt-neg",
        text: `Mana Regen: ${m.manaRegenFlat > 0 ? "+" : ""}${m.manaRegenFlat.toFixed(1)}/s`,
        isBetter: m.manaRegenFlat >= 0,
      });
    }
    if (Math.abs(m.moveSpeedFlat) >= 0.5) {
      lines.push({
        cls: m.moveSpeedFlat >= 0 ? "txt-pos" : "txt-neg",
        text: `Move Speed: ${m.moveSpeedFlat > 0 ? "+" : ""}${Math.round(m.moveSpeedFlat)}%`,
        isBetter: m.moveSpeedFlat >= 0,
      });
    }
    pushLine("Armour", m.armPct, m.armFlat, 2);
    pushLine("Evasion", m.evaPct, m.evaFlat, 2);
    pushLine("Energy Shield", m.esPct, m.esFlat, 1);
    if (Math.abs(m.resFlat) >= 1) {
      lines.push({
        cls: m.resFlat >= 0 ? "txt-pos" : "txt-neg",
        text: `Resists: ${m.resFlat > 0 ? "+" : ""}${Math.round(m.resFlat)}%`,
        isBetter: m.resFlat >= 0,
      });
    }
    pushLine("Total EHP", m.ehpPct, m.ehpFlat, 5);
    return lines;
  }

  function formatDeltaBadges(raw, maxBadges = 8) {
    if (!raw) return [];
    const m = extractNodeDeltas(raw);
    const out = [];
    const pushBadge = (pct, label, flatVal = 0, minFlat = 1) => {
      if (Math.abs(pct) >= 0.05) {
        const tip = Math.abs(flatVal) >= minFlat ? ` title="${esc(`${label}: ${flatVal > 0 ? "+" : ""}${fmtNum(flatVal)}`)}"` : "";
        out.push(`<span class="delta-badge ${pct >= 0 ? "pos" : "neg"}"${tip}>${fmtPct(pct)} ${esc(label)}</span>`);
      } else if (Math.abs(flatVal) >= minFlat) {
        out.push(`<span class="delta-badge ${flatVal >= 0 ? "pos" : "neg"}">${flatVal > 0 ? "+" : ""}${fmtNum(flatVal)} ${esc(label)}</span>`);
      }
    };

    if (Math.abs(m.bleedPct) >= 0.05 || Math.abs(m.bleedFlat) >= 5) {
      const tip = Math.abs(m.bleedFlat) >= 5 ? ` title="${esc(`Bleed DPS: ${m.bleedFlat > 0 ? "+" : ""}${fmtNum(m.bleedFlat)}`)}"` : "";
      const txt = Math.abs(m.bleedPct) >= 0.05 ? `${fmtPct(m.bleedPct)} Bleed` : `${m.bleedFlat > 0 ? "+" : ""}${fmtNum(m.bleedFlat)} Bleed`;
      out.push(`<span class="delta-badge ${m.bleedPct >= 0 && m.bleedFlat >= 0 ? "bleed" : "neg"}"${tip}>${txt}</span>`);
    }
    if (Math.abs(m.bleedDmgPct) >= 0.5 && Math.abs(m.bleedDmgPct - m.bleedPct) >= 0.5) {
      pushBadge(m.bleedDmgPct, "Dmg/Bleed", m.bleedDmgFlat, 10);
    }
    if (Math.abs(m.bleedChanceFlat) >= 0.5) {
      const bc = m.bleedChanceFlat;
      out.push(`<span class="delta-badge ${bc >= 0 ? "bleed" : "neg"}">${bc > 0 ? "+" : ""}${Math.round(bc)}% Bleed Ch</span>`);
    }
    pushBadge(m.hitPct, "Hit DPS", m.hitFlat, 5);
    if (Math.abs(m.dotFlat - m.bleedFlat) >= 5 || (Math.abs(m.bleedPct) < 0.05 && Math.abs(m.bleedFlat) < 5)) {
      pushBadge(m.dotPct, "DoT", m.dotFlat, 5);
    }
    pushBadge(m.combPct, "Combined", m.combFlat, 5);
    pushBadge(m.lifePct, "Life", m.lifeFlat, 2);
    if (Math.abs(m.lifeRegenFlat) >= 0.5) {
      const lr = m.lifeRegenFlat;
      out.push(`<span class="delta-badge ${lr >= 0 ? "pos" : "neg"}">${lr > 0 ? "+" : ""}${lr.toFixed(1)}/s Regen</span>`);
    }
    pushBadge(m.evaPct, "Evasion", m.evaFlat, 10);
    pushBadge(m.armPct, "Armour", m.armFlat, 10);
    pushBadge(m.esPct, "ES", m.esFlat, 4);
    pushBadge(m.ehpPct, "EHP", m.ehpFlat, 15);
    if (Math.abs(m.resFlat) >= 1) {
      const r = Math.round(m.resFlat);
      out.push(`<span class="delta-badge ${r >= 0 ? "pos" : "neg"}">${r > 0 ? "+" : ""}${r}% Res</span>`);
    }
    return out.slice(0, maxBadges);
  }

  function computePerPointPct(raw, pts) {
    if (!pts || pts <= 0) return null;
    if (raw?.pctPerPoint != null && Math.abs(Number(raw.pctPerPoint)) >= 0.05) {
      return Number(raw.pctPerPoint);
    }
    const m = extractNodeDeltas(raw);
    let primary = 0;
    if (tv.rankFocus === "bleed") primary = m.bleedPct || m.bleedDmgPct;
    else if (tv.rankFocus === "hitDps") primary = m.hitPct;
    else if (tv.rankFocus === "dotDps") primary = m.bleedPct || m.dotPct;
    else if (tv.rankFocus === "ehp") primary = m.ehpPct;
    else if (tv.rankFocus === "life") primary = m.lifePct;
    else if (tv.rankFocus === "evasion") primary = m.evaPct;
    else if (tv.rankFocus === "armour") primary = m.armPct;
    else if (tv.rankFocus === "es") primary = m.esPct;
    else {
      primary = Math.max(m.combPct, m.bleedPct, m.hitPct, m.dotPct, m.ehpPct, m.lifePct, m.evaPct, m.armPct, m.esPct);
    }
    const val = primary / pts;
    return Math.abs(val) >= 0.05 ? val : null;
  }

  // ---------------- Original PoB2 Cascading Multi-Node Tooltip ----------------
  function resolvePathNodesList(detail) {
    if (!detail) return [];
    if (Array.isArray(detail.pathNodes) && detail.pathNodes.length > 0) {
      return detail.pathNodes.map((pn) => {
        const strId = String(pn.id ?? pn.nodeId ?? "");
        const graphNode = strId ? tv.nodeMap.get(strId) : null;
        const t = normType(pn.t ?? pn.type ?? graphNode?.t, pn);
        const stats = Array.isArray(pn.sd) && pn.sd.length ? pn.sd
          : (Array.isArray(pn.stats) && pn.stats.length ? pn.stats : (graphNode?.stats || []));
        return {
          id: strId,
          t,
          name: pn.dn || pn.name || graphNode?.name || (strId ? `Node #${strId}` : "Passive"),
          stats,
        };
      });
    }
    const ids = Array.isArray(detail.pathIds) ? detail.pathIds : (Array.isArray(detail.pathNodeIds) ? detail.pathNodeIds : []);
    return ids.map((rawId) => {
      const strId = String(rawId);
      const gn = tv.nodeMap.get(strId);
      return {
        id: strId,
        t: gn?.t || "S",
        name: gn?.name || `Node #${strId}`,
        stats: gn?.stats || [],
      };
    });
  }

  function buildCascadingPathHtml(hoveredNode, pathList, isAlloc) {
    if (!Array.isArray(pathList) || pathList.length <= 1) return "";

    // Order path so travel nodes lead cleanly into the hovered target node
    const ordered = pathList.slice();
    if (ordered.length > 1 && ordered[0].id === hoveredNode.id) {
      ordered.reverse();
    }

    const count = ordered.length;
    const hdrText = isAlloc
      ? `Unallocating all ${count} nodes (${count - 1} dependent) removes:`
      : `Allocating all ${count} nodes in path gives:`;

    const MAX_SHOWN = 7;
    let shown = ordered;
    let hiddenCount = 0;
    if (ordered.length > MAX_SHOWN) {
      // Always keep Notables/Keystones/Jewels + hovered target, plus first travel nodes up to MAX_SHOWN
      const priority = [];
      const travel = [];
      for (const pn of ordered) {
        if (pn.id === hoveredNode.id || pn.t === "K" || pn.t === "N" || pn.t === "J") priority.push(pn);
        else travel.push(pn);
      }
      const keepTravel = Math.max(2, MAX_SHOWN - priority.length);
      const pickedSet = new Set([...priority, ...travel.slice(0, keepTravel)]);
      shown = ordered.filter((pn) => pickedSet.has(pn));
      hiddenCount = ordered.length - shown.length;
    }

    const rowsHtml = shown.map((pn) => {
      const isMajor = pn.t === "K" || pn.t === "N" || pn.t === "J" || pn.id === hoveredNode.id;
      const cls = `tv-tt-cascade-node${isMajor ? " major" : ""}${isAlloc ? " refund" : ""}`;
      const sdLines = (pn.stats || []).slice(0, isMajor ? 4 : 2);
      if (!isMajor && sdLines.length === 1) {
        return `<div class="${cls}"><div class="tv-tt-cascade-sd">• ${esc(sdLines[0])}</div></div>`;
      }
      return `
        <div class="${cls}">
          <div class="tv-tt-cascade-name">${esc(pn.name)}</div>
          ${sdLines.map((line) => `<div class="tv-tt-cascade-sd">• ${esc(line)}</div>`).join("")}
        </div>
      `;
    }).join("");

    const moreHtml = hiddenCount > 0
      ? `<div class="tv-tt-cascade-more">+ ${hiddenCount} more travel node${hiddenCount === 1 ? "" : "s"} in path</div>`
      : "";

    return `
      <div class="tv-tt-cascade">
        <div class="tv-tt-cascade-hdr${isAlloc ? " refund" : ""}">${esc(hdrText)}</div>
        ${rowsHtml}
        ${moreHtml}
      </div>
    `;
  }

  function buildTooltipCompareHtml(detail, isAlloc, pathCount) {
    const delta = detail?.delta;
    if (!delta) return "";

    const actionVerb = isAlloc ? "Unallocating" : "Allocating";
    const subject = pathCount > 1 ? `all ${pathCount} nodes` : "this node";
    const hdr = `<div class="tv-tt-delta-hdr${isAlloc ? " refund" : ""}">${actionVerb} ${subject} will give you:</div>`;

    // Prefer original PoB2 full cascading BuildDisplayStats compareLines!
    if (Array.isArray(delta.compareLines) && delta.compareLines.length > 0) {
      const rows = delta.compareLines.map((ln) => {
        const txt = ln.text || `${ln.label || ""}`;
        if (ln.isBetter) {
          return `<div class="tv-tt-cmp-row txt-pos"><span class="tv-tt-cmp-arrow">▲</span><span>${esc(txt)}</span></div>`;
        }
        if (ln.isWorse) {
          return `<div class="tv-tt-cmp-row txt-neg"><span class="tv-tt-cmp-arrow">▼</span><span>${esc(txt)}</span></div>`;
        }
        return `<div class="tv-tt-cmp-row" style="color:var(--text-muted)"><span class="tv-tt-cmp-arrow">•</span><span>${esc(txt)}</span></div>`;
      }).join("");
      return `<div class="tv-tt-delta">${hdr}${rows}</div>`;
    }

    // Fallback to structured summary deltas
    const deltaLines = formatDeltaLines(delta);
    if (!deltaLines.length) return "";
    const rows = deltaLines.map((l) =>
      `<div class="tv-tt-cmp-row ${l.cls}"><span class="tv-tt-cmp-arrow">${l.isBetter ? "▲" : "▼"}</span><span>${esc(l.text)}</span></div>`
    ).join("");
    return `<div class="tv-tt-delta">${hdr}${rows}</div>`;
  }

  function formatAnointRecipe(recipe) {
    if (!Array.isArray(recipe) || !recipe.length) return "";
    const cleaned = recipe.map((r) => String(r || "").replace(/^distilled\s+/i, "").trim()).filter(Boolean);
    if (!cleaned.length) return "";
    return `Distilled ${cleaned.join(" + ")}`;
  }

  function buildUnlockInfoHtml(node, detail = null) {
    if (!node) return "";
    const ui = detail?.unlockInfo || null;
    const isAlloc = tv.allocSet.has(node.id);
    const curAscLow = (tv.curAscName && tv.curAscName !== "None") ? tv.curAscName.toLowerCase() : "";
    const isOtherAsc = Boolean(node.asc && (!curAscLow || node.asc.toLowerCase() !== curAscLow));

    const nodeLocked = node.asc ? (isOtherAsc && !isAlloc) : Boolean(node.locked);
    const locked = (ui && ui.locked != null)
      ? Boolean(ui.locked)
      : ((detail && detail.locked != null) ? Boolean(detail.locked) : nodeLocked);
    const isQuest = Boolean(
      ui?.isQuest ?? (ui?.kind === "quest") ?? detail?.isQuest ?? node.isQuest
    );
    const recipe = (Array.isArray(ui?.recipe) && ui.recipe.length)
      ? ui.recipe
      : ((Array.isArray(detail?.recipe) && detail.recipe.length) ? detail.recipe : node.recipe);

    let where = ui?.where || ui?.how || ui?.text || ui?.description || detail?.unlockHint || node.unlockHint || "";
    const reqNodes = Array.isArray(ui?.requires) ? ui.requires : (Array.isArray(ui?.requiredNodes) ? ui.requiredNodes : null);
    if (!where && reqNodes && reqNodes.length) {
      where = `Requires allocating: ${reqNodes.join(", ")}`;
    }
    if (!where && isOtherAsc) {
      where = `Requires ${node.asc} Ascendancy — unlock via Trial of the Sekhemas (Act 2) or Trial of Chaos (Act 3) and select ${node.asc}.`;
    } else if (!where && locked && recipe && recipe.length) {
      where = `Anoint-Only Notable — instill your Amulet at Delirium using ${formatAnointRecipe(recipe)}.`;
    } else if (!where && locked) {
      where = "Requires meeting this node's campaign quest, ascendancy, or tree unlock condition.";
    }

    const parts = [];
    if (locked || where) {
      const boxCls = locked
        ? "locked"
        : (isQuest ? "quest" : (node.asc ? "asc" : ""));
      let hdr;
      if (locked) {
        hdr = ui?.title ? `🔒 Locked — ${ui.title}` : "🔒 Locked — How to Unlock:";
      } else if (isQuest) {
        hdr = ui?.title ? `📜 ${ui.title}` : "📜 Campaign Quest Reward:";
      } else if (node.asc) {
        hdr = ui?.title ? `✦ ${ui.title}` : `✦ ${node.asc} Ascendancy:`;
      } else {
        hdr = ui?.title ? `🔓 ${ui.title}` : "🔓 How to Obtain:";
      }
      parts.push(`
        <div class="tv-unlock-box ${boxCls}">
          <div class="tv-unlock-hdr">${esc(hdr)}</div>
          <div class="tv-unlock-where">${esc(where)}</div>
        </div>
      `);
    }

    if (recipe && recipe.length) {
      parts.push(`
        <div class="tv-anoint-strip">
          ⚗ Amulet Anoint (Delirium): <b>${esc(formatAnointRecipe(recipe))}</b>
        </div>
      `);
    }

    return parts.join("");
  }

  function showNodeTooltip(node, detail, clientX, clientY) {
    if (!tv.tooltipEl || !node) return;
    const isAlloc = tv.allocSet.has(node.id);
    const stats = (detail?.stats && detail.stats.length ? detail.stats : (detail?.sd || detail?.node?.stats || node.stats)) || [];
    const title = detail?.dn || detail?.name || detail?.node?.dn || detail?.node?.name || node.name || `Node #${node.id}`;
    const typeLbl = TYPE_LABELS[node.t] || "Passive";
    const asc = detail?.ascendancyName || detail?.asc || node.asc || "";

    const pathList = resolvePathNodesList(detail);
    const pathCost = detail ? (detail.pathCost ?? detail.pointCost ?? detail.points ?? pathList.length) : null;
    const unlockHtml = buildUnlockInfoHtml(node, detail);
    const cascadeHtml = detail ? buildCascadingPathHtml(node, pathList, isAlloc) : "";
    const compareHtml = detail ? buildTooltipCompareHtml(detail, isAlloc, pathCost || 1) : "";
    const socketedJewel = node.t === "J" ? tv.jewelMap.get(node.id) : null;
    const jewelHtml = socketedJewel ? `
      <div style="margin-top:8px;padding:7px 9px;border-radius:5px;border:1px solid rgba(208,162,79,0.45);background:rgba(16,13,10,0.9)">
        <div style="font-size:10px;text-transform:uppercase;letter-spacing:0.6px;color:var(--text-dim);margin-bottom:2px">Socketed Jewel</div>
        <div class="txt-${esc(socketedJewel.rarity || "RARE")}" style="font-weight:700;font-size:12px">${esc(socketedJewel.title || socketedJewel.name)}</div>
        ${socketedJewel.baseName ? `<div style="font-size:10.5px;color:var(--text-muted);margin-bottom:4px">${esc(socketedJewel.baseName)}</div>` : ""}
        ${(socketedJewel.mods || []).map((m) => `<div class="tv-tt-stat" style="color:#88b8ff">${esc(m)}</div>`).join("")}
      </div>
    ` : "";

    let footHtml = "";
    if (!detail) {
      footHtml = `<div class="tv-tt-foot muted">Calculating shortest path &amp; live PoB2 stat diff…</div>`;
    } else if (isAlloc) {
      if (node.t === "A" || node.t === "C") {
        footHtml = `<div class="tv-tt-foot muted">Allocated · Starting Node</div>`;
      } else {
        footHtml = `<div class="tv-tt-foot refund">Allocated · Click to refund${pathCost > 0 ? ` (−${pathCost} node${pathCost === 1 ? "" : "s"})` : ""}</div>`;
      }
    } else if (pathCost > 0) {
      footHtml = `<div class="tv-tt-foot">${pathCost} node${pathCost === 1 ? "" : "s"} in trace path · Click to allocate</div>`;
    } else {
      footHtml = `<div class="tv-tt-foot muted">Unreachable from current passive tree</div>`;
    }

    tv.tooltipEl.innerHTML = `
      <div class="tv-tt-hdr ${esc(node.t)}">
        <div class="tv-tt-title">${esc(title)}</div>
        <div class="tv-tt-sub">${esc(typeLbl)}${asc ? ` · ${esc(asc)}` : ""}${isAlloc ? " · Allocated" : ""}</div>
      </div>
      <div class="tv-tt-body">
        ${stats.length ? stats.map((s) => `<div class="tv-tt-stat">${esc(s)}</div>`).join("") : (socketedJewel ? "" : `<div class="tv-tt-stat" style="color:var(--text-dim)">No stat description</div>`)}
        ${jewelHtml}
        ${unlockHtml}
        ${cascadeHtml}
      </div>
      ${compareHtml}
      ${footHtml}
    `;
    tv.tooltipEl.classList.remove("hidden");
    positionNodeTooltip(clientX, clientY);
  }

  function positionNodeTooltip(clientX, clientY) {
    if (!tv.tooltipEl || tv.tooltipEl.classList.contains("hidden")) return;
    const pad = 16;
    const tw = tv.tooltipEl.offsetWidth || 392;
    const th = tv.tooltipEl.offsetHeight || 220;
    let x = clientX + pad;
    let y = clientY + pad;
    if (x + tw > window.innerWidth - 8) x = Math.max(8, clientX - tw - pad);
    if (y + th > window.innerHeight - 8) y = Math.max(8, window.innerHeight - th - 8);
    tv.tooltipEl.style.left = `${x}px`;
    tv.tooltipEl.style.top = `${y}px`;
  }

  function hideNodeTooltip() {
    tv.tooltipEl?.classList.add("hidden");
  }

  async function fetchNodeDetail(nodeId, forHover = true) {
    if (!tv.activated) return null;
    const strId = String(nodeId);
    const node = tv.nodeMap.get(strId);
    if (!node) return null;

    const rev = getBuildRev();
    const cacheKey = `${rev}:${strId}`;
    const applyDetail = (res) => {
      if (!res || !tv.activated || getBuildRev() !== rev) return;
      if (forHover && tv.hoveredNodeId === strId) {
        tv.hoverDetail = res;
        updatePathPreview(res.pathIds, tv.allocSet.has(strId));
        showNodeTooltip(node, res, tv.lastMouseX, tv.lastMouseY);
        if (res.delta && B().previewDeltaOnSheet) B().previewDeltaOnSheet(res.delta);
      }
      if (tv.selectedNodeId === strId) {
        renderSelectedInspector(res);
      }
    };

    const cached = tv.detailCache.get(cacheKey);
    if (cached) {
      applyDetail(cached);
      return cached;
    }

    let req = tv.detailInFlight.get(cacheKey);
    if (!req) {
      const rpcFn = B().rpcQuiet || B().rpc;
      req = rpcFn("get_tree_node_detail", {
        nodeId: Number.isFinite(node.numId) ? node.numId : strId,
        previewDelta: true,
      }).finally(() => {
        if (tv.detailInFlight.get(cacheKey) === req) {
          tv.detailInFlight.delete(cacheKey);
        }
      });
      tv.detailInFlight.set(cacheKey, req);
    }

    try {
      const res = await req;
      if (getBuildRev() !== rev) return null;
      tv.detailCache.set(cacheKey, res);
      if (!tv.activated) return res;
      applyDetail(res);
      return res;
    } catch (_) {
      return null;
    }
  }

  async function toggleNode(nodeId) {
    const strId = String(nodeId);
    const node = tv.nodeMap.get(strId);
    const rpcId = node && Number.isFinite(node.numId) ? node.numId : Number(nodeId);
    let r;
    try {
      r = await B().rpc("toggle_tree_node", { nodeId: rpcId });
    } catch (_) {
      return;
    }
    tv.detailCache.clear();
    tv.detailInFlight.clear();
    tv.rankCache.clear();
    tv.rankLoadedKey = null;
    if (B().clearSheetPreview) B().clearSheetPreview();
    if (r?.state) {
      B().applyNewState(r.state, r.delta);
    } else {
      if (r?.allocIds) syncAllocFromState(r.allocIds);
      render();
    }
    if (tv.hoveredNodeId) {
      fetchNodeDetail(tv.hoveredNodeId, true);
      if (tv.selectedNodeId && tv.selectedNodeId !== tv.hoveredNodeId) {
        fetchNodeDetail(tv.selectedNodeId, false);
      }
    } else if (tv.selectedNodeId) {
      fetchNodeDetail(tv.selectedNodeId, false);
    }
    scheduleAutoRank(120);
  }

  async function switchAttributeNode(nodeId, attr) {
    const strId = String(nodeId);
    const node = tv.nodeMap.get(strId);
    if (!node) return;
    const rpcId = Number.isFinite(node.numId) ? node.numId : Number(nodeId);
    let r;
    try {
      r = await B().rpc("set_tree_attribute", { nodeId: rpcId, attr });
    } catch (_) {
      return;
    }
    if (r?.dn) node.name = String(r.dn);
    if (Array.isArray(r?.sd)) node.stats = r.sd.map(String);
    if (r?.icon) {
      node.icon = String(r.icon);
      node.iconKey = node.icon.toLowerCase();
    }
    node.searchBlob = `${node.name} ${node.asc} ${node.stats.join(" ")} ${node.unlockHint || ""} ${node.recipe ? node.recipe.join(" ") : ""}`.toLowerCase();
    tv.detailCache.clear();
    tv.detailInFlight.clear();
    tv.rankCache.clear();
    tv.rankLoadedKey = null;
    if (r?.state) {
      B().applyNewState(r.state, r.delta);
    } else {
      render();
    }
    if (tv.hoveredNodeId === strId) fetchNodeDetail(strId, true);
    else if (tv.selectedNodeId === strId) fetchNodeDetail(strId, false);
    scheduleAutoRank(120);
  }

  function detectCurrentAttribute(node, detail = null) {
    const text = `${detail?.dn || detail?.name || node.name || ""} ${((detail?.sd || node.stats || []).join(" "))}`.toLowerCase();
    if (text.includes("strength")) return "str";
    if (text.includes("dexterity")) return "dex";
    if (text.includes("intelligence")) return "int";
    return "";
  }

  // ---------------- Top Overlay Bar & Right Panel Renderers ----------------
  function renderTopOverlayBar() {
    if (!tv.rootEl) return;
    const st = B().getState ? B().getState() : null;
    const ch = st?.character || {};
    const tr = st?.tree || {};

    const curClass = ch.className || tr.className || tv.curClassName || tv.classes[0]?.name || "Ranger";
    const curAsc = ch.ascendClassName || tr.ascendClassName || tv.curAscName || "None";
    const curLevel = Number(ch.level || 1);

    const clsSel = tv.rootEl.querySelector("#tvClassSelect");
    const ascSel = tv.rootEl.querySelector("#tvAscSelect");
    const lvlEl = tv.rootEl.querySelector("#tvLevelVal");
    const ptsEl = tv.rootEl.querySelector("#tvPointsPill");

    if (clsSel) {
      clsSel.innerHTML = tv.classes.map((c) =>
        `<option value="${esc(c.name)}" data-cls-id="${esc(c.id)}" ${c.name.toLowerCase() === curClass.toLowerCase() ? "selected" : ""}>${esc(c.name)}</option>`
      ).join("");
    }
    const clsObj = tv.classes.find((c) => c.name.toLowerCase() === curClass.toLowerCase()) || tv.classes[0];
    if (ascSel && clsObj) {
      const ascs = [{ id: 0, name: "None" }, ...(clsObj.ascendancies || []).filter((a) => String(a.name || "").toLowerCase() !== "none")];
      ascSel.innerHTML = ascs.map((a) =>
        `<option value="${esc(a.name)}" data-asc-id="${esc(a.id)}" ${a.name.toLowerCase() === curAsc.toLowerCase() ? "selected" : ""}>${esc(a.name)}</option>`
      ).join("");
    }
    if (lvlEl) lvlEl.textContent = String(curLevel);

    let passUsed = tr.usedPassives ?? tr.passivesUsed ?? tr.pointsUsed;
    let ascUsed = tr.usedAscendancy ?? tr.ascendancyUsed ?? tr.ascPointsUsed;
    if (passUsed == null || ascUsed == null) {
      let p = 0;
      let a = 0;
      for (const id of tv.allocSet) {
        const n = tv.nodeMap.get(id);
        if (!n || n.t === "C" || n.t === "A") continue;
        if (n.asc) a++;
        else p++;
      }
      if (passUsed == null) passUsed = p;
      if (ascUsed == null) ascUsed = a;
    }
    const passMax = tr.maxPassives ?? tr.totalPassives ?? Math.max(1, (curLevel - 1) + 24);
    const ascMax = tr.maxAscendancy ?? tr.totalAscendancy ?? 8;
    if (ptsEl) {
      const over = passUsed > passMax || ascUsed > ascMax;
      ptsEl.classList.toggle("over-budget", over);
      ptsEl.title = `Passive points: ${passUsed} used / ${passMax} max at Level ${curLevel} (includes 24 campaign quest points) · Ascendancy: ${ascUsed} / ${ascMax}`;
      ptsEl.innerHTML = `
        <span>Pts: <b>${passUsed} / ${passMax}</b> (Lv ${curLevel})</span>
        <span>·</span>
        <span>Asc <b>${ascUsed}/${ascMax}</b></span>
      `;
    }
    const archEl = tv.rootEl.querySelector("#tvArchetypeBadge");
    if (archEl && ch.archetype) {
      archEl.textContent = ch.archetype.label || ch.archetype.tag || "Auto";
      archEl.className = `arch-pill arch-${esc(ch.archetype.id || "hit")}`;
    }
  }

  function renderSelectedInspector(detailOverride = null) {
    const box = tv.rootEl?.querySelector("#tvSelectedInspector");
    if (!box) return;
    if (!tv.selectedNodeId) {
      box.innerHTML = `<div class="hint-line">Click or hover any node on the tree to inspect stats, path cost, and live % deltas.</div>`;
      return;
    }
    const node = tv.nodeMap.get(tv.selectedNodeId);
    if (!node) return;
    const rev = getBuildRev();
    const detail = detailOverride || tv.detailCache.get(`${rev}:${node.id}`) || null;
    const isAlloc = tv.allocSet.has(node.id);
    const stats = (detail?.stats && detail.stats.length ? detail.stats : (detail?.sd || node.stats)) || [];
    const cost = detail ? (detail.pathCost ?? detail.pointCost ?? detail.points ?? (detail.pathIds ? detail.pathIds.length : 0)) : null;
    const badges = formatDeltaBadges(detail?.delta, 8);
    const unlockHtml = buildUnlockInfoHtml(node, detail);
    const socketedJewel = node.t === "J" ? tv.jewelMap.get(node.id) : null;
    const jewelInspHtml = socketedJewel ? `
      <div style="margin:6px 0;padding:7px 9px;border-radius:5px;border:1px solid rgba(208,162,79,0.45);background:rgba(16,13,10,0.82)">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:3px">
          <div>
            <div class="txt-${esc(socketedJewel.rarity || "RARE")}" style="font-weight:700;font-size:12px">${esc(socketedJewel.title || socketedJewel.name)}</div>
            ${socketedJewel.baseName ? `<div class="hint-line" style="margin:0">${esc(socketedJewel.baseName)} · Socketed Jewel</div>` : ""}
          </div>
          ${socketedJewel.itemId ? `<button class="poe-btn xs gold" data-tv-inspect-item="${esc(socketedJewel.itemId)}">Inspect Jewel</button>` : ""}
        </div>
        <div class="tv-insp-stats" style="margin-top:4px">
          ${(socketedJewel.mods || []).map((m) => `<div style="color:#88b8ff">${esc(m)}</div>`).join("")}
        </div>
      </div>
    ` : "";

    let attrSwitchHtml = "";
    if (node.attr && isAlloc) {
      const curAttr = detectCurrentAttribute(node, detail);
      attrSwitchHtml = `
        <div class="tv-attr-switch">
          <span class="tv-attr-lbl">Travel Attribute</span>
          <div class="tv-attr-btns">
            <button class="tv-attr-btn str ${curAttr === "str" ? "active" : ""}" data-tv-attr="str" data-tv-attr-node="${esc(node.id)}" title="Switch to +5 Strength">STR</button>
            <button class="tv-attr-btn dex ${curAttr === "dex" ? "active" : ""}" data-tv-attr="dex" data-tv-attr-node="${esc(node.id)}" title="Switch to +5 Dexterity">DEX</button>
            <button class="tv-attr-btn int ${curAttr === "int" ? "active" : ""}" data-tv-attr="int" data-tv-attr-node="${esc(node.id)}" title="Switch to +5 Intelligence">INT</button>
          </div>
        </div>
      `;
    }

    box.innerHTML = `
      <div class="tv-insp-top">
        <div class="tv-insp-name">${esc(detail?.dn || detail?.name || node.name || `Node #${node.id}`)}</div>
        <span class="tv-insp-type ${esc(node.t)}">${esc(TYPE_LABELS[node.t] || "Passive")}</span>
      </div>
      <div class="tv-insp-stats">
        ${stats.length ? stats.map((s) => `<div>${esc(s)}</div>`).join("") : (socketedJewel ? "" : `<div style="color:var(--text-dim)">No stat lines</div>`)}
      </div>
      ${jewelInspHtml}
      ${unlockHtml}
      ${attrSwitchHtml}
      ${badges.length ? `<div class="tv-insp-deltas">${badges.join("")}</div>` : ""}
      <div class="tv-insp-actions">
        <span class="hint" style="margin:0">${isAlloc ? "Allocated" : (cost != null ? `Path cost: +${cost} pt${cost === 1 ? "" : "s"}` : "Click Allocate Path to toggle")}</span>
        <div style="display:flex;gap:5px">
          <button class="poe-btn xs" data-tv-locate="${esc(node.id)}">Locate</button>
          <button class="poe-btn xs ${isAlloc ? "danger" : "gold"}" data-tv-alloc="${esc(node.id)}">${isAlloc ? "Refund" : "Allocate Path"}</button>
        </div>
      </div>
    `;
  }

  function renderRankedList() {
    const listEl = tv.rootEl?.querySelector("#tvRankList");
    if (!listEl) return;

    tv.rootEl.querySelectorAll("#tvRangePills .pill").forEach((p) => {
      p.classList.toggle("active", Number(p.dataset.tvRange) === tv.rankRange);
    });

    if (tv.rankingLoading) {
      listEl.innerHTML = `<div class="inspector-empty">Auto-scoring Notables, Keystones &amp; Ascendancy nodes via live PoB2 engine…</div>`;
      return;
    }

    const q = (tv.rankSearch || "").trim().toLowerCase();
    const list = (tv.rankedNodes || []).filter((n) => {
      if (!q) return true;
      const hay = `${n.dn || n.name || ""} ${n.type || ""} ${n.ascendancyName || n.asc || ""} ${(n.stats || n.sd || []).join(" ")}`.toLowerCase();
      return q.split(/\s+/).every((tok) => hay.includes(tok));
    });

    if (!list.length) {
      listEl.innerHTML = `<div class="inspector-empty">${tv.rankedNodes.length ? "No suggested modifiers match your filter." : "No unallocated upgrade nodes found in this range. Try switching Range to <b>Medium ≤10 pts</b> or <b>Any</b>."}</div>`;
      return;
    }

    listEl.innerHTML = list.map((n) => {
      const id = String(n.nodeId ?? n.id);
      const t = normType(n.t ?? n.type, n);
      const isAlloc = tv.allocSet.has(id);
      const pts = Number(n.pathCost ?? n.points ?? n.dist ?? (n.pathIds ? n.pathIds.length : 1));
      const badges = formatDeltaBadges(n, 8);
      const perPt = computePerPointPct(n, pts);
      const ascName = n.ascendancyName || n.asc || tv.nodeMap.get(id)?.asc || "";
      const stats = (n.stats || n.sd || tv.nodeMap.get(id)?.stats || []).slice(0, 2);

      return `
        <div class="tv-rank-card type-${esc(t)} ${isAlloc ? "allocated" : ""}" data-tv-rank-id="${esc(id)}">
          <div class="tv-rank-head">
            <div style="min-width:0">
              <div class="tv-rank-title">${esc(n.dn || n.name || tv.nodeMap.get(id)?.name || `Node #${id}`)}</div>
              <div class="tv-rank-meta">
                <span class="tv-insp-type ${esc(t)}">${esc(TYPE_LABELS[t] || "Notable")}</span>
                ${ascName ? `<span class="tv-insp-type asc">${esc(ascName)}</span>` : ""}
              </div>
            </div>
            <div class="tv-cost-col">
              <span class="tv-pts-badge">${isAlloc ? "Allocated" : `${pts} pt${pts === 1 ? "" : "s"}`}</span>
              ${!isAlloc && perPt != null ? `<span class="tv-perpt-badge">(${fmtPct(perPt)} / pt)</span>` : ""}
            </div>
          </div>
          ${badges.length ? `<div class="tv-rank-badges">${badges.join("")}</div>` : ""}
          ${stats.length ? `<div class="tv-rank-stats">${stats.map(esc).join("<br>")}</div>` : ""}
          <div class="tv-rank-foot">
            <button class="poe-btn xs" data-tv-locate="${esc(id)}">Locate</button>
            <button class="poe-btn xs ${isAlloc ? "danger" : "gold"}" data-tv-alloc="${esc(id)}">${isAlloc ? "Refund" : "Allocate Path"}</button>
          </div>
        </div>
      `;
    }).join("");
  }

  function updateSearchMatches() {
    const q = (tv.searchQuery || "").trim().toLowerCase();
    tv.searchMatches = [];
    tv.searchMatchSet.clear();
    tv.searchCursor = 0;

    if (q) {
      const toks = q.split(/\s+/).filter(Boolean);
      const matchTok = (n, tok) => {
        let hay = n.searchBlob;
        if (n.t === "J") {
          const jw = tv.jewelMap.get(n.id);
          if (jw) {
            hay += ` ${jw.title || ""} ${jw.name || ""} ${jw.baseName || ""} ${(jw.mods || []).join(" ")}`.toLowerCase();
          }
        }
        if (tok === "keystone") return n.t === "K" || hay.includes("keystone");
        if (tok === "jewel") return n.t === "J" || hay.includes("jewel");
        if (tok === "es") return hay.includes("energy shield") || hay.includes(" es ");
        if (tok === "dot") return /damage over time|bleed|poison|ignite|ailment|damaging ailment/.test(hay);
        if (tok === "crit") return hay.includes("critical") || hay.includes("crit");
        return hay.includes(tok);
      };
      for (let i = 0; i < tv.nodes.length; i++) {
        const n = tv.nodes[i];
        if (n.t === "C") continue;
        if (toks.every((tok) => matchTok(n, tok))) {
          tv.searchMatches.push(n);
          tv.searchMatchSet.add(n.id);
        }
      }
    }

    const badge = tv.rootEl?.querySelector("#tvSearchCount");
    const nextBtn = tv.rootEl?.querySelector("#tvBtnNextMatch");
    if (badge) {
      badge.textContent = q ? `${tv.searchMatches.length} match${tv.searchMatches.length === 1 ? "" : "es"}` : "";
    }
    if (nextBtn) {
      nextBtn.classList.toggle("hidden", tv.searchMatches.length === 0);
    }
    tv.rootEl?.querySelectorAll(".tv-qpill").forEach((p) => {
      p.classList.toggle("active", q === String(p.dataset.tvQpill || "").toLowerCase());
    });
    requestRedraw();
  }

  function setSearch(query) {
    const val = String(query ?? "");
    tv.searchQuery = val;
    const inp = tv.rootEl?.querySelector("#tvTreeSearch");
    if (inp && inp.value !== val) inp.value = val;
    if (!tv.graphLoaded) {
      tv.pendingSearchQuery = val;
      return;
    }
    updateSearchMatches();
  }

  async function loadTreeGraph(force = false) {
    if (tv.graphLoading || (tv.graphLoaded && !force)) return;
    tv.graphLoading = true;
    loadTreeManifest();
    const overlay = tv.rootEl?.querySelector("#tvCanvasLoading");
    if (overlay) overlay.classList.remove("hidden");
    try {
      const data = await B().rpc("get_tree_data", {});
      normalizeGraph(data);
      syncAllocFromState(data?.allocIds, data?.jewels, data?.treeVersion);
      renderTopOverlayBar();
      resizeCanvas();
      if (!tv.hasFittedInitial && tv.viewW > 20) {
        tv.hasFittedInitial = true;
        centerOnBuild(false);
      } else {
        requestRedraw();
      }
      if (tv.pendingSearchQuery != null) {
        const pq = tv.pendingSearchQuery;
        tv.pendingSearchQuery = null;
        setSearch(pq);
      } else if (tv.searchQuery.trim()) {
        updateSearchMatches();
      }
      if (tv.pendingLocateNodeId != null) {
        const pid = tv.pendingLocateNodeId;
        tv.pendingLocateNodeId = null;
        locateNode(pid);
      }
    } catch (_) {
      // toast handled by StudioBridge
    } finally {
      tv.graphLoading = false;
      if (overlay) overlay.classList.add("hidden");
    }
  }

  function scheduleAutoRank(delayMs = 90, force = false) {
    clearTimeout(tv.rankTimer);
    tv.rankTimer = setTimeout(() => {
      if (!tv.activated) return;
      runRankBestNodes(force);
    }, delayMs);
  }

  async function runRankBestNodes(force = false) {
    const rev = getBuildRev();
    const key = `${rev}|${tv.rankFocus}|${tv.rankRange}`;
    if (!force && tv.rankCache.has(key)) {
      tv.rankedNodes = tv.rankCache.get(key);
      tv.rankLoadedKey = key;
      rebuildPowerMap();
      renderRankedList();
      if (getTreeOptions().showNodePower) requestRedraw();
      return;
    }
    const seq = ++tv._rankReqSeq;
    tv.rankingLoading = true;
    renderRankedList();
    try {
      const rpcFn = B().rpcQuiet || B().rpc;
      const res = await rpcFn("rank_tree_nodes", {
        focus: tv.rankFocus,
        maxDist: tv.rankRange,
        maxPoints: tv.rankRange,
        limit: 40,
      });
      if (seq !== tv._rankReqSeq) return;
      const list = res?.nodes || res?.ranked || res?.results || [];
      tv.rankedNodes = list;
      tv.rankArchetype = res?.archetype || (B().getState && B().getState()?.character?.archetype) || null;
      const archEl = tv.rootEl?.querySelector("#tvArchetypeBadge");
      if (archEl && tv.rankArchetype) {
        archEl.textContent = tv.rankArchetype.label || tv.rankArchetype.tag || "Auto";
        archEl.className = `arch-pill arch-${esc(tv.rankArchetype.id || "hit")}`;
      }
      tv.rankCache.set(key, list);
      tv.rankLoadedKey = key;
      rebuildPowerMap();
      if (getTreeOptions().showNodePower) requestRedraw();
    } catch (_) {
      if (seq !== tv._rankReqSeq) return;
    } finally {
      if (seq === tv._rankReqSeq) {
        tv.rankingLoading = false;
        renderRankedList();
      }
    }
  }

  async function commitClassAscendancy(overrides = {}) {
    const st = B().getState ? B().getState() : null;
    const ch = st?.character || {};
    const clsSel = tv.rootEl.querySelector("#tvClassSelect");
    const ascSel = tv.rootEl.querySelector("#tvAscSelect");
    const className = overrides.className ?? clsSel?.value ?? ch.className;
    const clsObj = tv.classes.find((c) => c.name.toLowerCase() === String(className || "").toLowerCase()) || tv.classes[0];
    const ascendClassName = overrides.ascendClassName ?? ascSel?.value ?? ch.ascendClassName ?? "None";
    const ascObj = (clsObj?.ascendancies || []).find((a) => a.name.toLowerCase() === String(ascendClassName || "").toLowerCase());
    const level = Math.max(1, Math.min(100, Number(overrides.level ?? ch.level ?? 1)));

    let r;
    try {
      r = await B().rpc("set_class_ascendancy", {
        classId: clsObj?.id,
        className: clsObj?.name || className,
        ascendClassId: ascObj ? ascObj.id : 0,
        ascendClassName: ascObj ? ascObj.name : "None",
        level,
      });
    } catch (_) {
      return;
    }
    const prevClassId = tv.curClassId;
    const nextClassId = clsObj?.id ?? r?.state?.character?.classId ?? prevClassId;
    const classChanged = prevClassId !== null && nextClassId !== null && nextClassId !== prevClassId;
    tv.detailCache.clear();
    tv.detailInFlight.clear();
    tv.rankCache.clear();
    tv.rankLoadedKey = null;
    if (classChanged) {
      tv.graphLoaded = false;
    }
    if (r?.state) {
      B().applyNewState(r.state, r.delta);
    } else {
      if (r?.allocIds) syncAllocFromState(r.allocIds);
      render();
    }
    prewarmCurrentClassBg();
    requestRedraw();
    if (!tv.graphLoading) scheduleAutoRank(120, true);
  }

  function toggleSuggestionsDrawer() {
    tv.sideCollapsed = !tv.sideCollapsed;
    const ws = tv.rootEl?.querySelector("#tvWorkspace");
    const btn = tv.rootEl?.querySelector("#tvBtnToggleSide");
    if (ws) ws.classList.toggle("side-collapsed", tv.sideCollapsed);
    if (btn) {
      btn.textContent = tv.sideCollapsed ? "◂ Suggestions" : "Suggestions ▸";
      btn.classList.toggle("active", !tv.sideCollapsed);
      btn.title = tv.sideCollapsed ? "Show Suggested Tree Modifiers panel" : "Hide Suggested Tree Modifiers panel for full-width tree";
    }
    requestAnimationFrame(() => resizeCanvas());
  }

  function buildShell() {
    tv.rootEl.innerHTML = `
      <div id="tvWorkspace" class="tv-workspace">
        <!-- LEFT: 1:1 Original Path of Exile 2 Passive Tree Canvas -->
        <section class="panel tv-canvas-panel">
          <div class="tv-overlay-bar">
            <div class="tv-bar-group">
              <select id="tvClassSelect" class="poe-select sm" title="Character Class"></select>
              <select id="tvAscSelect" class="poe-select sm" title="Ascendancy Class"></select>
              <span class="tv-lvl-wrap" title="Character Level">
                <span class="tv-lvl-lbl">Lv</span>
                <button id="tvBtnLvlMinus" class="poe-btn xs">−</button>
                <span id="tvLevelVal" class="tv-lvl-val">1</span>
                <button id="tvBtnLvlPlus" class="poe-btn xs">+</button>
              </span>
              <span id="tvPointsPill" class="tv-points-pill">Passives: <b>0</b> · Ascendancy: <b>0</b></span>
            </div>

            <div class="tv-bar-group">
              <div class="tv-search-wrap">
                <input id="tvTreeSearch" class="poe-input sm" type="text" placeholder="Search nodes / stats…" />
                <span id="tvSearchCount" class="tv-match-badge"></span>
                <button id="tvBtnNextMatch" class="poe-btn xs gold hidden" title="Jump to next matching node">Next</button>
              </div>
              <div class="tv-quick-pills" id="tvQuickPills" title="Quick passive search filters">
                <button type="button" class="tv-qpill" data-tv-qpill="Life">Life</button>
                <button type="button" class="tv-qpill" data-tv-qpill="ES">ES</button>
                <button type="button" class="tv-qpill" data-tv-qpill="Resist">Resist</button>
                <button type="button" class="tv-qpill" data-tv-qpill="Crit">Crit</button>
                <button type="button" class="tv-qpill" data-tv-qpill="DoT">DoT</button>
                <button type="button" class="tv-qpill" data-tv-qpill="Jewel">Jewel</button>
                <button type="button" class="tv-qpill" data-tv-qpill="Keystone">Keystone</button>
              </div>
              <button id="tvBtnCenter" class="poe-btn xs" title="Center camera on allocated build">Center Build</button>
              <button id="tvBtnReset" class="poe-btn xs" title="Fit full passive tree">Reset Zoom</button>
              <button id="tvBtnZoomOut" class="poe-btn xs" title="Zoom Out">−</button>
              <button id="tvBtnZoomIn" class="poe-btn xs" title="Zoom In">+</button>
              <button id="tvBtnToggleSide" class="poe-btn xs active" title="Hide Suggested Tree Modifiers panel for full-width tree">Suggestions ▸</button>
            </div>
          </div>

          <div class="tv-canvas-stage">
            <canvas id="tvCanvas" class="tv-canvas"></canvas>
            <div id="tvCanvasLoading" class="tv-canvas-loading hidden">Loading Official PoE 2 Passive Skill Tree…</div>
            <div class="tv-canvas-hud">
              <span><i class="tv-hud-dot" style="background:#e0b35a"></i>Allocated</span>
              <span><i class="tv-hud-dot" style="background:#5bd98b"></i>Trace Path</span>
              <span><i class="tv-hud-dot" style="background:#e85a5a"></i>Refund</span>
              <span>Drag to Pan · Wheel to Zoom · Click Node to Allocate / Refund</span>
            </div>
          </div>
        </section>

        <!-- RIGHT: Auto-Suggested Tree Modifiers & Selected Node Inspector -->
        <aside class="panel tv-side-panel">
          <div class="panel-header">
            <div class="panel-title">⚡ Suggested Tree Modifiers</div>
            <span id="tvArchetypeBadge" class="arch-pill" title="Auto-detected build archetype">Auto</span>
          </div>

          <div id="tvSelectedInspector" class="tv-inspector-box">
            <div class="hint-line">Click or hover any node on the tree to inspect stats, path cost, and live % deltas.</div>
          </div>

          <div class="pane-toolbar">
            <div class="filter-row">
              <select id="tvFocusSelect" class="poe-select sm" style="flex:1">
                <option value="overall">Focus: Best for Build</option>
                <option value="bleed">Focus: Bleed DPS %</option>
                <option value="dotDps">Focus: DoT (Bleed / Poison / Ignite) %</option>
                <option value="hitDps">Focus: Hit DPS %</option>
                <option value="ehp">Focus: EHP %</option>
                <option value="life">Focus: Max Life %</option>
                <option value="evasion">Focus: Evasion %</option>
                <option value="armour">Focus: Armour %</option>
                <option value="es">Focus: ES %</option>
              </select>
            </div>

            <div class="pill-row" id="tvRangePills">
              <button class="pill" data-tv-range="5">Nearby ≤5 pts</button>
              <button class="pill active" data-tv-range="10">Medium ≤10 pts</button>
              <button class="pill" data-tv-range="999">Any</button>
            </div>

            <div class="filter-row">
              <input id="tvRankSearch" class="poe-input sm" type="text" placeholder="Filter suggested nodes or stats…" />
            </div>
          </div>

          <div id="tvRankList" class="tv-rank-list">
            <div class="inspector-empty">Auto-scoring top Keystones, Notables &amp; Ascendancy nodes…</div>
          </div>
        </aside>
      </div>
    `;

    tv.canvas = tv.rootEl.querySelector("#tvCanvas");
    tv.ctx = tv.canvas.getContext("2d");

    if (!document.getElementById("tvNodeTooltip")) {
      const tt = document.createElement("div");
      tt.id = "tvNodeTooltip";
      tt.className = "tv-node-tooltip hidden";
      document.body.appendChild(tt);
    }
    tv.tooltipEl = document.getElementById("tvNodeTooltip");
  }

  function wireEvents() {
    const root = tv.rootEl;
    const canvas = tv.canvas;

    if (typeof ResizeObserver !== "undefined") {
      tv.resizeObserver = new ResizeObserver(() => resizeCanvas());
      tv.resizeObserver.observe(canvas.parentElement);
    } else {
      window.addEventListener("resize", resizeCanvas);
    }

    if (B().onOptionChange) {
      tv.optionUnsub = B().onOptionChange(() => {
        requestRedraw();
      });
    }

    canvas.addEventListener("mousedown", (e) => {
      if (e.button !== 0) return;
      tv.camAnim = null;
      tv.dragging = true;
      tv.dragStartX = e.clientX;
      tv.dragStartY = e.clientY;
      tv.dragCamX = tv.cam.x;
      tv.dragCamY = tv.cam.y;
      tv.dragDist = 0;
      canvas.classList.add("dragging");
      hideNodeTooltip();
    });

    window.addEventListener("mousemove", (e) => {
      if (!tv.dragging) return;
      const dx = e.clientX - tv.dragStartX;
      const dy = e.clientY - tv.dragStartY;
      tv.dragDist = Math.hypot(dx, dy);
      tv.cam.x = tv.dragCamX - dx / tv.cam.scale;
      tv.cam.y = tv.dragCamY - dy / tv.cam.scale;
      requestRedraw();
    });

    window.addEventListener("mouseup", () => {
      if (!tv.dragging) return;
      tv.dragging = false;
      canvas.classList.remove("dragging");
    });

    canvas.addEventListener("mousemove", (e) => {
      if (tv.dragging) return;
      const rect = canvas.getBoundingClientRect();
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;
      tv.lastMouseX = e.clientX;
      tv.lastMouseY = e.clientY;

      const hit = findNodeAtScreen(sx, sy);
      canvas.classList.toggle("hovering", Boolean(hit));

      if (!hit) {
        if (tv.hoveredNodeId !== null) {
          tv.hoveredNodeId = null;
          clearTimeout(tv.hoverTimer);
          clearPathPreview();
          hideNodeTooltip();
          if (B().clearSheetPreview) B().clearSheetPreview();
        }
        return;
      }

      if (hit.id !== tv.hoveredNodeId) {
        tv.hoveredNodeId = hit.id;
        clearTimeout(tv.hoverTimer);
        const rev = getBuildRev();
        const cached = tv.detailCache.get(`${rev}:${hit.id}`);
        if (cached) {
          tv.hoverDetail = cached;
          updatePathPreview(cached.pathIds, tv.allocSet.has(hit.id));
          showNodeTooltip(hit, cached, e.clientX, e.clientY);
          if (cached.delta && B().previewDeltaOnSheet) B().previewDeltaOnSheet(cached.delta);
        } else {
          clearPathPreview();
          if (B().clearSheetPreview) B().clearSheetPreview();
          showNodeTooltip(hit, null, e.clientX, e.clientY);
          const targetId = hit.id;
          tv.hoverTimer = setTimeout(() => {
            if (!tv.activated) return;
            if (tv.hoveredNodeId === targetId) {
              fetchNodeDetail(targetId, true);
            }
          }, 70);
        }
      } else {
        positionNodeTooltip(e.clientX, e.clientY);
      }
    });

    canvas.addEventListener("mouseleave", () => {
      tv.hoveredNodeId = null;
      clearTimeout(tv.hoverTimer);
      clearPathPreview();
      hideNodeTooltip();
      if (B().clearSheetPreview) B().clearSheetPreview();
      canvas.classList.remove("hovering");
    });

    canvas.addEventListener("click", (e) => {
      if (tv.dragDist > 4) return;
      const rect = canvas.getBoundingClientRect();
      const hit = findNodeAtScreen(e.clientX - rect.left, e.clientY - rect.top);
      if (!hit) return;
      tv.selectedNodeId = hit.id;
      renderSelectedInspector();
      toggleNode(hit.id);
    });

    canvas.addEventListener("wheel", (e) => {
      e.preventDefault();
      const rect = canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      const factor = e.deltaY < 0 ? 1.18 : 1 / 1.18;
      zoomBy(factor, mx, my);
    }, { passive: false });

    // Overlay Bar Controls
    root.querySelector("#tvClassSelect").addEventListener("change", (e) => {
      commitClassAscendancy({ className: e.target.value, ascendClassName: "None" });
    });
    root.querySelector("#tvAscSelect").addEventListener("change", (e) => {
      commitClassAscendancy({ ascendClassName: e.target.value });
    });
    root.querySelector("#tvBtnLvlMinus").addEventListener("click", () => {
      const cur = Number(B().getState?.()?.character?.level || 1);
      commitClassAscendancy({ level: Math.max(1, cur - 1) });
    });
    root.querySelector("#tvBtnLvlPlus").addEventListener("click", () => {
      const cur = Number(B().getState?.()?.character?.level || 1);
      commitClassAscendancy({ level: Math.min(100, cur + 1) });
    });

    root.querySelector("#tvTreeSearch").addEventListener("input", (e) => {
      tv.searchQuery = e.target.value;
      updateSearchMatches();
    });
    root.querySelector("#tvQuickPills")?.addEventListener("click", (e) => {
      const pill = e.target.closest("[data-tv-qpill]");
      if (!pill) return;
      const val = pill.dataset.tvQpill || "";
      const next = tv.searchQuery.trim().toLowerCase() === val.toLowerCase() ? "" : val;
      setSearch(next);
    });
    root.querySelector("#tvTreeSearch").addEventListener("keydown", (e) => {
      if (e.key === "Enter" && tv.searchMatches.length > 0) {
        const n = tv.searchMatches[tv.searchCursor % tv.searchMatches.length];
        tv.searchCursor = (tv.searchCursor + 1) % tv.searchMatches.length;
        locateNode(n.id);
      }
    });
    root.querySelector("#tvBtnNextMatch").addEventListener("click", () => {
      if (!tv.searchMatches.length) return;
      const n = tv.searchMatches[tv.searchCursor % tv.searchMatches.length];
      tv.searchCursor = (tv.searchCursor + 1) % tv.searchMatches.length;
      locateNode(n.id);
    });

    root.querySelector("#tvBtnCenter").addEventListener("click", () => centerOnBuild(true));
    root.querySelector("#tvBtnReset").addEventListener("click", () => resetZoom(true));
    root.querySelector("#tvBtnZoomIn").addEventListener("click", () => zoomBy(1.3));
    root.querySelector("#tvBtnZoomOut").addEventListener("click", () => zoomBy(1 / 1.3));
    root.querySelector("#tvBtnToggleSide").addEventListener("click", () => toggleSuggestionsDrawer());

    // Right Panel: Suggested Tree Modifiers
    root.querySelector("#tvFocusSelect").addEventListener("change", (e) => {
      tv.rankFocus = e.target.value;
      scheduleAutoRank(40, false);
    });
    root.querySelector("#tvRangePills").addEventListener("click", (e) => {
      const pill = e.target.closest("[data-tv-range]");
      if (!pill) return;
      tv.rankRange = Number(pill.dataset.tvRange);
      renderRankedList();
      scheduleAutoRank(40, false);
    });
    root.querySelector("#tvRankSearch").addEventListener("input", (e) => {
      tv.rankSearch = e.target.value;
      renderRankedList();
    });
    root.querySelector("#tvArchetypeBadge")?.addEventListener("click", () => runRankBestNodes(true));

    // Locate, Allocate & Attribute Switch delegation
    root.addEventListener("click", (e) => {
      const attrBtn = e.target.closest("[data-tv-attr]");
      if (attrBtn) {
        const id = attrBtn.dataset.tvAttrNode;
        const attr = attrBtn.dataset.tvAttr;
        if (id && attr) switchAttributeNode(id, attr);
        return;
      }
      const inspItemBtn = e.target.closest("[data-tv-inspect-item]");
      if (inspItemBtn) {
        const itemId = Number(inspItemBtn.dataset.tvInspectItem || 0);
        if (itemId && B().inspectItemById) B().inspectItemById(itemId);
        return;
      }
      const locBtn = e.target.closest("[data-tv-locate]");
      if (locBtn) {
        const id = locBtn.dataset.tvLocate;
        const item = tv.rankedNodes.find((x) => String(x.nodeId ?? x.id) === String(id));
        locateNode(id, item?.pathIds || null);
        return;
      }
      const allocBtn = e.target.closest("[data-tv-alloc]");
      if (allocBtn) {
        const id = allocBtn.dataset.tvAlloc;
        tv.selectedNodeId = String(id);
        toggleNode(id);
      }
    });

    // Hovering a suggested modifier card previews its path on the canvas + deltas on sheet
    const rankList = root.querySelector("#tvRankList");
    rankList.addEventListener("mouseover", (e) => {
      const card = e.target.closest("[data-tv-rank-id]");
      if (!card) {
        if (B().clearSheetPreview) B().clearSheetPreview();
        return;
      }
      const id = card.dataset.tvRankId;
      if (tv.previewCardNodeId === id) return;
      tv.previewCardNodeId = id;
      const item = tv.rankedNodes.find((x) => String(x.nodeId ?? x.id) === id);
      if (item?.delta && B().previewDeltaOnSheet) {
        B().previewDeltaOnSheet(item.delta);
      }
      if (item?.pathIds) {
        updatePathPreview(item.pathIds, tv.allocSet.has(id));
      } else {
        requestRedraw();
      }
    });
    rankList.addEventListener("mouseleave", () => {
      if (B().clearSheetPreview) B().clearSheetPreview();
      if (tv.previewCardNodeId !== null) {
        tv.previewCardNodeId = null;
        if (!tv.hoveredNodeId) clearPathPreview();
        else requestRedraw();
      }
    });
  }

  function init(rootEl) {
    if (!rootEl) return;
    tv.rootEl = rootEl;
    injectStyles();
    buildShell();
    wireEvents();
    loadTreeManifest();
    tv.initialized = true;
    render();
  }

  function render() {
    if (!tv.initialized || !tv.rootEl) return;
    const { revChanged, buildChanged, treeVersionChanged, classChanged } = syncAllocFromState();
    if (tv.activated && (!tv.graphLoaded || buildChanged || treeVersionChanged || classChanged)) {
      loadTreeGraph(true).then(() => {
        scheduleAutoRank(60, false);
      });
      return;
    }
    if ((buildChanged || revChanged) && tv.graphLoaded && tv.searchQuery.trim()) {
      updateSearchMatches();
    }
    renderTopOverlayBar();
    renderSelectedInspector();
    renderRankedList();
    if (revChanged && tv.activated && tv.graphLoaded) {
      clearPathPreview();
      hideNodeTooltip();
      if (B().clearSheetPreview) B().clearSheetPreview();
      if (tv.hoveredNodeId && tv.selectedNodeId === tv.hoveredNodeId) {
        fetchNodeDetail(tv.hoveredNodeId, true);
      } else {
        if (tv.selectedNodeId) fetchNodeDetail(tv.selectedNodeId, false);
        if (tv.hoveredNodeId) fetchNodeDetail(tv.hoveredNodeId, true);
      }
    }
    if (buildChanged && tv.activated && tv.graphLoaded) {
      centerOnBuild(true);
    } else {
      requestRedraw();
    }
    if (tv.activated && tv.graphLoaded && (revChanged || buildChanged || !tv.rankLoadedKey) && !tv.rankingLoading) {
      scheduleAutoRank(120, false);
    }
  }

  function onActivated() {
    tv.activated = true;
    if (!tv.initialized) return;
    loadTreeManifest();
    resizeCanvas();
    const { revChanged, buildChanged, treeVersionChanged, classChanged } = syncAllocFromState();
    if (!tv.graphLoaded || buildChanged || treeVersionChanged || classChanged) {
      loadTreeGraph(true).then(() => {
        scheduleAutoRank(60, false);
      });
    } else {
      if ((buildChanged || revChanged) && tv.searchQuery.trim()) {
        updateSearchMatches();
      }
      renderTopOverlayBar();
      renderSelectedInspector();
      if (buildChanged) {
        centerOnBuild(true);
      } else {
        requestRedraw();
      }
      const key = `${getBuildRev()}|${tv.rankFocus}|${tv.rankRange}`;
      if (revChanged || buildChanged || tv.rankLoadedKey !== key) {
        scheduleAutoRank(60, false);
      }
    }
  }

  function onDeactivated() {
    tv.activated = false;
    clearTimeout(tv.hoverTimer);
    clearTimeout(tv.rankTimer);
    tv.hoveredNodeId = null;
    tv.previewCardNodeId = null;
    if (tv.rafId) {
      cancelAnimationFrame(tv.rafId);
      tv.rafId = null;
    }
    clearPathPreview();
    hideNodeTooltip();
    if (B().clearSheetPreview) B().clearSheetPreview();
  }

  window.TreeView = { init, render, onActivated, onDeactivated, locateNode, setSearch };
})();
