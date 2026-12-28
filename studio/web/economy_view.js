// Plan of Exile 2 — Dedicated Full-Width Currency & Market Economy View
// Backed by live poe.ninja PoE 2 Economy API (/api/economy/overview).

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
    _reqSeq: 0,
  };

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
    const w = 84, h = 22, pad = 2;
    const min = Math.min(...data);
    const max = Math.max(...data);
    const span = (max - min) || 1;
    const pts = data.map((v, i) => {
      const x = pad + (i / (data.length - 1)) * (w - pad * 2);
      const y = h - pad - ((v - min) / span) * (h - pad * 2);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    }).join(" ");
    const stroke = change > 0.5 ? "#5fd98c" : (change < -0.5 ? "#f06565" : "#d6ae68");
    return `<svg class="eco-spark" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><polyline fill="none" stroke="${stroke}" stroke-width="1.6" points="${pts}" /></svg>`;
  }

  function openInTrade(itemName) {
    const name = String(itemName || "").trim();
    if (!name) return;
    if (window.StudioBridge && typeof window.StudioBridge.openTradeSearch === "function") {
      window.StudioBridge.openTradeSearch(name, { league: ecoState.league });
    } else if (window.PoB2TradeView && typeof window.PoB2TradeView.searchItem === "function") {
      window.PoB2TradeView.searchItem(name, { league: ecoState.league });
    }
  }

  function buildShell() {
    const root = document.getElementById("economyViewRoot");
    if (!root || ecoState.initialized) return;
    ecoState.initialized = true;

    root.innerHTML = `
      <div class="eco-shell">
        <div class="eco-topbar">
          <div class="eco-title-block">
            <div class="eco-h1">Live PoE 2 Currency &amp; Market Economy</div>
            <div class="eco-sub" id="ecoUpdatedMeta">Fetching live exchange rates from poe.ninja…</div>
          </div>
          <div class="eco-controls">
            <label class="ctrl-label" for="ecoLeagueSelect">League</label>
            <select id="ecoLeagueSelect" class="poe-select"></select>
            <button id="btnEcoOpenTrade" class="poe-btn sm" type="button" title="Jump to dedicated Live PoE 2 Trade Market">⚔ Open Trade Market</button>
            <button id="btnEcoRefresh" class="poe-btn gold sm" type="button" title="Refresh live economy rates">↻ Refresh</button>
          </div>
        </div>

        <!-- Hero Live Currency Exchange Ticker -->
        <div class="eco-hero-strip" id="ecoHeroStrip"></div>

        <!-- Dedicated Full-Width Currency & Economy Dashboard -->
        <section class="eco-pane eco-full">
          <div class="eco-pane-hdr">
            <div class="eco-pane-title-wrap">
              <div class="eco-pane-title">Currency &amp; Market Economy (To Date)</div>
              <span class="eco-row-count" id="ecoRowCount"></span>
            </div>
            <input id="ecoFilterInput" class="poe-input eco-search" placeholder="Filter currency, runes, soul cores, omens, essences…" />
          </div>
          <div class="eco-cat-bar" id="ecoCatBar"></div>
          <div class="eco-table-wrap" id="ecoTableWrap">
            <div class="eco-empty">Loading live PoE 2 economy data…</div>
          </div>
        </section>
      </div>
    `;

    document.getElementById("ecoLeagueSelect").addEventListener("change", (e) => {
      ecoState.league = e.target.value;
      if (window.PoB2TradeView && typeof window.PoB2TradeView.setLeague === "function") {
        window.PoB2TradeView.setLeague(ecoState.league, true);
      }
      loadEconomy(true);
    });
    document.getElementById("btnEcoRefresh").addEventListener("click", () => loadEconomy(true));
    document.getElementById("btnEcoOpenTrade").addEventListener("click", () => {
      window.StudioBridge?.switchView?.("trade");
    });
    document.getElementById("ecoFilterInput").addEventListener("input", (e) => {
      ecoState.search = e.target.value || "";
      renderEconomyTable();
    });
  }

  async function loadEconomy(force = false) {
    const seq = ++ecoState._reqSeq;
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
      if (seq !== ecoState._reqSeq) return;
      if (!j.ok) throw new Error(j.error || "Economy API error");
      const data = j.result;
      ecoState.overview = data;
      ecoState.league = data.league;
      ecoState.leagues = data.leagues || [];
      ecoState.categories = data.categories || [];

      const sel = document.getElementById("ecoLeagueSelect");
      if (sel) {
        sel.innerHTML = ecoState.leagues.map((l) =>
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

      renderHeroTicker();
      renderCategoryBar();
    } catch (err) {
      if (seq !== ecoState._reqSeq) return;
      ecoState.ecoError = String(err.message || err);
    } finally {
      if (seq === ecoState._reqSeq) {
        ecoState.loadingEco = false;
        renderEconomyTable();
      }
    }
  }

  function renderHeroTicker() {
    const strip = document.getElementById("ecoHeroStrip");
    if (!strip || !ecoState.overview) return;
    const rates = ecoState.overview.rates || {};
    const hero = ecoState.overview.hero || [];

    if (!hero.length && rates.exaltedPerDivine) {
      strip.innerHTML = `
        <div class="eco-hero-card" data-trade-name="Divine Orb" title="Click to search live Trade2 listings for Divine Orb">
          <div class="eh-body">
            <div class="eh-name">Divine Orb Benchmark</div>
            <div class="eh-val">${fmtPrice(rates.exaltedPerDivine)} Ex · ${fmtPrice(rates.chaosPerDivine)} Chaos</div>
          </div>
        </div>
      `;
      strip.querySelector(".eco-hero-card[data-trade-name]")?.addEventListener("click", () => openInTrade("Divine Orb"));
      return;
    }

    strip.innerHTML = hero.map((item) => {
      const ch = Number(item.totalChange || 0);
      const cls = ch > 0.5 ? "pos" : (ch < -0.5 ? "neg" : "eco-muted");
      const primaryStr = item.id === "divine"
        ? `${fmtPrice(item.exaltedValue)} Exalted`
        : (item.divineValue >= 1 ? `${fmtPrice(item.divineValue)} Divine` : `${fmtPrice(item.exaltedValue)} Exalted`);
      const subStr = `${fmtPrice(item.chaosValue)} Chaos`;
      const imgUrl = safeHttpsUrl(item.image);
      return `
        <div class="eco-hero-card" data-trade-name="${esc(item.name)}" title="Click to open ${esc(item.name)} in Trade Market">
          ${imgUrl ? `<img class="eh-img" src="${esc(imgUrl)}" alt="" />` : ""}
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

    strip.querySelectorAll(".eco-hero-card[data-trade-name]").forEach((el) => {
      el.addEventListener("click", () => {
        const name = el.getAttribute("data-trade-name");
        if (name) openInTrade(name);
      });
    });
  }

  function renderCategoryBar() {
    const bar = document.getElementById("ecoCatBar");
    if (!bar) return;
    bar.innerHTML = (ecoState.categories || []).map((c) =>
      `<button class="eco-cat-pill ${c.id === ecoState.category ? "active" : ""}" data-cat="${esc(c.id)}" type="button">${esc(c.label)}</button>`
    ).join("");
    bar.querySelectorAll(".eco-cat-pill").forEach((btn) => {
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
    const countEl = document.getElementById("ecoRowCount");
    if (!wrap) return;
    if (ecoState.loadingEco && !ecoState.overview) {
      if (countEl) countEl.textContent = "";
      wrap.innerHTML = `<div class="eco-empty">Loading live PoE 2 economy prices…</div>`;
      return;
    }
    if (ecoState.ecoError) {
      if (countEl) countEl.textContent = "";
      wrap.innerHTML = `<div class="eco-empty neg">Could not load economy data: ${esc(ecoState.ecoError)}</div>`;
      return;
    }
    const rawItems = (ecoState.overview && ecoState.overview.items) || [];
    const q = (ecoState.search || "").trim().toLowerCase();
    const filtered = q ? rawItems.filter((it) => (it.name || "").toLowerCase().includes(q)) : rawItems.slice();

    const col = ecoState.sortCol;
    const dir = ecoState.sortDir;
    filtered.sort((a, b) => {
      if (col === "name") return dir * String(a.name).localeCompare(String(b.name));
      return dir * ((Number(a[col]) || 0) - (Number(b[col]) || 0));
    });

    if (countEl) {
      countEl.textContent = `${filtered.length} of ${rawItems.length} items`;
    }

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
            ${th("volume", "Volume", "num")}
            <th class="num">Market</th>
          </tr>
        </thead>
        <tbody>
          ${filtered.map((it) => {
            const ch = Number(it.totalChange || 0);
            const chCls = ch > 0.5 ? "pos" : (ch < -0.5 ? "neg" : "eco-muted");
            const imgUrl = safeHttpsUrl(it.image);
            return `
              <tr>
                <td class="eco-item-cell">
                  ${imgUrl ? `<img class="eco-icon" src="${esc(imgUrl)}" loading="lazy" alt="" />` : ""}
                  <span class="eco-item-name">${esc(it.name)}</span>
                </td>
                <td class="num eco-ex">${fmtPrice(it.exaltedValue)}</td>
                <td class="num eco-div">${fmtPrice(it.divineValue)}</td>
                <td class="num">${fmtPrice(it.chaosValue)}</td>
                <td>${renderSparklineSVG(it.sparkline, ch)}</td>
                <td class="num ${chCls}">${ch > 0 ? "+" : ""}${ch.toFixed(1)}%</td>
                <td class="num eco-muted">${fmtPrice(it.volume)}</td>
                <td class="num"><button class="poe-btn xs gold eco-trade-btn" type="button" data-name="${esc(it.name)}">Trade →</button></td>
              </tr>
            `;
          }).join("")}
        </tbody>
      </table>
    `;

    wrap.querySelectorAll("th.eco-sort").forEach((el) => {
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

    wrap.querySelectorAll(".eco-trade-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const name = btn.getAttribute("data-name") || "";
        if (name) openInTrade(name);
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
    setLeague(league, silent = false) {
      const next = String(league || "").trim();
      if (!next || next === ecoState.league) return;
      ecoState.league = next;
      const sel = document.getElementById("ecoLeagueSelect");
      if (sel && Array.from(sel.options).some((o) => o.value === next)) {
        sel.value = next;
      }
      if (ecoState.initialized && !silent) {
        loadEconomy(true);
      } else if (ecoState.initialized) {
        ecoState.overview = null;
      }
    },
    getRates() {
      return ecoState.overview ? { league: ecoState.league, rates: ecoState.overview.rates || {} } : null;
    },
  };
})();
