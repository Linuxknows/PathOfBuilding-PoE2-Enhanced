<p align="center">
  <img src="docs/icon.png" alt="Plan of Exile 2" width="160" />
</p>

# Plan of Exile 2 (`v2.0.0`)

![Windows](https://img.shields.io/badge/Windows-x64%20.exe%20Installer-0078D6?style=for-the-badge&logo=windows&logoColor=white)
![macOS](https://img.shields.io/badge/macOS-Apple%20Silicon%20%26%20Intel%20.app-000000?style=for-the-badge&logo=apple&logoColor=white)
![Linux](https://img.shields.io/badge/Linux-x86__64%20Native%20GTK4%20App%20%2B%20OSD%20Installer-FCC624?style=for-the-badge&logo=linux&logoColor=black)

> **Cross-Platform Support (Windows · macOS · Linux):** **Plan of Exile 2** runs natively as a standalone dark desktop build planner on **Windows 10/11 (`.exe` installer)**, **macOS (Apple Silicon & Intel `.app`)**, and **Linux (GTK4 / WebKitGTK 6.0)** — all powered by a persistent live LuaJIT Path of Building 2 calculation engine.
>
> **Variant & Upstream Attribution:** **Plan of Exile 2** is an **independent variant** built on the [PathOfBuildingCommunity/PathOfBuilding-PoE2](https://github.com/PathOfBuildingCommunity/PathOfBuilding-PoE2) (`dev` @ `253ac8a`) community fork of the original [Path of Building](https://github.com/Openarl/PathOfBuilding) created by **Openarl (David Gowor)** under the MIT License ([LICENSE.md](LICENSE.md)). The Linux release bundle also packages [rusty-path-of-building](https://github.com/meehl/rusty-path-of-building) for classic native Linux execution. Not officially affiliated with Grinding Gear Games or Path of Building Community.

## Download & Quick Install — All Operating Systems

Grab the single download for your OS from the [Releases](https://github.com/Linuxknows/Plan-of-Exile-2/releases) page (just **3 builds total** — Windows, macOS, and Linux):

| Operating System | Download Asset | How to Install & Run |
| :--- | :--- | :--- |
| **Windows 10 / 11 (x64)** | **`Plan-of-Exile-2-v2.0.0-Windows.exe`** | Double-click the `.exe` — dark PoE 2 OSD installer sets up **Plan of Exile 2** (with an **optional** checkbox to also install Classic Path of Building PoE2 Enhanced). |
| **macOS (Apple Silicon & Intel)** | **`Plan-of-Exile-2-v2.0.0-macOS.zip`** | Unzip and double-click **`Install Plan of Exile 2.command`** — auto-detects Apple Silicon or Intel, clears quarantine, and offers an **optional** choice to also install Classic PoB2 Enhanced. |
| **Linux (x86_64)** | **`Plan-of-Exile-2-v2.0.0-Linux.zip`** | Unzip and run `./install.sh` — native dark GTK4 OSD installer with an **optional** checkbox to also install Classic PoB2 Enhanced (`pob2`). |

> **Optional Classic Mode (Not Mandatory):** Every installer installs **Plan of Exile 2** by default and lets you optionally opt in to **Classic Path of Building (PoE2) Enhanced** (the classic PoB2 window with our `Gear Planner` & `Skill Slots` tabs) if you want both side-by-side.

## Plan of Exile 2 (`v2.0.0`) Screenshots

### 1:1 Equipment Paper Doll, Sockets, Roll Ranges & Full Live Hover Comparison
![Equipment Paper Doll, Sockets, Roll Ranges & Live Hover Comparison](docs/screenshots/equipment-studio.png)

### 1:1 Official Sprite Path of Exile 2 Passive Tree, Curved Arcs & Locked Node / Anoint Guide
![1:1 Official Sprite Path of Exile 2 Passive Tree & Delirium Anoint / Locked Node Guide](docs/screenshots/passive-tree.png)

### Skills & Weapons — Linked 5-Socket Support Bars & PoE 2 Gem Hover Tooltip
![Skills & Weapons — Linked 5-Socket Support Bars & PoE 2 Gem Hover Tooltips](docs/screenshots/skills-weapons.png)

### Calcs & Notes — Damage Types, Ailments, Defence Breakdown & Build Notes
![Calcs & Notes — Damage Types, Ailments, Defence Breakdown & Build Notes](docs/screenshots/calcs-notes.png)

## What's New in `v2.0.0` — Plan of Exile 2
- **Standalone Native Desktop App (`studio/` — `plan-of-exile-2`):**
  - Launches in a native dark GTK4 / WebKitGTK 6.0 window backed by a persistent warm LuaJIT PoB2 calculation engine (`studio/pob_engine.lua`, `~2s` boot, `~10–20ms` live recalculations).
  - **1:1 PoE 2 Equipment Paper Doll & Live Item Inspector:** Official `poe2db.tw` item & rune artwork (disk-cached locally), Weapon Set `I` ↔ `II` live swapping, 3-Charm bar, Active Flask/Charm `ON/OFF` toggles, overlaid glowing Rune/Soul Core sockets, drag-and-drop equipping/swapping/rune slotting, manual `(min–max)` roll range sliders, and automatic conditional `(if / while / against)` item toggles.
  - **Full Weapon/Offhand/Armour Type & Specific Set Separation:** Dedicated filters for every PoE 2 weapon/offhand/armour type (`Wand` in Weapon 1 & 2, `Set: Cuirass`, `Set: Hammer`, `Set: Greathammer`, `Set: Tower Shield`, `Set: Buckler`, etc.).
  - **Separated Offence & Defence + Complete Original PoB2 Sidebar Stats:** Split **Hit DPS** vs **Damage Over Time (Poison / Max-Stack Poison / Bleed / Ignite)**, **Max Life / Armour / Evasion / Energy Shield / Block / Deflect / Resistances with `(+OverCap%)` / Total EHP**, plus the complete `BuildDisplayStats.lua` sidebar breakdown.
  - **Full Live Better / Worse Hover Comparisons:** Hovering any item in **My Stash**, **Gear Catalog**, **Runes & Cores**, **Skills**, or **Passive Tree** shows ALL changed PoB2 stats (DPS, Life/Mana/ES Regen, Resistances, Evasion, Armour, Deflection, Max Hits, Movement Speed, Spirit, Attributes) in both the tooltip and live on the Left Character Sheet.
  - **1:1 Original Path of Exile 2 Passive Tree (`studio/tree_assets.py` + `studio/web/tree_view.js`):** Extracts official PoE 2 `1_0` `.dds.zst` sprites into cached WebP atlases (`725` active icons, `684` disabled icons, `421` ornate frames & group rings, `41` class/ascendancy medallions & center wheel) with true curved circular orbital connectors, cascading multi-node path tooltips (`Allocating all N nodes gives...`), **Locked Node Unlock Guide** (Act 1–5 Campaign Quest rewards, Trial of the Sekhemas / Trial of Chaos ascendancies, Oracle/Constraint hidden passives, and Delirium Distilled Emotion anoint recipes), `STR/DEX/INT` travel node switching, and auto-suggested Notables/Keystones with `%` stat changes.
  - **Original PoE 2 Skills & Weapons Tab (`studio/web/skills_view.js`):** Weapon & Item-Granted Skills + Active/Spirit Skills with linked 5-socket drag-and-drop support bars, accurate per-socket replacement scoring, auto-suggested Supports & Spirit Buffs with `%` stat deltas, full live calculation card, and authentic floating PoE 2 Gem Hover Tooltips.
  - **Calcs & Notes Tab + Full `⚙ Options` Menu + PoE 2 Import + Built-in `Debug` Drawer:**
    - Physical/Lightning/Cold/Fire/Chaos damage & defence breakdowns, Tree Jewel sockets, and XML-persisted Build Notes.
  - **Always-On-Top Live In-Game HUD Overlay (`Live HUD` button — `studio/overlay_window.py`, `studio/live_tracker.py`):**
    - Translucent dark obsidian-and-gold floating HUD (`Gtk4LayerShell` overlay on Wayland Linux, native topmost transparent window on Windows & macOS) with corner anchoring, opacity cycling, compact mode, and click-through lock (`Shift+Click` on `Live HUD` to unlock anytime).
    - **100% GGG ToS-Safe Live Feeds:** Instant `Ctrl+C` in-game item scanner (hover any item in PoE 2 & press `Ctrl+C` for `~15 ms` full live stat-change deltas + 1-click Equip/Stash), automatic `Client.txt` zone/boss/level-up watcher, and live before→after stat change ticker whenever you edit gear, sockets, skills, or passives.
  - **Live PoE 2 Trade Market & Currency Economy Tab (`Trade & Economy` — `studio/economy_api.py`, `studio/web/economy_view.js`):**
    - Live to-date league currency & market prices powered by `poe.ninja` PoE 2 API (`Divine`, `Exalted`, `Chaos`, `Mirror`, `Runes`, `Soul Cores`, `Distilled Emotions`, `Omens`, `Essences`, `Breach`, `Fragments`, `Uncut Gems`, `Lineage Supports`, `Idols`) with 7-day SVG sparklines, sortable tables, and live benchmark ticker cards.
    - Embedded **Official Path of Exile 2 Trade Market** live search with price/currency/online filters, 1-click **"Search My Equipped Slot"**, 1-click **"Compare vs Build"** (runs live PoB2 stat delta right on any trade listing!), **"+ Stash"** import, and **"Copy Whisper"**.
    - Full PoB2 Configuration (Boss tier, Enemy Level/Distance/Resists, Charges/Rage, Player/Enemy conditions, Wither stacks, Custom Modifiers, Tree/App visual options, and PoB2 Share Code / XML export).
    - Official PoE 2 Account OAuth Character Importer + Share Code / `pobb.in` / XML importer (`studio/poe_importer.py`).
    - Undo / Redo (`Ctrl+Z` / `Ctrl+Y`) across gear, rolls, sockets, skills, and passives.
    - Built-in **Studio Debugger** (`Debug` button): live JS/Engine error log, RPC latency profiler, memory monitor, Unsupported/Unparsed Mod Audit, and 1-click Debug Snapshot export.
- **Core PoE 2 Repeats & Lucky Damage Fixes (`src/Modules/ModParserPoE2Extra.lua`, `src/Modules/CalcOffence.lua`):**
  - Wired PoE 2 Repeats (`Lioneye's Glare` `+2 Repeats` when no enemies in Presence, `AttackRepeatChance`, `SpellRepeatChance`, `SpellEchoChance`) into `DpsMultiplier` (accurately scaling both Hit DPS and Poison/Bleed/Ignite stack buildup) and fixed Lucky Hit / Lucky Crit flags (`LuckyHits`, `CritLucky`, `LightningLuckyHitsChance`, `SpellCritLuckyChance`).

## Previous Highlights (`v1.0.1-enhanced`)
- **Multi-Class, Titan, Minion, Totem & Meta Skill DPS Fixes:**
  - Automatically resolves PoE 2's `dps_display_statset_index` and skips non-damaging container wrappers (`Shockwave Totem`, `Ancestral Warrior Totem + Sunder/Slams`, `Spell Totem`, `Cast on Crit/Freeze/Shock`, `Rolling Slam`, `Siege/Artillery Ballista`, `Tempest Bell`, `Charged Staff`, `Spearfield`, `Dark Effigy`, `Walking Calamity`, `Herald of Ice/Thunder/Blood`, `Ancestral/Infernal Cry`, and more) so skills calculate real DPS out of the box without manual part hunting.
  - Fixed **`Giant's Blood`** (and `Instruments of Power`, `Lord of the Wilds`, `Arcane Archery`) character import/allocation so off-hand shields and dual 2H weapons are no longer stripped before `OnFrame`.
  - Wired Titan's **`Mountain Splitter`** (`ThirdSlamThreeAftershocks`) into `AftershockChance` (`+100%` average aftershock chance for self-used non-fissure Slams).
  - Full **Minion**, **Bleed/Ignite**, **Armour/Block**, and **Energy Shield** support across both `SkillSlotsTab` and `PlannerTab`, plus real PoE 2 `1.0` crafted templates for Maces, Crossbows, Quarterstaves, Spears, Talismans, Wands, Sceptres, Shields, Bucklers, Foci, and Armour/ES gear.
- **Show All Possible Gear in Gear Planner:** Removed hidden score cutoffs, weapon-type locks, and 120-row truncation; added `All Gear`, `All + Bases`, `Base Items`, and `My Build Items` pools.
- **Maximized Launch & Resize Crash Fix:** Patched UTF-8 byte-boundary truncation in Lua and `rusty-path-of-building` (`from_utf8_lossy` + start-maximized window + `0x0` resize guard).

## Core Features in Enhanced Edition
- **In-Game PoE 2 Skill Slots Tab (`src/Classes/SkillSlotsTab.lua`):** Authentic Path of Exile 2 `G`-screen layout with official bundled gem artwork, 5-socket linked support chains, live Spirit orb & meter, clickable Skill Part selector, searchable/sortable Support & Active Gem Cutter scored live against your equipped gear, and **smooth drag-and-drop** (drag gems from the Cutter into sockets, move/swap supports across sockets & rows, and drag skill rows to reorder).
- **Gear & Tree Planner Tab (`src/Classes/PlannerTab.lua`):** Simplified build planner with 60+ crafted rare templates, unique scanning, search bars, clickable column sorting, Support Gem choices, and **drag-and-drop gear equipping & compatible-slot swapping** across `PlannerTab` and `ItemsTab` (`Ring 1` <-> `Ring 2`, `Weapon 1` <-> `Weapon 2`, `Charm 1` <-> `Charm 2`).
- **Full PoE 2 `1.0` Calculation & Mod Support:** Audited `CalcOffence`, `CalcDefence`, `CalcPerform`, `CalcSetup`, `ModParser`, `SkillStatMap`, and `StatDescriber` — eliminating `(Not supported in PoB yet)` gems (`134 -> 0`) and unparsed runes (`7 -> 0`).
- **Clean `1.0` vs `Beta` Separation:** Pre-1.0 gems, unobtainable uniques, legacy unique variants, and `0.1–0.5` passive trees are separated from the active `1.0` pool and clearly labeled `Beta` (with opt-in toggles and full legacy XML build compatibility).
- **Automated Headless Verification Suite (`spec/run_headless_specs.lua`):** Run `luajit spec/run_headless_specs.lua` to verify calculations, `1.0` vs `Beta` separation, and skill/gear drag-and-drop end-to-end.

## Quick Install (Linux x86_64)
Download **`Plan-of-Exile-2-v2.0.0-Linux.zip`** from the [Releases](https://github.com/Linuxknows/Plan-of-Exile-2/releases) page, then run:

```bash
unzip Plan-of-Exile-2-v2.0.0-Linux.zip
cd Plan-of-Exile-2
./install.sh
```

- Launch **Plan of Exile 2** (standalone native desktop app) with `plan-of-exile-2` or from your desktop application menu.
- Launch classic **Path of Building (PoE2)** with `pob2`.

---

# Path of Building 2 Community (Upstream README)
## Welcome to Path of Building 2, an offline build planner for Path of Exile 2!

## Download
Head over to the [Releases](https://github.com/PathOfBuildingCommunity/PathOfBuilding-PoE2/releases) page to download the install wizard or portable zip.

## Features
* Comprehensive offence + defence calculations:
  * Calculate your skill DPS, damage over time, life/mana/ES totals and much more!
  * Can factor in auras, buffs, charges, curses, monster resistances and more, to estimate your effective DPS
  * Also calculates life/mana reservations
  * Shows a summary of character stats in the side bar, as well as a detailed calculations breakdown tab which can show you how the stats were derived
  * Supports all skills and support gems, and most passives and item modifiers
    * Throughout the program, supported modifiers will show in blue and unsupported ones in red
  * Full support for minions
  * Support for party play and support builds
* Passive skill tree planner:
  * Support for jewels including most radius/conversion and timeless jewels
  * Features alternate path tracing (mouse over a sequence of nodes while holding shift, then click to allocate them all)
  * Fully integrated with the offence/defence calculations; see exactly how each node will affect your character!
  * Can import PathOfExile.com and PoEPlanner.com passive tree links; links shortened with PoEURL.com also work
* Skill planner:
  * Add any number of main or supporting skills to your build
  * Supporting skills (auras, curses, buffs) can be toggled on and off
  * Automatically applies Socketed Gem modifiers from the item a skill is socketed into
  * Automatically applies support gems granted by items
* Item planner:
  * Add items from in game by copying and pasting them straight into the program!
  * Automatically adds quality to non-corrupted items
  * Search the trade site for the most impactful items
  * Fully integrated with the offence/defence calculations; see exactly how much of an upgrade a given item is!
  * Contains a searchable database of all uniques that are currently in game (and some that aren't yet!)
    * You can choose the modifier rolls when you add a unique to your build
    * Includes all league-specific items and legacy variants
  * Features an item crafting system:
    * You can select from any of the game's base item types
    * You can select prefix/suffix modifiers from lists
    * Custom modifiers can be added, with Master and Essence modifiers available
  * Also contains a database of rare item templates:
    * Allows you to create rare items for your build to approximate the gear you will be using
    * Choose which modifiers appear on each item, and the rolls for each modifier, to suit your needs
    * Has templates that should cover the majority of builds
* Other features:
  * You can import passive tree, items, and skills from existing characters
  * Share builds with other users by generating a share code
  * Automatic updating; most updates will only take a couple of seconds to apply

## Changelog
You can find the full version history [here](CHANGELOG.md).

## Contribute
You can find instructions on how to contribute code and bug reports [here](CONTRIBUTING.md).

## Licence
[MIT](https://opensource.org/licenses/MIT)

For 3rd-party licences, see [LICENSE](LICENSE.md).
The licencing information is considered to be part of the documentation.
