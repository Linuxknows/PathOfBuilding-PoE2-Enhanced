<p align="center">
  <img src="docs/icon.png" alt="Plan of Exile 2" width="148" />
</p>

<h1 align="center">Plan of Exile 2 (<code>v2.0.0</code>)</h1>

<p align="center">
  <strong>Standalone native dark desktop build planner for Path of Exile 2 — powered by a live LuaJIT PoB2 calculation engine.</strong>
</p>

<p align="center">
  <a href="https://github.com/Linuxknows/Plan-of-Exile-2/releases/download/v2.0.0-enhanced/Plan-of-Exile-2-v2.0.0-Windows.exe"><img src="https://img.shields.io/badge/Windows-x64%20.exe%20Installer-0078D6?style=for-the-badge&logo=windows&logoColor=white" alt="Download for Windows" /></a>
  <a href="https://github.com/Linuxknows/Plan-of-Exile-2/releases/download/v2.0.0-enhanced/Plan-of-Exile-2-v2.0.0-macOS.zip"><img src="https://img.shields.io/badge/macOS-Apple%20Silicon%20%26%20Intel%20.app-111111?style=for-the-badge&logo=apple&logoColor=white" alt="Download for macOS" /></a>
  <a href="https://github.com/Linuxknows/Plan-of-Exile-2/releases/download/v2.0.0-enhanced/Plan-of-Exile-2-v2.0.0-Linux.zip"><img src="https://img.shields.io/badge/Linux-x86__64%20Native%20GTK4%20App-FCC624?style=for-the-badge&logo=linux&logoColor=black" alt="Download for Linux" /></a>
</p>

<p align="center">
  <a href="https://github.com/Linuxknows/Plan-of-Exile-2/releases/tag/v2.0.0-enhanced"><img src="https://img.shields.io/badge/Release-v2.0.0-c89e52?style=flat-square" alt="Release v2.0.0" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-3fb950?style=flat-square" alt="MIT License" /></a>
  <a href="https://linuxknows.github.io/Plan-of-Exile-2/"><img src="https://img.shields.io/badge/Website-Landing%20Page-2c3549?style=flat-square" alt="Landing Page" /></a>
</p>

---

## Why Plan of Exile 2?

| Capability | Plan of Exile 2 (`v2.0.0`) | Stock PoB2 |
| :--- | :--- | :--- |
| **Desktop UI & Theme** | Native dark PoE 2 desktop app (`~2s` warm LuaJIT boot, `~10–20ms` live recalcs) + **optional Classic PoB2 mode** | Classic legacy window UI only |
| **Equipment & Inventory** | **1:1 PoE 2 Paper Doll** + **backpack inventory grid**, official `poe2db.tw` artwork, Weapon Set `I ↔ II`, 3-Charm bar, drag-and-drop Rune/Soul Core socketing, roll sliders, & **full live hover comparison** | Text-list slot dropdowns without visual paper doll or backpack grid |
| **Skill & Support Slots** | **1:1 PoE 2 `G`-screen Skill Slots** with 5-socket linked support bars, drag-and-drop slotting/swapping, live Spirit meter, & scored Gem Cutter | Plain nested skill group lists |
| **Passive Tree** | **1:1 official PoE 2 `1_0` sprite tree** with curved orbital arcs, cascading path tooltips, `STR/DEX/INT` travel switching, & **Locked Node / Delirium Anoint unlock guide** | Standard PoB2 tree view without quest/anoint unlock guide |
| **Live Trade & Economy** | Built-in **Trade & Economy** tab (`poe.ninja` PoE 2 rates + official PoE 2 Trade search with **1-click Compare vs Build** & **+ Stash**) | External browser trade workflow |
| **PoE 2 `1.0` Mod Coverage** | Audited `1.0` engine: **`134 → 0` unsupported gems**, **`7 → 0` unparsed runes**, plus Repeats & Lucky Damage fixes | Pending upstream unsupported gems & runes |
| **`1.0` vs `Beta` Pool** | Clean **`1.0` vs `Beta` separation** (legacy gems, uniques, & `0.1–0.5` trees tucked behind opt-in toggles; full XML compatibility) | Mixed legacy/unobtainable entries in main pools |
| **Cross-Platform Builds** | **Native Windows `.exe`**, **Universal macOS `.app` (Apple Silicon & Intel)**, and **Linux GTK4 / WebKitGTK 6.0** installers | Primarily Windows-focused packaging |

---

## Download & Quick Install

Download the single installer for your OS from the **[v2.0.0 Release](https://github.com/Linuxknows/Plan-of-Exile-2/releases/tag/v2.0.0-enhanced)** (3 builds total — Windows, macOS, and Linux):

| Operating System | Direct Download | How to Install & Run |
| :--- | :--- | :--- |
| **Windows 10 / 11 (x64)** | [**`Plan-of-Exile-2-v2.0.0-Windows.exe`**](https://github.com/Linuxknows/Plan-of-Exile-2/releases/download/v2.0.0-enhanced/Plan-of-Exile-2-v2.0.0-Windows.exe) | Double-click the `.exe` — dark PoE 2 OSD installer sets up **Plan of Exile 2** with Desktop & Start Menu shortcuts (no Python or LuaJIT required) and an optional checkbox for Classic PoB2 Enhanced. |
| **macOS (Apple Silicon & Intel)** | [**`Plan-of-Exile-2-v2.0.0-macOS.zip`**](https://github.com/Linuxknows/Plan-of-Exile-2/releases/download/v2.0.0-enhanced/Plan-of-Exile-2-v2.0.0-macOS.zip) | Unzip and double-click **`Install Plan of Exile 2.command`** — auto-detects Apple Silicon (`arm64`) or Intel (`x64`), clears quarantine, installs to Applications, and optionally installs Classic PoB2 Enhanced. |
| **Linux (x86_64)** | [**`Plan-of-Exile-2-v2.0.0-Linux.zip`**](https://github.com/Linuxknows/Plan-of-Exile-2/releases/download/v2.0.0-enhanced/Plan-of-Exile-2-v2.0.0-Linux.zip) | Unzip and run `./install.sh` — native dark GTK4 OSD installer with an optional checkbox to also install Classic PoB2 Enhanced (`pob2`). |

> **Optional Classic Mode (Not Mandatory):** Every installer sets up **Plan of Exile 2** by default and lets you optionally opt in to **Classic Path of Building (PoE2) Enhanced** (the classic PoB2 window with `Gear Planner` & `Skill Slots` tabs) side-by-side.

### Linux Quick Install Commands

```bash
unzip Plan-of-Exile-2-v2.0.0-Linux.zip
cd Plan-of-Exile-2
./install.sh
```

- Launch **Plan of Exile 2** with `plan-of-exile-2` or from your desktop application menu.
- If you opted into Classic mode, launch it with `pob2`.

---

## Screenshots

### 1:1 Equipment Paper Doll, Backpack Grid, Sockets, Roll Ranges & Live Hover Comparison
![Equipment Paper Doll, Sockets, Roll Ranges & Live Hover Comparison](docs/screenshots/equipment-studio.png)

### 1:1 Official Sprite Path of Exile 2 Passive Tree, Curved Arcs & Locked Node / Anoint Guide
![1:1 Official Sprite Path of Exile 2 Passive Tree & Delirium Anoint / Locked Node Guide](docs/screenshots/passive-tree.png)

### Skills & Weapons — Linked 5-Socket Support Bars & PoE 2 Gem Hover Tooltips
![Skills & Weapons — Linked 5-Socket Support Bars & PoE 2 Gem Hover Tooltips](docs/screenshots/skills-weapons.png)

### Calcs & Notes — Damage Types, Ailments, Defence Breakdown & Build Notes
![Calcs & Notes — Damage Types, Ailments, Defence Breakdown & Build Notes](docs/screenshots/calcs-notes.png)

---

## Feature Breakdown

### Standalone Native Desktop App (`studio/`)
- **Persistent Live LuaJIT Engine (`studio/pob_engine.lua`):** Native desktop shell (Windows WebView2, macOS WKWebView, Linux GTK4 / WebKitGTK 6.0) backed by a warm LuaJIT PoB2 process (`~2s` boot, `~10–20ms` recalculations).
- **1:1 PoE 2 Equipment Paper Doll & Backpack Inventory Grid:** Official `poe2db.tw` item & rune artwork (cached locally), Weapon Set `I ↔ II` swapping, 3-Charm bar, Active Flask/Charm toggles, glowing Rune/Soul Core drag-and-drop socketing, `(min–max)` roll sliders, conditional `(if / while / against)` item toggles, and full weapon/offhand/armour set filters.
- **Separated Offence & Defence + Full Live Hover Comparison:** Split **Hit DPS** vs **Damage Over Time (Poison / Max-Stack Poison / Bleed / Ignite)**, **Max Life / Armour / Evasion / ES / Block / Deflect / Resistances `(+OverCap%)` / Total EHP**, plus the full `BuildDisplayStats.lua` sidebar. Hovering any item in **My Stash**, **Gear Catalog**, **Runes & Cores**, **Skills**, or **Passive Tree** previews every changed stat in both tooltip and character sheet.
- **1:1 Official Sprite Passive Tree (`studio/tree_assets.py` + `studio/web/tree_view.js`):** Packs official PoE 2 `1_0` `.dds.zst` sprites into cached WebP atlases (`725` active icons, `684` disabled icons, `421` frames/rings, `41` class medallions) with curved orbital connectors, cascading multi-node path tooltips, **Locked Node Unlock Guide** (Act 1–5 Campaign Quests, Trial of the Sekhemas / Trial of Chaos, Oracle/Constraint passives, Delirium Distilled Emotion anoints), `STR/DEX/INT` travel switching, and scored Notable/Keystone suggestions.
- **PoE 2 Skills & Weapons (`studio/web/skills_view.js`):** Weapon & Item-Granted Skills plus Active/Spirit Skills with linked 5-socket drag-and-drop support bars, per-socket replacement scoring, auto-suggested Supports & Spirit Buffs, and floating PoE 2 Gem Hover Tooltips.
- **Live Trade Market & Currency Economy (`studio/economy_api.py` + `studio/web/economy_view.js`):** Live league rates via the `poe.ninja` PoE 2 API across 12 categories with 7-day SVG sparklines, paired with embedded official **Path of Exile 2 Trade** search, 1-click **Search My Equipped Slot**, 1-click **Compare vs Build** (live PoB2 DPS/EHP/Resist deltas on trade listings), **+ Stash**, and **Copy Whisper**.
- **Calcs & Notes, Importer, Undo/Redo & Debugger:** Full offence/defence breakdown, XML-persisted Build Notes, official PoE 2 Account OAuth + Share Code / `pobb.in` / XML importer (`studio/poe_importer.py`), Undo/Redo (`Ctrl+Z` / `Ctrl+Y`), and built-in Studio Debugger (`Debug` drawer with RPC profiler & Unsupported Mod Audit).

### PoE 2 `1.0` Engine & Classic Enhanced Highlights
- **PoE 2 `1.0` Calculation & Mod Support:** Audited `CalcOffence`, `CalcDefence`, `CalcPerform`, `CalcSetup`, `ModParser`, `SkillStatMap`, and `StatDescriber` — taking unsupported gems from **`134 → 0`** and unparsed runes from **`7 → 0`**, plus fixing Repeats (`Lioneye's Glare`, `AttackRepeatChance`, `SpellRepeatChance`, `SpellEchoChance`), Lucky Hit / Lucky Crit flags, `Giant's Blood`, Titan's `Mountain Splitter`, and multi-part Totem/Minion/Meta skill DPS resolution.
- **Clean `1.0` vs `Beta` Separation:** Pre-1.0 gems, unobtainable uniques, legacy unique variants, and `0.1–0.5` passive trees are cleanly separated behind opt-in `Beta` toggles while preserving legacy XML build compatibility.
- **Classic Enhanced Tabs (`src/Classes/SkillSlotsTab.lua` & `src/Classes/PlannerTab.lua`):** Optional Classic PoB2 mode includes the in-game `G`-screen Skill Slots tab, Gear & Tree Planner with 60+ `1.0` rare templates, drag-and-drop equipping/swapping, and UTF-8 / resize stability fixes.
- **Automated Headless Verification Suite:** Run `luajit spec/run_headless_specs.lua` to verify calculations, `1.0` vs `Beta` separation, and drag-and-drop behavior end-to-end.

---

## Upstream & Credits

**Plan of Exile 2** is an independent open-source variant built on [PathOfBuildingCommunity/PathOfBuilding-PoE2](https://github.com/PathOfBuildingCommunity/PathOfBuilding-PoE2) (`dev` @ `253ac8a`), the community fork of [Openarl/PathOfBuilding](https://github.com/Openarl/PathOfBuilding) originally created by **David Gowor (Openarl)**. Optional Linux and macOS Classic PoB2 bundles package [rusty-path-of-building](https://github.com/meehl/rusty-path-of-building).

Licensed under the **[MIT License](LICENSE)** — see **[THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)** for third-party component and font licenses. Full changelog history is in [CHANGELOG.md](CHANGELOG.md) and contribution guidelines are in [CONTRIBUTING.md](CONTRIBUTING.md). Not officially affiliated with Grinding Gear Games or Path of Building Community.
