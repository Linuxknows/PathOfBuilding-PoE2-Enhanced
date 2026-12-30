<p align="center">
  <img src="docs/icon.png" alt="Plan of Exile 2" width="148" />
</p>

<h1 align="center">Plan of Exile 2 (<code>v2.2.0</code>)</h1>

<p align="center">
  <strong>Standalone native dark gothic desktop build planner for Path of Exile 2 — powered by a live LuaJIT PoB2 calculation engine.</strong>
</p>

<p align="center">
  <a href="https://github.com/Linuxknows/Plan-of-Exile-2/releases/download/v2.2.0/Plan-of-Exile-2-v2.2.0-Windows.exe"><img src="https://img.shields.io/badge/Windows-x64%20.exe%20Installer-0078D6?style=for-the-badge&logo=windows&logoColor=white" alt="Download for Windows" /></a>
  <a href="https://github.com/Linuxknows/Plan-of-Exile-2/releases/download/v2.2.0/Plan-of-Exile-2-v2.2.0-macOS.zip"><img src="https://img.shields.io/badge/macOS-Apple%20Silicon%20%26%20Intel%20.app-111111?style=for-the-badge&logo=apple&logoColor=white" alt="Download for macOS" /></a>
  <a href="https://github.com/Linuxknows/Plan-of-Exile-2/releases/download/v2.2.0/Plan-of-Exile-2-v2.2.0-Linux.zip"><img src="https://img.shields.io/badge/Linux-x86__64%20Native%20GTK4%20App-FCC624?style=for-the-badge&logo=linux&logoColor=black" alt="Download for Linux" /></a>
</p>

<p align="center">
  <a href="https://github.com/Linuxknows/Plan-of-Exile-2/releases/tag/v2.2.0"><img src="https://img.shields.io/badge/Release-v2.2.0-c89e52?style=flat-square" alt="Release v2.2.0" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-3fb950?style=flat-square" alt="MIT License" /></a>
  <a href="https://linuxknows.github.io/Plan-of-Exile-2/"><img src="https://img.shields.io/badge/Website-Landing%20Page-2c3549?style=flat-square" alt="Landing Page" /></a>
</p>

---

## Why Plan of Exile 2?

| Capability | Plan of Exile 2 (`v2.2.0`) | Stock PoB2 |
| :--- | :--- | :--- |
| **Desktop UI & Theme** | Authentic **PoE 2 Gothic Carved-Stone & Burnished Gold** native desktop app (`~2s` warm LuaJIT boot, `~10–20ms` live recalcs, **ETag** caching) + **optional Classic PoB2 mode** | Classic legacy window UI only |
| **Equipment & Live Cost Popups** | **1:1 PoE 2 Carved-Stone Paper Doll**, glowing Rune/Soul Core socket medallions, full-width 3-Charm bar, Weapon Set `I ↔ II`, smooth `(min–max)` roll sliders, **live average market cost in every item/rune/idol/gem hover popup** (`Trade2` + `poe.ninja`), **My Stash upgrade badges**, **`📌 Pin Baseline`**, & full live hover comparison | Text-list slot dropdowns without visual paper doll, market cost tooltips, or live hover comparison |
| **AoE & DoT Calculators** | Dedicated **Live AoE / Pack Clear Damage Calculator** (pack size `1–30`, overlap `1×–10×`, live radius/area/Fork/Chain/Pierce reach) + full **Bleed DoT (`8s` base + Aggravated `2×`) / Poison / Ignite** breakdowns | Single-target stats only without pack-clear AoE calculator |
| **32 Archetypes & Cost/ROI** | Dedicated **Archetypes** tab covering **all 10 classes, 27 ascendancies, 32 PoE 2 `1.0` archetypes × 7 stages (`Lv 15 → 95`)** with **Build Transition Cost & Value ROI Calculator** (exact PoE 2 passive respec gold curve, live skills/links/Lineage pricing, gear/unique diffs, `DPS/Div` ROI sorting), dual SVG DPS/EHP charts, live **`★ Your Build`** overlay, & 3-way compare | Not available |
| **Dedicated Trade Market** | Separate full-width **Trade** tab (68 official PoE 2 categories, **9,400+ searchable Stat Filters**, DPS/Defence/Buyout/Misc filters, server-side sorting + **`⚡ Compare All Visible`** live PoB2 upgrade sorting) + dedicated **Economy** (`poe.ninja`) tab | External browser trade workflow |
| **Skill & Support Slots** | **1:1 PoE 2 `G`-screen Skill Slots** with 5-socket linked support bars, **Combo Full DPS** bar, **Spirit Reservation breakdown popover**, drag-and-drop slotting, & strict `1.0` gem filtering | Plain nested skill group lists |
| **Passive Tree & Calcs** | **1:1 official PoE 2 `1_0` sprite tree** with curved orbital arcs, cascading path tooltips, point budget & quick search pills, **Locked Node / Delirium Anoint unlock guide**, plus **Calcs Stat Scaling Weights** ("Next Best Stat") & clickable jewels | Standard tree/calcs without anoint unlock guide or stat weights |
| **Security & Reliability** | Hardened localhost-only server (strict `Host`/`Origin`/`Sec-Fetch-Site`/`Content-Type` CSRF & DNS-rebinding guards, SSRF & zlib-bomb protection, `0600` atomic OAuth token & XML saves, RPC deadlock timeout) | Desktop client only |
| **Cross-Platform Builds** | **Native Windows `.exe`**, **Universal macOS `.app` (Apple Silicon & Intel)**, and **Linux GTK4 / WebKitGTK 6.0** installers | Primarily Windows-focused packaging |

---

## Download & Quick Install

Download the single installer for your OS from the **[v2.2.0 Release](https://github.com/Linuxknows/Plan-of-Exile-2/releases/tag/v2.2.0)** (3 builds total — Windows, macOS, and Linux):

| Operating System | Direct Download | How to Install & Run |
| :--- | :--- | :--- |
| **Windows 10 / 11 (x64)** | [**`Plan-of-Exile-2-v2.2.0-Windows.exe`**](https://github.com/Linuxknows/Plan-of-Exile-2/releases/download/v2.2.0/Plan-of-Exile-2-v2.2.0-Windows.exe) | Double-click the `.exe` — dark PoE 2 OSD installer sets up **Plan of Exile 2** with Desktop & Start Menu shortcuts (no Python or LuaJIT required) and an optional checkbox for Classic PoB2 Enhanced. |
| **macOS (Apple Silicon & Intel)** | [**`Plan-of-Exile-2-v2.2.0-macOS.zip`**](https://github.com/Linuxknows/Plan-of-Exile-2/releases/download/v2.2.0/Plan-of-Exile-2-v2.2.0-macOS.zip) | Unzip and double-click **`Install Plan of Exile 2.command`** — auto-detects Apple Silicon (`arm64`) or Intel (`x64`), clears quarantine, installs to Applications, and optionally installs Classic PoB2 Enhanced. |
| **Linux (x86_64)** | [**`Plan-of-Exile-2-v2.2.0-Linux.zip`**](https://github.com/Linuxknows/Plan-of-Exile-2/releases/download/v2.2.0/Plan-of-Exile-2-v2.2.0-Linux.zip) | Unzip and run `./install.sh` — native dark GTK4 OSD installer with an optional checkbox to also install Classic PoB2 Enhanced (`pob2`). |

> **Optional Classic Mode (Not Mandatory):** Every installer sets up **Plan of Exile 2** by default and lets you optionally opt in to **Classic Path of Building (PoE2) Enhanced** (the classic PoB2 window with `Gear Planner` & `Skill Slots` tabs) side-by-side.

### Linux Quick Install Commands

```bash
unzip Plan-of-Exile-2-v2.2.0-Linux.zip
cd Plan-of-Exile-2
./install.sh
```

- Launch **Plan of Exile 2** with `plan-of-exile-2` or from your desktop application menu.
- If you opted into Classic mode, launch it with `pob2`.

---

## Screenshots

### 1:1 Gothic Carved-Stone Paper Doll, Live Market Cost Popups, AoE Calculator & Roll Editor
![Gothic Carved-Stone Equipment Paper Doll, Live Market Cost Hover Popup, AoE Calculator & Roll Editor](docs/screenshots/equipment-studio.png)

### Archetypes & Build Transition Cost / Value ROI Calculator — All 32 PoE 2 1.0 Archetypes (`Lv 15 → 95`)
![32 PoE 2 1.0 Archetypes with Build Transition Cost, Passive Respec Gold Curve & Value ROI Calculator](docs/screenshots/archetypes.png)

### Dedicated In-Game PoE 2 Trade Market — 68 Categories, 9,423 Stat Filters & Live Build Compare
![Dedicated In-Game PoE 2 Trade Market with 9,423 Stat Filters, Instant Buyout & Live PoB2 Upgrade Compare](docs/screenshots/trade-market.png)

### 1:1 Official Sprite Path of Exile 2 Passive Tree, Curved Arcs & Locked Node / Anoint Guide
![1:1 Official Sprite Path of Exile 2 Passive Tree & Delirium Anoint / Locked Node Guide](docs/screenshots/passive-tree.png)

### Skills & Weapons — Linked 5-Socket Support Bars, Combo Full DPS & Spirit Breakdown
![Skills & Weapons — Linked 5-Socket Support Bars, Combo Full DPS & PoE 2 Gem Tooltips](docs/screenshots/skills-weapons.png)

### Calcs & Notes — Live AoE Pack Clear, Stat Scaling Weights, Ailments & Defence Breakdown
![Calcs & Notes — Live AoE Pack Clear, Stat Scaling Weights, Ailments & Defence Breakdown](docs/screenshots/calcs-notes.png)

---

## Feature Breakdown

### Standalone Native Desktop App (`studio/`)
- **Persistent Live LuaJIT Engine (`studio/pob_engine.lua`):** Native desktop shell (Windows WebView2, macOS WKWebView, Linux GTK4 / WebKitGTK 6.0) backed by a warm LuaJIT PoB2 process (`~2s` boot, `~10–20ms` live recalculations, `ETag` caching, and `4×` faster build loading).
- **Authentic PoE 2 Gothic Paper Doll & Dedicated Roll/Socket Editor:** Carved-stone gothic relief backdrop, official `poe2db.tw` item & rune artwork (cached locally), Weapon Set `I ↔ II` swapping, full-width 3-Charm bar, Active Flask/Charm toggles, glowing `30px` Rune/Soul Core drag-and-drop medallions, smooth in-place `(min–max)` roll sliders, **My Stash live upgrade badges**, **`📌 Pin Baseline`**, and conditional `(if / while / against)` item toggles.
- **Live AoE / Pack Clear Calculator + Full Hover Comparison:** Split **Hit DPS** vs **Damage Over Time (Poison / Max-Stack Poison / Bleed `8s` + Aggravated `2×` / Ignite)**, **AoE / Pack Clear DPS** (pack size `1–30`, overlap `1×–10×`, live radius/area/Fork/Chain/Pierce reach), **Max Life / Armour / Evasion / ES / Block / Deflect / Resistances `(+OverCap%)` / Life, Mana & ES Regen / Total EHP**, plus full live hover deltas across **My Stash**, **Gear Catalog**, **Runes & Cores**, **Skills**, **Passive Tree**, and **Trade Market**.
- **Live Market Cost Hover Popups (`studio/economy_api.py`, `studio/web/app.js`, `studio/web/skills_view.js`):** Hover any gear piece, Rune, Soul Core, Idol, Uncut Skill/Spirit/Support gem, or Lineage Support Gem to see its **live average market cost** (trimmed live PoE 2 Trade2 average for Uniques/Relics, live `poe.ninja` average across 530+ items, live-rate-calibrated Rare tier estimator, plus exact value of socketed Runes/Cores).
- **32-Archetype Progression & Build Transition Cost / Value ROI Calculator (`studio/web/archetypes_view.js`):** Covers **all 10 PoE 2 `1.0` classes, all 27 ascendancies, and 32 archetypes × 7 level intervals (`Lv 15 → 95`, 224 stages)** with an interactive **Build Transition Cost & Value ROI Calculator** measuring your active character against any target archetype across **Passive Tree Reallocation** (exact PoE 2 Hooded One/Doryani gold curve with `1×` standard, `0.5×` attribute, and `5×` ascendancy sliders), **Skills, Supports, Links & Lineage Capstones** (live `poe.ninja` prices), and **New Gear & Chase Uniques** (`💰 Price-Check Uniques Live`, `Owned` checkboxes, inline Exalted overrides, `DPS/Div` ROI sorting, and Compare table Cost/ROI rows), alongside dual interactive SVG DPS/EHP charts and Auto-Match.
- **Dedicated In-Game PoE 2 Trade Market & Separate Economy Tab (`studio/economy_api.py`, `studio/web/trade_view.js`, `studio/web/economy_view.js`):** Full-width **Trade** tab with 68 official PoE 2 categories, **9,423 searchable Stat Filters**, DPS/Defence/Sockets/Buyout/Price/Indexed filters, server-side sorting, **`⚡ Compare All Visible`** live PoB2 upgrade sorting, `Equip Now`, `+ Stash`, and `Copy Whisper` — paired with a dedicated full-width **Economy** (`poe.ninja`) tab across 12 currency/item categories with 7-day SVG sparklines.
- **1:1 Official Sprite Passive Tree (`studio/tree_assets.py` + `studio/web/tree_view.js`):** Packs official PoE 2 `1_0` `.dds.zst` sprites into cached WebP atlases (`725` active icons, `684` disabled icons, `421` frames/rings, `41` class medallions) with curved orbital connectors, point budget & quick search pills, cascading multi-node path tooltips, **Locked Node Unlock Guide** (Act 1–5 Campaign Quests, Trial of the Sekhemas / Trial of Chaos, Oracle/Constraint passives, Delirium Distilled Emotion anoints), `STR/DEX/INT` travel switching, and scored Notable/Keystone suggestions.
- **PoE 2 Skills & Weapons (`studio/web/skills_view.js`):** Weapon & Item-Granted Skills plus Active/Spirit Skills with linked 5-socket drag-and-drop support bars, **Combo Full DPS** bar, **Spirit Reservation breakdown popover**, per-socket replacement scoring, auto-suggested Supports & Spirit Buffs, and floating PoE 2 Gem Hover Tooltips.
- **Calcs & Notes, Importer, Security Hardening & Debugger:** Full offence/defence breakdown, **Stat Scaling Weights ("Next Best Stat")**, clickable jewel inspection, XML-persisted Build Notes, official PoE 2 Account OAuth + Share Code / `pobb.in` / XML importer (`studio/poe_importer.py`), Undo/Redo (`Ctrl+Z` / `Ctrl+Y`), hardened localhost security (`Host`/`Origin`/`Sec-Fetch-Site` CSRF & DNS-rebinding guards, SSRF/zlib-bomb caps, `0600` atomic OAuth & XML saves), and built-in Studio Debugger (`Debug` drawer with RPC profiler & Unsupported Mod Audit).

### PoE 2 `1.0` Engine & Classic Enhanced Highlights
- **PoE 2 `1.0` Calculation & Mod Support:** Audited `CalcOffence`, `CalcDefence`, `CalcPerform`, `CalcSetup`, `ModParser`, `SkillStatMap`, and `StatDescriber` — taking unsupported gems from **`134 → 0`** and unparsed runes from **`7 → 0`**, plus fixing Repeats (`Lioneye's Glare`, `AttackRepeatChance`, `SpellRepeatChance`, `SpellEchoChance`), Lucky Hit / Lucky Crit flags, `Giant's Blood`, Titan's `Mountain Splitter`, and multi-part Totem/Minion/Meta skill DPS resolution.
- **Clean `1.0` vs `Beta` Separation:** Pre-1.0 gems, unobtainable uniques, legacy unique variants, and `0.1–0.5` passive trees are cleanly separated behind opt-in `Beta` toggles while preserving legacy XML build compatibility.
- **Classic Enhanced Tabs (`src/Classes/SkillSlotsTab.lua` & `src/Classes/PlannerTab.lua`):** Optional Classic PoB2 mode includes the in-game `G`-screen Skill Slots tab, Gear & Tree Planner with 60+ `1.0` rare templates, drag-and-drop equipping/swapping, and UTF-8 / resize stability fixes.
- **Automated Headless Verification Suite:** Run `luajit spec/run_headless_specs.lua` to verify calculations, `1.0` vs `Beta` separation, and drag-and-drop behavior end-to-end.

---

## Upstream & Credits

**Plan of Exile 2** is an independent open-source variant built on [PathOfBuildingCommunity/PathOfBuilding-PoE2](https://github.com/PathOfBuildingCommunity/PathOfBuilding-PoE2) (`dev` @ `253ac8a`), the community fork of [Openarl/PathOfBuilding](https://github.com/Openarl/PathOfBuilding) originally created by **David Gowor (Openarl)**. Optional Linux and macOS Classic PoB2 bundles package [rusty-path-of-building](https://github.com/meehl/rusty-path-of-building).

Licensed under the **[MIT License](LICENSE)** — see **[THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)** for third-party component and font licenses. Full changelog history is in [CHANGELOG.md](CHANGELOG.md) and contribution guidelines are in [CONTRIBUTING.md](CONTRIBUTING.md). Not officially affiliated with Grinding Gear Games or Path of Building Community.
