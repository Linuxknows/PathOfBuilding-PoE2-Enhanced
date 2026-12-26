-- Path of Building
--
-- Module: Planner Tab
-- Simplified Gear, Support Gem & Skill Tree Potential Planner with live
-- Potential Gear Upgrades, search bars, clickable column sorting, 1-click
-- Equip/Revert, live Support Gem Choices, synergy alerts, and Tree jumps.
--
local pairs = pairs
local ipairs = ipairs
local t_insert = table.insert
local t_remove = table.remove
local t_sort = table.sort
local m_max = math.max
local m_min = math.min
local m_abs = math.abs
local m_floor = math.floor
local s_format = string.format

local FOCUS_MODES = {
	{ id = "BALANCED", label = "Balanced (All-Round)" },
	{ id = "DPS", label = "Max DPS" },
	{ id = "EHP", label = "Survivability (EHP)" },
	{ id = "RESIST", label = "Fix Resistances" },
	{ id = "ARMOUR", label = "Armour & Block" },
	{ id = "EVASION", label = "Evasion & Deflection" },
	{ id = "ES", label = "Energy Shield" },
	{ id = "POISON", label = "Poison Ceiling" },
	{ id = "BLEED_IGNITE", label = "Bleed & Ignite" },
	{ id = "MINION", label = "Minion Power" },
	{ id = "IMPALE", label = "Impale Power" },
}

local RANGE_OPTIONS = {
	{ label = "5 pts", depth = 5 },
	{ label = "8 pts", depth = 8 },
	{ label = "12 pts", depth = 12 },
	{ label = "All", depth = nil },
}

local UPGRADE_FILTERS = {
	{ id = "ALL_GEAR", label = "All Gear" },
	{ id = "STRICT", label = "Upgrades Only" },
	{ id = "UNIQUES", label = "Uniques Only" },
	{ id = "RARES", label = "Rares & Crafted" },
	{ id = "BROWSE_ALL", label = "All + Bases" },
	{ id = "BASES", label = "Base Items" },
	{ id = "BUILD", label = "My Build Items" },
}

local RIGHT_MODES = {
	{ id = "TREE", label = "Skill Tree Nodes" },
	{ id = "GEMS", label = "Support Gem Choices" },
}

local GEAR_SLOTS = {
	{ slot = "Weapon 1", role = "offence", label = "Weapon 1" },
	{ slot = "Weapon 2", role = "offence", label = "Offhand / Quiver" },
	{ slot = "Helmet", role = "defence", label = "Helmet" },
	{ slot = "Body Armour", role = "defence", label = "Body Armour" },
	{ slot = "Gloves", role = "hybrid", label = "Gloves" },
	{ slot = "Boots", role = "defence", label = "Boots" },
	{ slot = "Amulet", role = "hybrid", label = "Amulet" },
	{ slot = "Ring 1", role = "hybrid", label = "Ring 1" },
	{ slot = "Ring 2", role = "hybrid", label = "Ring 2" },
	{ slot = "Belt", role = "defence", label = "Belt" },
	{ slot = "Flask 1", role = "utility", label = "Flask 1" },
	{ slot = "Flask 2", role = "utility", label = "Flask 2" },
	{ slot = "Charm 1", role = "utility", label = "Charm 1" },
	{ slot = "Charm 2", role = "utility", label = "Charm 2" },
}

local AFFIX_BENCHMARKS = {
	{ id = "allres", label = "+25% All Ele Res", role = "defence", line = "+25% to all Elemental Resistances" },
	{ id = "chaosres", label = "+25% Chaos Res", role = "defence", line = "+25% to Chaos Resistance" },
	{ id = "life", label = "+60 Max Life", role = "defence", line = "+60 to maximum Life" },
	{ id = "armour", label = "+400 Armour", role = "defence", line = "+400 to Armour" },
	{ id = "evasion", label = "+300 Evasion", role = "defence", line = "+300 to Evasion Rating" },
	{ id = "es", label = "+120 Energy Shield", role = "defence", line = "+120 to maximum Energy Shield" },
	{ id = "block", label = "+10% Block Chance", role = "defence", line = "+10% to Block chance" },
	{ id = "meleedmg", label = "+25% Melee Damage", role = "offence", line = "25% increased Melee Damage" },
	{ id = "spelldmg", label = "+25% Spell Damage", role = "offence", line = "25% increased Spell Damage" },
	{ id = "miniondmg", label = "+25% Minion Damage", role = "offence", line = "Minions deal 25% increased Damage" },
	{ id = "bleedmag", label = "+25% Bleed Mag", role = "offence", line = "25% increased Magnitude of Bleeding you inflict" },
	{ id = "ignitemag", label = "+25% Ignite Mag", role = "offence", line = "25% increased Magnitude of Ignite you inflict" },
	{ id = "poisonch", label = "+25% Poison Chance", role = "offence", line = "25% chance to Poison on Hit" },
	{ id = "poisonmag", label = "+25% Poison Mag", role = "offence", line = "25% increased Magnitude of Poison you inflict" },
	{ id = "ias", label = "+15% Attack Speed", role = "offence", line = "15% increased Attack Speed" },
	{ id = "castspd", label = "+15% Cast Speed", role = "offence", line = "15% increased Cast Speed" },
	{ id = "flatphys", label = "10-20 Phys to Attacks", role = "offence", line = "Adds 10 to 20 Physical Damage to Attacks" },
	{ id = "critmult", label = "+30% Crit Bonus", role = "offence", line = "+30% to Critical Damage Bonus" },
	{ id = "impalemag", label = "+25% Impale Mag", role = "offence", line = "25% increased Impale Magnitude" },
}

-- Expanded realistic PoE 2 crafted rare templates across every slot & archetype
local RING_TEMPLATES = {
	{ name = "Crafted Tri-Res + Life + Flat Phys Ring", base = "Prismatic Ring", mods = { "+75 to maximum Life", "Adds 9 to 16 Physical Damage to Attacks", "+32% to Fire Resistance", "+32% to Lightning Resistance", "+30% to Cold Resistance" } },
	{ name = "Crafted Chaos Res + Dual Ele + Life Ring", base = "Amethyst Ring", mods = { "+75 to maximum Life", "+23% to Chaos Resistance", "+35% to Cold Resistance", "+35% to Lightning Resistance", "Adds 8 to 15 Physical Damage to Attacks" } },
	{ name = "Crafted Breach High-Flat Phys + Ele + Res Ring", base = "Breach Ring", mods = { "+65 to maximum Life", "Adds 12 to 22 Physical Damage to Attacks", "Adds 1 to 32 Lightning Damage to Attacks", "+32% to Cold Resistance", "+32% to Lightning Resistance" } },
	{ name = "Crafted Phys + Attack Speed + Leech + Res Ring", base = "Iron Ring", mods = { "+68 to maximum Life", "Adds 10 to 18 Physical Damage to Attacks", "8% increased Attack Speed", "Leeches 4% of Physical Attack Damage as Life", "+34% to Cold Resistance", "+34% to Lightning Resistance" } },
	{ name = "Crafted Cold/Light Res + Evasion + Life Ring", base = "Sapphire Ring", mods = { "+78 to maximum Life", "+120 to Evasion Rating", "+36% to Cold Resistance", "+36% to Lightning Resistance", "+18% to Chaos Resistance" } },
	{ name = "Crafted Crit + Accuracy + Res + Life Ring", base = "Topaz Ring", mods = { "+65 to maximum Life", "+240 to Accuracy Rating", "+34% to Lightning Resistance", "+34% to Cold Resistance", "Adds 9 to 17 Physical Damage to Attacks" } },
}

local CRAFTED_RARE_TEMPLATES = {
	["Weapon 1"] = {
		-- Warrior / Titan (2H & 1H Maces & Axes & Swords)
		{ name = "Crafted Endgame Phys + Melee Ruination Maul", base = "Ruination Maul", mods = { "170% increased Physical Damage", "Adds 42 to 78 Physical Damage", "+5 to Level of all Melee Skills", "14% increased Attack Speed", "+32 to Strength" } },
		{ name = "Crafted Mid-Tier Phys + Stun Fanatic Greathammer", base = "Fanatic Greathammer", mods = { "145% increased Physical Damage", "Adds 32 to 62 Physical Damage", "+4 to Level of all Melee Skills", "12% increased Attack Speed", "35% increased Stun Buildup" } },
		{ name = "Crafted Fire / Slam Tawhoan Greatclub", base = "Tawhoan Greatclub", mods = { "155% increased Physical Damage", "Adds 45 to 85 Fire Damage", "+4 to Level of all Melee Skills", "35% increased Elemental Damage with Attacks", "+30 to Strength" } },
		{ name = "Crafted 1H Phys + Melee Fortified Hammer", base = "Fortified Hammer", mods = { "160% increased Physical Damage", "Adds 24 to 46 Physical Damage", "+4 to Level of all Melee Skills", "15% increased Attack Speed", "+28 to Strength" } },
		{ name = "Crafted 1H Phys + Bleed Dread Hatchet", base = "Dread Hatchet", mods = { "160% increased Physical Damage", "Adds 24 to 44 Physical Damage", "+4 to Level of all Melee Skills", "15% increased Attack Speed", "25% increased Magnitude of Bleeding you inflict" } },
		{ name = "Crafted 2H Phys + Bleed Vile Greataxe", base = "Vile Greataxe", mods = { "165% increased Physical Damage", "Adds 38 to 72 Physical Damage", "+5 to Level of all Melee Skills", "14% increased Attack Speed", "25% increased Magnitude of Bleeding you inflict" } },
		{ name = "Crafted 1H Crit + Speed Imperial Sword", base = "Imperial Sword", mods = { "160% increased Physical Damage", "Adds 22 to 42 Physical Damage", "+3.2% to Critical Hit Chance", "16% increased Attack Speed", "+28 to Dexterity" } },
		{ name = "Crafted 2H Phys + Crit Balanced Longsword", base = "Balanced Longsword", mods = { "165% increased Physical Damage", "Adds 34 to 66 Physical Damage", "+3.4% to Critical Hit Chance", "15% increased Attack Speed", "+4 to Level of all Melee Skills" } },
		{ name = "Crafted Crit + Speed Crescent Dagger", base = "Crescent Dagger", mods = { "155% increased Physical Damage", "Adds 20 to 38 Physical Damage", "+3.8% to Critical Hit Chance", "+30% to Critical Damage Bonus", "16% increased Attack Speed" } },
		{ name = "Crafted Leech + Crit Talon Claw", base = "Talon Claw", mods = { "155% increased Physical Damage", "Adds 20 to 38 Physical Damage", "+3.4% to Critical Hit Chance", "16% increased Attack Speed", "Leeches 5% of Physical Attack Damage as Life" } },
		{ name = "Crafted Phys + Ele Abyssal Flail", base = "Abyssal Flail", mods = { "155% increased Physical Damage", "Adds 22 to 42 Physical Damage", "+4 to Level of all Melee Skills", "15% increased Attack Speed", "+26 to Intelligence" } },
		-- Mercenary (Crossbows)
		{ name = "Crafted Endgame Phys + Proj Siege Crossbow", base = "Siege Crossbow", mods = { "165% increased Physical Damage", "Adds 34 to 64 Physical Damage", "+4 to Level of all Projectile Skills", "16% increased Attack Speed", "25% increased Reload Speed" } },
		{ name = "Crafted Tri-Ele Extravagant Crossbow", base = "Extravagant Crossbow", mods = { "Adds 40 to 78 Fire Damage", "Adds 36 to 68 Cold Damage", "Adds 10 to 130 Lightning Damage", "16% increased Attack Speed", "+3.2% to Critical Hit Chance" } },
		-- Monk (Quarterstaves)
		{ name = "Crafted Endgame Phys + Crit Aegis Quarterstaff", base = "Aegis Quarterstaff", mods = { "165% increased Physical Damage", "Adds 30 to 58 Physical Damage", "+3.5% to Critical Hit Chance", "+30% to Critical Damage Bonus", "16% increased Attack Speed" } },
		-- Huntress (Spears)
		{ name = "Crafted Phys + Crit + Speed Grand Spear", base = "Grand Spear", mods = { "160% increased Physical Damage", "Adds 26 to 48 Physical Damage", "+3.4% to Critical Hit Chance", "16% increased Attack Speed", "+3 to Level of all Projectile Skills" } },
		-- Druid / Shapeshift (Talismans)
		{ name = "Crafted Endgame Phys + Attack Maji Talisman", base = "Maji Talisman", mods = { "165% increased Physical Damage", "Adds 32 to 60 Physical Damage", "+4 to Level of all Melee Skills", "14% increased Attack Speed", "+30 to Strength" } },
		-- Sorceress / Witch (Wands, Staves & Sceptres)
		{ name = "Crafted +4 Spell + Cast Speed Dueling Wand", base = "Dueling Wand", mods = { "+4 to Level of all Spell Skills", "95% increased Spell Damage", "22% increased Cast Speed", "45% increased Critical Hit Chance for Spells", "+95 to maximum Mana" } },
		{ name = "Crafted +5 Spell + Cast Speed Ravenous Staff", base = "Ravenous Staff", mods = { "+5 to Level of all Spell Skills", "130% increased Spell Damage", "25% increased Cast Speed", "55% increased Critical Hit Chance for Spells", "+110 to maximum Mana" } },
		{ name = "Crafted +4 Minion + Spirit Hallowed Sceptre", base = "Hallowed Sceptre", mods = { "+4 to Level of all Minion Skills", "45% increased Spirit", "Allies in your Presence deal 45% increased Damage", "Allies in your Presence have 18% increased Attack Speed", "+30 to Intelligence" } },
		-- Ranger (Bows)
		{ name = "Crafted Mid-Tier Phys Dualstring Bow", base = "Dualstring Bow", mods = { "145% increased Physical Damage", "Adds 22 to 40 Physical Damage", "16% increased Attack Speed", "+28% to Critical Damage Bonus", "+3 to Level of all Projectile Skills" } },
		{ name = "Crafted Endgame Phys + Speed Gemini Bow", base = "Gemini Bow", mods = { "170% increased Physical Damage", "Adds 30 to 52 Physical Damage", "18% increased Attack Speed", "+4 to Level of all Projectile Skills", "+3.5% to Critical Hit Chance" } },
		{ name = "Crafted Chaos / Poison Cultist Bow", base = "Cultist Bow", mods = { "140% increased Physical Damage", "Adds 24 to 44 Chaos Damage", "15% increased Attack Speed", "+3 to Level of all Projectile Skills", "25% chance to Poison on Hit" } },
		{ name = "Crafted Heavy Phys + Crit Bow", base = "Heavy Bow", mods = { "165% increased Physical Damage", "Adds 26 to 48 Physical Damage", "+3.8% to Critical Hit Chance", "+32% to Critical Damage Bonus", "14% increased Attack Speed" } },
		{ name = "Crafted High-Phys Warmonger Bow", base = "Warmonger Bow", mods = { "160% increased Physical Damage", "Adds 28 to 50 Physical Damage", "16% increased Attack Speed", "Leeches 5% of Physical Attack Damage as Mana", "+3 to Level of all Projectile Skills" } },
		{ name = "Crafted Tri-Ele + Speed Zealot Bow", base = "Zealot Bow", mods = { "Adds 35 to 68 Fire Damage", "Adds 32 to 60 Cold Damage", "Adds 8 to 110 Lightning Damage", "18% increased Attack Speed", "+3.2% to Critical Hit Chance" } },
	},
	["Weapon 2"] = {
		-- Warrior / Titan Shields, Targes, Crest Shields & Bucklers
		{ name = "Crafted High-Armour + Block + Life Tawhoan Tower Shield", base = "Tawhoan Tower Shield", mods = { "+135 to maximum Life", "130% increased Armour", "+180 to Armour", "35% increased Block chance", "+35% to Fire Resistance", "+35% to Lightning Resistance" } },
		{ name = "Crafted Armour/Eva + Tri-Res Golden Targe", base = "Golden Targe", mods = { "+120 to maximum Life", "115% increased Armour and Evasion", "30% increased Block chance", "+34% to Fire Resistance", "+34% to Cold Resistance", "+34% to Lightning Resistance" } },
		{ name = "Crafted Armour/ES + Block Blacksteel Crest Shield", base = "Runeforged Blacksteel Crest Shield", mods = { "+115 to maximum Life", "115% increased Armour and Energy Shield", "30% increased Block chance", "+35% to Cold Resistance", "+35% to Lightning Resistance" } },
		{ name = "Crafted High-Evasion + Block Desert Buckler", base = "Desert Buckler", mods = { "+110 to maximum Life", "120% increased Evasion Rating", "30% increased Block chance", "+35% to Cold Resistance", "+35% to Lightning Resistance" } },
		-- Sorceress / Witch Foci, Wands & Sceptres
		{ name = "Crafted +2 Spell + High-ES + Cast Speed Tasalian Focus", base = "Tasalian Focus", mods = { "+2 to Level of all Spell Skills", "85% increased Spell Damage", "125% increased Energy Shield", "16% increased Cast Speed", "+34% to Cold Resistance", "+34% to Lightning Resistance" } },
		{ name = "Crafted Offhand +4 Spell + Cast Speed Dueling Wand", base = "Dueling Wand", mods = { "+4 to Level of all Spell Skills", "95% increased Spell Damage", "22% increased Cast Speed", "45% increased Critical Hit Chance for Spells", "+95 to maximum Mana" } },
		{ name = "Crafted Offhand +4 Minion + Spirit Hallowed Sceptre", base = "Hallowed Sceptre", mods = { "+4 to Level of all Minion Skills", "45% increased Spirit", "Allies in your Presence deal 45% increased Damage", "Allies in your Presence have 18% increased Attack Speed", "+30 to Intelligence" } },
		-- Ranger Quivers
		{ name = "Crafted Poison + Bow Dmg + IAS Toxic Quiver", base = "Toxic Quiver", mods = { "Adds 10 to 18 Physical Damage to Attacks", "38% increased Damage with Bow Skills", "12% increased Attack Speed", "25% increased Magnitude of Poison you inflict", "+2 to Level of all Projectile Skills" } },
		{ name = "Crafted Endgame +2 Proj + Poison + Speed Quiver", base = "Toxic Quiver", mods = { "Adds 13 to 24 Physical Damage to Attacks", "45% increased Damage with Bow Skills", "14% increased Attack Speed", "+2 to Level of all Projectile Skills", "28% increased Magnitude of Poison you inflict", "+28% to Critical Damage Bonus" } },
		{ name = "Crafted Crit + Bow Dmg + IAS Visceral Quiver", base = "Visceral Quiver", mods = { "Adds 11 to 20 Physical Damage to Attacks", "42% increased Damage with Bow Skills", "13% increased Attack Speed", "35% increased Critical Hit Chance for Attacks", "+32% to Critical Damage Bonus" } },
		{ name = "Crafted Proj Speed + Flat Phys Volant Quiver", base = "Volant Quiver", mods = { "Adds 12 to 22 Physical Damage to Attacks", "38% increased Damage with Bow Skills", "25% increased Projectile Speed", "12% increased Attack Speed", "+2 to Level of all Projectile Skills" } },
		{ name = "Crafted Flat Phys + Chaos + Life Broadhead Quiver", base = "Broadhead Quiver", mods = { "Adds 12 to 22 Physical Damage to Attacks", "36% increased Damage with Bow Skills", "+28 to Dexterity", "12% increased Attack Speed", "+2 to Level of all Projectile Skills" } },
	},
	["Helmet"] = {
		{ name = "Crafted High-Armour + Life + Tri-Res Imperial Greathelm", base = "Imperial Greathelm", mods = { "+130 to maximum Life", "125% increased Armour", "+120 to Armour", "+36% to Fire Resistance", "+36% to Cold Resistance", "+34% to Lightning Resistance" } },
		{ name = "Crafted Armour/Eva + Life + Tri-Res Gladiatorial Helm", base = "Gladiatorial Helm", mods = { "+120 to maximum Life", "115% increased Armour and Evasion", "+35% to Fire Resistance", "+35% to Cold Resistance", "+35% to Lightning Resistance" } },
		{ name = "Crafted +2 Minion + ES + Tri-Res Cryptic Crown", base = "Cryptic Crown", mods = { "+2 to Level of all Minion Skills", "+95 to maximum Life", "115% increased Armour and Energy Shield", "+35% to Cold Resistance", "+35% to Lightning Resistance", "+30% to Fire Resistance" } },
		{ name = "Crafted High-Evasion Tri-Res + Life Hood", base = "Hunter Hood", mods = { "+105 to maximum Life", "+35% to Cold Resistance", "+35% to Lightning Resistance", "+30% to Fire Resistance", "110% increased Evasion Rating", "+95 to Evasion Rating" } },
		{ name = "Crafted Evasion + Chaos Res + Life Cap", base = "Freebooter Cap", mods = { "+100 to maximum Life", "+23% to Chaos Resistance", "+35% to Cold Resistance", "+35% to Lightning Resistance", "105% increased Evasion Rating" } },
		{ name = "Crafted Eva/ES + Crit + Life Grinning Mask", base = "Grinning Mask", mods = { "+95 to maximum Life", "115% increased Evasion and Energy Shield", "28% increased Critical Hit Chance", "+35% to Cold Resistance", "+35% to Lightning Resistance" } },
		{ name = "Crafted Crit + Life + Dual-Res Hood", base = "Leatherbound Hood", mods = { "+95 to maximum Life", "28% increased Critical Hit Chance", "+35% to Cold Resistance", "+35% to Lightning Resistance", "95% increased Evasion Rating" } },
		{ name = "Crafted High-ES + Tri-Res Ancestral Tiara", base = "Ancestral Tiara", mods = { "+90 to maximum Life", "120% increased Energy Shield", "+85 to maximum Energy Shield", "+34% to Cold Resistance", "+34% to Lightning Resistance", "+30% to Fire Resistance" } },
		{ name = "Crafted Accuracy + Life + High-Res Circlet", base = "Runeforged Noble Circlet", mods = { "+95 to maximum Life", "115% increased Energy Shield", "+36% to Cold Resistance", "+36% to Lightning Resistance", "+20% to Chaos Resistance" } },
	},
	["Body Armour"] = {
		{ name = "Crafted Titan High-Armour + Life + Tri-Res Warlord Cuirass", base = "Warlord Cuirass", mods = { "+155 to maximum Life", "145% increased Armour", "+250 to Armour", "+38% to Fire Resistance", "+38% to Cold Resistance", "+36% to Lightning Resistance" } },
		{ name = "Crafted Titan High-Armour + Life + Tri-Res Plate", base = "Ornate Plate", mods = { "+155 to maximum Life", "140% increased Armour", "+240 to Armour", "+38% to Fire Resistance", "+38% to Cold Resistance", "+36% to Lightning Resistance" } },
		{ name = "Crafted Armour + Spirit + Chaos Res Plate", base = "Ornate Plate", mods = { "+48 to Spirit", "+145 to maximum Life", "125% increased Armour", "+25% to Chaos Resistance", "+36% to Fire Resistance", "+36% to Lightning Resistance" } },
		{ name = "Crafted Armour/Eva + Life + Tri-Res Thane Mail", base = "Runeforged Thane Mail", mods = { "+135 to maximum Life", "130% increased Armour and Evasion", "+36% to Fire Resistance", "+36% to Cold Resistance", "+36% to Lightning Resistance" } },
		{ name = "Crafted Armour/ES + Spirit + Tri-Res Seastorm Mantle", base = "Seastorm Mantle", mods = { "+48 to Spirit", "+125 to maximum Life", "125% increased Armour and Energy Shield", "+36% to Cold Resistance", "+36% to Lightning Resistance", "+32% to Fire Resistance" } },
		{ name = "Crafted Armour/ES + Life + Tri-Res Zenith Vestments", base = "Zenith Vestments", mods = { "+125 to maximum Life", "125% increased Armour and Energy Shield", "+36% to Fire Resistance", "+36% to Cold Resistance", "+36% to Lightning Resistance" } },
		{ name = "Crafted High-Evasion + Life + Tri-Res Corsair Coat", base = "Runeforged Corsair Coat", mods = { "+130 to maximum Life", "135% increased Evasion Rating", "+150 to Evasion Rating", "+36% to Cold Resistance", "+36% to Lightning Resistance", "+34% to Fire Resistance" } },
		{ name = "Crafted High-Evasion Tri-Res + Life Jacket", base = "Falconer's Jacket", mods = { "+125 to maximum Life", "+38% to Cold Resistance", "+38% to Lightning Resistance", "+34% to Fire Resistance", "130% increased Evasion Rating", "+140 to Evasion Rating" } },
		{ name = "Crafted +50 Spirit + Evasion + Tri-Res Jacket", base = "Sleek Jacket", mods = { "+50 to Spirit", "+115 to maximum Life", "+36% to Cold Resistance", "+36% to Lightning Resistance", "+32% to Fire Resistance", "115% increased Evasion Rating" } },
		{ name = "Crafted Evasion + Chaos Res + Spirit Vest", base = "Studded Vest", mods = { "+45 to Spirit", "+110 to maximum Life", "+25% to Chaos Resistance", "+36% to Cold Resistance", "+36% to Lightning Resistance", "110% increased Evasion Rating" } },
		{ name = "Crafted Eva/ES + Spirit + Tri-Res Austere Garb", base = "Runeforged Austere Garb", mods = { "+45 to Spirit", "+115 to maximum Life", "125% increased Evasion and Energy Shield", "+36% to Cold Resistance", "+36% to Lightning Resistance" } },
		{ name = "Crafted Armour/Evasion + Life + Tri-Res Armour", base = "Knight Armour", mods = { "+125 to maximum Life", "+38% to Cold Resistance", "+38% to Lightning Resistance", "+22% to Chaos Resistance", "125% increased Armour and Evasion" } },
		{ name = "Crafted High-ES + Spirit + Tri-Res Robe", base = "Hexer's Robe", mods = { "+48 to Spirit", "+110 to maximum Life", "120% increased Energy Shield", "+35% to Cold Resistance", "+35% to Lightning Resistance", "+30% to Fire Resistance" } },
		{ name = "Crafted High-ES + Tri-Res Feathered Raiment", base = "Runeforged Feathered Raiment", mods = { "+105 to maximum Life", "130% increased Energy Shield", "+110 to maximum Energy Shield", "+36% to Cold Resistance", "+36% to Lightning Resistance", "+32% to Fire Resistance" } },
	},
	["Gloves"] = {
		{ name = "Crafted +2 Melee + Flat Phys + Life + Armour Gauntlets", base = "Blacksteel Gauntlets", mods = { "+2 to Level of all Melee Skills", "+95 to maximum Life", "Adds 12 to 22 Physical Damage to Attacks", "12% increased Attack Speed", "+35% to Fire Resistance", "+35% to Lightning Resistance" } },
		{ name = "Crafted Armour/ES + Cast Speed + Life Adherent Cuffs", base = "Adherent Cuffs", mods = { "+85 to maximum Life", "115% increased Armour and Energy Shield", "12% increased Cast Speed", "+35% to Cold Resistance", "+35% to Lightning Resistance" } },
		{ name = "Crafted IAS + Flat Phys + Tri-Res + Life Bracers", base = "Fine Bracers", mods = { "+80 to maximum Life", "14% increased Attack Speed", "Adds 9 to 16 Physical Damage to Attacks", "+34% to Cold Resistance", "+34% to Lightning Resistance", "+28% to Fire Resistance" } },
		{ name = "Crafted Poison/Flat + IAS + Chaos Res Wraps", base = "Gauze Wraps", mods = { "+75 to maximum Life", "13% increased Attack Speed", "Adds 10 to 18 Physical Damage to Attacks", "+22% to Chaos Resistance", "+34% to Cold Resistance", "+34% to Lightning Resistance" } },
		{ name = "Crafted Crit Bonus + IAS + Life + Res Gloves", base = "Intricate Gloves", mods = { "+75 to maximum Life", "12% increased Attack Speed", "+28% to Critical Damage Bonus", "+35% to Cold Resistance", "+35% to Lightning Resistance", "Adds 8 to 15 Physical Damage to Attacks" } },
		{ name = "Crafted High-Evasion + Leech + Dual-Res Bracers", base = "Suede Bracers", mods = { "+85 to maximum Life", "105% increased Evasion Rating", "Leeches 4% of Physical Attack Damage as Life", "+36% to Cold Resistance", "+36% to Lightning Resistance" } },
		{ name = "Crafted +2 Melee/Proj + Flat Phys + Life Mitts", base = "Bolstered Mitts", mods = { "+80 to maximum Life", "12% increased Attack Speed", "Adds 11 to 19 Physical Damage to Attacks", "+32% to Cold Resistance", "+32% to Lightning Resistance" } },
	},
	["Boots"] = {
		{ name = "Crafted 30% MS + High-Armour + Life + Tri-Res Greaves", base = "Tasalian Greaves", mods = { "30% increased Movement Speed", "+115 to maximum Life", "130% increased Armour", "+36% to Fire Resistance", "+36% to Cold Resistance", "+34% to Lightning Resistance" } },
		{ name = "Crafted 30% MS + Armour/Eva + Life + Tri-Res Sabatons", base = "Blacksteel Sabatons", mods = { "30% increased Movement Speed", "+110 to maximum Life", "120% increased Armour and Evasion", "+36% to Fire Resistance", "+36% to Cold Resistance", "+34% to Lightning Resistance" } },
		{ name = "Crafted 30% MS + Armour/ES + Tri-Res Leggings", base = "Cryptic Leggings", mods = { "30% increased Movement Speed", "+100 to maximum Life", "115% increased Armour and Energy Shield", "+35% to Cold Resistance", "+35% to Lightning Resistance" } },
		{ name = "Crafted 30% MS + High-ES + Tri-Res Sekhema Sandals", base = "Sekhema Sandals", mods = { "30% increased Movement Speed", "+85 to maximum Life", "120% increased Energy Shield", "+36% to Cold Resistance", "+36% to Lightning Resistance" } },
		{ name = "Crafted 30% MS + Tri-Res + High-Life Shoes", base = "Hunting Shoes", mods = { "30% increased Movement Speed", "+95 to maximum Life", "+36% to Cold Resistance", "+36% to Lightning Resistance", "+30% to Fire Resistance", "95% increased Evasion Rating" } },
		{ name = "Crafted 30% MS + Chaos Res + Evasion Boots", base = "Lizardscale Boots", mods = { "30% increased Movement Speed", "+90 to maximum Life", "+24% to Chaos Resistance", "+35% to Cold Resistance", "+35% to Lightning Resistance", "110% increased Evasion Rating" } },
		{ name = "Crafted 25% MS + High-Evasion + Dual-Res Boots", base = "Laced Boots", mods = { "25% increased Movement Speed", "+85 to maximum Life", "125% increased Evasion Rating", "+36% to Cold Resistance", "+36% to Lightning Resistance" } },
		{ name = "Crafted 25% MS + Armour/Eva + Tri-Res Sabatons", base = "Bold Sabatons", mods = { "25% increased Movement Speed", "+95 to maximum Life", "115% increased Armour and Evasion", "+35% to Cold Resistance", "+35% to Lightning Resistance", "+20% to Chaos Resistance" } },
		{ name = "Crafted 30% MS + ES/Eva + Dual-Res Shoes", base = "Frayed Shoes", mods = { "30% increased Movement Speed", "+80 to maximum Life", "+75 to maximum Energy Shield", "+35% to Cold Resistance", "+35% to Lightning Resistance" } },
	},
	["Amulet"] = {
		{ name = "Crafted +3 Melee Skills + Life + Str + Res Amber Amulet", base = "Amber Amulet", mods = { "+3 to Level of all Melee Skills", "+95 to maximum Life", "+34 to Strength", "+16% to all Elemental Resistances", "+34% to Fire Resistance" } },
		{ name = "Crafted +3 Spell Skills + Spirit + ES + Res Solar Amulet", base = "Solar Amulet", mods = { "+3 to Level of all Spell Skills", "+40 to Spirit", "+85 to maximum Energy Shield", "16% increased Cast Speed", "+16% to all Elemental Resistances" } },
		{ name = "Crafted +3 Minion Skills + Spirit + Life + Res Solar Amulet", base = "Solar Amulet", mods = { "+3 to Level of all Minion Skills", "+45 to Spirit", "+85 to maximum Life", "+16% to all Elemental Resistances", "+32% to Cold Resistance" } },
		{ name = "Crafted +45 Spirit + Life + Tri-Res Solar Amulet", base = "Solar Amulet", mods = { "+45 to Spirit", "+85 to maximum Life", "+16% to all Elemental Resistances", "+34% to Cold Resistance", "+34% to Lightning Resistance" } },
		{ name = "Crafted +2 Proj Skills + Life + All Res Amulet", base = "Stellar Amulet", mods = { "+2 to Level of all Projectile Skills", "+85 to maximum Life", "+16% to all Elemental Resistances", "+32% to Cold Resistance", "+32% to Lightning Resistance" } },
		{ name = "Crafted +3 Proj Skills + Spirit + Life Amulet", base = "Solar Amulet", mods = { "+3 to Level of all Projectile Skills", "+35 to Spirit", "+80 to maximum Life", "+15% to all Elemental Resistances", "+28% to Lightning Resistance" } },
		{ name = "Crafted Crit + Flat Phys + Life + All Res Amulet", base = "Gold Amulet", mods = { "+80 to maximum Life", "Adds 10 to 18 Physical Damage to Attacks", "32% increased Critical Hit Chance", "+32% to Critical Damage Bonus", "+16% to all Elemental Resistances" } },
		{ name = "Crafted High-Evasion + Dex + Chaos Res Amulet", base = "Jade Amulet", mods = { "+85 to maximum Life", "+32 to Dexterity", "28% increased Evasion Rating", "+23% to Chaos Resistance", "+16% to all Elemental Resistances" } },
	},
	["Ring 1"] = RING_TEMPLATES,
	["Ring 2"] = RING_TEMPLATES,
	["Belt"] = {
		{ name = "Crafted Tri-Res + High-Life + Chaos Res Belt", base = "Rawhide Belt", mods = { "+105 to maximum Life", "+36% to Cold Resistance", "+36% to Lightning Resistance", "+32% to Fire Resistance", "+22% to Chaos Resistance" } },
		{ name = "Crafted Flask Recovery + Life + Tri-Res Belt", base = "Fine Belt", mods = { "+95 to maximum Life", "25% increased Life Recovery from Flasks", "+35% to Cold Resistance", "+35% to Lightning Resistance", "+30% to Fire Resistance" } },
		{ name = "Crafted Charm + Life + Chaos Res Utility Belt", base = "Utility Belt", mods = { "+95 to maximum Life", "+23% to Chaos Resistance", "+35% to Cold Resistance", "+35% to Lightning Resistance", "18% increased Charm Charges gained" } },
		{ name = "Crafted Strength + Armour + Tri-Res Heavy Belt", base = "Heavy Belt", mods = { "+105 to maximum Life", "+32 to Strength", "+180 to Armour", "+35% to Cold Resistance", "+35% to Lightning Resistance" } },
		{ name = "Crafted Endgame Life + Quad-Res Ornate Belt", base = "Ornate Belt", mods = { "+110 to maximum Life", "+38% to Cold Resistance", "+38% to Lightning Resistance", "+34% to Fire Resistance", "+24% to Chaos Resistance" } },
	},
	["Flask 1"] = {
		{ name = "Crafted Instant Recovery Ultimate Life Flask", base = "Ultimate Life Flask", mods = { "75% increased Amount Recovered", "50% of Recovery applied Instantly" } },
		{ name = "Crafted High-Recovery + Charge Gen Life Flask", base = "Transcendent Life Flask", mods = { "85% increased Amount Recovered", "Gains 0.25 Charges per Second" } },
	},
	["Flask 2"] = {
		{ name = "Crafted High-Recovery + Charge Gen Mana Flask", base = "Ultimate Mana Flask", mods = { "75% increased Amount Recovered", "Gains 0.25 Charges per Second" } },
	},
	["Charm 1"] = {
		{ name = "Crafted Guard + Reduced Charges Thawing Charm", base = "Thawing Charm", mods = { "Also grants 180 Guard", "20% reduced Charges per use" } },
		{ name = "Crafted Guard + Duration Staunching Charm", base = "Staunching Charm", mods = { "Also grants 180 Guard", "25% increased Duration" } },
	},
	["Charm 2"] = {
		{ name = "Crafted Guard + Reduced Charges Grounding Charm", base = "Grounding Charm", mods = { "Also grants 180 Guard", "20% reduced Charges per use" } },
		{ name = "Crafted Guard + Reduced Charges Antidote Charm", base = "Antidote Charm", mods = { "Also grants 180 Guard", "20% reduced Charges per use" } },
	},
}

local function getEffectiveDps(out)
	if not out then return 0, false end
	local minO = out.Minion
	local minDps = minO and m_max(minO.CombinedDPS or 0, minO.TotalDPS or 0, minO.TotalDotDPS or 0, minO.AverageDamage or 0) or 0
	local playerDps = m_max(out.CombinedDPS or 0, out.TotalDPS or 0, out.TotalDotDPS or 0)
	if playerDps <= 0 and minDps > 0 then
		return minDps, true
	end
	if playerDps <= 0 and (out.AverageDamage or 0) > 0 then
		return out.AverageDamage, false
	end
	return playerDps, false
end

local function fmtCompact(num)
	if not num then return "0" end
	local abs = m_abs(num)
	if abs >= 1000000 then
		return s_format("%.2fM", num / 1000000)
	elseif abs >= 10000 then
		return s_format("%.1fk", num / 1000)
	elseif abs >= 100 then
		return s_format("%.0f", num)
	else
		return s_format("%.1f", num)
	end
end

local function resColor(val)
	val = val or 0
	if val >= 75 then
		return colorCodes.POSITIVE
	elseif val >= 30 then
		return colorCodes.WARNING
	else
		return colorCodes.NEGATIVE
	end
end

local function stripColor(str)
	if not str then return "" end
	return str:gsub("%^x%x%x%x%x%x%x", ""):gsub("%^%d", "")
end

local function approxTextWidth(size, str)
	if not str or str == "" then return 0 end
	local measured = DrawStringWidth(size, "VAR", str) or 0
	local est = #stripColor(str) * m_floor(size * 0.48)
	return m_max(measured, est)
end

local function truncateColoredText(str, size, maxWidth)
	if not str or str == "" then return "", false end
	if maxWidth <= 16 then
		return "...", true
	end
	if approxTextWidth(size, str) <= maxWidth then
		return str, false
	end
	local ellipsis = "^7..."
	local targetW = m_max(8, maxWidth - approxTextWidth(size, ellipsis))
	local out = { }
	local plain = { }
	local i = 1
	local len = #str
	while i <= len do
		local token
		if str:sub(i, i) == "^" then
			local hex = str:match("^%^x%x%x%x%x%x%x", i)
			if hex then
				token = hex
				i = i + 8
			else
				local digit = str:match("^%^%d", i)
				if digit then
					token = digit
					i = i + 2
				end
			end
		end
		if not token then
			-- Advance by a full UTF-8 codepoint so multi-byte characters are never split mid-sequence
			local b = str:byte(i) or 0
			local step = 1
			if b >= 0xF0 then step = 4
			elseif b >= 0xE0 then step = 3
			elseif b >= 0xC0 then step = 2
			end
			if i + step - 1 > len then step = len - i + 1 end
			token = str:sub(i, i + step - 1)
			i = i + step
			t_insert(plain, token)
		end
		local candidatePlain = table.concat(plain)
		if approxTextWidth(size, candidatePlain) > targetW then
			break
		end
		t_insert(out, token)
	end
	return table.concat(out) .. ellipsis, true
end

local function isBetaItem(item)
	if not item then return false end
	if item.isBeta == true then return true end
	if item.source == "No longer obtainable" then return true end
	if item.league == "Race Events" then return true end
	return false
end

local function isBetaGem(gemData)
	if not gemData then return false end
	if gemData.isBeta == true then return true end
	local ge = gemData.grantedEffect
	return ge ~= nil and (ge.isBeta == true or ge.legacy == true)
end

local function matchesSearch(haystack, query)
	if not query or query == "" then
		return true
	end
	local q = query:lower():match("^%s*(.-)%s*$")
	if q == "" then
		return true
	end
	-- Multi-word AND search (every space-separated token must appear)
	for token in q:gmatch("%S+") do
		if not haystack:find(token, 1, true) then
			return false
		end
	end
	return true
end

local function buildItemSearchBlob(item, reason)
	local parts = {
		(item.title or ""),
		(item.name or ""),
		(item.baseName or ""),
		(item.rarity or ""),
		(item.type or ""),
		stripColor(reason or ""),
	}
	for _, list in ipairs({ item.implicitModLines, item.explicitModLines, item.enchantModLines, item.runeModLines }) do
		for _, ml in ipairs(list or { }) do
			if ml.line then
				t_insert(parts, ml.line)
			end
		end
	end
	return table.concat(parts, " "):lower()
end

local function buildGemSearchBlob(gemData, reason)
	local parts = {
		gemData.name or "",
		stripColor(reason or ""),
	}
	if gemData.tags then
		for tag, on in pairs(gemData.tags) do
			if on then t_insert(parts, tag) end
		end
	end
	local ge = gemData.grantedEffect
	if ge and ge.description then
		t_insert(parts, ge.description)
	end
	if ge and ge.statSets then
		for _, ss in ipairs(ge.statSets) do
			for _, cs in ipairs(ss.constantStats or { }) do
				if cs[1] then t_insert(parts, (cs[1]:gsub("_", " "))) end
			end
		end
	end
	return table.concat(parts, " "):lower()
end

local function makeHeaderLabel(baseLabel, sortState, colIndex)
	return function()
		if sortState.col == colIndex then
			return "^xFFFF77" .. baseLabel .. (sortState.asc and " ^" or " v")
		end
		return baseLabel
	end
end

local function toggleSort(sortState, colIndex, defaultAsc)
	if sortState.col == colIndex then
		sortState.asc = not sortState.asc
	else
		sortState.col = colIndex
		sortState.asc = defaultAsc or false
	end
end

local function makeBaseItem(baseName, baseDef)
	if not baseDef then
		return nil
	end
	local impLines = { }
	if baseDef.implicit and baseDef.implicit ~= "" then
		for line in baseDef.implicit:gmatch("[^\n]+") do
			local clean = line:gsub("%b{}", "")
			if clean ~= "" then
				t_insert(impLines, itemLib.applyRange(clean, 0.75))
			end
		end
	end
	local lines = {
		"Rarity: NORMAL",
		baseName,
		"Quality: 20",
		"Implicits: " .. tostring(#impLines),
	}
	for _, imp in ipairs(impLines) do
		t_insert(lines, imp)
	end
	local ok, item = pcall(function()
		local it = new("Item"):Item(table.concat(lines, "\n"))
		if it.base then
			it:BuildModList()
			return it
		end
		return nil
	end)
	return ok and item or nil
end

local function isItemCompatibleWithPlannerSlot(itemsTab, item, slotName)
	if not item or not item.base then
		return false
	end
	if itemsTab:IsItemValidForSlot(item, slotName) then
		return true
	end
	-- For Offhand / Weapon 2, allow browsing ALL offhand & 1H types (Quiver, Shield, Focus, Sceptre, Wand, 1H weapons)
	-- even when a 2H weapon like a Bow is currently equipped in Weapon 1.
	if slotName == "Weapon 2" then
		local t = item.type
		if t == "Quiver" or t == "Shield" or t == "Focus" or t == "Sceptre" or t == "Wand" then
			return true
		end
		if item.base.tags and (item.base.tags.onehand or item.base.tags.one_hand_weapon) then
			return true
		end
	end
	return false
end

local function makeCraftedRare(tpl)
	local baseList = data.itemBasesByName and data.itemBasesByName[tpl.base]
	local baseDef = baseList and baseList[1]
	if not baseDef then
		return nil
	end
	local impLines = { }
	if baseDef.implicit and baseDef.implicit ~= "" then
		for line in baseDef.implicit:gmatch("[^\n]+") do
			local clean = line:gsub("%b{}", "")
			if clean ~= "" then
				t_insert(impLines, itemLib.applyRange(clean, 0.75))
			end
		end
	end
	local lines = {
		"Rarity: RARE",
		tpl.name,
		tpl.base,
		"Quality: 20",
		"Implicits: " .. tostring(#impLines),
	}
	for _, imp in ipairs(impLines) do
		t_insert(lines, imp)
	end
	for _, m in ipairs(tpl.mods) do
		t_insert(lines, m)
	end
	local ok, item = pcall(function()
		local it = new("Item"):Item(table.concat(lines, "\n"))
		it:BuildModList()
		return it
	end)
	return ok and item or nil
end

local ARMOUR_SUBTYPE_INFO = {
	["Armour"] = { label = "Armour", short = "Arm" },
	["Evasion"] = { label = "Evasion", short = "Eva" },
	["Energy Shield"] = { label = "Energy Shield", short = "ES" },
	["Armour/Evasion"] = { label = "Armour / Evasion", short = "Arm/Eva" },
	["Armour/Energy Shield"] = { label = "Armour / ES", short = "Arm/ES" },
	["Evasion/Energy Shield"] = { label = "Evasion / ES", short = "Eva/ES" },
	["Armour/Evasion/Energy Shield"] = { label = "Armour / Eva / ES", short = "Tri" },
}

local function extractBaseFamily(baseName)
	if not baseName or baseName == "" then
		return nil
	end
	-- Multi-word specific PoE 2 base families first
	if baseName:find("Tower Shield", 1, true) then return "Tower Shield" end
	if baseName:find("Crest Shield", 1, true) then return "Crest Shield" end
	if baseName:find("Morning Star", 1, true) then return "Morning Star" end
	if baseName:find("Mail Breaker", 1, true) then return "Mail Breaker" end
	if baseName:find("Plate Piercer", 1, true) then return "Plate Piercer" end
	local lastWord = baseName:match("(%S+)$")
	return lastWord
end

local function getItemTypeInfo(item)
	if not item then
		return "OTHER", "Other", nil, nil, "Other"
	end
	local t = item.type or (item.base and item.base.type) or "Item"
	local sub = item.base and item.base.subType or nil
	local baseName = item.baseName or (item.base and item.base.name) or ""
	local fam = extractBaseFamily(baseName)

	if t == "Staff" then
		if sub == "Warstaff" then
			return "Quarterstaff", "Quarterstaff", nil, nil, "Qstaff"
		end
		return "Staff", "Staff", nil, nil, "Staff"
	elseif t == "Shield" then
		local setName = fam
		if sub == "Armour" then
			setName = "Tower Shield"
		elseif sub == "Evasion" then
			setName = "Buckler"
		elseif sub == "Armour/Evasion" then
			setName = "Targe"
		elseif sub == "Armour/Energy Shield" then
			setName = "Crest Shield"
		end
		local setKey = setName and ("SET:" .. setName) or nil
		return "Shield", "Shield (All)", setKey, setName, setName or "Shield"
	elseif t == "Body Armour" or t == "Helmet" or t == "Gloves" or t == "Boots" then
		local info = sub and ARMOUR_SUBTYPE_INFO[sub]
		local typeKey = info and ("Armour:" .. sub) or "Armour:Other"
		local typeLabel = info and info.label or "Other Armour"
		local defShort = info and info.short or "Arm"
		local setName = fam
		local setKey = setName and ("SET:" .. setName) or nil
		local colShort = setName and (setName .. " (" .. defShort .. ")") or typeLabel
		return typeKey, typeLabel, setKey, setName, colShort
	elseif t == "Flask" then
		if sub == "Life" then
			return "Flask:Life", "Life Flask", nil, nil, "Life Flask"
		elseif sub == "Mana" then
			return "Flask:Mana", "Mana Flask", nil, nil, "Mana Flask"
		end
		return "Flask", "Flask", nil, nil, "Flask"
	elseif t == "Ring" or t == "Amulet" or t == "Belt" or t == "Charm" then
		local bName = (baseName ~= "" and baseName) or t
		return t .. ":" .. bName, bName, nil, nil, bName
	else
		-- Weapons & Offhands (Bow, Crossbow, Wand, Sceptre, Focus, Quiver, Maces, Axes, Swords, Spears, Talismans, Daggers, Claws, Flails, Traps)
		local setKey, setLabel
		if fam and fam ~= "" and fam:lower() ~= t:lower() then
			setKey = "SET:" .. fam
			setLabel = fam
		end
		local colShort = setLabel or t
		if colShort == "Quarterstaff" then colShort = "Qstaff" end
		return t, t, setKey, setLabel, colShort
	end
end

---@class PlannerTab: ControlHost, Control
local PlannerTabClass = newClass("PlannerTab", "ControlHost", "Control")

function PlannerTabClass:PlannerTab(build)
	self:ControlHost()
	self:Control()

	self.build = build
	self.modFlag = false

	self.focusIndex = 1
	self.rangeIndex = 2 -- default 8 pts
	self.upgradeFilterIndex = 1 -- All Choices
	self.rightModeIndex = 1 -- Skill Tree Nodes (2 = Support Gem Choices)
	self.showBeta = false
	self.topOffset = 0
	self.lastRevision = -1
	self.cacheRev = -1
	self.lastFocus = nil
	self.lastRange = nil
	self.lastUpgradeSlot = nil
	self.lastUpgradeRev = -1
	self.lastUpgradeFilter = nil
	self.lastUpgradeFocus = nil
	self.lastUpgradeBeta = nil
	self.lastGemRev = -1
	self.lastGemFocus = nil
	self.lastGemGroup = nil
	self.lastGemBeta = nil

	-- Bounded per-revision caches (cleared whenever outputRevision changes)
	self.baseCache = nil
	self.upgradeEvalCache = { }
	self.treeEvalCache = { }
	self.gemEvalCache = { }
	self.pendingTask = nil

	-- Full cached data pools + filtered/sorted display lists
	self.gearRows = { }
	self.allUpgradeRows = { }
	self.upgradeRows = { }
	self.allTreeRows = { }
	self.treeRows = { }
	self.allGemRows = { }
	self.gemRows = { }

	-- Per-table sort states (click any column header to toggle!)
	self.gearSort = { col = 1, asc = true }
	self.upgradeSort = { col = 5, asc = false }
	self.treeSort = { col = 5, asc = false }
	self.gemSort = { col = 4, asc = false }

	self.upgradeTypeKey = "ALL"
	self.upgradeTypeOptions = { { id = "ALL", label = "All Types" } }
	self.gearSearchStr = ""
	self.skillSearchStr = ""

	self.affixValues = { }
	self.insights = { }
	self.slotRevertHistory = { }
	self.selectedGear = nil
	self.selectedUpgrade = nil
	self.selectedNodeRow = nil
	self.selectedGemRow = nil
	self.summaryLine1 = ""
	self.summaryLine2 = ""
	self.cardTooltip = new("Tooltip"):Tooltip()
	self.dragState = nil

	local function leftColW()
		return m_max(280, m_floor(((self.width or 968) - 30) * 0.47))
	end
	local function rightColX()
		return 20 + leftColW()
	end
	local function rightColW()
		return m_max(280, (self.width or 968) - rightColX() - 10)
	end

	-- Top bar controls (dynamically reflowed in LayoutToolbar)
	self.controls.focusLabel = new("LabelControl"):LabelControl({ "TOPLEFT", self, "TOPLEFT" }, { 10, 10, 0, 16 }, "^7Focus:")
	self.controls.focusSelect = new("DropDownControl"):DropDownControl({ "TOPLEFT", self, "TOPLEFT" }, { 56, 8, 146, 20 }, FOCUS_MODES, function(index, value)
		self.focusIndex = index
		self:RefreshAnalysis(false, true)
	end)
	self.controls.focusSelect.selIndex = self.focusIndex

	self.controls.rangeLabel = new("LabelControl"):LabelControl({ "TOPLEFT", self, "TOPLEFT" }, { 208, 10, 0, 16 }, "^7Range:")
	self.controls.rangeSelect = new("DropDownControl"):DropDownControl({ "TOPLEFT", self, "TOPLEFT" }, { 256, 8, 58, 20 }, RANGE_OPTIONS, function(index, value)
		self.rangeIndex = index
		self:RefreshAnalysis(false, true)
	end)
	self.controls.rangeSelect.selIndex = self.rangeIndex

	self.controls.rightModeSelect = new("DropDownControl"):DropDownControl({ "TOPLEFT", self, "TOPLEFT" }, { 320, 8, 140, 20 }, RIGHT_MODES, function(index, value)
		self.rightModeIndex = index
		if index == 2 then
			self:RefreshSupportChoices(false, true)
		else
			self:ApplyTreeFilterAndSort()
		end
	end)
	self.controls.rightModeSelect.selIndex = self.rightModeIndex

	self.controls.showBeta = new("CheckBoxControl"):CheckBoxControl({ "TOPLEFT", self, "TOPLEFT" }, { 504, 9, 18 }, "^7Beta:", function(state)
		self.showBeta = state
		self:RefreshUpgradesForSelectedSlot(false, true)
		if self.rightModeIndex == 2 then
			self:RefreshSupportChoices(false, true)
		end
	end, "Include pre-1.0 Beta uniques and Beta support gems (labeled [Beta]).")
	self.controls.showBeta.state = self.showBeta

	self.controls.refreshBtn = new("ButtonControl"):ButtonControl({ "TOPLEFT", self, "TOPLEFT" }, { 528, 8, 62, 20 }, "Refresh", function()
		self:RefreshAnalysis(true, true)
	end)
	self.controls.equipUpgradeBtn = new("ButtonControl"):ButtonControl({ "TOPLEFT", self, "TOPLEFT" }, { 596, 8, 94, 20 }, colorCodes.POSITIVE .. "Equip Gear", function()
		self:EquipSelectedUpgrade()
	end)
	self.controls.equipUpgradeBtn.enabled = function()
		return self.selectedGear ~= nil and self.selectedUpgrade ~= nil
	end
	self.controls.revertSlotBtn = new("ButtonControl"):ButtonControl({ "TOPLEFT", self, "TOPLEFT" }, { 694, 8, 78, 20 }, "Revert Slot", function()
		self:RevertSelectedSlot()
	end)
	self.controls.revertSlotBtn.enabled = function()
		return self.selectedGear ~= nil and self.slotRevertHistory[self.selectedGear.slot] ~= nil
	end
	self.controls.openItemsBtn = new("ButtonControl"):ButtonControl({ "TOPLEFT", self, "TOPLEFT" }, { 776, 8, 84, 20 }, "Edit in Items", function()
		self:JumpToSelectedGear()
	end)
	self.controls.rightActionBtn = new("ButtonControl"):ButtonControl({ "TOPLEFT", self, "TOPLEFT" }, { 864, 8, 122, 20 }, function()
		if self.rightModeIndex == 2 then
			return colorCodes.POSITIVE .. "Add Support Gem"
		end
		return "Jump to Tree Node"
	end, function()
		if self.rightModeIndex == 2 then
			self:AddSelectedSupportGem()
		elseif self.selectedNodeRow then
			self:JumpToNode(self.selectedNodeRow.node)
		else
			self.build.viewMode = "TREE"
		end
	end)
	self.controls.rightActionBtn.enabled = function()
		if self.rightModeIndex == 2 then
			return self.selectedGemRow ~= nil
		end
		return self.selectedNodeRow ~= nil
	end

	-- Left Panel (Top): Equipped Gear Slots List (clickable headers!)
	self.controls.gearHeader = new("LabelControl"):LabelControl({ "TOPLEFT", self, "TOPLEFT" }, { 10, 182, 0, 16 }, function()
		local lw = leftColW()
		local txt = lw < 420
			and "^7Equipped Gear ^8(Click slot / sort headers)"
			or "^7Equipped Gear ^8(Click slot to browse below · Click column headers to sort)"
		return (truncateColoredText(txt, 16, lw))
	end)
	self.controls.gearHeader.y = function()
		return 182 + self.topOffset
	end
	local gearList = new("ListControl"):ListControl({ "TOPLEFT", self, "TOPLEFT" }, { 10, 202, 440, 175 }, 17, "VERTICAL", false, self.gearRows)
	gearList.colLabels = true
	gearList.colList = {
		{ width = 95, label = makeHeaderLabel("Slot", self.gearSort, 1), sortable = true },
		{ width = 160, label = makeHeaderLabel("Equipped Item", self.gearSort, 2), sortable = true },
		{ width = 66, label = makeHeaderLabel("Status", self.gearSort, 3), sortable = true },
		{ width = 135, label = makeHeaderLabel("Impact / Gap", self.gearSort, 4), sortable = true },
	}
	gearList.ReSort = function(listCtrl, colIndex)
		toggleSort(self.gearSort, colIndex, colIndex <= 3)
		self:ApplyGearSort()
	end
	gearList.y = function()
		return 202 + self.topOffset
	end
	gearList.width = leftColW
	gearList.height = function()
		return m_max(105, m_floor((self.height - (270 + self.topOffset)) * 0.41))
	end
	gearList.GetRowValue = function(listCtrl, col, index, row)
		if col == 1 then return "^7" .. row.label
		elseif col == 2 then return row.itemLabel
		elseif col == 3 then return row.statusLabel
		elseif col == 4 then return row.note
		end
		return ""
	end
	gearList.OnSelClick = function(listCtrl, index, row, doubleClick)
		self.selectedGear = row
		self:RefreshUpgradesForSelectedSlot(false, true)
		if doubleClick then
			self:JumpToSelectedGear()
		end
	end
	gearList.AddValueTooltip = function(listCtrl, tooltip, index, row)
		if main.popups[1] or (self.dragState and self.dragState.active) then
			tooltip:Clear()
			return
		end
		if row and row.item and tooltip:CheckForUpdate(row.item, self.build.outputRevision) then
			self.build.itemsTab:AddItemTooltip(tooltip, row.item, self.build.itemsTab.slots[row.slot])
		elseif row and not row.item and tooltip:CheckForUpdate(row.slot) then
			tooltip:AddLine(16, "^7" .. row.label .. " (Empty)")
			tooltip:AddLine(14, colorCodes.WARNING .. "Select a potential upgrade below to equip, or double-click to edit in Items.")
		end
	end
	local origGearKeyDown = gearList.OnKeyDown
	gearList.OnKeyDown = function(listCtrl, key, doubleClick)
		local ret = origGearKeyDown(listCtrl, key, doubleClick)
		if key == "LEFTBUTTON" and not doubleClick then
			local idx = listCtrl:GetHoverIndex()
			local row = idx and listCtrl.list[idx]
			if row and row.item then
				local cx, cy = GetCursorPos()
				self:BeginDrag("GEAR_SLOT", { srcSlot = row.slot, srcItem = row.item, srcGearRow = row }, cx, cy)
			end
		end
		return ret
	end
	self.controls.gearList = gearList

	-- Left Panel (Bottom): Potential Gear Choices Header + Filter + Search Bar + Sortable List
	self.controls.upgradeHeader = new("LabelControl"):LabelControl({ "TOPLEFT", self, "TOPLEFT" }, { 10, 385, 0, 16 }, function()
		local slotTitle = self.selectedGear and self.selectedGear.label or "Slot"
		local prog = (self.pendingTask and self.pendingTask.kind == "UPGRADES" and self.pendingTask.total > 0)
			and s_format(" [%d%%]", m_floor((self.pendingTask.idx - 1) / self.pendingTask.total * 100)) or ""
		local txt = s_format("^7Gear Choices: ^xFFFF77%s ^8(%d/%d%s)", slotTitle, #self.upgradeRows, #self.allUpgradeRows, prog)
		return (truncateColoredText(txt, 16, leftColW() - 124))
	end)
	self.controls.upgradeHeader.y = function()
		return 208 + self.topOffset + self.controls.gearList.height()
	end

	self.controls.upgradeFilter = new("DropDownControl"):DropDownControl({ "TOPLEFT", self, "TOPLEFT" }, { 260, 383, 118, 19 }, UPGRADE_FILTERS, function(index, value)
		self.upgradeFilterIndex = index
		self:RefreshUpgradesForSelectedSlot(false, true)
	end)
	self.controls.upgradeFilter.selIndex = self.upgradeFilterIndex
	self.controls.upgradeFilter.x = function()
		return 10 + leftColW() - 118
	end
	self.controls.upgradeFilter.y = function()
		return 206 + self.topOffset + self.controls.gearList.height()
	end

	local function typeDropW()
		local lw = leftColW()
		if lw < 360 then
			return 132
		end
		return m_min(186, m_floor(lw * 0.38))
	end

	self.controls.gearSearch = new("EditControl"):EditControl({ "TOPLEFT", self, "TOPLEFT" }, { 10, 405, 300, 19 }, "", "Search gear / mods", "%c", 100, function(buf)
		self.gearSearchStr = buf or ""
		self:ApplyUpgradeFilterAndSort()
	end, nil, nil, true)
	self.controls.gearSearch.y = function()
		return 228 + self.topOffset + self.controls.gearList.height()
	end
	self.controls.gearSearch.width = function()
		return m_max(90, leftColW() - typeDropW() - 6)
	end

	self.controls.upgradeTypeFilter = new("DropDownControl"):DropDownControl({ "TOPLEFT", self, "TOPLEFT" }, { 316, 405, 148, 19 }, self.upgradeTypeOptions, function(index, value)
		self.upgradeTypeKey = (value and value.id) or "ALL"
		self:ApplyUpgradeFilterAndSort()
	end)
	self.controls.upgradeTypeFilter.enableDroppedWidth = true
	self.controls.upgradeTypeFilter.selIndex = 1
	self.controls.upgradeTypeFilter.x = function()
		return 10 + leftColW() - (self.controls.upgradeTypeFilter.width or 148)
	end
	self.controls.upgradeTypeFilter.y = function()
		return 228 + self.topOffset + self.controls.gearList.height()
	end

	local upgradeList = new("ListControl"):ListControl({ "TOPLEFT", self, "TOPLEFT" }, { 10, 428, 440, 210 }, 17, "VERTICAL", false, self.upgradeRows)
	upgradeList.colLabels = true
	upgradeList.colList = {
		{ width = 160, label = makeHeaderLabel("Potential Gear", self.upgradeSort, 1), sortable = true },
		{ width = 76, label = makeHeaderLabel("Type", self.upgradeSort, 2), sortable = true },
		{ width = 62, label = makeHeaderLabel("DPS", self.upgradeSort, 3), sortable = true },
		{ width = 62, label = makeHeaderLabel("EHP", self.upgradeSort, 4), sortable = true },
		{ width = 100, label = makeHeaderLabel("Key Benefit", self.upgradeSort, 5), sortable = true },
	}
	upgradeList.ReSort = function(listCtrl, colIndex)
		toggleSort(self.upgradeSort, colIndex, colIndex <= 2)
		self:ApplyUpgradeFilterAndSort()
	end
	upgradeList.y = function()
		return 250 + self.topOffset + self.controls.gearList.height()
	end
	upgradeList.width = leftColW
	upgradeList.height = function()
		local topY = upgradeList.y()
		return m_max(95, (self.height - 62) - topY)
	end
	upgradeList.GetRowValue = function(listCtrl, col, index, row)
		if col == 1 then return row.nameLabel
		elseif col == 2 then return row.typeColLabel or ""
		elseif col == 3 then return row.dpsLabel
		elseif col == 4 then return row.ehpLabel
		elseif col == 5 then return row.reason
		end
		return ""
	end
	upgradeList.OnSelClick = function(listCtrl, index, row, doubleClick)
		self.selectedUpgrade = row
		if doubleClick then
			self:EquipSelectedUpgrade()
		end
	end
	upgradeList.AddValueTooltip = function(listCtrl, tooltip, index, row)
		if main.popups[1] or (self.dragState and self.dragState.active) then
			tooltip:Clear()
			return
		end
		if row and row.item and self.selectedGear and tooltip:CheckForUpdate(row.item, self.selectedGear.slot, self.build.outputRevision) then
			local slot = self.build.itemsTab.slots[self.selectedGear.slot]
			self.build.itemsTab:AddItemTooltip(tooltip, row.item, slot)
			tooltip:AddSeparator(10)
			tooltip:AddLine(14, colorCodes.TIP .. "Double-click (or drag onto a gear slot above) to swap into " .. self.selectedGear.label .. ".")
		end
	end
	local origUpgradeKeyDown = upgradeList.OnKeyDown
	upgradeList.OnKeyDown = function(listCtrl, key, doubleClick)
		local ret = origUpgradeKeyDown(listCtrl, key, doubleClick)
		if key == "LEFTBUTTON" and not doubleClick then
			local idx = listCtrl:GetHoverIndex()
			local row = idx and listCtrl.list[idx]
			if row and row.item then
				local cx, cy = GetCursorPos()
				self:BeginDrag("UPGRADE_ITEM", { item = row.item, upgradeRow = row }, cx, cy)
			end
		end
		return ret
	end
	self.controls.upgradeList = upgradeList

	-- Right Panel: Header + Skill/Node Search Bar + Sortable Tree / Support Gem List
	self.controls.treeHeader = new("LabelControl"):LabelControl({ "TOPLEFT", self, "TOPLEFT" }, { 460, 182, 0, 16 }, function()
		local rw = rightColW()
		local txt
		if self.rightModeIndex == 2 then
			local prog = (self.pendingTask and self.pendingTask.kind == "GEMS" and self.pendingTask.total > 0)
				and s_format(" [%d%%]", m_floor((self.pendingTask.idx - 1) / self.pendingTask.total * 100)) or ""
			txt = rw < 420
				and s_format("^7Support Gems ^8(%d/%d%s)", #self.gemRows, #self.allGemRows, prog)
				or s_format("^7Support Gem Choices ^8(%d/%d shown%s · Click headers to sort)", #self.gemRows, #self.allGemRows, prog)
		else
			local prog = (self.pendingTask and self.pendingTask.kind == "TREE" and self.pendingTask.total > 0)
				and s_format(" [%d%%]", m_floor((self.pendingTask.idx - 1) / self.pendingTask.total * 100)) or ""
			txt = rw < 420
				and s_format("^7Tree Potentials ^8(%d/%d%s)", #self.treeRows, #self.allTreeRows, prog)
				or s_format("^7Skill Tree Potentials ^8(%d/%d shown%s · Click headers to sort)", #self.treeRows, #self.allTreeRows, prog)
		end
		return (truncateColoredText(txt, 16, rw))
	end)
	self.controls.treeHeader.x = rightColX
	self.controls.treeHeader.y = function()
		return 182 + self.topOffset
	end

	self.controls.skillSearch = new("EditControl"):EditControl({ "TOPLEFT", self, "TOPLEFT" }, { 460, 200, 480, 19 }, "", "Search skills / nodes / stats", "%c", 100, function(buf)
		self.skillSearchStr = buf or ""
		if self.rightModeIndex == 2 then
			self:ApplyGemFilterAndSort()
		else
			self:ApplyTreeFilterAndSort()
		end
	end, nil, nil, true)
	self.controls.skillSearch.x = rightColX
	self.controls.skillSearch.y = function()
		return 200 + self.topOffset
	end
	self.controls.skillSearch.width = rightColW

	local treeList = new("ListControl"):ListControl({ "TOPLEFT", self, "TOPLEFT" }, { 460, 223, 480, 300 }, 17, "VERTICAL", false, self.treeRows)
	treeList.colLabels = true
	treeList.colList = {
		{ width = 145, label = makeHeaderLabel("Node", self.treeSort, 1), sortable = true },
		{ width = 38, label = makeHeaderLabel("Pts", self.treeSort, 2), sortable = true },
		{ width = 100, label = makeHeaderLabel("Gain", self.treeSort, 3), sortable = true },
		{ width = 62, label = makeHeaderLabel("Per Pt", self.treeSort, 4), sortable = true },
		{ width = 155, label = makeHeaderLabel("Why / Synergy", self.treeSort, 5), sortable = true },
	}
	treeList.ReSort = function(listCtrl, colIndex)
		toggleSort(self.treeSort, colIndex, colIndex == 1 or colIndex == 2)
		self:ApplyTreeFilterAndSort()
	end
	treeList.shown = function() return self.rightModeIndex == 1 end
	treeList.x = rightColX
	treeList.y = function()
		return 223 + self.topOffset
	end
	treeList.width = rightColW
	treeList.height = function()
		return m_max(145, self.height - (347 + self.topOffset))
	end
	treeList.GetRowValue = function(listCtrl, col, index, row)
		if col == 1 then return row.nameLabel
		elseif col == 2 then return row.ptsLabel
		elseif col == 3 then return row.gainLabel
		elseif col == 4 then return row.perPtLabel
		elseif col == 5 then return row.synergy
		end
		return ""
	end
	treeList.OnSelClick = function(listCtrl, index, row, doubleClick)
		self.selectedNodeRow = row
		if doubleClick and row and row.node then
			self:JumpToNode(row.node)
		end
	end
	treeList.AddValueTooltip = function(listCtrl, tooltip, index, row)
		if main.popups[1] then
			tooltip:Clear()
			return
		end
		if row and row.node and tooltip:CheckForUpdate(row.node.id, self.build.outputRevision) then
			tooltip:AddLine(18, row.nameLabel .. " ^8(" .. row.ptsLabel .. " pts)")
			tooltip:AddSeparator(10)
			for _, line in ipairs(row.node.sd or { }) do
				tooltip:AddLine(15, colorCodes.MAGIC .. line)
			end
			if row.calcOutput and self.lastCalcBase then
				tooltip:AddSeparator(10)
				self.build:AddStatComparesToTooltip(tooltip, self.lastCalcBase, row.calcOutput, "^7Allocating this node will give you:")
			end
			tooltip:AddSeparator(10)
			tooltip:AddLine(14, colorCodes.TIP .. "Double-click row (or click 'Jump to Tree Node') to locate on Skill Tree.")
		end
	end
	self.controls.treeList = treeList

	-- Support Gem Choices List (shown when rightModeIndex == 2, clickable headers!)
	local gemList = new("ListControl"):ListControl({ "TOPLEFT", self, "TOPLEFT" }, { 460, 223, 480, 300 }, 17, "VERTICAL", false, self.gemRows)
	gemList.colLabels = true
	gemList.colList = {
		{ width = 165, label = makeHeaderLabel("Support Gem", self.gemSort, 1), sortable = true },
		{ width = 82, label = makeHeaderLabel("DPS", self.gemSort, 2), sortable = true },
		{ width = 92, label = makeHeaderLabel("Max Poison", self.gemSort, 3), sortable = true },
		{ width = 155, label = makeHeaderLabel("Key Effect", self.gemSort, 4), sortable = true },
	}
	gemList.ReSort = function(listCtrl, colIndex)
		toggleSort(self.gemSort, colIndex, colIndex == 1)
		self:ApplyGemFilterAndSort()
	end
	gemList.shown = function() return self.rightModeIndex == 2 end
	gemList.x = rightColX
	gemList.y = function()
		return 223 + self.topOffset
	end
	gemList.width = rightColW
	gemList.height = function()
		return m_max(145, self.height - (347 + self.topOffset))
	end
	gemList.GetRowValue = function(listCtrl, col, index, row)
		if col == 1 then return row.nameLabel
		elseif col == 2 then return row.dpsLabel
		elseif col == 3 then return row.poisonLabel
		elseif col == 4 then return row.reason
		end
		return ""
	end
	gemList.OnSelClick = function(listCtrl, index, row, doubleClick)
		self.selectedGemRow = row
		if doubleClick and row then
			self:AddSelectedSupportGem()
		end
	end
	gemList.AddValueTooltip = function(listCtrl, tooltip, index, row)
		if main.popups[1] then
			tooltip:Clear()
			return
		end
		if row and row.gemData and tooltip:CheckForUpdate(row.gemData.id, self.build.outputRevision) then
			tooltip:AddLine(18, row.nameLabel)
			if row.calcOutput and self.lastCalcBase then
				tooltip:AddSeparator(10)
				self.build:AddStatComparesToTooltip(tooltip, self.lastCalcBase, row.calcOutput, "^7Adding this support gem will give you:")
			end
			tooltip:AddSeparator(10)
			tooltip:AddLine(14, colorCodes.TIP .. "Double-click (or click 'Add Support Gem') to socket into your active skill group.")
		end
	end
	self.controls.gemList = gemList

	return self
end

-- =========================================================================
-- FAST IN-MEMORY FILTERING & SORTING (ZERO RECALCULATION ON SEARCH OR SORT)
-- =========================================================================

function PlannerTabClass:ApplyGearSort()
	local col = self.gearSort.col
	local asc = self.gearSort.asc
	t_sort(self.gearRows, function(a, b)
		local va, vb
		if col == 1 then
			va, vb = a.slotIndex or 0, b.slotIndex or 0
		elseif col == 2 then
			va, vb = a.plainItemName or "", b.plainItemName or ""
		elseif col == 3 then
			va, vb = a.statusRank or 99, b.statusRank or 99
		else
			va, vb = a.totalImpact or 0, b.totalImpact or 0
		end
		if va == vb then
			return (a.slotIndex or 0) < (b.slotIndex or 0)
		end
		if asc then return va < vb else return va > vb end
	end)
end

function PlannerTabClass:RebuildUpgradeTypeOptions()
	local typeCounts, typeLabels = { }, { }
	local setCounts, setLabels = { }, { }
	for _, row in ipairs(self.allUpgradeRows) do
		local tk = row.typeKey or "OTHER"
		typeCounts[tk] = (typeCounts[tk] or 0) + 1
		if not typeLabels[tk] then
			typeLabels[tk] = row.typeLabel or tk
		end
		if row.setKey and row.setLabel then
			local sk = row.setKey
			setCounts[sk] = (setCounts[sk] or 0) + 1
			if not setLabels[sk] then
				setLabels[sk] = row.setLabel
			end
		end
	end

	local typeEntries = { }
	for k, c in pairs(typeCounts) do
		t_insert(typeEntries, { id = k, label = typeLabels[k], count = c })
	end
	t_sort(typeEntries, function(a, b)
		return a.label:lower() < b.label:lower()
	end)

	local setEntries = { }
	for k, c in pairs(setCounts) do
		t_insert(setEntries, { id = k, label = setLabels[k], count = c })
	end
	t_sort(setEntries, function(a, b)
		return a.label:lower() < b.label:lower()
	end)

	local opts = {
		{ id = "ALL", label = s_format("All Types (%d)", #self.allUpgradeRows) },
	}
	local selIdx = 1
	for _, e in ipairs(typeEntries) do
		t_insert(opts, { id = e.id, label = s_format("%s (%d)", e.label, e.count) })
		if self.upgradeTypeKey == e.id then
			selIdx = #opts
		end
	end
	for _, e in ipairs(setEntries) do
		t_insert(opts, { id = e.id, label = s_format("Set: %s (%d)", e.label, e.count) })
		if self.upgradeTypeKey == e.id then
			selIdx = #opts
		end
	end
	if selIdx == 1 then
		self.upgradeTypeKey = "ALL"
	end
	self.upgradeTypeOptions = opts
	if self.controls.upgradeTypeFilter then
		self.controls.upgradeTypeFilter:SetList(opts)
		self.controls.upgradeTypeFilter.selIndex = selIdx
	end
end

function PlannerTabClass:ApplyUpgradeFilterAndSort()
	local prevItem = self.selectedUpgrade and self.selectedUpgrade.item
	wipeTable(self.upgradeRows)
	self.selectedUpgrade = nil

	local q = self.gearSearchStr or ""
	local typeKey = self.upgradeTypeKey or "ALL"
	for _, row in ipairs(self.allUpgradeRows) do
		if (typeKey == "ALL" or row.typeKey == typeKey or row.setKey == typeKey) and matchesSearch(row.searchBlob, q) then
			t_insert(self.upgradeRows, row)
		end
	end

	local col = self.upgradeSort.col
	local asc = self.upgradeSort.asc
	t_sort(self.upgradeRows, function(a, b)
		local va, vb
		if col == 1 then
			va, vb = a.plainName or "", b.plainName or ""
		elseif col == 2 then
			va, vb = a.typeSortKey or "", b.typeSortKey or ""
		elseif col == 3 then
			va, vb = (a.metrics and a.metrics.dpsPct) or 0, (b.metrics and b.metrics.dpsPct) or 0
		elseif col == 4 then
			va, vb = (a.metrics and a.metrics.ehpPct) or 0, (b.metrics and b.metrics.ehpPct) or 0
		else
			va, vb = a.score or 0, b.score or 0
		end
		if va == vb then
			return (a.score or 0) > (b.score or 0)
		end
		if asc then return va < vb else return va > vb end
	end)

	-- Keep all matching rows (ListControl only renders visible viewport rows, so no arbitrary cap is needed)
	for _, row in ipairs(self.upgradeRows) do
		if prevItem and row.item == prevItem then
			self.selectedUpgrade = row
			break
		end
	end
	if not self.selectedUpgrade and self.upgradeRows[1] then
		self.selectedUpgrade = self.upgradeRows[1]
	end
end

function PlannerTabClass:ApplyTreeFilterAndSort()
	local prevId = self.selectedNodeRow and self.selectedNodeRow.node and self.selectedNodeRow.node.id
	wipeTable(self.treeRows)
	self.selectedNodeRow = nil

	local q = self.skillSearchStr or ""
	for _, row in ipairs(self.allTreeRows) do
		if matchesSearch(row.searchBlob, q) then
			t_insert(self.treeRows, row)
		end
	end

	local col = self.treeSort.col
	local asc = self.treeSort.asc
	t_sort(self.treeRows, function(a, b)
		local va, vb
		if col == 1 then
			va, vb = a.plainName or "", b.plainName or ""
		elseif col == 2 then
			va, vb = a.dist or 999, b.dist or 999
		elseif col == 3 then
			va, vb = a.score or 0, b.score or 0
		elseif col == 4 then
			va, vb = a.perPtVal or 0, b.perPtVal or 0
		else
			va, vb = a.rankScore or 0, b.rankScore or 0
		end
		if va == vb then
			return (a.dist or 999) < (b.dist or 999)
		end
		if asc then return va < vb else return va > vb end
	end)

	if q == "" then
		while #self.treeRows > 100 do
			t_remove(self.treeRows)
		end
	end
	for _, row in ipairs(self.treeRows) do
		if prevId and row.node and row.node.id == prevId then
			self.selectedNodeRow = row
			break
		end
	end
	if not self.selectedNodeRow and self.treeRows[1] then
		self.selectedNodeRow = self.treeRows[1]
	end
end

function PlannerTabClass:ApplyGemFilterAndSort()
	local prevId = self.selectedGemRow and self.selectedGemRow.gemData and self.selectedGemRow.gemData.id
	wipeTable(self.gemRows)
	self.selectedGemRow = nil

	local q = self.skillSearchStr or ""
	for _, row in ipairs(self.allGemRows) do
		if matchesSearch(row.searchBlob, q) then
			t_insert(self.gemRows, row)
		end
	end

	local col = self.gemSort.col
	local asc = self.gemSort.asc
	t_sort(self.gemRows, function(a, b)
		local va, vb
		if col == 1 then
			va, vb = a.plainName or "", b.plainName or ""
		elseif col == 2 then
			va, vb = a.dpsPct or 0, b.dpsPct or 0
		elseif col == 3 then
			va, vb = a.psnCapPct or 0, b.psnCapPct or 0
		else
			va, vb = a.score or 0, b.score or 0
		end
		if va == vb then
			return (a.score or 0) > (b.score or 0)
		end
		if asc then return va < vb else return va > vb end
	end)

	if q == "" then
		while #self.gemRows > 100 do
			t_remove(self.gemRows)
		end
	end
	for _, row in ipairs(self.gemRows) do
		if prevId and row.gemData and row.gemData.id == prevId then
			self.selectedGemRow = row
			break
		end
	end
	if not self.selectedGemRow and self.gemRows[1] then
		self.selectedGemRow = self.gemRows[1]
	end
end

function PlannerTabClass:JumpToNode(node)
	if not node then return end
	self.build.treeTab.jumpToNode = node
	self.build.treeTab.viewer.searchStr = node.dn or ""
	self.build.treeTab.viewer.searchStrCached = ""
	self.build.viewMode = "TREE"
end

function PlannerTabClass:JumpToSelectedGear()
	if self.selectedGear and self.build.itemsTab and self.build.itemsTab.slots[self.selectedGear.slot] then
		local slot = self.build.itemsTab.slots[self.selectedGear.slot]
		local equipped = slot.selItemId and self.build.itemsTab.items[slot.selItemId]
		if equipped and equipped.raw then
			local ok, cloned = pcall(function()
				local it = new("Item"):Item(equipped.raw)
				it:BuildModList()
				return it
			end)
			if ok and cloned then
				self.build.itemsTab:SetDisplayItem(cloned)
			end
		end
	end
	self.build.viewMode = "ITEMS"
end

function PlannerTabClass:EquipSelectedUpgrade()
	if not self.selectedGear or not self.selectedUpgrade or not self.selectedUpgrade.item then
		return
	end
	local itemsTab = self.build.itemsTab
	local slotName = self.selectedGear.slot
	local slot = itemsTab and itemsTab.slots[slotName]
	if not slot then
		return
	end
	local srcItem = self.selectedUpgrade.item
	if not srcItem.raw then
		return
	end
	if self.slotRevertHistory[slotName] == nil then
		self.slotRevertHistory[slotName] = slot.selItemId or 0
	end
	local newItem = new("Item"):Item(srcItem.raw)
	if newItem.NormaliseQuality then
		newItem:NormaliseQuality()
	end
	newItem:BuildModList()
	itemsTab:AddItem(newItem, true)
	-- If equipping an offhand onto Weapon 2 that conflicts with a 2H Weapon 1 (e.g. Shield while holding a Bow),
	-- save Weapon 1 in revert history and clear it cleanly so the new offhand equips without friction.
	if slotName == "Weapon 2" and not itemsTab:IsItemValidForSlot(newItem, "Weapon 2") then
		local w1Slot = itemsTab.slots["Weapon 1"]
		if w1Slot and (w1Slot.selItemId or 0) ~= 0 then
			if self.slotRevertHistory["Weapon 1"] == nil then
				self.slotRevertHistory["Weapon 1"] = w1Slot.selItemId
			end
			w1Slot:SetSelItemId(0)
		end
	end
	slot:SetSelItemId(newItem.id)
	-- Likewise, if equipping a new Weapon 1 makes the current Weapon 2 invalid, save & clear Weapon 2 cleanly.
	if slotName == "Weapon 1" then
		local w2Slot = itemsTab.slots["Weapon 2"]
		local w2Item = w2Slot and w2Slot.selItemId and itemsTab.items[w2Slot.selItemId]
		if w2Slot and w2Item and not itemsTab:IsItemValidForSlot(w2Item, "Weapon 2") then
			if self.slotRevertHistory["Weapon 2"] == nil then
				self.slotRevertHistory["Weapon 2"] = w2Slot.selItemId
			end
			w2Slot:SetSelItemId(0)
		end
	end
	itemsTab:PopulateSlots()
	itemsTab:AddUndoState()
	self.build.buildFlag = true
	self.build:OnFrame({ })
	self:RefreshAnalysis(false, true)
end

function PlannerTabClass:RevertSelectedSlot()
	if not self.selectedGear then
		return
	end
	local slotName = self.selectedGear.slot
	local prevId = self.slotRevertHistory[slotName]
	if prevId == nil then
		return
	end
	local itemsTab = self.build.itemsTab
	local slot = itemsTab and itemsTab.slots[slotName]
	if not slot then
		return
	end
	slot:SetSelItemId(prevId)
	self.slotRevertHistory[slotName] = nil
	itemsTab:PopulateSlots()
	itemsTab:AddUndoState()
	self.build.buildFlag = true
	self.build:OnFrame({ })
	self:RefreshAnalysis(false, true)
end

function PlannerTabClass:AddSelectedSupportGem()
	if not self.selectedGemRow or not self.selectedGemRow.gemData then
		return
	end
	local skillsTab = self.build.skillsTab
	local grp = skillsTab and skillsTab.socketGroupList and skillsTab.socketGroupList[self.build.mainSocketGroup]
	if not grp or not grp.gemList then
		return
	end
	local gemData = self.selectedGemRow.gemData
	t_insert(grp.gemList, {
		gemId = gemData.id,
		skillId = gemData.grantedEffectId,
		nameSpec = gemData.name,
		gemData = gemData,
		level = skillsTab:ProcessGemLevel(gemData),
		quality = skillsTab.defaultGemQuality or 0,
		count = 1,
		enabled = true,
		enableGlobal1 = true,
		enableGlobal2 = true,
	})
	skillsTab:ProcessSocketGroup(grp)
	skillsTab:AddUndoState()
	self.build.buildFlag = true
	self.build:OnFrame({ })
	self:RefreshAnalysis(false, true)
	self:RefreshSupportChoices(false, true)
end

function PlannerTabClass:EnsureCacheRevision(forceReset)
	local rev = self.build.outputRevision or 0
	if forceReset or self.cacheRev ~= rev then
		self.cacheRev = rev
		self.baseCache = nil
		self.upgradeEvalCache = { }
		self.treeEvalCache = { }
		self.gemEvalCache = { }
		self.pendingTask = nil
	end
	return rev
end

function PlannerTabClass:ScoreSupportRowsFromCache(evalList, base, focusId)
	wipeTable(self.allGemRows)
	local baseDps = getEffectiveDps(base)
	local baseMaxPsn = base.PoisonMaxStackDPS or 0
	for _, entry in ipairs(evalList) do
		local gemData = entry.gemData
		local out = entry.out
		local outDps = getEffectiveDps(out)
		local dpsPct = baseDps > 0 and (outDps - baseDps) / baseDps * 100 or 0
		local psnCapPct = baseMaxPsn > 0 and ((out.PoisonMaxStackDPS or 0) - baseMaxPsn) / baseMaxPsn * 100 or 0
		local singlePsnPct = (base.PoisonSingleDPS or 0) > 0 and ((out.PoisonSingleDPS or 0) - base.PoisonSingleDPS) / base.PoisonSingleDPS * 100 or 0
		local impalePct = (base.ImpaleDPS or 0) > 0 and ((out.ImpaleDPS or 0) - base.ImpaleDPS) / base.ImpaleDPS * 100 or 0
		local score
		if focusId == "POISON" then
			score = psnCapPct * 0.8 + dpsPct * 0.5 + singlePsnPct * 0.4
		elseif focusId == "IMPALE" then
			score = impalePct + dpsPct * 0.4
		else
			score = dpsPct + m_max(0, psnCapPct - dpsPct) * 0.4 + m_max(0, singlePsnPct) * 0.15
		end
		local gCol = gemData.tags and gemData.tags.dexterity and colorCodes.DEXTERITY
			or (gemData.tags and gemData.tags.strength and colorCodes.STRENGTH)
			or (gemData.tags and gemData.tags.intelligence and colorCodes.INTELLIGENCE)
			or colorCodes.GEM
		local betaTag = entry.isBeta and "^xB0B0B0[Beta] ^7" or ""
		local dpsStr = m_abs(dpsPct) >= 0.1 and s_format("%s%+.1f%%", dpsPct >= 0 and colorCodes.POSITIVE or colorCodes.NEGATIVE, dpsPct) or "^80.0%"
		local psnStr = baseMaxPsn > 0 and (m_abs(psnCapPct) >= 0.1 and s_format("%s%+.1f%%", psnCapPct >= 0 and colorCodes.CHAOS or colorCodes.NEGATIVE, psnCapPct) or "^80.0%") or "^8-"
		local reason
		if psnCapPct >= 15 and psnCapPct > dpsPct + 5 then
			reason = colorCodes.CHAOS .. s_format("Max Poison +%s", fmtCompact((out.PoisonMaxStackDPS or 0) - baseMaxPsn))
		elseif dpsPct >= 15 then
			reason = colorCodes.POSITIVE .. s_format("Huge +%s DPS", fmtCompact((out.CombinedDPS or 0) - baseDps))
		elseif dpsPct >= 5 then
			reason = colorCodes.POSITIVE .. s_format("+%s DPS", fmtCompact((out.CombinedDPS or 0) - baseDps))
		elseif singlePsnPct >= 5 then
			reason = colorCodes.CHAOS .. s_format("1-Poison %+.1f%%", singlePsnPct)
		elseif dpsPct < -5 then
			reason = colorCodes.NEGATIVE .. "Tradeoff / Utility"
		else
			reason = "^8Utility / Mechanic"
		end
		t_insert(self.allGemRows, {
			gemData = gemData,
			isBeta = entry.isBeta,
			plainName = (gemData.name or ""):lower(),
			nameLabel = betaTag .. gCol .. gemData.name,
			dpsLabel = dpsStr,
			poisonLabel = psnStr,
			dpsPct = dpsPct,
			psnCapPct = psnCapPct,
			reason = reason,
			score = score,
			calcOutput = out,
			searchBlob = buildGemSearchBlob(gemData, reason) .. (entry.isBeta and " beta" or ""),
		})
	end
	self:ApplyGemFilterAndSort()
end

function PlannerTabClass:RefreshSupportChoices(force, budgeted, deferStep)
	local rev = self:EnsureCacheRevision(false)
	local focus = FOCUS_MODES[self.focusIndex] or FOCUS_MODES[1]
	local mainGroupIdx = self.build.mainSocketGroup
	local skillsTab = self.build.skillsTab
	local includeBeta = self.showBeta or (skillsTab and skillsTab.showLegacyGems == true)
	local gemKey = tostring(mainGroupIdx or 0) .. "|" .. (includeBeta and "1" or "0")

	if force then
		self.gemEvalCache[gemKey] = nil
	end

	if not force and self.lastGemRev == rev and self.lastGemFocus == focus.id and self.lastGemGroup == mainGroupIdx and self.lastGemBeta == includeBeta and self.gemEvalCache[gemKey] then
		self:ApplyGemFilterAndSort()
		return
	end

	local grp = skillsTab and skillsTab.socketGroupList and skillsTab.socketGroupList[mainGroupIdx]
	local mainSkill = self.build.calcsTab.mainEnv and self.build.calcsTab.mainEnv.player and self.build.calcsTab.mainEnv.player.mainSkill
	if not grp or not grp.gemList or not mainSkill then
		self.lastGemRev = rev
		self.lastGemFocus = focus.id
		self.lastGemGroup = mainGroupIdx
		self.lastGemBeta = includeBeta
		wipeTable(self.allGemRows)
		self:ApplyGemFilterAndSort()
		return
	end

	local calcFunc, base = self.build.calcsTab:GetMiscCalculator(self.build)
	if not calcFunc or not base then
		self:ApplyGemFilterAndSort()
		return
	end
	self.lastCalcBase = base

	-- Cache hit: re-score in-memory without calling calcFunc
	if self.gemEvalCache[gemKey] then
		self.lastGemRev = rev
		self.lastGemFocus = focus.id
		self.lastGemGroup = mainGroupIdx
		self.lastGemBeta = includeBeta
		self:ScoreSupportRowsFromCache(self.gemEvalCache[gemKey], base, focus.id)
		return
	end

	local equippedIds = { }
	for _, g in ipairs(grp.gemList) do
		if g.gemId then equippedIds[g.gemId] = true end
		if g.nameSpec then equippedIds[g.nameSpec] = true end
	end

	local charLevel = self.build.characterLevel or 1
	local workList = { }
	for gemId, gemData in pairs(self.build.data.gems or { }) do
		local ge = gemData.grantedEffect
		local beta = isBetaGem(gemData)
		if ge and ge.support and not ge.fromItem and not ge.fromTree and (includeBeta or not beta) and not equippedIds[gemId] and not equippedIds[gemData.name] then
			local reqLvl = (ge.levels and ge.levels[1] and ge.levels[1].levelRequirement) or 1
			if reqLvl <= charLevel + 15 and calcLib.canGrantedEffectSupportActiveSkill(ge, mainSkill) then
				t_insert(workList, { gemData = gemData, isBeta = beta })
			end
		end
	end

	local evalList = { }
	local task = {
		kind = "GEMS",
		rev = rev,
		gemKey = gemKey,
		focusId = focus.id,
		mainGroupIdx = mainGroupIdx,
		includeBeta = includeBeta,
		grp = grp,
		slotIdx = #grp.gemList + 1,
		skillsTab = skillsTab,
		calcFunc = calcFunc,
		base = base,
		work = workList,
		evalList = evalList,
		idx = 1,
		total = #workList,
	}
	if budgeted then
		self.pendingTask = task
		if not deferStep then
			self:StepPendingWork(12)
		end
	else
		self:RunPendingTask(task, nil)
	end
end

function PlannerTabClass:BenchmarkAffixes(calcFunc, base)
	local results = { }
	local baseDps = getEffectiveDps(base)
	local baseEhp = base.TotalEHP or 0
	local baseMaxPoison = base.PoisonMaxStackDPS or 0
	for _, b in ipairs(AFFIX_BENCHMARKS) do
		local modList, extra = modLib.parseMod(b.line)
		if modList and not extra and #modList > 0 then
			local ml = new("ModList"):ModList()
			for _, m in ipairs(modList) do
				ml:AddMod(m)
			end
			local fakeNode = { id = -9001, type = "Normal", dn = "PlannerAffix", allocMode = 0, modList = ml }
			local out = calcFunc({ addNodes = { [fakeNode] = true } })
			if out then
				local outDps = getEffectiveDps(out)
				local dpsPct = baseDps > 0 and (outDps - baseDps) / baseDps * 100 or 0
				local ehpPct = baseEhp > 0 and ((out.TotalEHP or 0) - baseEhp) / baseEhp * 100 or 0
				local poisonCapPct = baseMaxPoison > 0 and ((out.PoisonMaxStackDPS or 0) - baseMaxPoison) / baseMaxPoison * 100 or 0
				local impalePct = (base.ImpaleStoredDamage or 0) > 0 and ((out.ImpaleStoredDamage or 0) - base.ImpaleStoredDamage) / base.ImpaleStoredDamage * 100 or 0
				local score = m_max(dpsPct, ehpPct, poisonCapPct * 0.5, impalePct * 0.4)
				if score > 0.25 then
					t_insert(results, {
						id = b.id,
						label = b.label,
						role = b.role,
						dpsPct = dpsPct,
						ehpPct = ehpPct,
						poisonCapPct = poisonCapPct,
						impalePct = impalePct,
						score = score,
					})
				end
			end
		end
	end
	t_sort(results, function(a, b) return a.score > b.score end)
	return results
end

function PlannerTabClass:ScoreComparison(focusId, out, base)
	local baseDps, isMinion = getEffectiveDps(base)
	local outDps = getEffectiveDps(out)
	local dpsPct = baseDps > 0 and (outDps - baseDps) / baseDps * 100 or 0
	local baseEhp = base.TotalEHP or 0
	local ehpPct = baseEhp > 0 and ((out.TotalEHP or 0) - baseEhp) / baseEhp * 100 or 0
	local basePoisonCap = base.PoisonMaxStackDPS or 0
	local poisonCapPct = basePoisonCap > 0 and ((out.PoisonMaxStackDPS or 0) - basePoisonCap) / basePoisonCap * 100 or 0
	local baseSinglePoison = base.PoisonSingleDPS or 0
	local singlePoisonPct = baseSinglePoison > 0 and ((out.PoisonSingleDPS or 0) - baseSinglePoison) / baseSinglePoison * 100 or 0
	local bleedPct = (base.BleedDPS or 0) > 0 and ((out.BleedDPS or 0) - base.BleedDPS) / base.BleedDPS * 100 or 0
	local ignitePct = (base.IgniteDPS or 0) > 0 and ((out.IgniteDPS or 0) - base.IgniteDPS) / base.IgniteDPS * 100 or 0
	local resGain = ((out.FireResist or 0) - (base.FireResist or 0))
		+ ((out.ColdResist or 0) - (base.ColdResist or 0))
		+ ((out.LightningResist or 0) - (base.LightningResist or 0))
		+ ((out.ChaosResist or 0) - (base.ChaosResist or 0))
	local spiritGain = (out.Spirit or 0) - (base.Spirit or 0)
	local armourPct = (base.Armour or 0) > 0 and ((out.Armour or 0) - base.Armour) / base.Armour * 100 or 0
	local blockGain = (out.EffectiveBlockChance or out.BlockChance or 0) - (base.EffectiveBlockChance or base.BlockChance or 0)
	local esPct = (base.EnergyShield or 0) > 0 and ((out.EnergyShield or 0) - base.EnergyShield) / base.EnergyShield * 100 or 0
	local evaPct = (base.Evasion or 0) > 0 and ((out.Evasion or 0) - base.Evasion) / base.Evasion * 100 or 0
	local deflectGain = (out.DeflectChance or 0) - (base.DeflectChance or 0)
	local impaleMagPct = (base.ImpaleStoredDamage or 0) > 0 and ((out.ImpaleStoredDamage or 0) - base.ImpaleStoredDamage) / base.ImpaleStoredDamage * 100 or 0
	local impaleExtPct = (base.ImpaleExtractPerHit or 0) > 0 and ((out.ImpaleExtractPerHit or 0) - base.ImpaleExtractPerHit) / base.ImpaleExtractPerHit * 100 or 0
	local impaleDpsPct = (base.ImpaleDPS or 0) > 0 and ((out.ImpaleDPS or 0) - base.ImpaleDPS) / base.ImpaleDPS * 100 or 0

	local score
	if focusId == "DPS" or focusId == "MINION" then
		score = dpsPct + (dpsPct == 0 and (singlePoisonPct * 0.4 + poisonCapPct * 0.25 + bleedPct * 0.35 + ignitePct * 0.35) or 0)
	elseif focusId == "POISON" then
		score = poisonCapPct * 0.75 + dpsPct * 0.5 + singlePoisonPct * 0.5
	elseif focusId == "BLEED_IGNITE" then
		score = m_max(bleedPct, ignitePct) * 0.8 + dpsPct * 0.5
	elseif focusId == "EHP" then
		score = ehpPct
	elseif focusId == "RESIST" then
		score = resGain * 2.0 + ehpPct * 0.5
	elseif focusId == "ARMOUR" then
		score = armourPct * 0.8 + blockGain * 3.0 + ehpPct * 0.7
	elseif focusId == "ES" then
		score = esPct + ehpPct * 0.6
	elseif focusId == "EVASION" then
		score = evaPct + deflectGain * 3.5 + ehpPct * 0.6
	elseif focusId == "IMPALE" then
		score = impaleDpsPct + impaleMagPct * 1.2 + impaleExtPct * 1.1 + ((out.ImpaleStacksMax or 0) - (base.ImpaleStacksMax or 0)) * 5
	else -- BALANCED
		local effDps = dpsPct + (dpsPct <= 0 and m_max(0, poisonCapPct * 0.45, singlePoisonPct * 0.55, bleedPct * 0.45, ignitePct * 0.45, impaleMagPct * 0.35, impaleExtPct * 0.3) or m_max(0, poisonCapPct - dpsPct) * 0.35)
		local effDef = ehpPct + resGain * 0.35 + deflectGain * 1.2 + blockGain * 1.2
		local spiritBonus = ((base.SpiritUnreserved or 0) < 0 and spiritGain > 0) and m_min(35, spiritGain * 0.7) or 0
		score = effDps + effDef * 1.15 + spiritBonus
	end

	return score, {
		dpsPct = dpsPct,
		ehpPct = ehpPct,
		poisonCapPct = poisonCapPct,
		singlePoisonPct = singlePoisonPct,
		bleedPct = bleedPct,
		ignitePct = ignitePct,
		resGain = resGain,
		spiritGain = spiritGain,
		armourPct = armourPct,
		blockGain = blockGain,
		esPct = esPct,
		evaPct = evaPct,
		deflectGain = deflectGain,
		impaleMagPct = impaleMagPct,
		impaleExtPct = impaleExtPct,
		impaleDpsPct = impaleDpsPct,
		isMinion = isMinion,
	}
end

function PlannerTabClass:ScoreUpgradesFromCache(evalList, base, focusId, filterId, currentName)
	wipeTable(self.allUpgradeRows)
	for _, cand in ipairs(evalList) do
		local sourceAllowed = true
		if filterId == "UNIQUES" then
			sourceAllowed = cand.isUniqueDB
		elseif filterId == "RARES" then
			sourceAllowed = cand.isCrafted or cand.isRareDB
		elseif filterId == "BASES" then
			sourceAllowed = cand.isBaseItem
		elseif filterId == "BUILD" then
			sourceAllowed = cand.isBuildItem
		elseif filterId == "ALL_GEAR" or filterId == "STRICT" then
			sourceAllowed = not cand.isBaseItem
		end
		if sourceAllowed and cand.title ~= currentName then
			local out = cand.out
			local score, m = self:ScoreComparison(focusId, out, base)
			local include
			if filterId == "STRICT" then
				include = (score > 0.25)
			else
				-- Show ALL valid gear for the selected slot (no hidden score cutoff!)
				include = true
			end
			if include then
				local rCol = cand.isCrafted and colorCodes.CRAFTED
					or (cand.isBaseItem and colorCodes.NORMAL)
					or (colorCodes[cand.item.rarity] or "^7")
				local betaTag = cand.isBeta and "^xB0B0B0[Beta] ^7" or ""
				local srcTag = cand.isBuildItem and "^x88CCFF[Build] ^7" or (cand.isBaseItem and "^xAAAAAA[Base] ^7" or "")
				local title = cand.title
				local dpsStr = m_abs(m.dpsPct) >= 0.1 and s_format("%s%+.1f%%", m.dpsPct >= 0 and colorCodes.POSITIVE or colorCodes.NEGATIVE, m.dpsPct) or "^80.0%"
				local ehpStr = m_abs(m.ehpPct) >= 0.1 and s_format("%s%+.1f%%", m.ehpPct >= 0 and colorCodes.POSITIVE or colorCodes.NEGATIVE, m.ehpPct) or "^80.0%"
				local reason
				if (base.SpiritUnreserved or 0) < 0 and m.spiritGain >= 20 then
					reason = colorCodes.SPIRIT .. s_format("+%d Spirit (fixes deficit!)", m.spiritGain)
				elseif m.resGain >= 15 then
					reason = colorCodes.FIRE .. s_format("+%d%% Res, %+.0f%% EHP", m.resGain, m.ehpPct)
				elseif m.poisonCapPct >= 10 and m.poisonCapPct > m.dpsPct + 3 then
					reason = colorCodes.CHAOS .. s_format("Max Poison %+.0f%%", m.poisonCapPct)
				elseif m.dpsPct >= 8 and m.ehpPct >= 4 then
					reason = colorCodes.POSITIVE .. "Big DPS & EHP upgrade"
				elseif m.dpsPct >= 5 then
					reason = colorCodes.POSITIVE .. s_format("+%s DPS", fmtCompact((out.CombinedDPS or 0) - (base.CombinedDPS or 0)))
				elseif m.ehpPct >= 5 then
					reason = colorCodes.LIFE .. s_format("+%s EHP", fmtCompact((out.TotalEHP or 0) - (base.TotalEHP or 0)))
				elseif m.deflectGain >= 2 then
					reason = colorCodes.EVASION .. s_format("+%d%% Deflect", m.deflectGain)
				elseif m.evaPct >= 5 then
					reason = colorCodes.EVASION .. s_format("+%.0f%% Evasion", m.evaPct)
				elseif m.impaleMagPct >= 5 or m.impaleExtPct >= 5 then
					reason = colorCodes.PHYS .. "Impale boost"
				else
					reason = cand.isBuildItem and "^x88CCFFIn Your Build"
						or (cand.isBaseItem and ("^8Base (" .. (cand.item.type or "Item") .. ")")
						or (cand.isCrafted and (colorCodes.CRAFTED .. "Crafted Rare")
						or (cand.isRareDB and (colorCodes.RARE .. "Rare Template")
						or ("^8Unique (" .. (cand.item.type or "Item") .. ")"))))
				end
				local typeKey, typeLabel, setKey, setLabel, colShort = getItemTypeInfo(cand.item)
				local sortKey = (setLabel and setLabel:lower() or typeLabel:lower()) .. "|" .. typeLabel:lower()
				t_insert(self.allUpgradeRows, {
					item = cand.item,
					isBeta = cand.isBeta,
					plainName = title:lower(),
					nameLabel = betaTag .. srcTag .. rCol .. title,
					typeKey = typeKey,
					typeLabel = typeLabel,
					setKey = setKey,
					setLabel = setLabel,
					typeSortKey = sortKey,
					typeColLabel = "^xB8C8DC" .. colShort,
					dpsLabel = dpsStr,
					ehpLabel = ehpStr,
					reason = reason,
					score = score,
					metrics = m,
					searchBlob = buildItemSearchBlob(cand.item, reason) .. " " .. typeLabel:lower() .. " " .. (setLabel and (setLabel:lower() .. " ") or "") .. colShort:lower() .. (cand.isBeta and " beta" or "") .. (cand.isBuildItem and " build stash" or "") .. (cand.isBaseItem and " base" or ""),
				})
			end
		end
	end
	self:RebuildUpgradeTypeOptions()
	self:ApplyUpgradeFilterAndSort()
end

function PlannerTabClass:RefreshUpgradesForSelectedSlot(force, budgeted, deferStep)
	if not self.selectedGear then
		wipeTable(self.allUpgradeRows)
		wipeTable(self.upgradeRows)
		self.selectedUpgrade = nil
		self:RebuildUpgradeTypeOptions()
		return
	end
	local rev = self:EnsureCacheRevision(false)
	local slotName = self.selectedGear.slot
	local focus = FOCUS_MODES[self.focusIndex] or FOCUS_MODES[1]
	local filter = UPGRADE_FILTERS[self.upgradeFilterIndex] or UPGRADE_FILTERS[1]
	local includeBeta = self.showBeta == true
	local includeBases = (filter.id == "BROWSE_ALL" or filter.id == "BASES")
	local currentItem = self.selectedGear.item
	local currentName = currentItem and (currentItem.title or currentItem.name) or ""
	local slotKey = slotName .. "|" .. (includeBeta and "1" or "0") .. "|" .. (includeBases and "B" or "G")

	if force then
		self.upgradeEvalCache[slotKey] = nil
	end

	if not force and self.lastUpgradeSlot == slotName and self.lastUpgradeRev == rev
		and self.lastUpgradeFilter == filter.id and self.lastUpgradeFocus == focus.id
		and self.lastUpgradeBeta == includeBeta and self.upgradeEvalCache[slotKey] then
		self:ApplyUpgradeFilterAndSort()
		return
	end

	local calcFunc, base = self.build.calcsTab:GetMiscCalculator(self.build)
	if not calcFunc or not base then
		return
	end
	self.lastCalcBase = base

	-- Cache hit for this slot: re-score/re-filter instantly without running calcFunc
	if self.upgradeEvalCache[slotKey] then
		self.lastUpgradeSlot = slotName
		self.lastUpgradeRev = rev
		self.lastUpgradeFilter = filter.id
		self.lastUpgradeFocus = focus.id
		self.lastUpgradeBeta = includeBeta
		self:ScoreUpgradesFromCache(self.upgradeEvalCache[slotKey], base, focus.id, filter.id, currentName)
		return
	end

	local itemsTab = self.build.itemsTab
	local candidates = { }
	local seenNames = { }
	local equippedId = itemsTab.slots[slotName] and itemsTab.slots[slotName].selItemId or 0

	-- 1. Items already saved in the user's build (stash / swap gear)
	for id, item in pairs(itemsTab.items or { }) do
		if id ~= equippedId and isItemCompatibleWithPlannerSlot(itemsTab, item, slotName) then
			local beta = isBetaItem(item)
			if includeBeta or not beta then
				local title = item.title or item.name or ("Item #" .. tostring(id))
				local key = "BUILD:" .. tostring(id)
				if not seenNames[key] then
					seenNames[key] = true
					t_insert(candidates, {
						item = item,
						title = title,
						isBuildItem = true,
						isCrafted = false,
						isUniqueDB = false,
						isRareDB = false,
						isBaseItem = false,
						isBeta = beta,
					})
				end
			end
		end
	end

	-- 2. Crafted Rare templates for this slot (all weapon/offhand types included!)
	for _, tpl in ipairs(CRAFTED_RARE_TEMPLATES[slotName] or { }) do
		local it = makeCraftedRare(tpl)
		if it and isItemCompatibleWithPlannerSlot(itemsTab, it, slotName) then
			seenNames[tpl.name] = true
			t_insert(candidates, {
				item = it,
				title = it.title or it.name or tpl.name,
				isBuildItem = false,
				isCrafted = true,
				isUniqueDB = false,
				isRareDB = false,
				isBaseItem = false,
				isBeta = false,
			})
		end
	end

	-- 3. ALL compatible Uniques and Rare Templates from PoB2 DB (no weapon-type filter, no 60-item cap!)
	local function addFromDB(db, isUniqueDB, isRareDB)
		if not db or not db.list then return end
		for _, item in pairs(db.list) do
			if item and item.base then
				local beta = isBetaItem(item)
				if includeBeta or not beta then
					local title = item.title or item.name or ""
					if title ~= "" and not seenNames[title] and isItemCompatibleWithPlannerSlot(itemsTab, item, slotName) then
						seenNames[title] = true
						t_insert(candidates, {
							item = item,
							title = title,
							isBuildItem = false,
							isCrafted = false,
							isUniqueDB = isUniqueDB,
							isRareDB = isRareDB,
							isBaseItem = false,
							isBeta = beta,
						})
					end
				end
			end
		end
	end
	addFromDB(main.uniqueDB, true, false)
	addFromDB(main.rareDB, false, true)

	-- 4. All visible PoE 2 1.0 Base Items when browsing "All + Bases" or "Base Items"
	if includeBases and data.itemBasesByName then
		for baseName, baseList in pairs(data.itemBasesByName) do
			local baseDef = baseList and baseList[1]
			if baseDef and not baseDef.hidden and not seenNames["BASE:" .. baseName] then
				local it = makeBaseItem(baseName, baseDef)
				if it and isItemCompatibleWithPlannerSlot(itemsTab, it, slotName) then
					seenNames["BASE:" .. baseName] = true
					t_insert(candidates, {
						item = it,
						title = baseName,
						isBuildItem = false,
						isCrafted = false,
						isUniqueDB = false,
						isRareDB = false,
						isBaseItem = true,
						isBeta = false,
					})
				end
			end
		end
	end

	local task = {
		kind = "UPGRADES",
		rev = rev,
		slotKey = slotKey,
		slotName = slotName,
		focusId = focus.id,
		filterId = filter.id,
		includeBeta = includeBeta,
		currentName = currentName,
		calcFunc = calcFunc,
		base = base,
		work = candidates,
		evalList = { },
		idx = 1,
		total = #candidates,
	}
	if budgeted then
		self.pendingTask = task
		if not deferStep then
			self:StepPendingWork(12)
		end
	else
		self:RunPendingTask(task, nil)
	end
end

function PlannerTabClass:ScoreNode(focusId, out, base, dist)
	local score, m = self:ScoreComparison(focusId, out, base)
	local pts = m_max(1, dist or 1)
	local baseDps = base.CombinedDPS or 0
	local baseEhp = base.TotalEHP or 0
	local basePoisonCap = base.PoisonMaxStackDPS or 0

	local gainLabel, perPtLabel, perPtVal
	if focusId == "DPS" then
		perPtVal = m.dpsPct / pts
		gainLabel = s_format("%s%+.1f%% DPS", m.dpsPct >= 0 and colorCodes.POSITIVE or colorCodes.NEGATIVE, m.dpsPct)
		perPtLabel = s_format("%+.1f%%", perPtVal)
	elseif focusId == "POISON" then
		if m.poisonCapPct > m.dpsPct + 1 then
			perPtVal = m.poisonCapPct / pts
			gainLabel = s_format("%s%+.1f%% MaxPsn", colorCodes.POSITIVE, m.poisonCapPct)
			perPtLabel = s_format("%+.1f%%", perPtVal)
		elseif m.singlePoisonPct > m.dpsPct + 1 then
			perPtVal = m.singlePoisonPct / pts
			gainLabel = s_format("%s%+.1f%% 1-Psn", colorCodes.POSITIVE, m.singlePoisonPct)
			perPtLabel = s_format("%+.1f%%", perPtVal)
		else
			perPtVal = m.dpsPct / pts
			gainLabel = s_format("%s%+.1f%% DPS", m.dpsPct >= 0 and colorCodes.POSITIVE or colorCodes.NEGATIVE, m.dpsPct)
			perPtLabel = s_format("%+.1f%%", perPtVal)
		end
	elseif focusId == "EHP" then
		perPtVal = m.ehpPct / pts
		gainLabel = s_format("%s%+.1f%% EHP", m.ehpPct >= 0 and colorCodes.POSITIVE or colorCodes.NEGATIVE, m.ehpPct)
		perPtLabel = s_format("%+.1f%%", perPtVal)
	elseif focusId == "RESIST" then
		perPtVal = m.resGain > 0 and (m.resGain / pts) or (m.ehpPct / pts)
		gainLabel = m.resGain > 0 and s_format("%s+%d%% Res", colorCodes.POSITIVE, m.resGain) or s_format("%s%+.1f%% EHP", colorCodes.POSITIVE, m.ehpPct)
		perPtLabel = m.resGain > 0 and s_format("+%.1f%%", perPtVal) or s_format("%+.1f%%", perPtVal)
	elseif focusId == "EVASION" then
		if m.deflectGain > 0 then
			perPtVal = m.deflectGain / pts
			gainLabel = s_format("%s+%d%% Defl", colorCodes.EVASION, m.deflectGain)
			perPtLabel = s_format("+%.1f%%", perPtVal)
		else
			perPtVal = m.evaPct / pts
			gainLabel = s_format("%s%+.1f%% Eva", colorCodes.EVASION, m.evaPct)
			perPtLabel = s_format("%+.1f%%", perPtVal)
		end
	elseif focusId == "IMPALE" then
		if m.impaleDpsPct > 0.5 then
			perPtVal = m.impaleDpsPct / pts
			gainLabel = s_format("%s%+.1f%% ImpDPS", colorCodes.POSITIVE, m.impaleDpsPct)
			perPtLabel = s_format("%+.1f%%", perPtVal)
		elseif m.impaleMagPct > 0.5 then
			perPtVal = m.impaleMagPct / pts
			gainLabel = s_format("%s%+.1f%% ImpMag", colorCodes.POSITIVE, m.impaleMagPct)
			perPtLabel = s_format("%+.1f%%", perPtVal)
		elseif m.impaleExtPct > 0.5 then
			perPtVal = m.impaleExtPct / pts
			gainLabel = s_format("%s%+.1f%% Extr", colorCodes.POSITIVE, m.impaleExtPct)
			perPtLabel = s_format("%+.1f%%", perPtVal)
		else
			local st = (out.ImpaleStacksMax or 0) - (base.ImpaleStacksMax or 0)
			perPtVal = st / pts
			gainLabel = s_format("%s+%d MaxImp", colorCodes.POSITIVE, st)
			perPtLabel = s_format("+%.1f", perPtVal)
		end
	else
		local effDps = m_max(m.dpsPct, m.poisonCapPct * 0.45, m.singlePoisonPct * 0.55, m.impaleMagPct * 0.35, m.impaleExtPct * 0.3)
		local effDef = m.ehpPct + m.resGain * 0.35 + m.deflectGain * 1.2
		if effDef > effDps and m.ehpPct >= 0.5 then
			perPtVal = m.ehpPct / pts
			gainLabel = s_format("%s%+.1f%% EHP", colorCodes.EVASION, m.ehpPct)
			perPtLabel = s_format("%+.1f%%", perPtVal)
		elseif m.poisonCapPct > m.dpsPct + 5 then
			perPtVal = m.poisonCapPct / pts
			gainLabel = s_format("%s%+.1f%% MaxPsn", colorCodes.POSITIVE, m.poisonCapPct)
			perPtLabel = s_format("%+.1f%%", perPtVal)
		elseif m.dpsPct >= 0.5 then
			perPtVal = m.dpsPct / pts
			gainLabel = s_format("%s%+.1f%% DPS", colorCodes.POSITIVE, m.dpsPct)
			perPtLabel = s_format("%+.1f%%", perPtVal)
		elseif m.singlePoisonPct >= 0.5 then
			perPtVal = m.singlePoisonPct / pts
			gainLabel = s_format("%s%+.1f%% 1-Psn", colorCodes.POSITIVE, m.singlePoisonPct)
			perPtLabel = s_format("%+.1f%%", perPtVal)
		elseif m.impaleMagPct >= 0.5 then
			perPtVal = m.impaleMagPct / pts
			gainLabel = s_format("%s%+.1f%% ImpMag", colorCodes.POSITIVE, m.impaleMagPct)
			perPtLabel = s_format("%+.1f%%", perPtVal)
		elseif m.impaleExtPct >= 0.5 then
			perPtVal = m.impaleExtPct / pts
			gainLabel = s_format("%s%+.1f%% Extr", colorCodes.POSITIVE, m.impaleExtPct)
			perPtLabel = s_format("%+.1f%%", perPtVal)
		else
			perPtVal = score / pts
			gainLabel = s_format("%s%+.1f%%", colorCodes.POSITIVE, score)
			perPtLabel = s_format("%+.1f%%", perPtVal)
		end
	end

	local synergy
	if m.resGain >= 8 then
		synergy = colorCodes.FIRE .. s_format("Fixes Res (+%d%% total)", m.resGain)
	elseif m.poisonCapPct >= 15 then
		synergy = colorCodes.CHAOS .. s_format("Poison Cap +%d%% (%+.0f)", m_floor(m.poisonCapPct + 0.5), (out.PoisonMaxStackDPS or 0) - basePoisonCap)
	elseif m.singlePoisonPct >= 3 and m.dpsPct < 0.5 then
		synergy = colorCodes.CHAOS .. s_format("Faster Poison Burst (%+.1f%%)", m.singlePoisonPct)
	elseif m.deflectGain >= 2 then
		synergy = colorCodes.EVASION .. s_format("Evasion->Deflect (+%d%%)", m.deflectGain)
	elseif m.evaPct >= 3 then
		synergy = colorCodes.EVASION .. s_format("Evasion +%d%% (+%.1f%% EHP)", m_floor(m.evaPct + 0.5), m.ehpPct)
	elseif m.impaleMagPct >= 5 then
		synergy = colorCodes.PHYS .. s_format("Impale Stored +%.1f%%", (out.ImpaleStoredDamage or 0) - (base.ImpaleStoredDamage or 0))
	elseif m.impaleExtPct >= 5 then
		synergy = colorCodes.PHYS .. s_format("Extracts +%.2f Imp/hit", (out.ImpaleExtractPerHit or 0) - (base.ImpaleExtractPerHit or 0))
	elseif m.dpsPct >= 3 and m.ehpPct >= 1.5 then
		synergy = colorCodes.POSITIVE .. s_format("Hybrid (+%.1f%% DPS, +%.1f%% EHP)", m.dpsPct, m.ehpPct)
	elseif m.dpsPct >= 3 then
		synergy = colorCodes.POSITIVE .. s_format("Strong Offence (+%s DPS)", fmtCompact((out.CombinedDPS or 0) - baseDps))
	elseif m.ehpPct >= 2 then
		synergy = colorCodes.LIFE .. s_format("Strong Defence (+%s EHP)", fmtCompact((out.TotalEHP or 0) - baseEhp))
	else
		synergy = "^8Utility / Secondary"
	end

	local rankScore = score / (pts ^ 0.65)
	return score, rankScore, gainLabel, perPtLabel, perPtVal, synergy
end

function PlannerTabClass:ScoreTreeNodesFromCache(nodes, base, focusId, maxDepth)
	wipeTable(self.allTreeRows)
	for _, node in ipairs(nodes) do
		local dist = node.pathDist
		if dist and dist < 1000 and (not maxDepth or dist <= maxDepth) then
			local out = self.treeEvalCache[node.modKey]
			if out then
				local score, rankScore, gainLabel, perPtLabel, perPtVal, synergy = self:ScoreNode(focusId, out, base, dist)
				if score > 0.1 or node.type == "Keystone" or node.type == "Notable" then
					local typeCol = node.type == "Keystone" and colorCodes.UNIQUE or (node.type == "Notable" and colorCodes.RARE or "^7")
					local dn = node.dn or "Node"
					local sdBlob = table.concat(node.sd or { }, " ")
					t_insert(self.allTreeRows, {
						node = node,
						plainName = dn:lower(),
						nameLabel = typeCol .. dn,
						ptsLabel = tostring(dist),
						gainLabel = gainLabel,
						perPtLabel = perPtLabel,
						perPtVal = perPtVal or 0,
						synergy = synergy,
						score = score,
						rankScore = rankScore,
						dist = dist,
						calcOutput = out,
						searchBlob = (dn .. " " .. sdBlob .. " " .. stripColor(synergy)):lower(),
					})
				end
			end
		end
	end
	self:ApplyTreeFilterAndSort()
end

function PlannerTabClass:RunPendingTask(task, deadlineMs)
	if not task then return true end
	if task.kind == "UPGRADES" then
		while task.idx <= task.total do
			local cand = task.work[task.idx]
			task.idx = task.idx + 1
			local ok, out = pcall(task.calcFunc, { repSlotName = task.slotName, repItem = cand.item })
			if ok and out then
				cand.out = out
				t_insert(task.evalList, cand)
			end
			if deadlineMs and GetTime() >= deadlineMs then
				self:ScoreUpgradesFromCache(task.evalList, task.base, task.focusId, task.filterId, task.currentName)
				return false
			end
		end
		self.upgradeEvalCache[task.slotKey] = task.evalList
		self.lastUpgradeSlot = task.slotName
		self.lastUpgradeRev = task.rev
		self.lastUpgradeFilter = task.filterId
		self.lastUpgradeFocus = task.focusId
		self.lastUpgradeBeta = task.includeBeta
		self:ScoreUpgradesFromCache(task.evalList, task.base, task.focusId, task.filterId, task.currentName)
		return true
	elseif task.kind == "TREE" then
		while task.idx <= task.total do
			local node = task.work[task.idx]
			task.idx = task.idx + 1
			if not self.treeEvalCache[node.modKey] then
				local ok, out = pcall(task.calcFunc, { addNodes = { [node] = true } })
				if ok and out then
					self.treeEvalCache[node.modKey] = out
				end
			end
			if deadlineMs and GetTime() >= deadlineMs then
				self:ScoreTreeNodesFromCache(task.eligibleNodes, task.base, task.focusId, task.maxDepth)
				return false
			end
		end
		self:ScoreTreeNodesFromCache(task.eligibleNodes, task.base, task.focusId, task.maxDepth)
		return true
	elseif task.kind == "GEMS" then
		while task.idx <= task.total do
			local entry = task.work[task.idx]
			task.idx = task.idx + 1
			local gemData = entry.gemData
			task.grp.gemList[task.slotIdx] = {
				gemId = gemData.id,
				skillId = gemData.grantedEffectId,
				nameSpec = gemData.name,
				gemData = gemData,
				level = task.skillsTab:ProcessGemLevel(gemData),
				quality = task.skillsTab.defaultGemQuality or 0,
				count = 1,
				enabled = true,
				enableGlobal1 = true,
				enableGlobal2 = true,
			}
			local ok, out = pcall(task.calcFunc, nil, false, nil, true)
			task.grp.gemList[task.slotIdx] = nil
			if ok and out then
				entry.out = out
				t_insert(task.evalList, entry)
			end
			if deadlineMs and GetTime() >= deadlineMs then
				self:ScoreSupportRowsFromCache(task.evalList, task.base, task.focusId)
				return false
			end
		end
		self.gemEvalCache[task.gemKey] = task.evalList
		self.lastGemRev = task.rev
		self.lastGemFocus = task.focusId
		self.lastGemGroup = task.mainGroupIdx
		self.lastGemBeta = task.includeBeta
		self:ScoreSupportRowsFromCache(task.evalList, task.base, task.focusId)
		return true
	end
	return true
end

function PlannerTabClass:StepPendingWork(budgetMs)
	local deadlineMs = budgetMs and (GetTime() + budgetMs) or nil
	while self.pendingTask do
		local task = self.pendingTask
		local done = self:RunPendingTask(task, deadlineMs)
		if not done then
			return
		end
		self.pendingTask = task.nextTask
	end
end

function PlannerTabClass:RefreshAnalysis(force, budgeted)
	local rev = self:EnsureCacheRevision(force)
	local focus = FOCUS_MODES[self.focusIndex] or FOCUS_MODES[1]
	local rangeOpt = RANGE_OPTIONS[self.rangeIndex] or RANGE_OPTIONS[2]

	if budgeted and self.pendingTask and rev == self.lastRevision and focus.id == self.lastFocus and rangeOpt.depth == self.lastRange then
		self:StepPendingWork(12)
		return
	end

	if not force and rev == self.lastRevision and focus.id == self.lastFocus and rangeOpt.depth == self.lastRange and not self.pendingTask then
		return
	end
	self.lastRevision = rev
	self.lastFocus = focus.id
	self.lastRange = rangeOpt.depth

	local calcFunc, base = self.build.calcsTab:GetMiscCalculator(self.build)
	if not calcFunc or not base then
		return
	end
	self.lastCalcBase = base

	-- 1. Base Snapshot, Affixes & Gear Impact (cached per revision!)
	if not self.baseCache then
		local mainEnv = self.build.calcsTab.mainEnv
		local mainSkill = mainEnv and mainEnv.player and mainEnv.player.mainSkill
		local skillName = (mainSkill and mainSkill.activeEffect and mainSkill.activeEffect.grantedEffect and mainSkill.activeEffect.grantedEffect.name) or "Main Skill"
		local statSetLabel = mainSkill and mainSkill.activeEffect and mainSkill.activeEffect.statSet and mainSkill.activeEffect.statSet.label
		local partStr = (statSetLabel and statSetLabel ~= skillName) and (" [" .. statSetLabel .. "]") or ((mainSkill and mainSkill.skillPartName) and (" [" .. mainSkill.skillPartName .. "]") or "")
		local effBaseDps, isMinionBuild = getEffectiveDps(base)
		local dpsLabel = isMinionBuild and "Minion DPS" or "Combined DPS"
		local dpsPart = s_format("^7%s%s   |   %s: ^x33FF77%s", skillName, partStr, dpsLabel, fmtCompact(effBaseDps))
		if (base.PoisonDPS or 0) > 0 then
			local avgStacks = (base.PoisonStackPotential or 0) * (base.PoisonStacksMax or 1)
			dpsPart = dpsPart .. s_format("   ^7|   Poison: ^xD02090%s ^8(Max-Stack: ^7%s ^8@ %.1f/%d stacks)", fmtCompact(base.PoisonDPS), fmtCompact(base.PoisonMaxStackDPS or base.PoisonDPS), avgStacks, base.PoisonStacksMax or 1)
		elseif (base.BleedDPS or 0) > 0 then
			dpsPart = dpsPart .. s_format("   ^7|   Bleed: ^xE06060%s   ^8(Avg Hit: ^7%s^8)", fmtCompact(base.BleedDPS), fmtCompact(base.AverageDamage or 0))
		elseif (base.IgniteDPS or 0) > 0 then
			dpsPart = dpsPart .. s_format("   ^7|   Ignite: ^xFF8833%s   ^8(Avg Hit: ^7%s^8)", fmtCompact(base.IgniteDPS), fmtCompact(base.AverageDamage or 0))
		elseif (base.ImpaleDPS or 0) > 0 then
			dpsPart = dpsPart .. s_format("   ^7|   Impale: ^xCCCCCC%s ^8(%.0f%% stored)", fmtCompact(base.ImpaleDPS), base.ImpaleStoredDamage or 30)
		elseif (base.AftershockChance or 0) > 0 then
			dpsPart = dpsPart .. s_format("   ^7|   Avg Hit: ^7%s   ^8(Aftershock: ^xE8B858%d%%^8)", fmtCompact(base.AverageDamage or 0), m_floor(base.AftershockChance))
		elseif (base.AverageDamage or 0) > 0 then
			dpsPart = dpsPart .. s_format("   ^7|   Avg Hit: ^7%s   ^8(%.2f/s)", fmtCompact(base.AverageDamage or 0), base.Speed or 0)
		end
		self.summaryLine1 = dpsPart

		local spiritCol = (base.SpiritUnreserved or 0) < 0 and colorCodes.NEGATIVE or colorCodes.SPIRIT
		local defPart
		local armour = m_floor(base.Armour or 0)
		local eva = m_floor(base.Evasion or 0)
		local es = m_floor(base.EnergyShield or 0)
		local blk = m_floor(base.EffectiveBlockChance or base.BlockChance or 0)
		if armour >= eva and armour >= es and armour > 0 then
			defPart = blk > 0
				and s_format("^7Arm: ^xD8C090%s ^8(%d%% Blk)", fmtCompact(armour), blk)
				or s_format("^7Arm: ^xD8C090%s ^8(%d%% DR)", fmtCompact(armour), m_floor(base.PhysicalDamageReduction or 0))
		elseif es >= eva and es > 0 then
			defPart = s_format("^7ES: %s%s", colorCodes.ES or "^x66CCFF", fmtCompact(es))
		else
			defPart = s_format("^7Eva: %s%d ^8(%d%%)", colorCodes.EVASION, eva, m_floor(base.EvadeChance or 0))
		end
		self.summaryLine2 = s_format(
			"^7EHP: ^x33FF77%s   ^7Life: %s%d   ^7Spirit: %s%d/%d   %s   ^7Res: %sF:%d%%  %sC:%d%%  %sL:%d%%  %sCh:%d%%",
			fmtCompact(base.TotalEHP or 0),
			colorCodes.LIFE, m_floor(base.Life or 0),
			spiritCol, m_floor(base.SpiritUnreserved or 0), m_floor(base.Spirit or 0),
			defPart,
			resColor(base.FireResist), m_floor(base.FireResist or 0),
			resColor(base.ColdResist), m_floor(base.ColdResist or 0),
			resColor(base.LightningResist), m_floor(base.LightningResist or 0),
			resColor(base.ChaosResist), m_floor(base.ChaosResist or 0)
		)

		self.affixValues = self:BenchmarkAffixes(calcFunc, base)

		wipeTable(self.insights)
		if mainSkill and mainSkill.skillModList then
			local scfg = mainSkill.skillCfg
			if mainSkill.skillModList:Flag(scfg, "CritChanceCannotBeRerolled") and (mainSkill.skillModList:Flag(scfg, "InevitableCriticalHits") or mainSkill.skillModList:Flag(scfg, "CritChanceLucky") or mainSkill.skillModList:Flag(scfg, "BifurcateCrit")) then
				t_insert(self.insights, colorCodes.NEGATIVE .. "[Gear Conflict] ^7'Crit Chance cannot be Rerolled' (Maligaro's) BLOCKS Inevitable/Lucky Crit (Hinekora's)! Swap Gloves or Amulet.")
			end
		end
		if (base.SpiritUnreserved or 0) < 0 then
			t_insert(self.insights, colorCodes.NEGATIVE .. "[Spirit Deficit] " .. s_format("^7Short by %d Spirit (%d/%d) — add +Spirit on Body Armour/Amulet or disable a Spirit gem.", m_abs(m_floor(base.SpiritUnreserved)), m_floor(base.SpiritUnreserved), m_floor(base.Spirit or 0)))
		end
		if (skillName == "Gas Arrow" and statSetLabel == "Arrow") or (skillName == "Poisonburst Arrow" and statSetLabel == "Arrow") or (skillName == "Toxic Growth" and statSetLabel == "Pustules") then
			local better = skillName == "Gas Arrow" and "Gas Cloud" or (skillName == "Poisonburst Arrow" and "Poison Burst" or "Explosion")
			t_insert(self.insights, colorCodes.WARNING .. "[Skill Part Tip] " .. s_format("^7%s is viewing '%s' — switch Skill Part to '%s' in the left sidebar for true 100%% Poison DPS.", skillName, statSetLabel, better))
		end
		local minEleRes = m_min(base.FireResist or 0, base.ColdResist or 0, base.LightningResist or 0)
		if minEleRes < 75 then
			local gaps = { }
			if (base.FireResist or 0) < 75 then t_insert(gaps, s_format("Fire %d%%", m_floor(base.FireResist or 0))) end
			if (base.ColdResist or 0) < 75 then t_insert(gaps, s_format("Cold %d%%", m_floor(base.ColdResist or 0))) end
			if (base.LightningResist or 0) < 75 then t_insert(gaps, s_format("Lightning %d%%", m_floor(base.LightningResist or 0))) end
			local resBench
			for _, a in ipairs(self.affixValues) do if a.id == "allres" then resBench = a; break end end
			local ehpHint = resBench and s_format(" (+25%% All Res = %+.1f%% EHP)", resBench.ehpPct) or ""
			t_insert(self.insights, colorCodes.NEGATIVE .. "[Defence Priority] " .. "^7Uncapped res: " .. table.concat(gaps, ", ") .. colorCodes.POSITIVE .. ehpHint)
		end
		if (base.PoisonDPS or 0) > 0 and (base.PoisonStackPotentialPercent or 100) < 85 and (base.PoisonMaxStackDPS or 0) > (base.PoisonDPS or 0) * 1.15 then
			t_insert(self.insights, colorCodes.CHAOS .. "[Poison Potential] " .. s_format(
				"^7At %.0f%% stack cap (%.0f%% ch) -> capping %d stacks unlocks ^x33FF77%s Poison DPS ^8(+%.0f%% ceiling!)",
				base.PoisonStackPotentialPercent or 0, base.PoisonChancePerHit or 0, base.PoisonStacksMax or 1,
				fmtCompact(base.PoisonMaxStackDPS or 0), ((base.PoisonMaxStackDPS or 0) / m_max(1, base.PoisonDPS or 1) - 1) * 100
			))
		end
		if self.affixValues[1] then
			local topParts = { }
			for i = 1, m_min(3, #self.affixValues) do
				local a = self.affixValues[i]
				local metric = a.dpsPct >= a.ehpPct and s_format("%+.1f%% DPS", a.dpsPct) or s_format("%+.1f%% EHP", a.ehpPct)
				t_insert(topParts, s_format("%s (^x33FF77%s^7)", a.label, metric))
			end
			t_insert(self.insights, colorCodes.MAGIC .. "[Best Gear Affixes] ^7" .. table.concat(topParts, "  |  "))
		end

		local prevSelectedSlot = self.selectedGear and self.selectedGear.slot
		wipeTable(self.gearRows)
		local baseDps = getEffectiveDps(base)
		local baseEhp = base.TotalEHP or 0
		for slotIdx, slotDef in ipairs(GEAR_SLOTS) do
			local slot = self.build.itemsTab and self.build.itemsTab.slots[slotDef.slot]
			local item = slot and slot.selItemId and self.build.itemsTab.items[slot.selItemId]
			local row = {
				slotIndex = slotIdx,
				slot = slotDef.slot,
				role = slotDef.role,
				label = slotDef.label,
				item = item,
				dpsShare = 0,
				ehpShare = 0,
				totalImpact = 0,
				statusRank = 6,
			}
			if item then
				local rCol = colorCodes[item.rarity] or "^7"
				local title = item.title or item.name or "Item"
				row.plainItemName = title:lower()
				row.itemLabel = rCol .. title
				if slotDef.role ~= "utility" then
					local without = calcFunc({ repSlotName = slotDef.slot, repItem = nil })
					if without then
						local withoutDps = getEffectiveDps(without)
						row.dpsShare = baseDps > 0 and (baseDps - withoutDps) / baseDps * 100 or 0
						row.ehpShare = baseEhp > 0 and (baseEhp - (without.TotalEHP or 0)) / baseEhp * 100 or 0
					end
					row.totalImpact = row.dpsShare + row.ehpShare
					local totalPos = m_max(0, row.dpsShare) + m_max(0, row.ehpShare)
					if row.dpsShare < -5 then
						row.statusRank = 1
						row.statusLabel = colorCodes.NEGATIVE .. "Conflict!"
						row.note = colorCodes.NEGATIVE .. s_format("Hurts DPS (%.0f%%)!", row.dpsShare)
					elseif totalPos < 4 then
						row.statusRank = 3
						row.statusLabel = colorCodes.NEGATIVE .. "Upgrade!"
						row.note = colorCodes.WARNING .. "Low impact — swap below"
					elseif totalPos < 14 then
						row.statusRank = 4
						row.statusLabel = colorCodes.WARNING .. "Watch"
						if row.dpsShare >= 2 and row.ehpShare >= 2 then
							row.note = s_format("^7%.0f%% DPS, %.0f%% EHP", row.dpsShare, row.ehpShare)
						elseif row.dpsShare >= 1 then
							row.note = s_format("^x33FF77%.1f%% of DPS", row.dpsShare)
						else
							row.note = s_format("^x70A0FF%.1f%% of EHP", row.ehpShare)
						end
					else
						row.statusRank = 5
						row.statusLabel = colorCodes.POSITIVE .. "Solid"
						if row.dpsShare >= 2 and row.ehpShare >= 2 then
							row.note = s_format("^7%.0f%% DPS, %.0f%% EHP", row.dpsShare, row.ehpShare)
						elseif row.dpsShare >= 1 then
							row.note = s_format("^x33FF77%.1f%% of DPS", row.dpsShare)
						else
							row.note = s_format("^x70A0FF%.1f%% of EHP", row.ehpShare)
						end
					end
				else
					row.statusRank = 6
					row.statusLabel = "^8Utility"
					row.note = item.baseName or ""
				end
			else
				row.plainItemName = ""
				row.itemLabel = "^8(Empty)"
				row.statusRank = 2
				row.statusLabel = colorCodes.NEGATIVE .. "Empty"
				row.note = colorCodes.NEGATIVE .. "Pick upgrade below"
			end
			t_insert(self.gearRows, row)
			if row.slot == prevSelectedSlot then
				self.selectedGear = row
			end
		end
		self:ApplyGearSort()
		if not self.selectedGear then
			for _, r in ipairs(self.gearRows) do
				if r.statusRank <= 3 then
					self.selectedGear = r
					break
				end
			end
			self.selectedGear = self.selectedGear or self.gearRows[1]
		end
		self.baseCache = true
	end

	-- 2. Refresh Potential Gear Upgrades for the selected slot (cached or incremental)
	self.pendingTask = nil
	self:RefreshUpgradesForSelectedSlot(force, budgeted, true)
	local upgradeTask = self.pendingTask
	self.pendingTask = nil

	-- 3. Ranked Skill Tree Potentials (reuses self.treeEvalCache across focus/range changes!)
	local maxDepth = rangeOpt.depth
	local eligibleNodes = { }
	local toEvalNodes = { }
	local seenModKey = { }
	for _, node in pairs(self.build.spec.nodes or { }) do
		local dist = node.pathDist
		local eligibleType = (node.type == "Notable" or node.type == "Keystone" or (node.type == "Normal" and dist and dist <= 3))
		if eligibleType and not node.alloc and node.modKey and node.modKey ~= "" and dist and dist < 1000 and (not maxDepth or dist <= maxDepth) and not node.ascendancyName then
			t_insert(eligibleNodes, node)
			if not self.treeEvalCache[node.modKey] and not seenModKey[node.modKey] then
				seenModKey[node.modKey] = true
				t_insert(toEvalNodes, node)
			end
		end
	end

	local treeTask
	if #toEvalNodes > 0 then
		treeTask = {
			kind = "TREE",
			focusId = focus.id,
			maxDepth = maxDepth,
			calcFunc = calcFunc,
			base = base,
			eligibleNodes = eligibleNodes,
			work = toEvalNodes,
			idx = 1,
			total = #toEvalNodes,
		}
	else
		self:ScoreTreeNodesFromCache(eligibleNodes, base, focus.id, maxDepth)
	end

	-- 4. If Support Gem Choices mode is active, queue/refresh those too
	local gemTask
	if self.rightModeIndex == 2 then
		self:RefreshSupportChoices(force, budgeted, true)
		gemTask = self.pendingTask
		self.pendingTask = nil
	end

	-- Chain any pending tasks cleanly: upgrades -> tree -> gems (explicit index loop since tasks may be nil)
	local headTask
	local tailTask
	local tasks = { upgradeTask, treeTask, gemTask }
	for i = 1, 3 do
		local t = tasks[i]
		if t then
			if not headTask then
				headTask = t
			else
				tailTask.nextTask = t
			end
			tailTask = t
		end
	end
	if headTask then
		self.pendingTask = headTask
		if budgeted then
			self:StepPendingWork(12)
		else
			self:StepPendingWork(nil)
		end
	end
end

function PlannerTabClass:LayoutToolbar()
	local w = self.width or 968
	local focusLblW = approxTextWidth(16, "^7Focus:")
	local rangeLblW = approxTextWidth(16, "^7Range:")
	local betaLblW = m_max(self.controls.showBeta.labelWidth or 0, approxTextWidth(16, "^7Beta:") + 5)

	local row1W = 10 + focusLblW + 4 + 146 + 6 + rangeLblW + 4 + 58 + 6 + 140 + 6 + betaLblW + 18 + 6 + 62
	local row2W = 10 + 94 + 5 + 78 + 5 + 84 + 5 + 122
	local singleRowW = row1W + 6 + (row2W - 10)

	local x = 10
	self.controls.focusLabel.x = x
	self.controls.focusLabel.y = 10
	x = x + focusLblW + 4
	self.controls.focusSelect.x = x
	self.controls.focusSelect.y = 8
	x = x + 146 + 6
	self.controls.rangeLabel.x = x
	self.controls.rangeLabel.y = 10
	x = x + rangeLblW + 4
	self.controls.rangeSelect.x = x
	self.controls.rangeSelect.y = 8
	x = x + 58 + 6
	self.controls.rightModeSelect.x = x
	self.controls.rightModeSelect.y = 8
	x = x + 140 + 6 + betaLblW
	self.controls.showBeta.x = x
	self.controls.showBeta.y = 9
	x = x + 18 + 6
	self.controls.refreshBtn.x = x
	self.controls.refreshBtn.y = 8

	if singleRowW <= w - 12 then
		self.topOffset = 0
		x = x + 62 + 6
		self.controls.equipUpgradeBtn.x = x
		self.controls.equipUpgradeBtn.y = 8
		x = x + 94 + 5
		self.controls.revertSlotBtn.x = x
		self.controls.revertSlotBtn.y = 8
		x = x + 78 + 5
		self.controls.openItemsBtn.x = x
		self.controls.openItemsBtn.y = 8
		x = x + 84 + 5
		self.controls.rightActionBtn.x = x
		self.controls.rightActionBtn.y = 8
	else
		self.topOffset = 24
		local bx = 10
		self.controls.equipUpgradeBtn.x = bx
		self.controls.equipUpgradeBtn.y = 32
		bx = bx + 94 + 5
		self.controls.revertSlotBtn.x = bx
		self.controls.revertSlotBtn.y = 32
		bx = bx + 78 + 5
		self.controls.openItemsBtn.x = bx
		self.controls.openItemsBtn.y = 32
		bx = bx + 84 + 5
		self.controls.rightActionBtn.x = bx
		self.controls.rightActionBtn.y = 32
	end
end

function PlannerTabClass:DrawCard(x, y, w, h, title)
	SetDrawColor(0.08, 0.08, 0.11, 0.95)
	DrawImage(nil, x, y, w, h)
	SetDrawColor(0.38, 0.40, 0.48, 1)
	DrawImage(nil, x, y, w, 1)
	DrawImage(nil, x, y + h - 1, w, 1)
	DrawImage(nil, x, y, 1, h)
	DrawImage(nil, x + w - 1, y, 1, h)
	if title then
		local tStr = truncateColoredText(title, 15, m_max(40, w - 16))
		DrawString(x + 8, y + 5, "LEFT", 15, "VAR", "^7" .. tStr)
	end
end

function PlannerTabClass:GetGearSlotRowAt(x, y)
	local gl = self.controls.gearList
	if not gl or not gl:IsShown() then
		return nil
	end
	local gx, gy = gl:GetPos()
	local reg = gl:GetRowRegion()
	if x >= gx + reg.x and x < gx + reg.x + reg.width and y >= gy + reg.y and y < gy + reg.y + reg.height then
		local scrollV = (gl.controls and gl.controls.scrollBarV and gl.controls.scrollBarV.offset) or 0
		local idx = m_floor((y - gy - reg.y + scrollV) / gl.rowHeight) + 1
		local row = gl.list[idx]
		if row then
			return row, idx
		end
	end
	return nil
end

function PlannerTabClass:IsGearSlotTargetValid(dragState, dstRow)
	if not dragState or not dstRow then
		return false, "No target"
	end
	local itemsTab = self.build.itemsTab
	if not itemsTab or not itemsTab.slots[dstRow.slot] then
		return false, "Slot unavailable"
	end
	if dragState.kind == "UPGRADE_ITEM" then
		if not dragState.item or not isItemCompatibleWithPlannerSlot(itemsTab, dragState.item, dstRow.slot) then
			return false, "Incompatible with " .. (dstRow.label or dstRow.slot)
		end
		return true
	elseif dragState.kind == "GEAR_SLOT" then
		if dstRow.slot == dragState.srcSlot then
			return false, "Same slot"
		end
		if not itemsTab:CanSwapSlotItems(dragState.srcSlot, dstRow.slot) then
			return false, "Incompatible with " .. (dstRow.label or dstRow.slot)
		end
		return true
	end
	return false, "Invalid drag"
end

function PlannerTabClass:ResolveDragTarget(x, y)
	if not self.dragState then
		return { kind = "NONE", valid = false }
	end
	local row = self:GetGearSlotRowAt(x, y)
	if not row then
		return { kind = "NONE", valid = false }
	end
	local valid, reason = self:IsGearSlotTargetValid(self.dragState, row)
	return {
		kind = "GEAR_SLOT",
		slot = row.slot,
		gearRow = row,
		valid = valid,
		reason = reason,
	}
end

function PlannerTabClass:BeginDrag(kind, payload, startX, startY)
	payload = payload or { }
	self.dragState = {
		kind = kind,
		active = false,
		startX = startX or 0,
		startY = startY or 0,
		curX = startX or 0,
		curY = startY or 0,
		item = payload.item,
		upgradeRow = payload.upgradeRow,
		srcSlot = payload.srcSlot,
		srcItem = payload.srcItem,
		srcGearRow = payload.srcGearRow,
		target = { kind = "NONE", valid = false },
	}
end

function PlannerTabClass:UpdateDrag(x, y)
	if not self.dragState then
		return
	end
	self.dragState.curX = x
	self.dragState.curY = y
	if not self.dragState.active then
		local dx = x - self.dragState.startX
		local dy = y - self.dragState.startY
		if dx * dx + dy * dy >= 36 then
			self.dragState.active = true
		end
	end
	if self.dragState.active then
		local gl = self.controls.gearList
		if gl and gl:IsShown() and gl.controls and gl.controls.scrollBarV and gl.controls.scrollBarV.enabled then
			local gx, gy = gl:GetPos()
			local reg = gl:GetRowRegion()
			if x >= gx and x <= gx + reg.width + 20 then
				if y >= gy + reg.y and y < gy + reg.y + 18 then
					gl.controls.scrollBarV:Scroll(-0.4)
				elseif y > gy + reg.y + reg.height - 18 and y <= gy + reg.y + reg.height then
					gl.controls.scrollBarV:Scroll(0.4)
				end
			end
		end
		self.dragState.target = self:ResolveDragTarget(x, y)
	end
end

function PlannerTabClass:CancelDrag()
	self.dragState = nil
end

function PlannerTabClass:FinishDrag(x, y)
	local ds = self.dragState
	if not ds then
		return false
	end
	if x and y then
		self:UpdateDrag(x, y)
	end
	if not ds.active then
		self.dragState = nil
		return false
	end
	local target = ds.target or self:ResolveDragTarget(ds.curX, ds.curY)
	self.dragState = nil
	if not target or target.kind ~= "GEAR_SLOT" or not target.valid then
		return false
	end
	local itemsTab = self.build.itemsTab
	local dstSlotName = target.slot
	local dstSlot = itemsTab and itemsTab.slots[dstSlotName]
	if not dstSlot then
		return false
	end

	if ds.kind == "UPGRADE_ITEM" and ds.item and ds.item.raw then
		if self.slotRevertHistory[dstSlotName] == nil then
			self.slotRevertHistory[dstSlotName] = dstSlot.selItemId or 0
		end
		local newItem = new("Item"):Item(ds.item.raw)
		if newItem.NormaliseQuality then
			newItem:NormaliseQuality()
		end
		newItem:BuildModList()
		itemsTab:AddItem(newItem, true)
		if dstSlotName == "Weapon 2" and not itemsTab:IsItemValidForSlot(newItem, "Weapon 2") then
			local w1Slot = itemsTab.slots["Weapon 1"]
			if w1Slot and (w1Slot.selItemId or 0) ~= 0 then
				if self.slotRevertHistory["Weapon 1"] == nil then
					self.slotRevertHistory["Weapon 1"] = w1Slot.selItemId
				end
				w1Slot:SetSelItemId(0)
			end
		end
		dstSlot:SetSelItemId(newItem.id)
		if dstSlotName == "Weapon 1" then
			local w2Slot = itemsTab.slots["Weapon 2"]
			local w2Item = w2Slot and w2Slot.selItemId and itemsTab.items[w2Slot.selItemId]
			if w2Slot and w2Item and not itemsTab:IsItemValidForSlot(w2Item, "Weapon 2") then
				if self.slotRevertHistory["Weapon 2"] == nil then
					self.slotRevertHistory["Weapon 2"] = w2Slot.selItemId
				end
				w2Slot:SetSelItemId(0)
			end
		end
		itemsTab:PopulateSlots()
		itemsTab:AddUndoState()
		self.selectedGear = target.gearRow
		self.build.buildFlag = true
		self.build:OnFrame({ })
		self:RefreshAnalysis(false, true)
		return true
	elseif ds.kind == "GEAR_SLOT" and ds.srcSlot then
		local srcSlot = itemsTab.slots[ds.srcSlot]
		if not srcSlot or srcSlot == dstSlot then
			return false
		end
		local srcId = srcSlot.selItemId or 0
		local dstId = dstSlot.selItemId or 0
		if srcId == 0 then
			return false
		end
		if self.slotRevertHistory[ds.srcSlot] == nil then
			self.slotRevertHistory[ds.srcSlot] = srcId
		end
		if self.slotRevertHistory[dstSlotName] == nil then
			self.slotRevertHistory[dstSlotName] = dstId
		end
		dstSlot:SetSelItemId(srcId)
		srcSlot:SetSelItemId(dstId)
		itemsTab:PopulateSlots()
		itemsTab:AddUndoState()
		self.selectedGear = target.gearRow
		self.build.buildFlag = true
		self.build:OnFrame({ })
		self:RefreshAnalysis(false, true)
		return true
	end
	return false
end

function PlannerTabClass:Draw(viewPort, inputEvents)
	self.x = viewPort.x
	self.y = viewPort.y
	self.width = viewPort.width
	self.height = viewPort.height

	self:LayoutToolbar()
	self:RefreshAnalysis(false, true)

	if self.dragState then
		local cx, cy = GetCursorPos()
		self:UpdateDrag(cx, cy)
		local id = 1
		while id <= #inputEvents do
			local event = inputEvents[id]
			local consumed = false
			if event.type == "KeyDown" and (event.key == "ESCAPE" or event.key == "RIGHTBUTTON") then
				self:CancelDrag()
				consumed = true
			elseif event.type == "KeyUp" and event.key == "LEFTBUTTON" then
				self:FinishDrag(cx, cy)
				consumed = true
			elseif event.type == "KeyUp" and event.key == "RIGHTBUTTON" then
				self:CancelDrag()
				consumed = true
			end
			if consumed then
				t_remove(inputEvents, id)
				break
			else
				id = id + 1
			end
		end
	end

	for id, event in ipairs(inputEvents) do
		if event.type == "KeyDown" then
			if event.key == "r" and IsKeyDown("CTRL") then
				self:RefreshAnalysis(true, true)
			end
		end
	end
	self:ProcessControlsInput(inputEvents, viewPort)

	-- Dynamic column sizing
	local lw = m_max(280, m_floor(((self.width or 968) - 30) * 0.47))
	if self.controls.upgradeTypeFilter then
		self.controls.upgradeTypeFilter.width = (lw < 360) and 132 or m_min(186, m_floor(lw * 0.38))
	end
	local glW = self.controls.gearList:GetSize()
	if glW and glW > 200 then
		self.controls.gearList.colList[1].width = m_floor(glW * 0.21)
		self.controls.gearList.colList[2].width = m_floor(glW * 0.34)
		self.controls.gearList.colList[3].width = m_floor(glW * 0.15)
		self.controls.gearList.colList[4].width = glW - self.controls.gearList.colList[1].width - self.controls.gearList.colList[2].width - self.controls.gearList.colList[3].width - 20
	end
	local ulW = self.controls.upgradeList:GetSize()
	if ulW and ulW > 200 then
		self.controls.upgradeList.colList[1].width = m_floor(ulW * 0.36)
		self.controls.upgradeList.colList[2].width = m_floor(ulW * 0.16)
		self.controls.upgradeList.colList[3].width = m_floor(ulW * 0.12)
		self.controls.upgradeList.colList[4].width = m_floor(ulW * 0.12)
		self.controls.upgradeList.colList[5].width = ulW - self.controls.upgradeList.colList[1].width - self.controls.upgradeList.colList[2].width - self.controls.upgradeList.colList[3].width - self.controls.upgradeList.colList[4].width - 20
	end
	local tlW = self.controls.treeList:GetSize()
	if tlW and tlW > 220 then
		self.controls.treeList.colList[1].width = m_floor(tlW * 0.27)
		self.controls.treeList.colList[2].width = 40
		self.controls.treeList.colList[3].width = m_floor(tlW * 0.20)
		self.controls.treeList.colList[4].width = m_floor(tlW * 0.13)
		self.controls.treeList.colList[5].width = tlW - self.controls.treeList.colList[1].width - 40 - self.controls.treeList.colList[3].width - self.controls.treeList.colList[4].width - 20

		self.controls.gemList.colList[1].width = m_floor(tlW * 0.36)
		self.controls.gemList.colList[2].width = m_floor(tlW * 0.16)
		self.controls.gemList.colList[3].width = m_floor(tlW * 0.18)
		self.controls.gemList.colList[4].width = tlW - self.controls.gemList.colList[1].width - self.controls.gemList.colList[2].width - self.controls.gemList.colList[3].width - 20
	end

	main:DrawBackground(viewPort)

	-- Summary & Build Diagnostics Banner Card (lines truncated cleanly to card width)
	local bx, by, bw, bh = self.x + 10, self.y + 38 + self.topOffset, self.width - 20, 136
	local innerW = m_max(80, bw - 20)
	local bannerClipped = false
	self:DrawCard(bx, by, bw, bh, "Build Snapshot, Accuracy Alerts & Strong Potentials")
	local l1, c1 = truncateColoredText(self.summaryLine1, 14, innerW)
	local l2, c2 = truncateColoredText(self.summaryLine2, 14, innerW)
	bannerClipped = c1 or c2
	DrawString(bx + 10, by + 23, "LEFT", 14, "VAR", l1)
	DrawString(bx + 10, by + 40, "LEFT", 14, "VAR", l2)
	local iy = by + 59
	for i = 1, m_min(4, #self.insights) do
		local il, ic = truncateColoredText(self.insights[i], 13, innerW)
		bannerClipped = bannerClipped or ic
		DrawString(bx + 10, iy, "LEFT", 13, "VAR", il)
		iy = iy + 18
	end

	-- Bottom-Left Compact Tip Strip below Upgrade List
	local ulX, ulY = self.controls.upgradeList:GetPos()
	local ulWidth, ulHeight = self.controls.upgradeList:GetSize()
	local footY = ulY + ulHeight + 6
	local footH = m_max(42, (self.y + self.height - 10) - footY)
	local footTitle = self.selectedUpgrade and ("Selected Swap: " .. self.selectedUpgrade.nameLabel .. " ^8(" .. self.selectedUpgrade.dpsLabel .. "^8 DPS, " .. self.selectedUpgrade.ehpLabel .. "^8 EHP)") or "Tip: Click any gear slot above to browse upgrades"
	self:DrawCard(ulX, footY, ulWidth, footH, footTitle)
	local footTipFull = ""
	if self.selectedGear then
		local revertNote = self.slotRevertHistory[self.selectedGear.slot] ~= nil and (colorCodes.WARNING .. " | 'Revert Slot' restores original") or ""
		footTipFull = "^8Double-click an item above (or click 'Equip Gear') to swap live" .. revertNote
		if #self.upgradeRows == 0 and (not self.pendingTask or self.pendingTask.kind ~= "UPGRADES") then
			footTipFull = colorCodes.WARNING .. "No matching items for current filter/search — try 'Browse All' or clear search."
		end
		DrawString(ulX + 8, footY + 24, "LEFT", 13, "VAR", (truncateColoredText(footTipFull, 13, m_max(60, ulWidth - 16))))
	end

	-- Bottom-Right Selected Node OR Selected Support Gem Card
	local tlX, tlY = self.controls.treeList:GetPos()
	local tlWidth, tlHeight = self.controls.treeList:GetSize()
	local nCardY = tlY + tlHeight + 8
	local nCardH = m_max(90, (self.y + self.height - 10) - nCardY)
	local rightCardInnerW = m_max(60, tlWidth - 16)
	local rightTitleFull, rightLine1Full, rightLine2Full
	if self.rightModeIndex == 2 then
		rightTitleFull = self.selectedGemRow and ("Support Gem: " .. self.selectedGemRow.nameLabel .. " ^8(DPS: " .. self.selectedGemRow.dpsLabel .. "^8, Max Poison: " .. self.selectedGemRow.poisonLabel .. "^8)") or "Select a Support Gem Above"
		self:DrawCard(tlX, nCardY, tlWidth, nCardH, rightTitleFull)
		if self.selectedGemRow then
			rightLine1Full = "^7Effect: " .. self.selectedGemRow.reason .. "   ^8|   Double-click or click 'Add Support Gem' to socket"
			rightLine2Full = "^8Use the search bar above or click any column header to sort by Name, DPS, Max Poison, or Effect."
			DrawString(tlX + 8, nCardY + 25, "LEFT", 13, "VAR", (truncateColoredText(rightLine1Full, 13, rightCardInnerW)))
			DrawString(tlX + 8, nCardY + 46, "LEFT", 13, "VAR", (truncateColoredText(rightLine2Full, 13, rightCardInnerW)))
		elseif #self.gemRows == 0 and (not self.pendingTask or self.pendingTask.kind ~= "GEMS") then
			DrawString(tlX + 8, nCardY + 25, "LEFT", 13, "VAR", colorCodes.WARNING .. (truncateColoredText("No compatible support gems match search (or no active main skill selected).", 13, rightCardInnerW)))
		end
	else
		rightTitleFull = self.selectedNodeRow and (self.selectedNodeRow.nameLabel .. " ^8(" .. self.selectedNodeRow.ptsLabel .. " pts away — " .. self.selectedNodeRow.gainLabel .. "^8)") or "Select a Skill Tree Node Above"
		self:DrawCard(tlX, nCardY, tlWidth, nCardH, rightTitleFull)
		if self.selectedNodeRow and self.selectedNodeRow.node then
			local ny = nCardY + 25
			rightLine1Full = "^7Synergy: " .. self.selectedNodeRow.synergy .. "   ^8|   Double-click or click 'Jump to Tree Node'"
			DrawString(tlX + 8, ny, "LEFT", 13, "VAR", (truncateColoredText(rightLine1Full, 13, rightCardInnerW)))
			ny = ny + 19
			for _, sdLine in ipairs(self.selectedNodeRow.node.sd or { }) do
				if ny < nCardY + nCardH - 14 then
					DrawString(tlX + 12, ny, "LEFT", 13, "VAR", (truncateColoredText(colorCodes.MAGIC .. "• " .. sdLine, 13, m_max(50, tlWidth - 20))))
					ny = ny + 16
				end
			end
		elseif #self.treeRows == 0 and (not self.pendingTask or self.pendingTask.kind ~= "TREE") then
			DrawString(tlX + 8, nCardY + 25, "LEFT", 13, "VAR", colorCodes.WARNING .. (truncateColoredText("No passive nodes match current Range / Search — increase Range or clear search.", 13, rightCardInnerW)))
		end
	end

	self:DrawControls(viewPort)

	-- Gear Drag-and-Drop Visual Highlights & Floating Ghost
	if self.dragState and self.dragState.active then
		local ds = self.dragState
		local gl = self.controls.gearList
		if gl and gl:IsShown() then
			local gx, gy = gl:GetPos()
			local reg = gl:GetRowRegion()
			local scrollV = (gl.controls and gl.controls.scrollBarV and gl.controls.scrollBarV.offset) or 0
			local minIdx = m_max(1, m_floor(scrollV / gl.rowHeight) + 1)
			local maxIdx = m_min(#gl.list, m_floor((scrollV + reg.height) / gl.rowHeight) + 1)
			SetDrawLayer(nil, 95)
			for idx = minIdx, maxIdx do
				local row = gl.list[idx]
				local ry = gy + reg.y + (idx - 1) * gl.rowHeight - scrollV
				local clipTop = m_max(ry, gy + reg.y)
				local clipBot = m_min(ry + gl.rowHeight, gy + reg.y + reg.height)
				if clipBot > clipTop then
					local rx = gx + reg.x
					local rw = reg.width
					local rh = clipBot - clipTop
					local valid = self:IsGearSlotTargetValid(ds, row)
					local isHover = ds.target and ds.target.kind == "GEAR_SLOT" and ds.target.slot == row.slot
					if isHover then
						if valid then
							SetDrawColor(0.20, 0.95, 0.45, 0.28)
							DrawImage(nil, rx, clipTop, rw, rh)
							SetDrawColor(0.30, 1.00, 0.50, 1)
						elseif row.slot ~= ds.srcSlot then
							SetDrawColor(0.90, 0.20, 0.20, 0.26)
							DrawImage(nil, rx, clipTop, rw, rh)
							SetDrawColor(1.00, 0.30, 0.30, 1)
						else
							SetDrawColor(0.60, 0.65, 0.75, 0.8)
						end
						DrawImage(nil, rx, clipTop, rw, 1)
						DrawImage(nil, rx, clipBot - 1, rw, 1)
						DrawImage(nil, rx, clipTop, 1, rh)
						DrawImage(nil, rx + rw - 1, clipTop, 1, rh)
					elseif valid then
						SetDrawColor(0.15, 0.75, 0.35, 0.14)
						DrawImage(nil, rx, clipTop, rw, rh)
					elseif ds.kind == "GEAR_SLOT" and row.slot == ds.srcSlot then
						SetDrawColor(0.05, 0.05, 0.08, 0.45)
						DrawImage(nil, rx, clipTop, rw, rh)
					end
				end
			end
			SetDrawColor(1, 1, 1, 1)
			SetDrawLayer(nil, 0)
		end

		local dragItem = ds.item or ds.srcItem
		if dragItem then
			local rCol = colorCodes[dragItem.rarity] or "^7"
			local title = rCol .. (dragItem.title or dragItem.name or "Item")
			local suffix
			if ds.target and ds.target.kind == "GEAR_SLOT" then
				if ds.target.valid then
					local verb = ds.kind == "GEAR_SLOT" and "Swap -> " or "Equip -> "
					suffix = colorCodes.POSITIVE .. " " .. verb .. (ds.target.gearRow and ds.target.gearRow.label or ds.target.slot)
				else
					suffix = colorCodes.NEGATIVE .. " (" .. (ds.target.reason or "Invalid") .. ")"
				end
			else
				suffix = " ^8(Drop onto compatible gear slot)"
			end
			local ghostText = title .. suffix
			local boxW = m_max(180, approxTextWidth(14, ghostText) + 16)
			local gx = ds.curX + 12
			local gy = ds.curY + 12
			SetDrawLayer(nil, 100)
			SetDrawColor(0.08, 0.10, 0.14, 0.94)
			DrawImage(nil, gx, gy, boxW, 22)
			if ds.target and ds.target.kind == "GEAR_SLOT" and ds.target.valid then
				SetDrawColor(0.25, 0.95, 0.45, 1)
			elseif ds.target and ds.target.kind == "GEAR_SLOT" then
				SetDrawColor(0.95, 0.30, 0.30, 1)
			else
				SetDrawColor(0.60, 0.65, 0.75, 1)
			end
			DrawImage(nil, gx, gy, boxW, 1)
			DrawImage(nil, gx, gy + 21, boxW, 1)
			DrawImage(nil, gx, gy, 1, 22)
			DrawImage(nil, gx + boxW - 1, gy, 1, 22)
			DrawString(gx + 8, gy + 4, "LEFT", 14, "VAR", ghostText)
			SetDrawLayer(nil, 0)
		end
	end

	-- Show full untruncated text in hover tooltip when hovering cards (if no popup or dropdown is open)
	local anyDropped = self.controls.focusSelect.dropped or self.controls.rangeSelect.dropped
		or self.controls.rightModeSelect.dropped or self.controls.upgradeFilter.dropped
	if not main.popups[1] and not anyDropped and not (self.dragState and self.dragState.active) and not self:GetMouseOverControl() then
		local cx, cy = GetCursorPos()
		if cx >= bx and cx <= bx + bw and cy >= by and cy <= by + bh and (bannerClipped or #self.insights > 4) then
			self.cardTooltip:Clear()
			self.cardTooltip:AddLine(15, "^7Build Snapshot & Insights")
			self.cardTooltip:AddSeparator(8)
			if self.summaryLine1 ~= "" then self.cardTooltip:AddLine(14, self.summaryLine1) end
			if self.summaryLine2 ~= "" then self.cardTooltip:AddLine(14, self.summaryLine2) end
			if #self.insights > 0 then
				self.cardTooltip:AddSeparator(8)
				for _, ins in ipairs(self.insights) do
					self.cardTooltip:AddLine(13, ins)
				end
			end
			SetDrawLayer(nil, 100)
			self.cardTooltip:Draw(bx, by, bw, bh, viewPort)
			SetDrawLayer(nil, 0)
		elseif cx >= ulX and cx <= ulX + ulWidth and cy >= footY and cy <= footY + footH and (approxTextWidth(15, footTitle) > ulWidth - 16 or approxTextWidth(13, footTipFull) > ulWidth - 16) then
			self.cardTooltip:Clear()
			self.cardTooltip:AddLine(15, "^7" .. footTitle)
			if footTipFull ~= "" then self.cardTooltip:AddLine(13, footTipFull) end
			SetDrawLayer(nil, 100)
			self.cardTooltip:Draw(ulX, footY, ulWidth, footH, viewPort)
			SetDrawLayer(nil, 0)
		elseif cx >= tlX and cx <= tlX + tlWidth and cy >= nCardY and cy <= nCardY + nCardH then
			local needsRightTT = approxTextWidth(15, rightTitleFull or "") > rightCardInnerW
				or (rightLine1Full and approxTextWidth(13, rightLine1Full) > rightCardInnerW)
				or (rightLine2Full and approxTextWidth(13, rightLine2Full) > rightCardInnerW)
			if needsRightTT then
				self.cardTooltip:Clear()
				self.cardTooltip:AddLine(15, "^7" .. rightTitleFull)
				if rightLine1Full then self.cardTooltip:AddLine(13, rightLine1Full) end
				if rightLine2Full then self.cardTooltip:AddLine(13, rightLine2Full) end
				if self.rightModeIndex == 1 and self.selectedNodeRow and self.selectedNodeRow.node then
					for _, sdLine in ipairs(self.selectedNodeRow.node.sd or { }) do
						self.cardTooltip:AddLine(13, colorCodes.MAGIC .. "• " .. sdLine)
					end
				end
				SetDrawLayer(nil, 100)
				self.cardTooltip:Draw(tlX, nCardY, tlWidth, nCardH, viewPort)
				SetDrawLayer(nil, 0)
			end
		end
	end
end

return PlannerTabClass
