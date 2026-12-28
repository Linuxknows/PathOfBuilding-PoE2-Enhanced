// Plan of Exile 2 — Dedicated Full-Featured In-Game Trade Market View
// Authentic dark obsidian & antique-gold Trade2 search with complete category/stat/equipment/
// requirement/buyout filters, dynamic Trade2 sorting, pagination (/api/trade/fetch), and live
// PoB2 DPS/EHP build comparison & 1-click Stash/Equip integration.

(function () {
  // ---------------- Complete PoE 2 Built-In Fallback Categories ----------------
  const FALLBACK_CATEGORIES = [
    {
      label: "Weapons",
      options: [
        { id: "weapon", text: "Any Weapon" },
        { id: "weapon.one", text: "Any One-Handed Weapon" },
        { id: "weapon.onemelee", text: "Any One-Handed Melee Weapon" },
        { id: "weapon.twomelee", text: "Any Two-Handed Melee Weapon" },
        { id: "weapon.bow", text: "Bow" },
        { id: "weapon.crossbow", text: "Crossbow" },
        { id: "weapon.spear", text: "Spear" },
        { id: "weapon.warstaff", text: "Quarterstaff" },
        { id: "weapon.staff", text: "Staff" },
        { id: "weapon.wand", text: "Wand" },
        { id: "weapon.sceptre", text: "Sceptre" },
        { id: "weapon.onemace", text: "One-Handed Mace" },
        { id: "weapon.twomace", text: "Two-Handed Mace" },
        { id: "weapon.oneaxe", text: "One-Handed Axe" },
        { id: "weapon.twoaxe", text: "Two-Handed Axe" },
        { id: "weapon.onesword", text: "One-Handed Sword" },
        { id: "weapon.twosword", text: "Two-Handed Sword" },
        { id: "weapon.dagger", text: "Dagger" },
        { id: "weapon.claw", text: "Claw" },
        { id: "weapon.flail", text: "Flail" },
        { id: "weapon.talisman", text: "Talisman" },
      ],
    },
    {
      label: "Armour & Offhands",
      options: [
        { id: "armour", text: "Any Armour" },
        { id: "armour.helmet", text: "Helmet" },
        { id: "armour.chest", text: "Body Armour" },
        { id: "armour.gloves", text: "Gloves" },
        { id: "armour.boots", text: "Boots" },
        { id: "armour.quiver", text: "Quiver" },
        { id: "armour.shield", text: "Shield" },
        { id: "armour.buckler", text: "Buckler" },
        { id: "armour.focus", text: "Focus" },
      ],
    },
    {
      label: "Accessories",
      options: [
        { id: "accessory", text: "Any Accessory" },
        { id: "accessory.amulet", text: "Amulet" },
        { id: "accessory.ring", text: "Ring" },
        { id: "accessory.belt", text: "Belt" },
        { id: "flask.charm", text: "Charm" },
      ],
    },
    {
      label: "Flasks",
      options: [
        { id: "flask", text: "Any Flask" },
        { id: "flask.life", text: "Life Flask" },
        { id: "flask.mana", text: "Mana Flask" },
      ],
    },
    {
      label: "Jewels & Gems",
      options: [
        { id: "jewel", text: "Any Jewel" },
        { id: "gem", text: "Any Gem" },
        { id: "gem.activegem", text: "Skill Gem" },
        { id: "gem.supportgem", text: "Support Gem" },
        { id: "gem.metagem", text: "Meta Gem" },
      ],
    },
    {
      label: "Waystones & Endgame",
      options: [
        { id: "map.waystone", text: "Waystone" },
        { id: "map.tablet", text: "Tablet" },
        { id: "map.fragment", text: "Map Fragment" },
        { id: "map.barya", text: "Trial Coin (Djinn Barya)" },
        { id: "map.ultimatum", text: "Inscribed Ultimatum" },
        { id: "map.logbook", text: "Expedition Logbook" },
      ],
    },
    {
      label: "Currency, Runes & Socketables",
      options: [
        { id: "currency", text: "Any Currency" },
        { id: "currency.rune", text: "Rune" },
        { id: "currency.soulcore", text: "Soul Core" },
        { id: "currency.idol", text: "Idol" },
        { id: "currency.omen", text: "Omen" },
        { id: "currency.essence", text: "Essence" },
        { id: "currency.catalyst", text: "Catalyst" },
        { id: "currency.distilled", text: "Distilled Emotion" },
      ],
    },
  ];

  // Built-in fallback official PoE 2 Trade2 stats (used if /api/trade/metadata hasn't loaded yet)
  const FALLBACK_STATS = [
    { id: "explicit.stat_3299347043", text: "# to maximum Life", type: "explicit" },
    { id: "explicit.stat_2901986750", text: "#% to all Elemental Resistances", type: "explicit" },
    { id: "explicit.stat_3372524247", text: "#% to Fire Resistance", type: "explicit" },
    { id: "explicit.stat_4220027924", text: "#% to Cold Resistance", type: "explicit" },
    { id: "explicit.stat_1671376347", text: "#% to Lightning Resistance", type: "explicit" },
    { id: "explicit.stat_2923486259", text: "#% to Chaos Resistance", type: "explicit" },
    { id: "explicit.stat_2250533757", text: "#% increased Movement Speed", type: "explicit" },
    { id: "explicit.stat_3981240776", text: "# to Spirit", type: "explicit" },
    { id: "explicit.stat_210067635", text: "#% increased Attack Speed", type: "explicit" },
    { id: "explicit.stat_2891184298", text: "#% increased Cast Speed", type: "explicit" },
    { id: "explicit.stat_587431675", text: "#% increased Critical Hit Chance", type: "explicit" },
    { id: "explicit.stat_3556824919", text: "#% to Critical Damage Bonus", type: "explicit" },
    { id: "explicit.stat_1509134228", text: "#% increased Physical Damage", type: "explicit" },
    { id: "explicit.stat_1940865751", text: "Adds # to # Physical Damage", type: "explicit" },
    { id: "explicit.stat_2422708892", text: "# to Level of all Projectile Skills", type: "explicit" },
    { id: "explicit.stat_9187492", text: "# to Level of all Melee Skills", type: "explicit" },
    { id: "explicit.stat_124131830", text: "# to Level of all Spell Skills", type: "explicit" },
    { id: "explicit.stat_1050105434", text: "# to maximum Mana", type: "explicit" },
    { id: "explicit.stat_4052037485", text: "# to maximum Energy Shield", type: "explicit" },
    { id: "explicit.stat_3917489142", text: "#% increased Rarity of Items found", type: "explicit" },
    { id: "explicit.stat_1379411836", text: "# to all Attributes", type: "explicit" },
    { id: "explicit.stat_4080418644", text: "# to Strength", type: "explicit" },
    { id: "explicit.stat_3261801346", text: "# to Dexterity", type: "explicit" },
    { id: "explicit.stat_328541901", text: "# to Intelligence", type: "explicit" },
  ];

  // Quick Stat Chips definition — dynamically resolved against loaded metadata
  const QUICK_STAT_SPECS = [
    { key: "life", label: "+Max Life", patterns: ["total maximum life", "# to maximum life"], preferPseudo: true, fallbackId: "explicit.stat_3299347043", fallbackText: "# to maximum Life" },
    { key: "eleres", label: "+Ele Res", patterns: ["total elemental resistance", "#% to all elemental resistances"], preferPseudo: true, fallbackId: "explicit.stat_2901986750", fallbackText: "#% to all Elemental Resistances" },
    { key: "chaosres", label: "+Chaos Res", patterns: ["total chaos resistance", "#% to chaos resistance"], preferPseudo: true, fallbackId: "explicit.stat_2923486259", fallbackText: "#% to Chaos Resistance" },
    { key: "ms", label: "+Move Speed", patterns: ["#% increased movement speed"], preferPseudo: false, fallbackId: "explicit.stat_2250533757", fallbackText: "#% increased Movement Speed" },
    { key: "spirit", label: "+Spirit", patterns: ["total spirit", "# to spirit"], preferPseudo: true, fallbackId: "explicit.stat_3981240776", fallbackText: "# to Spirit" },
    { key: "ias", label: "+Attack Speed", patterns: ["#% increased attack speed"], preferPseudo: false, fallbackId: "explicit.stat_210067635", fallbackText: "#% increased Attack Speed" },
    { key: "crit", label: "+Crit Chance", patterns: ["#% increased critical hit chance", "#% to critical hit chance"], preferPseudo: false, fallbackId: "explicit.stat_587431675", fallbackText: "#% increased Critical Hit Chance" },
    { key: "phys", label: "+Phys Dmg", patterns: ["#% increased physical damage"], preferPseudo: false, fallbackId: "explicit.stat_1509134228", fallbackText: "#% increased Physical Damage" },
    { key: "proj", label: "+Proj Lvls", patterns: ["# to level of all projectile skills"], preferPseudo: false, fallbackId: "explicit.stat_2422708892", fallbackText: "# to Level of all Projectile Skills" },
    { key: "melee", label: "+Melee Lvls", patterns: ["# to level of all melee skills"], preferPseudo: false, fallbackId: "explicit.stat_9187492", fallbackText: "# to Level of all Melee Skills" },
    { key: "spell", label: "+Spell Lvls", patterns: ["# to level of all spell skills"], preferPseudo: false, fallbackId: "explicit.stat_124131830", fallbackText: "# to Level of all Spell Skills" },
  ];

  const BASE_SORT_OPTIONS = [
    { value: "price", label: "Price: Low → High" },
    { value: "price_desc", label: "Price: High → Low" },
    { value: "newest", label: "Newest Listed" },
    { value: "dps", label: "Highest Total DPS" },
    { value: "pdps", label: "Highest Phys DPS" },
    { value: "edps", label: "Highest Ele DPS" },
    { value: "ar", label: "Highest Armour" },
    { value: "ev", label: "Highest Evasion" },
    { value: "es", label: "Highest Energy Shield" },
    { value: "block", label: "Highest Block %" },
    { value: "spirit", label: "Highest Spirit" },
    { value: "rune_sockets", label: "Highest Rune Sockets" },
    { value: "ilvl", label: "Highest Item Level" },
  ];

  function defaultFilters() {
    return {
      query: "",
      baseType: "",
      category: "",
      rarity: "",
      ilvlMin: "",
      ilvlMax: "",
      qualityMin: "",
      qualityMax: "",
      // Equipment
      dpsMin: "",
      dpsMax: "",
      pdpsMin: "",
      pdpsMax: "",
      edpsMin: "",
      edpsMax: "",
      apsMin: "",
      apsMax: "",
      critMin: "",
      critMax: "",
      arMin: "",
      arMax: "",
      evMin: "",
      evMax: "",
      esMin: "",
      esMax: "",
      blockMin: "",
      blockMax: "",
      spiritMin: "",
      spiritMax: "",
      runeSocketsMin: "",
      runeSocketsMax: "",
      // Requirements & Misc
      reqLevelMin: "",
      reqLevelMax: "",
      reqStrMax: "",
      reqDexMax: "",
      reqIntMax: "",
      corrupted: "",
      fractured: "",
      mirrored: "",
      identified: "",
      gemLevelMin: "",
      gemLevelMax: "",
      gemSocketsMin: "",
      gemSocketsMax: "",
      // Trade & Buyout
      status: "available",
      minPrice: "",
      maxPrice: "",
      currency: "any",
      indexed: "",
      collapse: true,
      account: "",
      // Stat filters
      statGroupMode: "and",
      statGroupMin: "1",
      statRows: [], // [{ uid, id, text, type, min, max, enabled }]
    };
  }

  const tmState = {
    initialized: false,
    metaLoaded: false,
    metaLoading: false,
    _metaPromise: null,
    _searchSeq: 0,
    _compareEpoch: 0,
    league: "",
    leagues: [],
    rates: null, // { exaltedPerDivine, chaosPerDivine }
    categories: FALLBACK_CATEGORIES,
    statEntries: FALLBACK_STATS.map((s) => ({
      id: s.id,
      text: s.text,
      lower: s.text.toLowerCase(),
      type: normalizeStatType(s.type || s.id),
    })),
    nextStatUid: 1,
    filters: defaultFilters(),
    fitMyLevel: false,
    accordions: {
      search: true,
      stats: true,
      equipment: false,
      requirements: false,
      trade: true,
    },
    sort: "price",
    clientSort: "trade", // "trade" | "dpsPct" | "ehpPct" | "life"
    quickFilter: "",
    loading: false,
    loadingMore: false,
    comparingAll: false,
    compareProgress: "",
    error: "",
    result: null, // { league, queryId, total, tradeUrl, resultIds, listings }
    deltas: {}, // listingId -> { loading, delta, slotName, replacedName, error }
    deltasRev: null,
    acOpen: false,
    acMatches: [],
    acActiveIdx: 0,
  };

  // ---------------- Security & Format Helpers ----------------
  function esc(s) {
    return String(s ?? "").replace(/[&<>"']/g, (c) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
    }[c]));
  }

  function safeHttpsUrl(u) {
    if (typeof u !== "string") return "";
    const s = u.trim();
    if (!s) return "";
    if (s.startsWith("/") && !s.startsWith("//")) return s;
    try {
      const parsed = new URL(s);
      if (parsed.protocol !== "https:") return "";
      return parsed.href;
    } catch (_) {
      return "";
    }
  }

  function numOrNull(v) {
    if (v === null || v === undefined || v === "") return null;
    const n = Number(v);
    return Number.isFinite(n) ? n : null;
  }

  function rangeObj(minV, maxV) {
    const mn = numOrNull(minV);
    const mx = numOrNull(maxV);
    if (mn === null && mx === null) return null;
    const out = {};
    if (mn !== null) out.min = mn;
    if (mx !== null) out.max = mx;
    return out;
  }

  function triBool(v) {
    if (v === "true") return true;
    if (v === "false") return false;
    return null;
  }

  function fmtNum(n) {
    const v = Number(n || 0);
    if (!Number.isFinite(v)) return "0";
    if (Math.abs(v) >= 1000) return Math.round(v).toLocaleString();
    return Number.isInteger(v) ? String(v) : v.toFixed(1);
  }

  function fmtPrice(v) {
    const n = Number(v || 0);
    if (!Number.isFinite(n) || n === 0) return "—";
    if (n >= 1000) return Math.round(n).toLocaleString();
    if (n >= 10) return n.toFixed(1);
    if (n >= 0.1) return n.toFixed(2);
    return n.toFixed(4);
  }

  function fmtTimeAgo(isoStr) {
    if (!isoStr) return "";
    const ts = Date.parse(isoStr);
    if (!Number.isFinite(ts)) return "";
    const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
    if (diffSec < 60) return `${diffSec}s ago`;
    const mins = Math.floor(diffSec / 60);
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    const days = Math.floor(hrs / 24);
    if (days < 30) return `${days}d ago`;
    return `${Math.floor(days / 30)}mo ago`;
  }

  function normalizeStatType(raw) {
    const s = String(raw || "").toLowerCase();
    if (s.includes("pseudo")) return "pseudo";
    if (s.includes("implicit")) return "implicit";
    if (s.includes("enchant")) return "enchant";
    if (s.includes("fractured")) return "fractured";
    if (s.includes("desecrated")) return "desecrated";
    if (s.includes("rune") || s.includes("augment") || s.includes("soul")) return "augment";
    if (s.includes("crafted")) return "crafted";
    if (s.includes("skill")) return "skill";
    return "explicit";
  }

  function statTypeLabel(type) {
    const map = {
      pseudo: "Pseudo",
      explicit: "Explicit",
      implicit: "Implicit",
      enchant: "Enchant",
      augment: "Augment",
      fractured: "Fractured",
      desecrated: "Desecrated",
      crafted: "Crafted",
      skill: "Skill",
    };
    return map[type] || "Explicit";
  }

  function getCharContext() {
    const st = window.StudioBridge?.getState?.();
    const ch = st?.character || {};
    const stats = st?.stats || {};
    return {
      level: Number(ch.level || 0),
      str: Number(stats.str ?? ch.str ?? 9999),
      dex: Number(stats.dex ?? ch.dex ?? 9999),
      int: Number(stats.int ?? ch.int ?? 9999),
      weaponSet: Number(ch.weaponSet || 1),
      buildState: st,
    };
  }

  // ---------------- Slot / Base -> Trade2 Category Auto-Mapper ----------------
  function detectCategoryForItem(item, slotName) {
    const slot = String(slotName || item?.equippedIn || "").replace(/ Swap$/i, "").toLowerCase();

    // Check non-weapon slots first so unique titles/bases cannot misclassify armour or accessories
    if (slot.includes("helmet")) return "armour.helmet";
    if (slot.includes("body")) return "armour.chest";
    if (slot.includes("gloves")) return "armour.gloves";
    if (slot.includes("boots")) return "armour.boots";
    if (slot.includes("amulet")) return "accessory.amulet";
    if (slot.includes("ring")) return "accessory.ring";
    if (slot.includes("belt")) return "accessory.belt";
    if (slot.includes("flask 1")) return "flask.life";
    if (slot.includes("flask 2")) return "flask.mana";
    if (slot.includes("flask")) return "flask";
    if (slot.includes("charm")) return "flask.charm";

    const blob = `${item?.type || ""} ${item?.subType || ""} ${item?.typeLabel || ""} ${item?.baseName || ""} ${item?.itemClass || ""}`.toLowerCase();

    if (blob.includes("crossbow")) return "weapon.crossbow";
    if (blob.includes("bow")) return "weapon.bow";
    if (blob.includes("spear")) return "weapon.spear";
    if (blob.includes("quarterstaff") || blob.includes("warstaff")) return "weapon.warstaff";
    if (blob.includes("staff")) return "weapon.staff";
    if (blob.includes("wand")) return "weapon.wand";
    if (blob.includes("sceptre") || blob.includes("scepter")) return "weapon.sceptre";
    if (blob.includes("flail")) return "weapon.flail";
    if (blob.includes("talisman")) return "weapon.talisman";
    if (blob.includes("dagger")) return "weapon.dagger";
    if (blob.includes("claw")) return "weapon.claw";
    if (blob.includes("two handed mace") || blob.includes("two hand mace") || blob.includes("greatclub") || blob.includes("maul")) return "weapon.twomace";
    if (blob.includes("mace") || blob.includes("hammer") || blob.includes("club")) return "weapon.onemace";
    if (blob.includes("two handed axe") || blob.includes("two hand axe") || blob.includes("greataxe")) return "weapon.twoaxe";
    if (blob.includes("axe")) return "weapon.oneaxe";
    if (blob.includes("two handed sword") || blob.includes("two hand sword") || blob.includes("greatsword")) return "weapon.twosword";
    if (blob.includes("sword") || blob.includes("blade")) return "weapon.onesword";
    if (blob.includes("quiver")) return "armour.quiver";
    if (blob.includes("buckler")) return "armour.buckler";
    if (blob.includes("focus")) return "armour.focus";
    if (blob.includes("shield")) return "armour.shield";

    if (slot.includes("weapon 1")) return "weapon";
    if (slot.includes("weapon 2")) return "armour.shield";
    return "";
  }

  function isEquipmentCategory(cat) {
    return typeof cat === "string" && (cat.startsWith("weapon") || cat.startsWith("armour"));
  }

  // ---------------- Metadata & Rates Sync ----------------
  function categoryGroupLabel(id) {
    const s = String(id || "").toLowerCase();
    if (s === "weapon" || s.startsWith("weapon.")) return "Weapons";
    if (s === "armour" || s.startsWith("armour.")) return "Armour & Offhands";
    if (s === "accessory" || s.startsWith("accessory.") || s === "flask.charm") return "Accessories & Charms";
    if (s === "flask" || s.startsWith("flask.")) return "Flasks";
    if (s === "jewel" || s.startsWith("jewel.")) return "Jewels";
    if (s === "gem" || s.startsWith("gem.")) return "Gems";
    if (s === "map" || s.startsWith("map.") || s.startsWith("waystone") || s.startsWith("sanctum") || s.startsWith("ultimatum")) return "Waystones & Endgame";
    if (s === "currency" || s.startsWith("currency.")) return "Currency, Runes & Socketables";
    return "Other";
  }

  function normalizeCategories(raw) {
    if (!Array.isArray(raw) || !raw.length) return FALLBACK_CATEGORIES;
    // Grouped format: [{ label, options: [{ id, text }] }]
    if (raw[0] && Array.isArray(raw[0].options)) {
      const cleaned = raw
        .map((g) => ({
          label: String(g.label || g.name || "Category"),
          options: (g.options || [])
            .filter((o) => o && o.id)
            .map((o) => ({ id: String(o.id), text: String(o.text || o.label || o.id) })),
        }))
        .filter((g) => g.options.length > 0);
      return cleaned.length ? cleaned : FALLBACK_CATEGORIES;
    }
    // Flat format from /api/trade/metadata: [{ id, text }]
    const groups = new Map();
    for (const item of raw) {
      if (!item) continue;
      const cid = String(item.id || "").trim();
      if (!cid) continue; // skip empty "Any" since select already has Any Category
      const gName = String(item.group || item.category || categoryGroupLabel(cid));
      if (!groups.has(gName)) groups.set(gName, []);
      groups.get(gName).push({ id: cid, text: String(item.text || item.label || cid) });
    }
    const out = Array.from(groups.entries()).map(([label, options]) => ({ label, options }));
    return out.length ? out : FALLBACK_CATEGORIES;
  }

  function normalizeStats(raw) {
    if (!Array.isArray(raw) || !raw.length) return null;
    const out = [];
    const seen = new Set();
    for (const block of raw) {
      if (!block) continue;
      if (Array.isArray(block.entries)) {
        const blockType = normalizeStatType(block.id || block.label);
        for (const e of block.entries) {
          if (!e || !e.id || !e.text) continue;
          const id = String(e.id);
          if (seen.has(id)) continue;
          seen.add(id);
          const text = String(e.text);
          out.push({
            id,
            text,
            lower: text.toLowerCase(),
            type: normalizeStatType(e.type || id || blockType),
          });
        }
      } else if (block.id && block.text) {
        const id = String(block.id);
        if (seen.has(id)) continue;
        seen.add(id);
        const text = String(block.text);
        out.push({
          id,
          text,
          lower: text.toLowerCase(),
          type: normalizeStatType(block.type || block.group || id),
        });
      }
    }
    return out.length ? out : null;
  }

  function resolveQuickStat(spec) {
    const entries = tmState.statEntries || [];
    const typeRank = (t) => {
      if (spec.preferPseudo && t === "pseudo") return 0;
      if (t === "explicit") return 1;
      if (t === "pseudo") return 2;
      return 3;
    };
    for (const pat of spec.patterns) {
      let bestExact = null;
      let bestExactRank = Infinity;
      for (const e of entries) {
        if (e.lower === pat || e.lower === `+${pat}`) {
          const r = typeRank(e.type);
          if (!bestExact || r < bestExactRank) {
            bestExact = e;
            bestExactRank = r;
            if (r === 0) break;
          }
        }
      }
      if (bestExact) return bestExact;

      let bestSub = null;
      let bestSubRank = Infinity;
      for (const e of entries) {
        if (e.lower.includes(pat)) {
          const r = typeRank(e.type);
          if (
            !bestSub ||
            r < bestSubRank ||
            (r === bestSubRank && e.text.length < bestSub.text.length)
          ) {
            bestSub = e;
            bestSubRank = r;
          }
        }
      }
      if (bestSub) return bestSub;
    }
    return { id: spec.fallbackId, text: spec.fallbackText, type: normalizeStatType(spec.fallbackId) };
  }

  function loadMetadataAndRates() {
    if (tmState._metaPromise) return tmState._metaPromise;
    tmState.metaLoading = true;
    const p = (async () => {
      try {
        const [metaRes, ecoRes] = await Promise.allSettled([
          fetch("/api/trade/metadata").then((r) => (r.ok ? r.json() : null)),
          fetch(`/api/economy/overview?category=Currency&league=${encodeURIComponent(tmState.league || "")}`).then((r) => (r.ok ? r.json() : null)),
        ]);

        let leagues = [];
        if (metaRes.status === "fulfilled" && metaRes.value && metaRes.value.ok && metaRes.value.result) {
          const m = metaRes.value.result;
          if (Array.isArray(m.leagues) && m.leagues.length) {
            leagues = m.leagues.map((l) => ({ id: String(l.id || l.name), name: String(l.name || l.text || l.id) }));
          }
          if (m.categories) {
            tmState.categories = normalizeCategories(m.categories);
          }
          const parsedStats = normalizeStats(m.stats);
          if (parsedStats && parsedStats.length) {
            tmState.statEntries = parsedStats;
          }
          tmState.metaLoaded = true;
        }

        if (ecoRes.status === "fulfilled" && ecoRes.value && ecoRes.value.ok && ecoRes.value.result) {
          const eco = ecoRes.value.result;
          tmState.rates = eco.rates || null;
          if (!leagues.length && Array.isArray(eco.leagues) && eco.leagues.length) {
            leagues = eco.leagues.map((l) => ({ id: String(l.id || l.name), name: String(l.name || l.id) }));
          }
          if (!tmState.league && eco.league) {
            tmState.league = eco.league;
          }
        }

        if (!leagues.length) {
          try {
            const lr = await fetch("/api/economy/leagues");
            const lj = await lr.json();
            if (lj.ok && Array.isArray(lj.result) && lj.result.length) {
              leagues = lj.result.map((l) => ({ id: String(l.id || l.name), name: String(l.name || l.id) }));
            }
          } catch (_) {}
        }

        if (!leagues.length) {
          leagues = [{ id: "Standard", name: "Standard" }];
        }

        tmState.leagues = leagues;
        if (!tmState.league || !leagues.some((l) => l.id === tmState.league)) {
          tmState.league = leagues[0].id;
        }

        populateLeagueSelect();
        populateCategorySelect();
        renderRateBadge();
        updateMetaStatCount();
        updateExternalLink();
      } finally {
        tmState.metaLoading = false;
        tmState._metaPromise = null;
      }
    })();
    tmState._metaPromise = p;
    return p;
  }

  function populateLeagueSelect() {
    const sel = document.getElementById("tmLeagueSelect");
    if (!sel) return;
    sel.innerHTML = (tmState.leagues || []).map((l) =>
      `<option value="${esc(l.id)}" ${l.id === tmState.league ? "selected" : ""}>${esc(l.name)}</option>`
    ).join("");
  }

  function populateCategorySelect() {
    const sel = document.getElementById("tmCategorySel");
    if (!sel) return;
    const cur = tmState.filters.category || "";
    const parts = [`<option value="">Any Category</option>`];
    for (const grp of tmState.categories || FALLBACK_CATEGORIES) {
      parts.push(`<optgroup label="${esc(grp.label)}">`);
      for (const opt of grp.options) {
        parts.push(`<option value="${esc(opt.id)}" ${opt.id === cur ? "selected" : ""}>${esc(opt.text)}</option>`);
      }
      parts.push(`</optgroup>`);
    }
    sel.innerHTML = parts.join("");
    sel.value = cur;
  }

  function renderRateBadge() {
    const badge = document.getElementById("tmRateBadge");
    if (!badge) return;
    const ecoRatesObj = window.PoB2EconomyView?.getRates?.();
    const ecoRates = (ecoRatesObj && (!tmState.league || ecoRatesObj.league === tmState.league)) ? ecoRatesObj.rates : null;
    const rates = tmState.rates || ecoRates;
    if (rates && Number(rates.exaltedPerDivine) > 0) {
      const exStr = fmtPrice(rates.exaltedPerDivine);
      const chStr = Number(rates.chaosPerDivine) > 0 ? ` · ${fmtPrice(rates.chaosPerDivine)} C` : "";
      badge.innerHTML = `<span class="tm-rate-dot"></span> 1 Div = <b>${esc(exStr)} Ex</b>${esc(chStr)}`;
      badge.classList.remove("hidden");
    } else {
      badge.classList.add("hidden");
    }
  }

  function updateMetaStatCount() {
    const el = document.getElementById("tmStatPoolBadge");
    if (!el) return;
    const n = (tmState.statEntries || []).length;
    el.textContent = `${n.toLocaleString()} stats`;
  }

  function updateMyLevelPill() {
    const btn = document.getElementById("btnTmFitLevel");
    if (!btn) return;
    const { level } = getCharContext();
    if (tmState.fitMyLevel && level > 0) {
      tmState.filters.reqLevelMax = String(level);
      const inp = document.getElementById("tmReqLvlMax");
      if (inp) inp.value = String(level);
      updateSearchBtnBadge();
    }
    const lbl = level > 0 ? `≤ My Level (Lv ${level})` : `≤ My Level`;
    btn.textContent = lbl;
    btn.classList.toggle("active", !!tmState.fitMyLevel);
  }

  function updateExternalLink() {
    const link = document.getElementById("btnTmExternal");
    if (!link) return;
    const sameLeague = tmState.result && tmState.result.league === tmState.league;
    const url = (sameLeague && safeHttpsUrl(tmState.result.tradeUrl))
      || `https://www.pathofexile.com/trade2/search/poe2/${encodeURIComponent(tmState.league || "Standard")}`;
    link.setAttribute("data-url", url);
  }

  function countActiveFilters() {
    const f = tmState.filters;
    let c = 0;
    const checkKeys = [
      "query", "category", "rarity", "ilvlMin", "ilvlMax", "qualityMin", "qualityMax",
      "dpsMin", "dpsMax", "pdpsMin", "pdpsMax", "edpsMin", "edpsMax", "apsMin", "apsMax", "critMin", "critMax",
      "arMin", "arMax", "evMin", "evMax", "esMin", "esMax", "blockMin", "blockMax", "spiritMin", "spiritMax",
      "runeSocketsMin", "runeSocketsMax", "reqLevelMin", "reqLevelMax", "reqStrMax", "reqDexMax", "reqIntMax",
      "corrupted", "fractured", "mirrored", "identified", "gemLevelMin", "gemLevelMax", "gemSocketsMin", "gemSocketsMax",
      "minPrice", "maxPrice", "indexed", "account",
    ];
    for (const k of checkKeys) {
      if (String(f[k] ?? "").trim() !== "") c++;
    }
    if (f.currency && f.currency !== "any") c++;
    if (f.status && f.status !== "available") c++;
    c += (f.statRows || []).filter((r) => r.enabled).length;
    return c;
  }

  function updateSearchBtnBadge() {
    const badge = document.getElementById("tmActiveFilterCount");
    if (!badge) return;
    const n = countActiveFilters();
    if (n > 0) {
      badge.textContent = `${n}`;
      badge.classList.remove("hidden");
    } else {
      badge.classList.add("hidden");
    }
  }

  // ---------------- Shell & DOM Construction ----------------
  function buildShell() {
    const root = document.getElementById("tradeViewRoot");
    if (!root || tmState.initialized) return;
    tmState.initialized = true;

    root.innerHTML = `
      <div class="trade-shell">
        <!-- Top Header Bar -->
        <div class="trade-topbar">
          <div class="trade-tb-left">
            <div class="trade-h1">Live PoE 2 Trade Market</div>
            <select id="tmLeagueSelect" class="poe-select sm" title="Active Path of Exile 2 Trade League"></select>
            <button id="tmRateBadge" class="tm-rate-badge hidden" type="button" title="Live Divine/Exalted rate from poe.ninja — click to open Economy tab"></button>
          </div>
          <div class="trade-tb-actions">
            <button id="btnTmEquippedSlot" class="poe-btn gold sm" type="button" title="Auto-map your active Weapon Set I/II equipped slot to its exact PoE 2 Trade2 category &amp; search upgrades">⚔ Search My Equipped Slot</button>
            <button id="btnTmFitLevel" class="poe-btn sm tm-lvl-pill" type="button" title="Cap Required Level to your character's current level">≤ My Level</button>
            <button id="btnTmReset" class="poe-btn sm" type="button" title="Reset all trade filters">Reset All</button>
            <button id="btnTmExternal" class="poe-btn sm" type="button" data-url="https://www.pathofexile.com/trade2" title="Open current search on official pathofexile.com/trade2">Open on pathofexile.com ↗</button>
          </div>
        </div>

        <!-- Main Workspace: Left Filter Sidebar (340px) + Right Full-Width Results Stage -->
        <div class="trade-body">
          <aside class="trade-sidebar">
            <form id="tmFilterForm" class="trade-filter-scroll" autocomplete="off">

              <!-- 1. Search & Type Filters -->
              <div class="trade-filter-acc open" data-acc="search">
                <button type="button" class="tfa-head" data-acc-toggle="search">
                  <span>Search &amp; Type Filters</span>
                  <span class="tfa-chev">▾</span>
                </button>
                <div class="tfa-body">
                  <div class="tf-field">
                    <label class="tf-lbl" for="tmQueryInput">Item Name / Unique / Base</label>
                    <input id="tmQueryInput" class="poe-input" type="text" placeholder="e.g. Plaguefinger, Death's Harp, Twin Bow…" />
                  </div>
                  <div class="tf-field">
                    <label class="tf-lbl" for="tmCategorySel">Item Category</label>
                    <select id="tmCategorySel" class="poe-select"></select>
                  </div>
                  <div class="tf-field">
                    <label class="tf-lbl" for="tmRaritySel">Rarity</label>
                    <select id="tmRaritySel" class="poe-select">
                      <option value="">Any</option>
                      <option value="unique">Unique</option>
                      <option value="rare">Rare</option>
                      <option value="magic">Magic</option>
                      <option value="normal">Normal</option>
                      <option value="nonunique">Non-Unique</option>
                    </select>
                  </div>
                  <div class="tf-grid-2">
                    <div class="tf-range">
                      <span class="tf-lbl">Item Level</span>
                      <div class="tf-pair">
                        <input id="tmIlvlMin" class="poe-input sm" type="number" min="0" max="100" placeholder="Min" />
                        <input id="tmIlvlMax" class="poe-input sm" type="number" min="0" max="100" placeholder="Max" />
                      </div>
                    </div>
                    <div class="tf-range">
                      <span class="tf-lbl">Quality %</span>
                      <div class="tf-pair">
                        <input id="tmQualMin" class="poe-input sm" type="number" min="0" max="30" placeholder="Min" />
                        <input id="tmQualMax" class="poe-input sm" type="number" min="0" max="30" placeholder="Max" />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <!-- 2. Stat / Mod Filters -->
              <div class="trade-filter-acc open" data-acc="stats">
                <button type="button" class="tfa-head" data-acc-toggle="stats">
                  <span>Stat / Mod Filters <span id="tmStatPoolBadge" class="tfa-meta"></span></span>
                  <span class="tfa-chev">▾</span>
                </button>
                <div class="tfa-body">
                  <div class="tf-stat-group-row">
                    <select id="tmStatModeSel" class="poe-select sm">
                      <option value="and">Match All (AND)</option>
                      <option value="count">Count (Min N)</option>
                    </select>
                    <input id="tmStatCountMin" class="poe-input sm hidden" type="number" min="1" max="20" value="1" title="Minimum matching stats required" />
                  </div>

                  <!-- Active Stat Filter Rows -->
                  <div id="tmStatRows" class="tm-stat-rows"></div>

                  <!-- Searchable Autocomplete Add Stat Filter -->
                  <div class="trade-stat-ac" id="tmStatAcWrap">
                    <input id="tmStatSearchInput" class="poe-input sm" type="text" placeholder="+ Add Stat Filter (search ~9,000 PoE 2 mods)…" />
                    <div id="tmStatAcMenu" class="trade-stat-ac-menu hidden"></div>
                  </div>

                  <!-- 1-Click Quick Stat Chips -->
                  <div class="tm-quick-chips" id="tmQuickChips">
                    ${QUICK_STAT_SPECS.map((sp) =>
                      `<button type="button" class="tm-qchip" data-qstat="${esc(sp.key)}">${esc(sp.label)}</button>`
                    ).join("")}
                  </div>
                </div>
              </div>

              <!-- 3. Equipment Filters -->
              <div class="trade-filter-acc" data-acc="equipment">
                <button type="button" class="tfa-head" data-acc-toggle="equipment">
                  <span>Equipment Filters</span>
                  <span class="tfa-chev">▸</span>
                </button>
                <div class="tfa-body">
                  <div class="tf-subhead">Weapon</div>
                  <div class="tf-range-list">
                    ${renderRangeRow("Total DPS", "tmDpsMin", "tmDpsMax")}
                    ${renderRangeRow("Phys DPS", "tmPdpsMin", "tmPdpsMax")}
                    ${renderRangeRow("Ele DPS", "tmEdpsMin", "tmEdpsMax")}
                    ${renderRangeRow("Attacks / Sec", "tmApsMin", "tmApsMax", "0.01")}
                    ${renderRangeRow("Crit Chance %", "tmCritMin", "tmCritMax", "0.1")}
                  </div>
                  <div class="tf-subhead">Armour &amp; Offhand</div>
                  <div class="tf-range-list">
                    ${renderRangeRow("Armour", "tmArMin", "tmArMax")}
                    ${renderRangeRow("Evasion", "tmEvMin", "tmEvMax")}
                    ${renderRangeRow("Energy Shield", "tmEsMin", "tmEsMax")}
                    ${renderRangeRow("Block %", "tmBlockMin", "tmBlockMax")}
                    ${renderRangeRow("Spirit", "tmSpiritMin", "tmSpiritMax")}
                    ${renderRangeRow("Rune Sockets", "tmRuneSockMin", "tmRuneSockMax")}
                  </div>
                </div>
              </div>

              <!-- 4. Requirements & Misc -->
              <div class="trade-filter-acc" data-acc="requirements">
                <button type="button" class="tfa-head" data-acc-toggle="requirements">
                  <span>Requirements &amp; Misc</span>
                  <span class="tfa-chev">▸</span>
                </button>
                <div class="tfa-body">
                  <div class="tf-range-list">
                    ${renderRangeRow("Req Level", "tmReqLvlMin", "tmReqLvlMax")}
                  </div>
                  <div class="tf-grid-3">
                    <div class="tf-mini">
                      <span class="tf-lbl">Max STR</span>
                      <input id="tmReqStrMax" class="poe-input sm" type="number" min="0" placeholder="Max" />
                    </div>
                    <div class="tf-mini">
                      <span class="tf-lbl">Max DEX</span>
                      <input id="tmReqDexMax" class="poe-input sm" type="number" min="0" placeholder="Max" />
                    </div>
                    <div class="tf-mini">
                      <span class="tf-lbl">Max INT</span>
                      <input id="tmReqIntMax" class="poe-input sm" type="number" min="0" placeholder="Max" />
                    </div>
                  </div>
                  <div class="tf-grid-2">
                    <div class="tf-mini">
                      <span class="tf-lbl">Corrupted</span>
                      <select id="tmCorruptedSel" class="poe-select sm">
                        <option value="">Any</option>
                        <option value="true">Yes</option>
                        <option value="false">No</option>
                      </select>
                    </div>
                    <div class="tf-mini">
                      <span class="tf-lbl">Fractured</span>
                      <select id="tmFracturedSel" class="poe-select sm">
                        <option value="">Any</option>
                        <option value="true">Yes</option>
                        <option value="false">No</option>
                      </select>
                    </div>
                    <div class="tf-mini">
                      <span class="tf-lbl">Mirrored</span>
                      <select id="tmMirroredSel" class="poe-select sm">
                        <option value="">Any</option>
                        <option value="false">No</option>
                      </select>
                    </div>
                    <div class="tf-mini">
                      <span class="tf-lbl">Identified</span>
                      <select id="tmIdentifiedSel" class="poe-select sm">
                        <option value="">Any</option>
                        <option value="true">Yes</option>
                      </select>
                    </div>
                  </div>
                  <div class="tf-range-list">
                    ${renderRangeRow("Gem Level", "tmGemLvlMin", "tmGemLvlMax")}
                    ${renderRangeRow("Gem Sockets", "tmGemSockMin", "tmGemSockMax")}
                  </div>
                </div>
              </div>

              <!-- 5. Trade & Buyout Filters -->
              <div class="trade-filter-acc open" data-acc="trade">
                <button type="button" class="tfa-head" data-acc-toggle="trade">
                  <span>Trade &amp; Buyout Filters</span>
                  <span class="tfa-chev">▾</span>
                </button>
                <div class="tfa-body">
                  <div class="tf-field">
                    <label class="tf-lbl" for="tmStatusSel">Buyout Status</label>
                    <select id="tmStatusSel" class="poe-select sm">
                      <option value="available">Instant Buyout + In Person (Available)</option>
                      <option value="securable">Instant Buyout Only</option>
                      <option value="onlineleague">Online In-League</option>
                      <option value="online">Online</option>
                      <option value="any">Any</option>
                    </select>
                  </div>
                  <div class="tf-field">
                    <label class="tf-lbl">Price &amp; Currency</label>
                    <div class="tf-price-row">
                      <input id="tmMinPrice" class="poe-input sm" type="number" step="any" min="0" placeholder="Min" />
                      <input id="tmMaxPrice" class="poe-input sm" type="number" step="any" min="0" placeholder="Max" />
                      <select id="tmCurrencySel" class="poe-select sm">
                        <option value="any">Any</option>
                        <option value="exalted_divine">Exalted / Divine</option>
                        <option value="exalted">Exalted</option>
                        <option value="divine">Divine</option>
                        <option value="chaos">Chaos</option>
                        <option value="alch">Alchemy</option>
                        <option value="regal">Regal</option>
                        <option value="vaal">Vaal</option>
                        <option value="mirror">Mirror</option>
                      </select>
                    </div>
                  </div>
                  <div class="tf-field">
                    <label class="tf-lbl" for="tmIndexedSel">Listed Within</label>
                    <select id="tmIndexedSel" class="poe-select sm">
                      <option value="">Any Time</option>
                      <option value="1hour">1 Hour</option>
                      <option value="3hours">3 Hours</option>
                      <option value="12hours">12 Hours</option>
                      <option value="1day">1 Day</option>
                      <option value="3days">3 Days</option>
                      <option value="1week">1 Week</option>
                    </select>
                  </div>
                  <div class="tf-field">
                    <label class="poe-check sm">
                      <input type="checkbox" id="tmCollapseChk" checked />
                      <span>Collapse Listings by Seller</span>
                    </label>
                  </div>
                  <div class="tf-field">
                    <label class="tf-lbl" for="tmAccountInput">Seller Account (Optional)</label>
                    <input id="tmAccountInput" class="poe-input sm" type="text" placeholder="Account name…" />
                  </div>
                </div>
              </div>

            </form>

            <!-- Sticky Bottom CTA -->
            <div class="trade-sidebar-foot">
              <button id="btnTmSearch" class="poe-btn gold trade-cta-btn" type="button">
                ⚔ Search Trade Market
                <span id="tmActiveFilterCount" class="tm-filter-cnt hidden">0</span>
              </button>
            </div>
          </aside>

          <!-- Right Full-Width Live Results Stage -->
          <section class="trade-results-stage">
            <!-- Sort & Upgrade Compare Toolbar -->
            <div class="trade-sort-bar">
              <div class="tsb-group">
                <label class="ctrl-label" for="tmSortSel">Sort</label>
                <select id="tmSortSel" class="poe-select sm tm-sort-sel"></select>
              </div>
              <div class="tsb-pills" id="tmClientSortPills" title="Sort loaded listings by real PoB2 build upgrade impact">
                <button type="button" class="tm-sort-pill active" data-csort="trade">Trade Order</button>
                <button type="button" class="tm-sort-pill" data-csort="dpsPct">Best DPS %</button>
                <button type="button" class="tm-sort-pill" data-csort="ehpPct">Best EHP %</button>
                <button type="button" class="tm-sort-pill" data-csort="life">Best Life</button>
              </div>
              <button id="btnTmCompareAll" class="poe-btn gold sm" type="button" title="Run live PoB2 preview_delta on all visible trade listings">⚡ Compare All Visible</button>
              <input id="tmQuickFilter" class="poe-input sm tm-quick-filter" type="text" placeholder="Filter loaded listings…" />
            </div>

            <div class="trade-results-meta" id="tmResultsMeta">
              Configure your filters or click <b>Search My Equipped Slot</b> to browse live Path of Exile 2 Trade listings, compare real PoB2 DPS/EHP upgrades, equip instantly, or copy whispers.
            </div>

            <div class="trade-results-list" id="tmResultsList"></div>
          </section>
        </div>
      </div>
    `;

    wireEvents();
    populateCategorySelect();
    renderSortSelect();
    renderStatRows();
    updateMyLevelPill();
    updateSearchBtnBadge();
  }

  function renderRangeRow(label, minId, maxId, step = "any") {
    return `
      <div class="tf-range-row">
        <span class="tf-rlbl">${esc(label)}</span>
        <input id="${minId}" class="poe-input sm" type="number" step="${step}" min="0" placeholder="Min" />
        <input id="${maxId}" class="poe-input sm" type="number" step="${step}" min="0" placeholder="Max" />
      </div>
    `;
  }

  // ---------------- Event Wiring ----------------
  const INPUT_BINDINGS = [
    ["tmQueryInput", "query"],
    ["tmCategorySel", "category"],
    ["tmRaritySel", "rarity"],
    ["tmIlvlMin", "ilvlMin"],
    ["tmIlvlMax", "ilvlMax"],
    ["tmQualMin", "qualityMin"],
    ["tmQualMax", "qualityMax"],
    ["tmDpsMin", "dpsMin"],
    ["tmDpsMax", "dpsMax"],
    ["tmPdpsMin", "pdpsMin"],
    ["tmPdpsMax", "pdpsMax"],
    ["tmEdpsMin", "edpsMin"],
    ["tmEdpsMax", "edpsMax"],
    ["tmApsMin", "apsMin"],
    ["tmApsMax", "apsMax"],
    ["tmCritMin", "critMin"],
    ["tmCritMax", "critMax"],
    ["tmArMin", "arMin"],
    ["tmArMax", "arMax"],
    ["tmEvMin", "evMin"],
    ["tmEvMax", "evMax"],
    ["tmEsMin", "esMin"],
    ["tmEsMax", "esMax"],
    ["tmBlockMin", "blockMin"],
    ["tmBlockMax", "blockMax"],
    ["tmSpiritMin", "spiritMin"],
    ["tmSpiritMax", "spiritMax"],
    ["tmRuneSockMin", "runeSocketsMin"],
    ["tmRuneSockMax", "runeSocketsMax"],
    ["tmReqLvlMin", "reqLevelMin"],
    ["tmReqLvlMax", "reqLevelMax"],
    ["tmReqStrMax", "reqStrMax"],
    ["tmReqDexMax", "reqDexMax"],
    ["tmReqIntMax", "reqIntMax"],
    ["tmCorruptedSel", "corrupted"],
    ["tmFracturedSel", "fractured"],
    ["tmMirroredSel", "mirrored"],
    ["tmIdentifiedSel", "identified"],
    ["tmGemLvlMin", "gemLevelMin"],
    ["tmGemLvlMax", "gemLevelMax"],
    ["tmGemSockMin", "gemSocketsMin"],
    ["tmGemSockMax", "gemSocketsMax"],
    ["tmStatusSel", "status"],
    ["tmMinPrice", "minPrice"],
    ["tmMaxPrice", "maxPrice"],
    ["tmCurrencySel", "currency"],
    ["tmIndexedSel", "indexed"],
    ["tmAccountInput", "account"],
  ];

  function syncFiltersToDom() {
    for (const [elId, key] of INPUT_BINDINGS) {
      const el = document.getElementById(elId);
      if (el) el.value = tmState.filters[key] ?? "";
    }
    const colChk = document.getElementById("tmCollapseChk");
    if (colChk) colChk.checked = !!tmState.filters.collapse;
    const modeSel = document.getElementById("tmStatModeSel");
    if (modeSel) modeSel.value = tmState.filters.statGroupMode || "and";
    const cntMin = document.getElementById("tmStatCountMin");
    if (cntMin) {
      cntMin.value = tmState.filters.statGroupMin || "1";
      cntMin.classList.toggle("hidden", tmState.filters.statGroupMode !== "count");
    }
    updateSearchBtnBadge();
  }

  function setAccordionOpen(key, open) {
    tmState.accordions[key] = !!open;
    const acc = document.querySelector(`.trade-filter-acc[data-acc="${key}"]`);
    if (!acc) return;
    acc.classList.toggle("open", !!open);
    const chev = acc.querySelector(".tfa-chev");
    if (chev) chev.textContent = open ? "▾" : "▸";
  }

  function wireEvents() {
    // Accordions
    document.querySelectorAll("[data-acc-toggle]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.getAttribute("data-acc-toggle");
        setAccordionOpen(key, !tmState.accordions[key]);
      });
    });

    // All standard inputs/selects
    for (const [elId, key] of INPUT_BINDINGS) {
      const el = document.getElementById(elId);
      if (!el) continue;
      const evName = el.tagName === "SELECT" ? "change" : "input";
      el.addEventListener(evName, () => {
        tmState.filters[key] = el.value;
        if (key === "category" && isEquipmentCategory(el.value)) {
          setAccordionOpen("equipment", true);
        }
        if (key === "reqLevelMax") {
          const { level } = getCharContext();
          tmState.fitMyLevel = level > 0 && String(el.value) === String(level);
          updateMyLevelPill();
        }
        updateSearchBtnBadge();
      });
      if (el.tagName === "INPUT") {
        el.addEventListener("keydown", (e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            runTradeSearch();
          }
        });
      }
    }

    document.getElementById("tmCollapseChk")?.addEventListener("change", (e) => {
      tmState.filters.collapse = !!e.target.checked;
    });

    document.getElementById("tmStatModeSel")?.addEventListener("change", (e) => {
      tmState.filters.statGroupMode = e.target.value;
      document.getElementById("tmStatCountMin")?.classList.toggle("hidden", e.target.value !== "count");
    });
    document.getElementById("tmStatCountMin")?.addEventListener("input", (e) => {
      tmState.filters.statGroupMin = e.target.value;
    });

    // League selector
    document.getElementById("tmLeagueSelect")?.addEventListener("change", (e) => {
      const targetLeague = e.target.value;
      tmState.league = targetLeague;
      tmState.rates = null;
      renderRateBadge();
      updateExternalLink();
      if (window.PoB2EconomyView && typeof window.PoB2EconomyView.setLeague === "function") {
        window.PoB2EconomyView.setLeague(tmState.league, true);
      }
      // Refresh live Divine/Ex rate for new league
      fetch(`/api/economy/overview?category=Currency&league=${encodeURIComponent(targetLeague)}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((j) => {
          if (tmState.league !== targetLeague) return;
          if (j && j.ok && j.result) {
            tmState.rates = j.result.rates || null;
            renderRateBadge();
          }
        })
        .catch(() => {});
    });

    // Rate badge -> Economy tab
    document.getElementById("tmRateBadge")?.addEventListener("click", () => {
      window.StudioBridge?.switchView?.("economy");
    });

    // Quick Header Actions
    document.getElementById("btnTmEquippedSlot")?.addEventListener("click", searchMyEquippedSlot);

    document.getElementById("btnTmFitLevel")?.addEventListener("click", () => {
      const { level } = getCharContext();
      tmState.fitMyLevel = !tmState.fitMyLevel;
      if (tmState.fitMyLevel && level > 0) {
        tmState.filters.reqLevelMax = String(level);
      } else {
        tmState.filters.reqLevelMax = "";
      }
      const inp = document.getElementById("tmReqLvlMax");
      if (inp) inp.value = tmState.filters.reqLevelMax;
      updateMyLevelPill();
      updateSearchBtnBadge();
    });

    document.getElementById("btnTmReset")?.addEventListener("click", () => {
      tmState.filters = defaultFilters();
      tmState.fitMyLevel = false;
      tmState.sort = "price";
      tmState.clientSort = "trade";
      tmState.quickFilter = "";
      const qf = document.getElementById("tmQuickFilter");
      if (qf) qf.value = "";
      syncFiltersToDom();
      renderStatRows();
      renderSortSelect();
      updateClientSortPills();
      updateMyLevelPill();
      window.StudioBridge?.showToast?.(`<span class="txt-pos">Trade filters reset</span>`);
    });

    document.getElementById("btnTmExternal")?.addEventListener("click", async (e) => {
      const url = safeHttpsUrl(e.currentTarget.getAttribute("data-url") || "https://www.pathofexile.com/trade2");
      if (!url) return;
      try {
        await fetch("/api/open_external", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ url }),
        });
      } catch (_) {
        window.open(url, "_blank", "noopener,noreferrer");
      }
    });

    // Search CTA
    document.getElementById("btnTmSearch")?.addEventListener("click", () => runTradeSearch());
    document.getElementById("tmFilterForm")?.addEventListener("submit", (e) => {
      e.preventDefault();
      runTradeSearch();
    });

    // Sort select -> automatically re-runs search!
    document.getElementById("tmSortSel")?.addEventListener("change", (e) => {
      tmState.sort = e.target.value;
      if (tmState.result || countActiveFilters() > 0) {
        runTradeSearch();
      }
    });

    // Client-side Build-Impact sort pills
    document.getElementById("tmClientSortPills")?.addEventListener("click", (e) => {
      const btn = e.target.closest(".tm-sort-pill");
      if (!btn) return;
      tmState.clientSort = btn.getAttribute("data-csort") || "trade";
      updateClientSortPills();
      renderResults();
    });

    // Compare All Visible
    document.getElementById("btnTmCompareAll")?.addEventListener("click", compareAllVisible);

    // Quick text filter over loaded listings
    document.getElementById("tmQuickFilter")?.addEventListener("input", (e) => {
      tmState.quickFilter = e.target.value || "";
      renderResults();
    });

    // 1-Click Quick Stat Chips
    document.getElementById("tmQuickChips")?.addEventListener("click", (e) => {
      const btn = e.target.closest(".tm-qchip");
      if (!btn) return;
      const key = btn.getAttribute("data-qstat");
      const spec = QUICK_STAT_SPECS.find((s) => s.key === key);
      if (!spec) return;
      const resolved = resolveQuickStat(spec);
      addStatRow(resolved);
    });

    // Stat Filter Autocomplete
    const acInput = document.getElementById("tmStatSearchInput");
    const acMenu = document.getElementById("tmStatAcMenu");
    if (acInput && acMenu) {
      acInput.addEventListener("input", () => updateStatAutocomplete(acInput.value));
      acInput.addEventListener("focus", () => {
        if (acInput.value.trim()) updateStatAutocomplete(acInput.value);
      });
      acInput.addEventListener("keydown", (e) => {
        if (!tmState.acOpen || !tmState.acMatches.length) {
          if (e.key === "Enter") e.preventDefault();
          return;
        }
        if (e.key === "ArrowDown") {
          e.preventDefault();
          tmState.acActiveIdx = (tmState.acActiveIdx + 1) % tmState.acMatches.length;
          renderStatAcMenu();
        } else if (e.key === "ArrowUp") {
          e.preventDefault();
          tmState.acActiveIdx = (tmState.acActiveIdx - 1 + tmState.acMatches.length) % tmState.acMatches.length;
          renderStatAcMenu();
        } else if (e.key === "Enter") {
          e.preventDefault();
          const chosen = tmState.acMatches[tmState.acActiveIdx];
          if (chosen) {
            addStatRow(chosen);
            acInput.value = "";
            closeStatAc();
          }
        } else if (e.key === "Escape") {
          closeStatAc();
        }
      });
      document.addEventListener("click", (e) => {
        if (!e.target.closest("#tmStatAcWrap")) closeStatAc();
      });
    }
  }

  // ---------------- Stat Filter Autocomplete & Rows ----------------
  function updateStatAutocomplete(rawQuery) {
    const q = String(rawQuery || "").trim().toLowerCase();
    if (!q) {
      closeStatAc();
      return;
    }
    const tokens = q.split(/\s+/).filter(Boolean);
    const matches = [];
    const entries = tmState.statEntries || [];
    for (let i = 0; i < entries.length; i++) {
      const e = entries[i];
      let ok = true;
      for (let t = 0; t < tokens.length; t++) {
        if (!e.lower.includes(tokens[t])) {
          ok = false;
          break;
        }
      }
      if (!ok) continue;
      // Rank: pseudo & exact/starts-with first, shorter strings favored
      let score = e.text.length;
      if (e.type === "pseudo") score -= 40;
      else if (e.type === "explicit") score -= 18;
      if (e.lower.startsWith(tokens[0])) score -= 25;
      matches.push({ entry: e, score });
    }
    matches.sort((a, b) => a.score - b.score);
    tmState.acMatches = matches.slice(0, 40).map((m) => m.entry);
    tmState.acActiveIdx = 0;
    tmState.acOpen = tmState.acMatches.length > 0;
    renderStatAcMenu();
  }

  function closeStatAc() {
    tmState.acOpen = false;
    tmState.acMatches = [];
    const menu = document.getElementById("tmStatAcMenu");
    if (menu) menu.classList.add("hidden");
  }

  function renderStatAcMenu() {
    const menu = document.getElementById("tmStatAcMenu");
    if (!menu) return;
    if (!tmState.acOpen || !tmState.acMatches.length) {
      menu.classList.add("hidden");
      return;
    }
    menu.classList.remove("hidden");
    menu.innerHTML = tmState.acMatches.map((m, idx) => `
      <div class="tm-ac-item ${idx === tmState.acActiveIdx ? "active" : ""}" data-ac-idx="${idx}">
        <span class="tm-st-badge st-${esc(m.type)}">${esc(statTypeLabel(m.type))}</span>
        <span class="tm-ac-text">${esc(m.text)}</span>
      </div>
    `).join("");

    menu.querySelectorAll(".tm-ac-item").forEach((el) => {
      el.addEventListener("mousedown", (e) => {
        e.preventDefault();
        const idx = Number(el.getAttribute("data-ac-idx"));
        const chosen = tmState.acMatches[idx];
        if (chosen) {
          addStatRow(chosen);
          const inp = document.getElementById("tmStatSearchInput");
          if (inp) inp.value = "";
          closeStatAc();
        }
      });
    });
  }

  function addStatRow(statEntry) {
    if (!statEntry || !statEntry.id) return;
    tmState.filters.statRows.push({
      uid: tmState.nextStatUid++,
      id: statEntry.id,
      text: statEntry.text,
      type: normalizeStatType(statEntry.type || statEntry.id),
      min: "",
      max: "",
      enabled: true,
    });
    renderStatRows();
    renderSortSelect();
    updateSearchBtnBadge();
    // Focus Min input on the newly added stat row
    const rowsWrap = document.getElementById("tmStatRows");
    const lastMin = rowsWrap?.querySelector(".tm-stat-row:last-child .tm-sr-min");
    if (lastMin) lastMin.focus();
  }

  function renderStatRows() {
    const wrap = document.getElementById("tmStatRows");
    if (!wrap) return;
    const rows = tmState.filters.statRows || [];
    if (!rows.length) {
      wrap.innerHTML = "";
      return;
    }
    wrap.innerHTML = rows.map((r) => `
      <div class="tm-stat-row ${r.enabled ? "" : "disabled"}" data-suid="${r.uid}">
        <div class="tm-sr-top">
          <input type="checkbox" class="tm-sr-chk" ${r.enabled ? "checked" : ""} title="Toggle stat filter" />
          <span class="tm-st-badge st-${esc(r.type)}">${esc(statTypeLabel(r.type))}</span>
          <span class="tm-sr-text" title="${esc(r.text)}">${esc(r.text)}</span>
          <button type="button" class="tm-sr-del" title="Remove stat filter">×</button>
        </div>
        <div class="tm-sr-nums">
          <input type="number" step="any" class="poe-input sm tm-sr-min" value="${esc(r.min)}" placeholder="Min" />
          <input type="number" step="any" class="poe-input sm tm-sr-max" value="${esc(r.max)}" placeholder="Max" />
        </div>
      </div>
    `).join("");

    wrap.querySelectorAll(".tm-stat-row").forEach((rowEl) => {
      const uid = Number(rowEl.getAttribute("data-suid"));
      const rowObj = tmState.filters.statRows.find((x) => x.uid === uid);
      if (!rowObj) return;
      rowEl.querySelector(".tm-sr-chk")?.addEventListener("change", (e) => {
        rowObj.enabled = !!e.target.checked;
        rowEl.classList.toggle("disabled", !rowObj.enabled);
        renderSortSelect();
        updateSearchBtnBadge();
      });
      rowEl.querySelector(".tm-sr-min")?.addEventListener("input", (e) => {
        rowObj.min = e.target.value;
      });
      rowEl.querySelector(".tm-sr-max")?.addEventListener("input", (e) => {
        rowObj.max = e.target.value;
      });
      rowEl.querySelectorAll(".tm-sr-min, .tm-sr-max").forEach((inp) => {
        inp.addEventListener("keydown", (e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            runTradeSearch();
          }
        });
      });
      rowEl.querySelector(".tm-sr-del")?.addEventListener("click", () => {
        tmState.filters.statRows = tmState.filters.statRows.filter((x) => x.uid !== uid);
        if (tmState.sort === `stat:${rowObj.id}`) tmState.sort = "price";
        renderStatRows();
        renderSortSelect();
        updateSearchBtnBadge();
      });
    });
  }

  function renderSortSelect() {
    const sel = document.getElementById("tmSortSel");
    if (!sel) return;
    const activeStats = (tmState.filters.statRows || []).filter((r) => r.enabled);
    const seenStatSort = new Set();
    const statOpts = [];
    for (const s of activeStats) {
      if (seenStatSort.has(s.id)) continue;
      seenStatSort.add(s.id);
      statOpts.push(s);
    }
    if (tmState.sort && tmState.sort.startsWith("stat:") && !seenStatSort.has(tmState.sort.slice(5))) {
      tmState.sort = "price";
    }
    const opts = BASE_SORT_OPTIONS.map((o) =>
      `<option value="${esc(o.value)}" ${tmState.sort === o.value ? "selected" : ""}>${esc(o.label)}</option>`
    );
    for (const s of statOpts) {
      const val = `stat:${s.id}`;
      const shortTxt = s.text.length > 34 ? `${s.text.slice(0, 32)}…` : s.text;
      opts.push(`<option value="${esc(val)}" ${tmState.sort === val ? "selected" : ""}>Sort by: ${esc(shortTxt)}</option>`);
    }
    sel.innerHTML = opts.join("");
    sel.value = tmState.sort;
  }

  function updateClientSortPills() {
    document.querySelectorAll("#tmClientSortPills .tm-sort-pill").forEach((b) => {
      b.classList.toggle("active", b.getAttribute("data-csort") === tmState.clientSort);
    });
  }

  // ---------------- Search My Equipped Slot ----------------
  function searchMyEquippedSlot() {
    const api = window.StudioBridge;
    const ctx = getCharContext();
    const b = ctx.buildState;
    const rawSlot = api && api.getSelectedSlot ? api.getSelectedSlot() : "Weapon 1";
    const activeSlot = api && typeof api.getActiveSlotName === "function"
      ? api.getActiveSlotName(rawSlot)
      : ((ctx.weaponSet === 2 && (rawSlot === "Weapon 1" || rawSlot === "Weapon 2")) ? `${rawSlot} Swap` : rawSlot);
    const slotsObj = b?.slots || {};
    const slotEntry = (activeSlot in slotsObj) ? slotsObj[activeSlot] : slotsObj[rawSlot];
    const item = slotEntry?.item || null;

    const cat = detectCategoryForItem(item, activeSlot);
    tmState.filters = defaultFilters();
    tmState.filters.category = cat;
    tmState.sort = "price";
    tmState.clientSort = "trade";
    tmState.quickFilter = "";
    const qf = document.getElementById("tmQuickFilter");
    if (qf) qf.value = "";
    if (!cat && item) {
      tmState.filters.query = item.rarity === "UNIQUE" ? (item.title || item.name || "") : (item.baseName || "");
    }
    if (ctx.level > 0 && ctx.level < 100) {
      tmState.fitMyLevel = true;
      tmState.filters.reqLevelMax = String(ctx.level);
    } else {
      tmState.fitMyLevel = false;
    }
    if (isEquipmentCategory(cat)) {
      setAccordionOpen("equipment", true);
    }
    syncFiltersToDom();
    renderStatRows();
    renderSortSelect();
    updateClientSortPills();
    updateMyLevelPill();
    runTradeSearch();
  }

  // ---------------- Build Search Payload & Execute ----------------
  function buildSearchPayload() {
    const f = tmState.filters;
    const enabledStats = (f.statRows || [])
      .filter((r) => r.enabled && r.id)
      .map((r) => ({
        id: r.id,
        min: numOrNull(r.min),
        max: numOrNull(r.max),
      }));

    const filtersObj = {};
    const addRange = (k, mn, mx) => {
      const r = rangeObj(mn, mx);
      if (r) filtersObj[k] = r;
    };
    const addTri = (k, v) => {
      const b = triBool(v);
      if (b !== null) filtersObj[k] = b;
    };

    addRange("ilvl", f.ilvlMin, f.ilvlMax);
    addRange("quality", f.qualityMin, f.qualityMax);
    addRange("dps", f.dpsMin, f.dpsMax);
    addRange("pdps", f.pdpsMin, f.pdpsMax);
    addRange("edps", f.edpsMin, f.edpsMax);
    addRange("aps", f.apsMin, f.apsMax);
    addRange("crit", f.critMin, f.critMax);
    addRange("ar", f.arMin, f.arMax);
    addRange("ev", f.evMin, f.evMax);
    addRange("es", f.esMin, f.esMax);
    addRange("block", f.blockMin, f.blockMax);
    addRange("spirit", f.spiritMin, f.spiritMax);
    addRange("rune_sockets", f.runeSocketsMin, f.runeSocketsMax);
    addRange("lvl", f.reqLevelMin, f.reqLevelMax);
    addRange("str", null, f.reqStrMax);
    addRange("dex", null, f.reqDexMax);
    addRange("int", null, f.reqIntMax);
    addRange("gem_level", f.gemLevelMin, f.gemLevelMax);
    addRange("gem_sockets", f.gemSocketsMin, f.gemSocketsMax);
    addTri("corrupted", f.corrupted);
    addTri("fractured", f.fractured);
    addTri("mirrored", f.mirrored);
    addTri("identified", f.identified);
    if (String(f.indexed || "").trim()) filtersObj.indexed = String(f.indexed).trim();
    filtersObj.collapse = !!f.collapse;
    if (String(f.account || "").trim()) filtersObj.account = String(f.account).trim();

    return {
      league: tmState.league || "",
      query: String(f.query || "").trim(),
      baseType: String(f.baseType || "").trim(),
      category: String(f.category || "").trim(),
      rarity: String(f.rarity || "").trim(),
      status: String(f.status || "available"),
      onlineOnly: f.status !== "any",
      minPrice: numOrNull(f.minPrice),
      maxPrice: numOrNull(f.maxPrice),
      currency: String(f.currency || "any"),
      sort: tmState.sort || "price",
      limit: 10,
      filters: filtersObj,
      statGroupType: f.statGroupMode || "and",
      statGroupMin: f.statGroupMode === "count" ? Math.max(1, Number(f.statGroupMin) || 1) : null,
      statFilters: enabledStats,
    };
  }

  async function runTradeSearch() {
    if (!tmState.initialized) buildShell();
    const seq = ++tmState._searchSeq;
    tmState._compareEpoch++;
    tmState.loading = true;
    tmState.error = "";
    tmState.deltas = {};
    tmState.comparingAll = false;
    tmState.compareProgress = "";
    const cmpBtn = document.getElementById("btnTmCompareAll");
    if (cmpBtn) cmpBtn.textContent = "⚡ Compare All Visible";
    renderResults();

    try {
      const payload = buildSearchPayload();
      const r = await fetch("/api/trade/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const j = await r.json();
      if (seq !== tmState._searchSeq) return;
      if (!j.ok) throw new Error(j.error || "Trade search failed");
      const res = j.result || {};
      tmState.result = {
        league: res.league || tmState.league,
        queryId: res.queryId || "",
        total: Number(res.total || 0),
        tradeUrl: res.tradeUrl || "",
        resultIds: Array.isArray(res.resultIds) ? res.resultIds : (Array.isArray(res.allIds) ? res.allIds : []),
        listings: Array.isArray(res.listings) ? res.listings : [],
      };
      updateExternalLink();
    } catch (err) {
      if (seq !== tmState._searchSeq) return;
      tmState.error = String(err.message || err);
      tmState.result = null;
    } finally {
      if (seq === tmState._searchSeq) {
        tmState.loading = false;
        renderResults();
      }
    }
  }

  async function loadMoreListings() {
    const res = tmState.result;
    if (!res || tmState.loadingMore || !res.queryId) return;
    const loadedIds = new Set((res.listings || []).map((l) => l.id));
    const remaining = (res.resultIds || []).filter((id) => !loadedIds.has(id));
    if (!remaining.length) return;
    const batch = remaining.slice(0, 10);

    tmState.loadingMore = true;
    renderResults();
    try {
      const r = await fetch("/api/trade/fetch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          qid: res.queryId,
          queryId: res.queryId,
          ids: batch,
          league: res.league || tmState.league,
        }),
      });
      const j = await r.json();
      if (!j.ok) throw new Error(j.error || "Could not load more listings");
      const newItems = Array.isArray(j.result?.listings)
        ? j.result.listings
        : (Array.isArray(j.result) ? j.result : []);
      for (const item of newItems) {
        if (item && item.id && !loadedIds.has(item.id)) {
          res.listings.push(item);
          loadedIds.add(item.id);
        }
      }
    } catch (err) {
      window.StudioBridge?.showToast?.(`<span class="txt-neg">Load More failed: ${esc(err.message || err)}</span>`);
    } finally {
      tmState.loadingMore = false;
      renderResults();
    }
  }

  // ---------------- Live PoB2 Compare / Stash / Equip ----------------
  async function compareListing(listing, silentRender = false) {
    if (!listing || !listing.rawText) return null;
    const epoch = tmState._compareEpoch;
    const carryAugments = window.StudioBridge?.getOptions?.()?.carryAugments !== false;
    tmState.deltas[listing.id] = { loading: true };
    if (!silentRender) renderResults();
    try {
      const r = await fetch("/api/rpc", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          method: "preview_delta",
          params: { rawText: listing.rawText, slotName: "AUTO", carryAugments },
        }),
      });
      const j = await r.json();
      if (epoch !== tmState._compareEpoch) return null;
      if (!j.ok) throw new Error(j.error || "Could not compare item");
      tmState.deltas[listing.id] = { loading: false, ...(j.result || {}) };
    } catch (err) {
      if (epoch !== tmState._compareEpoch) return null;
      tmState.deltas[listing.id] = { loading: false, error: String(err.message || err) };
    }
    if (epoch !== tmState._compareEpoch) return null;
    if (!silentRender) renderResults();
    return tmState.deltas[listing.id];
  }

  async function compareAllVisible() {
    if (tmState.comparingAll) return;
    const epoch = tmState._compareEpoch;
    const visible = getFilteredSortedListings();
    const pending = visible.filter((it) => it.rawText && (!tmState.deltas[it.id] || tmState.deltas[it.id].error));
    if (!pending.length) {
      window.StudioBridge?.showToast?.(`<span class="txt-pos">All visible listings are already compared!</span>`);
      return;
    }
    tmState.comparingAll = true;
    const btn = document.getElementById("btnTmCompareAll");
    try {
      for (let i = 0; i < pending.length; i++) {
        if (epoch !== tmState._compareEpoch) break;
        tmState.compareProgress = `Comparing ${i + 1}/${pending.length}…`;
        if (btn) btn.textContent = `⚡ ${tmState.compareProgress}`;
        await compareListing(pending[i], false);
        if (epoch !== tmState._compareEpoch) break;
      }
    } finally {
      if (epoch === tmState._compareEpoch) {
        tmState.comparingAll = false;
        tmState.compareProgress = "";
        if (btn) btn.textContent = "⚡ Compare All Visible";
        renderResults();
      }
    }
  }

  async function importListing(listing, equip = false) {
    if (!listing || !listing.rawText) return;
    const api = window.StudioBridge;
    if (!api || !api.rpc) return;
    try {
      const params = { rawText: listing.rawText };
      if (equip) {
        let slotName = tmState.deltas[listing.id]?.slotName || "";
        if (!slotName) {
          const cmp = await compareListing(listing, true);
          slotName = cmp?.slotName || "";
        }
        if (slotName) {
          params.equipSlot = slotName;
        } else {
          const rawSlot = api.getSelectedSlot ? api.getSelectedSlot() : "Weapon 1";
          params.equipSlot = api.getActiveSlotName ? api.getActiveSlotName(rawSlot) : rawSlot;
        }
      }
      const res = await api.rpc("paste_item_text", params);
      if (api.applyNewState && res && res.state) {
        api.applyNewState(res.state, res.delta, res.item);
      }
      if (api.showToast) {
        const itemLabel = esc(listing.name || listing.baseType || "Item");
        if (equip) {
          const equippedIn = res?.item?.equippedIn;
          if (equippedIn) {
            api.showToast(`<span class="txt-pos">Equipped into ${esc(equippedIn)}: ${itemLabel}</span>`);
          } else {
            api.showToast(`<span class="txt-warn">Imported to Stash (incompatible slot): ${itemLabel}</span>`);
          }
        } else {
          api.showToast(`<span class="txt-pos">Imported to Stash: ${itemLabel}</span>`);
        }
      }
    } catch (err) {
      if (api.showToast) {
        api.showToast(`<span class="txt-neg">${equip ? "Equip" : "Import"} failed: ${esc(err.message || err)}</span>`);
      }
    }
  }

  // ---------------- Equipment Stats Extractor (Structured + RawText Fallback) ----------------
  function extractEquipStats(it) {
    const pills = [];
    const ext = it.extended || it.stats || {};
    const props = it.properties || {};
    const dps = Number(it.dps ?? ext.dps ?? 0);
    const pdps = Number(it.pdps ?? ext.pdps ?? 0);
    const edps = Number(it.edps ?? ext.edps ?? 0);
    let aps = Number(it.aps ?? props.aps ?? ext.aps ?? 0);
    let crit = Number(it.crit ?? props.crit ?? ext.crit ?? 0);
    let ar = Number(it.armour ?? ext.ar ?? 0);
    let ev = Number(it.evasion ?? ext.ev ?? 0);
    let es = Number(it.energyShield ?? ext.es ?? 0);
    let block = Number(it.block ?? props.block ?? ext.block ?? 0);
    let spirit = Number(it.spirit ?? props.spirit ?? ext.spirit ?? 0);
    const quality = Number(it.quality ?? props.quality ?? 0);
    const sockets = Number(it.sockets ?? 0);

    // Fallback parse from rawText property lines when needed
    if (it.rawText) {
      const raw = String(it.rawText);
      const grab = (re) => {
        const m = raw.match(re);
        return m ? Number(m[1]) : 0;
      };
      if (!aps) aps = grab(/Attacks per Second:\s*([0-9.]+)/i);
      if (!crit) crit = grab(/Critical Hit Chance:\s*([0-9.]+)%/i);
      if (!ar) ar = grab(/^Armour:\s*([0-9]+)/im);
      if (!ev) ev = grab(/^Evasion Rating:\s*([0-9]+)/im);
      if (!es) es = grab(/^Energy Shield:\s*([0-9]+)/im);
      if (!block) block = grab(/^Block chance:\s*([0-9.]+)%/im);
      if (!spirit) spirit = grab(/^Spirit:\s*([0-9]+)/im);
    }

    if (dps > 0) pills.push({ label: "DPS", val: fmtNum(dps), cls: "dps" });
    if (pdps > 0) pills.push({ label: "pDPS", val: fmtNum(pdps), cls: "pdps" });
    if (edps > 0) pills.push({ label: "eDPS", val: fmtNum(edps), cls: "edps" });
    if (aps > 0) pills.push({ label: "APS", val: aps.toFixed(2), cls: "" });
    if (crit > 0) pills.push({ label: "Crit", val: `${crit.toFixed(2)}%`, cls: "" });
    if (ar > 0) pills.push({ label: "Armour", val: fmtNum(ar), cls: "def" });
    if (ev > 0) pills.push({ label: "Evasion", val: fmtNum(ev), cls: "def" });
    if (es > 0) pills.push({ label: "ES", val: fmtNum(es), cls: "es" });
    if (block > 0) pills.push({ label: "Block", val: `${block}%`, cls: "def" });
    if (spirit > 0) pills.push({ label: "Spirit", val: fmtNum(spirit), cls: "spirit" });
    if (quality > 0) pills.push({ label: "Qual", val: `+${quality}%`, cls: "" });
    if (sockets > 0) pills.push({ label: "Sockets", val: String(sockets), cls: "sock" });
    return pills;
  }

  // ---------------- Filtering & Client-Side Build-Impact Sorting ----------------
  function getFilteredSortedListings() {
    const raw = (tmState.result && tmState.result.listings) || [];
    const q = (tmState.quickFilter || "").trim().toLowerCase();
    let list = raw;
    if (q) {
      list = raw.filter((it) => {
        const hay = [
          it.name,
          it.baseType,
          it.account,
          ...(it.enchantMods || []),
          ...(it.runeMods || []),
          ...(it.implicitMods || []),
          ...(it.fracturedMods || []),
          ...(it.explicitMods || []),
          ...(it.craftedMods || []),
          ...(it.desecratedMods || []),
        ].join(" ").toLowerCase();
        return hay.includes(q);
      });
    } else {
      list = raw.slice();
    }

    if (tmState.clientSort !== "trade") {
      const key = tmState.clientSort;
      list.sort((a, b) => {
        const da = tmState.deltas[a.id]?.delta;
        const db = tmState.deltas[b.id]?.delta;
        const va = da ? Number(da[key] ?? -1e12) : -1e15;
        const vb = db ? Number(db[key] ?? -1e12) : -1e15;
        return vb - va;
      });
    }
    return list;
  }

  // ---------------- Render Results Stage ----------------
  function renderResults() {
    const metaEl = document.getElementById("tmResultsMeta");
    const listEl = document.getElementById("tmResultsList");
    if (!metaEl || !listEl) return;

    if (tmState.loading) {
      metaEl.textContent = `Searching official Path of Exile 2 Trade (${tmState.league || "Current League"})…`;
      listEl.innerHTML = `<div class="eco-empty">Querying live Path of Exile 2 Trade2 API…</div>`;
      return;
    }

    if (tmState.error) {
      metaEl.innerHTML = `<span class="neg">Trade Error: ${esc(tmState.error)}</span>`;
      listEl.innerHTML = `<div class="eco-empty neg">${esc(tmState.error)}</div>`;
      return;
    }

    const res = tmState.result;
    if (!res) {
      return;
    }

    const listings = getFilteredSortedListings();
    const totalLoaded = (res.listings || []).length;
    const totalRemote = Number(res.total || 0);
    const filterNote = tmState.quickFilter.trim() ? ` (${listings.length} matching quick filter)` : "";
    metaEl.innerHTML = `Showing <b>${totalLoaded}</b> of <b>${totalRemote.toLocaleString()}</b> live listings in <b>${esc(res.league)}</b>${esc(filterNote)}`;

    if (!listings.length) {
      listEl.innerHTML = `<div class="eco-empty">${totalLoaded ? "No loaded listings match your quick filter." : "No matching live listings found. Try relaxing a stat range, raising Max Price, or changing Buyout Status."}</div>`;
      return;
    }

    const ctx = getCharContext();
    const cardsHtml = listings.map((it) => {
      const priceStr = it.priceAmount != null ? `${it.priceAmount} ${it.priceCurrency}` : "Unpriced";
      const timeAgo = fmtTimeAgo(it.indexed);
      const goldFee = Number(it.fee ?? it.goldFee ?? it.buyoutFee ?? 0);
      const isInstant = !!(it.isInstantBuyout || it.instantBuyout || it.isInstant || goldFee > 0);
      const instantBadge = isInstant
        ? `<span class="trade-instant-badge" title="Available for Instant In-Game Buyout">⚡ Instant Buyout${goldFee > 0 ? ` · ${goldFee.toLocaleString()} Gold` : ""}</span>`
        : "";

      const reqParts = [];
      let reqUnmet = false;
      if (it.reqLevel > 0) {
        reqParts.push(`Lv ${it.reqLevel}`);
        if (ctx.level > 0 && it.reqLevel > ctx.level) reqUnmet = true;
      }
      if (it.reqStr > 0) {
        reqParts.push(`${it.reqStr} Str`);
        if (it.reqStr > ctx.str) reqUnmet = true;
      }
      if (it.reqDex > 0) {
        reqParts.push(`${it.reqDex} Dex`);
        if (it.reqDex > ctx.dex) reqUnmet = true;
      }
      if (it.reqInt > 0) {
        reqParts.push(`${it.reqInt} Int`);
        if (it.reqInt > ctx.int) reqUnmet = true;
      }

      const statPills = extractEquipStats(it);
      const pillsHtml = (statPills.length || reqParts.length)
        ? `<div class="trade-prop-pills">
            ${statPills.map((p) => `<span class="tm-prop-pill ${p.cls}"><span class="tp-k">${esc(p.label)}</span> <b>${esc(p.val)}</b></span>`).join("")}
            ${reqParts.length ? `<span class="req-pill ${reqUnmet ? "unmet" : ""}">Req ${esc(reqParts.join(" · "))}</span>` : ""}
          </div>`
        : "";

      const allMods = [
        ...(it.enchantMods || []).map((m) => `<div class="tm-mod enchant">${esc(m)}</div>`),
        ...(it.runeMods || []).map((m) => `<div class="tm-mod rune">${esc(m)}</div>`),
        ...(it.implicitMods || []).map((m) => `<div class="tm-mod implicit">${esc(m)}</div>`),
        ...(it.fracturedMods || []).map((m) => `<div class="tm-mod fractured">${esc(m)}</div>`),
        ...(it.explicitMods || []).map((m) => `<div class="tm-mod explicit">${esc(m)}</div>`),
        ...(it.craftedMods || []).map((m) => `<div class="tm-mod crafted">${esc(m)}</div>`),
        ...(it.desecratedMods || []).map((m) => `<div class="tm-mod desecrated">${esc(m)}</div>`),
      ].join("");

      const cmp = tmState.deltas[it.id];
      let cmpHtml = "";
      if (cmp) {
        if (cmp.loading) {
          cmpHtml = `<div class="tm-compare">Calculating live PoB2 stat delta…</div>`;
        } else if (cmp.error) {
          cmpHtml = `<div class="tm-compare neg">${esc(cmp.error)}</div>`;
        } else {
          const d = cmp.delta || {};
          const lines = d.compareLines || [];
          const dpsPct = Number(d.dpsPct || 0);
          const ehpPct = Number(d.ehpPct || 0);
          const lifeVal = Math.round(Number(d.life || 0));
          const headlineBadges = [];
          if (Math.abs(dpsPct) >= 0.05) {
            headlineBadges.push(`<span class="tm-delta-pill ${dpsPct >= 0 ? "pos" : "neg"}">DPS ${dpsPct >= 0 ? "+" : ""}${dpsPct.toFixed(1)}%</span>`);
          }
          if (Math.abs(ehpPct) >= 0.05) {
            headlineBadges.push(`<span class="tm-delta-pill ${ehpPct >= 0 ? "pos" : "neg"}">EHP ${ehpPct >= 0 ? "+" : ""}${ehpPct.toFixed(1)}%</span>`);
          }
          if (Math.abs(lifeVal) >= 1) {
            headlineBadges.push(`<span class="tm-delta-pill ${lifeVal >= 0 ? "pos" : "neg"}">${lifeVal >= 0 ? "+" : ""}${lifeVal} Life</span>`);
          }
          cmpHtml = `
            <div class="tm-compare">
              <div class="tm-cmp-top">
                <div class="tm-cmp-hdr">Live Impact vs ${esc(cmp.slotName || "Slot")}${cmp.replacedName ? ` (${esc(cmp.replacedName)})` : ""}</div>
                <div class="tm-cmp-badges">${headlineBadges.join("")}</div>
              </div>
              ${lines.length
                ? lines.slice(0, 12).map((l) => {
                    const cls = l.isBetter ? "pos" : (l.isWorse ? "neg" : (l.color === "pos" ? "pos" : (l.color === "neg" ? "neg" : "")));
                    const arrow = cls === "pos" ? "▲ " : (cls === "neg" ? "▼ " : "• ");
                    return `<div class="tm-cmp-line ${cls}">${arrow}${esc(l.text)}</div>`;
                  }).join("")
                : `<div class="eco-muted">No stat change detected for active skill/slot.</div>`}
            </div>
          `;
        }
      }

      const iconUrl = safeHttpsUrl(it.icon);
      const tags = [];
      if (it.corrupted) tags.push(`<span class="tc-tag corrupt">Corrupted</span>`);
      if (it.fractured) tags.push(`<span class="tc-tag fract">Fractured</span>`);
      if (it.mirrored) tags.push(`<span class="tc-tag mirror">Mirrored</span>`);

      return `
        <div class="trade-card rar-border-${esc(it.rarity)}">
          <div class="tc-top">
            ${iconUrl ? `<img class="tc-icon" src="${esc(iconUrl)}" loading="lazy" alt="" />` : ""}
            <div class="tc-title-col">
              <div class="tc-name-row">
                <span class="tc-name rar-${esc(it.rarity)}">${esc(it.name || it.baseType)}</span>
                ${tags.join("")}
                ${instantBadge}
              </div>
              <div class="tc-base">
                ${esc(it.baseType)} · iLvl ${esc(it.ilvl || "—")}${timeAgo ? ` · <span class="tc-time">${esc(timeAgo)}</span>` : ""}
              </div>
            </div>
            <div class="tc-price-col">
              <div class="tc-price">${esc(priceStr)}</div>
              <div class="tc-seller">
                <span class="online-dot ${it.onlineStatus === "offline" ? "off" : ""}"></span>
                ${esc(it.account || "Seller")}
              </div>
            </div>
          </div>
          ${pillsHtml}
          <div class="tc-mods">${allMods || `<div class="eco-muted">No explicit modifiers</div>`}</div>
          ${cmpHtml}
          <div class="tc-actions">
            <button type="button" class="poe-btn xs gold tc-btn-cmp" data-id="${esc(it.id)}">Compare vs Build</button>
            <button type="button" class="poe-btn xs tc-btn-stash" data-id="${esc(it.id)}">+ Stash</button>
            <button type="button" class="poe-btn xs tc-btn-equip" data-id="${esc(it.id)}">Equip Now</button>
            ${it.whisper ? `<button type="button" class="poe-btn xs tc-btn-whisper" data-id="${esc(it.id)}">Copy Whisper</button>` : ""}
          </div>
        </div>
      `;
    }).join("");

    // Load More (+10) pagination check
    const loadedSet = new Set((res.listings || []).map((l) => l.id));
    const remainingCount = (res.resultIds || []).filter((id) => !loadedSet.has(id)).length;
    const loadMoreHtml = remainingCount > 0
      ? `<div class="tm-load-more-wrap">
          <button type="button" id="btnTmLoadMore" class="poe-btn gold" ${tmState.loadingMore ? "disabled" : ""}>
            ${tmState.loadingMore ? "Loading next 10 listings…" : `Load More (+${Math.min(10, remainingCount)}) · ${remainingCount} remaining`}
          </button>
        </div>`
      : "";

    listEl.innerHTML = cardsHtml + loadMoreHtml;

    const byId = Object.fromEntries(listings.map((l) => [l.id, l]));
    listEl.querySelectorAll(".tc-btn-cmp").forEach((btn) => {
      btn.addEventListener("click", () => compareListing(byId[btn.getAttribute("data-id")]));
    });
    listEl.querySelectorAll(".tc-btn-stash").forEach((btn) => {
      btn.addEventListener("click", () => importListing(byId[btn.getAttribute("data-id")], false));
    });
    listEl.querySelectorAll(".tc-btn-equip").forEach((btn) => {
      btn.addEventListener("click", () => importListing(byId[btn.getAttribute("data-id")], true));
    });
    listEl.querySelectorAll(".tc-btn-whisper").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const it = byId[btn.getAttribute("data-id")];
        if (!it || !it.whisper) return;
        let copied = false;
        try {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(it.whisper);
            copied = true;
          }
        } catch (_) {}
        if (!copied) {
          try {
            const ta = document.createElement("textarea");
            ta.value = it.whisper;
            ta.style.position = "fixed";
            ta.style.opacity = "0";
            document.body.appendChild(ta);
            ta.select();
            copied = document.execCommand("copy");
            document.body.removeChild(ta);
          } catch (_) {}
        }
        if (copied) {
          btn.textContent = "Copied!";
          window.StudioBridge?.showToast?.(`<span class="txt-pos">Copied trade whisper for ${esc(it.name || it.baseType || "item")}</span>`);
          setTimeout(() => { btn.textContent = "Copy Whisper"; }, 1400);
        } else {
          window.StudioBridge?.showToast?.(`<span class="txt-neg">Could not copy whisper to clipboard</span>`);
        }
      });
    });

    document.getElementById("btnTmLoadMore")?.addEventListener("click", loadMoreListings);
  }

  // ---------------- Public API ----------------
  window.PoB2TradeView = {
    mount() {
      buildShell();
      this.onStateChanged();
      renderRateBadge();
      if (!tmState.metaLoaded && !tmState.metaLoading) {
        loadMetadataAndRates();
      }
    },
    onStateChanged() {
      const st = window.StudioBridge?.getState?.();
      const revKey = st ? `${st.buildName || ""}:${st.outputRevision ?? 0}` : null;
      if (revKey && tmState.deltasRev !== revKey) {
        tmState.deltasRev = revKey;
        tmState._compareEpoch++;
        const hadDeltas = Object.keys(tmState.deltas || {}).length > 0;
        tmState.deltas = {};
        tmState.comparingAll = false;
        tmState.compareProgress = "";
        const cmpBtn = document.getElementById("btnTmCompareAll");
        if (cmpBtn) cmpBtn.textContent = "⚡ Compare All Visible";
        if (tmState.initialized) {
          updateMyLevelPill();
          if (tmState.result && (hadDeltas || document.getElementById("view-trade")?.classList.contains("active"))) {
            renderResults();
          }
        }
      } else if (tmState.initialized) {
        updateMyLevelPill();
      }
    },
    searchItem(query, opts = {}) {
      buildShell();
      updateMyLevelPill();
      const q = String(query || "").trim();
      tmState.filters = defaultFilters();
      tmState.fitMyLevel = false;
      tmState.sort = "price";
      tmState.clientSort = "trade";
      tmState.quickFilter = "";
      const qf = document.getElementById("tmQuickFilter");
      if (qf) qf.value = "";
      tmState.filters.query = q;
      if (opts && opts.league) {
        const nextLeague = String(opts.league).trim();
        if (nextLeague) {
          tmState.league = nextLeague;
          const lSel = document.getElementById("tmLeagueSelect");
          if (lSel && Array.from(lSel.options).some((o) => o.value === nextLeague)) {
            lSel.value = nextLeague;
          }
          tmState.rates = null;
          renderRateBadge();
          updateExternalLink();
        }
      }
      if (opts && opts.category) {
        tmState.filters.category = String(opts.category).trim();
      }
      if (opts && opts.rarity) {
        tmState.filters.rarity = String(opts.rarity).trim().toLowerCase();
      }
      if (isEquipmentCategory(tmState.filters.category)) {
        setAccordionOpen("equipment", true);
      }
      syncFiltersToDom();
      renderStatRows();
      renderSortSelect();
      updateClientSortPills();
      updateMyLevelPill();
      const ready = tmState.metaLoaded
        ? Promise.resolve()
        : loadMetadataAndRates();
      ready.then(() => {
        if (q || tmState.filters.category) runTradeSearch();
      });
    },
    setLeague(league, silent = false) {
      const next = String(league || "").trim();
      if (!next || next === tmState.league) return;
      tmState.league = next;
      tmState.rates = null;
      const sel = document.getElementById("tmLeagueSelect");
      if (sel && Array.from(sel.options).some((o) => o.value === next)) {
        sel.value = next;
      }
      renderRateBadge();
      updateExternalLink();
      if (!silent && tmState.initialized && tmState.result) {
        runTradeSearch();
      }
    },
  };
})();
