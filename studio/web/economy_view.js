// Plan of Exile 2 — Live Trade Market & Currency Economy View
// Backed by live poe.ninja PoE 2 Economy API & Official Path of Exile 2 Trade2 API.

(function () {
  const ecoState = {
    initialized: false,
    league: "",
    leagues: [],
    category: "Currency",
    categories: [],
    overview: null,
    search: "",
    sortCol: "divineValue",
    sortDir: -1,
    loadingEco: false,
    ecoError: "",
    // Live Trade Market state
    tradeQuery: "",
    tradeBase: "",
    tradeCurrency: "any",
    tradeMin: "",
    tradeMax: "",
    tradeOnline: true,
    tradeSort: "price",
    tradeLoading: false,
    tradeError: "",
    tradeResult: null,
    tradeDeltas: {}, // listingId -> { loading, delta, slotName, replacedName, error }
  };

  function esc(s) {
    return String(s ?? "").replace(/[&<>"']/g, c => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[c]));
  }

  function fmtPrice(v) {
    const n = Number(v || 0);
    if (n === 0) return "—";
    if (n >= 1000) return Math.round(n).toLocaleString();
    if (n >= 10) return n.toFixed(1);
    if (n >= 0.1) return n.toFixed(2);
    return n.toFixed(4);
  }

  function renderSparklineSVG(data, change) {
    if (!Array.isArray(data) || data.length < 2) return `<span class="eco-muted">—</span>`;
    const w = 74, h = 22, pad = 2;
    const min = Math.min(...data);
    const max = Math.max(...data);
    const span = (max - min) || 1;
    const pts = data.map((v, i) => {
      const x = pad + (i / (data.length - 1)) * (w - pad * 2);
      const y = h - pad - ((v - min) / span) * (h - pad * 2);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    }).join(" ");
    const stroke = change > 0.5 ? "#5bd98b" : (change < -0.5 ? "#f06565" : "#d6b271");
    return `<svg class="eco-spark" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><polyline fill="none" stroke="${stroke}" stroke-width="1.6" points="${pts}" /></svg>`;
  }

  function buildShell() {
    const root = document.getElementById("economyViewRoot");
    if (!root || ecoState.initialized) return;
    ecoState.initialized = true;

    root.innerHTML = `
      <div class="eco-shell">
        <div class="eco-topbar">
          <div class="eco-title-block">
            <div class="eco-h1">Live PoE 2 Trade Market &amp; Currency Economy</div>
            <div class="eco-sub" id="ecoUpdatedMeta">Fetching live exchange rates from poe.ninja &amp; Path of Exile 2 Trade…</div>
          </div>
          <div class="eco-controls">
            <label class="ctrl-label" for="ecoLeagueSelect">League</label>
            <select id="ecoLeagueSelect" class="poe-select"></select>
            <button id="btnEcoRefresh" class="poe-btn gold sm" title="Refresh live economy rates">↻ Refresh</button>
          </div>
        </div>

        <!-- Hero Live Currency Exchange Ticker -->
        <div class="eco-hero-strip" id="ecoHeroStrip"></div>

        <!-- Dual Workspace: Left = Currency & Economy Table | Right = Live Official Trade2 Market -->
        <div class="eco-split">
          <!-- LEFT: Currency & Economy Tracker -->
          <section class="eco-pane eco-left">
            <div class="eco-pane-hdr">
              <div class="eco-pane-title">Currency &amp; Market Economy (To Date)</div>
              <input id="ecoFilterInput" class="poe-input eco-search" placeholder="Filter currency, runes, soul cores, omens…" />
            </div>
            <div class="eco-cat-bar" id="ecoCatBar"></div>
            <div class="eco-table-wrap" id="ecoTableWrap">
              <div class="eco-empty">Loading live PoE 2 economy data…</div>
            </div>
          </section>

          <!-- RIGHT: Live Official PoE 2 Trade Market -->
          <section class="eco-pane eco-right">
            <div class="eco-pane-hdr">
              <div class="eco-pane-title">Live PoE 2 Trade Market</div>
              <div class="eco-trade-quick">
                <button id="btnTradeSelectedSlot" class="poe-btn xs gold" title="Search Trade2 for your currently selected Equipment slot">Search My Equipped Slot</button>
                <a id="ecoTradeWebLink" class="poe-btn xs" href="https://www.pathofexile.com/trade2/search/poe2/Conquerors%20of%20Wraeclast" target="_blank" rel="noopener noreferrer">Open on pathofexile.com ↗</a>
              </div>
            </div>

            <form class="trade-query-bar" id="tradeSearchForm">
              <input id="tradeQueryInput" class="poe-input trade-q-main" placeholder="Item name or Unique (e.g. Plaguefinger, Death's Harp, Headhunter…)" />
              <input id="tradeMinPrice" class="poe-input trade-q-num" type="number" step="any" min="0" placeholder="Min" />
              <input id="tradeMaxPrice" class="poe-input trade-q-num" type="number" step="any" min="0" placeholder="Max" />
              <select id="tradeCurrencySel" class="poe-select trade-q-sel">
                <option value="any">Any Orb</option>
                <option value="exalted">Exalted</option>
                <option value="divine">Divine</option>
                <option value="chaos">Chaos</option>
              </select>
              <select id="tradeSortSel" class="poe-select trade-q-sel">
                <option value="price">Lowest Price</option>
                <option value="newest">Newest</option>
                <option value="price_desc">Highest Price</option>
              </select>
              <label class="poe-check trade-online-chk">
                <input type="checkbox" id="tradeOnlineChk" checked />
                <span>Online</span>
              </label>
              <button type="submit" class="poe-btn gold sm" id="btnTradeSearch">Search Live</button>
            </form>

            <div class="trade-results-meta" id="tradeResultsMeta">
              Search any Path of Exile 2 unique, base, or currency to inspect live listings, compare DPS/EHP directly against your build, import to Stash, or copy seller whispers.
            </div>
            <div class="trade-results-list" id="tradeResultsList"></div>
          </section>
        </div>
      </div>
    `;

    document.getElementById("ecoLeagueSelect").addEventListener("change", e => {
      ecoState.league = e.target.value;
      loadEconomy(true);
    });
    document.getElementById("btnEcoRefresh").addEventListener("click", () => loadEconomy(true));
    document.getElementById("ecoFilterInput").addEventListener("input", e => {
      ecoState.search = e.target.value || "";
      renderEconomyTable();
    });
    document.getElementById("tradeSearchForm").addEventListener("submit", e => {
      e.preventDefault();
      runTradeSearch();
    });
    document.getElementById("btnTradeSelectedSlot").addEventListener("click", () => {
      const api = window.StudioBridge;
      const b = api && api.getState ? api.getState() : null;
      const slot = api && api.getSelectedSlot ? api.getSelectedSlot() : "Weapon 1";
      const it = b && b.slots && b.slots[slot] ? b.slots[slot].item : null;
      const q = (it && (it.rarity === "UNIQUE" ? (it.title || it.name) : (it.baseName || it.title))) || "Plaguefinger";
      document.getElementById("tradeQueryInput").value = q;
      runTradeSearch();
    });
    document.getElementById("ecoTradeWebLink").addEventListener("click", async (e) => {
      e.preventDefault();
      const url = e.currentTarget.getAttribute("href");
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
  }

  async function loadEconomy(force = false) {
    ecoState.loadingEco = true;
    ecoState.ecoError = "";
    renderEconomyTable();
    try {
      const qs = new URLSearchParams({
        league: ecoState.league || "",
        category: ecoState.category || "Currency",
        force: force ? "1" : "0",
      });
      const r = await fetch(`/api/economy/overview?${qs.toString()}`);
      const j = await r.json();
      if (!j.ok) throw new Error(j.error || "Economy API error");
      const data = j.result;
      ecoState.overview = data;
      ecoState.league = data.league;
      ecoState.leagues = data.leagues || [];
      ecoState.categories = data.categories || [];

      const sel = document.getElementById("ecoLeagueSelect");
      if (sel) {
        sel.innerHTML = ecoState.leagues.map(l =>
          `<option value="${esc(l.id)}" ${l.id === ecoState.league ? "selected" : ""}>${esc(l.name)}</option>`
        ).join("");
      }

      const rates = data.rates || {};
      const dt = data.updatedAt ? new Date(data.updatedAt * 1000).toLocaleTimeString() : "now";
      const metaEl = document.getElementById("ecoUpdatedMeta");
      if (metaEl) {
        metaEl.textContent =
          `${data.league} · 1 Divine = ${fmtPrice(rates.exaltedPerDivine)} Exalted = ${fmtPrice(rates.chaosPerDivine)} Chaos · Updated ${dt}`;
      }
      const webLink = document.getElementById("ecoTradeWebLink");
      if (webLink && (!ecoState.tradeResult || !ecoState.tradeResult.tradeUrl)) {
        webLink.href = `https://www.pathofexile.com/trade2/search/poe2/${encodeURIComponent(data.league)}`;
      }

      renderHeroTicker();
      renderCategoryBar();
    } catch (err) {
      ecoState.ecoError = String(err.message || err);
    } finally {
      ecoState.loadingEco = false;
      renderEconomyTable();
    }
  }

  function renderHeroTicker() {
    const strip = document.getElementById("ecoHeroStrip");
    if (!strip || !ecoState.overview) return;
    const rates = ecoState.overview.rates || {};
    const hero = ecoState.overview.hero || [];

    if (!hero.length && rates.exaltedPerDivine) {
      strip.innerHTML = `
        <div class="eco-hero-card">
          <div class="eh-name">Divine Orb Benchmark</div>
          <div class="eh-val">${fmtPrice(rates.exaltedPerDivine)} Ex · ${fmtPrice(rates.chaosPerDivine)} Chaos</div>
        </div>
      `;
      return;
    }

    strip.innerHTML = hero.map(item => {
      const ch = Number(item.totalChange || 0);
      const cls = ch > 0.5 ? "pos" : (ch < -0.5 ? "neg" : "eco-muted");
      const primaryStr = item.id === "divine"
        ? `${fmtPrice(item.exaltedValue)} Exalted`
        : (item.divineValue >= 1 ? `${fmtPrice(item.divineValue)} Divine` : `${fmtPrice(item.exaltedValue)} Exalted`);
      const subStr = item.id === "divine"
        ? `${fmtPrice(item.chaosValue)} Chaos`
        : `${fmtPrice(item.chaosValue)} Chaos`;
      return `
        <div class="eco-hero-card" data-trade-name="${esc(item.name)}" title="Click to search live Trade2 listings for ${esc(item.name)}">
          ${item.image ? `<img class="eh-img" src="${esc(item.image)}" alt="" />` : ""}
          <div class="eh-body">
            <div class="eh-name">${esc(item.name)}</div>
            <div class="eh-val">${esc(primaryStr)}</div>
            <div class="eh-sub">
              <span>${esc(subStr)}</span>
              <span class="${cls}">${ch > 0 ? "+" : ""}${ch.toFixed(1)}% (7d)</span>
            </div>
          </div>
        </div>
      `;
    }).join("");

    strip.querySelectorAll(".eco-hero-card[data-trade-name]").forEach(el => {
      el.addEventListener("click", () => {
        const name = el.getAttribute("data-trade-name");
        if (name) {
          document.getElementById("tradeQueryInput").value = name;
          runTradeSearch();
        }
      });
    });
  }

  function renderCategoryBar() {
    const bar = document.getElementById("ecoCatBar");
    if (!bar) return;
    bar.innerHTML = (ecoState.categories || []).map(c =>
      `<button class="eco-cat-pill ${c.id === ecoState.category ? "active" : ""}" data-cat="${esc(c.id)}">${esc(c.label)}</button>`
    ).join("");
    bar.querySelectorAll(".eco-cat-pill").forEach(btn => {
      btn.addEventListener("click", () => {
        const cid = btn.getAttribute("data-cat");
        if (cid && cid !== ecoState.category) {
          ecoState.category = cid;
          renderCategoryBar();
          loadEconomy(false);
        }
      });
    });
  }

  function renderEconomyTable() {
    const wrap = document.getElementById("ecoTableWrap");
    if (!wrap) return;
    if (ecoState.loadingEco && !ecoState.overview) {
      wrap.innerHTML = `<div class="eco-empty">Loading live PoE 2 economy prices…</div>`;
      return;
    }
    if (ecoState.ecoError) {
      wrap.innerHTML = `<div class="eco-empty neg">Could not load economy data: ${esc(ecoState.ecoError)}</div>`;
      return;
    }
    const rawItems = (ecoState.overview && ecoState.overview.items) || [];
    const q = (ecoState.search || "").trim().toLowerCase();
    const filtered = q ? rawItems.filter(it => (it.name || "").toLowerCase().includes(q)) : rawItems.slice();

    const col = ecoState.sortCol;
    const dir = ecoState.sortDir;
    filtered.sort((a, b) => {
      if (col === "name") return dir * String(a.name).localeCompare(String(b.name));
      return dir * ((Number(a[col]) || 0) - (Number(b[col]) || 0));
    });

    if (!filtered.length) {
      wrap.innerHTML = `<div class="eco-empty">No items match "${esc(ecoState.search)}".</div>`;
      return;
    }

    const th = (key, label, cls = "") => {
      const arrow = ecoState.sortCol === key ? (ecoState.sortDir > 0 ? " ▲" : " ▼") : "";
      return `<th class="eco-sort ${cls}" data-sort="${key}">${label}${arrow}</th>`;
    };

    wrap.innerHTML = `
      <table class="eco-table">
        <thead>
          <tr>
            ${th("name", "Item")}
            ${th("exaltedValue", "Exalted", "num")}
            ${th("divineValue", "Divine", "num")}
            ${th("chaosValue", "Chaos", "num")}
            <th>7d Trend</th>
            ${th("totalChange", "7d %", "num")}
            ${th("volume", "Vol", "num")}
            <th></th>
          </tr>
        </thead>
        <tbody>
          ${filtered.map(it => {
            const ch = Number(it.totalChange || 0);
            const chCls = ch > 0.5 ? "pos" : (ch < -0.5 ? "neg" : "eco-muted");
            return `
              <tr>
                <td class="eco-item-cell">
                  ${it.image ? `<img class="eco-icon" src="${esc(it.image)}" loading="lazy" alt="" />` : ""}
                  <span class="eco-item-name">${esc(it.name)}</span>
                </td>
                <td class="num eco-ex">${fmtPrice(it.exaltedValue)}</td>
                <td class="num eco-div">${fmtPrice(it.divineValue)}</td>
                <td class="num">${fmtPrice(it.chaosValue)}</td>
                <td>${renderSparklineSVG(it.sparkline, ch)}</td>
                <td class="num ${chCls}">${ch > 0 ? "+" : ""}${ch.toFixed(1)}%</td>
                <td class="num eco-muted">${fmtPrice(it.volume)}</td>
                <td><button class="poe-btn xs eco-trade-btn" data-name="${esc(it.name)}">Trade</button></td>
              </tr>
            `;
          }).join("")}
        </tbody>
      </table>
    `;

    wrap.querySelectorAll("th.eco-sort").forEach(el => {
      el.addEventListener("click", () => {
        const k = el.getAttribute("data-sort");
        if (ecoState.sortCol === k) ecoState.sortDir *= -1;
        else {
          ecoState.sortCol = k;
          ecoState.sortDir = k === "name" ? 1 : -1;
        }
        renderEconomyTable();
      });
    });

    wrap.querySelectorAll(".eco-trade-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        const name = btn.getAttribute("data-name") || "";
        document.getElementById("tradeQueryInput").value = name;
        runTradeSearch();
      });
    });
  }

  async function runTradeSearch() {
    const qInput = document.getElementById("tradeQueryInput");
    const minEl = document.getElementById("tradeMinPrice");
    const maxEl = document.getElementById("tradeMaxPrice");
    const curEl = document.getElementById("tradeCurrencySel");
    const sortEl = document.getElementById("tradeSortSel");
    const onEl = document.getElementById("tradeOnlineChk");

    ecoState.tradeQuery = (qInput ? qInput.value : "").trim();
    ecoState.tradeMin = minEl && minEl.value !== "" ? Number(minEl.value) : null;
    ecoState.tradeMax = maxEl && maxEl.value !== "" ? Number(maxEl.value) : null;
    ecoState.tradeCurrency = curEl ? curEl.value : "any";
    ecoState.tradeSort = sortEl ? sortEl.value : "price";
    ecoState.tradeOnline = onEl ? !!onEl.checked : true;
    ecoState.tradeLoading = true;
    ecoState.tradeError = "";
    ecoState.tradeDeltas = {};
    renderTradeResults();

    try {
      const r = await fetch("/api/trade/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          league: ecoState.league,
          query: ecoState.tradeQuery,
          minPrice: ecoState.tradeMin,
          maxPrice: ecoState.tradeMax,
          currency: ecoState.tradeCurrency,
          onlineOnly: ecoState.tradeOnline,
          sort: ecoState.tradeSort,
          limit: 10,
        }),
      });
      const j = await r.json();
      if (!j.ok) throw new Error(j.error || "Trade search failed");
      ecoState.tradeResult = j.result;
    } catch (err) {
      ecoState.tradeError = String(err.message || err);
      ecoState.tradeResult = null;
    } finally {
      ecoState.tradeLoading = false;
      renderTradeResults();
    }
  }

  async function compareTradeListing(listing) {
    if (!listing || !listing.rawText) return;
    ecoState.tradeDeltas[listing.id] = { loading: true };
    renderTradeResults();
    try {
      const r = await fetch("/api/rpc", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          method: "preview_delta",
          params: { rawText: listing.rawText, slotName: "AUTO", carryAugments: true },
        }),
      });
      const j = await r.json();
      if (!j.ok) throw new Error(j.error || "Could not compare item");
      ecoState.tradeDeltas[listing.id] = { loading: false, ...j.result };
    } catch (err) {
      ecoState.tradeDeltas[listing.id] = { loading: false, error: String(err.message || err) };
    }
    renderTradeResults();
  }

  async function importTradeListing(listing, equip = false) {
    if (!listing || !listing.rawText) return;
    const api = window.StudioBridge;
    try {
      const params = { rawText: listing.rawText };
      const d = ecoState.tradeDeltas[listing.id];
      if (equip && d && d.slotName) params.equipSlot = d.slotName;
      if (api && api.rpc) {
        const res = await api.rpc("paste_item_text", params);
        if (api.applyNewState && res && res.state) api.applyNewState(res.state, res.delta, res.item);
        if (api.showToast) api.showToast(`<span class="txt-pos">${equip ? "Equipped" : "Imported to Stash:"} ${esc(listing.name)}</span>`);
      }
    } catch (err) {
      if (api && api.showToast) api.showToast(`<span class="txt-neg">Import failed: ${esc(err.message || err)}</span>`);
    }
  }

  function renderTradeResults() {
    const metaEl = document.getElementById("tradeResultsMeta");
    const listEl = document.getElementById("tradeResultsList");
    const webLink = document.getElementById("ecoTradeWebLink");
    if (!metaEl || !listEl) return;

    if (ecoState.tradeLoading) {
      metaEl.textContent = `Searching live Path of Exile 2 Trade (${ecoState.league || "Current League"})…`;
      listEl.innerHTML = `<div class="eco-empty">Querying official Path of Exile 2 Trade API…</div>`;
      return;
    }
    if (ecoState.tradeError) {
      metaEl.innerHTML = `<span class="neg">Trade Error: ${esc(ecoState.tradeError)}</span>`;
      listEl.innerHTML = "";
      return;
    }
    const res = ecoState.tradeResult;
    if (!res) return;

    if (webLink) {
      webLink.href = res.tradeUrl || `https://www.pathofexile.com/trade2/search/poe2/${encodeURIComponent(res.league || ecoState.league || "Standard")}`;
      webLink.classList.remove("hidden");
    }

    const listings = res.listings || [];
    metaEl.textContent = `Showing ${listings.length} of ${Number(res.total || 0).toLocaleString()} live listings in ${res.league}`;
    if (!listings.length) {
      listEl.innerHTML = `<div class="eco-empty">No matching live listings found. Try a broader query or uncheck Online.</div>`;
      return;
    }

    const charLvl = Number(window.StudioBridge?.getState?.()?.character?.level || 100);
    listEl.innerHTML = listings.map(it => {
      const priceStr = it.priceAmount != null ? `${it.priceAmount} ${it.priceCurrency}` : "Unpriced";
      const reqParts = [];
      if (it.reqLevel > 0) reqParts.push(`Req Lv ${it.reqLevel}`);
      if (it.reqStr > 0) reqParts.push(`${it.reqStr} Str`);
      if (it.reqDex > 0) reqParts.push(`${it.reqDex} Dex`);
      if (it.reqInt > 0) reqParts.push(`${it.reqInt} Int`);
      const reqBadge = reqParts.length
        ? ` <span class="req-pill ${it.reqLevel > charLvl ? "unmet" : ""}">${esc(reqParts.join(" · "))}</span>`
        : "";
      const allMods = [
        ...(it.enchantMods || []).map(m => `<div class="tm-mod enchant">${esc(m)}</div>`),
        ...(it.runeMods || []).map(m => `<div class="tm-mod rune">${esc(m)}</div>`),
        ...(it.implicitMods || []).map(m => `<div class="tm-mod implicit">${esc(m)}</div>`),
        ...(it.explicitMods || []).map(m => `<div class="tm-mod explicit">${esc(m)}</div>`),
      ].join("");

      const cmp = ecoState.tradeDeltas[it.id];
      let cmpHtml = "";
      if (cmp) {
        if (cmp.loading) {
          cmpHtml = `<div class="tm-compare">Calculating live PoB2 stat delta…</div>`;
        } else if (cmp.error) {
          cmpHtml = `<div class="tm-compare neg">${esc(cmp.error)}</div>`;
        } else {
          const lines = (cmp.delta && cmp.delta.compareLines) || [];
          cmpHtml = `
            <div class="tm-compare">
              <div class="tm-cmp-hdr">Live Impact vs ${esc(cmp.slotName || "Slot")}${cmp.replacedName ? ` (${esc(cmp.replacedName)})` : ""}:</div>
              ${lines.length
                ? lines.slice(0, 12).map(l => `<div class="tm-cmp-line ${l.color === "pos" ? "pos" : (l.color === "neg" ? "neg" : "")}">${esc(l.text)}</div>`).join("")
                : `<div class="eco-muted">No stat change detected for active skill/slot.</div>`}
            </div>
          `;
        }
      }

      return `
        <div class="trade-card rar-border-${esc(it.rarity)}">
          <div class="tc-top">
            ${it.icon ? `<img class="tc-icon" src="${esc(it.icon)}" loading="lazy" alt="" />` : ""}
            <div class="tc-title-col">
              <div class="tc-name rar-${esc(it.rarity)}">${esc(it.name)}${it.corrupted ? ` <span class="tc-corrupt">Corrupted</span>` : ""}</div>
              <div class="tc-base">${esc(it.baseType)} · iLvl ${it.ilvl || "—"}${it.sockets ? ` · ${it.sockets} Socket${it.sockets > 1 ? "s" : ""}` : ""}${reqBadge}</div>
            </div>
            <div class="tc-price-col">
              <div class="tc-price">${esc(priceStr)}</div>
              <div class="tc-seller"><span class="online-dot ${it.onlineStatus === "offline" ? "off" : ""}"></span>${esc(it.account || "Seller")}</div>
            </div>
          </div>
          <div class="tc-mods">${allMods || `<div class="eco-muted">No explicit modifiers</div>`}</div>
          ${cmpHtml}
          <div class="tc-actions">
            <button class="poe-btn xs gold tc-btn-cmp" data-id="${esc(it.id)}">Compare vs Build</button>
            <button class="poe-btn xs tc-btn-stash" data-id="${esc(it.id)}">+ Stash</button>
            ${it.whisper ? `<button class="poe-btn xs tc-btn-whisper" data-id="${esc(it.id)}">Copy Whisper</button>` : ""}
          </div>
        </div>
      `;
    }).join("");

    const byId = Object.fromEntries(listings.map(l => [l.id, l]));
    listEl.querySelectorAll(".tc-btn-cmp").forEach(btn => {
      btn.addEventListener("click", () => compareTradeListing(byId[btn.getAttribute("data-id")]));
    });
    listEl.querySelectorAll(".tc-btn-stash").forEach(btn => {
      btn.addEventListener("click", () => importTradeListing(byId[btn.getAttribute("data-id")], false));
    });
    listEl.querySelectorAll(".tc-btn-whisper").forEach(btn => {
      btn.addEventListener("click", async () => {
        const it = byId[btn.getAttribute("data-id")];
        if (!it || !it.whisper) return;
        try {
          await navigator.clipboard.writeText(it.whisper);
          btn.textContent = "Copied!";
          setTimeout(() => { btn.textContent = "Copy Whisper"; }, 1400);
        } catch (_) {}
      });
    });
  }

  window.PoB2EconomyView = {
    mount() {
      buildShell();
      if (!ecoState.overview && !ecoState.loadingEco) {
        loadEconomy(false);
      }
    },
    refresh() {
      buildShell();
      loadEconomy(true);
    },
  };
})();
