// Path of Exile 2 — Build Studio: Calcs Breakdown, Tree Jewels & Build Notes View
// Mirrors original PoB2 CalcsTab + NotesTab with live engine breakdown & XML-persisted notes.
(function () {
  const B = () => window.StudioBridge;
  const esc = (s) => (B()?.esc ? B().esc(s) : String(s ?? ""));
  const fmtNum = (n) => (B()?.fmtNum ? B().fmtNum(n) : String(Math.round(Number(n) || 0)));

  const cv = {
    rootEl: null,
    initialized: false,
    lastRev: null,
    calcs: null,
    notesText: "",
    notesLoadedForBuild: null,
    loading: false,
  };

  function injectStyles() {
    if (document.getElementById("cv-styles")) return;
    const style = document.createElement("style");
    style.id = "cv-styles";
    style.textContent = `
      .cv-shell {
        display: grid;
        grid-template-columns: minmax(0, 1.35fr) minmax(300px, 0.85fr);
        gap: 10px;
        height: 100%;
        padding: 10px;
        overflow: hidden;
      }
      .cv-col {
        display: flex;
        flex-direction: column;
        gap: 10px;
        min-height: 0;
        overflow-y: auto;
        padding-right: 2px;
      }
      .cv-card {
        background: linear-gradient(180deg, #131620 0%, #0d0f16 100%);
        border: 1px solid var(--border-dim);
        border-radius: 6px;
        padding: 10px 12px;
      }
      .cv-card-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        margin-bottom: 8px;
        padding-bottom: 6px;
        border-bottom: 1px solid rgba(200, 168, 100, 0.2);
      }
      .cv-card-title {
        font-family: Georgia, serif;
        font-size: 13px;
        font-weight: 700;
        color: var(--gold-bright);
        letter-spacing: 0.3px;
      }
      .cv-table {
        width: 100%;
        border-collapse: collapse;
        font-size: 11.5px;
        font-variant-numeric: tabular-nums;
      }
      .cv-table th {
        text-align: right;
        color: var(--text-dim);
        font-size: 10px;
        text-transform: uppercase;
        letter-spacing: 0.4px;
        padding: 4px 6px;
        border-bottom: 1px solid var(--border-dim);
      }
      .cv-table th:first-child, .cv-table td:first-child { text-align: left; }
      .cv-table td {
        text-align: right;
        padding: 4px 6px;
        border-bottom: 1px solid rgba(255, 255, 255, 0.04);
      }
      .cv-grid-2 {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 8px;
      }
      .cv-stat-box {
        background: #0b0d14;
        border: 1px solid rgba(255, 255, 255, 0.06);
        border-radius: 5px;
        padding: 7px 9px;
      }
      .cv-stat-box h4 {
        margin: 0 0 5px 0;
        font-size: 10.5px;
        text-transform: uppercase;
        letter-spacing: 0.4px;
        color: var(--gold-bright);
      }
      .cv-kv {
        display: flex;
        justify-content: space-between;
        gap: 8px;
        font-size: 11.5px;
        padding: 2px 0;
        font-variant-numeric: tabular-nums;
      }
      .cv-kv .k { color: var(--text-muted); }
      .cv-kv .v { color: var(--text-main); font-weight: 600; }
      .cv-jewel-list { display: flex; flex-direction: column; gap: 6px; }
      .cv-jewel-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 6px 8px;
        border-radius: 5px;
        background: #0b0e16;
        border: 1px solid var(--border-dim);
        font-size: 11.5px;
      }
      .cv-notes-area {
        width: 100%;
        min-height: 260px;
        flex: 1;
        resize: vertical;
        background: #090b10;
        color: var(--text-main);
        border: 1px solid var(--border-dim);
        border-radius: 5px;
        padding: 10px;
        font-family: ui-monospace, "Cascadia Code", monospace;
        font-size: 12px;
        line-height: 1.45;
      }
      .cv-notes-area:focus { outline: none; border-color: var(--border-gold); }
    `;
    document.head.appendChild(style);
  }

  function buildShell() {
    cv.rootEl.innerHTML = `
      <div class="cv-shell">
        <div class="cv-col">
          <div class="cv-card">
            <div class="cv-card-head">
              <span class="cv-card-title">Offence Breakdown — Damage Types &amp; Ailments</span>
              <button class="poe-btn xs" id="cvRefreshBtn">↻ Refresh</button>
            </div>
            <div id="cvOffenceBody"><div class="hint-line">Loading calculation breakdown…</div></div>
          </div>

          <div class="cv-card">
            <div class="cv-card-head">
              <span class="cv-card-title">Defence &amp; Recovery Breakdown</span>
            </div>
            <div id="cvDefenceBody"><div class="hint-line">Loading defence breakdown…</div></div>
          </div>
        </div>

        <div class="cv-col">
          <div class="cv-card">
            <div class="cv-card-head">
              <span class="cv-card-title">Socketed Passive Tree Jewels</span>
              <span class="hint-line" id="cvJewelCount">0 sockets</span>
            </div>
            <div id="cvJewelsBody" class="cv-jewel-list"><div class="hint-line">No allocated jewel sockets detected.</div></div>
          </div>

          <div class="cv-card" style="display:flex;flex-direction:column;flex:1">
            <div class="cv-card-head">
              <span class="cv-card-title">Build Notes (Saved in Build XML)</span>
              <button class="poe-btn xs gold" id="cvSaveNotesBtn">Save Notes</button>
            </div>
            <textarea id="cvNotesArea" class="cv-notes-area" placeholder="Write leveling notes, upgrade targets, boss swaps, or crafting steps here…"></textarea>
          </div>
        </div>
      </div>
    `;

    cv.rootEl.querySelector("#cvRefreshBtn")?.addEventListener("click", () => loadAll(true));
    cv.rootEl.querySelector("#cvSaveNotesBtn")?.addEventListener("click", async () => {
      const text = cv.rootEl.querySelector("#cvNotesArea")?.value || "";
      try {
        await B().rpc("set_notes", { text });
        cv.notesText = text;
        B().showToast(`<span class="txt-pos">Saved Build Notes</span>`);
      } catch (_) {}
    });
  }

  function renderCalcs() {
    const c = cv.calcs;
    const offEl = cv.rootEl?.querySelector("#cvOffenceBody");
    const defEl = cv.rootEl?.querySelector("#cvDefenceBody");
    const jewEl = cv.rootEl?.querySelector("#cvJewelsBody");
    const jCnt = cv.rootEl?.querySelector("#cvJewelCount");
    if (!offEl || !defEl) return;

    if (!c) {
      offEl.innerHTML = `<div class="hint-line">Calculation breakdown unavailable.</div>`;
      return;
    }

    const off = c.offence || {};
    const dmgTypes = off.damageTypes || [];
    const typeColors = {
      Physical: "#d8d3c8",
      Fire: "#ee7d58",
      Cold: "#6cbef0",
      Lightning: "#f0db6e",
      Chaos: "#d07ef2",
    };

    const dmgTableHtml = dmgTypes.length
      ? `
        <table class="cv-table">
          <thead><tr><th>Damage Type</th><th>Min</th><th>Max</th><th>Avg Hit</th><th>Share</th></tr></thead>
          <tbody>
            ${dmgTypes.map((r) => `
              <tr>
                <td style="color:${typeColors[r.type] || "#ddd"};font-weight:700">${esc(r.type)}</td>
                <td>${fmtNum(r.min)}</td>
                <td>${fmtNum(r.max)}</td>
                <td><b>${fmtNum(r.avg)}</b></td>
                <td>${r.sharePct != null ? `${Number(r.sharePct).toFixed(1)}%` : "—"}</td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      `
      : `<div class="hint-line">No hit damage components for this skill.</div>`;

    const ail = off.ailments || {};
    const psn = ail.poison || {};
    const bld = ail.bleed || {};
    const ign = ail.ignite || {};
    const imp = ail.impale || {};
    offEl.innerHTML = `
      ${dmgTableHtml}
      <div class="cv-grid-2" style="margin-top:9px">
        <div class="cv-stat-box">
          <h4>Hit &amp; Rate Multipliers</h4>
          <div class="cv-kv"><span class="k">Combined DPS</span><span class="v" style="color:var(--gold-bright)">${fmtNum(off.combinedDps)}</span></div>
          <div class="cv-kv"><span class="k">Hit DPS</span><span class="v">${fmtNum(off.hitDps)}</span></div>
          <div class="cv-kv"><span class="k">Average Damage</span><span class="v">${fmtNum(off.avgDamage ?? off.avgHit)}</span></div>
          <div class="cv-kv"><span class="k">Attack / Cast Rate</span><span class="v">${Number(off.speed || 0).toFixed(2)} / sec</span></div>
          ${(off.repeats || 1) > 1 ? `<div class="cv-kv"><span class="k">Repeats / Action</span><span class="v" style="color:var(--gold-bright)">${Number(off.repeats).toFixed(2)}×</span></div>` : ""}
          <div class="cv-kv"><span class="k">Crit Chance × Multi</span><span class="v">${Number(off.critChance || 0).toFixed(1)}% × ${Math.round((off.critMulti || 1) * 100)}%</span></div>
          <div class="cv-kv"><span class="k">Hit Chance</span><span class="v">${Math.round(off.hitChance || 0)}%</span></div>
          ${(off.cost?.mana || 0) > 0 ? `<div class="cv-kv"><span class="k">Mana Cost / sec</span><span class="v pob-c-mana">${Math.round(off.cost.mana)} (${Number(off.cost.manaPerSec || 0).toFixed(1)}/s)</span></div>` : ""}
        </div>
        <div class="cv-stat-box">
          <h4>Ailments &amp; Damage Over Time</h4>
          <div class="cv-kv"><span class="k">Total DoT DPS</span><span class="v" style="color:#d07ef2">${fmtNum(off.dotDps)}</span></div>
          <div class="cv-kv"><span class="k">Poison DPS (Current / Max)</span><span class="v">${fmtNum(psn.dps ?? ail.poisonDps)} / ${fmtNum(psn.maxStackDps ?? ail.poisonMaxStackDps)}</span></div>
          <div class="cv-kv"><span class="k">Poison Stacks / Duration</span><span class="v">${Math.round(psn.maxStacks ?? ail.poisonStacksMax ?? 0)}× · ${Number(psn.duration ?? ail.poisonDuration ?? 0).toFixed(2)}s (${Math.round(psn.chance ?? ail.poisonChance ?? 0)}%)</span></div>
          <div class="cv-kv"><span class="k">Bleed DPS / Chance</span><span class="v">${fmtNum(bld.dps ?? ail.bleedDps)} (${Math.round(bld.chance ?? ail.bleedChance ?? 0)}%)</span></div>
          <div class="cv-kv"><span class="k">Ignite DPS / Chance</span><span class="v">${fmtNum(ign.dps ?? ail.igniteDps)} (${Math.round(ign.chance ?? ail.igniteChance ?? 0)}%)</span></div>
          <div class="cv-kv"><span class="k">Impale DPS / Chance</span><span class="v">${fmtNum(imp.dps ?? ail.impaleDps)} (${Math.round(imp.chance ?? 0)}%)</span></div>
        </div>
      </div>
    `;

    const def = c.defence || {};
    const life = def.life || {};
    const es = def.es || {};
    const mana = def.mana || {};
    const spirit = def.spirit || {};
    const armour = def.armour || {};
    const evasion = def.evasion || {};
    const defl = def.deflection || {};
    const blk = def.block || {};
    const reg = def.regen || {};
    const lch = def.leech || {};
    const res = def.resists || {};
    const mh = def.maxHits || {};
    defEl.innerHTML = `
      <div class="cv-grid-2">
        <div class="cv-stat-box">
          <h4>Pools &amp; Recovery</h4>
          <div class="cv-kv"><span class="k">Max Life (% Inc)</span><span class="v pob-c-life">${fmtNum(life.total ?? def.life)}${life.incPct ? ` (${life.incPct > 0 ? "+" : ""}${Math.round(life.incPct)}%)` : ""}</span></div>
          <div class="cv-kv"><span class="k">Life Regen / Leech</span><span class="v">${Number(reg.life ?? def.lifeRegen ?? 0).toFixed(1)}/s · ${Number(lch.lifeRate ?? def.lifeLeechRate ?? 0).toFixed(1)}/s</span></div>
          <div class="cv-kv"><span class="k">Energy Shield (% Inc)</span><span class="v pob-c-es">${fmtNum(es.total ?? def.es)}${es.incPct ? ` (+${Math.round(es.incPct)}%)` : ""}</span></div>
          <div class="cv-kv"><span class="k">ES Regen / Recharge</span><span class="v">${Number(reg.es ?? def.esRegen ?? 0).toFixed(1)}/s · ${Number(es.recharge ?? def.esRecharge ?? 0).toFixed(1)}/s</span></div>
          <div class="cv-kv"><span class="k">Mana / Regen</span><span class="v pob-c-mana">${fmtNum(mana.total ?? def.mana)} (${Number(reg.mana ?? def.manaRegen ?? 0).toFixed(1)}/s)</span></div>
          <div class="cv-kv"><span class="k">Spirit (Unreserved / Total)</span><span class="v pob-c-spirit">${Math.round(spirit.unreserved ?? def.spiritUnreserved ?? 0)} / ${Math.round(spirit.total ?? def.spirit ?? 0)}</span></div>
        </div>
        <div class="cv-stat-box">
          <h4>Mitigation, Avoidance &amp; Max Hits</h4>
          <div class="cv-kv"><span class="k">Total EHP</span><span class="v" style="color:var(--gold-bright)">${fmtNum(def.ehp)}</span></div>
          <div class="cv-kv"><span class="k">Armour / Phys DR</span><span class="v">${fmtNum(armour.total ?? def.armour)} (${Math.round(armour.physDr ?? def.physDr ?? 0)}%)</span></div>
          <div class="cv-kv"><span class="k">Evasion / Evade Chance</span><span class="v pob-c-evasion">${fmtNum(evasion.total ?? def.evasion)} (${Math.round(evasion.evadeChance ?? def.evadeChance ?? 0)}%)</span></div>
          <div class="cv-kv"><span class="k">Deflection / Block</span><span class="v">${fmtNum(defl.rating ?? def.deflectionRating)} (${Math.round(defl.chance ?? def.deflectChance ?? 0)}%) · ${Math.round(blk.attack ?? def.blockChance ?? 0)}% Blk</span></div>
          <div class="cv-kv"><span class="k">Phys / Chaos Max Hit</span><span class="v">${fmtNum(mh.phys)} / ${fmtNum(mh.chaos)}</span></div>
          <div class="cv-kv"><span class="k">Fire / Cold / Light Max Hit</span><span class="v">${fmtNum(mh.fire)} / ${fmtNum(mh.cold)} / ${fmtNum(mh.lightning)}</span></div>
          <div class="cv-kv"><span class="k">Resists (F / C / L / Ch)</span><span class="v">${Math.round(res.fire || 0)}% / ${Math.round(res.cold || 0)}% / ${Math.round(res.lightning || 0)}% / ${Math.round(res.chaos || 0)}%</span></div>
        </div>
      </div>
    `;

    const jewels = c.jewelSockets || [];
    if (jCnt) jCnt.textContent = `${jewels.length} allocated socket${jewels.length === 1 ? "" : "s"}`;
    if (jewEl) {
      jewEl.innerHTML = jewels.length
        ? jewels.map((j) => `
            <div class="cv-jewel-row">
              <div>
                <div style="font-weight:700" class="${j.item ? `txt-${esc(j.item.rarity || "RARE")}` : ""}">
                  ${j.item ? esc(j.item.title || j.item.name) : "Empty Jewel Socket"}
                </div>
                <div class="hint-line">${esc(j.slotName)}${j.item?.baseName ? ` · ${esc(j.item.baseName)}` : ""}</div>
              </div>
              <span class="type-pill">${j.item ? "Socketed" : "Empty"}</span>
            </div>
          `).join("")
        : `<div class="hint-line">No allocated Passive Tree Jewel Sockets in this build yet.</div>`;
    }
  }

  async function loadAll(force = false) {
    if (!cv.initialized || cv.loading) return;
    const st = B().getState?.();
    const rev = st?.outputRevision ?? 0;
    const bName = st?.buildName || "";
    if (!force && cv.lastRev === rev && cv.calcs) {
      renderCalcs();
      return;
    }
    cv.loading = true;
    try {
      const promises = [B().rpcQuiet("get_calcs_breakdown", {})];
      if (force || cv.notesLoadedForBuild !== bName) {
        promises.push(B().rpcQuiet("get_notes", {}));
      }
      const [calcsRes, notesRes] = await Promise.all(promises);
      cv.calcs = calcsRes;
      cv.lastRev = rev;
      if (notesRes != null) {
        cv.notesText = notesRes.text || "";
        cv.notesLoadedForBuild = bName;
        const ta = cv.rootEl?.querySelector("#cvNotesArea");
        if (ta) ta.value = cv.notesText;
      }
      renderCalcs();
    } catch (_) {
    } finally {
      cv.loading = false;
    }
  }

  function init(rootEl) {
    if (!rootEl) return;
    cv.rootEl = rootEl;
    injectStyles();
    buildShell();
    cv.initialized = true;
  }

  function render() {
    if (!cv.initialized) return;
    loadAll(false);
  }

  window.CalcsView = { init, render };
})();
