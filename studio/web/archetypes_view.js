// Plan of Exile 2 — Full 32-Archetype Progression & Leveling Dashboard View
// Zero-dependency vanilla JS/CSS/SVG matching Plan of Exile 2 obsidian & burnished gold aesthetic.
(function () {
  "use strict";

  const B = () => window.StudioBridge || null;
  const DATA = () => window.POE2_ARCHETYPES_DATA || null;

  const COMPARE_COLORS = ["#f5d89a", "#5cdede", "#f06565"];

  const DMG_COLORS = {
    Physical: "#d5cec2",
    Bleed: "#e85454",
    Poison: "#5bd98b",
    Chaos: "#c676f0",
    Lightning: "#ebd25e",
    Cold: "#66b8f5",
    Fire: "#e87a4a",
    "Tri-Elemental": "#60d8d8",
    Minion: "#6ee0c8",
    Thorns: "#e9a94c",
  };

  const WEAPON_GROUPS = [
    { key: "All", label: "All Weapons" },
    { key: "Bow", label: "Bow", match: (w) => /bow/i.test(w) && !/crossbow/i.test(w) },
    { key: "Spear", label: "Spear", match: (w) => /spear/i.test(w) },
    { key: "Sword", label: "Sword", match: (w) => /sword/i.test(w) },
    { key: "Mace", label: "Mace / Shield", match: (w) => /mace|shield/i.test(w) },
    { key: "Crossbow", label: "Crossbow", match: (w) => /crossbow|ballista/i.test(w) },
    { key: "Quarterstaff", label: "Quarterstaff", match: (w) => /quarterstaff/i.test(w) },
    { key: "Dagger", label: "Dagger / Traps", match: (w) => /dagger|trap/i.test(w) },
    { key: "Caster", label: "Wand / Staff / Focus", match: (w) => /wand|staff|focus/i.test(w) && !/quarterstaff/i.test(w) },
    { key: "Sceptre", label: "Sceptre", match: (w) => /sceptre/i.test(w) },
    { key: "Talisman", label: "Talisman (Shapeshift)", match: (w) => /talisman/i.test(w) },
    { key: "Unarmed", label: "Unarmed / Palm", match: (w) => /unarmed/i.test(w) },
  ];

  const av = {
    rootEl: null,
    initialized: false,
    userPickedArchetype: false,
    userPickedStage: false,
    lastBuildKey: "",
    lastBuildName: "",
    selectedId: null,
    selectedLevel: 60,
    compareIds: [],
    search: "",
    filterClass: "All",
    filterDamage: "All",
    filterWeapon: "All",
    filterDefence: "All",
    sortMode: "match",     // match | cost | roi
    offMetric: "combined", // combined | hitdot | aoe
    defMetric: "ehp",      // ehp | pool | maxhit
    offScale: "log",       // log | linear
    defScale: "log",       // log | linear
    matchScores: {},       // id -> { score, reasons }
    topMatches: [],        // [{ id, score }]
    // Transition Cost & Value Calculator state (per archId:level)
    respecOverrides: {},   // key -> { stdPts, attrPts, respecAsc }
    ownedOverrides: {},    // key|item -> boolean
    customCosts: {},       // key|rowId -> number (Exalted)
    priceCheckLoading: false,
    priceBundleRequested: false,
  };

  function esc(s) {
    if (B()?.esc) return B().esc(s);
    return String(s ?? "").replace(/[&<>"']/g, (c) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
    }[c]));
  }

  function fmtNum(n) {
    const v = Number(n || 0);
    if (!Number.isFinite(v) || v === 0) return "0";
    const abs = Math.abs(v);
    if (abs >= 1e6) return (v / 1e6).toFixed(abs >= 1e7 ? 1 : 2) + "M";
    if (abs >= 1e4) return (v / 1e3).toFixed(abs >= 1e5 ? 0 : 1) + "k";
    if (abs >= 1e3) return (v / 1e3).toFixed(2) + "k";
    return Math.round(v).toLocaleString();
  }

  function poe2dbUrl(name) {
    const clean = String(name || "")
      .trim()
      .replace(/['’]/g, "")
      .replace(/^\.+|\.+$/g, "")
      .replace(/[!,.:]+/g, "")
      .replace(/\s+/g, "_");
    return `https://poe2db.tw/us/${encodeURIComponent(clean).replace(/%2F/g, "_")}`;
  }

  function openExternalUrl(url) {
    const bridge = B();
    if (bridge && typeof bridge.openExternal === "function") {
      bridge.openExternal(url);
    } else {
      window.open(url, "_blank", "noopener,noreferrer");
    }
  }

  function triggerTradeSearch(query) {
    const bridge = B();
    if (bridge && typeof bridge.openTradeSearch === "function") {
      bridge.openTradeSearch(query);
      return;
    }
    // Graceful fallback: switch to Trade & Economy tab and fill search if present
    triggerSwitchView("economy");
    setTimeout(() => {
      const inp = document.querySelector("#view-economy input[type='text'], #ecoTradeQuery, #ecoSearch");
      if (inp) {
        inp.value = query;
        inp.dispatchEvent(new Event("input", { bubbles: true }));
      }
    }, 60);
    bridge?.showToast?.(`Trade search: ${esc(query)}`);
  }

  function triggerSwitchView(viewName) {
    const bridge = B();
    if (bridge && typeof bridge.switchView === "function") {
      bridge.switchView(viewName);
      return;
    }
    const tabBtn = document.querySelector(`.vtab[data-view="${viewName}"]`);
    if (tabBtn) tabBtn.click();
  }

  function triggerSelectSlot(slot, mode) {
    const bridge = B();
    if (bridge && typeof bridge.selectSlot === "function") {
      bridge.selectSlot(slot, mode);
      return;
    }
    triggerSwitchView("equipment");
    bridge?.showToast?.(`Opened ${esc(slot)} (${esc(mode || "catalog")})`);
  }

  function triggerRunesSearch(term) {
    const bridge = B();
    if (bridge && typeof bridge.openRunesSearch === "function") {
      bridge.openRunesSearch(term);
      return;
    }
    triggerSwitchView("equipment");
    bridge?.showToast?.(`Search Runes: ${esc(term)}`);
  }

  // ---------------- Live Player Snapshot & Interpolation ----------------

  function getPlayerSnapshot() {
    const st = B()?.getState?.();
    if (!st || !st.stats) return null;
    const c = st.character || {};
    const s = st.stats || {};
    const level = Math.max(1, Math.min(100, Math.round(Number(c.level || 1))));
    const isMinion = !!(s.isMinionDps || ((s.minionDps || 0) > 0 && (s.combinedDps || 0) <= (s.minionDps || 0)));
    const hitDps = Number(s.hitDps || 0);
    const dotDps = Number(s.dotDps != null ? s.dotDps : ((s.poisonDps || 0) + (s.bleedDps || 0) + (s.igniteDps || 0)));
    const minionDps = Number(s.minionDps || 0);
    const combinedDps = Number(isMinion ? minionDps : (s.combinedDps || (hitDps + dotDps)));
    const aoeObj = s.aoe || {};
    const aoeDps = Number(aoeObj.aoeTotalDps != null ? aoeObj.aoeTotalDps : (combinedDps * 3));
    const life = Number(s.life || 0);
    const es = Number(s.es ?? s.energyShield ?? 0);
    const pool = life + es;
    const ehp = Number(s.ehp || 0);
    const physMaxHit = Number(s.physMaxHit || 0);
    const eleMaxHit = Math.min(
      Number(s.fireMaxHit || 0) || Infinity,
      Number(s.coldMaxHit || 0) || Infinity,
      Number(s.lightMaxHit || s.lightningMaxHit || 0) || Infinity
    );
    const safeEleMaxHit = Number.isFinite(eleMaxHit) ? eleMaxHit : 0;
    const fireRes = Math.round(Number(s.fireRes || 0));
    const coldRes = Math.round(Number(s.coldRes || 0));
    const lightRes = Math.round(Number(s.lightRes ?? s.lightningRes ?? 0));
    const chaosRes = Math.round(Number(s.chaosRes || 0));
    const isCI = life <= 1 && chaosRes >= 100;

    const w1Key = B()?.getActiveSlotName?.("Weapon 1") || "Weapon 1";
    const w2Key = B()?.getActiveSlotName?.("Weapon 2") || "Weapon 2";
    const slotsObj = st.slots || {};
    const w1 = ((w1Key in slotsObj) ? slotsObj[w1Key] : slotsObj["Weapon 1"])?.item || null;
    const w2 = ((w2Key in slotsObj) ? slotsObj[w2Key] : slotsObj["Weapon 2"])?.item || null;

    // Collect equipped gem names & max link count for Auto-Match + Transition Cost diff
    const gemNames = [];
    const gemNamesSet = new Set();
    let maxLinks = 1;
    const skillGroups = Array.isArray(st.skills)
      ? st.skills
      : (Array.isArray(st.skills?.groups) ? st.skills.groups : []);
    for (const grp of skillGroups) {
      if (grp && grp.enabled === false) continue;
      const gems = grp?.gems || grp?.gemList || [];
      let supCount = 0;
      for (const g of gems) {
        if (g && g.enabled !== false && g.name) {
          const nm = String(g.name);
          gemNames.push(nm);
          const low = nm.toLowerCase();
          gemNamesSet.add(low);
          gemNamesSet.add(low.replace(/\s+support$/i, ""));
          if (g.isSupport || g.support) supCount++;
        }
      }
      if (Array.isArray(grp?.supports)) {
        for (const sg of grp.supports) {
          if (sg && sg.enabled !== false && sg.name) {
            const nm = String(sg.name);
            gemNames.push(nm);
            const low = nm.toLowerCase();
            gemNamesSet.add(low);
            gemNamesSet.add(low.replace(/\s+support$/i, ""));
            supCount++;
          }
        }
      }
      if (grp?.activeGem?.name) {
        const low = String(grp.activeGem.name).toLowerCase();
        gemNames.push(String(grp.activeGem.name));
        gemNamesSet.add(low);
      }
      if (1 + supCount > maxLinks) maxLinks = 1 + supCount;
    }

    // Collect owned equipped + stash item names for Chase Unique ownership detection
    const ownedItemsSet = new Set();
    const addOwned = (it) => {
      if (!it) return;
      if (it.title) ownedItemsSet.add(String(it.title).trim().toLowerCase());
      if (it.name) ownedItemsSet.add(String(it.name).trim().toLowerCase());
      const rar = String(it.rarity || "").toUpperCase();
      if (it.baseName && (rar === "UNIQUE" || rar === "RELIC")) {
        ownedItemsSet.add(String(it.baseName).trim().toLowerCase());
      }
    };
    for (const sl of Object.values(slotsObj)) {
      if (sl?.item) addOwned(sl.item);
    }
    for (const it of (st.stash || [])) addOwned(it);
    const tr = st.tree || {};
    const pointsUsed = Number(tr.pointsUsed ?? (Array.isArray(tr.allocIds) ? Math.max(0, tr.allocIds.length - 1) : 0));
    const ascPointsUsed = Number(tr.ascPointsUsed || 0);

    return {
      buildName: st.buildName || "Current Build",
      level,
      className: String(c.className || ""),
      ascendClassName: String(c.ascendClassName || "None"),
      mainSkillName: String(c.mainSkillName || ""),
      isMinion,
      hitDps,
      dotDps,
      minionDps,
      combinedDps,
      aoeDps,
      poisonDps: Number(s.poisonDps || 0),
      bleedDps: Number(s.bleedDps || 0),
      igniteDps: Number(s.igniteDps || 0),
      life,
      es,
      pool,
      mana: Number(s.mana || 0),
      ehp,
      armour: Number(s.armour || 0),
      evasion: Number(s.evasion || 0),
      blockChance: Number(s.blockChance || 0),
      deflectChance: Number(s.deflectChance || 0),
      physMaxHit,
      eleMaxHit: safeEleMaxHit,
      fireRes,
      coldRes,
      lightRes,
      minEleRes: Math.min(fireRes, coldRes, lightRes),
      chaosRes,
      isCI,
      w1,
      w2,
      gemNames,
      gemNamesSet,
      ownedItemsSet,
      pointsUsed,
      ascPointsUsed,
      maxLinks,
    };
  }

  // ---------------- Build Transition Cost & Value (ROI) Engine ----------------

  // Real Path of Exile 2 Hooded One / Doryani gold cost per standard passive point by level
  const POE2_RESPEC_GOLD_CURVE = [
    [1, 20],
    [10, 98],
    [20, 240],
    [30, 470],
    [40, 760],
    [50, 1089],
    [60, 1650],
    [70, 2450],
    [80, 3550],
    [90, 5081],
    [100, 10129],
  ];

  function goldPerPassivePoint(level) {
    const lv = Math.max(1, Math.min(100, Number(level || 1)));
    for (let i = 0; i < POE2_RESPEC_GOLD_CURVE.length - 1; i++) {
      const [l0, g0] = POE2_RESPEC_GOLD_CURVE[i];
      const [l1, g1] = POE2_RESPEC_GOLD_CURVE[i + 1];
      if (lv >= l0 && lv <= l1) {
        const t = (lv - l0) / Math.max(1, l1 - l0);
        return Math.round(logLerp(g0, g1, t));
      }
    }
    return 10129;
  }

  function fmtGold(g) {
    const n = Math.round(Number(g || 0));
    if (n <= 0) return "0g";
    if (n >= 1e6) return `${(n / 1e6).toFixed(2)}M g`;
    if (n >= 1e4) return `${(n / 1e3).toFixed(1)}k g`;
    return `${n.toLocaleString()} g`;
  }

  function fmtExDiv(exVal, compact = false) {
    const p = B()?.pricing;
    if (p && typeof p.fmtCost === "function") {
      return p.fmtCost(exVal, { compact, zeroLabel: "0 Ex" });
    }
    const ex = Number(exVal || 0);
    if (ex <= 0) return "0 Ex";
    const div = ex / 340;
    if (div >= 0.85) return compact ? `${div.toFixed(1)} Div` : `${div.toFixed(2)} Div (${Math.round(ex)} Ex)`;
    return `${Math.round(ex)} Ex`;
  }

  function playerMatchesWeaponFamily(player, arch) {
    if (!player) return false;
    const wf = String(arch.weaponFamily || "").toLowerCase();
    const wText = `${player.w1?.type || ""} ${player.w1?.subType || ""} ${player.w1?.typeLabel || ""} ${player.w1?.baseName || ""} ${player.w1?.name || ""} ${player.w2?.type || ""} ${player.w2?.subType || ""} ${player.w2?.typeLabel || ""} ${player.w2?.baseName || ""}`.toLowerCase();
    if (!wText.trim()) return wf.includes("unarmed");
    if (wf.includes("crossbow")) return wText.includes("crossbow");
    if (wf.includes("bow")) return wText.includes("bow") && !wText.includes("crossbow");
    if (wf.includes("spear")) return wText.includes("spear");
    if (wf.includes("quarterstaff")) return wText.includes("quarterstaff") || wText.includes("warstaff");
    if (wf.includes("mace")) return wText.includes("mace") || wText.includes("hammer");
    if (wf.includes("sword")) return wText.includes("sword");
    if (wf.includes("dagger")) return wText.includes("dagger");
    if (wf.includes("sceptre")) return wText.includes("sceptre");
    if (wf.includes("talisman")) return wText.includes("talisman");
    if (wf.includes("wand") || wf.includes("staff") || wf.includes("focus")) {
      return (wText.includes("wand") || wText.includes("staff") || wText.includes("focus")) && !wText.includes("quarterstaff") && !wText.includes("warstaff");
    }
    return false;
  }

  function playerMatchesDefenceStyle(player, arch) {
    if (!player) return false;
    const def = String(arch.defenceStyle || "").toLowerCase();
    if (def.includes("pure es")) return player.es > player.life * 0.9 || player.isCI;
    if (def.includes("armour")) return player.armour >= 1500 || player.blockChance >= 25;
    if (def.includes("evasion")) return player.evasion >= 1500 || player.deflectChance >= 15;
    if (def.includes("mana")) return player.mana >= 1200;
    if (def.includes("hybrid")) return player.es >= 400;
    return true;
  }

  function playerMatchesDamageStyle(player, arch) {
    if (!player) return false;
    const pd = String(arch.primaryDamage || "").toLowerCase();
    if (pd === "bleed") return player.bleedDps > player.combinedDps * 0.25;
    if (pd === "poison") return player.poisonDps > player.combinedDps * 0.25;
    if (pd === "fire" && arch.isDot) return player.igniteDps > player.combinedDps * 0.25;
    if (pd === "minion") return player.isMinion;
    return (av.matchScores[arch.id]?.score || 0) >= 62;
  }

  function targetLinksForStage(lv) {
    if (lv >= 95) return 6;
    if (lv >= 75) return 5;
    if (lv >= 30) return 4;
    return 3;
  }

  function stageGemLevel(lv) {
    if (lv >= 95) return 20;
    if (lv >= 85) return 19;
    if (lv >= 75) return 17;
    if (lv >= 60) return 14;
    if (lv >= 45) return 11;
    if (lv >= 30) return 7;
    return 3;
  }

  function computeTransitionCost(arch, lv, player) {
    const st = arch.stages[String(lv)];
    if (!st) return null;
    const pricing = B()?.pricing;
    const rates = pricing?.getRates?.() || { exaltedPerDivine: 340, chaosPerDivine: 16, exaltedPerChaos: 21.25 };
    const exPerDiv = rates.exaltedPerDivine || 340;
    const key = `${arch.id}:${lv}`;

    // ---- 1. Passive Tree Reallocation (Exact PoE 2 Gold Curve) ----
    const charLv = player ? player.level : lv;
    const goldPerPt = goldPerPassivePoint(charLv);
    const sameClass = !player || !player.className || player.className.toLowerCase() === arch.className.toLowerCase();
    const sameAsc = !player || !player.ascendClassName || player.ascendClassName === "None"
      || arch.ascendancies.some((a) => a.toLowerCase() === player.ascendClassName.toLowerCase());
    const weaponMatch = playerMatchesWeaponFamily(player, arch);
    const defenceMatch = playerMatchesDefenceStyle(player, arch);
    const damageMatch = playerMatchesDamageStyle(player, arch);

    const ptsPool = player ? Math.max(0, player.pointsUsed) : 0;
    let estRespecRatio = 0.22;
    if (!player || !sameClass) {
      estRespecRatio = 0;
    } else {
      estRespecRatio = 0.14;
      if (!weaponMatch) estRespecRatio += 0.34;
      if (!damageMatch) estRespecRatio += 0.22;
      if (!defenceMatch) estRespecRatio += 0.16;
      estRespecRatio = Math.min(0.92, estRespecRatio);
    }

    const defaultStdPts = sameClass && player ? Math.round(ptsPool * estRespecRatio * 0.78) : 0;
    const defaultAttrPts = sameClass && player ? Math.round(ptsPool * estRespecRatio * 0.22) : 0;
    const defaultRespecAsc = Boolean(player && sameClass && !sameAsc && player.ascPointsUsed > 0);
    const ov = av.respecOverrides[key] || {};
    const maxAttrSlider = Math.max(40, Math.min(80, Math.round(ptsPool * 0.5)));
    const stdPts = ov.stdPts != null ? Math.max(0, Math.min(Math.max(ptsPool, 130), Number(ov.stdPts))) : defaultStdPts;
    const attrPts = ov.attrPts != null ? Math.max(0, Math.min(maxAttrSlider, Number(ov.attrPts))) : defaultAttrPts;
    const respecAsc = ov.respecAsc != null ? Boolean(ov.respecAsc) : defaultRespecAsc;
    const ascPts = respecAsc ? (player ? (player.ascPointsUsed || 0) : (st.ascendancy?.pts || 0)) : 0;

    const stdGold = Math.round(stdPts * goldPerPt);
    const attrGold = Math.round(attrPts * goldPerPt * 0.5);
    const ascGold = Math.round(ascPts * goldPerPt * 5);
    const totalGold = stdGold + attrGold + ascGold;

    // ---- 2. Skills, Supports, Socket Links & Lineage Capstones ----
    const hasGem = (name) => {
      if (!player || !player.gemNamesSet) return false;
      const low = String(name || "").trim().toLowerCase();
      if (player.gemNamesSet.has(low)) return true;
      const noSup = low.replace(/\s+support$/i, "");
      if (player.gemNamesSet.has(noSup)) return true;
      return false;
    };

    const gLvl = stageGemLevel(lv);
    const supTier = lv >= 85 ? 5 : (lv >= 60 ? 4 : (lv >= 45 ? 3 : (lv >= 30 ? 2 : 1)));
    const uncutSkill = pricing?.lookupUncutGem?.("skill", gLvl);
    const uncutSpirit = pricing?.lookupUncutGem?.("spirit", gLvl);
    const uncutSupport = pricing?.lookupUncutGem?.("support", supTier);
    const uncutSkillEx = uncutSkill?.exaltedValue || (gLvl >= 20 ? exPerDiv * 2.5 : (gLvl >= 19 ? 14 : (gLvl >= 17 ? 3 : 0.5)));
    const uncutSpiritEx = uncutSpirit?.exaltedValue || (gLvl >= 20 ? exPerDiv * 2.5 : (gLvl >= 19 ? 40 : (gLvl >= 14 ? 8 : 1)));
    const uncutSupportEx = uncutSupport?.exaltedValue || (lv >= 75 ? 4.0 : 0.5);

    const skillRows = [];
    const mainList = st.skills?.main || [];
    const supList = st.skills?.supports || [];
    const spiritList = st.skills?.spirit || [];
    const lineageList = st.skills?.lineage || [];

    const missingMain = mainList.filter((g) => !hasGem(g));
    const missingSup = supList.filter((g) => !hasGem(g));
    const missingSpirit = spiritList.filter((g) => !hasGem(g));
    const missingLineage = lineageList.filter((g) => !hasGem(g));

    if (missingMain.length > 0) {
      skillRows.push({
        id: "sk_main",
        label: `Uncut Skill Gems ×${missingMain.length} (Lv ${gLvl})`,
        detail: missingMain.join(", "),
        ex: Math.round(missingMain.length * uncutSkillEx * 10) / 10,
        live: Boolean(uncutSkill),
        defaultOwned: false,
      });
    }
    if (missingSpirit.length > 0) {
      skillRows.push({
        id: "sk_spirit",
        label: `Uncut Spirit Gems ×${missingSpirit.length} (Lv ${gLvl})`,
        detail: missingSpirit.join(", "),
        ex: Math.round(missingSpirit.length * uncutSpiritEx * 10) / 10,
        live: Boolean(uncutSpirit),
        defaultOwned: false,
      });
    }
    if (missingSup.length > 0) {
      skillRows.push({
        id: "sk_sup",
        label: `Uncut Support Gems ×${missingSup.length} (T${supTier})`,
        detail: missingSup.join(", "),
        ex: Math.round(missingSup.length * uncutSupportEx * 10) / 10,
        live: Boolean(uncutSupport),
        defaultOwned: false,
      });
    }

    const tgtLinks = targetLinksForStage(lv);
    const curLinks = player && sameClass ? (player.maxLinks || 3) : 2;
    const lesserJew = pricing?.lookupBundle?.("lesser-jewellers-orb")?.exaltedValue ?? 0.1;
    const greaterJew = pricing?.lookupBundle?.("greater-jewellers-orb")?.exaltedValue ?? 2;
    const perfectJew = pricing?.lookupBundle?.("perfect-jewellers-orb")?.exaltedValue ?? 95;
    const gcpEx = pricing?.lookupBundle?.("gcp")?.exaltedValue ?? 3.5;

    let jewEx = 0;
    const jewBits = [];
    if (tgtLinks >= 4 && curLinks < 4) { jewEx += lesserJew; jewBits.push("1× Lesser"); }
    if (tgtLinks >= 5 && curLinks < 5) { jewEx += greaterJew; jewBits.push("1× Greater"); }
    if (tgtLinks >= 6 && curLinks < 6) { jewEx += perfectJew; jewBits.push("1× Perfect"); }
    if (jewEx > 0) {
      skillRows.push({
        id: "sk_links",
        label: `Jeweller's Orbs (${curLinks}L → ${tgtLinks}L)`,
        detail: jewBits.join(" + "),
        ex: Math.round(jewEx * 10) / 10,
        live: Boolean(pricing?.getBundle?.()),
        defaultOwned: false,
      });
    }
    if (lv >= 85) {
      const gcpCount = lv >= 95 ? 20 : 10;
      skillRows.push({
        id: "sk_gcp",
        label: `Gem Quality (${gcpCount}× Gemcutter's Prism)`,
        detail: lv >= 95 ? "20% Quality on Main Skill" : "10% Quality on Main Skill",
        ex: Math.round(gcpCount * gcpEx * 10) / 10,
        live: Boolean(pricing?.getBundle?.()),
        defaultOwned: false,
      });
    }
    for (const lg of missingLineage) {
      const lp = pricing?.lookupBundle?.(lg);
      const lEx = lp && lp.exaltedValue > 0 ? lp.exaltedValue : Math.round(exPerDiv * 4);
      skillRows.push({
        id: `sk_lin_${lg}`,
        label: `Lineage: ${lg}`,
        detail: lp ? "Live poe.ninja average" : "Estimated pinnacle capstone",
        ex: Math.round(lEx * 10) / 10,
        live: Boolean(lp && lp.exaltedValue > 0),
        defaultOwned: false,
        tradeQuery: lg,
      });
    }

    // ---- 3. New Gear, Rare Slots, Runes/Anoint & Chase Uniques ----
    const budgetFactor = Math.max(0.55, Math.min(2.1, 1.55 - (Number(arch.ratings?.budget || 3) - 2) * 0.25));
    const stageWeaponExMap = { 15: 1, 30: 3, 45: 8, 60: 25, 75: 85, 85: Math.round(exPerDiv * 1.1), 95: Math.round(exPerDiv * 5.0) };
    const stageArmourExMap = { 15: 1, 30: 2, 45: 6, 60: 18, 75: 60, 85: Math.round(exPerDiv * 0.8), 95: Math.round(exPerDiv * 3.5) };
    const stageJewelRuneExMap = { 15: 0, 30: 1, 45: 3, 60: 10, 75: 35, 85: Math.round(exPerDiv * 0.55), 95: Math.round(exPerDiv * 2.2) };
    const stageChaseDefaultExMap = { 15: 1, 30: 2, 45: 4, 60: 12, 75: 45, 85: Math.round(exPerDiv * 0.9), 95: Math.round(exPerDiv * 3.5) };

    const gearRows = [];
    const interp = interpolateBenchmarks(arch, charLv);
    const dpsVal = player ? (arch.isMinion && player.minionDps > 0 ? player.minionDps : player.combinedDps) : 0;
    const needWeapon = !player || !sameClass || !weaponMatch || dpsVal < interp.combinedDps[1] * 0.85;
    const needArmour = !player || !sameClass || !defenceMatch || player.ehp < interp.ehp[1] * 0.85;
    const resShortfall = player ? Math.max(0, Math.min(interp.resists.fire, interp.resists.cold, interp.resists.lightning) - player.minEleRes) : 40;

    const wpnBaseEx = Math.round((stageWeaponExMap[lv] || 25) * budgetFactor * (weaponMatch && sameClass ? 0.55 : 1.0));
    gearRows.push({
      id: "gear_weapon",
      label: `${arch.weaponFamily} Upgrade${!weaponMatch && player ? " (Required Swap)" : ""}`,
      detail: st.gear?.weapon || arch.weaponFamily,
      ex: needWeapon ? wpnBaseEx : Math.round(wpnBaseEx * 0.35),
      defaultOwned: Boolean(player && sameClass && weaponMatch && dpsVal >= interp.combinedDps[1]),
      tradeQuery: arch.weaponFamily,
      kind: "rare",
    });

    const armBaseEx = Math.round((stageArmourExMap[lv] || 18) * budgetFactor * (defenceMatch && sameClass ? 0.55 : 1.0));
    gearRows.push({
      id: "gear_armour",
      label: `${arch.defenceStyle} Core Armour${!defenceMatch && player ? " (Defence Swap)" : ""}`,
      detail: st.gear?.armour || arch.defenceStyle,
      ex: needArmour ? armBaseEx : Math.round(armBaseEx * 0.35),
      defaultOwned: Boolean(player && sameClass && defenceMatch && player.ehp >= interp.ehp[1]),
      tradeQuery: "",
      kind: "rare",
    });

    const runeAnointBaseEx = Math.round((stageJewelRuneExMap[lv] || 0) + (resShortfall > 10 ? Math.min(40, resShortfall * 0.6) : 0));
    if (runeAnointBaseEx > 0) {
      gearRows.push({
        id: "gear_runes",
        label: lv >= 85 ? "Runes, Soul Cores, Jewels & Amulet Anoint" : "Runes, Sockets & Resistance Fillers",
        detail: resShortfall > 0 ? `Covers ~${resShortfall}% Ele Res gap + stage sockets` : "Stage runes, jewels & anoint",
        ex: runeAnointBaseEx,
        defaultOwned: false,
        tradeQuery: "",
        kind: "runes",
      });
    }

    const chaseList = st.gear?.chase || [];
    for (const uName of chaseList) {
      const isOwnedInBuild = Boolean(player && player.ownedItemsSet && player.ownedItemsSet.has(uName.toLowerCase()));
      const liveCached = pricing?.getCachedUniquePrice?.(uName, "UNIQUE");
      const bundleHit = pricing?.lookupBundle?.(uName);
      let uEx = Math.round((stageChaseDefaultExMap[lv] || 20) * budgetFactor);
      let isLive = false;
      let priceMeta = "Est. stage average (click Price-Check for live Trade2)";
      if (bundleHit && bundleHit.exaltedValue > 0) {
        uEx = bundleHit.exaltedValue;
        isLive = true;
        priceMeta = "Live poe.ninja average";
      } else if (liveCached && liveCached.found) {
        uEx = liveCached.avgEx;
        isLive = true;
        priceMeta = `Live Trade2 avg (min ${fmtExDiv(liveCached.minEx, true)} · ${Number(liveCached.totalListings || liveCached.sampleCount).toLocaleString()} listed)`;
      } else if (liveCached && liveCached.source === "trade2_empty") {
        priceMeta = "No active Trade2 listings (using stage estimate)";
      }
      gearRows.push({
        id: `chase_${uName}`,
        label: uName,
        detail: priceMeta,
        ex: Math.round(uEx * 10) / 10,
        defaultOwned: isOwnedInBuild,
        ownedInBuild: isOwnedInBuild,
        live: isLive,
        tradeQuery: uName,
        kind: "unique",
      });
    }

    const applyRowOverrides = (row) => {
      const oKey = `${key}|${row.id}`;
      const owned = oKey in av.ownedOverrides ? Boolean(av.ownedOverrides[oKey]) : Boolean(row.defaultOwned);
      const customEx = oKey in av.customCosts ? Number(av.customCosts[oKey]) : null;
      const effEx = owned ? 0 : (customEx != null && Number.isFinite(customEx) && customEx >= 0 ? customEx : row.ex);
      return { ...row, owned, customEx, effEx };
    };

    const finalSkillRows = skillRows.map(applyRowOverrides);
    const finalGearRows = gearRows.map(applyRowOverrides);

    const skillsEx = finalSkillRows.reduce((s, r) => s + r.effEx, 0);
    const raresEx = finalGearRows.filter((r) => r.kind === "rare").reduce((s, r) => s + r.effEx, 0);
    const runesEx = finalGearRows.filter((r) => r.kind === "runes").reduce((s, r) => s + r.effEx, 0);
    const uniquesEx = finalGearRows.filter((r) => r.kind === "unique").reduce((s, r) => s + r.effEx, 0);
    const gearEx = raresEx + runesEx + uniquesEx;
    const totalEx = Math.round((skillsEx + gearEx) * 10) / 10;
    const totalDiv = totalEx / exPerDiv;

    // ---- 4. Value & ROI Efficiency vs Player's Current Build ----
    const targetDps = stageCombinedTriplet(st, arch)[1];
    const targetEhp = st.ehp[1];
    const dpsGain = player ? (targetDps - dpsVal) : targetDps;
    const ehpGain = player ? (targetEhp - player.ehp) : targetEhp;
    const dpsGainPct = player && dpsVal > 0 ? (dpsGain / dpsVal) * 100 : 0;
    const ehpGainPct = player && player.ehp > 0 ? (ehpGain / player.ehp) * 100 : 0;

    const denomDiv = Math.max(0.1, totalDiv);
    const dpsPerDiv = dpsGain > 0 ? dpsGain / denomDiv : 0;
    const ehpPerDiv = ehpGain > 0 ? ehpGain / denomDiv : 0;

    let verdict = { label: "Fair Upgrade", cls: "ontarget" };
    if (player && !sameClass) {
      verdict = { label: "New Character (Class)", cls: "behind" };
    } else if (player && dpsGain <= 0 && ehpGain <= 0) {
      verdict = { label: "Already Ahead", cls: "ahead" };
    } else if (totalEx <= 5 && (dpsGain > 0 || ehpGain > 0)) {
      verdict = { label: "S-Tier Value (Budget)", cls: "ahead" };
    } else if (dpsGainPct >= 40 && totalDiv <= 2.0) {
      verdict = { label: "S-Tier ROI", cls: "ahead" };
    } else if ((dpsGainPct >= 20 || ehpGainPct >= 25) && totalDiv <= 5.0) {
      verdict = { label: "Great Value", cls: "ahead" };
    } else if (totalDiv > 12 && dpsGainPct < 35) {
      verdict = { label: "Expensive Pivot", cls: "behind" };
    } else if (dpsGain <= 0 && ehpGain > 0) {
      verdict = { label: "Tankiness Pivot", cls: "ontarget" };
    }

    const roiScore = (sameClass ? 1 : 0.35) * ((Math.max(0, dpsGainPct) * 1.2 + Math.max(0, ehpGainPct) * 0.8) / Math.max(0.25, totalDiv + 0.25));

    return {
      key,
      sameClass,
      sameAsc,
      weaponMatch,
      defenceMatch,
      goldPerPt,
      ptsPool,
      stdPts,
      attrPts,
      ascPts,
      respecAsc,
      stdGold,
      attrGold,
      ascGold,
      totalGold,
      skillRows: finalSkillRows,
      gearRows: finalGearRows,
      ownedGemsCount: (mainList.length + supList.length + spiritList.length + lineageList.length) - (missingMain.length + missingSup.length + missingSpirit.length + missingLineage.length),
      totalGemsCount: mainList.length + supList.length + spiritList.length + lineageList.length,
      skillsEx,
      raresEx,
      runesEx,
      uniquesEx,
      gearEx,
      totalEx,
      totalDiv,
      exPerDiv,
      dpsGain,
      ehpGain,
      dpsGainPct,
      ehpGainPct,
      dpsPerDiv,
      ehpPerDiv,
      verdict,
      roiScore,
    };
  }

  async function priceCheckStageUniques(arch, lv) {
    const pricing = B()?.pricing;
    if (!pricing || av.priceCheckLoading) return;
    const st = arch.stages[String(lv)];
    const chase = st?.gear?.chase || [];
    if (!chase.length) return;
    av.priceCheckLoading = true;
    render();
    try {
      await pricing.ensureBundle(false);
      for (const uName of chase) {
        if (!pricing.getCachedUniquePrice(uName, "UNIQUE")) {
          await pricing.fetchLiveItemPrice({ name: uName, rarity: "UNIQUE" });
        }
      }
      B()?.showToast?.(`<span class="txt-pos">Updated live Trade2 prices for ${chase.length} Chase Unique${chase.length === 1 ? "" : "s"}</span>`);
    } catch (_) {
    } finally {
      av.priceCheckLoading = false;
      render();
    }
  }

  function stageCombinedTriplet(st, arch) {
    if (!st) return [0, 0, 0];
    if (arch?.isMinion && (st.minionDps?.[1] || 0) > 0) {
      return [
        (st.minionDps[0] || 0) + (st.hitDps?.[0] || 0),
        (st.minionDps[1] || 0) + (st.hitDps?.[1] || 0),
        (st.minionDps[2] || 0) + (st.hitDps?.[2] || 0),
      ];
    }
    return [
      (st.hitDps?.[0] || 0) + (st.dotDps?.[0] || 0),
      (st.hitDps?.[1] || 0) + (st.dotDps?.[1] || 0),
      (st.hitDps?.[2] || 0) + (st.dotDps?.[2] || 0),
    ];
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function logLerp(a, b, t) {
    if (a <= 0 || b <= 0) return lerp(a, b, t);
    return Math.exp(Math.log(a) + (Math.log(b) - Math.log(a)) * t);
  }

  function interpTriplet(tA, tB, frac, useLog) {
    const fn = useLog ? logLerp : lerp;
    return [
      Math.round(fn(tA[0] || 0, tB[0] || 0, frac)),
      Math.round(fn(tA[1] || 0, tB[1] || 0, frac)),
      Math.round(fn(tA[2] || 0, tB[2] || 0, frac)),
    ];
  }

  function interpolateBenchmarks(arch, level) {
    const stages = DATA().LEVEL_STAGES;
    const lv = Math.max(stages[0], Math.min(stages[stages.length - 1], Number(level || 60)));
    let lo = stages[0];
    let hi = stages[stages.length - 1];
    for (let i = 0; i < stages.length - 1; i++) {
      if (lv >= stages[i] && lv <= stages[i + 1]) {
        lo = stages[i];
        hi = stages[i + 1];
        break;
      }
    }
    const frac = hi === lo ? 0 : (lv - lo) / (hi - lo);
    const sLo = arch.stages[String(lo)];
    const sHi = arch.stages[String(hi)];

    const combLo = stageCombinedTriplet(sLo, arch);
    const combHi = stageCombinedTriplet(sHi, arch);

    const rLo = sLo.resists;
    const rHi = sHi.resists;
    const interpRes = (k) => {
      if (rLo[k] === "CI" || (rHi[k] === "CI" && lv >= hi - 2)) return "CI";
      const a = typeof rLo[k] === "number" ? rLo[k] : 75;
      const b = typeof rHi[k] === "number" ? rHi[k] : 75;
      return Math.round(lerp(a, b, frac));
    };

    return {
      level: lv,
      lo,
      hi,
      combinedDps: interpTriplet(combLo, combHi, frac, true),
      hitDps: interpTriplet(sLo.hitDps, sHi.hitDps, frac, true),
      dotDps: interpTriplet(sLo.dotDps, sHi.dotDps, frac, true),
      minionDps: interpTriplet(sLo.minionDps, sHi.minionDps, frac, true),
      aoeDps: interpTriplet(sLo.aoeDps, sHi.aoeDps, frac, true),
      ehp: interpTriplet(sLo.ehp, sHi.ehp, frac, true),
      pool: interpTriplet(sLo.pool, sHi.pool, frac, false),
      physMaxHit: interpTriplet(sLo.physMaxHit, sHi.physMaxHit, frac, true),
      eleMaxHit: interpTriplet(sLo.eleMaxHit, sHi.eleMaxHit, frac, true),
      resists: {
        fire: interpRes("fire"),
        cold: interpRes("cold"),
        lightning: interpRes("lightning"),
        chaos: interpRes("chaos"),
      },
    };
  }

  function nearestStageLevel(level) {
    const stages = DATA().LEVEL_STAGES;
    let best = stages[0];
    let bestDist = Infinity;
    for (const s of stages) {
      const d = Math.abs(s - level);
      if (d < bestDist) {
        bestDist = d;
        best = s;
      }
    }
    return best;
  }

  // ---------------- Auto-Match Classifier ----------------

  function scoreAllArchetypes(player) {
    const d = DATA();
    if (!d || !player) {
      av.matchScores = {};
      av.topMatches = [];
      return;
    }

    const wText = [
      player.w1?.type, player.w1?.subType, player.w1?.typeLabel, player.w1?.baseName, player.w1?.name,
      player.w2?.type, player.w2?.subType, player.w2?.typeLabel, player.w2?.baseName, player.w2?.name,
    ].filter(Boolean).join(" ").toLowerCase();
    const isUnarmed = !player.w1;
    const skillLower = (player.mainSkillName || "").toLowerCase();
    const allGemsLower = new Set(player.gemNames.map((g) => g.toLowerCase()));
    if (skillLower) allGemsLower.add(skillLower);

    const totalDps = Math.max(1, player.combinedDps);
    const bleedRatio = player.bleedDps / totalDps;
    const poisonRatio = player.poisonDps / totalDps;
    const igniteRatio = player.igniteDps / totalDps;
    const dotRatio = player.dotDps / totalDps;
    const isMinionBuild = player.isMinion || (player.minionDps > player.hitDps * 0.6 && player.minionDps > 50);

    const raw = [];
    for (const arch of d.ARCHETYPES) {
      let pts = 0;
      const reasons = [];

      // 1. Class & Ascendancy (strongest identity signal: up to 44 pts)
      if (player.className && arch.className.toLowerCase() === player.className.toLowerCase()) {
        pts += 22;
        reasons.push(arch.className);
      }
      if (player.ascendClassName && player.ascendClassName !== "None") {
        const ascIdx = arch.ascendancies.findIndex((a) => a.toLowerCase() === player.ascendClassName.toLowerCase());
        if (ascIdx === 0) {
          pts += 24;
          reasons.push(player.ascendClassName);
        } else if (ascIdx > 0) {
          pts += 16;
          reasons.push(player.ascendClassName);
        }
      }

      // 2. Weapon family match (up to 20 pts)
      const wf = arch.weaponFamily.toLowerCase();
      const isQuarterstaff = wText.includes("quarterstaff") || wText.includes("warstaff");
      if (isUnarmed && wf.includes("unarmed")) {
        pts += 20;
        reasons.push("Unarmed");
      } else if (wText) {
        if (wf.includes("crossbow") && wText.includes("crossbow")) { pts += 20; reasons.push("Crossbow"); }
        else if (wf.includes("bow") && !wf.includes("crossbow") && /\bbow\b/.test(wText) && !wText.includes("crossbow")) { pts += 20; reasons.push("Bow"); }
        else if (wf.includes("spear") && wText.includes("spear")) { pts += 20; reasons.push("Spear"); }
        else if (wf.includes("quarterstaff") && isQuarterstaff) { pts += 20; reasons.push("Quarterstaff"); }
        else if (wf.includes("sword") && wText.includes("sword")) { pts += 18; reasons.push("Sword"); }
        else if (wf.includes("mace") && wText.includes("mace")) { pts += 18; reasons.push("Mace"); }
        else if (wf.includes("shield") && wText.includes("shield")) { pts += 14; reasons.push("Shield"); }
        else if (wf.includes("dagger") && wText.includes("dagger")) { pts += 20; reasons.push("Dagger"); }
        else if (wf.includes("talisman") && wText.includes("talisman")) { pts += 20; reasons.push("Talisman"); }
        else if (wf.includes("sceptre") && wText.includes("sceptre")) { pts += 18; reasons.push("Sceptre"); }
        else if ((wf.includes("wand") || wf.includes("staff")) && !wf.includes("quarterstaff") && (wText.includes("wand") || (wText.includes("staff") && !isQuarterstaff))) {
          pts += 16;
          reasons.push("Caster Weapon");
        }
      }

      // 3. Active skill overlap across archetype stages (up to 22 pts)
      const archMainGems = new Set();
      for (const st of Object.values(arch.stages)) {
        for (const g of (st.skills?.main || [])) archMainGems.add(g.toLowerCase());
      }
      if (skillLower && archMainGems.has(skillLower)) {
        pts += 18;
        reasons.push(player.mainSkillName);
      }
      let extraOverlap = 0;
      for (const g of allGemsLower) {
        if (archMainGems.has(g)) extraOverlap++;
      }
      pts += Math.min(6, extraOverlap * 2);

      // 4. Damage profile match (up to 16 pts)
      if (arch.isMinion && isMinionBuild) { pts += 16; reasons.push("Minion"); }
      else if (!arch.isMinion && isMinionBuild) { pts -= 12; }

      if (arch.primaryDamage === "Bleed" && bleedRatio >= 0.25) { pts += 15; reasons.push("Bleed DoT"); }
      else if (arch.primaryDamage === "Poison" && poisonRatio >= 0.25) { pts += 15; reasons.push("Poison DoT"); }
      else if (arch.primaryDamage === "Fire" && arch.isDot && igniteRatio >= 0.25) { pts += 14; reasons.push("Ignite DoT"); }
      else if (arch.primaryDamage === "Chaos" && arch.isDot && dotRatio >= 0.45 && poisonRatio < 0.25) { pts += 14; reasons.push("Chaos DoT"); }
      else if (!arch.isDot && dotRatio < 0.25) { pts += 5; }

      // 5. Defence style match (up to 10 pts)
      const ds = arch.defenceStyle;
      if (ds === "Pure ES" && (player.isCI || player.es > player.life * 1.4)) { pts += 10; reasons.push("Pure ES"); }
      else if (ds === "Mana / Archmage" && player.mana > 2200) { pts += 10; reasons.push("High Mana"); }
      else if (ds === "Life / Blood Mage" && player.life > 3200 && player.es < player.life * 0.5) { pts += 9; reasons.push("Life Stack"); }
      else if (ds === "Armour / Block" && (player.armour > player.evasion * 1.3 || player.blockChance >= 30)) { pts += 9; reasons.push("Armour/Block"); }
      else if (ds === "Evasion / Deflect" && player.evasion > player.armour * 1.3 && player.es < player.life * 0.6) { pts += 9; reasons.push("Evasion"); }
      else if (ds === "Hybrid EV/ES" && player.evasion > 600 && player.es > 400) { pts += 8; reasons.push("EV/ES"); }
      else if (ds === "Hybrid Arm/ES" && player.armour > 600 && player.es > 400) { pts += 8; reasons.push("Arm/ES"); }

      raw.push({ id: arch.id, pts: Math.max(0, pts), reasons });
    }

    raw.sort((a, b) => b.pts - a.pts);
    const maxPossible = Math.max(85, raw[0]?.pts || 85);
    const scores = {};
    for (const r of raw) {
      const pct = Math.min(99, Math.max(5, Math.round((r.pts / maxPossible) * 98)));
      scores[r.id] = { score: pct, raw: r.pts, reasons: r.reasons.slice(0, 3) };
    }
    av.matchScores = scores;
    av.topMatches = raw.slice(0, 3).map((r) => ({ id: r.id, score: scores[r.id].score }));
  }

  function runAutoMatch(showToastMsg) {
    const player = getPlayerSnapshot();
    if (!player) {
      B()?.showToast?.("Load a build first to Auto-Match your character.");
      return;
    }
    scoreAllArchetypes(player);
    if (av.topMatches.length > 0) {
      av.selectedId = av.topMatches[0].id;
      av.selectedLevel = nearestStageLevel(player.level);
      av.userPickedArchetype = true;
      // Clear restrictive filters if the matched archetype would be hidden
      const arch = getArchetypeById(av.selectedId);
      if (arch && !matchesFilters(arch)) {
        av.search = "";
        av.filterClass = "All";
        av.filterDamage = "All";
        av.filterWeapon = "All";
        av.filterDefence = "All";
      }
      render();
      if (showToastMsg && arch) {
        B()?.showToast?.(`Matched #1: ${esc(arch.name)} (${esc(av.topMatches[0].score)}% match) · Snapped to Lv ${esc(av.selectedLevel)}`);
      }
    }
  }

  function getArchetypeById(id) {
    const list = DATA()?.ARCHETYPES || [];
    return list.find((a) => a.id === id) || list[0] || null;
  }

  function matchesFilters(arch) {
    if (av.filterClass !== "All" && arch.className !== av.filterClass) return false;
    if (av.filterDamage !== "All") {
      const dm = av.filterDamage.toLowerCase();
      const hasDmg = arch.primaryDamage.toLowerCase() === dm ||
        (arch.damageTypes || []).some((t) => t.toLowerCase() === dm);
      if (!hasDmg) return false;
    }
    if (av.filterWeapon !== "All") {
      const wg = WEAPON_GROUPS.find((g) => g.key === av.filterWeapon);
      if (wg && wg.match && !wg.match(arch.weaponFamily || "")) return false;
    }
    if (av.filterDefence !== "All" && arch.defenceStyle !== av.filterDefence) return false;
    if (av.search.trim()) {
      const q = av.search.trim().toLowerCase();
      const hay = [
        arch.name,
        arch.className,
        ...(arch.ascendancies || []),
        ...(arch.damageTypes || []),
        arch.primaryDamage,
        arch.weaponFamily,
        arch.defenceStyle,
        arch.summary,
        ...Object.values(arch.stages || {}).flatMap((st) => [
          ...(st.skills?.main || []),
          ...(st.skills?.supports || []),
          ...(st.skills?.spirit || []),
          ...(st.skills?.lineage || []),
          ...(st.gear?.chase || []),
        ]),
      ].join(" ").toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  }

  // ---------------- Styles ----------------

  function injectStyles() {
    if (document.getElementById("av-styles")) return;
    const style = document.createElement("style");
    style.id = "av-styles";
    style.textContent = `
      .av-shell {
        display: grid;
        grid-template-columns: clamp(250px, 23vw, 310px) minmax(0, 1fr);
        gap: 10px;
        height: 100%;
        padding: 10px;
        overflow: hidden;
        color: var(--text-main, #e4e0d5);
      }
      .av-left, .av-right {
        display: flex;
        flex-direction: column;
        min-height: 0;
        overflow: hidden;
      }
      .av-left {
        background: linear-gradient(180deg, #12151e 0%, #0c0e14 100%);
        border: 1px solid var(--border-dim, #262a36);
        border-radius: 6px;
        padding: 8px;
        gap: 7px;
      }
      .av-right {
        overflow-y: auto;
        gap: 10px;
        padding-right: 3px;
      }
      .av-roster-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 6px;
      }
      .av-roster-title {
        font-family: Georgia, serif;
        font-size: 13px;
        font-weight: 700;
        color: var(--gold-bright, #f5d89a);
      }
      .av-count-pill {
        font-size: 10px;
        padding: 1px 6px;
        border-radius: 10px;
        background: rgba(214, 178, 113, 0.14);
        border: 1px solid rgba(214, 178, 113, 0.35);
        color: var(--gold-bright, #f5d89a);
      }
      .av-automatch-btn {
        width: 100%;
        padding: 6px 10px;
        border-radius: 5px;
        border: 1px solid var(--border-gold-bright, #b69052);
        background: linear-gradient(180deg, rgba(182,144,82,0.28) 0%, rgba(110,82,36,0.22) 100%);
        color: var(--gold-bright, #f5d89a);
        font-weight: 700;
        font-size: 11.5px;
        cursor: pointer;
        letter-spacing: 0.25px;
        transition: filter 0.12s, transform 0.08s;
      }
      .av-automatch-btn:hover { filter: brightness(1.16); }
      .av-automatch-btn:active { transform: translateY(1px); }

      .av-top-matches {
        display: flex;
        gap: 4px;
        flex-wrap: wrap;
      }
      .av-top-match-chip {
        flex: 1 1 0;
        min-width: 90px;
        background: #0d1018;
        border: 1px solid rgba(214,178,113,0.32);
        border-radius: 4px;
        padding: 3px 6px;
        cursor: pointer;
        text-align: left;
        color: var(--text-main, #e4e0d5);
        font-size: 10px;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .av-top-match-chip:hover { border-color: var(--gold-bright, #f5d89a); background: #161b28; }
      .av-top-match-chip b { color: var(--gold-bright, #f5d89a); }

      .av-search {
        width: 100%;
        background: #0a0c12;
        border: 1px solid var(--border-dim, #262a36);
        border-radius: 5px;
        padding: 6px 8px;
        color: var(--text-main, #e4e0d5);
        font-size: 12px;
        outline: none;
      }
      .av-search:focus { border-color: var(--border-gold-bright, #b69052); }

      .av-filters-grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 5px;
      }
      .av-select {
        width: 100%;
        background: #0b0d14;
        border: 1px solid var(--border-dim, #262a36);
        border-radius: 4px;
        color: var(--text-main, #e4e0d5);
        font-size: 11px;
        padding: 4px 5px;
        outline: none;
      }
      .av-select:focus { border-color: var(--border-gold-bright, #b69052); }

      .av-compare-strip {
        display: flex;
        align-items: center;
        gap: 4px;
        flex-wrap: wrap;
        padding: 4px 6px;
        background: rgba(92, 222, 222, 0.08);
        border: 1px solid rgba(92, 222, 222, 0.28);
        border-radius: 4px;
        font-size: 10.5px;
      }
      .av-compare-chip {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        padding: 1px 5px;
        border-radius: 3px;
        background: #10141f;
        border: 1px solid rgba(255,255,255,0.14);
        font-size: 10px;
      }
      .av-compare-dot { width: 7px; height: 7px; border-radius: 50%; display: inline-block; }
      .av-link-clear {
        margin-left: auto;
        background: none;
        border: none;
        color: var(--text-muted, #938e82);
        font-size: 10px;
        cursor: pointer;
        text-decoration: underline;
      }
      .av-link-clear:hover { color: var(--gold-bright, #f5d89a); }

      .av-roster-list {
        flex: 1 1 0;
        min-height: 0;
        overflow-y: auto;
        display: flex;
        flex-direction: column;
        gap: 5px;
        padding-right: 2px;
      }
      .av-arch-card {
        background: #0f121a;
        border: 1px solid #222634;
        border-radius: 5px;
        padding: 7px 8px;
        cursor: pointer;
        transition: border-color 0.12s, background 0.12s;
        display: flex;
        flex-direction: column;
        gap: 4px;
      }
      .av-arch-card:hover {
        background: #161a26;
        border-color: #3d3527;
      }
      .av-arch-card.active {
        background: linear-gradient(135deg, rgba(182,144,82,0.18) 0%, #151824 68%);
        border-color: var(--border-gold-bright, #b69052);
        box-shadow: inset 2px 0 0 var(--gold-bright, #f5d89a);
      }
      .av-card-top {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 5px;
      }
      .av-card-name {
        font-weight: 700;
        font-size: 11.8px;
        color: var(--text-main, #e4e0d5);
        line-height: 1.25;
      }
      .av-arch-card.active .av-card-name { color: var(--gold-bright, #f5d89a); }
      .av-card-right {
        display: flex;
        align-items: center;
        gap: 4px;
        flex-shrink: 0;
      }
      .av-match-badge {
        font-size: 9.5px;
        font-weight: 700;
        padding: 1px 5px;
        border-radius: 8px;
        background: rgba(91, 217, 139, 0.16);
        border: 1px solid rgba(91, 217, 139, 0.45);
        color: #7eeea8;
      }
      .av-cmp-label {
        display: inline-flex;
        align-items: center;
        gap: 3px;
        font-size: 9.5px;
        color: var(--text-muted, #938e82);
        cursor: pointer;
        padding: 1px 4px;
        border-radius: 3px;
        border: 1px solid rgba(255,255,255,0.08);
        background: rgba(0,0,0,0.25);
      }
      .av-cmp-label:hover { border-color: rgba(92,222,222,0.5); color: #5cdede; }
      .av-cmp-label input { margin: 0; accent-color: #5cdede; cursor: pointer; }

      .av-card-pills {
        display: flex;
        flex-wrap: wrap;
        gap: 3px;
        align-items: center;
      }
      .av-pill {
        font-size: 9.5px;
        padding: 1px 5px;
        border-radius: 3px;
        border: 1px solid rgba(255,255,255,0.1);
        background: rgba(255,255,255,0.04);
        color: var(--text-muted, #938e82);
        white-space: nowrap;
      }
      .av-pill.cls { color: #d6b271; border-color: rgba(214,178,113,0.28); background: rgba(214,178,113,0.08); }
      .av-pill.dmg { font-weight: 600; }

      .av-card-ratings {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 6px;
        margin-top: 1px;
      }
      .av-minibar {
        display: flex;
        align-items: center;
        gap: 4px;
        font-size: 9.5px;
        color: var(--text-dim, #68645c);
      }
      .av-minibar-track {
        flex: 1;
        height: 4px;
        background: #1c202c;
        border-radius: 2px;
        overflow: hidden;
      }
      .av-minibar-fill {
        height: 100%;
        border-radius: 2px;
        background: linear-gradient(90deg, #9a7840, #f5d89a);
      }

      /* Right Dashboard Cards */
      .av-panel {
        background: linear-gradient(180deg, #131620 0%, #0d0f16 100%);
        border: 1px solid var(--border-dim, #262a36);
        border-radius: 6px;
        padding: 10px 12px;
      }
      .av-hero {
        display: flex;
        flex-direction: column;
        gap: 6px;
        border-color: var(--border-gold, #5e4b2c);
        background: linear-gradient(135deg, rgba(182,144,82,0.11) 0%, #11141e 55%, #0d0f16 100%);
      }
      .av-hero-top {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 12px;
        flex-wrap: wrap;
      }
      .av-hero-title {
        font-family: Georgia, serif;
        font-size: 17px;
        font-weight: 700;
        color: var(--gold-bright, #f5d89a);
        margin: 0;
      }
      .av-hero-sub {
        display: flex;
        flex-wrap: wrap;
        gap: 5px;
        margin-top: 4px;
      }
      .av-hero-ratings {
        display: flex;
        gap: 10px;
        align-items: center;
        flex-wrap: wrap;
      }
      .av-rating-box {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 2px;
        font-size: 9.5px;
        color: var(--text-muted, #938e82);
        text-transform: uppercase;
        letter-spacing: 0.4px;
      }
      .av-pips { display: flex; gap: 2px; }
      .av-pip { width: 8px; height: 5px; border-radius: 1px; background: #232736; }
      .av-pip.on { background: var(--gold-bright, #f5d89a); box-shadow: 0 0 4px rgba(245,216,154,0.45); }
      .av-hero-desc {
        font-size: 12px;
        color: var(--text-main, #e4e0d5);
        line-height: 1.4;
      }
      .av-hero-play {
        font-size: 11.2px;
        color: var(--text-muted, #938e82);
        background: rgba(0,0,0,0.28);
        border-left: 2px solid var(--border-gold-bright, #b69052);
        padding: 4px 8px;
        border-radius: 0 4px 4px 0;
      }

      /* Live Gap Diagnosis Banner */
      .av-gap-banner {
        display: flex;
        flex-direction: column;
        gap: 8px;
        border-color: rgba(182,144,82,0.45);
      }
      .av-gap-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        flex-wrap: wrap;
      }
      .av-section-title {
        font-family: Georgia, serif;
        font-size: 12.5px;
        font-weight: 700;
        color: var(--gold-bright, #f5d89a);
        letter-spacing: 0.3px;
      }
      .av-actions {
        display: flex;
        gap: 5px;
        flex-wrap: wrap;
      }
      .av-btn {
        background: #171b27;
        border: 1px solid var(--border-dim, #262a36);
        color: var(--text-main, #e4e0d5);
        border-radius: 4px;
        padding: 3px 8px;
        font-size: 11px;
        cursor: pointer;
        transition: border-color 0.12s, background 0.12s;
      }
      .av-btn:hover { border-color: var(--border-gold-bright, #b69052); color: var(--gold-bright, #f5d89a); background: #1e2333; }
      .av-btn.gold { border-color: var(--border-gold, #5e4b2c); color: var(--gold-bright, #f5d89a); background: rgba(182,144,82,0.14); }
      .av-btn.active { border-color: var(--gold-bright, #f5d89a); color: var(--gold-bright, #f5d89a); background: rgba(214,178,113,0.2); font-weight: 700; }

      .av-gap-grid {
        display: grid;
        grid-template-columns: repeat(6, minmax(0, 1fr));
        gap: 6px;
      }
      @media (max-width: 1320px) {
        .av-gap-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
      }
      .av-gap-pill {
        background: #0b0d14;
        border: 1px solid #222634;
        border-radius: 5px;
        padding: 6px 7px;
        display: flex;
        flex-direction: column;
        gap: 2px;
        font-variant-numeric: tabular-nums;
      }
      .av-gap-pill.ahead { border-color: rgba(91, 217, 139, 0.48); background: rgba(91, 217, 139, 0.06); }
      .av-gap-pill.ontarget { border-color: rgba(214, 178, 113, 0.45); background: rgba(214, 178, 113, 0.06); }
      .av-gap-pill.behind { border-color: rgba(240, 101, 101, 0.52); background: rgba(240, 101, 101, 0.08); }
      .av-gap-lbl {
        display: flex;
        flex-wrap: wrap;
        justify-content: space-between;
        align-items: center;
        gap: 2px 6px;
        font-size: 9.8px;
        color: var(--text-muted, #938e82);
        text-transform: uppercase;
      }
      .av-status-tag {
        font-size: 8.8px;
        font-weight: 700;
        padding: 0 4px;
        border-radius: 3px;
      }
      .ahead .av-status-tag { color: #5bd98b; background: rgba(91,217,139,0.16); }
      .ontarget .av-status-tag { color: #f5d89a; background: rgba(214,178,113,0.18); }
      .behind .av-status-tag { color: #f06565; background: rgba(240,101,101,0.18); }
      .av-gap-val { font-size: 13px; font-weight: 700; color: var(--text-main, #e4e0d5); }
      .av-gap-sub { font-size: 10px; color: var(--text-muted, #938e82); }

      /* Dual Interactive SVG Charts */
      .av-charts-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 10px;
      }
      @media (max-width: 1180px) {
        .av-charts-grid { grid-template-columns: 1fr; }
      }
      .av-chart-card {
        display: flex;
        flex-direction: column;
        gap: 6px;
        position: relative;
      }
      .av-chart-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 6px;
        flex-wrap: wrap;
      }
      .av-pill-group {
        display: inline-flex;
        gap: 3px;
        background: #0a0c12;
        padding: 2px;
        border-radius: 5px;
        border: 1px solid #222634;
      }
      .av-seg {
        background: transparent;
        border: none;
        color: var(--text-muted, #938e82);
        font-size: 10.5px;
        padding: 2px 7px;
        border-radius: 3px;
        cursor: pointer;
      }
      .av-seg:hover { color: var(--text-main, #e4e0d5); }
      .av-seg.active { background: rgba(214,178,113,0.22); color: var(--gold-bright, #f5d89a); font-weight: 700; }

      .av-svg-wrap {
        position: relative;
        width: 100%;
        background: #090b10;
        border: 1px solid #1e2230;
        border-radius: 5px;
        overflow: hidden;
      }
      .av-svg-wrap svg {
        display: block;
        width: 100%;
        height: 218px;
      }
      .av-chart-legend {
        display: flex;
        gap: 10px;
        flex-wrap: wrap;
        font-size: 10px;
        color: var(--text-muted, #938e82);
      }
      .av-leg-item { display: inline-flex; align-items: center; gap: 4px; }
      .av-leg-swatch { width: 10px; height: 3px; border-radius: 2px; display: inline-block; }
      .av-tooltip {
        position: absolute;
        pointer-events: none;
        z-index: 15;
        background: rgba(11, 13, 20, 0.96);
        border: 1px solid var(--border-gold-bright, #b69052);
        border-radius: 5px;
        padding: 6px 8px;
        font-size: 10.8px;
        min-width: 155px;
        box-shadow: 0 6px 18px rgba(0,0,0,0.75);
        font-variant-numeric: tabular-nums;
      }
      .av-tooltip.hidden { display: none; }
      .av-tt-title { font-weight: 700; color: var(--gold-bright, #f5d89a); margin-bottom: 3px; border-bottom: 1px solid rgba(214,178,113,0.2); padding-bottom: 2px; }
      .av-tt-row { display: flex; justify-content: space-between; gap: 10px; line-height: 1.4; }

      /* Compare Table */
      .av-table {
        width: 100%;
        border-collapse: collapse;
        font-size: 11.3px;
        font-variant-numeric: tabular-nums;
      }
      .av-table th {
        text-align: right;
        color: var(--text-dim, #68645c);
        font-size: 9.8px;
        text-transform: uppercase;
        letter-spacing: 0.4px;
        padding: 4px 6px;
        border-bottom: 1px solid var(--border-dim, #262a36);
      }
      .av-table th:first-child, .av-table td:first-child { text-align: left; }
      .av-table td {
        text-align: right;
        padding: 4px 6px;
        border-bottom: 1px solid rgba(255,255,255,0.04);
      }

      /* Scrubbable 7-Stage Timeline */
      .av-timeline-bar {
        display: flex;
        flex-direction: column;
        gap: 7px;
      }
      .av-timeline-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        flex-wrap: wrap;
      }
      .av-stages-row {
        display: grid;
        grid-template-columns: repeat(7, minmax(0, 1fr));
        gap: 5px;
      }
      .av-stage-btn {
        background: #0b0d14;
        border: 1px solid #232736;
        border-radius: 5px;
        padding: 6px 5px;
        cursor: pointer;
        text-align: left;
        color: var(--text-main, #e4e0d5);
        display: flex;
        flex-direction: column;
        gap: 2px;
        position: relative;
        transition: border-color 0.12s, background 0.12s;
      }
      .av-stage-btn:hover { border-color: #6b5531; background: #141825; }
      .av-stage-btn.active {
        border-color: var(--gold-bright, #f5d89a);
        background: linear-gradient(180deg, rgba(214,178,113,0.22) 0%, #141724 100%);
        box-shadow: 0 0 10px rgba(214,178,113,0.18);
      }
      .av-stage-lv {
        display: flex;
        justify-content: space-between;
        align-items: center;
        font-weight: 700;
        font-size: 12px;
        color: var(--gold-bright, #f5d89a);
      }
      .av-stage-you {
        font-size: 8.5px;
        padding: 0 4px;
        border-radius: 6px;
        background: rgba(91,217,139,0.2);
        color: #7eeea8;
        border: 1px solid rgba(91,217,139,0.5);
      }
      .av-stage-title {
        font-size: 9.8px;
        color: var(--text-main, #e4e0d5);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .av-stage-meta {
        font-size: 9px;
        color: var(--text-muted, #938e82);
      }

      /* Selected Stage Detail 2x2 Grid */
      .av-detail-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 10px;
      }
      @media (max-width: 1120px) {
        .av-detail-grid { grid-template-columns: 1fr; }
      }
      .av-detail-card {
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .av-key-metric {
        background: rgba(214,178,113,0.1);
        border: 1px solid rgba(214,178,113,0.35);
        border-radius: 4px;
        padding: 5px 8px;
        font-size: 11.2px;
        color: var(--gold-bright, #f5d89a);
        font-weight: 600;
      }
      .av-res-strip {
        display: grid;
        grid-template-columns: repeat(4, 1fr);
        gap: 5px;
      }
      .av-res-box {
        background: #0a0c12;
        border: 1px solid #222634;
        border-radius: 4px;
        padding: 4px 6px;
        text-align: center;
        font-size: 11px;
        font-weight: 700;
      }
      .av-res-box span { display: block; font-size: 9px; font-weight: 500; color: var(--text-muted, #938e82); }

      .av-chip-group { display: flex; flex-direction: column; gap: 4px; }
      .av-chip-lbl {
        font-size: 10px;
        text-transform: uppercase;
        letter-spacing: 0.4px;
        color: var(--text-muted, #938e82);
      }
      .av-chips { display: flex; flex-wrap: wrap; gap: 5px; }
      .av-gem-chip {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        padding: 3px 7px;
        border-radius: 4px;
        font-size: 11px;
        cursor: pointer;
        border: 1px solid rgba(255,255,255,0.14);
        background: #0d1018;
        color: var(--text-main, #e4e0d5);
        transition: border-color 0.12s, background 0.12s;
      }
      .av-gem-chip:hover { border-color: var(--gold-bright, #f5d89a); background: #181d2b; color: var(--gold-bright, #f5d89a); }
      .av-gem-chip.main { border-color: rgba(214,178,113,0.45); color: #f5d89a; background: rgba(214,178,113,0.1); }
      .av-gem-chip.sup { border-color: rgba(102,184,245,0.38); color: #b7dcfa; background: rgba(102,184,245,0.08); }
      .av-gem-chip.spirit { border-color: rgba(92,222,222,0.42); color: #9df0f0; background: rgba(92,222,222,0.08); }
      .av-gem-chip.lineage { border-color: rgba(200,111,45,0.65); color: #f3aa70; background: rgba(200,111,45,0.14); font-weight: 600; }
      .av-gem-chip.notable { border-color: rgba(198,118,240,0.45); color: #dfb1f7; background: rgba(198,118,240,0.09); }

      .av-gear-row {
        background: #0a0c12;
        border: 1px solid #202432;
        border-radius: 4px;
        padding: 6px 8px;
        font-size: 11.4px;
        line-height: 1.38;
      }
      .av-gear-row b { color: var(--gold-bright, #f5d89a); font-size: 10.2px; text-transform: uppercase; letter-spacing: 0.35px; display: block; margin-bottom: 2px; }

      .av-chase-list { display: flex; flex-direction: column; gap: 4px; }
      .av-chase-item {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 6px;
        background: rgba(175, 96, 37, 0.11);
        border: 1px solid rgba(200, 111, 45, 0.4);
        border-radius: 4px;
        padding: 4px 7px;
      }
      .av-chase-name {
        color: #ec9a5a;
        font-weight: 600;
        font-size: 11.3px;
        cursor: pointer;
        text-decoration: none;
      }
      .av-chase-name:hover { text-decoration: underline; color: #f7be8c; }
      .av-trade-btn {
        background: rgba(214,178,113,0.14);
        border: 1px solid rgba(214,178,113,0.45);
        color: var(--gold-bright, #f5d89a);
        border-radius: 3px;
        padding: 2px 6px;
        font-size: 10px;
        cursor: pointer;
        font-weight: 600;
      }
      .av-trade-btn:hover { background: rgba(214,178,113,0.28); }

      .av-wall-tip {
        background: linear-gradient(135deg, rgba(233,169,76,0.14) 0%, rgba(18,20,30,0.9) 100%);
        border: 1px solid rgba(233,169,76,0.45);
        border-left: 3px solid #e9a94c;
        border-radius: 4px;
        padding: 8px 10px;
        font-size: 11.6px;
        line-height: 1.45;
        color: #f3e4c6;
      }
      .av-wall-tip b { color: #f5d89a; display: block; font-size: 10.2px; text-transform: uppercase; letter-spacing: 0.4px; margin-bottom: 3px; }

      /* Build Transition Cost & Value ROI Calculator */
      .av-cost-panel {
        border-color: rgba(207, 164, 92, 0.44);
        background: linear-gradient(180deg, rgba(24, 19, 13, 0.94) 0%, rgba(12, 11, 10, 0.96) 100%);
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      .av-cost-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        flex-wrap: wrap;
      }
      .av-cost-warn {
        background: rgba(224, 128, 60, 0.14);
        border: 1px solid rgba(224, 128, 60, 0.5);
        border-left: 3px solid #e8924f;
        color: #f4d3b0;
        border-radius: 4px;
        padding: 6px 9px;
        font-size: 11.2px;
      }
      .av-cost-kpis {
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: 7px;
      }
      .av-cost-kpi {
        background: rgba(11, 12, 16, 0.85);
        border: 1px solid var(--border-dim, #2b2924);
        border-radius: 5px;
        padding: 7px 9px;
        font-variant-numeric: tabular-nums;
      }
      .av-cost-kpi.roi {
        border-color: rgba(207, 164, 92, 0.48);
        background: rgba(28, 22, 14, 0.82);
      }
      .av-cost-kpi-lbl {
        display: flex;
        flex-wrap: wrap;
        justify-content: space-between;
        align-items: center;
        gap: 2px 6px;
        font-size: 9.8px;
        text-transform: uppercase;
        letter-spacing: 0.5px;
        color: var(--text-muted, #9a9386);
      }
      .av-cost-kpi-val {
        font-size: 15px;
        font-weight: 700;
        color: var(--gold-bright, #f6dba0);
        margin-top: 2px;
      }
      .av-cost-kpi-sub {
        font-size: 10.3px;
        color: var(--text-muted, #9a9386);
        margin-top: 2px;
      }
      .av-cost-bar {
        display: flex;
        height: 8px;
        border-radius: 4px;
        overflow: hidden;
        background: #141310;
        border: 1px solid #2b2720;
      }
      .av-cost-bar > div { height: 100%; transition: width 0.2s; }
      .av-cost-cols {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 8px;
      }
      .av-cost-col {
        background: rgba(10, 10, 13, 0.78);
        border: 1px solid #25231e;
        border-radius: 5px;
        padding: 8px 9px;
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .av-cost-col-title {
        display: flex;
        justify-content: space-between;
        align-items: center;
        font-size: 11px;
        font-weight: 700;
        color: var(--gold-bright, #f6dba0);
        border-bottom: 1px solid rgba(207, 164, 92, 0.2);
        padding-bottom: 4px;
      }
      .av-cost-row {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 6px;
        font-size: 11px;
        padding: 3px 0;
        border-bottom: 1px dashed rgba(255, 255, 255, 0.05);
      }
      .av-cost-row.owned { opacity: 0.58; }
      .av-cost-row-left { display: flex; align-items: flex-start; gap: 5px; min-width: 0; flex: 1; cursor: pointer; }
      .av-cost-row-name { font-weight: 600; color: var(--text-main, #e5e0d4); line-height: 1.25; }
      .av-cost-row-sub { font-size: 10px; color: var(--text-muted, #948d80); line-height: 1.25; }
      .av-cost-row-val { text-align: right; white-space: nowrap; font-variant-numeric: tabular-nums; display: flex; align-items: center; gap: 4px; }
      .av-cost-inp {
        width: 54px;
        background: #0d0e13;
        border: 1px solid #353028;
        color: var(--gold-bright, #f6dba0);
        border-radius: 3px;
        padding: 1px 4px;
        font-size: 10.5px;
        text-align: right;
        font-variant-numeric: tabular-nums;
      }
      .av-respec-slider-row {
        display: flex;
        flex-direction: column;
        gap: 3px;
        font-size: 10.8px;
      }
      .av-respec-slider-row input[type="range"] {
        width: 100%;
        accent-color: #cfa45c;
      }
      .av-cost-pill {
        font-size: 9.8px;
        padding: 1px 5px;
        border-radius: 3px;
        background: rgba(207, 164, 92, 0.14);
        border: 1px solid rgba(207, 164, 92, 0.35);
        color: #f0d08a;
        font-variant-numeric: tabular-nums;
      }
      .av-live-dot {
        display: inline-block;
        font-size: 9px;
        font-weight: 700;
        padding: 0 4px;
        border-radius: 3px;
        background: rgba(74, 210, 128, 0.16);
        color: #6ce39a;
        border: 1px solid rgba(74, 210, 128, 0.35);
        margin-left: 4px;
      }
      @media (max-width: 1200px) {
        .av-cost-kpis { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        .av-cost-cols { grid-template-columns: 1fr; }
      }
    `;
    document.head.appendChild(style);
  }

  // ---------------- SVG Progression Chart Builder ----------------

  function extractSeriesForChart(arch, kind, metric) {
    const stages = DATA().LEVEL_STAGES;
    const pts = stages.map((lv) => {
      const st = arch.stages[String(lv)];
      if (kind === "off") {
        if (metric === "aoe") return { lv, fl: st.aoeDps[0], tg: st.aoeDps[1], cl: st.aoeDps[2] };
        if (metric === "hitdot") {
          const d = arch.isMinion ? st.minionDps : st.dotDps;
          return { lv, fl: st.hitDps[1], tg: st.hitDps[1], cl: d[1], hit: st.hitDps[1], dot: d[1] };
        }
        const comb = stageCombinedTriplet(st, arch);
        return { lv, fl: comb[0], tg: comb[1], cl: comb[2] };
      } else {
        if (metric === "pool") return { lv, fl: st.pool[0], tg: st.pool[1], cl: st.pool[2] };
        if (metric === "maxhit") {
          return { lv, fl: st.physMaxHit[1], tg: st.physMaxHit[1], cl: st.eleMaxHit[1], phys: st.physMaxHit[1], ele: st.eleMaxHit[1] };
        }
        return { lv, fl: st.ehp[0], tg: st.ehp[1], cl: st.ehp[2] };
      }
    });
    return pts;
  }

  function getPlayerChartValue(player, arch, kind, metric) {
    if (!player) return null;
    if (kind === "off") {
      if (metric === "aoe") return player.aoeDps;
      if (metric === "hitdot") return Math.max(player.hitDps, player.dotDps, player.minionDps);
      return player.combinedDps;
    } else {
      if (metric === "pool") return player.pool;
      if (metric === "maxhit") return player.physMaxHit;
      return player.ehp;
    }
  }

  function buildProgressionSvg(chartId, primaryArch, pinnedArchs, kind, metric, scaleMode, player) {
    const stages = DATA().LEVEL_STAGES;
    const W = 520, H = 218;
    const padL = 50, padR = 16, padT = 16, padB = 28;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const minLv = stages[0], maxLv = stages[stages.length - 1];

    const primarySeries = extractSeriesForChart(primaryArch, kind, metric);
    const compareMode = pinnedArchs.length >= 2;
    const pinnedSeries = compareMode
      ? pinnedArchs.map((a) => ({ arch: a, pts: extractSeriesForChart(a, kind, metric) }))
      : [];

    const playerVal = getPlayerChartValue(player, primaryArch, kind, metric);

    // Gather all positive values to compute Y bounds
    const vals = [];
    for (const p of primarySeries) {
      if (p.fl > 0) vals.push(p.fl);
      if (p.tg > 0) vals.push(p.tg);
      if (p.cl > 0) vals.push(p.cl);
      if (p.hit > 0) vals.push(p.hit);
      if (p.dot > 0) vals.push(p.dot);
      if (p.phys > 0) vals.push(p.phys);
      if (p.ele > 0) vals.push(p.ele);
    }
    for (const ps of pinnedSeries) {
      for (const p of ps.pts) {
        if (p.tg > 0) vals.push(p.tg);
        if (p.cl > 0) vals.push(p.cl);
      }
    }
    if (playerVal != null && playerVal > 0) vals.push(playerVal);

    const rawMax = Math.max(100, ...vals);
    const rawMin = Math.max(10, Math.min(...vals.filter((v) => v > 0), rawMax * 0.05));

    const useLog = scaleMode === "log";
    const yMinLog = Math.log10(Math.max(10, rawMin * 0.65));
    const yMaxLog = Math.log10(rawMax * 1.35);
    const yMaxLin = rawMax * 1.15;

    const xOf = (lv) => padL + ((Math.max(minLv, Math.min(maxLv, lv)) - minLv) / (maxLv - minLv)) * plotW;
    const yOf = (v) => {
      if (useLog) {
        const clamped = Math.max(Math.pow(10, yMinLog), Number(v || 0));
        const t = (Math.log10(clamped) - yMinLog) / Math.max(0.1, yMaxLog - yMinLog);
        return padT + plotH * (1 - Math.max(0, Math.min(1, t)));
      }
      const t = Math.max(0, Number(v || 0)) / Math.max(1, yMaxLin);
      return padT + plotH * (1 - Math.max(0, Math.min(1, t)));
    };

    // Grid lines
    const gridTicks = [];
    if (useLog) {
      const startExp = Math.ceil(yMinLog);
      const endExp = Math.floor(yMaxLog);
      for (let e = startExp; e <= endExp; e++) {
        gridTicks.push(Math.pow(10, e));
        if (e < endExp && endExp - startExp <= 3) gridTicks.push(3 * Math.pow(10, e));
      }
      if (gridTicks.length < 3) {
        gridTicks.push(rawMin, Math.sqrt(rawMin * rawMax), rawMax);
      }
    } else {
      for (let i = 0; i <= 4; i++) gridTicks.push((yMaxLin * i) / 4);
    }

    let svg = `<svg viewBox="0 0 ${W} ${H}" data-chart-id="${chartId}" data-kind="${kind}">`;
    // Grid
    for (const v of gridTicks) {
      const y = yOf(v);
      if (y < padT - 2 || y > padT + plotH + 2) continue;
      svg += `<line x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}" stroke="rgba(255,255,255,0.06)" stroke-dasharray="3,3"/>`;
      svg += `<text x="${padL - 6}" y="${(y + 3).toFixed(1)}" text-anchor="end" fill="#6f6a60" font-size="9.2">${esc(fmtNum(v))}</text>`;
    }

    // X-axis vertical guides & labels
    for (const lv of stages) {
      const x = xOf(lv);
      const isSel = lv === av.selectedLevel;
      svg += `<line x1="${x.toFixed(1)}" y1="${padT}" x2="${x.toFixed(1)}" y2="${padT + plotH}" stroke="${isSel ? "rgba(245,216,154,0.38)" : "rgba(255,255,255,0.04)"}" stroke-width="${isSel ? 1.4 : 1}"/>`;
      svg += `<text x="${x.toFixed(1)}" y="${H - 8}" text-anchor="middle" fill="${isSel ? "#f5d89a" : "#807b70"}" font-weight="${isSel ? "700" : "500"}" font-size="10">Lv ${lv}</text>`;
    }

    // Dual-line modes (Hit vs DoT, Phys vs Ele Max Hit)
    const isDualMetric = (kind === "off" && metric === "hitdot") || (kind === "def" && metric === "maxhit");
    const isDualSplit = !compareMode && isDualMetric;

    if (compareMode) {
      // Overlay all pinned Target curves in distinct colors (plus dashed secondary curves for dual metrics)
      pinnedSeries.forEach((ps, idx) => {
        const col = COMPARE_COLORS[idx % COMPARE_COLORS.length];
        const hasSecondary = isDualMetric && ps.pts.some((p) => (p.cl || 0) > 0);
        const hasPrimary = !isDualMetric || !hasSecondary || ps.pts.some((p) => (p.tg || 0) > 0);
        if (hasPrimary) {
          const dPath = ps.pts.map((p, i) => `${i === 0 ? "M" : "L"}${xOf(p.lv).toFixed(1)},${yOf(p.tg).toFixed(1)}`).join(" ");
          svg += `<path d="${dPath}" fill="none" stroke="${col}" stroke-width="2.2" stroke-linejoin="round"/>`;
          for (const p of ps.pts) {
            const isSel = p.lv === av.selectedLevel;
            svg += `<circle cx="${xOf(p.lv).toFixed(1)}" cy="${yOf(p.tg).toFixed(1)}" r="${isSel ? 4.2 : 2.8}" fill="${col}" stroke="#090b10" stroke-width="1"/>`;
          }
        }
        if (hasSecondary) {
          const dPath2 = ps.pts.map((p, i) => `${i === 0 ? "M" : "L"}${xOf(p.lv).toFixed(1)},${yOf(p.cl).toFixed(1)}`).join(" ");
          svg += `<path d="${dPath2}" fill="none" stroke="${col}" stroke-width="2" stroke-dasharray="5,3" stroke-opacity="0.9" stroke-linejoin="round"/>`;
          for (const p of ps.pts) {
            const isSel = p.lv === av.selectedLevel;
            svg += `<circle cx="${xOf(p.lv).toFixed(1)}" cy="${yOf(p.cl).toFixed(1)}" r="${isSel ? 3.8 : 2.5}" fill="#090b10" stroke="${col}" stroke-width="1.4"/>`;
          }
        }
      });
    } else if (isDualSplit) {
      const keyA = kind === "off" ? "hit" : "phys";
      const keyB = kind === "off" ? "dot" : "ele";
      const colA = kind === "off" ? "#f5d89a" : "#e89268";
      const colB = kind === "off" ? (primaryArch.isMinion ? "#6ee0c8" : "#c676f0") : "#66b8f5";

      const pathA = primarySeries.map((p, i) => `${i === 0 ? "M" : "L"}${xOf(p.lv).toFixed(1)},${yOf(p[keyA]).toFixed(1)}`).join(" ");
      svg += `<path d="${pathA}" fill="none" stroke="${colA}" stroke-width="2.2"/>`;
      const hasB = primarySeries.some((p) => (p[keyB] || 0) > 0);
      if (hasB) {
        const pathB = primarySeries.map((p, i) => `${i === 0 ? "M" : "L"}${xOf(p.lv).toFixed(1)},${yOf(p[keyB]).toFixed(1)}`).join(" ");
        svg += `<path d="${pathB}" fill="none" stroke="${colB}" stroke-width="2.2" stroke-dasharray="5,2"/>`;
      }
      for (const p of primarySeries) {
        const isSel = p.lv === av.selectedLevel;
        svg += `<circle cx="${xOf(p.lv).toFixed(1)}" cy="${yOf(p[keyA]).toFixed(1)}" r="${isSel ? 4 : 2.6}" fill="${colA}"/>`;
        if (hasB) {
          svg += `<circle cx="${xOf(p.lv).toFixed(1)}" cy="${yOf(p[keyB]).toFixed(1)}" r="${isSel ? 4 : 2.6}" fill="${colB}"/>`;
        }
      }
    } else {
      // Shaded Floor -> Ceiling comfort band + Target curve
      const bandColor = kind === "off" ? "rgba(214, 178, 113, 0.16)" : "rgba(102, 184, 245, 0.16)";
      const lineColor = kind === "off" ? "#f5d89a" : "#66b8f5";
      const edgeColor = kind === "off" ? "rgba(214, 178, 113, 0.42)" : "rgba(102, 184, 245, 0.42)";

      const topPts = primarySeries.map((p) => `${xOf(p.lv).toFixed(1)},${yOf(p.cl).toFixed(1)}`);
      const botPts = primarySeries.slice().reverse().map((p) => `${xOf(p.lv).toFixed(1)},${yOf(p.fl).toFixed(1)}`);
      svg += `<polygon points="${topPts.concat(botPts).join(" ")}" fill="${bandColor}"/>`;

      const ceilPath = primarySeries.map((p, i) => `${i === 0 ? "M" : "L"}${xOf(p.lv).toFixed(1)},${yOf(p.cl).toFixed(1)}`).join(" ");
      const floorPath = primarySeries.map((p, i) => `${i === 0 ? "M" : "L"}${xOf(p.lv).toFixed(1)},${yOf(p.fl).toFixed(1)}`).join(" ");
      const targetPath = primarySeries.map((p, i) => `${i === 0 ? "M" : "L"}${xOf(p.lv).toFixed(1)},${yOf(p.tg).toFixed(1)}`).join(" ");

      svg += `<path d="${ceilPath}" fill="none" stroke="${edgeColor}" stroke-width="1" stroke-dasharray="3,2"/>`;
      svg += `<path d="${floorPath}" fill="none" stroke="${edgeColor}" stroke-width="1" stroke-dasharray="3,2"/>`;
      svg += `<path d="${targetPath}" fill="none" stroke="${lineColor}" stroke-width="2.4" stroke-linejoin="round"/>`;

      for (const p of primarySeries) {
        const isSel = p.lv === av.selectedLevel;
        svg += `<circle cx="${xOf(p.lv).toFixed(1)}" cy="${yOf(p.tg).toFixed(1)}" r="${isSel ? 4.5 : 3}" fill="${lineColor}" stroke="#090b10" stroke-width="1.2"/>`;
      }
    }

    // Live Player Gold Diamond Marker ★
    if (player && playerVal != null && playerVal > 0) {
      const px = xOf(player.level);
      const py = yOf(playerVal);
      svg += `
        <g class="av-player-marker">
          <circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="9" fill="rgba(245,216,154,0.18)"/>
          <polygon points="${px.toFixed(1)},${(py - 6.5).toFixed(1)} ${(px + 6.5).toFixed(1)},${py.toFixed(1)} ${px.toFixed(1)},${(py + 6.5).toFixed(1)} ${(px - 6.5).toFixed(1)},${py.toFixed(1)}" fill="#f5d89a" stroke="#1b1306" stroke-width="1.5"/>
          <text x="${Math.min(W - 62, Math.max(padL + 6, px + 9)).toFixed(1)}" y="${Math.max(padT + 10, py - 5).toFixed(1)}" fill="#f5d89a" font-size="9.5" font-weight="700">★ Lv ${player.level}</text>
        </g>`;
    }

    // Interactive hover columns for each stage (contiguous midpoint bounds across non-uniform intervals)
    svg += `<line class="av-hover-line" x1="0" y1="${padT}" x2="0" y2="${padT + plotH}" stroke="rgba(245,216,154,0.65)" stroke-width="1" stroke-dasharray="2,2" style="display:none"/>`;
    stages.forEach((lv, i) => {
      const cx = xOf(lv);
      const left = i === 0 ? padL : (xOf(stages[i - 1]) + cx) / 2;
      const right = i === stages.length - 1 ? padL + plotW : (cx + xOf(stages[i + 1])) / 2;
      const rx = left;
      const rw = Math.max(1, right - left);
      svg += `<rect class="av-hit-col" data-lv="${lv}" data-cx="${cx.toFixed(1)}" x="${rx.toFixed(1)}" y="${padT}" width="${rw.toFixed(1)}" height="${plotH}" fill="transparent" style="cursor:pointer"/>`;
    });

    svg += `</svg>`;
    return svg;
  }

  function wireChartHover(wrapEl, primaryArch, pinnedArchs, kind, metric) {
    const svg = wrapEl.querySelector("svg");
    const tip = wrapEl.querySelector(".av-tooltip");
    const hline = svg?.querySelector(".av-hover-line");
    if (!svg || !tip || !hline) return;

    const compareMode = pinnedArchs.length >= 2;

    svg.querySelectorAll(".av-hit-col").forEach((rect) => {
      rect.addEventListener("mouseenter", () => {
        const lv = Number(rect.dataset.lv);
        const cx = Number(rect.dataset.cx);
        hline.setAttribute("x1", cx);
        hline.setAttribute("x2", cx);
        hline.style.display = "";

        const meta = DATA().STAGE_META[String(lv)];
        let rowsHtml = "";
        if (compareMode) {
          pinnedArchs.forEach((a, idx) => {
            const pts = extractSeriesForChart(a, kind, metric);
            const p = pts.find((x) => x.lv === lv);
            const col = COMPARE_COLORS[idx % COMPARE_COLORS.length];
            if (kind === "off" && metric === "hitdot") {
              const secLbl = a.isMinion ? "Min" : "DoT";
              rowsHtml += `<div class="av-tt-row"><span style="color:${col}">${esc(a.name.slice(0, 18))}</span><b>Hit ${fmtNum(p?.tg)} / ${secLbl} ${fmtNum(p?.cl)}</b></div>`;
            } else if (kind === "def" && metric === "maxhit") {
              rowsHtml += `<div class="av-tt-row"><span style="color:${col}">${esc(a.name.slice(0, 18))}</span><b>Phys ${fmtNum(p?.tg)} / Ele ${fmtNum(p?.cl)}</b></div>`;
            } else {
              rowsHtml += `<div class="av-tt-row"><span style="color:${col}">${esc(a.name.slice(0, 22))}</span><b>${fmtNum(p?.tg)}</b></div>`;
            }
          });
        } else {
          const pts = extractSeriesForChart(primaryArch, kind, metric);
          const p = pts.find((x) => x.lv === lv);
          if (kind === "off" && metric === "hitdot") {
            const lbl2 = primaryArch.isMinion ? "Minion DPS" : "DoT DPS";
            rowsHtml += `<div class="av-tt-row"><span>Hit DPS</span><b style="color:#f5d89a">${fmtNum(p?.hit)}</b></div>`;
            rowsHtml += `<div class="av-tt-row"><span>${lbl2}</span><b style="color:#c676f0">${fmtNum(p?.dot)}</b></div>`;
          } else if (kind === "def" && metric === "maxhit") {
            rowsHtml += `<div class="av-tt-row"><span>Phys Max Hit</span><b style="color:#e89268">${fmtNum(p?.phys)}</b></div>`;
            rowsHtml += `<div class="av-tt-row"><span>Ele Max Hit</span><b style="color:#66b8f5">${fmtNum(p?.ele)}</b></div>`;
          } else {
            rowsHtml += `<div class="av-tt-row"><span style="color:#7eeea8">Ceiling</span><b>${fmtNum(p?.cl)}</b></div>`;
            rowsHtml += `<div class="av-tt-row"><span style="color:#f5d89a">Target</span><b>${fmtNum(p?.tg)}</b></div>`;
            rowsHtml += `<div class="av-tt-row"><span style="color:#e9a94c">Floor</span><b>${fmtNum(p?.fl)}</b></div>`;
          }
        }

        tip.innerHTML = `<div class="av-tt-title">Lv ${lv} · ${esc(meta?.title || "")}</div>${rowsHtml}`;
        tip.classList.remove("hidden");

        // Position tooltip cleanly inside wrapEl
        const boxW = wrapEl.clientWidth || 460;
        const relX = (cx / 520) * boxW;
        const left = relX > boxW * 0.56 ? Math.max(8, relX - 185) : Math.min(boxW - 180, relX + 12);
        tip.style.left = `${left}px`;
        tip.style.top = `10px`;
      });

      rect.addEventListener("click", () => {
        av.selectedLevel = Number(rect.dataset.lv);
        av.userPickedStage = true;
        render();
      });
    });

    svg.addEventListener("mouseleave", () => {
      hline.style.display = "none";
      tip.classList.add("hidden");
    });
  }

  // ---------------- Render Sub-Sections ----------------

  function renderPips(val) {
    let s = `<div class="av-pips">`;
    for (let i = 1; i <= 5; i++) s += `<span class="av-pip ${i <= val ? "on" : ""}"></span>`;
    return s + `</div>`;
  }

  function renderGapBanner(arch, player) {
    const chaseFirst = arch.stages[String(av.selectedLevel)]?.gear?.chase?.[0] || arch.weaponFamily;
    if (!player) {
      return `
        <div class="av-panel av-gap-banner">
          <div class="av-gap-head">
            <span class="av-section-title">Live Gap Diagnosis — Load a Build to Compare</span>
            <div class="av-actions">
              <button class="av-btn" data-act="catalog">Gear Catalog</button>
              <button class="av-btn" data-act="runes">Fix Res Runes</button>
              <button class="av-btn" data-act="tree">Passive Tree</button>
              <button class="av-btn gold" data-act="trade" data-q="${esc(chaseFirst)}">⚖ Search Trade</button>
            </div>
          </div>
          <div style="font-size:11.5px;color:var(--text-muted)">Once a PoE 2 build is loaded, this banner interpolates Floor / Target / Ceiling to your exact character level and diagnoses DPS, AoE, EHP, Pool, and Resistance gaps live.</div>
        </div>`;
    }

    const interp = interpolateBenchmarks(arch, player.level);

    function evalRange(val, trip) {
      const fl = trip[0] || 1, tg = trip[1] || 1;
      const pct = Math.round((val / Math.max(1, tg)) * 100);
      const diff = val - tg;
      const cls = val >= tg * 1.05 ? "ahead" : (val >= fl ? "ontarget" : "behind");
      const tag = cls === "ahead" ? "Ahead" : (cls === "ontarget" ? "On Target" : "Behind Floor");
      return { cls, tag, pct, deltaStr: `${diff >= 0 ? "+" : "-"}${fmtNum(Math.abs(diff))}` };
    }

    const dpsVal = arch.isMinion && player.minionDps > 0 ? player.minionDps : player.combinedDps;
    const gDps = evalRange(dpsVal, interp.combinedDps);
    const gAoe = evalRange(player.aoeDps, interp.aoeDps);
    const gEhp = evalRange(player.ehp, interp.ehp);
    const gPool = evalRange(player.pool, interp.pool);

    const tgtEle = Math.min(interp.resists.fire, interp.resists.cold, interp.resists.lightning);
    const eleDiff = player.minEleRes - tgtEle;
    const eleCls = eleDiff >= 0 ? "ahead" : (eleDiff >= -10 ? "ontarget" : "behind");
    const eleTag = eleDiff >= 0 ? "Capped" : (eleDiff >= -10 ? "Near Cap" : "Uncapped");

    const tgtChaos = interp.resists.chaos;
    let chCls = "ontarget", chTag = "On Target", chValStr = `${player.chaosRes}%`, chSubStr = "";
    if (tgtChaos === "CI") {
      if (player.isCI) {
        chCls = "ahead"; chTag = "CI Immune"; chValStr = "CI"; chSubStr = "Target: CI (Immune)";
      } else {
        chCls = player.chaosRes >= 60 ? "ontarget" : "behind";
        chTag = player.chaosRes >= 60 ? "High Res" : "Pre-CI";
        chSubStr = `Target: CI (or 75%)`;
      }
    } else {
      const chDiff = player.chaosRes - Number(tgtChaos || 0);
      chCls = player.isCI || chDiff >= 5 ? "ahead" : (chDiff >= -10 ? "ontarget" : "behind");
      chTag = player.isCI ? "CI Immune" : (chCls === "ahead" ? "Ahead" : (chCls === "ontarget" ? "On Target" : "Behind"));
      if (player.isCI) chValStr = "CI";
      chSubStr = `Target: ${tgtChaos}% (${chDiff >= 0 ? "+" : ""}${chDiff}%)`;
    }

    return `
      <div class="av-panel av-gap-banner">
        <div class="av-gap-head">
          <span class="av-section-title">Your Build (Lv ${player.level} ${esc(player.ascendClassName !== "None" ? player.ascendClassName : player.className)}) vs. Interpolated Lv ${interp.level} Target</span>
          <div class="av-actions">
            <button class="av-btn" data-act="catalog">Gear Catalog</button>
            <button class="av-btn" data-act="runes">Fix Res Runes</button>
            <button class="av-btn" data-act="tree">Passive Tree</button>
            <button class="av-btn gold" data-act="trade" data-q="${esc(chaseFirst)}">⚖ Search Trade</button>
          </div>
        </div>
        <div class="av-gap-grid">
          <div class="av-gap-pill ${gDps.cls}">
            <div class="av-gap-lbl"><span>Single-Target</span><span class="av-status-tag">${gDps.tag}</span></div>
            <div class="av-gap-val">${fmtNum(dpsVal)}</div>
            <div class="av-gap-sub">${gDps.pct}% of ${fmtNum(interp.combinedDps[1])} (${gDps.deltaStr})</div>
          </div>
          <div class="av-gap-pill ${gAoe.cls}">
            <div class="av-gap-lbl"><span>AoE Pack DPS</span><span class="av-status-tag">${gAoe.tag}</span></div>
            <div class="av-gap-val">${fmtNum(player.aoeDps)}</div>
            <div class="av-gap-sub">${gAoe.pct}% of ${fmtNum(interp.aoeDps[1])} (${gAoe.deltaStr})</div>
          </div>
          <div class="av-gap-pill ${gEhp.cls}">
            <div class="av-gap-lbl"><span>Total EHP</span><span class="av-status-tag">${gEhp.tag}</span></div>
            <div class="av-gap-val">${fmtNum(player.ehp)}</div>
            <div class="av-gap-sub">${gEhp.pct}% of ${fmtNum(interp.ehp[1])} (${gEhp.deltaStr})</div>
          </div>
          <div class="av-gap-pill ${gPool.cls}">
            <div class="av-gap-lbl"><span>Life + ES</span><span class="av-status-tag">${gPool.tag}</span></div>
            <div class="av-gap-val">${fmtNum(player.pool)}</div>
            <div class="av-gap-sub">${gPool.pct}% of ${fmtNum(interp.pool[1])} (${gPool.deltaStr})</div>
          </div>
          <div class="av-gap-pill ${eleCls}">
            <div class="av-gap-lbl"><span>Ele Res (Min)</span><span class="av-status-tag">${eleTag}</span></div>
            <div class="av-gap-val">${player.minEleRes}%</div>
            <div class="av-gap-sub">Target: ${tgtEle}% (${eleDiff >= 0 ? "+" : ""}${eleDiff}%)</div>
          </div>
          <div class="av-gap-pill ${chCls}">
            <div class="av-gap-lbl"><span>Chaos Res</span><span class="av-status-tag">${chTag}</span></div>
            <div class="av-gap-val">${chValStr}</div>
            <div class="av-gap-sub">${chSubStr}</div>
          </div>
        </div>
      </div>`;
  }

  function renderCompareTable(pinnedArchs, lv, player) {
    if (pinnedArchs.length < 2) return "";
    const cols = pinnedArchs.map((a, i) => ({
      arch: a,
      st: a.stages[String(lv)],
      cost: computeTransitionCost(a, lv, player),
      col: COMPARE_COLORS[i % COMPARE_COLORS.length],
    }));

    const row = (label, fn) => `<tr><td>${label}</td>${cols.map((c) => `<td>${fn(c)}</td>`).join("")}</tr>`;

    return `
      <div class="av-panel">
        <div class="av-chart-head" style="margin-bottom:6px">
          <span class="av-section-title">Side-by-Side Comparison · Level ${lv}</span>
          <button class="av-btn" data-act="clear-compare">Clear Compare (${pinnedArchs.length})</button>
        </div>
        <table class="av-table">
          <thead>
            <tr>
              <th>Metric (Target)</th>
              ${cols.map((c) => `<th style="color:${c.col}">${esc(c.arch.name)}</th>`).join("")}
            </tr>
          </thead>
          <tbody>
            ${row("Class / Ascendancy", (c) => `${esc(c.arch.className)} · ${esc(c.arch.ascendancies[0])}`)}
            ${row("Defence Style", (c) => esc(c.arch.defenceStyle))}
            ${row("Combined DPS", (c) => `<b>${fmtNum(stageCombinedTriplet(c.st, c.arch)[1])}</b>`)}
            ${row("Hit / DoT / Minion", (c) => `${fmtNum(c.st.hitDps[1])} / ${fmtNum(c.st.dotDps[1])} / ${fmtNum(c.st.minionDps[1])}`)}
            ${row("AoE Pack DPS (8x)", (c) => fmtNum(c.st.aoeDps[1]))}
            ${row("Total EHP", (c) => `<b>${fmtNum(c.st.ehp[1])}</b>`)}
            ${row("Life + ES Pool", (c) => fmtNum(c.st.pool[1]))}
            ${row("Phys / Ele Max Hit", (c) => `${fmtNum(c.st.physMaxHit[1])} / ${fmtNum(c.st.eleMaxHit[1])}`)}
            ${row("Resists (F/C/L/Ch)", (c) => {
              const r = c.st.resists;
              return `${r.fire}/${r.cold}/${r.lightning}/${r.chaos === "CI" ? "CI" : r.chaos + "%"}`;
            })}
            ${row("💰 Est. Transition Cost", (c) => c.cost ? `<b>${esc(fmtExDiv(c.cost.totalEx, true))}</b>${c.cost.totalGold > 0 ? ` + ${esc(fmtGold(c.cost.totalGold))}` : ""}` : "—")}
            ${row("📈 Value ROI (DPS/Div)", (c) => c.cost ? `<span class="av-status-tag ${esc(c.cost.verdict.cls)}">${c.cost.dpsPerDiv > 0 ? `+${fmtNum(c.cost.dpsPerDiv)}/Div` : esc(c.cost.verdict.label)}</span>` : "—")}
            ${row("Ratings (C/B/T/$)", (c) => {
              const rt = c.arch.ratings;
              return `${rt.clear} / ${rt.boss} / ${rt.tank} / ${rt.budget}`;
            })}
          </tbody>
        </table>
      </div>`;
  }

  function renderCostValuePanel(arch, lv, player) {
    const c = computeTransitionCost(arch, lv, player);
    if (!c) return "";
    const sumEx = Math.max(0.01, c.totalEx);
    const wSkills = (c.skillsEx / sumEx) * 100;
    const wRares = (c.raresEx / sumEx) * 100;
    const wUniques = (c.uniquesEx / sumEx) * 100;
    const wRunes = Math.max(0, 100 - wSkills - wRares - wUniques);
    const pctSkills = Math.round(wSkills);
    const pctRares = Math.round(wRares);
    const pctUniques = Math.round(wUniques);
    const pctRunes = Math.max(0, 100 - pctSkills - pctRares - pctUniques);

    const dpsSign = c.dpsGain >= 0 ? "+" : "-";
    const ehpSign = c.ehpGain >= 0 ? "+" : "-";
    const roiHeadline = c.dpsPerDiv > 0
      ? `+${fmtNum(c.dpsPerDiv)} DPS / Div`
      : (c.ehpPerDiv > 0 ? `+${fmtNum(c.ehpPerDiv)} EHP / Div` : c.verdict.label);

    const renderEditableRow = (r) => `
      <div class="av-cost-row ${r.owned ? "owned" : ""}">
        <label class="av-cost-row-left" title="Check if you already own this (sets transition cost to 0 Ex)">
          <input type="checkbox" data-cost-owned="${esc(r.id)}" ${r.owned ? "checked" : ""} />
          <div style="min-width:0">
            <div class="av-cost-row-name">
              ${esc(r.label)}${r.live ? `<span class="av-live-dot">LIVE</span>` : ""}${r.ownedInBuild ? `<span class="av-live-dot">IN BUILD</span>` : ""}
            </div>
            <div class="av-cost-row-sub">${esc(r.detail)}</div>
          </div>
        </label>
        <div class="av-cost-row-val">
          <input type="number" min="0" step="0.5" class="av-cost-inp" data-cost-ex="${esc(r.id)}" value="${r.owned ? 0 : (r.effEx > 0 && r.effEx < 1 ? Number(r.effEx.toFixed(1)) : Math.round(r.effEx))}" ${r.owned ? "disabled" : ""} title="Override estimated Exalted Orb cost" />
          <span style="color:var(--text-muted);font-size:10px">Ex</span>
          ${r.tradeQuery ? `<button class="av-trade-btn" data-act="trade" data-q="${esc(r.tradeQuery)}" title="Search ${esc(r.tradeQuery)} on Live Trade2">⚖</button>` : ""}
        </div>
      </div>
    `;

    return `
      <div class="av-panel av-cost-panel">
        <div class="av-cost-head">
          <div>
            <span class="av-section-title">💰 Build Transition Cost &amp; Value Calculator (Lv ${lv} Target)</span>
            <span style="font-size:10.5px;color:var(--text-muted);margin-left:8px">1 Div = ${Math.round(c.exPerDiv)} Ex (live poe.ninja)</span>
          </div>
          <div class="av-actions">
            <button class="av-btn gold" data-act="price-check-uniques" ${av.priceCheckLoading ? "disabled" : ""}>${av.priceCheckLoading ? "Checking Trade2…" : "💰 Price-Check Uniques Live"}</button>
            <button class="av-btn" data-act="reset-cost-overrides" title="Reset custom respec slider & owned overrides">↺ Reset</button>
          </div>
        </div>

        ${player && !c.sameClass ? `
          <div class="av-cost-warn">
            <b>⚠ Base Class Change Required:</b> Your active character is <b>${esc(player.className)}</b>, while this archetype is <b>${esc(arch.className)}</b>. Path of Exile 2 cannot respec Base Class — switching requires leveling a new ${esc(arch.className)} character (0 Gold respec shown; currency reflects full fresh gear + skills budget).
          </div>
        ` : (player && !c.sameAsc ? `
          <div class="av-cost-warn">
            <b>ℹ Ascendancy Respec (${esc(player.ascendClassName)} → ${esc(arch.ascendancies[0])}):</b> Refunding Ascendancy points costs <b>5× Gold/pt</b> (${fmtGold(c.goldPerPt * 5)}/pt at Lv ${player.level}) plus completing a Trial to switch Ascendancy.
          </div>
        ` : "")}

        <!-- 4 Transition Cost & Value KPI Cards -->
        <div class="av-cost-kpis">
          <div class="av-cost-kpi">
            <div class="av-cost-kpi-lbl"><span>1. Passive Tree Respec</span><span>${fmtGold(c.goldPerPt)}/pt</span></div>
            <div class="av-cost-kpi-val">${esc(fmtGold(c.totalGold))}</div>
            <div class="av-cost-kpi-sub">${c.stdPts} std + ${c.attrPts} attr (0.5×)${c.ascPts > 0 ? ` + ${c.ascPts} asc (5×)` : ""}</div>
          </div>
          <div class="av-cost-kpi">
            <div class="av-cost-kpi-lbl"><span>2. Skills &amp; Socket Links</span><span>${c.ownedGemsCount}/${c.totalGemsCount} owned</span></div>
            <div class="av-cost-kpi-val">${esc(fmtExDiv(c.skillsEx, true))}</div>
            <div class="av-cost-kpi-sub">${c.skillsEx > 0 && c.skillsEx < 10 ? c.skillsEx.toFixed(1) : Math.round(c.skillsEx).toLocaleString()} Ex · Uncut + Jeweller's${lv >= 95 ? " + Lineage" : ""}</div>
          </div>
          <div class="av-cost-kpi">
            <div class="av-cost-kpi-lbl"><span>3. New Gear &amp; Uniques</span><span>${c.weaponMatch ? "Same Wpn" : "New Wpn"}</span></div>
            <div class="av-cost-kpi-val">${esc(fmtExDiv(c.gearEx, true))}</div>
            <div class="av-cost-kpi-sub">Rares ${esc(fmtExDiv(c.raresEx, true))} · Uniques ${esc(fmtExDiv(c.uniquesEx, true))}</div>
          </div>
          <div class="av-cost-kpi roi">
            <div class="av-cost-kpi-lbl"><span>Total Cost → Value ROI</span><span class="av-status-tag ${esc(c.verdict.cls)}">${esc(c.verdict.label)}</span></div>
            <div class="av-cost-kpi-val">${esc(fmtExDiv(c.totalEx, true))}${c.totalGold > 0 ? ` + ${esc(fmtGold(c.totalGold))}` : ""}</div>
            <div class="av-cost-kpi-sub">${esc(roiHeadline)} · DPS ${dpsSign}${fmtNum(Math.abs(c.dpsGain))} · EHP ${ehpSign}${fmtNum(Math.abs(c.ehpGain))}</div>
          </div>
        </div>

        <!-- Stacked Currency Breakdown Bar -->
        ${c.totalEx > 0 ? `
          <div>
            <div class="av-cost-bar" title="Currency split: Skills ${pctSkills}% · Rare Gear ${pctRares}% · Chase Uniques ${pctUniques}% · Runes/Anoints ${pctRunes}%">
              <div style="width:${wSkills.toFixed(1)}%;background:#56b4e9"></div>
              <div style="width:${wRares.toFixed(1)}%;background:#e6be6a"></div>
              <div style="width:${wUniques.toFixed(1)}%;background:#e07b3c"></div>
              <div style="width:${wRunes.toFixed(1)}%;background:#63d49b"></div>
            </div>
            <div class="av-chart-legend" style="margin-top:4px">
              <span class="av-leg-item"><span class="av-leg-swatch" style="background:#56b4e9"></span>Skills &amp; Links (${pctSkills}%)</span>
              <span class="av-leg-item"><span class="av-leg-swatch" style="background:#e6be6a"></span>Rare Gear (${pctRares}%)</span>
              <span class="av-leg-item"><span class="av-leg-swatch" style="background:#e07b3c"></span>Chase Uniques (${pctUniques}%)</span>
              <span class="av-leg-item"><span class="av-leg-swatch" style="background:#63d49b"></span>Runes &amp; Anoint (${pctRunes}%)</span>
            </div>
          </div>
        ` : ""}

        <!-- 3-Pillar Interactive Breakdown -->
        <div class="av-cost-cols">
          <!-- Pillar 1: Passive Tree Reallocation -->
          <div class="av-cost-col">
            <div class="av-cost-col-title">
              <span>🌳 Passive Tree Reallocation</span>
              <span>${esc(fmtGold(c.totalGold))}</span>
            </div>
            <div class="av-respec-slider-row">
              <div style="display:flex;justify-content:space-between">
                <span>Standard Nodes to Refund</span>
                <b>${c.stdPts} pts (${esc(fmtGold(c.stdGold))})</b>
              </div>
              <input type="range" id="avRespecStdSlider" min="0" max="${Math.max(c.ptsPool, 100)}" step="1" value="${c.stdPts}" ${player && !c.sameClass ? "disabled" : ""} />
            </div>
            <div class="av-respec-slider-row">
              <div style="display:flex;justify-content:space-between">
                <span>Attribute Travel Swaps (0.5×)</span>
                <b>${c.attrPts} pts (${esc(fmtGold(c.attrGold))})</b>
              </div>
              <input type="range" id="avRespecAttrSlider" min="0" max="${Math.max(40, Math.min(80, Math.round(c.ptsPool * 0.5)))}" step="1" value="${c.attrPts}" ${player && !c.sameClass ? "disabled" : ""} />
            </div>
            <label style="display:flex;align-items:center;justify-content:space-between;font-size:11px;margin-top:2px;cursor:pointer">
              <span><input type="checkbox" id="avRespecAscChk" ${c.respecAsc ? "checked" : ""} ${player && !c.sameClass ? "disabled" : ""} /> Respec Ascendancy (${c.ascPts || player?.ascPointsUsed || 0} pts × 5×)</span>
              <b>${esc(fmtGold(c.ascGold))}</b>
            </label>
            <div class="av-cost-row-sub" style="margin-top:auto;padding-top:4px;border-top:1px solid #222">
              Hooded One / Doryani rate at Lv ${player ? player.level : lv}: <b>${c.goldPerPt.toLocaleString()}g/node</b>${player ? ` · Your build uses ${player.pointsUsed} passives` : ""}.
            </div>
          </div>

          <!-- Pillar 2: Skills & Socket Links -->
          <div class="av-cost-col">
            <div class="av-cost-col-title">
              <span>💎 Skills, Supports &amp; Links</span>
              <span>${esc(fmtExDiv(c.skillsEx, true))}</span>
            </div>
            ${c.skillRows.length
              ? c.skillRows.map(renderEditableRow).join("")
              : `<div class="av-cost-row-sub" style="padding:8px 0;color:var(--pos)">✓ All target skills &amp; socket links already owned in your build!</div>`}
          </div>

          <!-- Pillar 3: New Gear & Chase Uniques -->
          <div class="av-cost-col">
            <div class="av-cost-col-title">
              <span>⚔ New Gear &amp; Chase Uniques</span>
              <span>${esc(fmtExDiv(c.gearEx, true))}</span>
            </div>
            ${c.gearRows.map(renderEditableRow).join("")}
          </div>
        </div>
      </div>`;
  }

  function renderStageDetails(arch, lv, player) {
    const st = arch.stages[String(lv)];
    const meta = DATA().STAGE_META[String(lv)];
    const comb = stageCombinedTriplet(st, arch);
    const r = st.resists;
    const pricing = B()?.pricing;

    const fmtTripletRow = (label, t, highlight) => {
      if (!t || (t[0] === 0 && t[1] === 0 && t[2] === 0)) return "";
      return `<tr>
        <td>${label}</td>
        <td style="color:var(--warn)">${fmtNum(t[0])}</td>
        <td style="color:${highlight ? "var(--gold-bright)" : "var(--text-main)"};font-weight:700">${fmtNum(t[1])}</td>
        <td style="color:var(--pos)">${fmtNum(t[2])}</td>
      </tr>`;
    };

    const gemChip = (name, cls) => {
      const low = String(name || "").trim().toLowerCase();
      const owned = Boolean(player?.gemNamesSet && (player.gemNamesSet.has(low) || player.gemNamesSet.has(low.replace(/\s+support$/i, ""))));
      const lp = cls === "lineage" ? pricing?.lookupBundle?.(name) : null;
      const priceTag = lp && lp.exaltedValue > 0 ? ` · ${fmtExDiv(lp.exaltedValue, true)}` : "";
      const titleTxt = `Open ${name} on poe2db.tw${owned ? " (Owned in your build)" : ""}${priceTag ? ` · Live Avg: ${fmtExDiv(lp.exaltedValue)}` : ""}`;
      return `<button class="av-gem-chip ${cls}" data-poe2db="${esc(name)}" title="${esc(titleTxt)}">${owned ? "✓ " : ""}${esc(name)}${priceTag ? `<span style="color:#f5d89a;margin-left:3px">${esc(priceTag)}</span>` : ""} ↗</button>`;
    };

    return `
      <div class="av-detail-grid">
        <!-- 1. Benchmark KPIs -->
        <div class="av-panel av-detail-card">
          <div class="av-chart-head">
            <span class="av-section-title">Lv ${lv} Benchmarks — Floor / Target / Ceiling</span>
            <span class="av-pill cls">${esc(meta.links)} · ${meta.spirit} Spirit</span>
          </div>
          <div class="av-key-metric">⚡ Key Check: ${esc(st.keyMetric)}</div>
          <table class="av-table">
            <thead>
              <tr><th>Stat</th><th>Floor</th><th>Target</th><th>Ceiling</th></tr>
            </thead>
            <tbody>
              ${fmtTripletRow("Combined Single-Target", comb, true)}
              ${fmtTripletRow("Hit DPS", st.hitDps, false)}
              ${fmtTripletRow("DoT DPS (Bleed/Poison/Ignite)", st.dotDps, false)}
              ${fmtTripletRow("Minion / Companion DPS", st.minionDps, false)}
              ${fmtTripletRow("AoE Pack DPS (8-Mob)", st.aoeDps, false)}
              ${fmtTripletRow("Total EHP", st.ehp, true)}
              ${fmtTripletRow("Life + ES Pool", st.pool, false)}
              ${fmtTripletRow("Phys Max Hit", st.physMaxHit, false)}
              ${fmtTripletRow("Ele Max Hit", st.eleMaxHit, false)}
            </tbody>
          </table>
          <div class="av-res-strip">
            <div class="av-res-box" style="color:var(--fire)"><span>Fire</span>${r.fire}%</div>
            <div class="av-res-box" style="color:var(--cold)"><span>Cold</span>${r.cold}%</div>
            <div class="av-res-box" style="color:var(--light)"><span>Lightning</span>${r.lightning}%</div>
            <div class="av-res-box" style="color:var(--chaos)"><span>Chaos</span>${r.chaos === "CI" ? "CI (Immune)" : `${r.chaos}%`}</div>
          </div>
        </div>

        <!-- 2. Core 1.0 Skills & Supports -->
        <div class="av-panel av-detail-card">
          <div class="av-chart-head">
            <span class="av-section-title">Core PoE 2 1.0 Skills &amp; Supports</span>
            <span style="font-size:10px;color:var(--text-muted)">Click any gem → poe2db.tw</span>
          </div>
          <div class="av-chip-group">
            <div class="av-chip-lbl">Main Active Skills</div>
            <div class="av-chips">${(st.skills.main || []).map((g) => gemChip(g, "main")).join("")}</div>
          </div>
          <div class="av-chip-group">
            <div class="av-chip-lbl">Verified 1.0 Support Gems</div>
            <div class="av-chips">${(st.skills.supports || []).map((g) => gemChip(g, "sup")).join("")}</div>
          </div>
          <div class="av-chip-group">
            <div class="av-chip-lbl">Spirit / Persistent Buffs</div>
            <div class="av-chips">${(st.skills.spirit || []).map((g) => gemChip(g, "spirit")).join("")}</div>
          </div>
          ${st.skills.lineage && st.skills.lineage.length ? `
          <div class="av-chip-group">
            <div class="av-chip-lbl">Lineage Chase Capstones (Lv 95)</div>
            <div class="av-chips">${st.skills.lineage.map((g) => gemChip(g, "lineage")).join("")}</div>
          </div>` : ""}
        </div>

        <!-- 3. Weapon & Gear Checkpoints -->
        <div class="av-panel av-detail-card">
          <div class="av-chart-head">
            <span class="av-section-title">Weapon &amp; Gear Checkpoints</span>
            <span class="av-pill">${esc(arch.weaponFamily)}</span>
          </div>
          <div class="av-gear-row"><b>Weapon Target</b>${esc(st.gear.weapon)}</div>
          <div class="av-gear-row"><b>Armour &amp; Defence Target</b>${esc(st.gear.armour)}</div>
          <div class="av-chip-group">
            <div class="av-chip-lbl">Chase Uniques &amp; Upgrades</div>
            <div class="av-chase-list">
              ${(st.gear.chase || []).map((item) => {
                const owned = Boolean(player?.ownedItemsSet && player.ownedItemsSet.has(item.toLowerCase()));
                const liveP = pricing?.getCachedUniquePrice?.(item, "UNIQUE");
                const bHit = pricing?.lookupBundle?.(item);
                const pEx = (bHit && bHit.exaltedValue > 0) ? bHit.exaltedValue : (liveP && liveP.found ? liveP.avgEx : null);
                const pBadge = owned
                  ? `<span class="av-live-dot">OWNED</span>`
                  : (pEx != null ? `<span class="av-cost-pill" title="Live market average">${esc(fmtExDiv(pEx, true))}</span>` : "");
                return `
                <div class="av-chase-item">
                  <a class="av-chase-name" data-poe2db="${esc(item)}" title="Inspect ${esc(item)} on poe2db.tw${pEx != null ? ` · Avg Cost: ${esc(fmtExDiv(pEx))}` : ""}">${esc(item)} ↗</a>
                  <div style="display:flex;align-items:center;gap:5px">
                    ${pBadge}
                    <button class="av-trade-btn" data-act="trade" data-q="${esc(item)}" title="Search ${esc(item)} on Trade">⚖ Trade</button>
                  </div>
                </div>`;
              }).join("")}
            </div>
          </div>
        </div>

        <!-- 4. Ascendancy & Tactical Wall Tip -->
        <div class="av-panel av-detail-card">
          <div class="av-chart-head">
            <span class="av-section-title">Ascendancy &amp; Stage Strategy</span>
            <span class="av-pill cls">${st.ascendancy.pts} Ascendancy Points</span>
          </div>
          <div class="av-chip-group">
            <div class="av-chip-lbl">Recommended Ascendancy Notables (${esc(arch.ascendancies.join(" / "))})</div>
            <div class="av-chips">
              ${st.ascendancy.notables.length
                ? st.ascendancy.notables.map((n) => gemChip(n, "notable")).join("")
                : `<span style="font-size:11px;color:var(--text-muted)">0 Ascendancy points at Lv 15 — 1st Trial unlocks at Lv 30 (${esc(arch.ascendancies[0])}).</span>`}
            </div>
          </div>
          <div class="av-gear-row"><b>Milestone Checklist</b>${esc(meta.badge)}</div>
          <div class="av-wall-tip">
            <b>⚔ Stage Bottleneck &amp; Tactical Tip (Lv ${lv})</b>
            ${esc(st.wallTip)}
          </div>
        </div>
      </div>`;
  }

  // ---------------- Main Render ----------------

  function render() {
    if (!av.rootEl) return;
    const d = DATA();
    if (!d || !Array.isArray(d.ARCHETYPES) || d.ARCHETYPES.length === 0) {
      av.rootEl.innerHTML = `<div style="padding:20px;color:var(--neg)">Error: window.POE2_ARCHETYPES_DATA failed to load.</div>`;
      return;
    }

    const player = getPlayerSnapshot();
    const buildKey = player ? `${player.buildName}|${player.className}|${player.ascendClassName}|${player.level}|${player.mainSkillName}` : "";

    let xmlSwitched = false;
    if (player) {
      scoreAllArchetypes(player);
      xmlSwitched = Boolean(av.lastBuildName && player.buildName && av.lastBuildName !== player.buildName);
      if (player.buildName) av.lastBuildName = player.buildName;
      if (xmlSwitched) {
        av.userPickedArchetype = false;
        av.userPickedStage = false;
      }
      if (buildKey !== av.lastBuildKey || xmlSwitched) {
        av.lastBuildKey = buildKey;
        if (!av.userPickedArchetype && av.topMatches.length > 0) {
          av.selectedId = av.topMatches[0].id;
        }
        if (!av.userPickedStage) {
          av.selectedLevel = nearestStageLevel(player.level);
        }
      }
    }

    if (!av.selectedId) av.selectedId = d.ARCHETYPES[0].id;
    const primaryArch = getArchetypeById(av.selectedId);
    if (xmlSwitched && primaryArch && !matchesFilters(primaryArch)) {
      av.search = "";
      av.filterClass = "All";
      av.filterDamage = "All";
      av.filterWeapon = "All";
      av.filterDefence = "All";
    }
    // Ensure live poe.ninja price bundle is loaded once for real-time costs
    const pricing = B()?.pricing;
    if (pricing && !pricing.getBundle?.() && !av.priceBundleRequested) {
      av.priceBundleRequested = true;
      pricing.ensureBundle(false).then((b) => {
        if (b && av.rootEl && document.getElementById("view-archetypes")?.classList.contains("active")) {
          render();
        }
      });
    }

    const filtered = d.ARCHETYPES.filter(matchesFilters);
    const costByArch = Object.create(null);
    for (const a of filtered) {
      costByArch[a.id] = computeTransitionCost(a, av.selectedLevel, player);
    }
    if (av.sortMode === "cost") {
      filtered.sort((a, b) => (costByArch[a.id]?.totalEx ?? 1e9) - (costByArch[b.id]?.totalEx ?? 1e9));
    } else if (av.sortMode === "roi") {
      filtered.sort((a, b) => (costByArch[b.id]?.roiScore ?? -1e9) - (costByArch[a.id]?.roiScore ?? -1e9));
    } else if (player) {
      filtered.sort((a, b) => (av.matchScores[b.id]?.score || 0) - (av.matchScores[a.id]?.score || 0));
    }
    const pinnedArchs = av.compareIds.map((id) => getArchetypeById(id)).filter(Boolean);
    const compareMode = pinnedArchs.length >= 2;

    const dmgList = ["All", "Physical", "Bleed", "Poison", "Chaos", "Lightning", "Cold", "Fire", "Tri-Elemental", "Minion", "Thorns"];
    const defList = ["All", "Evasion / Deflect", "Armour / Block", "Pure ES", "Mana / Archmage", "Life / Blood Mage", "Hybrid EV/ES", "Hybrid Arm/ES"];

    const leftScrollPrev = av.rootEl.querySelector(".av-roster-list")?.scrollTop || 0;
    const rightScrollPrev = av.rootEl.querySelector(".av-right")?.scrollTop || 0;

    // Build Roster Cards
    const rosterHtml = filtered.length
      ? filtered.map((a) => {
          const isActive = a.id === primaryArch.id;
          const isCmp = av.compareIds.includes(a.id);
          const mObj = av.matchScores[a.id];
          const topRank = av.topMatches.findIndex((t) => t.id === a.id);
          const dmgCol = DMG_COLORS[a.primaryDamage] || "#d6b271";
          const cEst = costByArch[a.id];
          return `
            <div class="av-arch-card ${isActive ? "active" : ""}" data-select-arch="${esc(a.id)}">
              <div class="av-card-top">
                <div class="av-card-name">${esc(a.name)}</div>
                <div class="av-card-right">
                  ${cEst ? `<span class="av-cost-pill" title="Est. Lv ${av.selectedLevel} Transition Cost: ${esc(fmtExDiv(cEst.totalEx))} + ${esc(fmtGold(cEst.totalGold))} respec">~${esc(fmtExDiv(cEst.totalEx, true))}</span>` : ""}
                  ${topRank >= 0 && mObj ? `<span class="av-match-badge">#${topRank + 1} ${mObj.score}%</span>` : ""}
                  <label class="av-cmp-label" title="Pin up to 3 archetypes for side-by-side comparison">
                    <input type="checkbox" data-cmp-arch="${esc(a.id)}" ${isCmp ? "checked" : ""}/>
                    <span>Cmp</span>
                  </label>
                </div>
              </div>
              <div class="av-card-pills">
                <span class="av-pill cls">${esc(a.className)} · ${esc(a.ascendancies[0])}</span>
                <span class="av-pill dmg" style="color:${dmgCol};border-color:${dmgCol}55;background:${dmgCol}15">${esc(a.primaryDamage)}</span>
                <span class="av-pill">${esc(a.weaponFamily)}</span>
                <span class="av-pill">${esc(a.defenceStyle)}</span>
              </div>
              <div class="av-card-ratings">
                <div class="av-minibar"><span>Clr</span><div class="av-minibar-track"><div class="av-minibar-fill" style="width:${a.ratings.clear * 20}%"></div></div></div>
                <div class="av-minibar"><span>Bos</span><div class="av-minibar-track"><div class="av-minibar-fill" style="width:${a.ratings.boss * 20}%"></div></div></div>
                <div class="av-minibar"><span>Tnk</span><div class="av-minibar-track"><div class="av-minibar-fill" style="width:${a.ratings.tank * 20}%"></div></div></div>
              </div>
            </div>`;
        }).join("")
      : `<div style="padding:18px;text-align:center;color:var(--text-muted);font-size:11.5px">No archetypes match your filters. <button class="av-btn" data-act="reset-filters" style="margin-top:6px">Reset Filters</button></div>`;

    const primaryDmgCol = DMG_COLORS[primaryArch.primaryDamage] || "#d6b271";
    const offLegendHtml = compareMode
      ? pinnedArchs.map((a, i) => `<span class="av-leg-item"><span class="av-leg-swatch" style="background:${COMPARE_COLORS[i]}"></span>${esc(a.name)}</span>`).join("")
      : av.offMetric === "hitdot"
        ? `<span class="av-leg-item"><span class="av-leg-swatch" style="background:#f5d89a"></span>Hit DPS</span><span class="av-leg-item"><span class="av-leg-swatch" style="background:${primaryArch.isMinion ? "#6ee0c8" : "#c676f0"}"></span>${primaryArch.isMinion ? "Minion DPS" : "DoT DPS"}</span>`
        : `<span class="av-leg-item"><span class="av-leg-swatch" style="background:#f5d89a"></span>Target Curve</span><span class="av-leg-item"><span class="av-leg-swatch" style="background:rgba(214,178,113,0.45)"></span>Floor → Ceiling Band</span>${player ? `<span class="av-leg-item" style="color:#f5d89a">★ Your Build</span>` : ""}`;

    const defLegendHtml = compareMode
      ? pinnedArchs.map((a, i) => `<span class="av-leg-item"><span class="av-leg-swatch" style="background:${COMPARE_COLORS[i]}"></span>${esc(a.name)}</span>`).join("")
      : av.defMetric === "maxhit"
        ? `<span class="av-leg-item"><span class="av-leg-swatch" style="background:#e89268"></span>Phys Max Hit</span><span class="av-leg-item"><span class="av-leg-swatch" style="background:#66b8f5"></span>Ele Max Hit</span>`
        : `<span class="av-leg-item"><span class="av-leg-swatch" style="background:#66b8f5"></span>Target Curve</span><span class="av-leg-item"><span class="av-leg-swatch" style="background:rgba(102,184,245,0.45)"></span>Floor → Ceiling Band</span>${player ? `<span class="av-leg-item" style="color:#f5d89a">★ Your Build</span>` : ""}`;

    const playerNearestLv = player ? nearestStageLevel(player.level) : null;

    av.rootEl.innerHTML = `
      <div class="av-shell">
        <!-- LEFT PANEL: 32-Archetype Roster -->
        <aside class="av-left">
          <div class="av-roster-head">
            <span class="av-roster-title">PoE 2 1.0 Archetypes</span>
            <span class="av-count-pill">${filtered.length} / ${d.ARCHETYPES.length}</span>
          </div>

          <button class="av-automatch-btn" data-act="automatch">⚡ Auto-Match My Build</button>

          ${av.topMatches.length ? `
          <div class="av-top-matches" title="Top 3 archetype matches for your live build">
            ${av.topMatches.map((m, idx) => {
              const a = getArchetypeById(m.id);
              return `<button class="av-top-match-chip" data-select-arch="${esc(m.id)}"><b>#${idx + 1} ${m.score}%</b> ${esc(a?.name || "")}</button>`;
            }).join("")}
          </div>` : ""}

          <input id="avSearchInput" class="av-search" type="text" placeholder="Search class, skill, weapon, damage…" value="${esc(av.search)}"/>

          <div class="av-filters-grid">
            <select id="avFilterClass" class="av-select" title="Filter by Class">
              <option value="All">All 10 Classes</option>
              ${d.CLASSES.map((c) => `<option value="${esc(c)}" ${av.filterClass === c ? "selected" : ""}>${esc(c)}</option>`).join("")}
            </select>
            <select id="avFilterDamage" class="av-select" title="Filter by Damage Type">
              ${dmgList.map((dm) => `<option value="${esc(dm)}" ${av.filterDamage === dm ? "selected" : ""}>${dm === "All" ? "All Damage" : esc(dm)}</option>`).join("")}
            </select>
            <select id="avFilterWeapon" class="av-select" title="Filter by Weapon / Style">
              ${WEAPON_GROUPS.map((wg) => `<option value="${esc(wg.key)}" ${av.filterWeapon === wg.key ? "selected" : ""}>${esc(wg.label)}</option>`).join("")}
            </select>
            <select id="avFilterDefence" class="av-select" title="Filter by Defence Style">
              ${defList.map((df) => `<option value="${esc(df)}" ${av.filterDefence === df ? "selected" : ""}>${df === "All" ? "All Defences" : esc(df)}</option>`).join("")}
            </select>
          </div>
          <select id="avSortMode" class="av-select" title="Sort archetypes roster">
            <option value="match" ${av.sortMode === "match" ? "selected" : ""}>Sort: Best Build Match</option>
            <option value="cost" ${av.sortMode === "cost" ? "selected" : ""}>Sort: Lowest Transition Cost</option>
            <option value="roi" ${av.sortMode === "roi" ? "selected" : ""}>Sort: Best Value ROI (Gain / Div)</option>
          </select>

          ${pinnedArchs.length ? `
          <div class="av-compare-strip">
            ${pinnedArchs.map((a, i) => `
              <span class="av-compare-chip">
                <span class="av-compare-dot" style="background:${COMPARE_COLORS[i]}"></span>
                ${esc(a.name.slice(0, 18))}
              </span>`).join("")}
            <button class="av-link-clear" data-act="clear-compare">Clear</button>
          </div>` : ""}

          <div class="av-roster-list">${rosterHtml}</div>
        </aside>

        <!-- RIGHT PANEL: Progression Dashboard -->
        <section class="av-right">
          <!-- Hero Summary -->
          <div class="av-panel av-hero">
            <div class="av-hero-top">
              <div>
                <h2 class="av-hero-title">${esc(primaryArch.name)}</h2>
                <div class="av-hero-sub">
                  <span class="av-pill cls">${esc(primaryArch.className)}</span>
                  ${primaryArch.ascendancies.map((asc) => `<span class="av-pill cls">${esc(asc)}</span>`).join("")}
                  <span class="av-pill dmg" style="color:${primaryDmgCol};border-color:${primaryDmgCol}66;background:${primaryDmgCol}18">${esc(primaryArch.damageTypes.join(" · "))}</span>
                  <span class="av-pill">${esc(primaryArch.weaponFamily)}</span>
                  <span class="av-pill">${esc(primaryArch.defenceStyle)}</span>
                </div>
              </div>
              <div class="av-hero-ratings">
                <div class="av-rating-box"><span>Clear</span>${renderPips(primaryArch.ratings.clear)}</div>
                <div class="av-rating-box"><span>Boss</span>${renderPips(primaryArch.ratings.boss)}</div>
                <div class="av-rating-box"><span>Tank</span>${renderPips(primaryArch.ratings.tank)}</div>
                <div class="av-rating-box"><span>Budget</span>${renderPips(primaryArch.ratings.budget)}</div>
              </div>
            </div>
            <div class="av-hero-desc">${esc(primaryArch.summary)}</div>
            <div class="av-hero-play"><b style="color:var(--gold-bright)">Playstyle:</b> ${esc(primaryArch.playstyle)}</div>
          </div>

          <!-- Live Gap Diagnosis Banner -->
          ${renderGapBanner(primaryArch, player)}

          <!-- Build Transition Cost & Value ROI Calculator -->
          ${renderCostValuePanel(primaryArch, av.selectedLevel, player)}

          <!-- Dual Interactive SVG Progression Charts -->
          <div class="av-charts-grid">
            <div class="av-panel av-chart-card">
              <div class="av-chart-head">
                <span class="av-section-title">Offence Curve (Lv 15 → 95)</span>
                <div style="display:flex;gap:5px;align-items:center;flex-wrap:wrap">
                  <div class="av-pill-group">
                    <button class="av-seg ${av.offMetric === "combined" ? "active" : ""}" data-off-metric="combined">Combined DPS</button>
                    <button class="av-seg ${av.offMetric === "hitdot" ? "active" : ""}" data-off-metric="hitdot">Hit vs DoT</button>
                    <button class="av-seg ${av.offMetric === "aoe" ? "active" : ""}" data-off-metric="aoe">AoE Pack</button>
                  </div>
                  <div class="av-pill-group">
                    <button class="av-seg ${av.offScale === "log" ? "active" : ""}" data-off-scale="log">Log</button>
                    <button class="av-seg ${av.offScale === "linear" ? "active" : ""}" data-off-scale="linear">Lin</button>
                  </div>
                </div>
              </div>
              <div class="av-svg-wrap" id="avOffChartWrap">
                ${buildProgressionSvg("off", primaryArch, pinnedArchs, "off", av.offMetric, av.offScale, player)}
                <div class="av-tooltip hidden"></div>
              </div>
              <div class="av-chart-legend">${offLegendHtml}</div>
            </div>

            <div class="av-panel av-chart-card">
              <div class="av-chart-head">
                <span class="av-section-title">Defence Curve (Lv 15 → 95)</span>
                <div style="display:flex;gap:5px;align-items:center;flex-wrap:wrap">
                  <div class="av-pill-group">
                    <button class="av-seg ${av.defMetric === "ehp" ? "active" : ""}" data-def-metric="ehp">Total EHP</button>
                    <button class="av-seg ${av.defMetric === "pool" ? "active" : ""}" data-def-metric="pool">Life + ES</button>
                    <button class="av-seg ${av.defMetric === "maxhit" ? "active" : ""}" data-def-metric="maxhit">Max Hits</button>
                  </div>
                  <div class="av-pill-group">
                    <button class="av-seg ${av.defScale === "log" ? "active" : ""}" data-def-scale="log">Log</button>
                    <button class="av-seg ${av.defScale === "linear" ? "active" : ""}" data-def-scale="linear">Lin</button>
                  </div>
                </div>
              </div>
              <div class="av-svg-wrap" id="avDefChartWrap">
                ${buildProgressionSvg("def", primaryArch, pinnedArchs, "def", av.defMetric, av.defScale, player)}
                <div class="av-tooltip hidden"></div>
              </div>
              <div class="av-chart-legend">${defLegendHtml}</div>
            </div>
          </div>

          <!-- Compare Table (when 2-3 pinned) -->
          ${renderCompareTable(pinnedArchs, av.selectedLevel, player)}

          <!-- Scrubbable 7-Stage Milestone Timeline -->
          <div class="av-panel av-timeline-bar">
            <div class="av-timeline-head">
              <span class="av-section-title">7-Stage Milestone Timeline — Click to Inspect</span>
              ${player ? `<button class="av-btn gold" data-act="snap-level">◎ Snap to My Level (Lv ${player.level})</button>` : ""}
            </div>
            <div class="av-stages-row">
              ${d.LEVEL_STAGES.map((lv) => {
                const m = d.STAGE_META[String(lv)];
                const isSel = lv === av.selectedLevel;
                const isNear = playerNearestLv === lv;
                return `
                  <button class="av-stage-btn ${isSel ? "active" : ""}" data-stage-lv="${lv}">
                    <div class="av-stage-lv">
                      <span>Lv ${lv}</span>
                      ${isNear ? `<span class="av-stage-you">You</span>` : ""}
                    </div>
                    <div class="av-stage-title" title="${esc(m.title)}">${esc(m.title)}</div>
                    <div class="av-stage-meta">${esc(m.links)} · ${m.ascPts} Asc</div>
                  </button>`;
              }).join("")}
            </div>
          </div>

          <!-- Selected Stage Detail Grid -->
          ${renderStageDetails(primaryArch, av.selectedLevel, player)}
        </section>
      </div>`;

    // Restore scroll positions cleanly
    const rl = av.rootEl.querySelector(".av-roster-list");
    const rr = av.rootEl.querySelector(".av-right");
    if (rl) rl.scrollTop = leftScrollPrev;
    if (rr) rr.scrollTop = rightScrollPrev;

    wireEvents(primaryArch, pinnedArchs);
  }

  function wireEvents(primaryArch, pinnedArchs) {
    const root = av.rootEl;
    if (!root) return;

    // Search input (preserve cursor without full focus loss)
    const searchEl = root.querySelector("#avSearchInput");
    if (searchEl) {
      searchEl.addEventListener("input", (e) => {
        av.search = e.target.value;
        const pos = e.target.selectionStart;
        render();
        const nextInp = av.rootEl.querySelector("#avSearchInput");
        if (nextInp) {
          nextInp.focus();
          nextInp.setSelectionRange(pos, pos);
        }
      });
    }

    // Facet selects & sort
    root.querySelector("#avFilterClass")?.addEventListener("change", (e) => { av.filterClass = e.target.value; render(); });
    root.querySelector("#avFilterDamage")?.addEventListener("change", (e) => { av.filterDamage = e.target.value; render(); });
    root.querySelector("#avFilterWeapon")?.addEventListener("change", (e) => { av.filterWeapon = e.target.value; render(); });
    root.querySelector("#avFilterDefence")?.addEventListener("change", (e) => { av.filterDefence = e.target.value; render(); });
    root.querySelector("#avSortMode")?.addEventListener("change", (e) => { av.sortMode = e.target.value; render(); });

    // Transition Cost & Value interactive controls
    const costKey = `${primaryArch.id}:${av.selectedLevel}`;
    root.querySelector("#avRespecStdSlider")?.addEventListener("change", (e) => {
      av.respecOverrides[costKey] = { ...(av.respecOverrides[costKey] || {}), stdPts: Number(e.target.value) };
      render();
    });
    root.querySelector("#avRespecAttrSlider")?.addEventListener("change", (e) => {
      av.respecOverrides[costKey] = { ...(av.respecOverrides[costKey] || {}), attrPts: Number(e.target.value) };
      render();
    });
    root.querySelector("#avRespecAscChk")?.addEventListener("change", (e) => {
      av.respecOverrides[costKey] = { ...(av.respecOverrides[costKey] || {}), respecAsc: Boolean(e.target.checked) };
      render();
    });
    root.querySelectorAll("input[data-cost-owned]").forEach((chk) => {
      chk.addEventListener("change", () => {
        av.ownedOverrides[`${costKey}|${chk.dataset.costOwned}`] = Boolean(chk.checked);
        render();
      });
    });
    root.querySelectorAll("input[data-cost-ex]").forEach((inp) => {
      inp.addEventListener("change", () => {
        const v = Math.max(0, Number(inp.value) || 0);
        av.customCosts[`${costKey}|${inp.dataset.costEx}`] = v;
        render();
      });
    });

    // Select archetype cards & top-match chips
    root.querySelectorAll("[data-select-arch]").forEach((el) => {
      el.addEventListener("click", (e) => {
        if (e.target.closest(".av-cmp-label")) return;
        av.selectedId = el.dataset.selectArch;
        av.userPickedArchetype = true;
        render();
      });
    });

    // Compare checkboxes (up to 3 pinned)
    root.querySelectorAll("input[data-cmp-arch]").forEach((chk) => {
      chk.addEventListener("change", (e) => {
        e.stopPropagation();
        const id = chk.dataset.cmpArch;
        if (chk.checked) {
          if (!av.compareIds.includes(id)) {
            if (av.compareIds.length >= 3) {
              av.compareIds.shift();
              B()?.showToast?.("Compare limited to 3 archetypes — replaced oldest pin.");
            }
            av.compareIds.push(id);
          }
        } else {
          av.compareIds = av.compareIds.filter((x) => x !== id);
        }
        render();
      });
    });

    // Chart metric & scale toggles
    root.querySelectorAll("[data-off-metric]").forEach((b) => b.addEventListener("click", () => { av.offMetric = b.dataset.offMetric; render(); }));
    root.querySelectorAll("[data-off-scale]").forEach((b) => b.addEventListener("click", () => { av.offScale = b.dataset.offScale; render(); }));
    root.querySelectorAll("[data-def-metric]").forEach((b) => b.addEventListener("click", () => { av.defMetric = b.dataset.defMetric; render(); }));
    root.querySelectorAll("[data-def-scale]").forEach((b) => b.addEventListener("click", () => { av.defScale = b.dataset.defScale; render(); }));

    // Stage timeline scrubber
    root.querySelectorAll("[data-stage-lv]").forEach((b) => {
      b.addEventListener("click", () => {
        av.selectedLevel = Number(b.dataset.stageLv);
        av.userPickedStage = true;
        render();
      });
    });

    // Action buttons
    root.querySelectorAll("[data-act]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const act = btn.dataset.act;
        if (act === "automatch") runAutoMatch(true);
        else if (act === "clear-compare") { av.compareIds = []; render(); }
        else if (act === "reset-filters") {
          av.search = "";
          av.filterClass = "All";
          av.filterDamage = "All";
          av.filterWeapon = "All";
          av.filterDefence = "All";
          render();
        }
        else if (act === "snap-level") {
          const p = getPlayerSnapshot();
          if (p) {
            av.selectedLevel = nearestStageLevel(p.level);
            av.userPickedStage = true;
            render();
          }
        }
        else if (act === "catalog") triggerSelectSlot("Weapon 1", "catalog");
        else if (act === "runes") triggerRunesSearch("Resistance");
        else if (act === "tree") triggerSwitchView("tree");
        else if (act === "trade") triggerTradeSearch(btn.dataset.q || primaryArch.weaponFamily);
        else if (act === "price-check-uniques") priceCheckStageUniques(primaryArch, av.selectedLevel);
        else if (act === "reset-cost-overrides") {
          delete av.respecOverrides[costKey];
          for (const k of Object.keys(av.ownedOverrides)) {
            if (k.startsWith(`${costKey}|`)) delete av.ownedOverrides[k];
          }
          for (const k of Object.keys(av.customCosts)) {
            if (k.startsWith(`${costKey}|`)) delete av.customCosts[k];
          }
          render();
        }
      });
    });

    // Clickable poe2db links (all gems, ascendancy notables, chase items)
    root.querySelectorAll("[data-poe2db]").forEach((el) => {
      el.addEventListener("click", (e) => {
        e.preventDefault();
        openExternalUrl(poe2dbUrl(el.dataset.poe2db));
      });
    });

    // Chart interactive crosshairs & tooltips
    const offWrap = root.querySelector("#avOffChartWrap");
    const defWrap = root.querySelector("#avDefChartWrap");
    if (offWrap) wireChartHover(offWrap, primaryArch, pinnedArchs, "off", av.offMetric);
    if (defWrap) wireChartHover(defWrap, primaryArch, pinnedArchs, "def", av.defMetric);
  }

  function init(rootEl) {
    if (!rootEl) return;
    av.rootEl = rootEl;
    injectStyles();
    av.initialized = true;
    render();
  }

  window.ArchetypesView = {
    init,
    render,
    autoMatch: () => runAutoMatch(true),
    selectArchetype: (id) => {
      av.selectedId = id;
      av.userPickedArchetype = true;
      render();
    },
  };
})();
