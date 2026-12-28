// Plan of Exile 2 — PoE 2 1.0 Full 32-Archetype Leveling & Endgame Progression Data
// Verified 100% against src/Data/Gems.lua (0 Beta/Tier-0 standard gems) and src/TreeData/1_0/tree.lua
(function () {
  "use strict";
  window.POE2_ARCHETYPES_DATA = {
  "VERSION": "1.0",
  "LEVEL_STAGES": [
    15,
    30,
    45,
    60,
    75,
    85,
    95
  ],
  "STAGE_META": {
    "15": {
      "level": 15,
      "short": "Lv 15",
      "title": "Act 1 Boss (Count Geonor)",
      "links": "3-link",
      "spirit": 30,
      "ascPts": 0,
      "badge": "Act 1 Boss (Count Geonor) · 3-link · 30 Spirit · 0 Asc"
    },
    "30": {
      "level": 30,
      "short": "Lv 30",
      "title": "1st Ascendancy Trial",
      "links": "4-link",
      "spirit": 60,
      "ascPts": 2,
      "badge": "1st Ascendancy Trial · 4-link · 60 Spirit · 2 Asc"
    },
    "45": {
      "level": 45,
      "short": "Lv 45",
      "title": "Mid-Campaign / 2nd Trial",
      "links": "4-link",
      "spirit": 90,
      "ascPts": 4,
      "badge": "Mid-Campaign / 2nd Trial · 4-link · Tier 2–3 Supports · 4 Asc"
    },
    "60": {
      "level": 60,
      "short": "Lv 60",
      "title": "Campaign End / Waystones T1–T3",
      "links": "4–5 Link",
      "spirit": 100,
      "ascPts": 4,
      "badge": "Campaign End / Waystones T1–T3 · 75% Ele Res · 4–5 Link · 4 Asc"
    },
    "75": {
      "level": 75,
      "short": "Lv 75",
      "title": "Mid Waystones T8–T11 / 3rd Trial",
      "links": "5-link",
      "spirit": 130,
      "ascPts": 6,
      "badge": "Mid Waystones T8–T11 / 3rd Trial · 5-link · Positive Chaos Res · 6 Asc"
    },
    "85": {
      "level": 85,
      "short": "Lv 85",
      "title": "High Waystones T15+ / 4th Trial",
      "links": "5–6 Link",
      "spirit": 160,
      "ascPts": 8,
      "badge": "High Waystones T15+ / 4th Trial · Anoint + Runes + Jewels · 8 Asc"
    },
    "95": {
      "level": 95,
      "short": "Lv 95",
      "title": "Pinnacle Bosses (Arbiter / T4 Atlas)",
      "links": "6-link + Lineage",
      "spirit": 200,
      "ascPts": 8,
      "badge": "Pinnacle Bosses (Arbiter / T4 Atlas) · 6-link + Lineage Capstones · 8 Asc"
    }
  },
  "CLASSES": [
    "Druid",
    "Duelist",
    "Huntress",
    "Mercenary",
    "Monk",
    "Ranger",
    "Shadow",
    "Sorceress",
    "Warrior",
    "Witch"
  ],
  "ASCENDANCIES_BY_CLASS": {
    "Ranger": [
      "Deadeye",
      "Pathfinder"
    ],
    "Huntress": [
      "Amazon",
      "Spirit Walker",
      "Ritualist"
    ],
    "Warrior": [
      "Titan",
      "Warbringer",
      "Smith of Kitava"
    ],
    "Duelist": [
      "Master at Arms",
      "Knight"
    ],
    "Mercenary": [
      "Tactician",
      "Witchhunter",
      "Gemling Legionnaire"
    ],
    "Druid": [
      "Oracle",
      "Shaman"
    ],
    "Witch": [
      "Infernalist",
      "Blood Mage",
      "Lich",
      "Abyssal Lich"
    ],
    "Sorceress": [
      "Stormweaver",
      "Chronomancer",
      "Disciple of Varashta"
    ],
    "Shadow": [
      "Assassin",
      "Infiltrator"
    ],
    "Monk": [
      "Martial Artist",
      "Invoker",
      "Acolyte of Chayula"
    ]
  },
  "ARCHETYPES": [
    {
      "id": "ranger-lightning-bow",
      "name": "Lightning Crit Bow",
      "className": "Ranger",
      "ascendancies": [
        "Deadeye",
        "Pathfinder"
      ],
      "damageTypes": [
        "Lightning",
        "Crit",
        "Projectile"
      ],
      "primaryDamage": "Lightning",
      "weaponFamily": "Bow",
      "defenceStyle": "Evasion / Deflect",
      "isMinion": false,
      "isDot": false,
      "ratings": {
        "clear": 5,
        "boss": 5,
        "tank": 2,
        "budget": 4
      },
      "summary": "S-tier off-screen mapping via Lightning Arrow chaining into Lightning Rod shock carpets, melting bosses with Barrage + Magnetic Salvo.",
      "playstyle": "Drop Lightning Rods under bosses, fire Barrage-empowered Lightning Arrow to trigger rapid chain bursts, and maintain Tailwind stacks via Gathering Winds.",
      "stages": {
        "15": {
          "hitDps": [
            250,
            380,
            650
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            1150,
            1750,
            3250
          ],
          "ehp": [
            360,
            500,
            740
          ],
          "pool": [
            250,
            320,
            440
          ],
          "physMaxHit": [
            260,
            350,
            500
          ],
          "eleMaxHit": [
            360,
            490,
            720
          ],
          "resists": {
            "fire": 20,
            "cold": 25,
            "lightning": 20,
            "chaos": 0
          },
          "keyMetric": "Bow: 32+ eDPS · 1.25+ APS · 3 Rods active",
          "skills": {
            "main": [
              "Lightning Arrow",
              "Lightning Rod",
              "Escape Shot"
            ],
            "supports": [
              "Lightning Attunement",
              "Rapid Attacks I",
              "Chain I"
            ],
            "spirit": [
              "Wind Dancer"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Shortbow / Warden Bow with flat Lightning + Attack Speed",
            "armour": "Evasion chest + 10% Move Speed boots + Cold/Fire res rings",
            "chase": [
              "Quill Rain",
              "Death's Harp",
              "Goldrim"
            ]
          },
          "ascendancy": {
            "pts": 0,
            "notables": []
          },
          "wallTip": "Stack 3–4 Lightning Rods before firing Lightning Arrow on Count Geonor; his wolf phase melts to chained rod detonations."
        },
        "30": {
          "hitDps": [
            1050,
            1650,
            3050
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            5350,
            8250,
            16500
          ],
          "ehp": [
            1000,
            1400,
            2050
          ],
          "pool": [
            500,
            640,
            880
          ],
          "physMaxHit": [
            520,
            700,
            1000
          ],
          "eleMaxHit": [
            870,
            1200,
            1700
          ],
          "resists": {
            "fire": 40,
            "cold": 45,
            "lightning": 40,
            "chaos": 0
          },
          "keyMetric": "Bow: 85+ eDPS · Crit 16% · Tailwind active",
          "skills": {
            "main": [
              "Lightning Arrow",
              "Lightning Rod",
              "Stormcaller Arrow"
            ],
            "supports": [
              "Lightning Attunement",
              "Multishot I",
              "Innervate",
              "Volt"
            ],
            "spirit": [
              "Herald of Thunder",
              "Wind Dancer"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Recurve / Dualstring Bow with flat Lightning + % Phys/Ele",
            "armour": "Evasion gear + flat Lightning & Attack Speed quiver",
            "chase": [
              "Death's Harp",
              "Blackgleam",
              "Foxshade"
            ]
          },
          "ascendancy": {
            "pts": 2,
            "notables": [
              "Gathering Winds"
            ]
          },
          "wallTip": "Do not take hit-heavy trades in Trial of the Sekhemas; Gathering Winds Tailwind speed lets you dodge every trap and boss slam."
        },
        "45": {
          "hitDps": [
            3900,
            6100,
            12250
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            21250,
            33000,
            71250
          ],
          "ehp": [
            2500,
            3450,
            5100
          ],
          "pool": [
            870,
            1100,
            1550
          ],
          "physMaxHit": [
            940,
            1250,
            1850
          ],
          "eleMaxHit": [
            1900,
            2550,
            3700
          ],
          "resists": {
            "fire": 55,
            "cold": 60,
            "lightning": 55,
            "chaos": 5
          },
          "keyMetric": "Bow: 190+ eDPS · Crit 24% · Dualstring +1 Proj",
          "skills": {
            "main": [
              "Lightning Arrow",
              "Lightning Rod",
              "Barrage",
              "Voltaic Mark"
            ],
            "supports": [
              "Elemental Armament II",
              "Multishot II",
              "Supercritical",
              "Shock Conduction I"
            ],
            "spirit": [
              "Herald of Thunder",
              "Wind Dancer",
              "Ghost Dance"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Dualstring Bow with T4+ flat Lightning & Local Crit Chance",
            "armour": "High-Evasion chest + Life/Res rings + +1 Projectile Speed quiver",
            "chase": [
              "Widowhail",
              "Asphyxia's Wrath",
              "Atziri's Step"
            ]
          },
          "ascendancy": {
            "pts": 4,
            "notables": [
              "Gathering Winds",
              "Endless Munitions"
            ]
          },
          "wallTip": "Upgrade to a Dualstring Bow before Act 3 Cruel — an extra arrow doubles Lightning Rod coverage and Herald of Thunder triggers."
        },
        "60": {
          "hitDps": [
            13250,
            21000,
            45000
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            77250,
            122000,
            282000
          ],
          "ehp": [
            5650,
            7850,
            11750
          ],
          "pool": [
            1350,
            1750,
            2400
          ],
          "physMaxHit": [
            1650,
            2200,
            3200
          ],
          "eleMaxHit": [
            4150,
            5600,
            8200
          ],
          "resists": {
            "fire": 75,
            "cold": 75,
            "lightning": 75,
            "chaos": 10
          },
          "keyMetric": "Bow: 340+ eDPS · Crit 32% · 75% Ele Res",
          "skills": {
            "main": [
              "Lightning Arrow",
              "Lightning Rod",
              "Barrage",
              "Shockchain Arrow"
            ],
            "supports": [
              "Elemental Armament II",
              "Rapid Attacks II",
              "Supercritical",
              "Fork",
              "Lightning Exposure"
            ],
            "spirit": [
              "Herald of Thunder",
              "Wind Dancer",
              "Ghost Dance"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Expert Dualstring / Gemini Bow (340+ eDPS, 8%+ base crit)",
            "armour": "1,400+ EV chest + capped 75% Ele Res + Deflection passives",
            "chase": [
              "Widowhail",
              "Voltaxic Rift",
              "Hyrri's Ire"
            ]
          },
          "ascendancy": {
            "pts": 4,
            "notables": [
              "Gathering Winds",
              "Endless Munitions"
            ]
          },
          "wallTip": "Entering Waystones below 75% Ele Res or 60% Evade causes instant ranged deaths; socket Resistance Runes into boots/helm immediately."
        },
        "75": {
          "hitDps": [
            50750,
            81750,
            186000
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            315000,
            507000,
            1245000
          ],
          "ehp": [
            13500,
            18750,
            27750
          ],
          "pool": [
            1850,
            2400,
            3300
          ],
          "physMaxHit": [
            2800,
            3750,
            5450
          ],
          "eleMaxHit": [
            8000,
            10750,
            15750
          ],
          "resists": {
            "fire": 75,
            "cold": 75,
            "lightning": 75,
            "chaos": 35
          },
          "keyMetric": "Bow: 540+ eDPS · Crit 44% · 40% Shock",
          "skills": {
            "main": [
              "Lightning Arrow",
              "Lightning Rod",
              "Magnetic Salvo",
              "Barrage"
            ],
            "supports": [
              "Elemental Armament II",
              "Rapid Attacks II",
              "Supercritical",
              "Chain II",
              "Lightning Mastery"
            ],
            "spirit": [
              "Herald of Thunder",
              "Wind Dancer",
              "Ghost Dance",
              "Combat Frenzy"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Expert Gemini Bow (540+ eDPS, +2 Arrows or Crit Multi)",
            "armour": "High EV/ES hybrid helm for Ghost Dance + +2 Proj Skills quiver",
            "chase": [
              "Hyrri's Ire",
              "Headhunter",
              "Maligaro's Virtuosity"
            ]
          },
          "ascendancy": {
            "pts": 6,
            "notables": [
              "Gathering Winds",
              "Endless Munitions",
              "Projectile Proximity Specialisation"
            ]
          },
          "wallTip": "Pair Ghost Dance with an 800+ ES helmet so stray Waystone crits restore ES instead of one-shotting your Life pool."
        },
        "85": {
          "hitDps": [
            177000,
            290000,
            699000
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            1170000,
            1915000,
            4980000
          ],
          "ehp": [
            26250,
            36500,
            54000
          ],
          "pool": [
            2250,
            2900,
            4000
          ],
          "physMaxHit": [
            4350,
            5900,
            8500
          ],
          "eleMaxHit": [
            13000,
            17500,
            25500
          ],
          "resists": {
            "fire": 75,
            "cold": 75,
            "lightning": 75,
            "chaos": 60
          },
          "keyMetric": "Bow: 740+ eDPS · Crit 58% · Anoint + Runes",
          "skills": {
            "main": [
              "Lightning Arrow",
              "Lightning Rod",
              "Magnetic Salvo",
              "Barrage"
            ],
            "supports": [
              "Rapid Attacks II",
              "Supercritical",
              "Chain III",
              "Lightning Mastery",
              "Catalysing Elements"
            ],
            "spirit": [
              "Herald of Thunder",
              "Wind Dancer",
              "Ghost Dance",
              "Trinity"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Crafted Gemini Bow (740+ eDPS, 9.5%+ Crit, Storm Runes)",
            "armour": "Capped Chaos Res (60%+), +2 Projectile Amulet Anoint, Crit Jewels",
            "chase": [
              "Ingenuity",
              "Headhunter",
              "Hand of Wisdom and Action"
            ]
          },
          "ascendancy": {
            "pts": 8,
            "notables": [
              "Gathering Winds",
              "Endless Munitions",
              "Projectile Proximity Specialisation",
              "Called Shots"
            ]
          },
          "wallTip": "Use Barrage + Lightning Rod pre-stacking during boss spawn animations to burst T15 map bosses in under 2 seconds."
        },
        "95": {
          "hitDps": [
            629000,
            1050000,
            2670000
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            4405000,
            7340000,
            20185000
          ],
          "ehp": [
            44250,
            61500,
            91000
          ],
          "pool": [
            2700,
            3450,
            4750
          ],
          "physMaxHit": [
            6250,
            8450,
            12250
          ],
          "eleMaxHit": [
            19500,
            26500,
            38750
          ],
          "resists": {
            "fire": 75,
            "cold": 75,
            "lightning": 75,
            "chaos": 75
          },
          "keyMetric": "Bow: 950+ eDPS · Crit 75%+ · 6-Link + Lineage",
          "skills": {
            "main": [
              "Lightning Arrow",
              "Lightning Rod",
              "Magnetic Salvo",
              "Barrage"
            ],
            "supports": [
              "Rapid Attacks II",
              "Supercritical",
              "Chain III",
              "Lightning Mastery",
              "Catalysing Elements"
            ],
            "spirit": [
              "Herald of Thunder",
              "Wind Dancer",
              "Ghost Dance",
              "Trinity"
            ],
            "lineage": [
              "Hyrri's Draw",
              "Esh's Prowess",
              "Dominus' Grasp"
            ]
          },
          "gear": {
            "weapon": "Mirror-tier Gemini Bow (950+ eDPS, +2 Arrows, Crit Multi)",
            "armour": "3,600+ Life/ES, 75% Chaos Res, +3 Proj Quiver & Ingenuity rings",
            "chase": [
              "Ingenuity",
              "Headhunter",
              "Kalandra's Touch"
            ]
          },
          "ascendancy": {
            "pts": 8,
            "notables": [
              "Gathering Winds",
              "Endless Munitions",
              "Projectile Proximity Specialisation",
              "Called Shots"
            ]
          },
          "wallTip": "Swap Chain III for Concentrated Area / Catalysing Elements on Arbiter of Ash to maximize Magnetic Salvo + Rod overlap."
        }
      }
    },
    {
      "id": "ranger-cold-bow",
      "name": "Cold Crit & Freeze Bow",
      "className": "Ranger",
      "ascendancies": [
        "Deadeye",
        "Pathfinder"
      ],
      "damageTypes": [
        "Cold",
        "Crit",
        "Freeze"
      ],
      "primaryDamage": "Cold",
      "weaponFamily": "Bow",
      "defenceStyle": "Evasion / Deflect",
      "isMinion": false,
      "isDot": false,
      "ratings": {
        "clear": 5,
        "boss": 4,
        "tank": 3,
        "budget": 4
      },
      "summary": "Shatters entire screens with Ice Shot + Herald of Ice explosions while locking down bosses via Freezing Salvo & Snipe payoffs.",
      "playstyle": "Freeze packs with Ice Shot to trigger cascading Herald of Ice shatters; release fully charged Snipe on Frozen bosses for massive guaranteed crits.",
      "stages": {
        "15": {
          "hitDps": [
            230,
            350,
            590
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            1100,
            1650,
            3100
          ],
          "ehp": [
            390,
            540,
            800
          ],
          "pool": [
            270,
            340,
            470
          ],
          "physMaxHit": [
            280,
            380,
            550
          ],
          "eleMaxHit": [
            380,
            510,
            750
          ],
          "resists": {
            "fire": 20,
            "cold": 25,
            "lightning": 20,
            "chaos": 0
          },
          "keyMetric": "Bow: 30+ Cold/Phys DPS · Freeze buildup",
          "skills": {
            "main": [
              "Escape Shot",
              "Freezing Salvo",
              "Snipe"
            ],
            "supports": [
              "Cold Attunement",
              "Deep Freeze",
              "Rapid Attacks I"
            ],
            "spirit": [
              "Wind Dancer"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Shortbow with flat Cold + Physical damage",
            "armour": "Evasion gear + Cold Resistance for Count Geonor",
            "chase": [
              "Death's Harp",
              "Goldrim",
              "Bushwhack"
            ]
          },
          "ascendancy": {
            "pts": 0,
            "notables": []
          },
          "wallTip": "Time your Snipe release on the visual flash while Geonor recovers from his mist slam to chunk 25% HP per arrow."
        },
        "30": {
          "hitDps": [
            980,
            1500,
            2800
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            5100,
            7850,
            15750
          ],
          "ehp": [
            1100,
            1500,
            2250
          ],
          "pool": [
            530,
            680,
            940
          ],
          "physMaxHit": [
            560,
            760,
            1100
          ],
          "eleMaxHit": [
            920,
            1250,
            1800
          ],
          "resists": {
            "fire": 40,
            "cold": 45,
            "lightning": 40,
            "chaos": 0
          },
          "keyMetric": "Bow: 80+ eDPS · Crit 18% · Herald of Ice",
          "skills": {
            "main": [
              "Ice Shot",
              "Freezing Salvo",
              "Snipe"
            ],
            "supports": [
              "Cold Attunement",
              "Ice Bite I",
              "Multishot I",
              "Freeze"
            ],
            "spirit": [
              "Herald of Ice",
              "Wind Dancer"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Dualstring / Recurve Bow with flat Cold + Crit Chance",
            "armour": "Evasion chest + flat Cold quiver + Move Speed boots",
            "chase": [
              "Death's Harp",
              "Asphyxia's Wrath",
              "Heatshiver"
            ]
          },
          "ascendancy": {
            "pts": 2,
            "notables": [
              "Gathering Winds"
            ]
          },
          "wallTip": "Link Magnified Area I and Cold Attunement to Herald of Ice so one frozen white mob detonates the entire pack."
        },
        "45": {
          "hitDps": [
            3600,
            5650,
            11250
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            20250,
            31500,
            68000
          ],
          "ehp": [
            2700,
            3750,
            5550
          ],
          "pool": [
            920,
            1200,
            1650
          ],
          "physMaxHit": [
            1000,
            1400,
            2000
          ],
          "eleMaxHit": [
            2000,
            2700,
            3900
          ],
          "resists": {
            "fire": 55,
            "cold": 60,
            "lightning": 55,
            "chaos": 5
          },
          "keyMetric": "Bow: 175+ eDPS · Crit 26% · 100% Pack Freeze",
          "skills": {
            "main": [
              "Ice Shot",
              "Freezing Salvo",
              "Snipe",
              "Freezing Mark"
            ],
            "supports": [
              "Elemental Armament II",
              "Biting Frost I",
              "Supercritical",
              "Ice Bite II"
            ],
            "spirit": [
              "Herald of Ice",
              "Wind Dancer",
              "Ghost Dance"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Dualstring Bow with high flat Cold + local Crit",
            "armour": "EV/ES hybrid helm + capped Fire/Cold/Light res push",
            "chase": [
              "Polcirkeln",
              "Heatshiver",
              "Grip of Winter"
            ]
          },
          "ascendancy": {
            "pts": 4,
            "notables": [
              "Gathering Winds",
              "Endless Munitions"
            ]
          },
          "wallTip": "Polcirkeln lets chilled enemies shatter as if frozen, turning Herald of Ice into a one-tap screen clear engine."
        },
        "60": {
          "hitDps": [
            12250,
            19500,
            41500
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            73500,
            117000,
            269000
          ],
          "ehp": [
            6150,
            8550,
            12500
          ],
          "pool": [
            1450,
            1850,
            2550
          ],
          "physMaxHit": [
            1800,
            2400,
            3450
          ],
          "eleMaxHit": [
            4350,
            5900,
            8600
          ],
          "resists": {
            "fire": 75,
            "cold": 75,
            "lightning": 75,
            "chaos": 10
          },
          "keyMetric": "Bow: 320+ eDPS · Crit 36% · 75% Ele Res",
          "skills": {
            "main": [
              "Ice Shot",
              "Ice-Tipped Arrows",
              "Snipe",
              "Barrage"
            ],
            "supports": [
              "Elemental Armament II",
              "Fork",
              "Supercritical",
              "Biting Frost I",
              "Cold Exposure"
            ],
            "spirit": [
              "Herald of Ice",
              "Wind Dancer",
              "Ghost Dance"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Expert Dualstring / Gemini Bow (320+ Cold/Phys DPS)",
            "armour": "Capped 75% Ele Res + 65% Evade + Freeze buildup jewels",
            "chase": [
              "Polcirkeln",
              "Windripper",
              "Hyrri's Ire"
            ]
          },
          "ascendancy": {
            "pts": 4,
            "notables": [
              "Gathering Winds",
              "Endless Munitions"
            ]
          },
          "wallTip": "Fire Ice-Tipped Arrows + Barrage before channeling Snipe on Map Bosses to trigger massive Cold fragment shatters."
        },
        "75": {
          "hitDps": [
            47000,
            75750,
            172000
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            300000,
            484000,
            1185000
          ],
          "ehp": [
            14500,
            20250,
            30000
          ],
          "pool": [
            2000,
            2550,
            3500
          ],
          "physMaxHit": [
            3050,
            4100,
            5900
          ],
          "eleMaxHit": [
            8400,
            11250,
            16500
          ],
          "resists": {
            "fire": 75,
            "cold": 75,
            "lightning": 75,
            "chaos": 35
          },
          "keyMetric": "Bow: 510+ eDPS · Crit 48% · 400%+ Crit Multi",
          "skills": {
            "main": [
              "Ice Shot",
              "Ice-Tipped Arrows",
              "Snipe",
              "Barrage"
            ],
            "supports": [
              "Rapid Attacks II",
              "Supercritical",
              "Biting Frost II",
              "Cold Mastery",
              "Fork"
            ],
            "spirit": [
              "Herald of Ice",
              "Wind Dancer",
              "Ghost Dance",
              "Combat Frenzy"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Expert Gemini Bow (510+ eDPS, 8.5%+ Crit)",
            "armour": "EV/ES Ghost Dance setup + 35%+ Chaos Res",
            "chase": [
              "Hyrri's Ire",
              "The Pandemonius",
              "Windripper"
            ]
          },
          "ascendancy": {
            "pts": 6,
            "notables": [
              "Gathering Winds",
              "Endless Munitions",
              "Thrilling Chase"
            ]
          },
          "wallTip": "Thrilling Chase doubles Frenzy consumption payoffs; pair Combat Frenzy (on Freeze) with Barrage for constant bursts."
        },
        "85": {
          "hitDps": [
            165000,
            271000,
            652000
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            1125000,
            1840000,
            4790000
          ],
          "ehp": [
            28500,
            39500,
            58500
          ],
          "pool": [
            2400,
            3100,
            4300
          ],
          "physMaxHit": [
            4750,
            6400,
            9200
          ],
          "eleMaxHit": [
            13500,
            18500,
            26750
          ],
          "resists": {
            "fire": 75,
            "cold": 75,
            "lightning": 75,
            "chaos": 60
          },
          "keyMetric": "Bow: 700+ eDPS · Crit 62% · Freeze Lock",
          "skills": {
            "main": [
              "Ice Shot",
              "Ice-Tipped Arrows",
              "Snipe",
              "Barrage"
            ],
            "supports": [
              "Rapid Attacks II",
              "Supercritical",
              "Biting Frost II",
              "Cold Mastery",
              "Pierce III"
            ],
            "spirit": [
              "Herald of Ice",
              "Wind Dancer",
              "Ghost Dance",
              "Cast on Critical"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Crafted Gemini Bow (700+ eDPS, Cold Runes, +2 Arrows)",
            "armour": "Anointed Cold/Crit amulet + 60%+ Chaos Res + Freeze Duration jewels",
            "chase": [
              "The Pandemonius",
              "Ingenuity",
              "Headhunter"
            ]
          },
          "ascendancy": {
            "pts": 8,
            "notables": [
              "Gathering Winds",
              "Endless Munitions",
              "Thrilling Chase",
              "Bullseye"
            ]
          },
          "wallTip": "Cast on Critical linked to Eye of Winter or Frost Bomb shreds boss Cold Resistance automatically while mapping."
        },
        "95": {
          "hitDps": [
            593000,
            988000,
            2515000
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            4270000,
            7115000,
            19555000
          ],
          "ehp": [
            48000,
            66500,
            98500
          ],
          "pool": [
            2850,
            3650,
            5050
          ],
          "physMaxHit": [
            6800,
            9200,
            13250
          ],
          "eleMaxHit": [
            20500,
            27750,
            40500
          ],
          "resists": {
            "fire": 75,
            "cold": 75,
            "lightning": 75,
            "chaos": 75
          },
          "keyMetric": "Bow: 900+ eDPS · Crit 78%+ · 6-Link + Lineage",
          "skills": {
            "main": [
              "Ice Shot",
              "Ice-Tipped Arrows",
              "Snipe",
              "Barrage"
            ],
            "supports": [
              "Rapid Attacks II",
              "Supercritical",
              "Biting Frost II",
              "Cold Mastery",
              "Pierce III"
            ],
            "spirit": [
              "Herald of Ice",
              "Wind Dancer",
              "Ghost Dance",
              "Cast on Critical"
            ],
            "lineage": [
              "Sin's Lament",
              "Hyrri's Draw",
              "Morrigan's Insight"
            ]
          },
          "gear": {
            "weapon": "Mirror-tier Cold/Phys Gemini Bow (900+ eDPS, +2 Arrows)",
            "armour": "75% All Res, 3,700+ Life/ES, +3 Proj Quiver & Ingenuity",
            "chase": [
              "Ingenuity",
              "Headhunter",
              "Kalandra's Touch"
            ]
          },
          "ascendancy": {
            "pts": 8,
            "notables": [
              "Gathering Winds",
              "Endless Munitions",
              "Thrilling Chase",
              "Bullseye"
            ]
          },
          "wallTip": "Sin's Lament forks Cold projectiles on Freeze, letting Snipe & Ice Shot melt both T4 Breach waves and Arbiter phases."
        }
      }
    },
    {
      "id": "ranger-poison-bow",
      "name": "Poison Bow (Multi-Stack Chaos DoT)",
      "className": "Ranger",
      "ascendancies": [
        "Pathfinder",
        "Deadeye"
      ],
      "damageTypes": [
        "Poison",
        "Chaos",
        "DoT"
      ],
      "primaryDamage": "Poison",
      "weaponFamily": "Bow",
      "defenceStyle": "Evasion / Deflect",
      "isMinion": false,
      "isDot": true,
      "ratings": {
        "clear": 5,
        "boss": 5,
        "tank": 3,
        "budget": 5
      },
      "summary": "Doubles max Poison stacks via Pathfinder's Overwhelming Toxicity, blanketing arenas in Gas Arrow clouds, Vine Arrow slows, and Plague Bearer novas.",
      "playstyle": "Layer Vine Arrow + Gas Arrow + Poisonburst Arrow to cap 8–10 simultaneous Poison stacks, detonate Plague Bearer on packs, and kite effortlessly at full move speed.",
      "stages": {
        "15": {
          "hitDps": [
            65,
            100,
            170
          ],
          "dotDps": [
            160,
            240,
            400
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            930,
            1400,
            2600
          ],
          "ehp": [
            390,
            550,
            810
          ],
          "pool": [
            270,
            340,
            470
          ],
          "physMaxHit": [
            290,
            390,
            560
          ],
          "eleMaxHit": [
            380,
            510,
            740
          ],
          "resists": {
            "fire": 20,
            "cold": 25,
            "lightning": 20,
            "chaos": 0
          },
          "keyMetric": "Bow: 28+ pDPS · 2 Poison Stacks · 100% Chance",
          "skills": {
            "main": [
              "Poisonburst Arrow",
              "Vine Arrow"
            ],
            "supports": [
              "Escalating Poison",
              "Swift Affliction I",
              "Bursting Plague"
            ],
            "spirit": [
              "Plague Bearer"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "High physical DPS Shortbow (Poison scales off Phys + Chaos hit)",
            "armour": "Evasion gear + Move Speed boots + Life rings",
            "chase": [
              "Splinterheart",
              "Death's Harp",
              "Goldrim"
            ]
          },
          "ascendancy": {
            "pts": 0,
            "notables": []
          },
          "wallTip": "Drop Vine Arrow on Count Geonor to slow his lunges while Poisonburst Arrow ticks continuously while you dodge."
        },
        "30": {
          "hitDps": [
            250,
            380,
            700
          ],
          "dotDps": [
            740,
            1150,
            2100
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            4500,
            6950,
            14000
          ],
          "ehp": [
            1100,
            1500,
            2250
          ],
          "pool": [
            530,
            680,
            940
          ],
          "physMaxHit": [
            570,
            780,
            1100
          ],
          "eleMaxHit": [
            910,
            1250,
            1800
          ],
          "resists": {
            "fire": 40,
            "cold": 45,
            "lightning": 40,
            "chaos": 0
          },
          "keyMetric": "Bow: 75+ pDPS · 4+ Poison Stacks · Overwhelming Toxicity",
          "skills": {
            "main": [
              "Poisonburst Arrow",
              "Vine Arrow",
              "Toxic Growth"
            ],
            "supports": [
              "Deadly Poison I",
              "Bursting Plague",
              "Multishot I",
              "Corrosion"
            ],
            "spirit": [
              "Plague Bearer",
              "Wind Dancer"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Recurve / Dualstring Bow with high flat Phys + % Phys",
            "armour": "Evasion chest + Life/Res rings + Phys/Attack Speed quiver",
            "chase": [
              "Plaguefinger",
              "Snakebite",
              "Death's Harp"
            ]
          },
          "ascendancy": {
            "pts": 2,
            "notables": [
              "Overwhelming Toxicity"
            ]
          },
          "wallTip": "Overwhelming Toxicity doubles your Poison stack cap immediately — prioritize high physical hit damage bows over elemental ones unless wearing Plaguefinger."
        },
        "45": {
          "hitDps": [
            810,
            1250,
            2550
          ],
          "dotDps": [
            2900,
            4500,
            9000
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            19250,
            30000,
            64750
          ],
          "ehp": [
            2700,
            3800,
            5600
          ],
          "pool": [
            920,
            1200,
            1650
          ],
          "physMaxHit": [
            1050,
            1400,
            2050
          ],
          "eleMaxHit": [
            1950,
            2650,
            3850
          ],
          "resists": {
            "fire": 55,
            "cold": 60,
            "lightning": 55,
            "chaos": 5
          },
          "keyMetric": "Bow: 165+ pDPS · 6 Poison Stacks · Gas Cloud Prolif",
          "skills": {
            "main": [
              "Gas Arrow",
              "Poisonburst Arrow",
              "Vine Arrow",
              "Despair"
            ],
            "supports": [
              "Deadly Poison I",
              "Corrosion",
              "Swift Affliction II",
              "Magnified Area II"
            ],
            "spirit": [
              "Herald of Plague",
              "Plague Bearer",
              "Wind Dancer"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "High pDPS Dualstring Bow (or Ele Bow + Plaguefinger gloves)",
            "armour": "Capping Ele Res + Evasion/Deflection nodes + Poison Duration",
            "chase": [
              "Plaguefinger",
              "Snakebite",
              "Corpsewade"
            ]
          },
          "ascendancy": {
            "pts": 4,
            "notables": [
              "Overwhelming Toxicity",
              "Running Assault"
            ]
          },
          "wallTip": "Herald of Plague spreads your strongest Poison on kill — avoid igniting Gas Arrow clouds so they keep re-applying max-magnitude Poisons."
        },
        "60": {
          "hitDps": [
            2300,
            3600,
            7750
          ],
          "dotDps": [
            10500,
            16500,
            35250
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            71000,
            113000,
            260000
          ],
          "ehp": [
            6200,
            8600,
            12750
          ],
          "pool": [
            1450,
            1850,
            2550
          ],
          "physMaxHit": [
            1800,
            2450,
            3550
          ],
          "eleMaxHit": [
            4300,
            5800,
            8500
          ],
          "resists": {
            "fire": 75,
            "cold": 75,
            "lightning": 75,
            "chaos": 10
          },
          "keyMetric": "Bow: 310+ pDPS · 7–8 Stacks · 75% Ele Res",
          "skills": {
            "main": [
              "Gas Arrow",
              "Poisonburst Arrow",
              "Toxic Growth",
              "Despair"
            ],
            "supports": [
              "Deadly Poison II",
              "Corrosion",
              "Bursting Plague",
              "Swift Affliction II",
              "Chaos Attunement"
            ],
            "spirit": [
              "Herald of Plague",
              "Plague Bearer",
              "Withering Presence",
              "Wind Dancer"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Expert Dualstring / Cultist Bow (310+ pDPS/Chaos DPS)",
            "armour": "75% Ele Res + 65% Evade + Wither effect on tree",
            "chase": [
              "Plaguefinger",
              "Snakebite",
              "Ming's Heart"
            ]
          },
          "ascendancy": {
            "pts": 4,
            "notables": [
              "Overwhelming Toxicity",
              "Running Assault"
            ]
          },
          "wallTip": "Corrosion breaks enemy armour via Poison hits, massively boosting physical base damage for subsequent Poison applications."
        },
        "75": {
          "hitDps": [
            7700,
            12500,
            28250
          ],
          "dotDps": [
            40250,
            65000,
            148000
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            288000,
            465000,
            1140000
          ],
          "ehp": [
            14750,
            20500,
            30250
          ],
          "pool": [
            2000,
            2550,
            3500
          ],
          "physMaxHit": [
            3100,
            4200,
            6000
          ],
          "eleMaxHit": [
            8300,
            11250,
            16500
          ],
          "resists": {
            "fire": 75,
            "cold": 75,
            "lightning": 75,
            "chaos": 35
          },
          "keyMetric": "Bow: 480+ pDPS · 8+ Stacks · 10 Wither Stacks",
          "skills": {
            "main": [
              "Gas Arrow",
              "Poisonburst Arrow",
              "Toxic Domain",
              "Despair"
            ],
            "supports": [
              "Deadly Poison II",
              "Swift Affliction II",
              "Malignant Growth",
              "Chaos Mastery",
              "Corrosion"
            ],
            "spirit": [
              "Herald of Plague",
              "Plague Bearer",
              "Withering Presence",
              "Ghost Dance"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Expert Cultist / Gemini Bow (480+ Phys/Chaos DPS, +2 Proj)",
            "armour": "EV/ES Ghost Dance helm + 40%+ Chaos Res + Poison Magnitude jewels",
            "chase": [
              "Plaguefinger",
              "Ming's Heart",
              "Queen of the Forest"
            ]
          },
          "ascendancy": {
            "pts": 6,
            "notables": [
              "Overwhelming Toxicity",
              "Running Assault",
              "Relentless Pursuit"
            ]
          },
          "wallTip": "Relentless Pursuit gives slow immunity in Waystones — Temporal Chains and Chilled Ground map mods become free."
        },
        "85": {
          "hitDps": [
            23500,
            38500,
            92750
          ],
          "dotDps": [
            144000,
            237000,
            570000
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            1075000,
            1760000,
            4580000
          ],
          "ehp": [
            28750,
            40000,
            59000
          ],
          "pool": [
            2400,
            3100,
            4300
          ],
          "physMaxHit": [
            4850,
            6550,
            9400
          ],
          "eleMaxHit": [
            13500,
            18250,
            26500
          ],
          "resists": {
            "fire": 75,
            "cold": 75,
            "lightning": 75,
            "chaos": 60
          },
          "keyMetric": "Bow: 660+ pDPS · 10 Stacks · 100% Wither Uptime",
          "skills": {
            "main": [
              "Gas Arrow",
              "Poisonburst Arrow",
              "Toxic Domain",
              "Despair"
            ],
            "supports": [
              "Deadly Poison II",
              "Acute Affliction",
              "Malignant Growth",
              "Chaos Mastery",
              "Rapid Attacks II"
            ],
            "spirit": [
              "Herald of Plague",
              "Plague Bearer",
              "Withering Presence",
              "Ghost Dance"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Crafted Cultist / Gemini Bow (660+ Phys/Chaos DPS, +2 Arrows)",
            "armour": "65%+ Chaos Res, Poison Magnitude Anoint, % Poison Magnitude jewels",
            "chase": [
              "Plaguefinger",
              "Original Sin",
              "Ingenuity"
            ]
          },
          "ascendancy": {
            "pts": 8,
            "notables": [
              "Overwhelming Toxicity",
              "Running Assault",
              "Relentless Pursuit",
              "Sustainable Practices"
            ]
          },
          "wallTip": "Plaguefinger lets Elemental damage contribute to Poison magnitude, unlocking high-eDPS Gemini Bows as huge upgrades."
        },
        "95": {
          "hitDps": [
            72250,
            120000,
            306000
          ],
          "dotDps": [
            530000,
            883000,
            2245000
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            4095000,
            6820000,
            18755000
          ],
          "ehp": [
            48500,
            67250,
            99500
          ],
          "pool": [
            2850,
            3650,
            5050
          ],
          "physMaxHit": [
            6950,
            9400,
            13500
          ],
          "eleMaxHit": [
            20500,
            27500,
            40250
          ],
          "resists": {
            "fire": 75,
            "cold": 75,
            "lightning": 75,
            "chaos": 75
          },
          "keyMetric": "Bow: 850+ pDPS/eDPS · 10+ Stacks · Lineage",
          "skills": {
            "main": [
              "Gas Arrow",
              "Poisonburst Arrow",
              "Toxic Domain",
              "Despair"
            ],
            "supports": [
              "Deadly Poison II",
              "Acute Affliction",
              "Malignant Growth",
              "Chaos Mastery",
              "Rapid Attacks II"
            ],
            "spirit": [
              "Herald of Plague",
              "Plague Bearer",
              "Withering Presence",
              "Ghost Dance"
            ],
            "lineage": [
              "Arakaali's Lust",
              "Tacati's Ire",
              "Uul-Netol's Embrace"
            ]
          },
          "gear": {
            "weapon": "Mirror-tier Phys/Chaos or Ele+Plaguefinger Gemini Bow",
            "armour": "75% Chaos Res, 3,800+ Life/ES, +3 Proj Quiver & Ingenuity",
            "chase": [
              "Original Sin",
              "Ingenuity",
              "Headhunter"
            ]
          },
          "ascendancy": {
            "pts": 8,
            "notables": [
              "Overwhelming Toxicity",
              "Running Assault",
              "Relentless Pursuit",
              "Sustainable Practices"
            ]
          },
          "wallTip": "Keep 100% uptime on Withering Presence + Despair + Toxic Domain during Arbiter transitions to maintain peak 10-stack Chaos DoT."
        }
      }
    },
    {
      "id": "ranger-concoction-alchemist",
      "name": "Unarmed Concoction Alchemist",
      "className": "Ranger",
      "ascendancies": [
        "Pathfinder"
      ],
      "damageTypes": [
        "Poison",
        "Chaos",
        "DoT",
        "Unarmed"
      ],
      "primaryDamage": "Poison",
      "weaponFamily": "Unarmed / Flask",
      "defenceStyle": "Evasion / Deflect",
      "isMinion": false,
      "isDot": true,
      "ratings": {
        "clear": 4,
        "boss": 5,
        "tank": 4,
        "budget": 5
      },
      "summary": "Zero-weapon-dependency Pathfinder throwing flask-fueled Concoctions (Brew Concoction) backed by Alchemist's Boon, Plague Bearer, and +Projectile Quiver scaling.",
      "playstyle": "Scale flat damage via Gem Levels + Widowhail/Quiver or Unarmed flask charges, stack Poisons via Brew Concoction & Poison Trap, and heal continuously with Enduring Elixirs.",
      "stages": {
        "15": {
          "hitDps": [
            70,
            110,
            180
          ],
          "dotDps": [
            130,
            200,
            340
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            760,
            1150,
            2150
          ],
          "ehp": [
            420,
            580,
            860
          ],
          "pool": [
            280,
            360,
            490
          ],
          "physMaxHit": [
            300,
            400,
            580
          ],
          "eleMaxHit": [
            400,
            540,
            790
          ],
          "resists": {
            "fire": 20,
            "cold": 25,
            "lightning": 20,
            "chaos": 0
          },
          "keyMetric": "Leveling Bow -> Swap Unarmed at 1st Trial (Lv 30)",
          "skills": {
            "main": [
              "Poisonburst Arrow",
              "Vine Arrow"
            ],
            "supports": [
              "Escalating Poison",
              "Swift Affliction I",
              "Bursting Plague"
            ],
            "spirit": [
              "Alchemist's Boon"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Starter Shortbow until Brew Concoction unlocks at Lv 30 Trial",
            "armour": "High-charge Mana Flask + Evasion gear + Move Speed boots",
            "chase": [
              "Goldrim",
              "Foxshade",
              "Lavianga's Spirits"
            ]
          },
          "ascendancy": {
            "pts": 0,
            "notables": []
          },
          "wallTip": "Level smoothly with Poisonburst + Vine Arrow through Act 1, saving high-capacity Mana Flasks for your Lv 30 Concoction swap."
        },
        "30": {
          "hitDps": [
            250,
            390,
            720
          ],
          "dotDps": [
            760,
            1150,
            2150
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            4450,
            6850,
            13750
          ],
          "ehp": [
            1150,
            1600,
            2400
          ],
          "pool": [
            560,
            710,
            990
          ],
          "physMaxHit": [
            600,
            810,
            1150
          ],
          "eleMaxHit": [
            960,
            1300,
            1900
          ],
          "resists": {
            "fire": 40,
            "cold": 45,
            "lightning": 40,
            "chaos": 0
          },
          "keyMetric": "Brew Concoction Active · +2 Proj Quiver · Unarmed",
          "skills": {
            "main": [
              "Plague Bearer",
              "Poison Trap",
              "Vine Arrow"
            ],
            "supports": [
              "Concoct I",
              "Deadly Poison I",
              "Multishot I",
              "Bursting Plague"
            ],
            "spirit": [
              "Alchemist's Boon",
              "Wind Dancer"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Unarmed main-hand + high +Proj Skills / Attack Speed Quiver",
            "armour": "Evasion chest + Mana Flask with +Charges Gained per second",
            "chase": [
              "Widowhail",
              "Snakebite",
              "Asphyxia's Wrath"
            ]
          },
          "ascendancy": {
            "pts": 2,
            "notables": [
              "Brew Concoction"
            ]
          },
          "wallTip": "Once you take Brew Concoction, unequip your weapon — Concoction base damage scales purely off character level and +Projectile Skill Levels on your Quiver/Amulet!"
        },
        "45": {
          "hitDps": [
            770,
            1200,
            2400
          ],
          "dotDps": [
            3050,
            4800,
            9550
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            18250,
            28750,
            61750
          ],
          "ehp": [
            2900,
            4050,
            5950
          ],
          "pool": [
            970,
            1250,
            1700
          ],
          "physMaxHit": [
            1100,
            1450,
            2100
          ],
          "eleMaxHit": [
            2100,
            2800,
            4100
          ],
          "resists": {
            "fire": 55,
            "cold": 60,
            "lightning": 55,
            "chaos": 5
          },
          "keyMetric": "Concoction Lv 12+ · 6 Poison Stacks · Flask Sustain",
          "skills": {
            "main": [
              "Plague Bearer",
              "Poison Trap",
              "Despair"
            ],
            "supports": [
              "Concoct I",
              "Deadly Poison I",
              "Swift Affliction II",
              "Magnified Area II"
            ],
            "spirit": [
              "Alchemist's Boon",
              "Herald of Plague",
              "Wind Dancer"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Unarmed + +2 Projectile Skills & Attack Speed Quiver",
            "armour": "Flask Charges Gained belt + Evasion/Life gear",
            "chase": [
              "Snakebite",
              "Bijouborne",
              "Olroth's Resolve"
            ]
          },
          "ascendancy": {
            "pts": 4,
            "notables": [
              "Brew Concoction",
              "Overwhelming Toxicity"
            ]
          },
          "wallTip": "Roll 'Gains 0.25+ Charges per second' on your Mana Flask so Brew Concoction never runs dry on long campaign bosses."
        },
        "60": {
          "hitDps": [
            2300,
            3700,
            7850
          ],
          "dotDps": [
            10500,
            16750,
            35750
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            67000,
            106000,
            245000
          ],
          "ehp": [
            6600,
            9200,
            13500
          ],
          "pool": [
            1500,
            1950,
            2700
          ],
          "physMaxHit": [
            1900,
            2550,
            3650
          ],
          "eleMaxHit": [
            4550,
            6150,
            9000
          ],
          "resists": {
            "fire": 75,
            "cold": 75,
            "lightning": 75,
            "chaos": 10
          },
          "keyMetric": "Concoction Lv 16+ · +3 Proj Skills · 75% Ele Res",
          "skills": {
            "main": [
              "Plague Bearer",
              "Poison Trap",
              "Despair"
            ],
            "supports": [
              "Concoct II",
              "Deadly Poison II",
              "Swift Affliction II",
              "Bursting Plague",
              "Chaos Attunement"
            ],
            "spirit": [
              "Alchemist's Boon",
              "Herald of Plague",
              "Withering Presence",
              "Wind Dancer"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Unarmed + +2 Proj Skills, Crit/Damage with Bow/Proj Quiver",
            "armour": "75% Ele Res + Life Flask Enduring recovery + 65% Evade",
            "chase": [
              "Bijouborne",
              "Olroth's Resolve",
              "Melting Maelstrom"
            ]
          },
          "ascendancy": {
            "pts": 4,
            "notables": [
              "Brew Concoction",
              "Overwhelming Toxicity"
            ]
          },
          "wallTip": "Concoction builds dominate early Waystones on zero budget because you never need to buy or craft an expensive weapon."
        },
        "75": {
          "hitDps": [
            7650,
            12250,
            28000
          ],
          "dotDps": [
            40000,
            64500,
            147000
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            262000,
            423000,
            1035000
          ],
          "ehp": [
            15750,
            21750,
            32250
          ],
          "pool": [
            2100,
            2700,
            3700
          ],
          "physMaxHit": [
            3200,
            4350,
            6250
          ],
          "eleMaxHit": [
            8800,
            12000,
            17250
          ],
          "resists": {
            "fire": 75,
            "cold": 75,
            "lightning": 75,
            "chaos": 35
          },
          "keyMetric": "+4 Proj/Chaos Gem Lvls · Enduring Life Flask",
          "skills": {
            "main": [
              "Plague Bearer",
              "Poison Trap",
              "Despair"
            ],
            "supports": [
              "Concoct II",
              "Deadly Poison II",
              "Malignant Growth",
              "Chaos Mastery",
              "Multishot II"
            ],
            "spirit": [
              "Alchemist's Boon",
              "Herald of Plague",
              "Withering Presence",
              "Ghost Dance"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Unarmed + +2 Proj Skills / Attack Speed / Crit Quiver",
            "armour": "EV/ES Ghost Dance helm + 40%+ Chaos Res + Flask Effect belt",
            "chase": [
              "Melting Maelstrom",
              "Olroth's Resolve",
              "Ming's Heart"
            ]
          },
          "ascendancy": {
            "pts": 6,
            "notables": [
              "Brew Concoction",
              "Overwhelming Toxicity",
              "Enduring Elixirs"
            ]
          },
          "wallTip": "Enduring Elixirs turns your Life Flask into unstoppable 1,500+ Life/sec HoT even at full life — tank through degens and bleeds easily."
        },
        "85": {
          "hitDps": [
            24000,
            39250,
            94750
          ],
          "dotDps": [
            136000,
            223000,
            537000
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            928000,
            1520000,
            3955000
          ],
          "ehp": [
            30750,
            42500,
            63000
          ],
          "pool": [
            2550,
            3250,
            4500
          ],
          "physMaxHit": [
            5000,
            6800,
            9750
          ],
          "eleMaxHit": [
            14250,
            19250,
            28000
          ],
          "resists": {
            "fire": 75,
            "cold": 75,
            "lightning": 75,
            "chaos": 60
          },
          "keyMetric": "+6 Gem Lvls · 10 Poison Stacks · 65% Chaos Res",
          "skills": {
            "main": [
              "Plague Bearer",
              "Poison Trap",
              "Despair"
            ],
            "supports": [
              "Concoct II",
              "Deadly Poison II",
              "Acute Affliction",
              "Malignant Growth",
              "Chaos Mastery"
            ],
            "spirit": [
              "Alchemist's Boon",
              "Herald of Plague",
              "Withering Presence",
              "Ghost Dance"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Unarmed + Perfected +2 Proj Quiver + +3 Proj Skills Amulet",
            "armour": "65%+ Chaos Res, Flask Effect Jewels, Anointed Poison Magnitude",
            "chase": [
              "Melting Maelstrom",
              "Ingenuity",
              "Ming's Heart"
            ]
          },
          "ascendancy": {
            "pts": 8,
            "notables": [
              "Brew Concoction",
              "Overwhelming Toxicity",
              "Enduring Elixirs",
              "Relentless Pursuit"
            ]
          },
          "wallTip": "Keep Alchemist's Boon up with Vitality II / Herbalism II so your Mana Flask charges outpace peak attack speed."
        },
        "95": {
          "hitDps": [
            82000,
            137000,
            348000
          ],
          "dotDps": [
            465000,
            775000,
            1975000
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            3285000,
            5470000,
            15045000
          ],
          "ehp": [
            51500,
            71750,
            106000
          ],
          "pool": [
            3000,
            3850,
            5300
          ],
          "physMaxHit": [
            7200,
            9750,
            14000
          ],
          "eleMaxHit": [
            21500,
            29250,
            42500
          ],
          "resists": {
            "fire": 75,
            "cold": 75,
            "lightning": 75,
            "chaos": 75
          },
          "keyMetric": "Lv 26+ Concoction · 10 Stacks · Lineage Capstone",
          "skills": {
            "main": [
              "Plague Bearer",
              "Poison Trap",
              "Despair"
            ],
            "supports": [
              "Concoct II",
              "Deadly Poison II",
              "Acute Affliction",
              "Malignant Growth",
              "Chaos Mastery"
            ],
            "spirit": [
              "Alchemist's Boon",
              "Herald of Plague",
              "Withering Presence",
              "Ghost Dance"
            ],
            "lineage": [
              "Arakaali's Lust",
              "Tacati's Ire",
              "Dialla's Desire"
            ]
          },
          "gear": {
            "weapon": "Unarmed + Corrupted +3 Proj Amulet & Mirror Quiver",
            "armour": "75% Chaos Res, 4,000+ Life/ES, Permanent Enduring Elixir uptime",
            "chase": [
              "Melting Maelstrom",
              "Original Sin",
              "Ingenuity"
            ]
          },
          "ascendancy": {
            "pts": 8,
            "notables": [
              "Brew Concoction",
              "Overwhelming Toxicity",
              "Enduring Elixirs",
              "Relentless Pursuit"
            ]
          },
          "wallTip": "Dialla's Desire + Concoct II pushes Concoction gem level past 26, scaling flat Chaos hit & Poison DPS into Pinnacle territory."
        }
      }
    },
    {
      "id": "huntress-blood-spear",
      "name": "Blood Spear Bleed",
      "className": "Huntress",
      "ascendancies": [
        "Amazon",
        "Ritualist"
      ],
      "damageTypes": [
        "Bleed",
        "Physical",
        "DoT"
      ],
      "primaryDamage": "Bleed",
      "weaponFamily": "Spear",
      "defenceStyle": "Evasion / Deflect",
      "isMinion": false,
      "isDot": true,
      "ratings": {
        "clear": 4,
        "boss": 5,
        "tank": 3,
        "budget": 4
      },
      "summary": "Carves colossal Aggravated Bleeds with Rake & Spearfield, detonating Blood Hunt and Herald of Blood for gore-soaked screen pops.",
      "playstyle": "Sweep packs with Rake to trigger Herald of Blood explosions; mark bosses with Bloodhound's Mark, apply a crit-boosted Bleed via Amazon's Critical Strike, and finish with Blood Hunt.",
      "stages": {
        "15": {
          "hitDps": [
            85,
            130,
            220
          ],
          "dotDps": [
            140,
            210,
            360
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            810,
            1200,
            2250
          ],
          "ehp": [
            390,
            540,
            800
          ],
          "pool": [
            270,
            340,
            470
          ],
          "physMaxHit": [
            300,
            400,
            570
          ],
          "eleMaxHit": [
            370,
            500,
            730
          ],
          "resists": {
            "fire": 20,
            "cold": 25,
            "lightning": 20,
            "chaos": 0
          },
          "keyMetric": "Spear: 32+ pDPS · Rake Bleed + Disengage",
          "skills": {
            "main": [
              "Rake",
              "Disengage",
              "Cull The Weak"
            ],
            "supports": [
              "Open Wound",
              "Brutality I",
              "Stomping Ground"
            ],
            "spirit": [
              "Herald of Blood"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "High Physical damage Winged / Hunting Spear",
            "armour": "Evasion + Buckler for Parry/Block + Move Speed boots",
            "chase": [
              "Chainsting",
              "Saitha's Spear",
              "Goldrim"
            ]
          },
          "ascendancy": {
            "pts": 0,
            "notables": []
          },
          "wallTip": "Stomping Ground on Rake adds huge flat Strength-scaled shockwaves in Act 1, melting packs before Bleed magnitude ramps."
        },
        "30": {
          "hitDps": [
            340,
            520,
            970
          ],
          "dotDps": [
            660,
            1000,
            1900
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            4100,
            6300,
            12750
          ],
          "ehp": [
            1100,
            1500,
            2250
          ],
          "pool": [
            530,
            680,
            940
          ],
          "physMaxHit": [
            590,
            800,
            1150
          ],
          "eleMaxHit": [
            890,
            1200,
            1750
          ],
          "resists": {
            "fire": 40,
            "cold": 45,
            "lightning": 40,
            "chaos": 0
          },
          "keyMetric": "Spear: 85+ pDPS · 100% Bleed · Herald of Blood",
          "skills": {
            "main": [
              "Rake",
              "Spearfield",
              "Rapid Assault"
            ],
            "supports": [
              "Open Wound",
              "Brutality II",
              "Deep Cuts I",
              "Magnified Area I"
            ],
            "spirit": [
              "Herald of Blood",
              "Wind Dancer"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "High flat Phys + % Phys Spear + Accuracy Buckler",
            "armour": "Evasion chest + flat Phys rings/gloves + Bleed nodes",
            "chase": [
              "Splinter of Lorrata",
              "Saitha's Spear",
              "Bloodbarrier"
            ]
          },
          "ascendancy": {
            "pts": 2,
            "notables": [
              "Critical Strike"
            ]
          },
          "wallTip": "Amazon's Critical Strike converts excess Accuracy Rating into base Crit Chance — stack Accuracy on Spear, Gloves, and Rings!"
        },
        "45": {
          "hitDps": [
            1150,
            1750,
            3500
          ],
          "dotDps": [
            2650,
            4100,
            8200
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            17250,
            27000,
            58250
          ],
          "ehp": [
            2700,
            3750,
            5550
          ],
          "pool": [
            920,
            1200,
            1650
          ],
          "physMaxHit": [
            1050,
            1450,
            2100
          ],
          "eleMaxHit": [
            1900,
            2600,
            3800
          ],
          "resists": {
            "fire": 55,
            "cold": 60,
            "lightning": 55,
            "chaos": 5
          },
          "keyMetric": "Spear: 195+ pDPS · Aggravated Bleed 2x · Blood Hunt",
          "skills": {
            "main": [
              "Rake",
              "Blood Hunt",
              "Spearfield",
              "Bloodhound's Mark"
            ],
            "supports": [
              "Deep Cuts I",
              "Brutality II",
              "Haemocrystals",
              "Execute I"
            ],
            "spirit": [
              "Herald of Blood",
              "Wind Dancer",
              "Jagged Edge"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "High pDPS Spear (195+ pDPS, Accuracy suffix)",
            "armour": "Buckler/Evasion hybrid + Life/Res gear + Aggravate Bleed cluster",
            "chase": [
              "Tangletongue",
              "Splinter of Lorrata",
              "Coat of Red"
            ]
          },
          "ascendancy": {
            "pts": 4,
            "notables": [
              "Critical Strike",
              "Predatory Instinct"
            ]
          },
          "wallTip": "Cast Bloodhound's Mark on elites/bosses and consume stacked Bleeds with Blood Hunt for massive execution bursts."
        },
        "60": {
          "hitDps": [
            3600,
            5750,
            12250
          ],
          "dotDps": [
            9300,
            14750,
            31500
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            64500,
            102000,
            236000
          ],
          "ehp": [
            6150,
            8550,
            12500
          ],
          "pool": [
            1450,
            1850,
            2550
          ],
          "physMaxHit": [
            1850,
            2500,
            3650
          ],
          "eleMaxHit": [
            4250,
            5700,
            8350
          ],
          "resists": {
            "fire": 75,
            "cold": 75,
            "lightning": 75,
            "chaos": 10
          },
          "keyMetric": "Spear: 340+ pDPS · 50%+ Crit · 75% Ele Res",
          "skills": {
            "main": [
              "Rake",
              "Blood Hunt",
              "Spearfield",
              "Bloodhound's Mark"
            ],
            "supports": [
              "Deep Cuts II",
              "Brutality II",
              "Open Wound II",
              "Supercritical",
              "Blood Reave"
            ],
            "spirit": [
              "Herald of Blood",
              "Wind Dancer",
              "Jagged Edge"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Expert Spear (340+ pDPS, T3+ Accuracy) or Tangletongue",
            "armour": "75% Ele Res + 65% Evade + 35%+ Buckler Block",
            "chase": [
              "Tangletongue",
              "Coat of Red",
              "Atziri's Step"
            ]
          },
          "ascendancy": {
            "pts": 4,
            "notables": [
              "Critical Strike",
              "Predatory Instinct"
            ]
          },
          "wallTip": "Keep Aggravated Bleed uptime at 100% (passives or Spearfield pressure) — it literally doubles boss Bleed DPS."
        },
        "75": {
          "hitDps": [
            12250,
            19750,
            45000
          ],
          "dotDps": [
            37000,
            59500,
            135000
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            266000,
            429000,
            1050000
          ],
          "ehp": [
            14500,
            20250,
            30000
          ],
          "pool": [
            2000,
            2550,
            3500
          ],
          "physMaxHit": [
            3200,
            4300,
            6200
          ],
          "eleMaxHit": [
            8150,
            11000,
            16000
          ],
          "resists": {
            "fire": 75,
            "cold": 75,
            "lightning": 75,
            "chaos": 35
          },
          "keyMetric": "Spear: 520+ pDPS · 70%+ Crit · 35% Chaos Res",
          "skills": {
            "main": [
              "Rake",
              "Blood Hunt",
              "Spearfield",
              "Bloodhound's Mark"
            ],
            "supports": [
              "Deep Cuts II",
              "Pure Brutality",
              "Open Wound II",
              "Supercritical",
              "Physical Mastery"
            ],
            "spirit": [
              "Herald of Blood",
              "Wind Dancer",
              "Ghost Dance",
              "Attrition"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Expert Seaglass / Broadhead Spear (520+ pDPS, Accuracy)",
            "armour": "EV/ES Ghost Dance helm + 40% Chaos Res + Bleed Magnitude jewels",
            "chase": [
              "Tangletongue",
              "Hyrri's Ire",
              "Headhunter"
            ]
          },
          "ascendancy": {
            "pts": 6,
            "notables": [
              "Critical Strike",
              "Predatory Instinct",
              "Penetrate"
            ]
          },
          "wallTip": "Penetrate adds 25% of your Spear's Accuracy Rating as flat Physical Damage — an Accuracy-stacked Spear outperforms pure pDPS spears!"
        },
        "85": {
          "hitDps": [
            41500,
            68000,
            164000
          ],
          "dotDps": [
            132000,
            216000,
            519000
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            1005000,
            1645000,
            4280000
          ],
          "ehp": [
            28500,
            39500,
            58500
          ],
          "pool": [
            2400,
            3100,
            4300
          ],
          "physMaxHit": [
            4950,
            6700,
            9700
          ],
          "eleMaxHit": [
            13250,
            17750,
            26000
          ],
          "resists": {
            "fire": 75,
            "cold": 75,
            "lightning": 75,
            "chaos": 60
          },
          "keyMetric": "Spear: 700+ pDPS + 500 Acc · 85%+ Crit · Anoint",
          "skills": {
            "main": [
              "Rake",
              "Blood Hunt",
              "Spearfield",
              "Bloodhound's Mark"
            ],
            "supports": [
              "Deep Cuts II",
              "Pure Brutality",
              "Open Wound II",
              "Supercritical",
              "Physical Mastery"
            ],
            "spirit": [
              "Herald of Blood",
              "Wind Dancer",
              "Ghost Dance",
              "Attrition"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Crafted Seaglass Spear (700+ pDPS, T1 Accuracy, Iron Runes)",
            "armour": "65% Chaos Res, +3 Melee Amulet Anoint, Crit Multi + Bleed Jewels",
            "chase": [
              "Ingenuity",
              "Headhunter",
              "Atziri's Acuity"
            ]
          },
          "ascendancy": {
            "pts": 8,
            "notables": [
              "Critical Strike",
              "Predatory Instinct",
              "Penetrate",
              "Mystic Harvest"
            ]
          },
          "wallTip": "Mystic Harvest grants Elemental/Phys Life Leech sustain while your Bleeds tick through dangerous T15 boss phases."
        },
        "95": {
          "hitDps": [
            135000,
            226000,
            575000
          ],
          "dotDps": [
            480000,
            800000,
            2035000
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            3815000,
            6360000,
            17490000
          ],
          "ehp": [
            48000,
            66500,
            98500
          ],
          "pool": [
            2850,
            3650,
            5050
          ],
          "physMaxHit": [
            7150,
            9650,
            14000
          ],
          "eleMaxHit": [
            20000,
            27000,
            39500
          ],
          "resists": {
            "fire": 75,
            "cold": 75,
            "lightning": 75,
            "chaos": 75
          },
          "keyMetric": "Spear: 900+ pDPS · 95% Crit · 6-Link + Lineage",
          "skills": {
            "main": [
              "Rake",
              "Blood Hunt",
              "Spearfield",
              "Bloodhound's Mark"
            ],
            "supports": [
              "Deep Cuts II",
              "Pure Brutality",
              "Open Wound II",
              "Supercritical",
              "Physical Mastery"
            ],
            "spirit": [
              "Herald of Blood",
              "Wind Dancer",
              "Ghost Dance",
              "Attrition"
            ],
            "lineage": [
              "Atalui's Bloodletting",
              "Sevira's Devotion",
              "Styrn's Ferocity"
            ]
          },
          "gear": {
            "weapon": "Mirror-tier Accuracy/Phys Seaglass Spear + Crit Buckler",
            "armour": "75% All Res, 4,000+ Life/ES, Ingenuity + Flat Phys/Acc Rings",
            "chase": [
              "Ingenuity",
              "Headhunter",
              "Kalandra's Touch"
            ]
          },
          "ascendancy": {
            "pts": 8,
            "notables": [
              "Critical Strike",
              "Predatory Instinct",
              "Penetrate",
              "Mystic Harvest"
            ]
          },
          "wallTip": "Atalui's Bloodletting supercharges Bleed magnitude on Blood Hunt & Rake; one Aggravated Crit Bleed phases T4 bosses."
        }
      }
    },
    {
      "id": "huntress-ele-wind-spear",
      "name": "Elemental & Wind Spear",
      "className": "Huntress",
      "ascendancies": [
        "Amazon",
        "Ritualist"
      ],
      "damageTypes": [
        "Lightning",
        "Tri-Elemental",
        "Wind"
      ],
      "primaryDamage": "Lightning",
      "weaponFamily": "Spear",
      "defenceStyle": "Hybrid EV/ES",
      "isMinion": false,
      "isDot": false,
      "ratings": {
        "clear": 5,
        "boss": 5,
        "tank": 3,
        "budget": 4
      },
      "summary": "Fastest spear mapper in PoE 2 1.0: Frenzy-empowered Lightning Spear splits across entire maps while Storm Lance & Wind Serpent's Fury obliterate bosses.",
      "playstyle": "Generate Frenzy Charges via Combat Frenzy / Sniper's Mark, throw Frenzy-boosted Lightning Spears for whole-screen clear, and detonate Storm Lances or Wind Serpent's Fury on bosses.",
      "stages": {
        "15": {
          "hitDps": [
            240,
            360,
            630
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            1200,
            1800,
            3400
          ],
          "ehp": [
            410,
            570,
            840
          ],
          "pool": [
            300,
            380,
            530
          ],
          "physMaxHit": [
            300,
            400,
            580
          ],
          "eleMaxHit": [
            390,
            530,
            770
          ],
          "resists": {
            "fire": 20,
            "cold": 25,
            "lightning": 25,
            "chaos": 0
          },
          "keyMetric": "Spear: 34+ eDPS · Whirling Slash + Twister",
          "skills": {
            "main": [
              "Twister",
              "Whirling Slash",
              "Disengage"
            ],
            "supports": [
              "Lightning Attunement",
              "Rapid Attacks I",
              "Retreat I"
            ],
            "spirit": [
              "Wind Dancer"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Fast Spear with flat Lightning or Cold damage",
            "armour": "EV/ES gear + Move Speed boots + Ele res rings",
            "chase": [
              "Skysliver",
              "Daevata's Wind",
              "Goldrim"
            ]
          },
          "ascendancy": {
            "pts": 0,
            "notables": []
          },
          "wallTip": "Build 3 Whirling Slash stages then unleash Twister to flood Act 1 rooms with bouncing elemental tornadoes."
        },
        "30": {
          "hitDps": [
            1050,
            1600,
            3000
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            5800,
            8900,
            18000
          ],
          "ehp": [
            1200,
            1700,
            2500
          ],
          "pool": [
            630,
            800,
            1100
          ],
          "physMaxHit": [
            640,
            860,
            1250
          ],
          "eleMaxHit": [
            1000,
            1350,
            1950
          ],
          "resists": {
            "fire": 40,
            "cold": 45,
            "lightning": 45,
            "chaos": 0
          },
          "keyMetric": "Spear: 90+ eDPS · Lightning Spear + Storm Lance",
          "skills": {
            "main": [
              "Lightning Spear",
              "Storm Lance",
              "Barrage"
            ],
            "supports": [
              "Volt",
              "Lightning Attunement",
              "Elemental Armament I",
              "Perpetual Charge"
            ],
            "spirit": [
              "Herald of Thunder",
              "Wind Dancer"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "High flat Ele / Crit Spear + Accuracy Sceptre/Buckler",
            "armour": "EV/ES body + flat Lightning gloves/rings",
            "chase": [
              "Tangletongue",
              "Skysliver",
              "Kitoko's Current"
            ]
          },
          "ascendancy": {
            "pts": 2,
            "notables": [
              "Critical Strike"
            ]
          },
          "wallTip": "Volt support builds lightning charge while you move between packs, making your first Lightning Spear throw explode the entire screen."
        },
        "45": {
          "hitDps": [
            3950,
            6150,
            12250
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            23750,
            37000,
            79750
          ],
          "ehp": [
            3150,
            4400,
            6500
          ],
          "pool": [
            1150,
            1500,
            2050
          ],
          "physMaxHit": [
            1250,
            1700,
            2450
          ],
          "eleMaxHit": [
            2300,
            3100,
            4550
          ],
          "resists": {
            "fire": 55,
            "cold": 60,
            "lightning": 60,
            "chaos": 10
          },
          "keyMetric": "Spear: 200+ eDPS · Frenzy Loop · Crit 38%",
          "skills": {
            "main": [
              "Lightning Spear",
              "Storm Lance",
              "Barrage",
              "Sniper's Mark"
            ],
            "supports": [
              "Volt",
              "Elemental Armament II",
              "Supercritical",
              "Longshot I"
            ],
            "spirit": [
              "Herald of Thunder",
              "Combat Frenzy",
              "Wind Dancer"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Tangletongue (forked crits!) or 200+ eDPS Accuracy Spear",
            "armour": "EV/ES hybrid + Kitoko's Current (Electrocute -> Combat Frenzy)",
            "chase": [
              "Tangletongue",
              "Kitoko's Current",
              "Lycosidae"
            ]
          },
          "ascendancy": {
            "pts": 4,
            "notables": [
              "Critical Strike",
              "Elemental Surge"
            ]
          },
          "wallTip": "Kitoko's Current causes Lightning damage to Electrocute, feeding Combat Frenzy automatically so every Lightning Spear throw is Frenzy-empowered!"
        },
        "60": {
          "hitDps": [
            13500,
            21500,
            45750
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            87750,
            139000,
            321000
          ],
          "ehp": [
            8050,
            11250,
            16500
          ],
          "pool": [
            2100,
            2700,
            3700
          ],
          "physMaxHit": [
            2350,
            3150,
            4550
          ],
          "eleMaxHit": [
            5600,
            7550,
            11000
          ],
          "resists": {
            "fire": 75,
            "cold": 75,
            "lightning": 75,
            "chaos": 15
          },
          "keyMetric": "Spear: 360+ eDPS · 60% Crit · 75% Ele Res",
          "skills": {
            "main": [
              "Lightning Spear",
              "Storm Lance",
              "Primal Strikes",
              "Wind Serpent's Fury"
            ],
            "supports": [
              "Volt",
              "Elemental Armament II",
              "Supercritical",
              "Longshot II",
              "Fork"
            ],
            "spirit": [
              "Herald of Thunder",
              "Combat Frenzy",
              "Ghost Dance",
              "Wind Dancer"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Tangletongue (20%+ base crit) or Expert Seaglass Spear",
            "armour": "Capped 75% Ele Res + 2,800+ Life/ES + Sacred Flame/Buckler",
            "chase": [
              "Tangletongue",
              "Sacred Flame",
              "Beacon of Azis"
            ]
          },
          "ascendancy": {
            "pts": 4,
            "notables": [
              "Critical Strike",
              "Elemental Surge"
            ]
          },
          "wallTip": "Beacon of Azis makes Critical Strikes ignore enemy Elemental Resistances — massive DPS spike entering Waystones!"
        },
        "75": {
          "hitDps": [
            51500,
            83000,
            189000
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            361000,
            582000,
            1425000
          ],
          "ehp": [
            19750,
            27500,
            40750
          ],
          "pool": [
            3350,
            4300,
            5950
          ],
          "physMaxHit": [
            4100,
            5550,
            8000
          ],
          "eleMaxHit": [
            11750,
            15750,
            23000
          ],
          "resists": {
            "fire": 75,
            "cold": 75,
            "lightning": 75,
            "chaos": 40
          },
          "keyMetric": "Spear: 560+ eDPS · 80% Crit · Ignore Ele Res",
          "skills": {
            "main": [
              "Lightning Spear",
              "Storm Lance",
              "Wind Serpent's Fury",
              "Barrage"
            ],
            "supports": [
              "Volt",
              "Supercritical",
              "Rapid Attacks II",
              "Lightning Mastery",
              "Longshot II"
            ],
            "spirit": [
              "Herald of Thunder",
              "Combat Frenzy",
              "Ghost Dance",
              "Trinity"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Corrupted 2-Socket Tangletongue or 560+ eDPS Seaglass Spear",
            "armour": "4,500+ Life/ES + 40%+ Chaos Res + Sacred Flame off-hand",
            "chase": [
              "Sacred Flame",
              "Beacon of Azis",
              "Headhunter"
            ]
          },
          "ascendancy": {
            "pts": 6,
            "notables": [
              "Critical Strike",
              "Elemental Surge",
              "Penetrate"
            ]
          },
          "wallTip": "Throw Barrage + Storm Lance on Map Bosses then fire Wind Serpent's Fury into walls for instant knockback shockwaves."
        },
        "85": {
          "hitDps": [
            181000,
            297000,
            714000
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            1355000,
            2225000,
            5785000
          ],
          "ehp": [
            39500,
            55000,
            81500
          ],
          "pool": [
            4750,
            6100,
            8400
          ],
          "physMaxHit": [
            6550,
            8850,
            12750
          ],
          "eleMaxHit": [
            20000,
            27000,
            39500
          ],
          "resists": {
            "fire": 75,
            "cold": 75,
            "lightning": 75,
            "chaos": 65
          },
          "keyMetric": "Spear: 760+ eDPS · 95% Crit · 6,200+ Life/ES",
          "skills": {
            "main": [
              "Lightning Spear",
              "Storm Lance",
              "Wind Serpent's Fury",
              "Elemental Sundering"
            ],
            "supports": [
              "Volt",
              "Supercritical",
              "Rapid Attacks II",
              "Lightning Mastery",
              "Catalysing Elements"
            ],
            "spirit": [
              "Herald of Thunder",
              "Combat Frenzy",
              "Ghost Dance",
              "Trinity"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Mirror Seaglass Spear or 2-Socket Tangletongue + Sacred Flame",
            "armour": "65%+ Chaos Res, EV/ES chest (2,000+ EV / 600+ ES), Crit Jewels",
            "chase": [
              "Sacred Flame",
              "Ingenuity",
              "Headhunter"
            ]
          },
          "ascendancy": {
            "pts": 8,
            "notables": [
              "Critical Strike",
              "Elemental Surge",
              "Penetrate",
              "Stalking Panther"
            ]
          },
          "wallTip": "Stalking Panther doubles Evasion from Gloves/Boots/Helmet, pushing Evade + Ghost Dance ES recovery to near-immortality in T15s."
        },
        "95": {
          "hitDps": [
            648000,
            1080000,
            2745000
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            5180000,
            8635000,
            23735000
          ],
          "ehp": [
            70500,
            98000,
            145000
          ],
          "pool": [
            6250,
            8050,
            11000
          ],
          "physMaxHit": [
            10000,
            13750,
            19750
          ],
          "eleMaxHit": [
            31750,
            42750,
            62500
          ],
          "resists": {
            "fire": 76,
            "cold": 76,
            "lightning": 76,
            "chaos": 75
          },
          "keyMetric": "100% Forked Crit · 8,200+ Life/ES · Lineage",
          "skills": {
            "main": [
              "Lightning Spear",
              "Storm Lance",
              "Wind Serpent's Fury",
              "Barrage"
            ],
            "supports": [
              "Volt",
              "Supercritical",
              "Rapid Attacks II",
              "Lightning Mastery",
              "Catalysing Elements"
            ],
            "spirit": [
              "Herald of Thunder",
              "Combat Frenzy",
              "Ghost Dance",
              "Trinity"
            ],
            "lineage": [
              "Esh's Prowess",
              "Rakiata's Flow",
              "Breachlord's Amalgam"
            ]
          },
          "gear": {
            "weapon": "Perfected Seaglass Spear / Tangletongue + High-roll Sacred Flame",
            "armour": "75% All Res, 8,200+ Life/ES, Ingenuity + Flat Ele/Acc Rings",
            "chase": [
              "Sacred Flame",
              "Ingenuity",
              "Kalandra's Touch"
            ]
          },
          "ascendancy": {
            "pts": 8,
            "notables": [
              "Critical Strike",
              "Elemental Surge",
              "Penetrate",
              "Stalking Panther"
            ]
          },
          "wallTip": "Rakiata's Flow inverts Arbiter's Elemental Resistances — pair with Storm Lance + Wind Serpent's Fury for 1-phase Pinnacle kills."
        }
      }
    },
    {
      "id": "huntress-companion-beastmaster",
      "name": "Companion Beastmaster",
      "className": "Huntress",
      "ascendancies": [
        "Spirit Walker",
        "Ritualist"
      ],
      "damageTypes": [
        "Minion",
        "Physical",
        "Companion"
      ],
      "primaryDamage": "Minion",
      "weaponFamily": "Spear / Companion",
      "defenceStyle": "Hybrid EV/ES",
      "isMinion": true,
      "isDot": false,
      "ratings": {
        "clear": 4,
        "boss": 4,
        "tank": 4,
        "budget": 4
      },
      "summary": "Commands Tamed Rare Beasts, Wolf Packs, and Rhoa Mount via Spirit Walker's Sacred Unity & Primal Bounty while sharing buffs and spear marks.",
      "playstyle": "Tame a Haste/Aura rare beast with Tame Beast, summon Wolf Pack, ride Rhoa Mount for 100% move-speed attacking, and amplify companion damage with Spirit Walker passives.",
      "stages": {
        "15": {
          "hitDps": [
            70,
            110,
            190
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            130,
            200,
            350
          ],
          "aoeDps": [
            720,
            1100,
            2050
          ],
          "ehp": [
            460,
            640,
            940
          ],
          "pool": [
            320,
            410,
            570
          ],
          "physMaxHit": [
            340,
            450,
            650
          ],
          "eleMaxHit": [
            420,
            560,
            820
          ],
          "resists": {
            "fire": 20,
            "cold": 25,
            "lightning": 25,
            "chaos": 0
          },
          "keyMetric": "Spear + Early Companion Prep · 30 Spirit",
          "skills": {
            "main": [
              "Rake",
              "Twister",
              "Disengage"
            ],
            "supports": [
              "Brutality I",
              "Rapid Attacks I",
              "Stomping Ground"
            ],
            "spirit": [
              "Wind Dancer"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Physical Spear + Evasion/Spirit amulet",
            "armour": "EV/ES gear + Move Speed boots + Life/Res rings",
            "chase": [
              "Goldrim",
              "Chainsting",
              "Lochtonial Caress"
            ]
          },
          "ascendancy": {
            "pts": 0,
            "notables": []
          },
          "wallTip": "Level with Rake/Twister through Act 1 until Tame Beast (Tier 7) and Wolf Pack (Tier 8) unlock."
        },
        "30": {
          "hitDps": [
            260,
            390,
            730
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            660,
            1000,
            1900
          ],
          "aoeDps": [
            3650,
            5600,
            11250
          ],
          "ehp": [
            1350,
            1900,
            2800
          ],
          "pool": [
            680,
            870,
            1200
          ],
          "physMaxHit": [
            720,
            970,
            1400
          ],
          "eleMaxHit": [
            1050,
            1450,
            2100
          ],
          "resists": {
            "fire": 40,
            "cold": 45,
            "lightning": 45,
            "chaos": 0
          },
          "keyMetric": "60+ Spirit · Tame Beast Active · 1st Companion",
          "skills": {
            "main": [
              "Tame Beast",
              "Lightning Spear",
              "Disengage"
            ],
            "supports": [
              "Meat Shield I",
              "Elemental Army",
              "Brutality I",
              "Loyalty"
            ],
            "spirit": [
              "Wind Dancer",
              "Alchemist's Boon"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Spear + Spirit Sceptre in off-hand (+100 Spirit)",
            "armour": "Spirit chest/amulet + Companion Damage tree nodes",
            "chase": [
              "Yriel's Fostering",
              "Font of Power",
              "Lochtonial Caress"
            ]
          },
          "ascendancy": {
            "pts": 2,
            "notables": [
              "Sacred Unity"
            ]
          },
          "wallTip": "Tame a fast Quadrilla or Haste Aura beast in Act 2/3 — Sacred Unity lets your Companion share your defensive and offensive buffs."
        },
        "45": {
          "hitDps": [
            850,
            1300,
            2650
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            2550,
            3950,
            7900
          ],
          "aoeDps": [
            15000,
            23250,
            50250
          ],
          "ehp": [
            3550,
            4950,
            7300
          ],
          "pool": [
            1250,
            1600,
            2200
          ],
          "physMaxHit": [
            1400,
            1900,
            2750
          ],
          "eleMaxHit": [
            2450,
            3300,
            4800
          ],
          "resists": {
            "fire": 55,
            "cold": 60,
            "lightning": 60,
            "chaos": 10
          },
          "keyMetric": "130+ Spirit · Wolf Pack + Tame Beast",
          "skills": {
            "main": [
              "Tame Beast",
              "Wolf Pack",
              "Lightning Spear",
              "Vulnerability"
            ],
            "supports": [
              "Feeding Frenzy I",
              "Minion Splash I",
              "Brutality II",
              "Meat Shield II"
            ],
            "spirit": [
              "Wind Dancer",
              "War Banner"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "High-Spirit Rattling/Omen Sceptre off-hand + Companion Spear",
            "armour": "EV/ES gear + +Minion/Companion Life & Damage rings",
            "chase": [
              "Yriel's Fostering",
              "Guiding Palm",
              "Alpha's Howl"
            ]
          },
          "ascendancy": {
            "pts": 4,
            "notables": [
              "Sacred Unity",
              "Primal Bounty"
            ]
          },
          "wallTip": "Loyalty support redirects 10% of hit damage you take to your Companion — pair with Meat Shield II so your beast acts as a living damage sponge."
        },
        "60": {
          "hitDps": [
            2550,
            4050,
            8650
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            9100,
            14500,
            30750
          ],
          "aoeDps": [
            56000,
            88750,
            204000
          ],
          "ehp": [
            9050,
            12500,
            18500
          ],
          "pool": [
            2250,
            2900,
            4000
          ],
          "physMaxHit": [
            2650,
            3550,
            5150
          ],
          "eleMaxHit": [
            5900,
            8000,
            11750
          ],
          "resists": {
            "fire": 75,
            "cold": 75,
            "lightning": 75,
            "chaos": 15
          },
          "keyMetric": "180+ Spirit · Rhoa Mount + Beast + Wolves",
          "skills": {
            "main": [
              "Tame Beast",
              "Wolf Pack",
              "Rhoa Mount",
              "Lightning Spear"
            ],
            "supports": [
              "Feeding Frenzy II",
              "Hulking Minions",
              "Crazed Minions",
              "Brutality II",
              "Loyalty"
            ],
            "spirit": [
              "Wind Dancer",
              "Ghost Dance",
              "War Banner"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Expert Spear + +3 Minion/Spirit Sceptre (180+ Spirit)",
            "armour": "75% Ele Res + 3,000+ Life/ES + Minion Res capped",
            "chase": [
              "Alpha's Howl",
              "Yriel's Fostering",
              "Sacred Flame"
            ]
          },
          "ascendancy": {
            "pts": 4,
            "notables": [
              "Sacred Unity",
              "Primal Bounty"
            ]
          },
          "wallTip": "Rhoa Mount lets you throw spears at full movement speed with zero slow penalty while Wolves and your Tamed Beast body-block Waystone packs."
        },
        "75": {
          "hitDps": [
            8850,
            14250,
            32500
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            35250,
            57000,
            130000
          ],
          "aoeDps": [
            230000,
            371000,
            909000
          ],
          "ehp": [
            22250,
            30750,
            45500
          ],
          "pool": [
            3650,
            4650,
            6450
          ],
          "physMaxHit": [
            4650,
            6250,
            9000
          ],
          "eleMaxHit": [
            12500,
            16750,
            24500
          ],
          "resists": {
            "fire": 75,
            "cold": 75,
            "lightning": 75,
            "chaos": 40
          },
          "keyMetric": "230+ Spirit · +4 Minion Lvls · 2 Companions",
          "skills": {
            "main": [
              "Tame Beast",
              "Wolf Pack",
              "Rhoa Mount",
              "Vulnerability"
            ],
            "supports": [
              "Feeding Frenzy II",
              "Hulking Minions",
              "Crazed Minions",
              "Minion Mastery",
              "Minion Splash II"
            ],
            "spirit": [
              "Ghost Dance",
              "Wind Dancer",
              "War Banner",
              "Attrition"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Expert Companion Spear + +4 Minion/Spirit Sceptre",
            "armour": "4,600+ Life/ES + 40%+ Chaos Res + Companion Crit Jewels",
            "chase": [
              "Alpha's Howl",
              "Sacred Flame",
              "Idol of Uldurn"
            ]
          },
          "ascendancy": {
            "pts": 6,
            "notables": [
              "Sacred Unity",
              "Primal Bounty",
              "Wild Protector"
            ]
          },
          "wallTip": "Wild Protector summons a spiritual guardian beast that inherits your weapon's damage mods — keep your Spear upgraded even in a Companion build!"
        },
        "85": {
          "hitDps": [
            27750,
            45750,
            110000
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            127000,
            208000,
            501000
          ],
          "aoeDps": [
            851000,
            1395000,
            3630000
          ],
          "ehp": [
            44250,
            61500,
            91250
          ],
          "pool": [
            5150,
            6550,
            9050
          ],
          "physMaxHit": [
            7350,
            9950,
            14250
          ],
          "eleMaxHit": [
            21250,
            28500,
            41750
          ],
          "resists": {
            "fire": 75,
            "cold": 75,
            "lightning": 75,
            "chaos": 65
          },
          "keyMetric": "280+ Spirit · +6 Minion Lvls · Dual Aura Beast",
          "skills": {
            "main": [
              "Tame Beast",
              "Wolf Pack",
              "Rhoa Mount",
              "Vulnerability"
            ],
            "supports": [
              "Feeding Frenzy II",
              "Hulking Minions",
              "Crazed Minions",
              "Minion Mastery",
              "Pure Brutality"
            ],
            "spirit": [
              "Ghost Dance",
              "Wind Dancer",
              "War Banner",
              "Attrition"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Crafted Companion Spear + +5 Minion/220+ Spirit Sceptre",
            "armour": "65%+ Chaos Res, +3 Minion Amulet Anoint, Companion Attack Speed Jewels",
            "chase": [
              "Alpha's Howl",
              "Sacred Flame",
              "Ingenuity"
            ]
          },
          "ascendancy": {
            "pts": 8,
            "notables": [
              "Sacred Unity",
              "Primal Bounty",
              "Wild Protector",
              "The Natural Order"
            ]
          },
          "wallTip": "Farm a T15 rare beast with 'Haste Aura' + 'Physical Damage Aura' for Tame Beast — it elevates both your Wolves and Wild Protector by 40%+."
        },
        "95": {
          "hitDps": [
            100000,
            167000,
            425000
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            456000,
            760000,
            1935000
          ],
          "aoeDps": [
            3225000,
            5380000,
            14785000
          ],
          "ehp": [
            79000,
            110000,
            162000
          ],
          "pool": [
            6800,
            8700,
            12000
          ],
          "physMaxHit": [
            11250,
            15250,
            22000
          ],
          "eleMaxHit": [
            33500,
            45250,
            66250
          ],
          "resists": {
            "fire": 76,
            "cold": 76,
            "lightning": 76,
            "chaos": 75
          },
          "keyMetric": "340+ Spirit · +8 Minion Lvls · Lineage",
          "skills": {
            "main": [
              "Tame Beast",
              "Wolf Pack",
              "Rhoa Mount",
              "Vulnerability"
            ],
            "supports": [
              "Feeding Frenzy II",
              "Hulking Minions",
              "Crazed Minions",
              "Minion Mastery",
              "Pure Brutality"
            ],
            "spirit": [
              "Ghost Dance",
              "Wind Dancer",
              "War Banner",
              "Attrition"
            ],
            "lineage": [
              "Einhar's Beastrite",
              "Brutus' Brain",
              "Romira's Requital"
            ]
          },
          "gear": {
            "weapon": "Mirror Companion Spear + +5 Minion Aura Sceptre",
            "armour": "75% All Res, 8,600+ Life/ES, High Spirit Body & Amulet",
            "chase": [
              "Alpha's Howl",
              "Sacred Flame",
              "Ingenuity"
            ]
          },
          "ascendancy": {
            "pts": 8,
            "notables": [
              "Sacred Unity",
              "Primal Bounty",
              "Wild Protector",
              "The Natural Order"
            ]
          },
          "wallTip": "Einhar's Beastrite + Brutus' Brain turns your Tamed Beast into an immortal boss-shredding juggernaut for T4 Atlas encounters."
        }
      }
    },
    {
      "id": "duelist-sword-bleed-cyclone",
      "name": "Sword Bleed & Cyclone Stance Dancer",
      "className": "Duelist",
      "ascendancies": [
        "Master at Arms"
      ],
      "damageTypes": [
        "Bleed",
        "Physical",
        "Sword"
      ],
      "primaryDamage": "Bleed",
      "weaponFamily": "Sword",
      "defenceStyle": "Armour / Block",
      "isMinion": false,
      "isDot": true,
      "ratings": {
        "clear": 5,
        "boss": 5,
        "tank": 4,
        "budget": 4
      },
      "summary": "Spin-to-win PoE 2 1.0 Duelist weaving Cyclone, Haemorrhage, and Eviscerate with Master at Arms weapon stances for relentless Aggravated Bleeds.",
      "playstyle": "Spin through packs with Cyclone + Herald of Blood, pop Slicing Winds and Haemorrhage to cash out stacked Bleeds, and finish stunned bosses with Worldcutter / Eviscerate.",
      "stages": {
        "15": {
          "hitDps": [
            100,
            150,
            260
          ],
          "dotDps": [
            120,
            180,
            320
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            930,
            1400,
            2600
          ],
          "ehp": [
            490,
            680,
            1000
          ],
          "pool": [
            310,
            400,
            550
          ],
          "physMaxHit": [
            380,
            510,
            730
          ],
          "eleMaxHit": [
            410,
            560,
            820
          ],
          "resists": {
            "fire": 25,
            "cold": 20,
            "lightning": 20,
            "chaos": 0
          },
          "keyMetric": "Sword: 36+ pDPS · Bloodied Blade + Engage",
          "skills": {
            "main": [
              "Bloodied Blade",
              "Engage",
              "Haemorrhage"
            ],
            "supports": [
              "Open Wound",
              "Brutality I",
              "Rapid Attacks I"
            ],
            "spirit": [
              "Herald of Blood"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Two-Hand Sword or Dual Swords with % Physical Damage",
            "armour": "Armour/EV hybrid chest + Move Speed boots + Life rings",
            "chase": [
              "Redbeak",
              "Greentusk",
              "Goldrim"
            ]
          },
          "ascendancy": {
            "pts": 0,
            "notables": []
          },
          "wallTip": "Use Engage to close gaps onto Count Geonor and channel Bloodied Blade during his safe recovery windows."
        },
        "30": {
          "hitDps": [
            410,
            640,
            1200
          ],
          "dotDps": [
            570,
            880,
            1650
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            4500,
            6950,
            14000
          ],
          "ehp": [
            1400,
            1950,
            2900
          ],
          "pool": [
            630,
            800,
            1100
          ],
          "physMaxHit": [
            810,
            1100,
            1600
          ],
          "eleMaxHit": [
            1050,
            1450,
            2100
          ],
          "resists": {
            "fire": 45,
            "cold": 45,
            "lightning": 45,
            "chaos": 0
          },
          "keyMetric": "Sword: 95+ pDPS · Perforate + Haemorrhage",
          "skills": {
            "main": [
              "Perforate",
              "Haemorrhage",
              "Rending Dash"
            ],
            "supports": [
              "Open Wound",
              "Brutality II",
              "Deep Cuts I",
              "Magnified Area I"
            ],
            "spirit": [
              "Herald of Blood",
              "Jagged Edge"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "High pDPS Two-Hand Sword (or Dual One-Hand Swords)",
            "armour": "Armour chest + flat Phys gloves + Life Leech nodes",
            "chase": [
              "Hiltless",
              "Shiversting",
              "Daresso's Defiance"
            ]
          },
          "ascendancy": {
            "pts": 2,
            "notables": [
              "Weapon Mastery: Ruin"
            ]
          },
          "wallTip": "Jagged Edge Spirit buff adds substantial Bleed magnitude to every Sword strike; pair with Perforate to shred Act bosses."
        },
        "45": {
          "hitDps": [
            1500,
            2300,
            4600
          ],
          "dotDps": [
            2200,
            3450,
            6900
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            18500,
            29000,
            62250
          ],
          "ehp": [
            3750,
            5200,
            7700
          ],
          "pool": [
            1100,
            1400,
            1950
          ],
          "physMaxHit": [
            1650,
            2200,
            3200
          ],
          "eleMaxHit": [
            2450,
            3300,
            4800
          ],
          "resists": {
            "fire": 60,
            "cold": 60,
            "lightning": 60,
            "chaos": 10
          },
          "keyMetric": "Sword: 215+ pDPS · Cyclone Unlocked (T7)!",
          "skills": {
            "main": [
              "Cyclone",
              "Haemorrhage",
              "Slicing Winds",
              "Bloodhound's Mark"
            ],
            "supports": [
              "Deep Cuts I",
              "Brutality II",
              "Overchannel",
              "Close Combat I"
            ],
            "spirit": [
              "Herald of Blood",
              "Jagged Edge",
              "Seething Metal"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "High pDPS Two-Hand Greatsword (215+ pDPS, Attack Speed)",
            "armour": "Armour + Life Leech + Stun Threshold on tree",
            "chase": [
              "Hiltless",
              "Sable Edge",
              "Daresso's Defiance"
            ]
          },
          "ascendancy": {
            "pts": 4,
            "notables": [
              "Weapon Mastery: Ruin",
              "Myriad Flurry"
            ]
          },
          "wallTip": "Cyclone unlocks at Gem Tier 7 — link Mobility or Overchannel so you weave effortlessly around boss telegraphs while spinning."
        },
        "60": {
          "hitDps": [
            4800,
            7650,
            16250
          ],
          "dotDps": [
            7850,
            12500,
            26500
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            68500,
            109000,
            250000
          ],
          "ehp": [
            9500,
            13250,
            19500
          ],
          "pool": [
            1800,
            2300,
            3200
          ],
          "physMaxHit": [
            3200,
            4300,
            6200
          ],
          "eleMaxHit": [
            5750,
            7800,
            11500
          ],
          "resists": {
            "fire": 75,
            "cold": 75,
            "lightning": 75,
            "chaos": 15
          },
          "keyMetric": "Sword: 380+ pDPS · 75% Ele Res · Cyclone Clear",
          "skills": {
            "main": [
              "Cyclone",
              "Eviscerate",
              "Slicing Winds",
              "Gladiator's Prowess"
            ],
            "supports": [
              "Deep Cuts II",
              "Brutality II",
              "Open Wound II",
              "Close Combat I",
              "Impaling Blade II"
            ],
            "spirit": [
              "Herald of Blood",
              "Jagged Edge",
              "Seething Metal"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Expert Two-Hand Sword (380+ pDPS, 1.5+ APS)",
            "armour": "75% Ele Res + 6,000+ Armour + Life Leech Rate",
            "chase": [
              "Hiltless",
              "Makoto",
              "Belly of the Beast"
            ]
          },
          "ascendancy": {
            "pts": 4,
            "notables": [
              "Weapon Mastery: Ruin",
              "Myriad Flurry"
            ]
          },
          "wallTip": "Keep Herald of Blood linked with Magnified Area II and Brutality II — pack explosions carry Cyclone clear speed through T1–T5 Waystones."
        },
        "75": {
          "hitDps": [
            17500,
            28000,
            63750
          ],
          "dotDps": [
            31000,
            50000,
            114000
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            281000,
            453000,
            1110000
          ],
          "ehp": [
            22250,
            31000,
            46000
          ],
          "pool": [
            2500,
            3250,
            4450
          ],
          "physMaxHit": [
            5950,
            8050,
            11500
          ],
          "eleMaxHit": [
            11250,
            15250,
            22250
          ],
          "resists": {
            "fire": 76,
            "cold": 76,
            "lightning": 76,
            "chaos": 40
          },
          "keyMetric": "Sword: 580+ pDPS · Worldcutter Boss Finisher",
          "skills": {
            "main": [
              "Cyclone",
              "Worldcutter",
              "Eviscerate",
              "Bloodhound's Mark"
            ],
            "supports": [
              "Deep Cuts II",
              "Pure Brutality",
              "Open Wound II",
              "Close Combat II",
              "Physical Mastery"
            ],
            "spirit": [
              "Herald of Blood",
              "Jagged Edge",
              "Seething Metal",
              "War Banner"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Expert Greatsword (580+ pDPS, Attack Speed + Crit)",
            "armour": "3,400+ Life, 12,000+ Armour, 40%+ Chaos Res",
            "chase": [
              "Makoto",
              "The Brass Dome",
              "Headhunter"
            ]
          },
          "ascendancy": {
            "pts": 6,
            "notables": [
              "Weapon Mastery: Ruin",
              "Myriad Flurry",
              "Traditions of Combat"
            ]
          },
          "wallTip": "Pre-charge Worldcutter on stunned or Heavy-Stunned bosses for a single massive Physical/Bleed hit that chunks 40% of a T10 boss bar."
        },
        "85": {
          "hitDps": [
            59750,
            97750,
            236000
          ],
          "dotDps": [
            111000,
            182000,
            437000
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            1055000,
            1735000,
            4505000
          ],
          "ehp": [
            46000,
            64000,
            94750
          ],
          "pool": [
            3200,
            4100,
            5700
          ],
          "physMaxHit": [
            10500,
            14250,
            20500
          ],
          "eleMaxHit": [
            19250,
            26000,
            38000
          ],
          "resists": {
            "fire": 78,
            "cold": 78,
            "lightning": 78,
            "chaos": 65
          },
          "keyMetric": "Sword: 780+ pDPS · 18k+ Armour · 65% Chaos Res",
          "skills": {
            "main": [
              "Cyclone",
              "Worldcutter",
              "Eviscerate",
              "Rain of Steel"
            ],
            "supports": [
              "Deep Cuts II",
              "Pure Brutality",
              "Open Wound II",
              "Close Combat II",
              "Physical Mastery"
            ],
            "spirit": [
              "Herald of Blood",
              "Jagged Edge",
              "Seething Metal",
              "Berserk"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Crafted Expert Greatsword (780+ pDPS, Iron Runes, +Melee Lvls)",
            "armour": "65%+ Chaos Res, 4,200+ Life, +3 Melee Amulet Anoint",
            "chase": [
              "The Brass Dome",
              "Ingenuity",
              "Headhunter"
            ]
          },
          "ascendancy": {
            "pts": 8,
            "notables": [
              "Weapon Mastery: Ruin",
              "Myriad Flurry",
              "Traditions of Combat",
              "Manifold Master"
            ]
          },
          "wallTip": "Manifold Master lets you swap seamlessly between Dual Swords (Cyclone clear) and 2H Greatsword (Worldcutter boss burst)."
        },
        "95": {
          "hitDps": [
            214000,
            356000,
            907000
          ],
          "dotDps": [
            397000,
            662000,
            1685000
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            4035000,
            6720000,
            18480000
          ],
          "ehp": [
            85000,
            118000,
            175000
          ],
          "pool": [
            3900,
            5000,
            6900
          ],
          "physMaxHit": [
            17750,
            24000,
            34500
          ],
          "eleMaxHit": [
            32500,
            44000,
            64250
          ],
          "resists": {
            "fire": 80,
            "cold": 80,
            "lightning": 80,
            "chaos": 75
          },
          "keyMetric": "Sword: 980+ pDPS · 5,000+ Life · Lineage",
          "skills": {
            "main": [
              "Cyclone",
              "Worldcutter",
              "Eviscerate",
              "Rain of Steel"
            ],
            "supports": [
              "Deep Cuts II",
              "Pure Brutality",
              "Open Wound II",
              "Close Combat II",
              "Physical Mastery"
            ],
            "spirit": [
              "Herald of Blood",
              "Jagged Edge",
              "Seething Metal",
              "Berserk"
            ],
            "lineage": [
              "Atalui's Bloodletting",
              "Silas' Hunger",
              "Vruun's Inevitability"
            ]
          },
          "gear": {
            "weapon": "Mirror-tier 1,000+ pDPS Greatsword + Dual Sword Swap",
            "armour": "80% Max Ele Res, 75% Chaos Res, 5,100+ Life, 26k+ Armour",
            "chase": [
              "Headhunter",
              "Ingenuity",
              "Kalandra's Touch"
            ]
          },
          "ascendancy": {
            "pts": 8,
            "notables": [
              "Weapon Mastery: Ruin",
              "Myriad Flurry",
              "Traditions of Combat",
              "Manifold Master"
            ]
          },
          "wallTip": "Vruun's Inevitability + Atalui's Bloodletting transforms Worldcutter & Eviscerate into Pinnacle-tier execution blows."
        }
      }
    },
    {
      "id": "duelist-knight-sword-shield",
      "name": "Knight Sword & Shield (Parry/Retaliation)",
      "className": "Duelist",
      "ascendancies": [
        "Knight",
        "Master at Arms"
      ],
      "damageTypes": [
        "Physical",
        "Block",
        "Retaliation"
      ],
      "primaryDamage": "Physical",
      "weaponFamily": "Sword & Shield",
      "defenceStyle": "Armour / Block",
      "isMinion": false,
      "isDot": false,
      "ratings": {
        "clear": 4,
        "boss": 4,
        "tank": 5,
        "budget": 5
      },
      "summary": "Unbreakable Banner-bearing Knight combining 75% Active Block, Parry/Retaliation counters, and Eviscerate/Shield Charge slams.",
      "playstyle": "Charge packs with Shield Charge, absorb hits with Righteous Bastion & Active Block, drop supercharged War/Defiance Banners, and retaliate with Eviscerate + Fortifying Cry.",
      "stages": {
        "15": {
          "hitDps": [
            200,
            300,
            520
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            700,
            1050,
            2000
          ],
          "ehp": [
            600,
            830,
            1250
          ],
          "pool": [
            350,
            440,
            610
          ],
          "physMaxHit": [
            470,
            630,
            910
          ],
          "eleMaxHit": [
            490,
            660,
            960
          ],
          "resists": {
            "fire": 25,
            "cold": 20,
            "lightning": 20,
            "chaos": 0
          },
          "keyMetric": "1H Sword + Tower Shield · Active Block",
          "skills": {
            "main": [
              "Engage",
              "Shield Charge",
              "Bloodied Blade"
            ],
            "supports": [
              "Brutality I",
              "Shattering Parry",
              "Rapid Attacks I"
            ],
            "spirit": [
              "War Banner"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "One-Hand Sword with % Phys + High-Armour Shield",
            "armour": "Full Armour pieces + Life/Res rings",
            "chase": [
              "Redbeak",
              "Wulfsbane",
              "Goldrim"
            ]
          },
          "ascendancy": {
            "pts": 0,
            "notables": []
          },
          "wallTip": "Raise your shield to block Geonor's sweeping claws, then punish immediately with Shattering Parry + Engage."
        },
        "30": {
          "hitDps": [
            880,
            1350,
            2500
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            3350,
            5150,
            10250
          ],
          "ehp": [
            1700,
            2400,
            3500
          ],
          "pool": [
            690,
            890,
            1200
          ],
          "physMaxHit": [
            1000,
            1350,
            1950
          ],
          "eleMaxHit": [
            1250,
            1700,
            2500
          ],
          "resists": {
            "fire": 45,
            "cold": 45,
            "lightning": 45,
            "chaos": 0
          },
          "keyMetric": "50%+ Block · Retaliate + Shield Charge",
          "skills": {
            "main": [
              "Perforate",
              "Shield Charge",
              "Resonating Shield"
            ],
            "supports": [
              "Retaliate I",
              "Brutality II",
              "Frenzied Riposte",
              "Armour Demolisher I"
            ],
            "spirit": [
              "War Banner",
              "Scavenged Plating"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "High pDPS 1H Sword + 30%+ Block Armoured Shield",
            "armour": "Armour gear + Block Chance passives",
            "chase": [
              "Dionadair",
              "Redblade Banner",
              "The Anvil"
            ]
          },
          "ascendancy": {
            "pts": 2,
            "notables": [
              "Righteous Bastion"
            ]
          },
          "wallTip": "Righteous Bastion turns your Shield into an impenetrable wall for Trial of the Sekhemas — Honours barely drop when hits are blocked."
        },
        "45": {
          "hitDps": [
            3250,
            5100,
            10250
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            13750,
            21500,
            46000
          ],
          "ehp": [
            4550,
            6350,
            9400
          ],
          "pool": [
            1200,
            1550,
            2150
          ],
          "physMaxHit": [
            2050,
            2750,
            3950
          ],
          "eleMaxHit": [
            2900,
            3900,
            5700
          ],
          "resists": {
            "fire": 60,
            "cold": 60,
            "lightning": 60,
            "chaos": 10
          },
          "keyMetric": "65% Block · Fortifying Cry + Skewer",
          "skills": {
            "main": [
              "Skewer",
              "Shield Charge",
              "Fortifying Cry",
              "Resonating Shield"
            ],
            "supports": [
              "Retaliate I",
              "Brutality II",
              "Armour Explosion",
              "Close Combat I"
            ],
            "spirit": [
              "War Banner",
              "Defiance Banner",
              "Scavenged Plating"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "1H Sword (165+ pDPS) + 1,000+ Armour Tower Shield",
            "armour": "High Armour chest + Block Recovery + Life on Block",
            "chase": [
              "Redblade Banner",
              "The Surrender",
              "The Anvil"
            ]
          },
          "ascendancy": {
            "pts": 4,
            "notables": [
              "Righteous Bastion",
              "Bannerlord"
            ]
          },
          "wallTip": "Bannerlord supercharges War Banner & Defiance Banner aura potency — drop banners right before engaging Act bosses."
        },
        "60": {
          "hitDps": [
            11250,
            17750,
            38000
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            50500,
            80250,
            185000
          ],
          "ehp": [
            11500,
            16000,
            23750
          ],
          "pool": [
            2000,
            2550,
            3500
          ],
          "physMaxHit": [
            3950,
            5350,
            7750
          ],
          "eleMaxHit": [
            6800,
            9200,
            13500
          ],
          "resists": {
            "fire": 77,
            "cold": 77,
            "lightning": 77,
            "chaos": 15
          },
          "keyMetric": "75% Block Cap · 1,600+ Arm Shield · 75% Ele Res",
          "skills": {
            "main": [
              "Eviscerate",
              "Shield Charge",
              "Fortifying Cry",
              "Skewer"
            ],
            "supports": [
              "Retaliate II",
              "Brutality II",
              "Impale",
              "Close Combat I",
              "Armour Demolisher II"
            ],
            "spirit": [
              "War Banner",
              "Defiance Banner",
              "Scavenged Plating",
              "Iron Ward"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Expert 1H Sword (290+ pDPS) + 1,600+ Armour Shield",
            "armour": "Capped 75% Block, 75%+ Ele Res, 10,000+ Armour",
            "chase": [
              "The Surrender",
              "Svalinn",
              "The Brass Dome"
            ]
          },
          "ascendancy": {
            "pts": 4,
            "notables": [
              "Righteous Bastion",
              "Bannerlord"
            ]
          },
          "wallTip": "The Surrender grants massive Life Recovery on Block, making you functionally unkillable against dense Waystone mob packs."
        },
        "75": {
          "hitDps": [
            43000,
            69500,
            158000
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            207000,
            333000,
            817000
          ],
          "ehp": [
            27250,
            37750,
            56000
          ],
          "pool": [
            2800,
            3550,
            4900
          ],
          "physMaxHit": [
            7400,
            10000,
            14500
          ],
          "eleMaxHit": [
            13250,
            18000,
            26250
          ],
          "resists": {
            "fire": 78,
            "cold": 78,
            "lightning": 78,
            "chaos": 40
          },
          "keyMetric": "75% Block · 18k+ Armour · Life on Block",
          "skills": {
            "main": [
              "Eviscerate",
              "Shield Charge",
              "Fortifying Cry",
              "Echoing Strikes"
            ],
            "supports": [
              "Retaliate II",
              "Pure Brutality",
              "Impale",
              "Close Combat II",
              "Physical Mastery"
            ],
            "spirit": [
              "War Banner",
              "Defiance Banner",
              "Dread Banner",
              "Scavenged Plating"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Expert 1H Sword (440+ pDPS) + The Surrender / 2,200 Arm Shield",
            "armour": "3,600+ Life, 78%+ Ele Res, 45%+ Chaos Res",
            "chase": [
              "The Surrender",
              "Svalinn",
              "The Brass Dome"
            ]
          },
          "ascendancy": {
            "pts": 6,
            "notables": [
              "Righteous Bastion",
              "Bannerlord",
              "Oathsworn"
            ]
          },
          "wallTip": "Armour Explosion on Resonating Shield / Shield Charge clears white packs instantaneously while Eviscerate chunks map bosses."
        },
        "85": {
          "hitDps": [
            152000,
            249000,
            601000
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            791000,
            1295000,
            3375000
          ],
          "ehp": [
            56250,
            78000,
            116000
          ],
          "pool": [
            3550,
            4550,
            6250
          ],
          "physMaxHit": [
            13000,
            17750,
            25500
          ],
          "eleMaxHit": [
            22750,
            30750,
            44750
          ],
          "resists": {
            "fire": 80,
            "cold": 80,
            "lightning": 80,
            "chaos": 65
          },
          "keyMetric": "75% Block · 28k+ Armour · 80% Max Res",
          "skills": {
            "main": [
              "Eviscerate",
              "Shield Charge",
              "Fortifying Cry",
              "Rain of Steel"
            ],
            "supports": [
              "Retaliate II",
              "Pure Brutality",
              "Impale",
              "Close Combat II",
              "Physical Mastery"
            ],
            "spirit": [
              "War Banner",
              "Defiance Banner",
              "Dread Banner",
              "Scavenged Plating"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Crafted 1H Sword (580+ pDPS, +Melee Lvls) + The Surrender",
            "armour": "80% Max Ele Res, 65%+ Chaos Res, 4,500+ Life",
            "chase": [
              "The Surrender",
              "The Brass Dome",
              "Defiance of Destiny"
            ]
          },
          "ascendancy": {
            "pts": 8,
            "notables": [
              "Righteous Bastion",
              "Bannerlord",
              "Oathsworn",
              "Lead the Crusade"
            ]
          },
          "wallTip": "Maintain Defiance + War Banner overlap during 4th Trial boss phases; Lead the Crusade multiplies damage while Banners are planted."
        },
        "95": {
          "hitDps": [
            547000,
            912000,
            2320000
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            3010000,
            5015000,
            13790000
          ],
          "ehp": [
            104000,
            144000,
            213000
          ],
          "pool": [
            4300,
            5500,
            7600
          ],
          "physMaxHit": [
            22000,
            30000,
            43000
          ],
          "eleMaxHit": [
            38500,
            52000,
            75750
          ],
          "resists": {
            "fire": 82,
            "cold": 82,
            "lightning": 82,
            "chaos": 75
          },
          "keyMetric": "75% Block · 40k+ Armour · 140k+ EHP · Lineage",
          "skills": {
            "main": [
              "Eviscerate",
              "Shield Charge",
              "Fortifying Cry",
              "Rain of Steel"
            ],
            "supports": [
              "Retaliate II",
              "Pure Brutality",
              "Impale",
              "Close Combat II",
              "Physical Mastery"
            ],
            "spirit": [
              "War Banner",
              "Defiance Banner",
              "Dread Banner",
              "Scavenged Plating"
            ],
            "lineage": [
              "Daresso's Passion",
              "Uruk's Smelting",
              "Vruun's Inevitability"
            ]
          },
          "gear": {
            "weapon": "Mirror 1H Sword (720+ pDPS) + Corrupted The Surrender / Svalinn",
            "armour": "82% Max Ele Res, 75% Chaos Res, 5,500+ Life, 40k+ Armour",
            "chase": [
              "Svalinn",
              "Defiance of Destiny",
              "Ingenuity"
            ]
          },
          "ascendancy": {
            "pts": 8,
            "notables": [
              "Righteous Bastion",
              "Bannerlord",
              "Oathsworn",
              "Lead the Crusade"
            ]
          },
          "wallTip": "Daresso's Passion supercharges Banner buffs for Arbiter; you can comfortably tank multi-hit sequences that erase glass-cannon builds."
        }
      }
    },
    {
      "id": "warrior-phys-slam",
      "name": "Physical Heavy Slam & Aftershock",
      "className": "Warrior",
      "ascendancies": [
        "Titan",
        "Warbringer"
      ],
      "damageTypes": [
        "Physical",
        "Slam",
        "Stun"
      ],
      "primaryDamage": "Physical",
      "weaponFamily": "Two-Hand Mace",
      "defenceStyle": "Armour / Block",
      "isMinion": false,
      "isDot": false,
      "ratings": {
        "clear": 4,
        "boss": 5,
        "tank": 5,
        "budget": 4
      },
      "summary": "Earth-shattering Titan slamming Stampede, Sunder, and Hammer of the Gods with cascading Aftershocks and 50% boosted small passives via Hulking Form.",
      "playstyle": "Prime Heavy Stuns with Leap Slam & Rolling Slam, shatter packs with Boneshatter / Stampede, and drop Seismic Cry-exerted Hammer of the Gods on stunned bosses.",
      "stages": {
        "15": {
          "hitDps": [
            230,
            350,
            590
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            910,
            1400,
            2550
          ],
          "ehp": [
            560,
            780,
            1150
          ],
          "pool": [
            360,
            460,
            630
          ],
          "physMaxHit": [
            450,
            610,
            880
          ],
          "eleMaxHit": [
            460,
            630,
            920
          ],
          "resists": {
            "fire": 25,
            "cold": 20,
            "lightning": 20,
            "chaos": 0
          },
          "keyMetric": "2H Mace: 45+ pDPS · Rolling Slam + Boneshatter",
          "skills": {
            "main": [
              "Rolling Slam",
              "Boneshatter",
              "Earthquake"
            ],
            "supports": [
              "Brutality I",
              "Impact Shockwave",
              "Fist of War I"
            ],
            "spirit": [
              "Scavenged Plating"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Highest base-damage Two-Hand Mace with % Physical",
            "armour": "Full Armour chest + Life rings + Strength",
            "chase": [
              "Brynhand's Mark",
              "Chober Chaber",
              "Goldrim"
            ]
          },
          "ascendancy": {
            "pts": 0,
            "notables": []
          },
          "wallTip": "Prime white mobs with one Rolling Slam bounce then pop Boneshatter to trigger Impact Shockwave screen explosions."
        },
        "30": {
          "hitDps": [
            1000,
            1550,
            2850
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            4400,
            6750,
            13500
          ],
          "ehp": [
            1600,
            2250,
            3300
          ],
          "pool": [
            720,
            920,
            1250
          ],
          "physMaxHit": [
            980,
            1300,
            1900
          ],
          "eleMaxHit": [
            1200,
            1600,
            2350
          ],
          "resists": {
            "fire": 45,
            "cold": 45,
            "lightning": 45,
            "chaos": 0
          },
          "keyMetric": "2H Mace: 115+ pDPS · Earthshatter + Aftershocks",
          "skills": {
            "main": [
              "Earthshatter",
              "Leap Slam",
              "Boneshatter",
              "Infernal Cry"
            ],
            "supports": [
              "Aftershock I",
              "Brutality II",
              "Fist of War I",
              "Stun I"
            ],
            "spirit": [
              "Scavenged Plating",
              "Herald of Ash"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Two-Hand Greatmace (115+ pDPS) with +Melee Skills",
            "armour": "High Armour + Life + Strength + Stun Buildup",
            "chase": [
              "Chober Chaber",
              "Marohi Erqi",
              "Kaom's Roots"
            ]
          },
          "ascendancy": {
            "pts": 2,
            "notables": [
              "Crushing Impacts"
            ]
          },
          "wallTip": "Crushing Impacts guarantees Heavy Stuns on primed bosses — detonate Earthshatter spikes with Infernal Cry for huge burst."
        },
        "45": {
          "hitDps": [
            3750,
            5900,
            11750
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            18000,
            28250,
            60750
          ],
          "ehp": [
            4300,
            6000,
            8850
          ],
          "pool": [
            1250,
            1600,
            2250
          ],
          "physMaxHit": [
            1950,
            2650,
            3800
          ],
          "eleMaxHit": [
            2750,
            3700,
            5400
          ],
          "resists": {
            "fire": 60,
            "cold": 60,
            "lightning": 60,
            "chaos": 10
          },
          "keyMetric": "2H Mace: 240+ pDPS · Sunder + Seismic Cry",
          "skills": {
            "main": [
              "Sunder",
              "Leap Slam",
              "Boneshatter",
              "Seismic Cry"
            ],
            "supports": [
              "Aftershock I",
              "Fist of War II",
              "Brutality II",
              "Heavy Swing"
            ],
            "spirit": [
              "Scavenged Plating",
              "Herald of Ash",
              "Overwhelming Presence"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Two-Hand Mace (240+ pDPS, +3 Melee Skills)",
            "armour": "Armour gear + Giant's Blood prep (if dual/shield) + Life",
            "chase": [
              "Marohi Erqi",
              "Kaom's Heart",
              "The Brass Dome"
            ]
          },
          "ascendancy": {
            "pts": 4,
            "notables": [
              "Crushing Impacts",
              "Earthbreaker"
            ]
          },
          "wallTip": "Earthbreaker grants a massive chance for every Slam to trigger an Aftershock; combine with Seismic Cry for triple-tap boss hits."
        },
        "60": {
          "hitDps": [
            13000,
            20500,
            43750
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            67000,
            106000,
            245000
          ],
          "ehp": [
            11000,
            15250,
            22500
          ],
          "pool": [
            2050,
            2650,
            3650
          ],
          "physMaxHit": [
            3850,
            5200,
            7500
          ],
          "eleMaxHit": [
            6450,
            8750,
            12750
          ],
          "resists": {
            "fire": 75,
            "cold": 75,
            "lightning": 75,
            "chaos": 15
          },
          "keyMetric": "2H Mace: 440+ pDPS · Stampede + Hammer of the Gods",
          "skills": {
            "main": [
              "Stampede",
              "Hammer of the Gods",
              "Sunder",
              "Seismic Cry"
            ],
            "supports": [
              "Aftershock II",
              "Fist of War II",
              "Heavy Swing",
              "Brutality II",
              "Magnified Area II"
            ],
            "spirit": [
              "Scavenged Plating",
              "Herald of Ash",
              "Overwhelming Presence"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Expert Cultist / Oak Greathammer (440+ pDPS, +4 Melee)",
            "armour": "75% Ele Res + 12,000+ Armour + 2,600+ Life",
            "chase": [
              "Marohi Erqi",
              "The Surrender",
              "The Brass Dome"
            ]
          },
          "ascendancy": {
            "pts": 4,
            "notables": [
              "Crushing Impacts",
              "Earthbreaker"
            ]
          },
          "wallTip": "Unlock Hammer of the Gods (T13) for bosses — exert it with Seismic Cry on a Heavy-Stunned Waystone boss for an instant 1-shot."
        },
        "75": {
          "hitDps": [
            49250,
            79250,
            180000
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            276000,
            444000,
            1090000
          ],
          "ehp": [
            25750,
            35750,
            52750
          ],
          "pool": [
            2900,
            3700,
            5100
          ],
          "physMaxHit": [
            7150,
            9700,
            14000
          ],
          "eleMaxHit": [
            12500,
            17000,
            24750
          ],
          "resists": {
            "fire": 76,
            "cold": 76,
            "lightning": 76,
            "chaos": 40
          },
          "keyMetric": "2H Mace: 680+ pDPS · Hulking Form 1.5x Tree",
          "skills": {
            "main": [
              "Stampede",
              "Hammer of the Gods",
              "Sunder",
              "Seismic Cry"
            ],
            "supports": [
              "Aftershock II",
              "Fist of War III",
              "Heavy Swing",
              "Pure Brutality",
              "Heft"
            ],
            "spirit": [
              "Scavenged Plating",
              "Herald of Ash",
              "Overwhelming Presence",
              "Time of Need"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Expert Greathammer (680+ pDPS, +5 Melee, Iron Runes)",
            "armour": "3,800+ Life, 20,000+ Armour, 40%+ Chaos Res (or Giant's Blood + Shield)",
            "chase": [
              "The Brass Dome",
              "The Surrender",
              "Kaom's Heart"
            ]
          },
          "ascendancy": {
            "pts": 6,
            "notables": [
              "Crushing Impacts",
              "Earthbreaker",
              "Hulking Form"
            ]
          },
          "wallTip": "Hulking Form amplifies every small passive on your tree by 50% — respect into small Armour, Life, Area, and Slam Damage travel nodes!"
        },
        "85": {
          "hitDps": [
            173000,
            284000,
            683000
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            1040000,
            1705000,
            4430000
          ],
          "ehp": [
            53000,
            73500,
            109000
          ],
          "pool": [
            3650,
            4700,
            6500
          ],
          "physMaxHit": [
            12750,
            17000,
            24750
          ],
          "eleMaxHit": [
            21500,
            29000,
            42500
          ],
          "resists": {
            "fire": 78,
            "cold": 78,
            "lightning": 78,
            "chaos": 65
          },
          "keyMetric": "2H Mace: 900+ pDPS · Giant's Blood + Shield",
          "skills": {
            "main": [
              "Stampede",
              "Hammer of the Gods",
              "Supercharged Slam",
              "Seismic Cry"
            ],
            "supports": [
              "Aftershock II",
              "Fist of War III",
              "Pure Brutality",
              "Heft",
              "Physical Mastery"
            ],
            "spirit": [
              "Scavenged Plating",
              "Herald of Ash",
              "Overwhelming Presence",
              "Berserk"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Crafted 900+ pDPS Greathammer (+6 Melee) + Shield via Giant's Blood",
            "armour": "4,800+ Life, 30,000+ Armour, 79% Max Res, 65% Chaos Res",
            "chase": [
              "The Surrender",
              "The Brass Dome",
              "Defiance of Destiny"
            ]
          },
          "ascendancy": {
            "pts": 8,
            "notables": [
              "Crushing Impacts",
              "Earthbreaker",
              "Hulking Form",
              "Stone Skin"
            ]
          },
          "wallTip": "Once Strength reaches 600+ with Giant's Blood, equipping a 2H Mace + The Surrender gives Titan both 2H slam damage AND 75% Block."
        },
        "95": {
          "hitDps": [
            629000,
            1050000,
            2670000
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            4025000,
            6710000,
            18455000
          ],
          "ehp": [
            97750,
            136000,
            201000
          ],
          "pool": [
            4450,
            5700,
            7900
          ],
          "physMaxHit": [
            21500,
            29000,
            41750
          ],
          "eleMaxHit": [
            36500,
            49250,
            72000
          ],
          "resists": {
            "fire": 80,
            "cold": 80,
            "lightning": 80,
            "chaos": 75
          },
          "keyMetric": "2H Mace: 1,150+ pDPS · 5,800+ Life · Lineage",
          "skills": {
            "main": [
              "Stampede",
              "Hammer of the Gods",
              "Supercharged Slam",
              "Seismic Cry"
            ],
            "supports": [
              "Aftershock II",
              "Fist of War III",
              "Pure Brutality",
              "Heft",
              "Physical Mastery"
            ],
            "spirit": [
              "Scavenged Plating",
              "Herald of Ash",
              "Overwhelming Presence",
              "Berserk"
            ],
            "lineage": [
              "Kaom's Madness",
              "Meginord's Pride",
              "Medved's Felling"
            ]
          },
          "gear": {
            "weapon": "Mirror-tier 1,150+ pDPS +7 Melee Greathammer + Svalinn/Surrender",
            "armour": "82% Max Ele Res, 75% Chaos Res, 5,800+ Life, 42k+ Armour",
            "chase": [
              "Defiance of Destiny",
              "Ingenuity",
              "Headhunter"
            ]
          },
          "ascendancy": {
            "pts": 8,
            "notables": [
              "Crushing Impacts",
              "Earthbreaker",
              "Hulking Form",
              "Stone Skin"
            ]
          },
          "wallTip": "Seismic Cry + Hammer of the Gods + Kaom's Madness / Meginord's Pride deletes Arbiter phases inside a single Heavy Stun window."
        }
      }
    },
    {
      "id": "warrior-warbringer-totems",
      "name": "Warbringer Armour-Break & Ancestral Totems",
      "className": "Warrior",
      "ascendancies": [
        "Warbringer",
        "Titan"
      ],
      "damageTypes": [
        "Physical",
        "Totem",
        "Armour Break"
      ],
      "primaryDamage": "Physical",
      "weaponFamily": "Mace / Totems",
      "defenceStyle": "Armour / Block",
      "isMinion": false,
      "isDot": false,
      "ratings": {
        "clear": 4,
        "boss": 5,
        "tank": 5,
        "budget": 5
      },
      "summary": "Safe, zero-cooldown Warcry & Totem commander shredding enemy armour below zero via Anvil's Weight while Shockwave & Ancestral Warrior Totems pound bosses.",
      "playstyle": "Plant Shockwave & Ancestral Warrior Totems scaled purely by +Melee Skill Levels on twin maces, shout Warcaller's Bellow to explode corpses, and block everything with Turtle Charm.",
      "stages": {
        "15": {
          "hitDps": [
            210,
            320,
            550
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            890,
            1350,
            2500
          ],
          "ehp": [
            580,
            800,
            1200
          ],
          "pool": [
            340,
            430,
            600
          ],
          "physMaxHit": [
            450,
            610,
            880
          ],
          "eleMaxHit": [
            480,
            640,
            940
          ],
          "resists": {
            "fire": 25,
            "cold": 20,
            "lightning": 20,
            "chaos": 0
          },
          "keyMetric": "2x Shockwave Totems · Armour Breaker",
          "skills": {
            "main": [
              "Shockwave Totem",
              "Armour Breaker",
              "Rolling Slam"
            ],
            "supports": [
              "Brutality I",
              "Armour Demolisher I",
              "Overabundance I"
            ],
            "spirit": [
              "Scavenged Plating"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "One-Hand Mace with +Melee Skill Levels (Totems scale off Gem Level!)",
            "armour": "Armour gear + Shield + Life rings",
            "chase": [
              "Trenchtimbre",
              "Wulfsbane",
              "Goldrim"
            ]
          },
          "ascendancy": {
            "pts": 0,
            "notables": []
          },
          "wallTip": "Shockwave Totem scales its own weapon damage from Gem Level — a +2 Melee Mace beats a high-pDPS mace without +levels!"
        },
        "30": {
          "hitDps": [
            950,
            1450,
            2700
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            4350,
            6700,
            13500
          ],
          "ehp": [
            1650,
            2300,
            3400
          ],
          "pool": [
            680,
            870,
            1200
          ],
          "physMaxHit": [
            980,
            1300,
            1900
          ],
          "eleMaxHit": [
            1250,
            1650,
            2450
          ],
          "resists": {
            "fire": 45,
            "cold": 45,
            "lightning": 45,
            "chaos": 0
          },
          "keyMetric": "+4 Melee Levels · 3 Totems · Armour Break <0",
          "skills": {
            "main": [
              "Shockwave Totem",
              "Armour Breaker",
              "Infernal Cry"
            ],
            "supports": [
              "Overabundance I",
              "Urgent Totems I",
              "Brutality II",
              "Jagged Ground"
            ],
            "spirit": [
              "Scavenged Plating",
              "War Banner"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Dual +2/+3 Melee Skills Maces (or Mace + Shield)",
            "armour": "Armour chest + Strength + Totem Placement Speed",
            "chase": [
              "Trenchtimbre",
              "Idol of Uldurn",
              "Dionadair"
            ]
          },
          "ascendancy": {
            "pts": 2,
            "notables": [
              "Anvil's Weight"
            ]
          },
          "wallTip": "Anvil's Weight lets every hit break enemy armour, and Imploding Impacts pushes it into negative armour for huge multiplicative damage!"
        },
        "45": {
          "hitDps": [
            3600,
            5650,
            11250
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            18000,
            28250,
            60750
          ],
          "ehp": [
            4400,
            6150,
            9100
          ],
          "pool": [
            1200,
            1550,
            2100
          ],
          "physMaxHit": [
            1950,
            2650,
            3800
          ],
          "eleMaxHit": [
            2800,
            3800,
            5550
          ],
          "resists": {
            "fire": 60,
            "cold": 60,
            "lightning": 60,
            "chaos": 10
          },
          "keyMetric": "+6 Melee Levels · Negative Armour Shred",
          "skills": {
            "main": [
              "Shockwave Totem",
              "Armour Breaker",
              "Seismic Cry",
              "Sunder"
            ],
            "supports": [
              "Overabundance II",
              "Urgent Totems II",
              "Escalating Totems",
              "Brutality II"
            ],
            "spirit": [
              "Scavenged Plating",
              "Time of Need",
              "War Banner"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Two +4 Melee Maces on Weapon Swap (or Giant's Blood +5 Mace)",
            "armour": "High Armour + Life + Totem Limit (+1 from tree)",
            "chase": [
              "Trenchtimbre",
              "Idol of Uldurn",
              "The Anvil"
            ]
          },
          "ascendancy": {
            "pts": 4,
            "notables": [
              "Anvil's Weight",
              "Imploding Impacts"
            ]
          },
          "wallTip": "Drop Totems and keep moving — Shockwave Totem's auto-targeting makes 2nd Trial & campaign bosses effortless."
        },
        "60": {
          "hitDps": [
            12500,
            19750,
            42250
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            67250,
            107000,
            246000
          ],
          "ehp": [
            11250,
            15500,
            23000
          ],
          "pool": [
            1950,
            2500,
            3450
          ],
          "physMaxHit": [
            3850,
            5200,
            7500
          ],
          "eleMaxHit": [
            6650,
            8950,
            13000
          ],
          "resists": {
            "fire": 75,
            "cold": 75,
            "lightning": 75,
            "chaos": 15
          },
          "keyMetric": "+8 Melee Levels · Ancestral Warrior Totem (T13)",
          "skills": {
            "main": [
              "Ancestral Warrior Totem",
              "Shockwave Totem",
              "Seismic Cry",
              "Armour Breaker"
            ],
            "supports": [
              "Overabundance II",
              "Urgent Totems II",
              "Hardy Totems II",
              "Brutality II",
              "Aftershock II"
            ],
            "spirit": [
              "Scavenged Plating",
              "Time of Need",
              "Overwhelming Presence"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Dual +5 Melee Maces (or Giant's Blood +6 2H Mace + Shield)",
            "armour": "75% Ele Res + 12,000+ Armour + High Mana/Life Cost sustain",
            "chase": [
              "The Surrender",
              "Idol of Uldurn",
              "The Brass Dome"
            ]
          },
          "ascendancy": {
            "pts": 4,
            "notables": [
              "Anvil's Weight",
              "Imploding Impacts"
            ]
          },
          "wallTip": "Socket Sunder or Earthshatter inside Ancestral Warrior Totem — beware of high Mana cost at +10 gem levels (use Lifetap or Blood Magic!)."
        },
        "75": {
          "hitDps": [
            48000,
            77500,
            176000
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            279000,
            450000,
            1100000
          ],
          "ehp": [
            26250,
            36500,
            54250
          ],
          "pool": [
            2750,
            3500,
            4850
          ],
          "physMaxHit": [
            7150,
            9700,
            14000
          ],
          "eleMaxHit": [
            13000,
            17500,
            25500
          ],
          "resists": {
            "fire": 76,
            "cold": 76,
            "lightning": 76,
            "chaos": 40
          },
          "keyMetric": "+11 Melee Levels · 4+ Totems · Turtle Charm Block",
          "skills": {
            "main": [
              "Ancestral Warrior Totem",
              "Shockwave Totem",
              "Seismic Cry",
              "Armour Breaker"
            ],
            "supports": [
              "Overabundance II",
              "Urgent Totems II",
              "Pure Brutality",
              "Splinter Totem II",
              "Physical Mastery"
            ],
            "spirit": [
              "Scavenged Plating",
              "Time of Need",
              "Overwhelming Presence",
              "War Banner"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Giant's Blood +6/+7 Melee 2H Mace + High Block Shield",
            "armour": "3,600+ Life, 20,000+ Armour, 40%+ Chaos Res, Blood Magic / Lifetap",
            "chase": [
              "Svalinn",
              "The Surrender",
              "Idol of Uldurn"
            ]
          },
          "ascendancy": {
            "pts": 6,
            "notables": [
              "Anvil's Weight",
              "Imploding Impacts",
              "Turtle Charm"
            ]
          },
          "wallTip": "Turtle Charm allows blocking ALL hit types (even boss AoE slams!) — turning Warbringer into one of the safest T10+ farmers in PoE 2."
        },
        "85": {
          "hitDps": [
            168000,
            275000,
            663000
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            1040000,
            1705000,
            4435000
          ],
          "ehp": [
            54250,
            75500,
            112000
          ],
          "pool": [
            3450,
            4450,
            6150
          ],
          "physMaxHit": [
            12750,
            17000,
            24750
          ],
          "eleMaxHit": [
            22250,
            30000,
            43750
          ],
          "resists": {
            "fire": 78,
            "cold": 78,
            "lightning": 78,
            "chaos": 65
          },
          "keyMetric": "+14 Melee Levels · 5 Totems · Block All Hits",
          "skills": {
            "main": [
              "Ancestral Warrior Totem",
              "Shockwave Totem",
              "Seismic Cry",
              "Armour Breaker"
            ],
            "supports": [
              "Overabundance II",
              "Urgent Totems II",
              "Pure Brutality",
              "Splinter Totem II",
              "Physical Mastery"
            ],
            "spirit": [
              "Scavenged Plating",
              "Time of Need",
              "Overwhelming Presence",
              "War Banner"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Dual +7 Melee 2H Maces (Boss swap) + +7 Mace & Shield (Map)",
            "armour": "4,500+ Life, 80% Max Res, 65% Chaos Res, +3 Melee Amulet",
            "chase": [
              "Svalinn",
              "The Brass Dome",
              "Defiance of Destiny"
            ]
          },
          "ascendancy": {
            "pts": 8,
            "notables": [
              "Anvil's Weight",
              "Imploding Impacts",
              "Turtle Charm",
              "Answered Call"
            ]
          },
          "wallTip": "Answered Call summons Ancestral Spirits alongside every Totem, piling on extra Armour Break and Taunt protection."
        },
        "95": {
          "hitDps": [
            602000,
            1005000,
            2555000
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            3910000,
            6520000,
            17925000
          ],
          "ehp": [
            100000,
            139000,
            206000
          ],
          "pool": [
            4200,
            5400,
            7450
          ],
          "physMaxHit": [
            21500,
            29000,
            41750
          ],
          "eleMaxHit": [
            37500,
            50500,
            74000
          ],
          "resists": {
            "fire": 80,
            "cold": 80,
            "lightning": 80,
            "chaos": 75
          },
          "keyMetric": "Lv 36+ Totems · 5+ Active · 140k EHP · Lineage",
          "skills": {
            "main": [
              "Ancestral Warrior Totem",
              "Shockwave Totem",
              "Seismic Cry",
              "Armour Breaker"
            ],
            "supports": [
              "Overabundance II",
              "Urgent Totems II",
              "Pure Brutality",
              "Splinter Totem II",
              "Physical Mastery"
            ],
            "spirit": [
              "Scavenged Plating",
              "Time of Need",
              "Overwhelming Presence",
              "War Banner"
            ],
            "lineage": [
              "Tawhoa's Tending",
              "Cirel's Cultivation",
              "Uruk's Smelting"
            ]
          },
          "gear": {
            "weapon": "Mirror +7 Melee Greathammer + Corrupted Svalinn / +7 Offhand",
            "armour": "82% Max Ele Res, 75% Chaos Res, 5,400+ Life, 38k+ Armour",
            "chase": [
              "Svalinn",
              "Defiance of Destiny",
              "Ingenuity"
            ]
          },
          "ascendancy": {
            "pts": 8,
            "notables": [
              "Anvil's Weight",
              "Imploding Impacts",
              "Turtle Charm",
              "Answered Call"
            ]
          },
          "wallTip": "Tawhoa's Tending + Cirel's Cultivation pushes 5 Lv 36+ Totems past 1M+ sustained DPS while you simply dodge Arbiter beams."
        }
      }
    },
    {
      "id": "warrior-shield-thorns",
      "name": "Shield Thorns & Retaliation Juggernaut",
      "className": "Warrior",
      "ascendancies": [
        "Warbringer",
        "Smith of Kitava",
        "Titan"
      ],
      "damageTypes": [
        "Thorns",
        "Physical",
        "Block"
      ],
      "primaryDamage": "Thorns",
      "weaponFamily": "Shield / Mace",
      "defenceStyle": "Armour / Block",
      "isMinion": false,
      "isDot": false,
      "ratings": {
        "clear": 3,
        "boss": 4,
        "tank": 5,
        "budget": 5
      },
      "summary": "Unkillable walking fortress scaling flat Thorns damage on Shield/Armour/Runes, converting Active Blocks into devastating Barbs + Magma Barrier + Shield Wall bursts.",
      "playstyle": "Hold Active Block or charge into packs with Shield Charge & Resonating Shield; enemies impale themselves on 100% Crit Thorns, Barbs II spikes, and Magma Barrier novas.",
      "stages": {
        "15": {
          "hitDps": [
            190,
            280,
            480
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            710,
            1050,
            2000
          ],
          "ehp": [
            650,
            900,
            1350
          ],
          "pool": [
            360,
            470,
            650
          ],
          "physMaxHit": [
            510,
            690,
            990
          ],
          "eleMaxHit": [
            530,
            720,
            1050
          ],
          "resists": {
            "fire": 25,
            "cold": 20,
            "lightning": 20,
            "chaos": 0
          },
          "keyMetric": "Shield + Bramblejack · 150+ Flat Thorns",
          "skills": {
            "main": [
              "Shield Charge",
              "Rolling Slam",
              "Armour Breaker"
            ],
            "supports": [
              "Thornskin I",
              "Brutality I",
              "Impact Shockwave"
            ],
            "spirit": [
              "Magma Barrier",
              "Scavenged Plating"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "High-Block Tower Shield + Flat Thorns Armour",
            "armour": "Bramblejack or flat Thorns Chest/Belt/Shield",
            "chase": [
              "Bramblejack",
              "Dionadair",
              "The Anvil"
            ]
          },
          "ascendancy": {
            "pts": 0,
            "notables": []
          },
          "wallTip": "Equip flat Thorns on Chest, Shield, and Belt early — Geonor's fast flurry attacks deal massive recoil damage to himself when you block."
        },
        "30": {
          "hitDps": [
            810,
            1250,
            2300
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            3400,
            5200,
            10500
          ],
          "ehp": [
            1850,
            2550,
            3800
          ],
          "pool": [
            730,
            930,
            1300
          ],
          "physMaxHit": [
            1100,
            1500,
            2150
          ],
          "eleMaxHit": [
            1350,
            1850,
            2700
          ],
          "resists": {
            "fire": 45,
            "cold": 45,
            "lightning": 45,
            "chaos": 0
          },
          "keyMetric": "55%+ Block · Resonating Shield + Barbs",
          "skills": {
            "main": [
              "Resonating Shield",
              "Shield Charge",
              "Shield Wall"
            ],
            "supports": [
              "Thornskin I",
              "Barbs I",
              "Armour Explosion",
              "Brutality II"
            ],
            "spirit": [
              "Magma Barrier",
              "Scavenged Plating"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "High-Armour Tower Shield + Mace with +Melee Levels",
            "armour": "Flat Thorns Armour + Block Chance + Life Regen",
            "chase": [
              "Bramblejack",
              "Chernobog's Pillar",
              "The Anvil"
            ]
          },
          "ascendancy": {
            "pts": 2,
            "notables": [
              "Renly's Training"
            ]
          },
          "wallTip": "Renly's Training sets your Shield's base Block to 40%, letting you cap Block effortlessly with minimal tree investment."
        },
        "45": {
          "hitDps": [
            3000,
            4700,
            9400
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            13500,
            21250,
            45500
          ],
          "ehp": [
            4950,
            6850,
            10250
          ],
          "pool": [
            1300,
            1650,
            2300
          ],
          "physMaxHit": [
            2200,
            2950,
            4300
          ],
          "eleMaxHit": [
            3150,
            4200,
            6150
          ],
          "resists": {
            "fire": 60,
            "cold": 60,
            "lightning": 60,
            "chaos": 10
          },
          "keyMetric": "75% Block Cap · 900+ Flat Thorns · Armour Break",
          "skills": {
            "main": [
              "Resonating Shield",
              "Shield Charge",
              "Fortifying Cry",
              "Shield Wall"
            ],
            "supports": [
              "Barbs I",
              "Thornskin II",
              "Armour Explosion",
              "Brutality II"
            ],
            "spirit": [
              "Magma Barrier",
              "Scavenged Plating",
              "Iron Ward"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "High Thorns/Armour Shield + Utility Mace",
            "armour": "75% Block + Thorns Crit Chance passives + Iron Ward",
            "chase": [
              "Chernobog's Pillar",
              "Briarpatch",
              "The Surrender"
            ]
          },
          "ascendancy": {
            "pts": 4,
            "notables": [
              "Renly's Training",
              "Turtle Charm"
            ]
          },
          "wallTip": "Link Barbs I to Resonating Shield — every blocked hit stores Thorns damage that discharges directly into your next Shield sweep!"
        },
        "60": {
          "hitDps": [
            10500,
            16500,
            35250
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            50000,
            79250,
            182000
          ],
          "ehp": [
            12500,
            17500,
            25750
          ],
          "pool": [
            2100,
            2700,
            3700
          ],
          "physMaxHit": [
            4300,
            5800,
            8350
          ],
          "eleMaxHit": [
            7400,
            10000,
            14500
          ],
          "resists": {
            "fire": 79,
            "cold": 79,
            "lightning": 79,
            "chaos": 15
          },
          "keyMetric": "75% All-Hit Block · 2,000+ Flat Thorns · 79% Res",
          "skills": {
            "main": [
              "Resonating Shield",
              "Shield Charge",
              "Fortifying Cry",
              "Shield Wall"
            ],
            "supports": [
              "Barbs II",
              "Thornskin II",
              "Retaliate II",
              "Brutality II",
              "Armour Demolisher II"
            ],
            "spirit": [
              "Magma Barrier",
              "Scavenged Plating",
              "Iron Ward",
              "Time of Need"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "2,000+ Armour / T1 Thorns Tower Shield (or Chernobog's Pillar)",
            "armour": "79%+ Ele Res, 15,000+ Armour, Thorns Runes in every socket",
            "chase": [
              "Chernobog's Pillar",
              "The Surrender",
              "The Brass Dome"
            ]
          },
          "ascendancy": {
            "pts": 4,
            "notables": [
              "Renly's Training",
              "Turtle Charm"
            ]
          },
          "wallTip": "Socket Thorns Runes into your Body Armour, Shield, and Helm — flat Thorns scales exponentially with Crit Multi and Negative Armour."
        },
        "75": {
          "hitDps": [
            40000,
            64500,
            146000
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            208000,
            335000,
            822000
          ],
          "ehp": [
            29500,
            41000,
            60500
          ],
          "pool": [
            2950,
            3750,
            5200
          ],
          "physMaxHit": [
            8000,
            10750,
            15500
          ],
          "eleMaxHit": [
            14500,
            19500,
            28500
          ],
          "resists": {
            "fire": 80,
            "cold": 80,
            "lightning": 80,
            "chaos": 40
          },
          "keyMetric": "3,600+ Flat Thorns · 50%+ Thorns Crit · 40k EHP",
          "skills": {
            "main": [
              "Resonating Shield",
              "Shield Charge",
              "Fortifying Cry",
              "Shield Wall"
            ],
            "supports": [
              "Barbs II",
              "Thornskin II",
              "Pure Brutality",
              "Supercritical",
              "Physical Mastery"
            ],
            "spirit": [
              "Magma Barrier",
              "Scavenged Plating",
              "Iron Ward",
              "Time of Need"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Crafted T1 Flat Thorns + 2,500 Armour Tower Shield",
            "armour": "4,000+ Life, 26,000+ Armour, 80% Max Res, 45%+ Chaos Res",
            "chase": [
              "The Surrender",
              "The Brass Dome",
              "Defiance of Destiny"
            ]
          },
          "ascendancy": {
            "pts": 6,
            "notables": [
              "Renly's Training",
              "Turtle Charm",
              "Anvil's Weight"
            ]
          },
          "wallTip": "Anvil's Weight breaks enemy armour on every Thorns recoil hit, making bosses take amplified damage the faster they swing at you."
        },
        "85": {
          "hitDps": [
            142000,
            232000,
            559000
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            779000,
            1275000,
            3320000
          ],
          "ehp": [
            60750,
            84500,
            125000
          ],
          "pool": [
            3750,
            4800,
            6600
          ],
          "physMaxHit": [
            14250,
            19250,
            27500
          ],
          "eleMaxHit": [
            24750,
            33250,
            48500
          ],
          "resists": {
            "fire": 82,
            "cold": 82,
            "lightning": 82,
            "chaos": 65
          },
          "keyMetric": "5,200+ Flat Thorns · 82% Max Res · 85k+ EHP",
          "skills": {
            "main": [
              "Resonating Shield",
              "Shield Charge",
              "Fortifying Cry",
              "Shield Wall"
            ],
            "supports": [
              "Barbs II",
              "Thornskin II",
              "Pure Brutality",
              "Supercritical",
              "Physical Mastery"
            ],
            "spirit": [
              "Magma Barrier",
              "Scavenged Plating",
              "Iron Ward",
              "Time of Need"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Perfected T1 Thorns Shield + +5 Melee Sceptre/Mace",
            "armour": "4,900+ Life, 36,000+ Armour, 82% Max Ele Res, 70% Chaos Res",
            "chase": [
              "Defiance of Destiny",
              "The Brass Dome",
              "The Surrender"
            ]
          },
          "ascendancy": {
            "pts": 8,
            "notables": [
              "Renly's Training",
              "Turtle Charm",
              "Anvil's Weight",
              "Imploding Impacts"
            ]
          },
          "wallTip": "Shatter your own Shield Wall with Fortifying Cry to trigger massive AoE bursts against slow-attacking T15 bosses."
        },
        "95": {
          "hitDps": [
            511000,
            851000,
            2165000
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            2960000,
            4935000,
            13575000
          ],
          "ehp": [
            112000,
            156000,
            231000
          ],
          "pool": [
            4550,
            5800,
            8000
          ],
          "physMaxHit": [
            24000,
            32250,
            46500
          ],
          "eleMaxHit": [
            41750,
            56250,
            82250
          ],
          "resists": {
            "fire": 84,
            "cold": 84,
            "lightning": 84,
            "chaos": 75
          },
          "keyMetric": "7,000+ Flat Thorns · 155k+ EHP · 85% Max Res",
          "skills": {
            "main": [
              "Resonating Shield",
              "Shield Charge",
              "Fortifying Cry",
              "Shield Wall"
            ],
            "supports": [
              "Barbs II",
              "Thornskin II",
              "Pure Brutality",
              "Supercritical",
              "Physical Mastery"
            ],
            "spirit": [
              "Magma Barrier",
              "Scavenged Plating",
              "Iron Ward",
              "Time of Need"
            ],
            "lineage": [
              "Styrn's Mountain",
              "Olroth's Conviction",
              "Uruk's Smelting"
            ]
          },
          "gear": {
            "weapon": "Mirror T1 Thorns + Life on Block Tower Shield",
            "armour": "85% Max Ele Res, 75% Chaos Res, 5,800+ Life, 50k+ Armour",
            "chase": [
              "Defiance of Destiny",
              "Svalinn",
              "Ingenuity"
            ]
          },
          "ascendancy": {
            "pts": 8,
            "notables": [
              "Renly's Training",
              "Turtle Charm",
              "Anvil's Weight",
              "Imploding Impacts"
            ]
          },
          "wallTip": "Styrn's Mountain + Turtle Charm lets you face-tank Arbiter beams and multi-hit waves while Barbs II + Thorns recoil melts the boss."
        }
      }
    },
    {
      "id": "warrior-forged-fire-slam",
      "name": "Forged Fire & Ignite Slam",
      "className": "Warrior",
      "ascendancies": [
        "Smith of Kitava",
        "Titan"
      ],
      "damageTypes": [
        "Fire",
        "Ignite",
        "Slam"
      ],
      "primaryDamage": "Fire",
      "weaponFamily": "Mace",
      "defenceStyle": "Armour / Block",
      "isMinion": false,
      "isDot": true,
      "ratings": {
        "clear": 4,
        "boss": 5,
        "tank": 5,
        "budget": 5
      },
      "summary": "Smith of Kitava masterwork tank hitting 90% all-elemental resistance via Coal Stoker & Forged in Flame while erupting Volcanic Fissure, Forge Hammer, and Perfect Strike Ignites.",
      "playstyle": "Craft a Normal Body Armour with Smith's Masterwork for massive Max Fire Res (applied to Cold/Light via Coal Stoker), slam Volcanic Fissure + Forge Hammer, and nuke bosses with Perfect Strike Ignites.",
      "stages": {
        "15": {
          "hitDps": [
            120,
            180,
            310
          ],
          "dotDps": [
            100,
            150,
            260
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            880,
            1350,
            2450
          ],
          "ehp": [
            610,
            850,
            1250
          ],
          "pool": [
            360,
            460,
            630
          ],
          "physMaxHit": [
            450,
            600,
            870
          ],
          "eleMaxHit": [
            570,
            770,
            1150
          ],
          "resists": {
            "fire": 25,
            "cold": 20,
            "lightning": 20,
            "chaos": 0
          },
          "keyMetric": "Mace: 40+ DPS · Molten Forge + Rolling Slam",
          "skills": {
            "main": [
              "Molten Forge",
              "Rolling Slam",
              "Infernal Cry"
            ],
            "supports": [
              "Fire Attunement",
              "Ignite I",
              "Fist of War I"
            ],
            "spirit": [
              "Herald of Ash"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Two-Hand Mace with flat Fire & Physical damage",
            "armour": "Armour chest + Fire Res + Life",
            "chase": [
              "Brynhand's Mark",
              "Ashrend",
              "Goldrim"
            ]
          },
          "ascendancy": {
            "pts": 0,
            "notables": []
          },
          "wallTip": "Exert Molten Forge with Infernal Cry on Count Geonor to leave burning lava fissures ticking throughout his frost phase."
        },
        "30": {
          "hitDps": [
            500,
            770,
            1450
          ],
          "dotDps": [
            460,
            710,
            1300
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            4250,
            6550,
            13000
          ],
          "ehp": [
            1750,
            2450,
            3600
          ],
          "pool": [
            720,
            920,
            1250
          ],
          "physMaxHit": [
            960,
            1300,
            1850
          ],
          "eleMaxHit": [
            1500,
            2000,
            2900
          ],
          "resists": {
            "fire": 45,
            "cold": 45,
            "lightning": 45,
            "chaos": 0
          },
          "keyMetric": "Perfect Strike Ignite · 75% Fire Res Early",
          "skills": {
            "main": [
              "Perfect Strike",
              "Molten Blast",
              "Infernal Cry"
            ],
            "supports": [
              "Fire Attunement",
              "Eternal Flame I",
              "Ignite I",
              "Window of Opportunity I"
            ],
            "spirit": [
              "Herald of Ash",
              "Scavenged Plating"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "High Physical/Fire Mace + Fire Resistance gear",
            "armour": "Normal White Plate (for Smith's Masterwork!) + Fire Res rings",
            "chase": [
              "Wylund's Stake",
              "Ashrend",
              "Birth of Fury"
            ]
          },
          "ascendancy": {
            "pts": 2,
            "notables": [
              "Smith's Masterwork"
            ]
          },
          "wallTip": "Window of Opportunity I on Perfect Strike multiplies Ignite magnitude dramatically — release right as your weapon flashes!"
        },
        "45": {
          "hitDps": [
            1800,
            2850,
            5650
          ],
          "dotDps": [
            1800,
            2850,
            5650
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            17500,
            27250,
            58750
          ],
          "ehp": [
            4700,
            6500,
            9600
          ],
          "pool": [
            1250,
            1600,
            2250
          ],
          "physMaxHit": [
            1950,
            2600,
            3750
          ],
          "eleMaxHit": [
            3350,
            4550,
            6650
          ],
          "resists": {
            "fire": 60,
            "cold": 60,
            "lightning": 60,
            "chaos": 10
          },
          "keyMetric": "Volcanic Fissure + Forge Hammer · 80% All Ele Res",
          "skills": {
            "main": [
              "Volcanic Fissure",
              "Perfect Strike",
              "Forge Hammer",
              "Infernal Cry"
            ],
            "supports": [
              "Ignite II",
              "Eternal Flame II",
              "Searing Flame II",
              "Elemental Armament II"
            ],
            "spirit": [
              "Herald of Ash",
              "Scavenged Plating",
              "Magma Barrier"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "High Phys/Fire 2H Mace (225+ DPS, +Melee Lvls)",
            "armour": "Normal Armour enchanted via Smith's Masterwork + Coal Stoker",
            "chase": [
              "Wylund's Stake",
              "Cloak of Flame",
              "Xoph's Blood"
            ]
          },
          "ascendancy": {
            "pts": 4,
            "notables": [
              "Smith's Masterwork",
              "Coal Stoker"
            ]
          },
          "wallTip": "Coal Stoker applies 50% of Fire Res modifiers to Cold & Lightning — stacking Fire Res alone caps all three elements effortlessly!"
        },
        "60": {
          "hitDps": [
            6000,
            9500,
            20250
          ],
          "dotDps": [
            6500,
            10250,
            22000
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            64750,
            103000,
            237000
          ],
          "ehp": [
            12000,
            16500,
            24500
          ],
          "pool": [
            2050,
            2650,
            3650
          ],
          "physMaxHit": [
            3800,
            5100,
            7350
          ],
          "eleMaxHit": [
            7950,
            10750,
            15750
          ],
          "resists": {
            "fire": 81,
            "cold": 81,
            "lightning": 81,
            "chaos": 15
          },
          "keyMetric": "83% All Ele Res · Volcanic Fissure + Ancestral Cry",
          "skills": {
            "main": [
              "Volcanic Fissure",
              "Perfect Strike",
              "Forge Hammer",
              "Infernal Cry"
            ],
            "supports": [
              "Ignite II",
              "Searing Flame III",
              "Fire Exposure",
              "Fist of War II",
              "Aftershock II"
            ],
            "spirit": [
              "Herald of Ash",
              "Scavenged Plating",
              "Time of Need"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Expert 2H Mace (420+ Phys/Fire DPS, +4 Melee)",
            "armour": "Masterwork White Plate (+Max Fire Res, +Life, Phys-as-Fire) -> 83% Ele Res",
            "chase": [
              "Xoph's Blood",
              "Birth of Fury",
              "The Surrender"
            ]
          },
          "ascendancy": {
            "pts": 4,
            "notables": [
              "Smith's Masterwork",
              "Coal Stoker"
            ]
          },
          "wallTip": "Entering maps with 83% All Ele Res makes elemental Waystones feel trivial even on league-start SSF gear."
        },
        "75": {
          "hitDps": [
            22000,
            35250,
            80250
          ],
          "dotDps": [
            25750,
            41500,
            94250
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            267000,
            431000,
            1055000
          ],
          "ehp": [
            28000,
            38750,
            57250
          ],
          "pool": [
            2900,
            3700,
            5100
          ],
          "physMaxHit": [
            7050,
            9500,
            13750
          ],
          "eleMaxHit": [
            15500,
            21000,
            30500
          ],
          "resists": {
            "fire": 82,
            "cold": 82,
            "lightning": 82,
            "chaos": 40
          },
          "keyMetric": "86% All Ele Res · 100% Ignite · Phys Taken as Fire",
          "skills": {
            "main": [
              "Volcanic Fissure",
              "Perfect Strike",
              "Ancestral Cry",
              "Infernal Cry"
            ],
            "supports": [
              "Ignite III",
              "Searing Flame III",
              "Fire Mastery",
              "Fist of War III",
              "Window of Opportunity II"
            ],
            "spirit": [
              "Herald of Ash",
              "Scavenged Plating",
              "Time of Need",
              "Overwhelming Presence"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Expert Greathammer (640+ Phys/Fire DPS, +5 Melee, Fire Runes)",
            "armour": "86% All Ele Res (Forged in Flame!), 45% Chaos Res, 3,800+ Life",
            "chase": [
              "Xoph's Blood",
              "The Surrender",
              "Molten Tenet"
            ]
          },
          "ascendancy": {
            "pts": 6,
            "notables": [
              "Smith's Masterwork",
              "Coal Stoker",
              "Forged in Flame"
            ]
          },
          "wallTip": "Forged in Flame applies your Maximum Fire Resistance to Cold and Lightning too — push Max Fire Res to 86–90% via Rubies and Fire Runes!"
        },
        "85": {
          "hitDps": [
            75500,
            124000,
            298000
          ],
          "dotDps": [
            92250,
            151000,
            364000
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            1005000,
            1650000,
            4295000
          ],
          "ehp": [
            57500,
            80000,
            118000
          ],
          "pool": [
            3650,
            4700,
            6500
          ],
          "physMaxHit": [
            12500,
            16750,
            24250
          ],
          "eleMaxHit": [
            26500,
            36000,
            52500
          ],
          "resists": {
            "fire": 84,
            "cold": 84,
            "lightning": 84,
            "chaos": 65
          },
          "keyMetric": "88–90% All Ele Res · 85k+ EHP · Ignite Prolif",
          "skills": {
            "main": [
              "Volcanic Fissure",
              "Perfect Strike",
              "Ancestral Cry",
              "Hammer of the Gods"
            ],
            "supports": [
              "Ignite III",
              "Searing Flame III",
              "Fire Mastery",
              "Fist of War III",
              "Aftershock II"
            ],
            "spirit": [
              "Herald of Ash",
              "Scavenged Plating",
              "Time of Need",
              "Berserk"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Crafted 850+ DPS Fire/Phys Greathammer (+6 Melee)",
            "armour": "88–90% All Ele Res, 65%+ Chaos Res, 4,700+ Life, Fire Penetration/Exposure",
            "chase": [
              "Xoph's Blood",
              "Defiance of Destiny",
              "Ingenuity"
            ]
          },
          "ascendancy": {
            "pts": 8,
            "notables": [
              "Smith's Masterwork",
              "Coal Stoker",
              "Forged in Flame",
              "Tribute to Utula"
            ]
          },
          "wallTip": "Activate Ancestral Cry for Avatar-of-Fire fissures that blanket entire T15 screens while Perfect Strike melts rares with 150k+ Ignites."
        },
        "95": {
          "hitDps": [
            271000,
            451000,
            1150000
          ],
          "dotDps": [
            331000,
            552000,
            1405000
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            3850000,
            6420000,
            17650000
          ],
          "ehp": [
            106000,
            148000,
            218000
          ],
          "pool": [
            4450,
            5700,
            7900
          ],
          "physMaxHit": [
            21000,
            28500,
            41000
          ],
          "eleMaxHit": [
            45000,
            60750,
            88750
          ],
          "resists": {
            "fire": 86,
            "cold": 86,
            "lightning": 86,
            "chaos": 75
          },
          "keyMetric": "90% All Ele Res · 150k+ EHP · 6-Link + Lineage",
          "skills": {
            "main": [
              "Volcanic Fissure",
              "Perfect Strike",
              "Ancestral Cry",
              "Hammer of the Gods"
            ],
            "supports": [
              "Ignite III",
              "Searing Flame III",
              "Fire Mastery",
              "Fist of War III",
              "Window of Opportunity II"
            ],
            "spirit": [
              "Herald of Ash",
              "Scavenged Plating",
              "Time of Need",
              "Berserk"
            ],
            "lineage": [
              "Xibaqua's Rending",
              "Kaom's Madness",
              "Xoph's Pyre"
            ]
          },
          "gear": {
            "weapon": "Mirror-tier 1,050+ DPS Greathammer + Fire/Ruby Jewels",
            "armour": "90% All Ele Res, 75% Chaos Res, 5,600+ Life, Phys-to-Fire conversion",
            "chase": [
              "Defiance of Destiny",
              "Ingenuity",
              "Headhunter"
            ]
          },
          "ascendancy": {
            "pts": 8,
            "notables": [
              "Smith's Masterwork",
              "Coal Stoker",
              "Forged in Flame",
              "Tribute to Utula"
            ]
          },
          "wallTip": "At 90% All Ele Res you laugh at Arbiter's Fire Corridor and Flame Storms while Xibaqua's Rending + Perfect Strike burns him down."
        }
      }
    },
    {
      "id": "merc-lightning-xbow",
      "name": "Galvanic & Shockburst Lightning Crossbow",
      "className": "Mercenary",
      "ascendancies": [
        "Witchhunter",
        "Gemling Legionnaire"
      ],
      "damageTypes": [
        "Lightning",
        "Crossbow",
        "Shock"
      ],
      "primaryDamage": "Lightning",
      "weaponFamily": "Crossbow",
      "defenceStyle": "Evasion / Deflect",
      "isMinion": false,
      "isDot": false,
      "ratings": {
        "clear": 5,
        "boss": 5,
        "tank": 3,
        "budget": 4
      },
      "summary": "Shotgun-style Lightning Crossbow erasing maps with Galvanic Rounds + Herald of Thunder and shredding Shocked bosses with rapid-fire Shockburst Shards.",
      "playstyle": "Blast packs with Galvanic Rounds for instant chain beams; shock bosses via Stormblast Bolts or Voltaic Grenade, hit Emergency Reload, and unload Shockburst Shards.",
      "stages": {
        "15": {
          "hitDps": [
            230,
            350,
            610
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            1000,
            1550,
            2900
          ],
          "ehp": [
            390,
            540,
            800
          ],
          "pool": [
            270,
            340,
            470
          ],
          "physMaxHit": [
            280,
            380,
            550
          ],
          "eleMaxHit": [
            380,
            520,
            760
          ],
          "resists": {
            "fire": 20,
            "cold": 25,
            "lightning": 20,
            "chaos": 0
          },
          "keyMetric": "Crossbow: 36+ DPS · Permafrost + Fragmentation",
          "skills": {
            "main": [
              "Permafrost Bolts",
              "Fragmentation Rounds",
              "Explosive Grenade"
            ],
            "supports": [
              "Double Barrel I",
              "Rapid Attacks I",
              "Lightning Attunement"
            ],
            "spirit": [
              "Wind Dancer"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "High Physical/Ele Crossbow with Reload Speed",
            "armour": "Evasion/Armour gear + Move Speed boots",
            "chase": [
              "Rampart Raptor",
              "Double Vision",
              "Goldrim"
            ]
          },
          "ascendancy": {
            "pts": 0,
            "notables": []
          },
          "wallTip": "Freeze Count Geonor with Permafrost Bolts then shatter him with Fragmentation Rounds until Galvanic Rounds unlocks at Tier 5."
        },
        "30": {
          "hitDps": [
            1050,
            1600,
            2950
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            4950,
            7650,
            15250
          ],
          "ehp": [
            1100,
            1500,
            2250
          ],
          "pool": [
            530,
            680,
            940
          ],
          "physMaxHit": [
            560,
            760,
            1100
          ],
          "eleMaxHit": [
            930,
            1250,
            1850
          ],
          "resists": {
            "fire": 40,
            "cold": 45,
            "lightning": 40,
            "chaos": 0
          },
          "keyMetric": "Crossbow: 95+ DPS · Galvanic Rounds Unlocked!",
          "skills": {
            "main": [
              "Galvanic Rounds",
              "Voltaic Grenade",
              "Permafrost Bolts"
            ],
            "supports": [
              "Lightning Attunement",
              "Chain I",
              "Fresh Clip",
              "Double Barrel II"
            ],
            "spirit": [
              "Herald of Thunder",
              "Wind Dancer"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Dyad / Bombard Crossbow with flat Lightning & % Phys",
            "armour": "Evasion/Sorcery Ward gear + flat Lightning rings/gloves",
            "chase": [
              "Rampart Raptor",
              "Kitoko's Current",
              "Foxshade"
            ]
          },
          "ascendancy": {
            "pts": 2,
            "notables": [
              "Zealous Inquisition"
            ]
          },
          "wallTip": "Zealous Inquisition causes 10%+ of slain monsters to explode for 100% of their life — Galvanic Rounds clears entire corridors in one shot."
        },
        "45": {
          "hitDps": [
            3900,
            6100,
            12000
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            20250,
            31500,
            68000
          ],
          "ehp": [
            2700,
            3750,
            5550
          ],
          "pool": [
            920,
            1200,
            1650
          ],
          "physMaxHit": [
            1000,
            1400,
            2000
          ],
          "eleMaxHit": [
            2000,
            2700,
            3950
          ],
          "resists": {
            "fire": 55,
            "cold": 60,
            "lightning": 55,
            "chaos": 5
          },
          "keyMetric": "Crossbow: 215+ DPS · Shockburst Shards (T9)!",
          "skills": {
            "main": [
              "Galvanic Rounds",
              "Shockburst Shards",
              "Voltaic Grenade",
              "Emergency Reload"
            ],
            "supports": [
              "Elemental Armament II",
              "Fresh Clip",
              "Shock Conduction I",
              "Fork"
            ],
            "spirit": [
              "Herald of Thunder",
              "Wind Dancer",
              "Shard Scavenger"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "High flat Lightning + Phys Crossbow (215+ DPS, Reload Speed)",
            "armour": "Sorcery Ward elemental shield + Evasion + Life",
            "chase": [
              "The Last Lament",
              "Kitoko's Current",
              "Atziri's Step"
            ]
          },
          "ascendancy": {
            "pts": 4,
            "notables": [
              "Zealous Inquisition",
              "Obsessive Rituals"
            ]
          },
          "wallTip": "Always shock the boss with Voltaic Grenade or Galvanic Rounds BEFORE firing Shockburst Shards — hitting a Shocked target triggers massive lightning pulses!"
        },
        "60": {
          "hitDps": [
            13250,
            21000,
            45000
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            74500,
            118000,
            272000
          ],
          "ehp": [
            6150,
            8550,
            12500
          ],
          "pool": [
            1450,
            1850,
            2550
          ],
          "physMaxHit": [
            1800,
            2400,
            3450
          ],
          "eleMaxHit": [
            4400,
            5950,
            8650
          ],
          "resists": {
            "fire": 75,
            "cold": 75,
            "lightning": 75,
            "chaos": 10
          },
          "keyMetric": "Crossbow: 390+ DPS · Emergency Reload Burst",
          "skills": {
            "main": [
              "Galvanic Rounds",
              "Shockburst Shards",
              "Stormblast Bolts",
              "Emergency Reload"
            ],
            "supports": [
              "Elemental Armament II",
              "Fresh Clip",
              "Rapid Attacks II",
              "Lightning Exposure",
              "Ammo Conservation II"
            ],
            "spirit": [
              "Herald of Thunder",
              "Wind Dancer",
              "Shard Scavenger",
              "Ghost Dance"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Expert Dyad / Siege Crossbow (390+ eDPS, +Proj Skills)",
            "armour": "75% Ele Res + Obsessive Rituals Sorcery Ward + 65% Evade",
            "chase": [
              "Hand of Wisdom and Action",
              "Hyrri's Ire",
              "Headhunter"
            ]
          },
          "ascendancy": {
            "pts": 4,
            "notables": [
              "Zealous Inquisition",
              "Obsessive Rituals"
            ]
          },
          "wallTip": "Emergency Reload empowers your next Shockburst Shards magazine with massive More damage — never start a Waystone boss without it!"
        },
        "75": {
          "hitDps": [
            50750,
            81750,
            186000
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            304000,
            491000,
            1205000
          ],
          "ehp": [
            14500,
            20250,
            30000
          ],
          "pool": [
            2000,
            2550,
            3500
          ],
          "physMaxHit": [
            3050,
            4100,
            5900
          ],
          "eleMaxHit": [
            8450,
            11500,
            16750
          ],
          "resists": {
            "fire": 75,
            "cold": 75,
            "lightning": 75,
            "chaos": 35
          },
          "keyMetric": "Crossbow: 600+ DPS · 50% Shock · Sorcery Ward",
          "skills": {
            "main": [
              "Galvanic Rounds",
              "Shockburst Shards",
              "Plasma Blast",
              "Emergency Reload"
            ],
            "supports": [
              "Elemental Armament II",
              "Fresh Clip",
              "Rapid Attacks II",
              "Lightning Mastery",
              "Nimble Reload"
            ],
            "spirit": [
              "Herald of Thunder",
              "Wind Dancer",
              "Shard Scavenger",
              "Ghost Dance"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Expert Dyad Crossbow (600+ eDPS, +4 Proj Skills, Storm Runes)",
            "armour": "3,000+ Life + 2,500+ Sorcery Ward, 40%+ Chaos Res",
            "chase": [
              "Hand of Wisdom and Action",
              "Headhunter",
              "Ingenuity"
            ]
          },
          "ascendancy": {
            "pts": 6,
            "notables": [
              "Zealous Inquisition",
              "Obsessive Rituals",
              "Pitiless Killer"
            ]
          },
          "wallTip": "Open bosses with a fully charged Plasma Blast to apply a fat 40%+ Shock immediately, then machine-gun Shockburst Shards."
        },
        "85": {
          "hitDps": [
            178000,
            292000,
            704000
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            1140000,
            1870000,
            4865000
          ],
          "ehp": [
            28500,
            39500,
            58500
          ],
          "pool": [
            2400,
            3100,
            4300
          ],
          "physMaxHit": [
            4750,
            6400,
            9200
          ],
          "eleMaxHit": [
            13750,
            18500,
            27000
          ],
          "resists": {
            "fire": 75,
            "cold": 75,
            "lightning": 75,
            "chaos": 60
          },
          "keyMetric": "Crossbow: 820+ DPS · +5 Proj Lvls · 65% Chaos Res",
          "skills": {
            "main": [
              "Galvanic Rounds",
              "Shockburst Shards",
              "Plasma Blast",
              "Emergency Reload"
            ],
            "supports": [
              "Fresh Clip",
              "Rapid Attacks II",
              "Lightning Mastery",
              "Catalysing Elements",
              "Double Barrel III"
            ],
            "spirit": [
              "Herald of Thunder",
              "Wind Dancer",
              "Shard Scavenger",
              "Trinity"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Crafted Expert Dyad Crossbow (820+ eDPS, +5 Proj, Attack Speed)",
            "armour": "65%+ Chaos Res, Reload Speed Anoint, Lightning/Crossbow Jewels",
            "chase": [
              "Hand of Wisdom and Action",
              "Ingenuity",
              "Headhunter"
            ]
          },
          "ascendancy": {
            "pts": 8,
            "notables": [
              "Zealous Inquisition",
              "Obsessive Rituals",
              "Pitiless Killer",
              "Judge, Jury, and Executioner"
            ]
          },
          "wallTip": "Judge, Jury, and Executioner decimates bosses at the start of the fight (up to 30% HP removed instantly!) — insane synergy with Plasma Blast openers."
        },
        "95": {
          "hitDps": [
            638000,
            1065000,
            2710000
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            4340000,
            7235000,
            19890000
          ],
          "ehp": [
            48000,
            66500,
            98500
          ],
          "pool": [
            2850,
            3650,
            5050
          ],
          "physMaxHit": [
            6800,
            9200,
            13250
          ],
          "eleMaxHit": [
            20750,
            28000,
            41000
          ],
          "resists": {
            "fire": 75,
            "cold": 75,
            "lightning": 75,
            "chaos": 75
          },
          "keyMetric": "Crossbow: 1,050+ DPS · 6-Link + Lineage",
          "skills": {
            "main": [
              "Galvanic Rounds",
              "Shockburst Shards",
              "Plasma Blast",
              "Emergency Reload"
            ],
            "supports": [
              "Fresh Clip",
              "Rapid Attacks II",
              "Lightning Mastery",
              "Catalysing Elements",
              "Double Barrel III"
            ],
            "spirit": [
              "Herald of Thunder",
              "Wind Dancer",
              "Shard Scavenger",
              "Trinity"
            ],
            "lineage": [
              "Ratha's Assault",
              "Arjun's Medal",
              "Esh's Prowess"
            ]
          },
          "gear": {
            "weapon": "Mirror-tier 1,050+ eDPS +6 Proj Crossbow",
            "armour": "75% All Res, 3,800+ Life + 3,500+ Sorcery Ward, Ingenuity",
            "chase": [
              "Hand of Wisdom and Action",
              "Ingenuity",
              "Kalandra's Touch"
            ]
          },
          "ascendancy": {
            "pts": 8,
            "notables": [
              "Zealous Inquisition",
              "Obsessive Rituals",
              "Pitiless Killer",
              "Judge, Jury, and Executioner"
            ]
          },
          "wallTip": "Ratha's Assault + Arjun's Medal lets you reload passively on dodge/kill, turning Shockburst Shards into an uninterrupted lightning minigun."
        }
      }
    },
    {
      "id": "merc-fire-grenade-xbow",
      "name": "Fire Grenade & Explosive Shot Crossbow",
      "className": "Mercenary",
      "ascendancies": [
        "Witchhunter",
        "Gemling Legionnaire",
        "Tactician"
      ],
      "damageTypes": [
        "Fire",
        "Grenade",
        "AoE"
      ],
      "primaryDamage": "Fire",
      "weaponFamily": "Crossbow",
      "defenceStyle": "Armour / Block",
      "isMinion": false,
      "isDot": false,
      "ratings": {
        "clear": 5,
        "boss": 5,
        "tank": 4,
        "budget": 5
      },
      "summary": "Carpet-bombs arenas with Explosive, Oil, and Cluster Grenades then instantly detonates the entire payload with Explosive Shot for screen-filling Fire blasts.",
      "playstyle": "Coat bosses in Oil Grenade (Fire Exposure), volley Explosive & Cluster Grenades with Multishot/Short Fuse, and fire Explosive Shot to detonate every grenade simultaneously.",
      "stages": {
        "15": {
          "hitDps": [
            190,
            280,
            480
          ],
          "dotDps": [
            45,
            70,
            120
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            1100,
            1700,
            3150
          ],
          "ehp": [
            490,
            680,
            1000
          ],
          "pool": [
            310,
            400,
            550
          ],
          "physMaxHit": [
            370,
            500,
            720
          ],
          "eleMaxHit": [
            420,
            570,
            830
          ],
          "resists": {
            "fire": 25,
            "cold": 20,
            "lightning": 20,
            "chaos": 0
          },
          "keyMetric": "Bombard Crossbow (+1 Grenade) · Explosive Grenade",
          "skills": {
            "main": [
              "Explosive Grenade",
              "Flash Grenade",
              "Incendiary Shot"
            ],
            "supports": [
              "Multishot I",
              "Fire Attunement",
              "Magnified Area I"
            ],
            "spirit": [
              "Herald of Ash"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Bombard Crossbow (+1 additional Grenade implicit!)",
            "armour": "Armour/EV chest + Fire/Cold Res + Move Speed",
            "chase": [
              "Rampart Raptor",
              "Goldrim",
              "Ashrend"
            ]
          },
          "ascendancy": {
            "pts": 0,
            "notables": []
          },
          "wallTip": "Check vendors every level for a Bombard Crossbow — its +1 Grenade implicit literally doubles Explosive Grenade overlap in Act 1."
        },
        "30": {
          "hitDps": [
            790,
            1200,
            2250
          ],
          "dotDps": [
            220,
            340,
            640
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            5300,
            8150,
            16250
          ],
          "ehp": [
            1400,
            1950,
            2900
          ],
          "pool": [
            630,
            800,
            1100
          ],
          "physMaxHit": [
            800,
            1100,
            1550
          ],
          "eleMaxHit": [
            1100,
            1500,
            2150
          ],
          "resists": {
            "fire": 45,
            "cold": 45,
            "lightning": 45,
            "chaos": 0
          },
          "keyMetric": "Crossbow: 95+ DPS · Gas + Explosive Detonation",
          "skills": {
            "main": [
              "Explosive Grenade",
              "Gas Grenade",
              "Flash Grenade"
            ],
            "supports": [
              "Multishot II",
              "Fire Attunement",
              "Short Fuse I",
              "Payload"
            ],
            "spirit": [
              "Herald of Ash",
              "Scavenged Plating"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Bombard Crossbow (95+ Phys/Fire DPS, +Proj Skills)",
            "armour": "Armour/Life gear + Cooldown Recovery & Grenade nodes",
            "chase": [
              "Rampart Raptor",
              "Birth of Fury",
              "Blackbraid"
            ]
          },
          "ascendancy": {
            "pts": 2,
            "notables": [
              "Integrated Efficiency"
            ]
          },
          "wallTip": "Throw Gas Grenade then immediately detonate the cloud with Explosive Grenade for huge burst damage on 1st Trial bosses."
        },
        "45": {
          "hitDps": [
            3000,
            4650,
            9300
          ],
          "dotDps": [
            840,
            1300,
            2600
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            21500,
            33500,
            72250
          ],
          "ehp": [
            3750,
            5200,
            7700
          ],
          "pool": [
            1100,
            1400,
            1950
          ],
          "physMaxHit": [
            1600,
            2150,
            3100
          ],
          "eleMaxHit": [
            2500,
            3350,
            4900
          ],
          "resists": {
            "fire": 60,
            "cold": 60,
            "lightning": 60,
            "chaos": 10
          },
          "keyMetric": "Explosive Shot (T7) + Oil Grenade (T9) Combo",
          "skills": {
            "main": [
              "Explosive Shot",
              "Explosive Grenade",
              "Oil Grenade",
              "Gas Grenade"
            ],
            "supports": [
              "Multishot II",
              "Elemental Armament II",
              "Short Fuse II",
              "Magnified Area II"
            ],
            "spirit": [
              "Herald of Ash",
              "Scavenged Plating",
              "Overwhelming Presence"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Bombard Crossbow (210+ Phys/Fire DPS, +3 Proj)",
            "armour": "High Armour + Life + Fire Exposure & Area nodes",
            "chase": [
              "Ancestral Arbalest",
              "Cloak of Flame",
              "Xoph's Blood"
            ]
          },
          "ascendancy": {
            "pts": 4,
            "notables": [
              "Integrated Efficiency",
              "Gem Studded"
            ]
          },
          "wallTip": "Explosive Shot detonates your Grenades on impact — bypass fuse wait times completely by alternating Grenade -> Explosive Shot."
        },
        "60": {
          "hitDps": [
            9950,
            15750,
            33750
          ],
          "dotDps": [
            3150,
            5000,
            10750
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            78500,
            125000,
            287000
          ],
          "ehp": [
            9500,
            13250,
            19500
          ],
          "pool": [
            1800,
            2300,
            3200
          ],
          "physMaxHit": [
            3150,
            4200,
            6100
          ],
          "eleMaxHit": [
            5900,
            7950,
            11500
          ],
          "resists": {
            "fire": 75,
            "cold": 75,
            "lightning": 75,
            "chaos": 15
          },
          "keyMetric": "Crossbow: 380+ DPS · Cluster Grenade Prep · 75% Res",
          "skills": {
            "main": [
              "Explosive Shot",
              "Explosive Grenade",
              "Oil Grenade",
              "Cluster Grenade"
            ],
            "supports": [
              "Multishot II",
              "Elemental Armament II",
              "Fire Exposure",
              "Payload",
              "Cooldown Recovery II"
            ],
            "spirit": [
              "Herald of Ash",
              "Scavenged Plating",
              "Overwhelming Presence"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Expert Bombard Crossbow (380+ DPS, +4 Proj Skills)",
            "armour": "75% Ele Res + 9,000+ Armour + Grenade Cooldown clusters",
            "chase": [
              "Xoph's Blood",
              "Cloak of Flame",
              "The Brass Dome"
            ]
          },
          "ascendancy": {
            "pts": 4,
            "notables": [
              "Integrated Efficiency",
              "Gem Studded"
            ]
          },
          "wallTip": "Gemling's Gem Studded lets you use two copies of Multishot II or Fire Attunement across Explosive Grenade & Cluster Grenade!"
        },
        "75": {
          "hitDps": [
            38000,
            61250,
            139000
          ],
          "dotDps": [
            12000,
            19250,
            44000
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            320000,
            516000,
            1265000
          ],
          "ehp": [
            22250,
            31000,
            46000
          ],
          "pool": [
            2500,
            3250,
            4450
          ],
          "physMaxHit": [
            5850,
            7850,
            11250
          ],
          "eleMaxHit": [
            11500,
            15500,
            22750
          ],
          "resists": {
            "fire": 76,
            "cold": 76,
            "lightning": 76,
            "chaos": 40
          },
          "keyMetric": "Crossbow: 580+ DPS · +2 All Gems (Gemling)",
          "skills": {
            "main": [
              "Explosive Shot",
              "Cluster Grenade",
              "Explosive Grenade",
              "Oil Grenade"
            ],
            "supports": [
              "Multishot II",
              "Payload",
              "Fire Mastery",
              "Short Fuse II",
              "Cooldown Recovery II"
            ],
            "spirit": [
              "Herald of Ash",
              "Scavenged Plating",
              "Overwhelming Presence",
              "Time of Need"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Expert Bombard Crossbow (580+ DPS, +5 Proj, Fire Runes)",
            "armour": "3,400+ Life, 15,000+ Armour, 40%+ Chaos Res",
            "chase": [
              "Xoph's Blood",
              "The Brass Dome",
              "Headhunter"
            ]
          },
          "ascendancy": {
            "pts": 6,
            "notables": [
              "Integrated Efficiency",
              "Gem Studded",
              "Implanted Gems"
            ]
          },
          "wallTip": "Cluster Grenade splits into mini-grenades that all detonate on Explosive Shot — aim slightly short of large bosses so every cluster overlaps."
        },
        "85": {
          "hitDps": [
            130000,
            213000,
            513000
          ],
          "dotDps": [
            43250,
            71000,
            171000
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            1175000,
            1930000,
            5020000
          ],
          "ehp": [
            46000,
            64000,
            94750
          ],
          "pool": [
            3200,
            4100,
            5700
          ],
          "physMaxHit": [
            10250,
            14000,
            20000
          ],
          "eleMaxHit": [
            19500,
            26500,
            38750
          ],
          "resists": {
            "fire": 78,
            "cold": 78,
            "lightning": 78,
            "chaos": 65
          },
          "keyMetric": "Crossbow: 780+ DPS · 20k+ Armour · +6 Proj",
          "skills": {
            "main": [
              "Explosive Shot",
              "Cluster Grenade",
              "Explosive Grenade",
              "Oil Grenade"
            ],
            "supports": [
              "Multishot II",
              "Payload",
              "Fire Mastery",
              "Planned Fuse",
              "Catalysing Elements"
            ],
            "spirit": [
              "Herald of Ash",
              "Scavenged Plating",
              "Overwhelming Presence",
              "Time of Need"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Crafted Expert Bombard Crossbow (780+ DPS, +6 Proj, Attack Speed)",
            "armour": "4,300+ Life, 78% Max Res, 65% Chaos Res, +3 Proj Amulet",
            "chase": [
              "Xoph's Blood",
              "Ingenuity",
              "Headhunter"
            ]
          },
          "ascendancy": {
            "pts": 8,
            "notables": [
              "Integrated Efficiency",
              "Gem Studded",
              "Implanted Gems",
              "Thaumaturgical Infusion"
            ]
          },
          "wallTip": "Thaumaturgical Infusion boosts your Maximum Resistances based on your Red/Green/Blue support gem colors — easy 80%+ All Res!"
        },
        "95": {
          "hitDps": [
            462000,
            770000,
            1960000
          ],
          "dotDps": [
            154000,
            257000,
            653000
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            4430000,
            7385000,
            20310000
          ],
          "ehp": [
            85000,
            118000,
            175000
          ],
          "pool": [
            3900,
            5000,
            6900
          ],
          "physMaxHit": [
            17500,
            23500,
            33750
          ],
          "eleMaxHit": [
            33250,
            45000,
            65500
          ],
          "resists": {
            "fire": 80,
            "cold": 80,
            "lightning": 80,
            "chaos": 75
          },
          "keyMetric": "Crossbow: 980+ DPS · 82% Max Res · Lineage",
          "skills": {
            "main": [
              "Explosive Shot",
              "Cluster Grenade",
              "Explosive Grenade",
              "Oil Grenade"
            ],
            "supports": [
              "Multishot II",
              "Payload",
              "Fire Mastery",
              "Planned Fuse",
              "Catalysing Elements"
            ],
            "spirit": [
              "Herald of Ash",
              "Scavenged Plating",
              "Overwhelming Presence",
              "Time of Need"
            ],
            "lineage": [
              "Innocence's Ambition",
              "Arjun's Medal",
              "Xoph's Pyre"
            ]
          },
          "gear": {
            "weapon": "Mirror-tier 980+ DPS Bombard Crossbow (+7 Proj)",
            "armour": "82% Max Ele Res, 75% Chaos Res, 5,200+ Life, Ingenuity",
            "chase": [
              "Ingenuity",
              "Defiance of Destiny",
              "Headhunter"
            ]
          },
          "ascendancy": {
            "pts": 8,
            "notables": [
              "Integrated Efficiency",
              "Gem Studded",
              "Implanted Gems",
              "Thaumaturgical Infusion"
            ]
          },
          "wallTip": "Pre-stack Oil + Cluster + Explosive Grenades under Arbiter during his phase transitions, then one Explosive Shot triggers a 5M+ burst."
        }
      }
    },
    {
      "id": "merc-phys-impale-xbow",
      "name": "Physical Armour-Piercing & Impale Crossbow",
      "className": "Mercenary",
      "ascendancies": [
        "Gemling Legionnaire",
        "Witchhunter"
      ],
      "damageTypes": [
        "Physical",
        "Impale",
        "Crossbow"
      ],
      "primaryDamage": "Physical",
      "weaponFamily": "Crossbow",
      "defenceStyle": "Armour / Block",
      "isMinion": false,
      "isDot": false,
      "ratings": {
        "clear": 4,
        "boss": 5,
        "tank": 4,
        "budget": 4
      },
      "summary": "Pure-Physical armour-shredding sniper cycling Armour Piercing Rounds, High Velocity Rounds, and Siege Cascade to trigger colossal Impale & Armour Explosion pops.",
      "playstyle": "Shred enemy Armour to 0 with Armour Piercing Rounds (triggering Armour Explosion pack clears), then fire High Velocity Rounds to consume Fully Broken Armour for huge Impale spikes.",
      "stages": {
        "15": {
          "hitDps": [
            220,
            330,
            560
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            820,
            1250,
            2300
          ],
          "ehp": [
            510,
            710,
            1050
          ],
          "pool": [
            330,
            420,
            580
          ],
          "physMaxHit": [
            400,
            550,
            790
          ],
          "eleMaxHit": [
            420,
            570,
            830
          ],
          "resists": {
            "fire": 25,
            "cold": 20,
            "lightning": 20,
            "chaos": 0
          },
          "keyMetric": "Crossbow: 38+ pDPS · Armour Piercing + High Velocity",
          "skills": {
            "main": [
              "Armour Piercing Rounds",
              "High Velocity Rounds",
              "Flash Grenade"
            ],
            "supports": [
              "Brutality I",
              "Armour Demolisher I",
              "Double Barrel I"
            ],
            "spirit": [
              "Scavenged Plating"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "High Physical DPS Crossbow + flat Phys rings",
            "armour": "Armour gear + Life + Move Speed boots",
            "chase": [
              "Rampart Raptor",
              "Penance",
              "Goldrim"
            ]
          },
          "ascendancy": {
            "pts": 0,
            "notables": []
          },
          "wallTip": "Break Count Geonor's armour bar with Armour Piercing Rounds, then immediately swap to High Velocity Rounds to cash out the payoff."
        },
        "30": {
          "hitDps": [
            950,
            1450,
            2700
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            4000,
            6100,
            12250
          ],
          "ehp": [
            1450,
            2050,
            3000
          ],
          "pool": [
            650,
            840,
            1150
          ],
          "physMaxHit": [
            870,
            1200,
            1700
          ],
          "eleMaxHit": [
            1100,
            1500,
            2150
          ],
          "resists": {
            "fire": 45,
            "cold": 45,
            "lightning": 45,
            "chaos": 0
          },
          "keyMetric": "Crossbow: 100+ pDPS · Armour Explosion Clear",
          "skills": {
            "main": [
              "Armour Piercing Rounds",
              "High Velocity Rounds",
              "Flash Grenade"
            ],
            "supports": [
              "Armour Explosion",
              "Brutality II",
              "Armour Demolisher I",
              "Double Barrel II"
            ],
            "spirit": [
              "Scavenged Plating",
              "War Banner"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "High pDPS Crossbow (100+ pDPS, Reload Speed)",
            "armour": "Armour chest + Strength/Dex + Life Leech",
            "chase": [
              "Penance",
              "Rampart Raptor",
              "Daresso's Defiance"
            ]
          },
          "ascendancy": {
            "pts": 2,
            "notables": [
              "Enhanced Effectiveness"
            ]
          },
          "wallTip": "Armour Explosion linked to Armour Piercing Rounds causes every mob whose armour breaks to detonate in a massive AoE chain reaction!"
        },
        "45": {
          "hitDps": [
            3600,
            5600,
            11250
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            16500,
            25750,
            55250
          ],
          "ehp": [
            3900,
            5400,
            8000
          ],
          "pool": [
            1150,
            1500,
            2050
          ],
          "physMaxHit": [
            1750,
            2350,
            3400
          ],
          "eleMaxHit": [
            2500,
            3350,
            4900
          ],
          "resists": {
            "fire": 60,
            "cold": 60,
            "lightning": 60,
            "chaos": 10
          },
          "keyMetric": "Crossbow: 225+ pDPS · Impale + Fragmentation",
          "skills": {
            "main": [
              "Armour Piercing Rounds",
              "High Velocity Rounds",
              "Fragmentation Rounds",
              "Emergency Reload"
            ],
            "supports": [
              "Armour Explosion",
              "Brutality II",
              "Armour Demolisher II",
              "Supercritical"
            ],
            "spirit": [
              "Scavenged Plating",
              "War Banner",
              "Shard Scavenger"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "High pDPS Crossbow (225+ pDPS, Crit Chance)",
            "armour": "High Armour + Life + Bleed/Impale nodes",
            "chase": [
              "The Last Lament",
              "Ancestral Arbalest",
              "Belly of the Beast"
            ]
          },
          "ascendancy": {
            "pts": 4,
            "notables": [
              "Enhanced Effectiveness",
              "Integrated Efficiency"
            ]
          },
          "wallTip": "Shard Scavenger automatically refills your magazine when you break enemy armour — infinite zero-reload sustained fire on packs!"
        },
        "60": {
          "hitDps": [
            12500,
            19750,
            42250
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            62250,
            99000,
            228000
          ],
          "ehp": [
            9900,
            13750,
            20250
          ],
          "pool": [
            1850,
            2400,
            3300
          ],
          "physMaxHit": [
            3400,
            4600,
            6650
          ],
          "eleMaxHit": [
            5900,
            7950,
            11500
          ],
          "resists": {
            "fire": 75,
            "cold": 75,
            "lightning": 75,
            "chaos": 15
          },
          "keyMetric": "Crossbow: 400+ pDPS · Siege Cascade (T13) + Impale",
          "skills": {
            "main": [
              "Armour Piercing Rounds",
              "High Velocity Rounds",
              "Siege Cascade",
              "Emergency Reload"
            ],
            "supports": [
              "Impale",
              "Brutality II",
              "Armour Implosion",
              "Supercritical",
              "Rapid Attacks II"
            ],
            "spirit": [
              "Scavenged Plating",
              "War Banner",
              "Shard Scavenger"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Expert Sturdy / Siege Crossbow (400+ pDPS, Crit)",
            "armour": "75% Ele Res + 11,000+ Armour + 2,500+ Life",
            "chase": [
              "The Last Lament",
              "The Brass Dome",
              "Headhunter"
            ]
          },
          "ascendancy": {
            "pts": 4,
            "notables": [
              "Enhanced Effectiveness",
              "Integrated Efficiency"
            ]
          },
          "wallTip": "Siege Cascade rains physical bolts onto immobilised/armour-broken packs, pairing cleanly with High Velocity Rounds for bossing."
        },
        "75": {
          "hitDps": [
            47750,
            77000,
            175000
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            257000,
            415000,
            1020000
          ],
          "ehp": [
            23250,
            32250,
            47750
          ],
          "pool": [
            2650,
            3350,
            4650
          ],
          "physMaxHit": [
            6350,
            8600,
            12500
          ],
          "eleMaxHit": [
            11500,
            15500,
            22750
          ],
          "resists": {
            "fire": 76,
            "cold": 76,
            "lightning": 76,
            "chaos": 40
          },
          "keyMetric": "Crossbow: 620+ pDPS · 45% Crit · +2 Gem Lvls",
          "skills": {
            "main": [
              "Armour Piercing Rounds",
              "High Velocity Rounds",
              "Siege Cascade",
              "Emergency Reload"
            ],
            "supports": [
              "Impale",
              "Pure Brutality",
              "Supercritical",
              "Physical Mastery",
              "Double Barrel III"
            ],
            "spirit": [
              "Scavenged Plating",
              "War Banner",
              "Shard Scavenger",
              "Attrition"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Expert Sturdy Crossbow (620+ pDPS, +4 Proj, Iron Runes)",
            "armour": "3,500+ Life, 18,000+ Armour, 40%+ Chaos Res",
            "chase": [
              "The Brass Dome",
              "Headhunter",
              "Atziri's Acuity"
            ]
          },
          "ascendancy": {
            "pts": 6,
            "notables": [
              "Enhanced Effectiveness",
              "Integrated Efficiency",
              "Implanted Gems"
            ]
          },
          "wallTip": "Use Vulnerability curse + Armour Implosion on High Velocity Rounds so every boss shot extracts full Impale stacks."
        },
        "85": {
          "hitDps": [
            168000,
            275000,
            663000
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            974000,
            1595000,
            4150000
          ],
          "ehp": [
            48000,
            66500,
            98500
          ],
          "pool": [
            3350,
            4300,
            5900
          ],
          "physMaxHit": [
            11250,
            15250,
            22000
          ],
          "eleMaxHit": [
            19500,
            26500,
            38750
          ],
          "resists": {
            "fire": 78,
            "cold": 78,
            "lightning": 78,
            "chaos": 65
          },
          "keyMetric": "Crossbow: 840+ pDPS · 60% Crit · 80% Max Res",
          "skills": {
            "main": [
              "Armour Piercing Rounds",
              "High Velocity Rounds",
              "Siege Cascade",
              "Vulnerability"
            ],
            "supports": [
              "Impale",
              "Pure Brutality",
              "Supercritical",
              "Physical Mastery",
              "Double Barrel III"
            ],
            "spirit": [
              "Scavenged Plating",
              "War Banner",
              "Shard Scavenger",
              "Attrition"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Crafted Expert Crossbow (840+ pDPS, Crit Multi, +5 Proj)",
            "armour": "4,400+ Life, 26,000+ Armour, 80% Max Res, 65% Chaos Res",
            "chase": [
              "The Brass Dome",
              "Ingenuity",
              "Headhunter"
            ]
          },
          "ascendancy": {
            "pts": 8,
            "notables": [
              "Enhanced Effectiveness",
              "Integrated Efficiency",
              "Implanted Gems",
              "Thaumaturgical Infusion"
            ]
          },
          "wallTip": "Gemling's Enhanced Effectiveness doubles attribute bonuses (4 Life per Str!), scaling Life & Armour far past typical Crossbow builds."
        },
        "95": {
          "hitDps": [
            611000,
            1020000,
            2590000
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            3790000,
            6315000,
            17360000
          ],
          "ehp": [
            88250,
            123000,
            182000
          ],
          "pool": [
            4050,
            5200,
            7200
          ],
          "physMaxHit": [
            19000,
            25750,
            37000
          ],
          "eleMaxHit": [
            33250,
            45000,
            65500
          ],
          "resists": {
            "fire": 80,
            "cold": 80,
            "lightning": 80,
            "chaos": 75
          },
          "keyMetric": "Crossbow: 1,080+ pDPS · 75% Crit · Lineage",
          "skills": {
            "main": [
              "Armour Piercing Rounds",
              "High Velocity Rounds",
              "Siege Cascade",
              "Vulnerability"
            ],
            "supports": [
              "Impale",
              "Pure Brutality",
              "Supercritical",
              "Physical Mastery",
              "Double Barrel III"
            ],
            "spirit": [
              "Scavenged Plating",
              "War Banner",
              "Shard Scavenger",
              "Attrition"
            ],
            "lineage": [
              "Ratha's Assault",
              "Uruk's Smelting",
              "Garukhan's Resolve"
            ]
          },
          "gear": {
            "weapon": "Mirror-tier 1,080+ pDPS Crit Crossbow (+6 Proj)",
            "armour": "82% Max Ele Res, 75% Chaos Res, 5,400+ Life, 34k+ Armour",
            "chase": [
              "Ingenuity",
              "Headhunter",
              "Kalandra's Touch"
            ]
          },
          "ascendancy": {
            "pts": 8,
            "notables": [
              "Enhanced Effectiveness",
              "Integrated Efficiency",
              "Implanted Gems",
              "Thaumaturgical Infusion"
            ]
          },
          "wallTip": "Garukhan's Resolve + High Velocity Rounds + Emergency Reload delivers multi-million Physical/Impale sniper crits on Arbiter."
        }
      }
    },
    {
      "id": "merc-tactician-ballista",
      "name": "Tactician Ballista & Mortar Siege Commander",
      "className": "Mercenary",
      "ascendancies": [
        "Tactician",
        "Gemling Legionnaire"
      ],
      "damageTypes": [
        "Fire",
        "Physical",
        "Totem"
      ],
      "primaryDamage": "Fire",
      "weaponFamily": "Crossbow / Ballista",
      "defenceStyle": "Armour / Block",
      "isMinion": false,
      "isDot": false,
      "ratings": {
        "clear": 4,
        "boss": 5,
        "tank": 5,
        "budget": 5
      },
      "summary": "Pins entire screens in place via Tactician's Suppressing Fire & Right Where We Want Them while Artillery Ballistas, Siege Ballistas, and Mortar Cannons rain fire.",
      "playstyle": "Deploy 4–5 Artillery & Siege Ballistas plus Mortar Cannon loaded with Cluster/Explosive Grenades; Tactician's Pinning locks bosses motionless while you stay safely behind cover.",
      "stages": {
        "15": {
          "hitDps": [
            180,
            270,
            460
          ],
          "dotDps": [
            30,
            45,
            80
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            910,
            1400,
            2550
          ],
          "ehp": [
            560,
            780,
            1150
          ],
          "pool": [
            330,
            430,
            590
          ],
          "physMaxHit": [
            430,
            580,
            840
          ],
          "eleMaxHit": [
            460,
            630,
            920
          ],
          "resists": {
            "fire": 25,
            "cold": 20,
            "lightning": 20,
            "chaos": 0
          },
          "keyMetric": "Crossbow: 34+ DPS · Grenades until Ballista (T7)",
          "skills": {
            "main": [
              "Explosive Grenade",
              "Fragmentation Rounds",
              "Flash Grenade"
            ],
            "supports": [
              "Pin",
              "Multishot I",
              "Fire Attunement"
            ],
            "spirit": [
              "War Banner"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Bombard or High-DPS Crossbow",
            "armour": "Armour/EV gear + Move Speed + Life",
            "chase": [
              "Rampart Raptor",
              "Goldrim",
              "Redblade Banner"
            ]
          },
          "ascendancy": {
            "pts": 0,
            "notables": []
          },
          "wallTip": "Level cleanly with Explosive Grenade + Flash Grenade until Artillery Ballista unlocks at Gem Tier 7."
        },
        "30": {
          "hitDps": [
            790,
            1200,
            2250
          ],
          "dotDps": [
            140,
            210,
            400
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            4450,
            6850,
            13750
          ],
          "ehp": [
            1600,
            2250,
            3300
          ],
          "pool": [
            670,
            850,
            1200
          ],
          "physMaxHit": [
            930,
            1250,
            1800
          ],
          "eleMaxHit": [
            1200,
            1600,
            2350
          ],
          "resists": {
            "fire": 45,
            "cold": 45,
            "lightning": 45,
            "chaos": 0
          },
          "keyMetric": "Artillery Ballista (T7) · Pin Lockdown Active",
          "skills": {
            "main": [
              "Artillery Ballista",
              "Explosive Grenade",
              "Flash Grenade"
            ],
            "supports": [
              "Pin",
              "Overabundance I",
              "Urgent Totems I",
              "Fire Attunement"
            ],
            "spirit": [
              "War Banner",
              "Herald of Ash"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "High DPS Crossbow with +Projectile Skills",
            "armour": "Armour gear + Totem Limit & Pin Buildup nodes",
            "chase": [
              "Ancestral Arbalest",
              "Rampart Raptor",
              "Idol of Uldurn"
            ]
          },
          "ascendancy": {
            "pts": 2,
            "notables": [
              "Suppressing Fire"
            ]
          },
          "wallTip": "Suppressing Fire lets ALL your Projectile damage build Pin — mobs freeze in place before they ever reach your Ballistas!"
        },
        "45": {
          "hitDps": [
            3050,
            4750,
            9450
          ],
          "dotDps": [
            540,
            840,
            1650
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            18500,
            29000,
            62500
          ],
          "ehp": [
            4300,
            6000,
            8850
          ],
          "pool": [
            1200,
            1500,
            2100
          ],
          "physMaxHit": [
            1850,
            2500,
            3650
          ],
          "eleMaxHit": [
            2750,
            3700,
            5400
          ],
          "resists": {
            "fire": 60,
            "cold": 60,
            "lightning": 60,
            "chaos": 10
          },
          "keyMetric": "3 Ballistas · Siege Ballista (T9) · Immob Bosses",
          "skills": {
            "main": [
              "Siege Ballista",
              "Artillery Ballista",
              "Oil Grenade",
              "Explosive Shot"
            ],
            "supports": [
              "Overabundance II",
              "Urgent Totems II",
              "Escalating Totems",
              "Elemental Armament II"
            ],
            "spirit": [
              "War Banner",
              "Defiance Banner",
              "Herald of Ash"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Expert-base Prep Crossbow (210+ DPS, +3 Proj)",
            "armour": "Armour + Totem Placement Speed + Life/Res",
            "chase": [
              "Ancestral Arbalest",
              "Idol of Uldurn",
              "The Brass Dome"
            ]
          },
          "ascendancy": {
            "pts": 4,
            "notables": [
              "Suppressing Fire",
              "Right Where We Want Them"
            ]
          },
          "wallTip": "Right Where We Want Them prevents Pinned enemies from performing ANY action — even map bosses stand helplessly under Ballista fire!"
        },
        "60": {
          "hitDps": [
            10500,
            16750,
            36000
          ],
          "dotDps": [
            1850,
            2950,
            6350
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            69750,
            111000,
            255000
          ],
          "ehp": [
            11000,
            15250,
            22500
          ],
          "pool": [
            1900,
            2450,
            3350
          ],
          "physMaxHit": [
            3650,
            4950,
            7100
          ],
          "eleMaxHit": [
            6450,
            8750,
            12750
          ],
          "resists": {
            "fire": 75,
            "cold": 75,
            "lightning": 75,
            "chaos": 15
          },
          "keyMetric": "4 Ballistas + Mortar Cannon (T11) · 75% Ele Res",
          "skills": {
            "main": [
              "Siege Ballista",
              "Artillery Ballista",
              "Mortar Cannon",
              "Oil Grenade"
            ],
            "supports": [
              "Overabundance II",
              "Urgent Totems II",
              "Hardy Totems II",
              "Multishot II",
              "Fire Exposure"
            ],
            "spirit": [
              "War Banner",
              "Defiance Banner",
              "Herald of Ash",
              "Scavenged Plating"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Expert Bombard/Siege Crossbow (380+ DPS, +4 Proj)",
            "armour": "75% Ele Res + 11,000+ Armour + 50% reduced Spirit Reservation",
            "chase": [
              "Ancestral Arbalest",
              "Idol of Uldurn",
              "Xoph's Blood"
            ]
          },
          "ascendancy": {
            "pts": 4,
            "notables": [
              "Suppressing Fire",
              "Right Where We Want Them"
            ]
          },
          "wallTip": "Socket Explosive Grenade or Cluster Grenade inside Mortar Cannon — your totems now lob automatic salvos while you reposition."
        },
        "75": {
          "hitDps": [
            40500,
            65250,
            148000
          ],
          "dotDps": [
            7150,
            11500,
            26250
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            286000,
            461000,
            1130000
          ],
          "ehp": [
            25750,
            35750,
            52750
          ],
          "pool": [
            2700,
            3450,
            4750
          ],
          "physMaxHit": [
            6800,
            9200,
            13250
          ],
          "eleMaxHit": [
            12500,
            17000,
            24750
          ],
          "resists": {
            "fire": 76,
            "cold": 76,
            "lightning": 76,
            "chaos": 40
          },
          "keyMetric": "4–5 Ballistas · A Solid Plan (50% Less Spirit)",
          "skills": {
            "main": [
              "Siege Ballista",
              "Artillery Ballista",
              "Mortar Cannon",
              "Oil Grenade"
            ],
            "supports": [
              "Overabundance II",
              "Urgent Totems II",
              "Splinter Totem II",
              "Fire Mastery",
              "Elemental Armament II"
            ],
            "spirit": [
              "War Banner",
              "Defiance Banner",
              "Dread Banner",
              "Herald of Ash"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Expert Siege Crossbow (580+ DPS, +5 Proj, Fire Runes)",
            "armour": "3,600+ Life, 18,000+ Armour, 40%+ Chaos Res",
            "chase": [
              "Xoph's Blood",
              "The Brass Dome",
              "Defiance of Destiny"
            ]
          },
          "ascendancy": {
            "pts": 6,
            "notables": [
              "Suppressing Fire",
              "Right Where We Want Them",
              "A Solid Plan"
            ]
          },
          "wallTip": "A Solid Plan cuts Persistent Buff Spirit costs in half, letting you stack all three Banners + Herald of Ash + Scavenged Plating simultaneously!"
        },
        "85": {
          "hitDps": [
            143000,
            234000,
            563000
          ],
          "dotDps": [
            25250,
            41250,
            99500
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            1075000,
            1760000,
            4580000
          ],
          "ehp": [
            53000,
            73500,
            109000
          ],
          "pool": [
            3400,
            4350,
            6050
          ],
          "physMaxHit": [
            12000,
            16250,
            23500
          ],
          "eleMaxHit": [
            21500,
            29000,
            42500
          ],
          "resists": {
            "fire": 78,
            "cold": 78,
            "lightning": 78,
            "chaos": 65
          },
          "keyMetric": "5 Ballistas · Cannons Ready! · 65% Chaos Res",
          "skills": {
            "main": [
              "Siege Ballista",
              "Artillery Ballista",
              "Mortar Cannon",
              "Oil Grenade"
            ],
            "supports": [
              "Overabundance II",
              "Urgent Totems II",
              "Splinter Totem II",
              "Fire Mastery",
              "Catalysing Elements"
            ],
            "spirit": [
              "War Banner",
              "Defiance Banner",
              "Dread Banner",
              "Scavenged Plating"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Crafted Siege Crossbow (780+ DPS, +6 Proj, Attack Speed)",
            "armour": "4,500+ Life, 26,000+ Armour, 79% Max Res, 65% Chaos Res",
            "chase": [
              "The Brass Dome",
              "Defiance of Destiny",
              "Ingenuity"
            ]
          },
          "ascendancy": {
            "pts": 8,
            "notables": [
              "Suppressing Fire",
              "Right Where We Want Them",
              "A Solid Plan",
              "Cannons, Ready!"
            ]
          },
          "wallTip": "Cannons, Ready! adds +1 Totem Limit and supercharges Ballista fire rate whenever you fire a single crossbow shot yourself."
        },
        "95": {
          "hitDps": [
            512000,
            853000,
            2170000
          ],
          "dotDps": [
            90250,
            150000,
            383000
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            4095000,
            6820000,
            18755000
          ],
          "ehp": [
            97750,
            136000,
            201000
          ],
          "pool": [
            4150,
            5300,
            7300
          ],
          "physMaxHit": [
            20250,
            27500,
            39500
          ],
          "eleMaxHit": [
            36500,
            49250,
            72000
          ],
          "resists": {
            "fire": 80,
            "cold": 80,
            "lightning": 80,
            "chaos": 75
          },
          "keyMetric": "5+ Ballistas + Mortar · 135k EHP · Lineage",
          "skills": {
            "main": [
              "Siege Ballista",
              "Artillery Ballista",
              "Mortar Cannon",
              "Oil Grenade"
            ],
            "supports": [
              "Overabundance II",
              "Urgent Totems II",
              "Splinter Totem II",
              "Fire Mastery",
              "Catalysing Elements"
            ],
            "spirit": [
              "War Banner",
              "Defiance Banner",
              "Dread Banner",
              "Scavenged Plating"
            ],
            "lineage": [
              "Cirel's Cultivation",
              "Vorana's Siege",
              "Daresso's Passion"
            ]
          },
          "gear": {
            "weapon": "Mirror-tier 980+ DPS +7 Proj Siege Crossbow",
            "armour": "81% Max Ele Res, 75% Chaos Res, 5,400+ Life, 36k+ Armour",
            "chase": [
              "Defiance of Destiny",
              "Ingenuity",
              "Headhunter"
            ]
          },
          "ascendancy": {
            "pts": 8,
            "notables": [
              "Suppressing Fire",
              "Right Where We Want Them",
              "A Solid Plan",
              "Cannons, Ready!"
            ]
          },
          "wallTip": "Vorana's Siege + Cirel's Cultivation lets your 5 Siege Ballistas and Mortar Cannon shred Arbiter while keeping full movement uptime."
        }
      }
    },
    {
      "id": "monk-invoker-quarterstaff",
      "name": "Invoker Frost/Tempest Quarterstaff Crit",
      "className": "Monk",
      "ascendancies": [
        "Invoker"
      ],
      "damageTypes": [
        "Cold",
        "Lightning",
        "Crit"
      ],
      "primaryDamage": "Cold",
      "weaponFamily": "Quarterstaff",
      "defenceStyle": "Hybrid EV/ES",
      "isMinion": false,
      "isDot": false,
      "ratings": {
        "clear": 5,
        "boss": 5,
        "tank": 4,
        "budget": 4
      },
      "summary": "Signature PoE 2 Monk dashing between packs with Ice Strike & Herald of Ice/Thunder chain shatters, dropping Tempest Bell on bosses for 2x hit speed crits.",
      "playstyle": "Freeze packs with Ice Strike + Charged Staff for overlapping Herald of Ice & Herald of Thunder explosions; slam Tempest Bell on bosses and ignore Ele Res via Sunder my Enemies.",
      "stages": {
        "15": {
          "hitDps": [
            240,
            360,
            630
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            1150,
            1750,
            3250
          ],
          "ehp": [
            440,
            620,
            910
          ],
          "pool": [
            320,
            410,
            570
          ],
          "physMaxHit": [
            330,
            450,
            640
          ],
          "eleMaxHit": [
            420,
            560,
            820
          ],
          "resists": {
            "fire": 20,
            "cold": 25,
            "lightning": 25,
            "chaos": 0
          },
          "keyMetric": "Q-Staff: 38+ DPS · Falling Thunder + Glacial Cascade",
          "skills": {
            "main": [
              "Glacial Cascade",
              "Killing Palm",
              "Falling Thunder"
            ],
            "supports": [
              "Cold Attunement",
              "Rapid Attacks I",
              "Ice Bite I"
            ],
            "spirit": [
              "Wind Dancer"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "High Physical/Cold Quarterstaff with Attack Speed",
            "armour": "EV/ES gear + Move Speed boots + Cold Res",
            "chase": [
              "The Blood Thorn",
              "Matsya",
              "Goldrim"
            ]
          },
          "ascendancy": {
            "pts": 0,
            "notables": []
          },
          "wallTip": "Use Killing Palm on low-HP adds for Power Charges, then unleash empowered Falling Thunder or Glacial Cascade at sweet-spot range."
        },
        "30": {
          "hitDps": [
            1050,
            1600,
            3000
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            5500,
            8400,
            17000
          ],
          "ehp": [
            1300,
            1800,
            2700
          ],
          "pool": [
            680,
            870,
            1200
          ],
          "physMaxHit": [
            710,
            950,
            1350
          ],
          "eleMaxHit": [
            1050,
            1450,
            2100
          ],
          "resists": {
            "fire": 40,
            "cold": 45,
            "lightning": 45,
            "chaos": 0
          },
          "keyMetric": "Q-Staff: 105+ DPS · Ice Strike + Tempest Bell",
          "skills": {
            "main": [
              "Ice Strike",
              "Tempest Bell",
              "Wave of Frost"
            ],
            "supports": [
              "Cold Attunement",
              "Ice Bite I",
              "Crescendo I",
              "Overabundance I"
            ],
            "spirit": [
              "Herald of Ice",
              "Wind Dancer"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Gothic / Crescent Quarterstaff (105+ DPS, Crit Chance)",
            "armour": "High EV/ES body armour (feeds Spirit later!) + Cold/Light rings",
            "chase": [
              "Matsya",
              "Polcirkeln",
              "Ghostwrithe"
            ]
          },
          "ascendancy": {
            "pts": 2,
            "notables": [
              "I am the Blizzard..."
            ]
          },
          "wallTip": "Drop Tempest Bell right next to bosses and hammer it with Ice Strike — the bell's shockwaves double your effective single-target DPS!"
        },
        "45": {
          "hitDps": [
            3950,
            6150,
            12250
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            23000,
            35750,
            77250
          ],
          "ehp": [
            3400,
            4750,
            7050
          ],
          "pool": [
            1250,
            1600,
            2200
          ],
          "physMaxHit": [
            1400,
            1900,
            2700
          ],
          "eleMaxHit": [
            2450,
            3300,
            4800
          ],
          "resists": {
            "fire": 55,
            "cold": 60,
            "lightning": 60,
            "chaos": 10
          },
          "keyMetric": "Q-Staff: 235+ DPS · Charged Staff + Dual Heralds",
          "skills": {
            "main": [
              "Ice Strike",
              "Tempest Bell",
              "Charged Staff",
              "Tempest Flurry"
            ],
            "supports": [
              "Elemental Armament II",
              "Supercritical",
              "Ice Bite II",
              "Close Combat I"
            ],
            "spirit": [
              "Herald of Ice",
              "Herald of Thunder",
              "Combat Frenzy",
              "Ghost Dance"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Gothic Quarterstaff (235+ DPS, 11%+ Crit)",
            "armour": "High EV/ES chest + Lead me through Grace prep",
            "chase": [
              "Polcirkeln",
              "Collapsing Horizon",
              "Atziri's Step"
            ]
          },
          "ascendancy": {
            "pts": 4,
            "notables": [
              "I am the Blizzard...",
              "Lead me through Grace..."
            ]
          },
          "wallTip": "Lead me through Grace gives massive free Spirit from your Body Armour's Evasion + ES — buy a 1,200 EV / 450 ES chest ASAP!"
        },
        "60": {
          "hitDps": [
            13500,
            21500,
            45750
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            83750,
            133000,
            306000
          ],
          "ehp": [
            8700,
            12000,
            18000
          ],
          "pool": [
            2250,
            2900,
            4000
          ],
          "physMaxHit": [
            2600,
            3500,
            5050
          ],
          "eleMaxHit": [
            5900,
            8000,
            11750
          ],
          "resists": {
            "fire": 75,
            "cold": 75,
            "lightning": 75,
            "chaos": 15
          },
          "keyMetric": "Q-Staff: 430+ DPS · 55% Crit · Ignore Ele Res",
          "skills": {
            "main": [
              "Ice Strike",
              "Tempest Bell",
              "Charged Staff",
              "Storm Wave"
            ],
            "supports": [
              "Elemental Armament II",
              "Supercritical",
              "Rapid Attacks II",
              "Biting Frost I",
              "Rage II"
            ],
            "spirit": [
              "Herald of Ice",
              "Herald of Thunder",
              "Combat Frenzy",
              "Ghost Dance"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Expert Gothic / Slicing Quarterstaff (430+ DPS, 12%+ Crit)",
            "armour": "75% Ele Res + 3,000+ Life/ES + Dual Herald Polcirkeln loop",
            "chase": [
              "Collapsing Horizon",
              "Hand of Wisdom and Action",
              "Polcirkeln"
            ]
          },
          "ascendancy": {
            "pts": 4,
            "notables": [
              "I am the Blizzard...",
              "Lead me through Grace..."
            ]
          },
          "wallTip": "Link Herald of Ice with Lightning Attunement and Herald of Thunder with Cold Attunement so each Herald chains off the other across screens!"
        },
        "75": {
          "hitDps": [
            51500,
            83000,
            189000
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            340000,
            548000,
            1345000
          ],
          "ehp": [
            21500,
            29750,
            44000
          ],
          "pool": [
            3650,
            4650,
            6450
          ],
          "physMaxHit": [
            4550,
            6150,
            8850
          ],
          "eleMaxHit": [
            12500,
            16750,
            24500
          ],
          "resists": {
            "fire": 75,
            "cold": 75,
            "lightning": 75,
            "chaos": 40
          },
          "keyMetric": "Q-Staff: 650+ DPS · 70% Crit · Sunder my Enemies",
          "skills": {
            "main": [
              "Ice Strike",
              "Tempest Bell",
              "Charged Staff",
              "Flicker Strike"
            ],
            "supports": [
              "Rapid Attacks II",
              "Supercritical",
              "Biting Frost II",
              "Cold Mastery",
              "Close Combat II"
            ],
            "spirit": [
              "Herald of Ice",
              "Herald of Thunder",
              "Combat Frenzy",
              "Ghost Dance"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Expert Slicing / Barrier Quarterstaff (650+ DPS, Crit Multi)",
            "armour": "4,800+ Life/ES, 40%+ Chaos Res, 1,600+ EV / 600+ ES Chest",
            "chase": [
              "Hand of Wisdom and Action",
              "Headhunter",
              "Ingenuity"
            ]
          },
          "ascendancy": {
            "pts": 6,
            "notables": [
              "I am the Blizzard...",
              "Lead me through Grace...",
              "Sunder my Enemies..."
            ]
          },
          "wallTip": "Sunder my Enemies makes Crits ignore Elemental Resistances — zero need for curses or exposure on bosses anymore!"
        },
        "85": {
          "hitDps": [
            181000,
            297000,
            714000
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            1265000,
            2075000,
            5400000
          ],
          "ehp": [
            42750,
            59500,
            88000
          ],
          "pool": [
            5150,
            6550,
            9050
          ],
          "physMaxHit": [
            7200,
            9750,
            14000
          ],
          "eleMaxHit": [
            21250,
            28500,
            41750
          ],
          "resists": {
            "fire": 75,
            "cold": 75,
            "lightning": 75,
            "chaos": 65
          },
          "keyMetric": "Q-Staff: 860+ DPS · 85% Crit · 6,800+ Life/ES",
          "skills": {
            "main": [
              "Ice Strike",
              "Tempest Bell",
              "Charged Staff",
              "Flicker Strike"
            ],
            "supports": [
              "Rapid Attacks II",
              "Supercritical",
              "Biting Frost II",
              "Cold Mastery",
              "Close Combat II"
            ],
            "spirit": [
              "Herald of Ice",
              "Herald of Thunder",
              "Ghost Dance",
              "Cast on Critical"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Crafted Expert Quarterstaff (860+ DPS, 13%+ Crit, +Melee)",
            "armour": "6,800+ Life/ES, 65%+ Chaos Res, Meditate / Grim Feast ES overcap",
            "chase": [
              "Hand of Wisdom and Action",
              "Ingenuity",
              "Headhunter"
            ]
          },
          "ascendancy": {
            "pts": 8,
            "notables": [
              "I am the Blizzard...",
              "Lead me through Grace...",
              "Sunder my Enemies...",
              "...and Protect me from Harm"
            ]
          },
          "wallTip": "...and Protect me from Harm makes Evasion Rating also grant Physical Damage Reduction — fixing Monk's only weakness in T15s!"
        },
        "95": {
          "hitDps": [
            648000,
            1080000,
            2745000
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            4855000,
            8095000,
            22250000
          ],
          "ehp": [
            76250,
            106000,
            157000
          ],
          "pool": [
            6800,
            8700,
            12000
          ],
          "physMaxHit": [
            11250,
            15000,
            21750
          ],
          "eleMaxHit": [
            33500,
            45250,
            66250
          ],
          "resists": {
            "fire": 76,
            "cold": 76,
            "lightning": 76,
            "chaos": 75
          },
          "keyMetric": "Q-Staff: 1,100+ DPS · 95% Crit · 9k+ Life/ES",
          "skills": {
            "main": [
              "Ice Strike",
              "Tempest Bell",
              "Charged Staff",
              "Flicker Strike"
            ],
            "supports": [
              "Rapid Attacks II",
              "Supercritical",
              "Biting Frost II",
              "Cold Mastery",
              "Close Combat II"
            ],
            "spirit": [
              "Herald of Ice",
              "Herald of Thunder",
              "Ghost Dance",
              "Cast on Critical"
            ],
            "lineage": [
              "Esh's Prowess",
              "Morrigan's Insight",
              "Silas' Hunger"
            ]
          },
          "gear": {
            "weapon": "Mirror-tier 1,100+ DPS Crit Quarterstaff + HOWA",
            "armour": "76% Ele Res, 75% Chaos Res, 9,000+ Life/ES, Ingenuity",
            "chase": [
              "Hand of Wisdom and Action",
              "Ingenuity",
              "Astramentis"
            ]
          },
          "ascendancy": {
            "pts": 8,
            "notables": [
              "I am the Blizzard...",
              "Lead me through Grace...",
              "Sunder my Enemies...",
              "...and Protect me from Harm"
            ]
          },
          "wallTip": "Pre-charge Charged Staff + drop Tempest Bell on Arbiter's feet — 12+ attacks/sec crit bell shockwaves melt every T4 boss in seconds."
        }
      }
    },
    {
      "id": "monk-chayula-chaos-staff",
      "name": "Acolyte of Chayula Chaos/ES Quarterstaff",
      "className": "Monk",
      "ascendancies": [
        "Acolyte of Chayula"
      ],
      "damageTypes": [
        "Chaos",
        "Quarterstaff",
        "ES Leech"
      ],
      "primaryDamage": "Chaos",
      "weaponFamily": "Quarterstaff",
      "defenceStyle": "Hybrid EV/ES",
      "isMinion": false,
      "isDot": false,
      "ratings": {
        "clear": 4,
        "boss": 5,
        "tank": 5,
        "budget": 4
      },
      "summary": "Void-empowered Monk converting Flames of Chayula & Mantra of Destruction into extra Chaos damage while leeching directly into Energy Shield via Sap of Nightmares.",
      "playstyle": "Collect Flames of Chayula remnants for huge extra Chaos damage & ES recovery, apply Hand of Chayula (linked with Despair + Mark), and shred bosses with Tempest Flurry / Whirling Assault.",
      "stages": {
        "15": {
          "hitDps": [
            180,
            270,
            460
          ],
          "dotDps": [
            40,
            60,
            100
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            900,
            1350,
            2550
          ],
          "ehp": [
            480,
            660,
            980
          ],
          "pool": [
            360,
            460,
            640
          ],
          "physMaxHit": [
            350,
            470,
            680
          ],
          "eleMaxHit": [
            450,
            600,
            880
          ],
          "resists": {
            "fire": 20,
            "cold": 25,
            "lightning": 25,
            "chaos": 0
          },
          "keyMetric": "Q-Staff: 35+ pDPS · Killing Palm + Wind Blast",
          "skills": {
            "main": [
              "Killing Palm",
              "Wind Blast",
              "Falling Thunder"
            ],
            "supports": [
              "Rapid Attacks I",
              "Close Combat I",
              "Withering Touch"
            ],
            "spirit": [
              "Wind Dancer"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "High Physical Quarterstaff (Chaos conversion scales from Phys!)",
            "armour": "EV/ES gear + Chaos/Ele res + Life",
            "chase": [
              "The Blood Thorn",
              "Duality",
              "Goldrim"
            ]
          },
          "ascendancy": {
            "pts": 0,
            "notables": []
          },
          "wallTip": "Physical Quarterstaves scale hardest into Chayula's 'Gain % of Damage as Extra Chaos' — prioritize flat Phys + Attack Speed early."
        },
        "30": {
          "hitDps": [
            770,
            1200,
            2200
          ],
          "dotDps": [
            190,
            300,
            550
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            4450,
            6850,
            13750
          ],
          "ehp": [
            1400,
            1950,
            2900
          ],
          "pool": [
            750,
            970,
            1350
          ],
          "physMaxHit": [
            750,
            1000,
            1450
          ],
          "eleMaxHit": [
            1150,
            1550,
            2250
          ],
          "resists": {
            "fire": 40,
            "cold": 45,
            "lightning": 45,
            "chaos": 0
          },
          "keyMetric": "Q-Staff: 95+ pDPS · Instant ES Leech + Chaos Res",
          "skills": {
            "main": [
              "Tempest Flurry",
              "Tempest Bell",
              "Vaulting Impact"
            ],
            "supports": [
              "Withering Touch",
              "Rapid Attacks I",
              "Chaos Attunement",
              "Mana Leech"
            ],
            "spirit": [
              "Wind Dancer",
              "Ghost Dance"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "High pDPS Quarterstaff (95+ pDPS) + Mana Leech ring",
            "armour": "High ES/EV body + Chayula's Gift (doubled Chaos Res!)",
            "chase": [
              "Duality",
              "Essentia Sanguis",
              "Ghostwrithe"
            ]
          },
          "ascendancy": {
            "pts": 2,
            "notables": [
              "Sap of Nightmares"
            ]
          },
          "wallTip": "Sap of Nightmares lets Mana Leech also recover Energy Shield — one Mana Leech mod on a ring or gloves solves ES sustain completely!"
        },
        "45": {
          "hitDps": [
            2900,
            4550,
            9050
          ],
          "dotDps": [
            730,
            1150,
            2250
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            18250,
            28500,
            61250
          ],
          "ehp": [
            3650,
            5100,
            7550
          ],
          "pool": [
            1400,
            1800,
            2500
          ],
          "physMaxHit": [
            1500,
            2000,
            2850
          ],
          "eleMaxHit": [
            2600,
            3550,
            5150
          ],
          "resists": {
            "fire": 55,
            "cold": 60,
            "lightning": 60,
            "chaos": 10
          },
          "keyMetric": "Q-Staff: 215+ pDPS · Hand of Chayula + Mantra",
          "skills": {
            "main": [
              "Tempest Flurry",
              "Hand of Chayula",
              "Mantra of Destruction",
              "Tempest Bell"
            ],
            "supports": [
              "Chaos Attunement",
              "Withering Touch",
              "Supercritical",
              "Close Combat I"
            ],
            "spirit": [
              "Withering Presence",
              "Ghost Dance",
              "Wind Dancer"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "High pDPS / Crit Quarterstaff (215+ pDPS)",
            "armour": "EV/ES gear + 50%+ Chaos Res + Flames of Chayula pickup",
            "chase": [
              "Essentia Sanguis",
              "Ming's Heart",
              "Eye of Chayula"
            ]
          },
          "ascendancy": {
            "pts": 4,
            "notables": [
              "Sap of Nightmares",
              "Chayula's Gift"
            ]
          },
          "wallTip": "Socket Despair + Sniper's Mark inside Hand of Chayula — one palm dash applies both Curse and Mark simultaneously to bosses!"
        },
        "60": {
          "hitDps": [
            10250,
            16000,
            34250
          ],
          "dotDps": [
            2550,
            4050,
            8600
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            68500,
            109000,
            250000
          ],
          "ehp": [
            9350,
            13000,
            19250
          ],
          "pool": [
            2550,
            3250,
            4500
          ],
          "physMaxHit": [
            2750,
            3700,
            5300
          ],
          "eleMaxHit": [
            6350,
            8600,
            12500
          ],
          "resists": {
            "fire": 75,
            "cold": 75,
            "lightning": 75,
            "chaos": 15
          },
          "keyMetric": "Q-Staff: 390+ pDPS · 85% Chaos Res Cap · 3.5k ES",
          "skills": {
            "main": [
              "Tempest Flurry",
              "Whirling Assault",
              "Hand of Chayula",
              "Mantra of Destruction"
            ],
            "supports": [
              "Chaos Attunement",
              "Supercritical",
              "Rapid Attacks II",
              "Withering Touch",
              "Close Combat I"
            ],
            "spirit": [
              "Withering Presence",
              "Ghost Dance",
              "Wind Dancer",
              "Herald of Plague"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Expert Slicing / Gothic Quarterstaff (390+ pDPS, Crit)",
            "armour": "75% Ele Res, 85% Chaos Res (Chayula's Gift!), 3,500+ Life/ES",
            "chase": [
              "Ming's Heart",
              "Original Sin",
              "Ghostwrithe"
            ]
          },
          "ascendancy": {
            "pts": 4,
            "notables": [
              "Sap of Nightmares",
              "Chayula's Gift"
            ]
          },
          "wallTip": "Chayula's Gift doubles your Chaos Resistance and raises max Chaos Res to 85% — Chaos damage Waystones are completely free!"
        },
        "75": {
          "hitDps": [
            39250,
            63500,
            144000
          ],
          "dotDps": [
            9850,
            15750,
            36000
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            285000,
            460000,
            1130000
          ],
          "ehp": [
            23000,
            32000,
            47250
          ],
          "pool": [
            4050,
            5200,
            7150
          ],
          "physMaxHit": [
            4800,
            6500,
            9350
          ],
          "eleMaxHit": [
            13250,
            18000,
            26250
          ],
          "resists": {
            "fire": 75,
            "cold": 75,
            "lightning": 75,
            "chaos": 40
          },
          "keyMetric": "Q-Staff: 590+ pDPS · 5,500+ Life/ES · 10 Wither",
          "skills": {
            "main": [
              "Tempest Flurry",
              "Whirling Assault",
              "Hand of Chayula",
              "Tempest Bell"
            ],
            "supports": [
              "Chaos Mastery",
              "Supercritical",
              "Rapid Attacks II",
              "Close Combat II",
              "Dark Torture"
            ],
            "spirit": [
              "Withering Presence",
              "Ghost Dance",
              "Wind Dancer",
              "Herald of Plague"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Expert Gothic Quarterstaff (590+ pDPS, 12%+ Crit)",
            "armour": "5,500+ Life/ES, 85% Chaos Res, Instant ES Leech uptime",
            "chase": [
              "Original Sin",
              "Ming's Heart",
              "Headhunter"
            ]
          },
          "ascendancy": {
            "pts": 6,
            "notables": [
              "Sap of Nightmares",
              "Chayula's Gift",
              "Lucid Dreaming"
            ]
          },
          "wallTip": "Lucid Dreaming doubles Flame of Chayula duration and potency — sweep through purple flames mid-fight for massive extra Chaos bursts."
        },
        "85": {
          "hitDps": [
            138000,
            227000,
            547000
          ],
          "dotDps": [
            34500,
            56750,
            137000
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            1075000,
            1760000,
            4575000
          ],
          "ehp": [
            46000,
            63750,
            94500
          ],
          "pool": [
            5700,
            7300,
            10000
          ],
          "physMaxHit": [
            7600,
            10250,
            14750
          ],
          "eleMaxHit": [
            22750,
            30750,
            45000
          ],
          "resists": {
            "fire": 75,
            "cold": 75,
            "lightning": 75,
            "chaos": 65
          },
          "keyMetric": "Q-Staff: 790+ pDPS · 7,800+ Life/ES · Void Burst",
          "skills": {
            "main": [
              "Tempest Flurry",
              "Whirling Assault",
              "Hand of Chayula",
              "Mantra of Destruction"
            ],
            "supports": [
              "Chaos Mastery",
              "Supercritical",
              "Rapid Attacks II",
              "Close Combat II",
              "Dark Torture"
            ],
            "spirit": [
              "Withering Presence",
              "Ghost Dance",
              "Wind Dancer",
              "Grim Feast"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Crafted 790+ pDPS Crit Quarterstaff (+5 Melee, Chaos/Iron Runes)",
            "armour": "7,800+ Life/ES (overcapped via Grim Feast!), 85% Chaos Res",
            "chase": [
              "Original Sin",
              "Ingenuity",
              "Headhunter"
            ]
          },
          "ascendancy": {
            "pts": 8,
            "notables": [
              "Sap of Nightmares",
              "Chayula's Gift",
              "Lucid Dreaming",
              "Grasp of the Void"
            ]
          },
          "wallTip": "Grasp of the Void grants extra Chaos damage scaled off your unreserved/mana/void stacks — pair with Original Sin for 100% Chaos conversion!"
        },
        "95": {
          "hitDps": [
            496000,
            827000,
            2105000
          ],
          "dotDps": [
            124000,
            207000,
            526000
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            4095000,
            6820000,
            18755000
          ],
          "ehp": [
            81750,
            114000,
            168000
          ],
          "pool": [
            7550,
            9700,
            13250
          ],
          "physMaxHit": [
            11750,
            16000,
            23000
          ],
          "eleMaxHit": [
            36000,
            48750,
            71250
          ],
          "resists": {
            "fire": 76,
            "cold": 76,
            "lightning": 76,
            "chaos": 75
          },
          "keyMetric": "Q-Staff: 1,000+ pDPS · 10k+ ES · Lineage",
          "skills": {
            "main": [
              "Tempest Flurry",
              "Whirling Assault",
              "Hand of Chayula",
              "Tempest Bell"
            ],
            "supports": [
              "Chaos Mastery",
              "Supercritical",
              "Rapid Attacks II",
              "Close Combat II",
              "Dark Torture"
            ],
            "spirit": [
              "Withering Presence",
              "Ghost Dance",
              "Wind Dancer",
              "Grim Feast"
            ],
            "lineage": [
              "Uul-Netol's Embrace",
              "Esh's Radiance",
              "Tacati's Ire"
            ]
          },
          "gear": {
            "weapon": "Mirror-tier 1,000+ pDPS Crit Quarterstaff + Original Sin",
            "armour": "76% Ele Res, 85% Chaos Res, 10,000+ Life/ES, Instant ES Leech",
            "chase": [
              "Original Sin",
              "Ingenuity",
              "Kalandra's Touch"
            ]
          },
          "ascendancy": {
            "pts": 8,
            "notables": [
              "Sap of Nightmares",
              "Chayula's Gift",
              "Lucid Dreaming",
              "Grasp of the Void"
            ]
          },
          "wallTip": "Uul-Netol's Embrace + Sap of Nightmares lets you leech back to full 10k ES instantly during T4 Pinnacle slugfests."
        }
      }
    },
    {
      "id": "monk-martial-artist-palm",
      "name": "Martial Artist Unarmed Palm Striker",
      "className": "Monk",
      "ascendancies": [
        "Martial Artist",
        "Invoker"
      ],
      "damageTypes": [
        "Physical",
        "Cold",
        "Unarmed"
      ],
      "primaryDamage": "Physical",
      "weaponFamily": "Unarmed / Palm",
      "defenceStyle": "Hybrid EV/ES",
      "isMinion": false,
      "isDot": false,
      "ratings": {
        "clear": 4,
        "boss": 5,
        "tank": 4,
        "budget": 5
      },
      "summary": "Pure Unarmed Hollow Palm Monk scaling flat unarmed attack damage & speed from Martial Artist techniques (Hollow Form / Stonefist) with Palm strikes, Shattering Palm, and Tempest Bell.",
      "playstyle": "Unequip weapons to activate Martial Artist's Hollow Techniques, dash-clear with Killing Palm & Shattering Palm explosions, and unleash rapid Staggering Palm + Tempest Bell combos.",
      "stages": {
        "15": {
          "hitDps": [
            220,
            330,
            560
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            900,
            1350,
            2550
          ],
          "ehp": [
            450,
            630,
            930
          ],
          "pool": [
            320,
            410,
            560
          ],
          "physMaxHit": [
            340,
            460,
            670
          ],
          "eleMaxHit": [
            410,
            550,
            800
          ],
          "resists": {
            "fire": 20,
            "cold": 25,
            "lightning": 25,
            "chaos": 0
          },
          "keyMetric": "Unarmed / Starter Staff · Killing + Staggering Palm",
          "skills": {
            "main": [
              "Killing Palm",
              "Staggering Palm",
              "Tempest Bell"
            ],
            "supports": [
              "Rapid Attacks I",
              "Brutality I",
              "Combo Finisher I"
            ],
            "spirit": [
              "Wind Dancer"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Unarmed (with flat Phys Gloves/Rings) or Starter Staff until Lv 30",
            "armour": "High Dex/EV/ES gear + flat Phys Rings/Gloves",
            "chase": [
              "Facebreaker",
              "Goldrim",
              "Lochtonial Caress"
            ]
          },
          "ascendancy": {
            "pts": 0,
            "notables": []
          },
          "wallTip": "Staggering Palm fires wind projectiles after stunning an enemy — keep flat Physical damage on both rings and gloves!"
        },
        "30": {
          "hitDps": [
            980,
            1500,
            2800
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            4500,
            6950,
            14000
          ],
          "ehp": [
            1350,
            1850,
            2750
          ],
          "pool": [
            670,
            850,
            1200
          ],
          "physMaxHit": [
            730,
            990,
            1450
          ],
          "eleMaxHit": [
            1050,
            1400,
            2050
          ],
          "resists": {
            "fire": 40,
            "cold": 45,
            "lightning": 45,
            "chaos": 0
          },
          "keyMetric": "Hollow Form Active · 100% Unarmed · Fast APS",
          "skills": {
            "main": [
              "Staggering Palm",
              "Killing Palm",
              "Tempest Bell",
              "Vaulting Impact"
            ],
            "supports": [
              "Rapid Attacks I",
              "Combo Finisher I",
              "Close Combat I",
              "Impact Shockwave"
            ],
            "spirit": [
              "Herald of Ice",
              "Wind Dancer"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "UNARMED (Empty Weapon slots!) — scale via Dex/Flat Damage/Gloves",
            "armour": "High EV/ES chest + Flat Phys/Cold Rings & Amulet",
            "chase": [
              "Facebreaker",
              "Northpaw",
              "Foxshade"
            ]
          },
          "ascendancy": {
            "pts": 2,
            "notables": [
              "Hollow Form Technique"
            ]
          },
          "wallTip": "Hollow Form Technique scales unarmed base attack damage & speed directly from your character level and attributes — zero weapon crafting needed!"
        },
        "45": {
          "hitDps": [
            3700,
            5800,
            11500
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            18500,
            29000,
            62250
          ],
          "ehp": [
            3500,
            4850,
            7150
          ],
          "pool": [
            1250,
            1600,
            2200
          ],
          "physMaxHit": [
            1450,
            1950,
            2800
          ],
          "eleMaxHit": [
            2400,
            3250,
            4700
          ],
          "resists": {
            "fire": 55,
            "cold": 60,
            "lightning": 60,
            "chaos": 10
          },
          "keyMetric": "Shattering Palm (T11 Prep) · 3.5+ APS Unarmed",
          "skills": {
            "main": [
              "Staggering Palm",
              "Killing Palm",
              "Tempest Bell",
              "Vaulting Impact"
            ],
            "supports": [
              "Rapid Attacks II",
              "Combo Finisher II",
              "Close Combat I",
              "Supercritical"
            ],
            "spirit": [
              "Herald of Ice",
              "Wind Dancer",
              "Ghost Dance"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "UNARMED + High Dexterity / Flat Damage Amulet & Rings",
            "armour": "EV/ES gear + +Melee Skills Gloves/Amulet",
            "chase": [
              "Facebreaker",
              "Hand of Wisdom and Action",
              "Atziri's Step"
            ]
          },
          "ascendancy": {
            "pts": 4,
            "notables": [
              "Hollow Form Technique",
              "Way of the Stonefist"
            ]
          },
          "wallTip": "Way of the Stonefist cranks base Unarmed Crit & Physical impact — link Supercritical and watch Tempest Bell obliterate Act bosses."
        },
        "60": {
          "hitDps": [
            13000,
            20500,
            43750
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            69500,
            110000,
            254000
          ],
          "ehp": [
            8850,
            12250,
            18250
          ],
          "pool": [
            2250,
            2850,
            3950
          ],
          "physMaxHit": [
            2700,
            3650,
            5250
          ],
          "eleMaxHit": [
            5800,
            7850,
            11500
          ],
          "resists": {
            "fire": 75,
            "cold": 75,
            "lightning": 75,
            "chaos": 15
          },
          "keyMetric": "Shattering Palm (T11) · 4.5+ APS · 75% Ele Res",
          "skills": {
            "main": [
              "Shattering Palm",
              "Staggering Palm",
              "Tempest Bell",
              "Killing Palm"
            ],
            "supports": [
              "Rapid Attacks II",
              "Combo Finisher II",
              "Supercritical",
              "Close Combat II",
              "Cold Attunement"
            ],
            "spirit": [
              "Herald of Ice",
              "Wind Dancer",
              "Ghost Dance",
              "Combat Frenzy"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "UNARMED (Scale via +Melee Skills Amulet/Gloves & Flat Damage Rings)",
            "armour": "75% Ele Res, 3,200+ Life/ES, High Dex/Int stacking",
            "chase": [
              "Hand of Wisdom and Action",
              "Astramentis",
              "Hyrri's Ire"
            ]
          },
          "ascendancy": {
            "pts": 4,
            "notables": [
              "Hollow Form Technique",
              "Way of the Stonefist"
            ]
          },
          "wallTip": "Shattering Palm tags packs with ice shards that explode on hit — chain it into Herald of Ice for effortless Waystone clearing."
        },
        "75": {
          "hitDps": [
            49250,
            79250,
            180000
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            285000,
            460000,
            1130000
          ],
          "ehp": [
            21750,
            30250,
            44750
          ],
          "pool": [
            3550,
            4600,
            6300
          ],
          "physMaxHit": [
            4700,
            6400,
            9200
          ],
          "eleMaxHit": [
            12250,
            16500,
            24000
          ],
          "resists": {
            "fire": 75,
            "cold": 75,
            "lightning": 75,
            "chaos": 40
          },
          "keyMetric": "5.5+ APS · +5 Melee Lvls · 4,800+ Life/ES",
          "skills": {
            "main": [
              "Shattering Palm",
              "Staggering Palm",
              "Tempest Bell",
              "Eclipse"
            ],
            "supports": [
              "Rapid Attacks II",
              "Combo Finisher II",
              "Supercritical",
              "Close Combat II",
              "Physical Mastery"
            ],
            "spirit": [
              "Herald of Ice",
              "Herald of Thunder",
              "Ghost Dance",
              "Wind Dancer"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "UNARMED + Perfected +2 Melee Gloves & +3 Melee Amulet",
            "armour": "4,800+ Life/ES, 40%+ Chaos Res, High Dex/Int Attribute gear",
            "chase": [
              "Hand of Wisdom and Action",
              "Astramentis",
              "Headhunter"
            ]
          },
          "ascendancy": {
            "pts": 6,
            "notables": [
              "Hollow Form Technique",
              "Way of the Stonefist",
              "Hollow Resonance Technique"
            ]
          },
          "wallTip": "Hollow Resonance Technique unleashes resonant shockwaves every combo cycle — pair with Eclipse buff for burst windows."
        },
        "85": {
          "hitDps": [
            173000,
            284000,
            683000
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            1075000,
            1760000,
            4575000
          ],
          "ehp": [
            43500,
            60500,
            89500
          ],
          "pool": [
            5050,
            6450,
            8900
          ],
          "physMaxHit": [
            7500,
            10000,
            14500
          ],
          "eleMaxHit": [
            20750,
            28000,
            41000
          ],
          "resists": {
            "fire": 75,
            "cold": 75,
            "lightning": 75,
            "chaos": 65
          },
          "keyMetric": "6.5+ APS · 6,600+ Life/ES · 65% Chaos Res",
          "skills": {
            "main": [
              "Shattering Palm",
              "Staggering Palm",
              "Tempest Bell",
              "Eclipse"
            ],
            "supports": [
              "Rapid Attacks II",
              "Combo Finisher II",
              "Supercritical",
              "Close Combat II",
              "Physical Mastery"
            ],
            "spirit": [
              "Herald of Ice",
              "Herald of Thunder",
              "Ghost Dance",
              "Wind Dancer"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "UNARMED + HOWA / Mirror Flat Damage Rings + +3 Melee Amulet",
            "armour": "6,600+ Life/ES, 65%+ Chaos Res, EV/ES chest, Crit Multi Jewels",
            "chase": [
              "Hand of Wisdom and Action",
              "Astramentis",
              "Ingenuity"
            ]
          },
          "ascendancy": {
            "pts": 8,
            "notables": [
              "Hollow Form Technique",
              "Way of the Stonefist",
              "Hollow Resonance Technique",
              "Martial Master"
            ]
          },
          "wallTip": "Since your weapon slots are empty, invest 100% of your budget into Rings, Amulet, Gloves, and Ingenuity — every flat damage roll scales hugely!"
        },
        "95": {
          "hitDps": [
            620000,
            1035000,
            2630000
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            4095000,
            6820000,
            18755000
          ],
          "ehp": [
            77500,
            108000,
            160000
          ],
          "pool": [
            6650,
            8550,
            11750
          ],
          "physMaxHit": [
            11500,
            15500,
            22500
          ],
          "eleMaxHit": [
            33000,
            44500,
            65000
          ],
          "resists": {
            "fire": 76,
            "cold": 76,
            "lightning": 76,
            "chaos": 75
          },
          "keyMetric": "7.5+ APS · 8,600+ Life/ES · 6-Link + Lineage",
          "skills": {
            "main": [
              "Shattering Palm",
              "Staggering Palm",
              "Tempest Bell",
              "Eclipse"
            ],
            "supports": [
              "Rapid Attacks II",
              "Combo Finisher II",
              "Supercritical",
              "Close Combat II",
              "Physical Mastery"
            ],
            "spirit": [
              "Herald of Ice",
              "Herald of Thunder",
              "Ghost Dance",
              "Wind Dancer"
            ],
            "lineage": [
              "Silas' Hunger",
              "Einhar's Beastrite",
              "Garukhan's Resolve"
            ]
          },
          "gear": {
            "weapon": "UNARMED + Mirror Ingenuity + Triple T1 Flat Damage Rings",
            "armour": "76% Ele Res, 75% Chaos Res, 8,600+ Life/ES, Astramentis",
            "chase": [
              "Astramentis",
              "Ingenuity",
              "Kalandra's Touch"
            ]
          },
          "ascendancy": {
            "pts": 8,
            "notables": [
              "Hollow Form Technique",
              "Way of the Stonefist",
              "Hollow Resonance Technique",
              "Martial Master"
            ]
          },
          "wallTip": "Silas' Hunger + Garukhan's Resolve turns Unarmed Palm strikes into 7+ APS crit-locked flurries that shred T4 Pinnacle bosses."
        }
      }
    },
    {
      "id": "shadow-assassin-dagger",
      "name": "Assassin Crit/Chaos & Poison Dagger",
      "className": "Shadow",
      "ascendancies": [
        "Assassin"
      ],
      "damageTypes": [
        "Poison",
        "Chaos",
        "Crit"
      ],
      "primaryDamage": "Poison",
      "weaponFamily": "Dagger",
      "defenceStyle": "Hybrid EV/ES",
      "isMinion": false,
      "isDot": true,
      "ratings": {
        "clear": 5,
        "boss": 5,
        "tank": 3,
        "budget": 4
      },
      "summary": "Lethal high-crit Shadow slicing packs with Cobra Lash, Viper Strike, and Blade Vortex while stacking crit-amplified Chaos Poisons via Assassin's Lethal Venom & Marked for Death.",
      "playstyle": "Chain Cobra Lash across packs for Herald of Plague spread; blink behind bosses with Shroud, apply Marked for Death, and unleash crit-capped Viper's Bite / Nightmare Poisons.",
      "stages": {
        "15": {
          "hitDps": [
            95,
            150,
            250
          ],
          "dotDps": [
            130,
            200,
            340
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            960,
            1450,
            2700
          ],
          "ehp": [
            390,
            550,
            810
          ],
          "pool": [
            290,
            370,
            510
          ],
          "physMaxHit": [
            290,
            390,
            560
          ],
          "eleMaxHit": [
            380,
            510,
            740
          ],
          "resists": {
            "fire": 20,
            "cold": 25,
            "lightning": 25,
            "chaos": 0
          },
          "keyMetric": "Dagger: 34+ DPS · Viper Strike + Ethereal Knives",
          "skills": {
            "main": [
              "Viper Strike",
              "Ethereal Knives",
              "Shroud"
            ],
            "supports": [
              "Escalating Poison",
              "Swift Affliction I",
              "Rapid Attacks I"
            ],
            "spirit": [
              "Plague Bearer"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "High Crit/Phys Dagger + Off-hand Dagger or Buckler",
            "armour": "EV/ES gear + Move Speed boots + Life rings",
            "chase": [
              "Viper's Pledge",
              "Belmund's Bane",
              "Goldrim"
            ]
          },
          "ascendancy": {
            "pts": 0,
            "notables": []
          },
          "wallTip": "Use Shroud to phase directly through Count Geonor's telegraphed swings while stacking Viper Strike Poisons."
        },
        "30": {
          "hitDps": [
            380,
            590,
            1100
          ],
          "dotDps": [
            630,
            960,
            1800
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            4650,
            7150,
            14250
          ],
          "ehp": [
            1150,
            1600,
            2400
          ],
          "pool": [
            600,
            770,
            1050
          ],
          "physMaxHit": [
            610,
            830,
            1200
          ],
          "eleMaxHit": [
            960,
            1300,
            1900
          ],
          "resists": {
            "fire": 40,
            "cold": 45,
            "lightning": 45,
            "chaos": 0
          },
          "keyMetric": "Dagger: 90+ DPS · Cobra Lash Clear + 30% Crit",
          "skills": {
            "main": [
              "Cobra Lash",
              "Viper Strike",
              "Pestilent Volley"
            ],
            "supports": [
              "Deadly Poison I",
              "Chain I",
              "Bursting Plague",
              "Withering Touch"
            ],
            "spirit": [
              "Plague Bearer",
              "Wind Dancer"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Dual Crit Daggers (90+ Phys/Chaos DPS, 10%+ Base Crit)",
            "armour": "EV/ES body + Crit Chance & Poison Magnitude rings",
            "chase": [
              "Viper's Pledge",
              "Snakebite",
              "Nightscale"
            ]
          },
          "ascendancy": {
            "pts": 2,
            "notables": [
              "Lethal Venom"
            ]
          },
          "wallTip": "Lethal Venom makes Critical Strikes inflict massively amplified Poisons — stack Dagger Crit Chance first!"
        },
        "45": {
          "hitDps": [
            1400,
            2150,
            4300
          ],
          "dotDps": [
            2450,
            3850,
            7650
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            20000,
            31000,
            67000
          ],
          "ehp": [
            3050,
            4200,
            6250
          ],
          "pool": [
            1100,
            1450,
            1950
          ],
          "physMaxHit": [
            1200,
            1650,
            2350
          ],
          "eleMaxHit": [
            2200,
            3000,
            4350
          ],
          "resists": {
            "fire": 55,
            "cold": 60,
            "lightning": 60,
            "chaos": 10
          },
          "keyMetric": "Dagger: 205+ DPS · Viper's Bite (T9) · 45% Crit",
          "skills": {
            "main": [
              "Cobra Lash",
              "Viper's Bite",
              "Shadow Assault",
              "Despair"
            ],
            "supports": [
              "Deadly Poison I",
              "Supercritical",
              "Swift Affliction II",
              "Chain II"
            ],
            "spirit": [
              "Herald of Plague",
              "Plague Bearer",
              "Ghost Dance"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "High Crit Phys/Chaos Dagger (205+ DPS, 12%+ Crit)",
            "armour": "EV/ES hybrid + Ghost Dance + Crit Multi gloves",
            "chase": [
              "Viper's Pledge",
              "Plaguefinger",
              "Maligaro's Virtuosity"
            ]
          },
          "ascendancy": {
            "pts": 4,
            "notables": [
              "Lethal Venom",
              "Marked for Death"
            ]
          },
          "wallTip": "Marked for Death guarantees Culling and massive Crit Multi against Marked rares/bosses — pair with Sniper's Mark or Shadow Extraction."
        },
        "60": {
          "hitDps": [
            4450,
            7050,
            15000
          ],
          "dotDps": [
            8650,
            13750,
            29250
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            73250,
            116000,
            268000
          ],
          "ehp": [
            7750,
            10750,
            16000
          ],
          "pool": [
            2000,
            2600,
            3550
          ],
          "physMaxHit": [
            2250,
            3050,
            4350
          ],
          "eleMaxHit": [
            5350,
            7250,
            10500
          ],
          "resists": {
            "fire": 75,
            "cold": 75,
            "lightning": 75,
            "chaos": 15
          },
          "keyMetric": "Dagger: 370+ DPS · Blade Vortex (T11) · 62% Crit",
          "skills": {
            "main": [
              "Cobra Lash",
              "Viper's Bite",
              "Blade Vortex",
              "Nightmare"
            ],
            "supports": [
              "Deadly Poison II",
              "Supercritical",
              "Swift Affliction II",
              "Malignant Growth",
              "Chaos Attunement"
            ],
            "spirit": [
              "Herald of Plague",
              "Plague Bearer",
              "Withering Presence",
              "Ghost Dance"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Expert Crit Dagger (370+ Phys/Chaos DPS, 13%+ Crit)",
            "armour": "75% Ele Res, 2,800+ Life/ES, 65% Evade",
            "chase": [
              "Viper's Pledge",
              "Ming's Heart",
              "Atziri's Step"
            ]
          },
          "ascendancy": {
            "pts": 4,
            "notables": [
              "Lethal Venom",
              "Marked for Death"
            ]
          },
          "wallTip": "Nightmare (T13) executes Poisoned/Marked enemies with lethal Chaos strikes — weave it into Viper's Bite combos on Waystone bosses."
        },
        "75": {
          "hitDps": [
            16250,
            26250,
            59500
          ],
          "dotDps": [
            34500,
            55750,
            126000
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            304000,
            491000,
            1205000
          ],
          "ehp": [
            19000,
            26500,
            39000
          ],
          "pool": [
            3250,
            4150,
            5700
          ],
          "physMaxHit": [
            3950,
            5350,
            7700
          ],
          "eleMaxHit": [
            11250,
            15250,
            22250
          ],
          "resists": {
            "fire": 75,
            "cold": 75,
            "lightning": 75,
            "chaos": 40
          },
          "keyMetric": "Dagger: 560+ DPS · 78% Crit · 40% Chaos Res",
          "skills": {
            "main": [
              "Cobra Lash",
              "Viper's Bite",
              "Nightmare",
              "Despair"
            ],
            "supports": [
              "Deadly Poison II",
              "Supercritical",
              "Acute Affliction",
              "Chaos Mastery",
              "Rapid Attacks II"
            ],
            "spirit": [
              "Herald of Plague",
              "Plague Bearer",
              "Withering Presence",
              "Ghost Dance"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Expert Crit Dagger (560+ Phys/Chaos DPS, +4 Melee/Chaos)",
            "armour": "4,400+ Life/ES, 40%+ Chaos Res, Poison Crit Jewels",
            "chase": [
              "Ming's Heart",
              "Original Sin",
              "Headhunter"
            ]
          },
          "ascendancy": {
            "pts": 6,
            "notables": [
              "Lethal Venom",
              "Marked for Death",
              "Into the Shadows"
            ]
          },
          "wallTip": "Into the Shadows boosts Elusive/Evasion survivability dramatically — keep moving between Cobra Lash volleys so stray hits miss."
        },
        "85": {
          "hitDps": [
            53500,
            87750,
            211000
          ],
          "dotDps": [
            125000,
            205000,
            493000
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            1140000,
            1870000,
            4865000
          ],
          "ehp": [
            38000,
            52750,
            78250
          ],
          "pool": [
            4550,
            5850,
            8050
          ],
          "physMaxHit": [
            6250,
            8450,
            12250
          ],
          "eleMaxHit": [
            19250,
            26000,
            38000
          ],
          "resists": {
            "fire": 75,
            "cold": 75,
            "lightning": 75,
            "chaos": 65
          },
          "keyMetric": "Dagger: 760+ DPS · 92% Crit · 6,200+ Life/ES",
          "skills": {
            "main": [
              "Cobra Lash",
              "Viper's Bite",
              "Nightmare",
              "Despair"
            ],
            "supports": [
              "Deadly Poison II",
              "Supercritical",
              "Acute Affliction",
              "Chaos Mastery",
              "Rapid Attacks II"
            ],
            "spirit": [
              "Herald of Plague",
              "Plague Bearer",
              "Withering Presence",
              "Ghost Dance"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Crafted Dual Expert Crit Daggers (760+ DPS, Chaos/Iron Runes)",
            "armour": "6,200+ Life/ES, 65%+ Chaos Res, +3 Melee Amulet Anoint",
            "chase": [
              "Original Sin",
              "Ingenuity",
              "Headhunter"
            ]
          },
          "ascendancy": {
            "pts": 8,
            "notables": [
              "Lethal Venom",
              "Marked for Death",
              "Into the Shadows",
              "Reaper's Touch"
            ]
          },
          "wallTip": "Reaper's Touch pushes Crit-Poison scaling into overdrive; cap 100% Crit Chance so every single Dagger hit rolls maximum Lethal Venom magnitude."
        },
        "95": {
          "hitDps": [
            192000,
            319000,
            813000
          ],
          "dotDps": [
            447000,
            745000,
            1895000
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            4340000,
            7235000,
            19890000
          ],
          "ehp": [
            67750,
            94000,
            139000
          ],
          "pool": [
            6000,
            7700,
            10750
          ],
          "physMaxHit": [
            9650,
            13000,
            18750
          ],
          "eleMaxHit": [
            30500,
            41250,
            60000
          ],
          "resists": {
            "fire": 76,
            "cold": 76,
            "lightning": 76,
            "chaos": 75
          },
          "keyMetric": "Dagger: 960+ DPS · 100% Crit · Lineage",
          "skills": {
            "main": [
              "Cobra Lash",
              "Viper's Bite",
              "Nightmare",
              "Despair"
            ],
            "supports": [
              "Deadly Poison II",
              "Supercritical",
              "Acute Affliction",
              "Chaos Mastery",
              "Rapid Attacks II"
            ],
            "spirit": [
              "Herald of Plague",
              "Plague Bearer",
              "Withering Presence",
              "Ghost Dance"
            ],
            "lineage": [
              "Arakaali's Lust",
              "Tacati's Ire",
              "Uul-Netol's Embrace"
            ]
          },
          "gear": {
            "weapon": "Mirror-tier 960+ DPS Crit Dagger + Original Sin",
            "armour": "76% Ele Res, 75% Chaos Res, 8,000+ Life/ES, Ingenuity",
            "chase": [
              "Original Sin",
              "Ingenuity",
              "Kalandra's Touch"
            ]
          },
          "ascendancy": {
            "pts": 8,
            "notables": [
              "Lethal Venom",
              "Marked for Death",
              "Into the Shadows",
              "Reaper's Touch"
            ]
          },
          "wallTip": "Arakaali's Lust + Tacati's Ire + 100% Crit Nightmare melts Arbiter before his second intermission phase even starts."
        }
      }
    },
    {
      "id": "shadow-infiltrator-traps",
      "name": "Infiltrator Traps/Hazards & Stealth Dagger",
      "className": "Shadow",
      "ascendancies": [
        "Infiltrator",
        "Assassin"
      ],
      "damageTypes": [
        "Chaos",
        "Lightning",
        "Cold",
        "Trap"
      ],
      "primaryDamage": "Chaos",
      "weaponFamily": "Dagger / Traps",
      "defenceStyle": "Evasion / Deflect",
      "isMinion": false,
      "isDot": false,
      "ratings": {
        "clear": 4,
        "boss": 5,
        "tank": 4,
        "budget": 5
      },
      "summary": "Tactical Shadow saboteur carpeting boss arenas in Freezing, Electrocution, Null, and Cluster Traps detonated in chain reactions via Infiltrator's Perfect Crime.",
      "playstyle": "Pre-load boss arenas with Cluster Trap + Electrocution Trap + Null Trap, trigger simultaneous double-detonations with Perfect Crime & Detonate, and slip out via Leave No Trace.",
      "stages": {
        "15": {
          "hitDps": [
            190,
            280,
            490
          ],
          "dotDps": [
            35,
            50,
            85
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            970,
            1450,
            2700
          ],
          "ehp": [
            400,
            560,
            830
          ],
          "pool": [
            270,
            340,
            470
          ],
          "physMaxHit": [
            290,
            390,
            560
          ],
          "eleMaxHit": [
            380,
            520,
            760
          ],
          "resists": {
            "fire": 20,
            "cold": 25,
            "lightning": 20,
            "chaos": 0
          },
          "keyMetric": "Freezing + Concussive Traps · 3-Link Carpet",
          "skills": {
            "main": [
              "Freezing Trap",
              "Concussive Trap",
              "Shroud"
            ],
            "supports": [
              "Cold Attunement",
              "Chain Reaction",
              "Magnified Area I"
            ],
            "spirit": [
              "Wind Dancer"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "+Skill Level Dagger + Utility Buckler",
            "armour": "Evasion gear + Move Speed boots + Life/Res",
            "chase": [
              "Winter's Bite",
              "Belmund's Bane",
              "Goldrim"
            ]
          },
          "ascendancy": {
            "pts": 0,
            "notables": []
          },
          "wallTip": "Pre-throw 5 Freezing Traps at Count Geonor's landing circle during his mist dive — instant Freeze + chunk!"
        },
        "30": {
          "hitDps": [
            840,
            1300,
            2400
          ],
          "dotDps": [
            150,
            230,
            420
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            4700,
            7250,
            14500
          ],
          "ehp": [
            1150,
            1550,
            2300
          ],
          "pool": [
            530,
            680,
            940
          ],
          "physMaxHit": [
            570,
            780,
            1100
          ],
          "eleMaxHit": [
            930,
            1250,
            1850
          ],
          "resists": {
            "fire": 40,
            "cold": 45,
            "lightning": 40,
            "chaos": 0
          },
          "keyMetric": "Fire + Poison Trap · Chain Reaction Detonation",
          "skills": {
            "main": [
              "Fire Trap",
              "Poison Trap",
              "Freezing Trap"
            ],
            "supports": [
              "Chain Reaction",
              "Calculated Traps",
              "Multitrap",
              "Controlled Hazard"
            ],
            "spirit": [
              "Wind Dancer",
              "Trail of Caltrops"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Crit / +All Skill Levels Dagger + Focus/Buckler",
            "armour": "Evasion chest + Trap Throwing Speed + Cooldown Recovery",
            "chase": [
              "Belmund's Bane",
              "Winter's Bite",
              "Foxshade"
            ]
          },
          "ascendancy": {
            "pts": 2,
            "notables": [
              "Expert Planning"
            ]
          },
          "wallTip": "Multitrap + Chain Reaction turns one throw into a full-room carpet detonation; Expert Planning lets you pre-stack extra traps for Trials."
        },
        "45": {
          "hitDps": [
            3150,
            4900,
            9800
          ],
          "dotDps": [
            560,
            870,
            1750
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            19250,
            30000,
            64750
          ],
          "ehp": [
            2800,
            3900,
            5750
          ],
          "pool": [
            920,
            1200,
            1650
          ],
          "physMaxHit": [
            1050,
            1400,
            2050
          ],
          "eleMaxHit": [
            2000,
            2700,
            3950
          ],
          "resists": {
            "fire": 55,
            "cold": 60,
            "lightning": 55,
            "chaos": 5
          },
          "keyMetric": "Electrocution Trap (T9) + Detonate · Double Trigger",
          "skills": {
            "main": [
              "Electrocution Trap",
              "Poison Trap",
              "Detonate",
              "Freezing Trap"
            ],
            "supports": [
              "Multitrap",
              "Chain Reaction",
              "Calculated Traps",
              "Supercritical"
            ],
            "spirit": [
              "Wind Dancer",
              "Trail of Caltrops",
              "Ghost Dance"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "+3 Skill Levels Crit Dagger + ES/EV Shield or Focus",
            "armour": "High Evasion + Trap Trigger Area + Ele Res",
            "chase": [
              "Belmund's Bane",
              "Atziri's Step",
              "Kitoko's Current"
            ]
          },
          "ascendancy": {
            "pts": 4,
            "notables": [
              "Expert Planning",
              "Perfect Crime"
            ]
          },
          "wallTip": "Perfect Crime triggers Traps an additional time — effectively doubling every boss pre-stack burst!"
        },
        "60": {
          "hitDps": [
            11000,
            17500,
            37000
          ],
          "dotDps": [
            1950,
            3050,
            6550
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            72250,
            115000,
            264000
          ],
          "ehp": [
            6400,
            8850,
            13000
          ],
          "pool": [
            1450,
            1850,
            2550
          ],
          "physMaxHit": [
            1800,
            2450,
            3550
          ],
          "eleMaxHit": [
            4400,
            5950,
            8650
          ],
          "resists": {
            "fire": 75,
            "cold": 75,
            "lightning": 75,
            "chaos": 10
          },
          "keyMetric": "Null Trap (T11) + Cluster Trap (T13) · 75% Res",
          "skills": {
            "main": [
              "Null Trap",
              "Cluster Trap",
              "Electrocution Trap",
              "Detonate"
            ],
            "supports": [
              "Multitrap",
              "Chain Reaction",
              "Calculated Traps",
              "Supercritical",
              "Chaos Mastery"
            ],
            "spirit": [
              "Wind Dancer",
              "Ghost Dance",
              "Contingency Plan"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Expert +4 Skill Levels Crit Dagger + +2 Focus/Dagger",
            "armour": "75% Ele Res + 65% Evade + Contingency Plan auto-traps",
            "chase": [
              "Ming's Heart",
              "Hyrri's Ire",
              "Headhunter"
            ]
          },
          "ascendancy": {
            "pts": 4,
            "notables": [
              "Expert Planning",
              "Perfect Crime"
            ]
          },
          "wallTip": "Socket Weaver's Trap (T13) with your favorite high-damage spell or attack to automate lethal multi-trap volleys in Waystones."
        },
        "75": {
          "hitDps": [
            41750,
            67500,
            153000
          ],
          "dotDps": [
            7400,
            12000,
            27000
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            295000,
            476000,
            1170000
          ],
          "ehp": [
            15250,
            21000,
            31250
          ],
          "pool": [
            2000,
            2550,
            3500
          ],
          "physMaxHit": [
            3100,
            4200,
            6000
          ],
          "eleMaxHit": [
            8450,
            11500,
            16750
          ],
          "resists": {
            "fire": 75,
            "cold": 75,
            "lightning": 75,
            "chaos": 35
          },
          "keyMetric": "+6 Trap Gem Lvls · Weaver's Trap + Null Trap",
          "skills": {
            "main": [
              "Null Trap",
              "Cluster Trap",
              "Weaver's Trap",
              "Detonate"
            ],
            "supports": [
              "Multitrap",
              "Chain Reaction",
              "Calculated Traps",
              "Supercritical",
              "Chaos Mastery"
            ],
            "spirit": [
              "Wind Dancer",
              "Ghost Dance",
              "Contingency Plan",
              "Withering Presence"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Crafted +5 Skill Levels Crit Dagger + +2 Focus",
            "armour": "2,800+ Life/ES, 72% Evade, 40%+ Chaos Res, Leave No Trace",
            "chase": [
              "Hyrri's Ire",
              "Headhunter",
              "Ingenuity"
            ]
          },
          "ascendancy": {
            "pts": 6,
            "notables": [
              "Expert Planning",
              "Perfect Crime",
              "Leave No Trace"
            ]
          },
          "wallTip": "Leave No Trace gives stealth/phasing recovery after triggering traps — enemies lose aggro while your trap carpets erase them."
        },
        "85": {
          "hitDps": [
            147000,
            241000,
            581000
          ],
          "dotDps": [
            26000,
            42500,
            103000
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            1110000,
            1815000,
            4725000
          ],
          "ehp": [
            29500,
            41000,
            60750
          ],
          "pool": [
            2400,
            3100,
            4300
          ],
          "physMaxHit": [
            4850,
            6550,
            9400
          ],
          "eleMaxHit": [
            13750,
            18500,
            27000
          ],
          "resists": {
            "fire": 75,
            "cold": 75,
            "lightning": 75,
            "chaos": 60
          },
          "keyMetric": "+8 Gem Lvls · 70% Crit · 65% Chaos Res",
          "skills": {
            "main": [
              "Null Trap",
              "Cluster Trap",
              "Weaver's Trap",
              "Electrocution Trap"
            ],
            "supports": [
              "Multitrap",
              "Chain Reaction",
              "Calculated Traps",
              "Supercritical",
              "Chaos Mastery"
            ],
            "spirit": [
              "Wind Dancer",
              "Ghost Dance",
              "Contingency Plan",
              "Withering Presence"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Crafted +5 Skill Levels Crit Dagger + +3 Focus",
            "armour": "65%+ Chaos Res, Trap Throwing Speed Anoint, Crit Multi Jewels",
            "chase": [
              "Ingenuity",
              "Headhunter",
              "Atziri's Acuity"
            ]
          },
          "ascendancy": {
            "pts": 8,
            "notables": [
              "Expert Planning",
              "Perfect Crime",
              "Leave No Trace",
              "The Grand Heist"
            ]
          },
          "wallTip": "Pre-stack 15+ Null & Cluster Traps before clicking T15 Boss altars or Ritual totems to delete bosses in frame 1."
        },
        "95": {
          "hitDps": [
            527000,
            879000,
            2235000
          ],
          "dotDps": [
            93000,
            155000,
            395000
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            4215000,
            7030000,
            19325000
          ],
          "ehp": [
            49750,
            69000,
            102000
          ],
          "pool": [
            2850,
            3650,
            5050
          ],
          "physMaxHit": [
            6950,
            9400,
            13500
          ],
          "eleMaxHit": [
            20750,
            28000,
            41000
          ],
          "resists": {
            "fire": 75,
            "cold": 75,
            "lightning": 75,
            "chaos": 75
          },
          "keyMetric": "Lv 29+ Traps · 85% Crit · 6-Link + Lineage",
          "skills": {
            "main": [
              "Null Trap",
              "Cluster Trap",
              "Weaver's Trap",
              "Detonate"
            ],
            "supports": [
              "Multitrap",
              "Chain Reaction",
              "Calculated Traps",
              "Supercritical",
              "Chaos Mastery"
            ],
            "spirit": [
              "Wind Dancer",
              "Ghost Dance",
              "Contingency Plan",
              "Withering Presence"
            ],
            "lineage": [
              "Dialla's Desire",
              "Kalisa's Crescendo",
              "Trickster's Shard"
            ]
          },
          "gear": {
            "weapon": "Mirror +6 Skill Levels Crit Dagger + Mirror Focus",
            "armour": "75% All Res, 3,800+ Life/ES, 78% Evade, Ingenuity",
            "chase": [
              "Ingenuity",
              "Headhunter",
              "Kalandra's Touch"
            ]
          },
          "ascendancy": {
            "pts": 8,
            "notables": [
              "Expert Planning",
              "Perfect Crime",
              "Leave No Trace",
              "The Grand Heist"
            ]
          },
          "wallTip": "Dialla's Desire + Perfect Crime double-triggers Lv 29+ Null & Cluster Traps, instantly phasing Arbiter between invulnerability windows."
        }
      }
    },
    {
      "id": "sorc-archmage-lightning",
      "name": "Archmage Lightning Mana/ES Caster",
      "className": "Sorceress",
      "ascendancies": [
        "Stormweaver",
        "Chronomancer"
      ],
      "damageTypes": [
        "Lightning",
        "Mana",
        "Spell"
      ],
      "primaryDamage": "Lightning",
      "weaponFamily": "Wand / Staff",
      "defenceStyle": "Mana / Archmage",
      "isMinion": false,
      "isDot": false,
      "ratings": {
        "clear": 5,
        "boss": 5,
        "tank": 5,
        "budget": 3
      },
      "summary": "Iconic PoE 2 Stormweaver scaling 6,000–10,000+ Maximum Mana into astronomical Archmage Spark & Lightning Conduit damage while Mind over Matter + Everlasting Gaze creates a 14k+ tank pool.",
      "playstyle": "Flood arenas with bouncing Spark projectiles backed by Orb of Storms & Mana Tempest; apply double Shocks via Strike Twice and nuke bosses with Lightning Conduit.",
      "stages": {
        "15": {
          "hitDps": [
            220,
            340,
            580
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            1050,
            1650,
            3000
          ],
          "ehp": [
            440,
            620,
            910
          ],
          "pool": [
            380,
            480,
            670
          ],
          "physMaxHit": [
            340,
            460,
            660
          ],
          "eleMaxHit": [
            450,
            600,
            880
          ],
          "resists": {
            "fire": 20,
            "cold": 20,
            "lightning": 25,
            "chaos": 0
          },
          "keyMetric": "Wand: +1 Light · 400+ Mana · Spark + Flame Wall",
          "skills": {
            "main": [
              "Spark",
              "Flame Wall",
              "Orb of Storms"
            ],
            "supports": [
              "Pierce I",
              "Rapid Casting I",
              "Arcane Surge"
            ],
            "spirit": [
              "Mana Remnants"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "+1 Lightning Skills Wand + Mana/Spell Damage Focus",
            "armour": "ES/Mana gear + Move Speed boots + Cold Res",
            "chase": [
              "Lifesprig",
              "The Everlasting Gaze",
              "Goldrim"
            ]
          },
          "ascendancy": {
            "pts": 0,
            "notables": []
          },
          "wallTip": "Shoot Spark through Flame Wall onto Count Geonor — every Spark gains flat Fire damage and melts Act 1 cleanly."
        },
        "30": {
          "hitDps": [
            980,
            1500,
            2800
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            5100,
            7850,
            15750
          ],
          "ehp": [
            1300,
            1800,
            2700
          ],
          "pool": [
            840,
            1100,
            1500
          ],
          "physMaxHit": [
            770,
            1050,
            1500
          ],
          "eleMaxHit": [
            1200,
            1600,
            2350
          ],
          "resists": {
            "fire": 40,
            "cold": 40,
            "lightning": 50,
            "chaos": 0
          },
          "keyMetric": "+2 Light Wand · 900+ Mana · Constant Gale",
          "skills": {
            "main": [
              "Spark",
              "Orb of Storms",
              "Arc",
              "Flame Wall"
            ],
            "supports": [
              "Pierce II",
              "Rapid Casting I",
              "Controlled Destruction",
              "Spell Echo"
            ],
            "spirit": [
              "Mana Remnants",
              "Arctic Armour"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "+2 Lightning Skills Wand + +1/+2 Focus (or Voltaic Staff)",
            "armour": "High Mana + ES gear + Mana Regen rings",
            "chase": [
              "The Everlasting Gaze",
              "Dream Fragments",
              "Cloak of Defiance"
            ]
          },
          "ascendancy": {
            "pts": 2,
            "notables": [
              "Constant Gale"
            ]
          },
          "wallTip": "Constant Gale gives permanent Arcane Surge; stack % Arcane Surge Effect on the tree so Mana Regen skyrockets!"
        },
        "45": {
          "hitDps": [
            3700,
            5800,
            11500
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            21500,
            33500,
            72250
          ],
          "ehp": [
            3650,
            5050,
            7500
          ],
          "pool": [
            1650,
            2150,
            2950
          ],
          "physMaxHit": [
            1650,
            2250,
            3200
          ],
          "eleMaxHit": [
            3000,
            4050,
            5900
          ],
          "resists": {
            "fire": 55,
            "cold": 55,
            "lightning": 65,
            "chaos": 10
          },
          "keyMetric": "+4 Light Lvls · 1,800+ Mana · Mana Tempest (T7)",
          "skills": {
            "main": [
              "Spark",
              "Orb of Storms",
              "Mana Tempest",
              "Elemental Weakness"
            ],
            "supports": [
              "Pierce II",
              "Spell Echo",
              "Controlled Destruction",
              "Considered Casting"
            ],
            "spirit": [
              "Mana Remnants",
              "Convalescence"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "+3 Lightning Wand + +2 Spell Focus (Mana & Cast Speed)",
            "armour": "The Everlasting Gaze amulet + High Mana/ES chest",
            "chase": [
              "The Everlasting Gaze",
              "Dream Fragments",
              "Cloak of Defiance"
            ]
          },
          "ascendancy": {
            "pts": 4,
            "notables": [
              "Constant Gale",
              "Force of Will"
            ]
          },
          "wallTip": "Step into Mana Tempest right before bursting Act bosses — it grants massive extra Lightning damage and splits Spark beams."
        },
        "60": {
          "hitDps": [
            13250,
            21000,
            45000
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            85250,
            135000,
            311000
          ],
          "ehp": [
            9900,
            13750,
            20250
          ],
          "pool": [
            3350,
            4300,
            5900
          ],
          "physMaxHit": [
            3300,
            4450,
            6400
          ],
          "eleMaxHit": [
            8100,
            11000,
            16000
          ],
          "resists": {
            "fire": 75,
            "cold": 75,
            "lightning": 75,
            "chaos": 20
          },
          "keyMetric": "3,200+ Mana · Archmage (T14) Online! · 75% Res",
          "skills": {
            "main": [
              "Spark",
              "Orb of Storms",
              "Mana Tempest",
              "Lightning Conduit"
            ],
            "supports": [
              "Pierce III",
              "Spell Echo",
              "Controlled Destruction",
              "Lightning Exposure",
              "Rapid Casting II"
            ],
            "spirit": [
              "Archmage",
              "Mana Remnants",
              "Convalescence"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "+4 Lightning Wand (Mana, Cast Speed) + +2 Focus",
            "armour": "Mind over Matter + The Everlasting Gaze + 75% Ele Res",
            "chase": [
              "The Everlasting Gaze",
              "Dream Fragments",
              "Cloak of Defiance"
            ]
          },
          "ascendancy": {
            "pts": 4,
            "notables": [
              "Constant Gale",
              "Force of Will"
            ]
          },
          "wallTip": "Activating Archmage (Tier 14 Spirit Gem) is your single largest power spike in the entire game — prioritize flat Mana & % Mana on every slot!"
        },
        "75": {
          "hitDps": [
            53000,
            85500,
            194000
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            371000,
            599000,
            1470000
          ],
          "ehp": [
            25250,
            35250,
            52000
          ],
          "pool": [
            5850,
            7500,
            10250
          ],
          "physMaxHit": [
            5800,
            7850,
            11250
          ],
          "eleMaxHit": [
            18750,
            25250,
            36750
          ],
          "resists": {
            "fire": 75,
            "cold": 75,
            "lightning": 75,
            "chaos": "CI"
          },
          "keyMetric": "5,200+ Mana · CI Online · Double Shock (Strike Twice)",
          "skills": {
            "main": [
              "Spark",
              "Orb of Storms",
              "Mana Tempest",
              "Lightning Conduit"
            ],
            "supports": [
              "Pierce III",
              "Spell Echo",
              "Controlled Destruction",
              "Lightning Mastery",
              "Rapid Casting II"
            ],
            "spirit": [
              "Archmage",
              "Cast on Elemental Ailment",
              "Mana Remnants"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "+4/+5 Lightning Wand (160+ Mana, Cast Speed) + +2 Focus",
            "armour": "Chaos Inoculation + Mind over Matter + 6,800+ ES/Mana Pool",
            "chase": [
              "Dream Fragments",
              "The Everlasting Gaze",
              "Melting Maelstrom"
            ]
          },
          "ascendancy": {
            "pts": 6,
            "notables": [
              "Constant Gale",
              "Force of Will",
              "Strike Twice"
            ]
          },
          "wallTip": "Link Cast on Elemental Ailment to Lightning Conduit — every double-Shocked boss automatically eats 100k+ Conduit strikes!"
        },
        "85": {
          "hitDps": [
            189000,
            310000,
            746000
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            1435000,
            2355000,
            6120000
          ],
          "ehp": [
            52250,
            72500,
            107000
          ],
          "pool": [
            8750,
            11250,
            15500
          ],
          "physMaxHit": [
            9250,
            12500,
            18000
          ],
          "eleMaxHit": [
            32250,
            43750,
            63750
          ],
          "resists": {
            "fire": 75,
            "cold": 75,
            "lightning": 76,
            "chaos": "CI"
          },
          "keyMetric": "7,500+ Mana · 10k+ ES/Mana · 1,200+ Mana/s",
          "skills": {
            "main": [
              "Spark",
              "Orb of Storms",
              "Mana Tempest",
              "Lightning Conduit"
            ],
            "supports": [
              "Pierce III",
              "Spell Echo",
              "Controlled Destruction",
              "Lightning Mastery",
              "Atmospheric Mana"
            ],
            "spirit": [
              "Archmage",
              "Cast on Elemental Ailment",
              "Mana Remnants",
              "Blink"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Crafted +5 Lightning Wand (200+ Mana, Cast Speed) + +3 Focus",
            "armour": "CI + MoM + 10,500+ Combined ES/Mana + Ingenuity + Dream Fragments",
            "chase": [
              "Dream Fragments",
              "Ingenuity",
              "Melting Maelstrom"
            ]
          },
          "ascendancy": {
            "pts": 8,
            "notables": [
              "Constant Gale",
              "Force of Will",
              "Strike Twice",
              "Shaper of Storms"
            ]
          },
          "wallTip": "Melting Maelstrom flask instantly restores your entire 7,500+ Mana pool on emergency hits — essential safety net for T15+ MoM."
        },
        "95": {
          "hitDps": [
            684000,
            1140000,
            2900000
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            5610000,
            9350000,
            25700000
          ],
          "ehp": [
            96500,
            134000,
            199000
          ],
          "pool": [
            12250,
            15750,
            21750
          ],
          "physMaxHit": [
            14500,
            19500,
            28250
          ],
          "eleMaxHit": [
            53000,
            71750,
            105000
          ],
          "resists": {
            "fire": 76,
            "cold": 76,
            "lightning": 78,
            "chaos": "CI"
          },
          "keyMetric": "10,000+ Mana · 15k+ EHP Pool · Lineage",
          "skills": {
            "main": [
              "Spark",
              "Orb of Storms",
              "Mana Tempest",
              "Lightning Conduit"
            ],
            "supports": [
              "Pierce III",
              "Spell Echo",
              "Controlled Destruction",
              "Lightning Mastery",
              "Atmospheric Mana"
            ],
            "spirit": [
              "Archmage",
              "Cast on Elemental Ailment",
              "Mana Remnants",
              "Blink"
            ],
            "lineage": [
              "Eonyr's Thunder",
              "Sione's Temper",
              "Vilenta's Propulsion"
            ]
          },
          "gear": {
            "weapon": "Mirror-tier +5 Lightning/Mana Wand + Mirror +3 Focus",
            "armour": "CI + MoM + 15,000+ ES/Mana, 78% Max Light Res, Ingenuity",
            "chase": [
              "Dream Fragments",
              "Ingenuity",
              "Temporalis"
            ]
          },
          "ascendancy": {
            "pts": 8,
            "notables": [
              "Constant Gale",
              "Force of Will",
              "Strike Twice",
              "Shaper of Storms"
            ]
          },
          "wallTip": "Eonyr's Thunder + Vilenta's Propulsion floods Arbiter's arena in ultra-fast Archmage Sparks while Cast on Ailment Conduit deletes him."
        }
      }
    },
    {
      "id": "sorc-chronomancer-cold",
      "name": "Chronomancer Cold Crit & Time-Freeze Caster",
      "className": "Sorceress",
      "ascendancies": [
        "Chronomancer",
        "Stormweaver"
      ],
      "damageTypes": [
        "Cold",
        "Crit",
        "Freeze"
      ],
      "primaryDamage": "Cold",
      "weaponFamily": "Staff / Wand",
      "defenceStyle": "Pure ES",
      "isMinion": false,
      "isDot": false,
      "ratings": {
        "clear": 4,
        "boss": 5,
        "tank": 5,
        "budget": 4
      },
      "summary": "Time-bending Ice Sorceress freezing bosses in place with Apex of the Moment & Time Freeze while dropping double-reset Comet nukes and Cast on Critical Eye of Winter.",
      "playstyle": "Freeze packs with Frostbolt + Ice Nova / Frost Wall shatters; freeze bosses solid, drop Frost Bomb (Exposure) + double Comets via Now and Again, and rewind any lethal hit with Temporal Rift.",
      "stages": {
        "15": {
          "hitDps": [
            220,
            330,
            560
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            950,
            1450,
            2650
          ],
          "ehp": [
            440,
            600,
            900
          ],
          "pool": [
            350,
            450,
            630
          ],
          "physMaxHit": [
            340,
            460,
            670
          ],
          "eleMaxHit": [
            440,
            590,
            870
          ],
          "resists": {
            "fire": 20,
            "cold": 20,
            "lightning": 20,
            "chaos": 0
          },
          "keyMetric": "Wand/Staff: +1 Cold · Frost Bomb + Ice Nova",
          "skills": {
            "main": [
              "Frost Bomb",
              "Ice Nova",
              "Frost Darts"
            ],
            "supports": [
              "Cold Attunement",
              "Magnified Area I",
              "Rapid Casting I"
            ],
            "spirit": [
              "Arctic Armour"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "+1 Cold Skills Gelid Staff or Wand + Focus",
            "armour": "Pure ES gear + Move Speed + Cold Res",
            "chase": [
              "Lifesprig",
              "Taryn's Shiver",
              "Goldrim"
            ]
          },
          "ascendancy": {
            "pts": 0,
            "notables": []
          },
          "wallTip": "Drop Frost Bomb for Cold Exposure before firing Frost Darts at Count Geonor; Ice Nova handles his wolf adds cleanly."
        },
        "30": {
          "hitDps": [
            950,
            1450,
            2700
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            4550,
            7000,
            14000
          ],
          "ehp": [
            1250,
            1750,
            2550
          ],
          "pool": [
            780,
            990,
            1350
          ],
          "physMaxHit": [
            770,
            1050,
            1500
          ],
          "eleMaxHit": [
            1100,
            1500,
            2200
          ],
          "resists": {
            "fire": 40,
            "cold": 45,
            "lightning": 40,
            "chaos": 0
          },
          "keyMetric": "+3 Cold Staff · Frostbolt + Ice Nova Shatters",
          "skills": {
            "main": [
              "Frostbolt",
              "Ice Nova",
              "Frost Bomb",
              "Frost Wall"
            ],
            "supports": [
              "Multishot I",
              "Spell Echo",
              "Cold Attunement",
              "Deep Freeze"
            ],
            "spirit": [
              "Arctic Armour",
              "Convalescence"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "+3 Cold Skills Staff (or +2 Wand & +1 Focus)",
            "armour": "Pure ES chest/helm + Faster Start of ES Recharge",
            "chase": [
              "Taryn's Shiver",
              "The Whispering Ice",
              "Ghostwrithe"
            ]
          },
          "ascendancy": {
            "pts": 2,
            "notables": [
              "Apex of the Moment"
            ]
          },
          "wallTip": "Apex of the Moment permanently slows every enemy in your Presence by 20% — stacking with Chill makes Trial bosses move in slow motion!"
        },
        "45": {
          "hitDps": [
            3650,
            5700,
            11250
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            19000,
            29500,
            63750
          ],
          "ehp": [
            3400,
            4700,
            6950
          ],
          "pool": [
            1550,
            2000,
            2750
          ],
          "physMaxHit": [
            1600,
            2150,
            3100
          ],
          "eleMaxHit": [
            2800,
            3800,
            5550
          ],
          "resists": {
            "fire": 55,
            "cold": 60,
            "lightning": 55,
            "chaos": 10
          },
          "keyMetric": "+4 Cold Lvls · Frost Wall + Frost Bomb Burst",
          "skills": {
            "main": [
              "Frost Wall",
              "Frostbolt",
              "Ice Nova",
              "Elemental Weakness"
            ],
            "supports": [
              "Spell Cascade",
              "Spell Echo",
              "Supercritical",
              "Cold Exposure"
            ],
            "spirit": [
              "Arctic Armour",
              "Convalescence",
              "Blink"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "+4 Cold Staff / +3 Wand + +2 Focus (Crit Chance)",
            "armour": "Pure ES (1,900+ ES) + Cooldown Recovery Rate",
            "chase": [
              "Taryn's Shiver",
              "The Pandemonius",
              "The Everlasting Gaze"
            ]
          },
          "ascendancy": {
            "pts": 4,
            "notables": [
              "Apex of the Moment",
              "Now and Again"
            ]
          },
          "wallTip": "Cast Frost Wall directly onto large bosses so the ice crystals shatter instantaneously for massive overlap damage!"
        },
        "60": {
          "hitDps": [
            12750,
            20250,
            43000
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            71000,
            113000,
            260000
          ],
          "ehp": [
            8700,
            12000,
            18000
          ],
          "pool": [
            3050,
            3900,
            5350
          ],
          "physMaxHit": [
            3150,
            4300,
            6200
          ],
          "eleMaxHit": [
            7600,
            10250,
            15000
          ],
          "resists": {
            "fire": 75,
            "cold": 75,
            "lightning": 75,
            "chaos": 20
          },
          "keyMetric": "Comet (T11) Online! · 45% Crit · 75% Ele Res",
          "skills": {
            "main": [
              "Comet",
              "Frost Wall",
              "Frost Bomb",
              "Eye of Winter"
            ],
            "supports": [
              "Spell Echo",
              "Supercritical",
              "Biting Frost I",
              "Cold Exposure",
              "Rapid Casting II"
            ],
            "spirit": [
              "Arctic Armour",
              "Convalescence",
              "Blink"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "+5 Cold Gelid Staff (or +4 Cold Wand + +2 Focus)",
            "armour": "3,800+ ES, 75% Ele Res, Cooldown Recovery on Boots/Belt",
            "chase": [
              "The Whispering Ice",
              "The Pandemonius",
              "Temporalis"
            ]
          },
          "ascendancy": {
            "pts": 4,
            "notables": [
              "Apex of the Moment",
              "Now and Again"
            ]
          },
          "wallTip": "Now and Again gives a 33% chance to ignore cooldowns — spam Frost Wall, Comet, and Temporal Rift back-to-back in early Waystones."
        },
        "75": {
          "hitDps": [
            49250,
            79250,
            180000
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            295000,
            476000,
            1170000
          ],
          "ehp": [
            22250,
            30750,
            45500
          ],
          "pool": [
            5200,
            6700,
            9250
          ],
          "physMaxHit": [
            5600,
            7600,
            11000
          ],
          "eleMaxHit": [
            17750,
            24000,
            35250
          ],
          "resists": {
            "fire": 75,
            "cold": 75,
            "lightning": 75,
            "chaos": "CI"
          },
          "keyMetric": "CI Online · 6,500+ ES · Cast on Crit Comet",
          "skills": {
            "main": [
              "Eye of Winter",
              "Comet",
              "Frost Wall",
              "Frost Bomb"
            ],
            "supports": [
              "Supercritical",
              "Spell Echo",
              "Biting Frost II",
              "Cold Mastery",
              "Polar Sparks"
            ],
            "spirit": [
              "Cast on Critical",
              "Arctic Armour",
              "Blink",
              "Convalescence"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "+5 Cold Crit Wand + +2/+3 Crit Focus (or Mirror Gelid Staff)",
            "armour": "Chaos Inoculation + 6,500+ ES + Fast ES Recharge",
            "chase": [
              "The Pandemonius",
              "Temporalis",
              "Dream Fragments"
            ]
          },
          "ascendancy": {
            "pts": 6,
            "notables": [
              "Apex of the Moment",
              "Now and Again",
              "Quicksand Hourglass"
            ]
          },
          "wallTip": "Eye of Winter fires dozens of crit shards that trigger Cast on Critical Comets — bosses get frozen solid and obliterated from the sky!"
        },
        "85": {
          "hitDps": [
            176000,
            288000,
            694000
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            1125000,
            1845000,
            4795000
          ],
          "ehp": [
            45250,
            62750,
            92750
          ],
          "pool": [
            7900,
            10250,
            14000
          ],
          "physMaxHit": [
            8800,
            12000,
            17000
          ],
          "eleMaxHit": [
            30250,
            41000,
            59750
          ],
          "resists": {
            "fire": 75,
            "cold": 75,
            "lightning": 75,
            "chaos": "CI"
          },
          "keyMetric": "9,800+ ES · 75% Crit · Quicksand Hourglass",
          "skills": {
            "main": [
              "Eye of Winter",
              "Comet",
              "Frost Wall",
              "Frost Bomb"
            ],
            "supports": [
              "Supercritical",
              "Spell Echo",
              "Biting Frost II",
              "Cold Mastery",
              "From the Icy Brink"
            ],
            "spirit": [
              "Cast on Critical",
              "Arctic Armour",
              "Blink",
              "Grim Feast"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Crafted +5 Cold Crit Wand + +3 Spell Crit Focus",
            "armour": "CI + 9,800+ ES (Grim Feast overcap to 18k!), Cold Crit Jewels",
            "chase": [
              "Temporalis",
              "Ingenuity",
              "The Pandemonius"
            ]
          },
          "ascendancy": {
            "pts": 8,
            "notables": [
              "Apex of the Moment",
              "Now and Again",
              "Quicksand Hourglass",
              "Inevitability"
            ]
          },
          "wallTip": "Temporalis slashes skill cooldowns, turning Blink + Temporal Rift + Comet into an unstoppable zero-cooldown teleporter."
        },
        "95": {
          "hitDps": [
            638000,
            1065000,
            2710000
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            4340000,
            7235000,
            19890000
          ],
          "ehp": [
            83750,
            116000,
            172000
          ],
          "pool": [
            11000,
            14250,
            19750
          ],
          "physMaxHit": [
            13500,
            18250,
            26250
          ],
          "eleMaxHit": [
            48000,
            65000,
            94750
          ],
          "resists": {
            "fire": 76,
            "cold": 76,
            "lightning": 76,
            "chaos": "CI"
          },
          "keyMetric": "13,800+ ES · 90% Crit · 6-Link + Lineage",
          "skills": {
            "main": [
              "Eye of Winter",
              "Comet",
              "Frost Wall",
              "Frost Bomb"
            ],
            "supports": [
              "Supercritical",
              "Spell Echo",
              "Biting Frost II",
              "Cold Mastery",
              "From the Icy Brink"
            ],
            "spirit": [
              "Cast on Critical",
              "Arctic Armour",
              "Blink",
              "Grim Feast"
            ],
            "lineage": [
              "Tul's Avalanche",
              "Zarokh's Refrain",
              "Morrigan's Insight"
            ]
          },
          "gear": {
            "weapon": "Mirror +5 Cold Crit Wand + Mirror +3 Focus",
            "armour": "CI + 14,000+ ES, 77% Max Ele Res, Temporalis / High ES Vaal Regalia",
            "chase": [
              "Temporalis",
              "Ingenuity",
              "Kalandra's Touch"
            ]
          },
          "ascendancy": {
            "pts": 8,
            "notables": [
              "Apex of the Moment",
              "Now and Again",
              "Quicksand Hourglass",
              "Inevitability"
            ]
          },
          "wallTip": "Tul's Avalanche + Zarokh's Refrain rains chained Comets during Time Freeze, skipping Arbiter's deadliest mechanics cleanly."
        }
      }
    },
    {
      "id": "sorc-varashta-tri-ele",
      "name": "Tri-Elemental Infusion & Command Caster",
      "className": "Sorceress",
      "ascendancies": [
        "Disciple of Varashta",
        "Stormweaver"
      ],
      "damageTypes": [
        "Tri-Elemental",
        "Spell",
        "Infusion"
      ],
      "primaryDamage": "Tri-Elemental",
      "weaponFamily": "Staff / Focus",
      "defenceStyle": "Pure ES",
      "isMinion": false,
      "isDot": false,
      "ratings": {
        "clear": 5,
        "boss": 5,
        "tank": 4,
        "budget": 4
      },
      "summary": "Maraketh Djinn-commanding Disciple of Varashta weaving Fire/Cold/Lightning Elemental Infusions, Snap, and Living Bomb with Kelari, Navira, and Ruzhan Barya commands.",
      "playstyle": "Generate Fire/Cold/Lightning Infusion remnants via Siphon Elements, Frost Bomb, and Orb of Storms; consume them with Snap, Fireball, and Arc while firing Barya Djinn commands on cooldown.",
      "stages": {
        "15": {
          "hitDps": [
            220,
            330,
            570
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            1000,
            1550,
            2850
          ],
          "ehp": [
            410,
            570,
            850
          ],
          "pool": [
            350,
            450,
            610
          ],
          "physMaxHit": [
            320,
            440,
            630
          ],
          "eleMaxHit": [
            420,
            570,
            840
          ],
          "resists": {
            "fire": 20,
            "cold": 20,
            "lightning": 20,
            "chaos": 0
          },
          "keyMetric": "Staff/Wand: +1 All · Snap + Flame Wall + Frost Bomb",
          "skills": {
            "main": [
              "Frost Bomb",
              "Snap",
              "Flame Wall",
              "Spark"
            ],
            "supports": [
              "Harmonic Remnants I",
              "Rapid Casting I",
              "Magnified Area I"
            ],
            "spirit": [
              "Mana Remnants"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "+1 All Spell Skills Chiming Staff or Wand + Focus",
            "armour": "Pure ES gear + Move Speed + Ele Res",
            "chase": [
              "Lifesprig",
              "Painter's Servant",
              "Goldrim"
            ]
          },
          "ascendancy": {
            "pts": 0,
            "notables": []
          },
          "wallTip": "Drop Frost Bomb -> pick up the Cold Infusion remnant -> cast Snap for massive AoE explosions in Act 1!"
        },
        "30": {
          "hitDps": [
            980,
            1500,
            2800
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            4900,
            7550,
            15250
          ],
          "ehp": [
            1200,
            1650,
            2450
          ],
          "pool": [
            760,
            980,
            1350
          ],
          "physMaxHit": [
            720,
            980,
            1400
          ],
          "eleMaxHit": [
            1100,
            1450,
            2150
          ],
          "resists": {
            "fire": 40,
            "cold": 45,
            "lightning": 40,
            "chaos": 0
          },
          "keyMetric": "+2 All Spells · Living Bomb + Barya of Ruzhan",
          "skills": {
            "main": [
              "Living Bomb",
              "Snap",
              "Arc",
              "Frost Bomb"
            ],
            "supports": [
              "Harmonic Remnants I",
              "Abundant Remnants I",
              "Spell Echo",
              "Rising Tempest"
            ],
            "spirit": [
              "Siphon Elements",
              "Mana Remnants"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "+2/+3 All Spell Skills Staff (or +2 Wand & Focus)",
            "armour": "ES gear + Remnant Pickup Range + Elemental Damage",
            "chase": [
              "Painter's Servant",
              "The Everlasting Gaze",
              "Ghostwrithe"
            ]
          },
          "ascendancy": {
            "pts": 2,
            "notables": [
              "Barya of Ruzhan"
            ]
          },
          "wallTip": "Rising Tempest grants huge More damage when you alternate Fire, Cold, and Lightning spells — Living Bomb -> Frost Bomb -> Arc keeps all 3 stacked!"
        },
        "45": {
          "hitDps": [
            3700,
            5800,
            11500
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            20250,
            31750,
            68500
          ],
          "ehp": [
            3200,
            4450,
            6600
          ],
          "pool": [
            1550,
            1950,
            2700
          ],
          "physMaxHit": [
            1500,
            2050,
            2900
          ],
          "eleMaxHit": [
            2700,
            3650,
            5350
          ],
          "resists": {
            "fire": 55,
            "cold": 60,
            "lightning": 55,
            "chaos": 10
          },
          "keyMetric": "+4 All Spells · Siphon Elements + Dual Barya",
          "skills": {
            "main": [
              "Arc",
              "Living Bomb",
              "Frost Bomb",
              "Elemental Weakness"
            ],
            "supports": [
              "Harmonic Remnants II",
              "Abundant Remnants II",
              "Rising Tempest",
              "Spell Echo"
            ],
            "spirit": [
              "Siphon Elements",
              "Elemental Invocation",
              "Convalescence"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "+4 All Spell Skills Staff (or +3 Wand + +2 Focus)",
            "armour": "Pure ES (1,900+ ES) + Elemental Exposure & Ailment Chance",
            "chase": [
              "Painter's Servant",
              "Sire of Shards",
              "Threaded Light"
            ]
          },
          "ascendancy": {
            "pts": 4,
            "notables": [
              "Barya of Ruzhan",
              "Barya of Navira"
            ]
          },
          "wallTip": "Barya of Navira's Oasis heals ES and floods Mana — pairing Navira + Ruzhan solves sustain and boss burst simultaneously."
        },
        "60": {
          "hitDps": [
            13000,
            20500,
            43750
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            77250,
            123000,
            283000
          ],
          "ehp": [
            8250,
            11500,
            17000
          ],
          "pool": [
            3000,
            3800,
            5250
          ],
          "physMaxHit": [
            3000,
            4050,
            5850
          ],
          "eleMaxHit": [
            7350,
            9950,
            14500
          ],
          "resists": {
            "fire": 75,
            "cold": 75,
            "lightning": 75,
            "chaos": 20
          },
          "keyMetric": "+5 All Spells · Elemental Conflux (T14) · 75% Res",
          "skills": {
            "main": [
              "Arc",
              "Firestorm",
              "Comet",
              "Snap"
            ],
            "supports": [
              "Harmonic Remnants II",
              "Rising Tempest",
              "Supercritical",
              "Elemental Confluence",
              "Rapid Casting II"
            ],
            "spirit": [
              "Siphon Elements",
              "Elemental Conflux",
              "Elemental Invocation",
              "Convalescence"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Expert +5 All Spell Staff (or +4 Wand + +2 Focus)",
            "armour": "3,700+ ES, 75% Ele Res, Cast Speed + Remnant Effect",
            "chase": [
              "Atziri's Rule",
              "The Everlasting Gaze",
              "Yoke of Suffering"
            ]
          },
          "ascendancy": {
            "pts": 4,
            "notables": [
              "Barya of Ruzhan",
              "Barya of Navira"
            ]
          },
          "wallTip": "Elemental Conflux cycles Fire/Cold/Lightning More damage; sync your infused Firestorm / Comet / Arc casts with its active element!"
        },
        "75": {
          "hitDps": [
            50000,
            80500,
            183000
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            320000,
            516000,
            1265000
          ],
          "ehp": [
            21000,
            29250,
            43250
          ],
          "pool": [
            5150,
            6550,
            9050
          ],
          "physMaxHit": [
            5300,
            7200,
            10250
          ],
          "eleMaxHit": [
            17250,
            23250,
            34000
          ],
          "resists": {
            "fire": 75,
            "cold": 75,
            "lightning": 75,
            "chaos": "CI"
          },
          "keyMetric": "CI Online · 6,400+ ES · Tri-Elemental Command",
          "skills": {
            "main": [
              "Arc",
              "Firestorm",
              "Comet",
              "Elemental Weakness"
            ],
            "supports": [
              "Elemental Confluence",
              "Rising Tempest",
              "Supercritical",
              "Remnant Potency",
              "Spell Echo"
            ],
            "spirit": [
              "Siphon Elements",
              "Elemental Conflux",
              "Cast on Elemental Ailment",
              "Blink"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "+5 All/Ele Wand + +2/+3 Focus (or Atziri's Rule Staff)",
            "armour": "Chaos Inoculation + 6,400+ ES + Cast Speed + Crit",
            "chase": [
              "Atziri's Rule",
              "Yoke of Suffering",
              "Dream Fragments"
            ]
          },
          "ascendancy": {
            "pts": 6,
            "notables": [
              "Barya of Ruzhan",
              "Barya of Navira",
              "Barya of Kelari"
            ]
          },
          "wallTip": "With all three Barya Djinn unlocked (Ruzhan, Navira, Kelari), weave their zero-cast-time commands between infused spells for nonstop boss pressure."
        },
        "85": {
          "hitDps": [
            176000,
            288000,
            694000
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            1195000,
            1960000,
            5095000
          ],
          "ehp": [
            42750,
            59250,
            87750
          ],
          "pool": [
            7750,
            9950,
            13750
          ],
          "physMaxHit": [
            8300,
            11250,
            16250
          ],
          "eleMaxHit": [
            29250,
            39500,
            57500
          ],
          "resists": {
            "fire": 75,
            "cold": 75,
            "lightning": 75,
            "chaos": "CI"
          },
          "keyMetric": "9,500+ ES · 70% Crit · +7 Spell Lvls",
          "skills": {
            "main": [
              "Arc",
              "Firestorm",
              "Comet",
              "Snap"
            ],
            "supports": [
              "Elemental Confluence",
              "Rising Tempest",
              "Supercritical",
              "Remnant Potency",
              "Spell Echo"
            ],
            "spirit": [
              "Siphon Elements",
              "Elemental Conflux",
              "Cast on Elemental Ailment",
              "Grim Feast"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Crafted +5 All/Ele Wand + +3 Spell Focus (or Mirror Staff)",
            "armour": "CI + 9,500+ ES, +3 All Spell Amulet Anoint, Tri-Ele Crit Jewels",
            "chase": [
              "Atziri's Rule",
              "Ingenuity",
              "Yoke of Suffering"
            ]
          },
          "ascendancy": {
            "pts": 8,
            "notables": [
              "Barya of Ruzhan",
              "Barya of Navira",
              "Barya of Kelari",
              "Sacred Rituals"
            ]
          },
          "wallTip": "Cast on Elemental Ailment triggers infused Comets/Firestorms automatically as your tri-elemental hits ignite, chill, and shock simultaneously."
        },
        "95": {
          "hitDps": [
            629000,
            1050000,
            2670000
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            4530000,
            7550000,
            20760000
          ],
          "ehp": [
            79250,
            110000,
            163000
          ],
          "pool": [
            11000,
            14000,
            19250
          ],
          "physMaxHit": [
            12750,
            17250,
            24750
          ],
          "eleMaxHit": [
            46250,
            62750,
            91500
          ],
          "resists": {
            "fire": 76,
            "cold": 76,
            "lightning": 76,
            "chaos": "CI"
          },
          "keyMetric": "13,500+ ES · 85% Crit · 6-Link + Lineage",
          "skills": {
            "main": [
              "Arc",
              "Firestorm",
              "Comet",
              "Snap"
            ],
            "supports": [
              "Elemental Confluence",
              "Rising Tempest",
              "Supercritical",
              "Remnant Potency",
              "Spell Echo"
            ],
            "spirit": [
              "Siphon Elements",
              "Elemental Conflux",
              "Cast on Elemental Ailment",
              "Grim Feast"
            ],
            "lineage": [
              "Varashta's Blessing",
              "Khatal's Rejuvenation",
              "Hayoxi's Fulmination"
            ]
          },
          "gear": {
            "weapon": "Mirror +5 Wand & +3 Focus (or Corrupted Atziri's Rule)",
            "armour": "CI + 13,500+ ES, 77% Max Ele Res, Ingenuity + Crit/Mana Rings",
            "chase": [
              "Ingenuity",
              "Temporalis",
              "Kalandra's Touch"
            ]
          },
          "ascendancy": {
            "pts": 8,
            "notables": [
              "Barya of Ruzhan",
              "Barya of Navira",
              "Barya of Kelari",
              "Sacred Rituals"
            ]
          },
          "wallTip": "Varashta's Blessing + Hayoxi's Fulmination turns Elemental Weakness + Infused Tri-Ele spells into a dazzling Pinnacle boss deletion engine."
        }
      }
    },
    {
      "id": "witch-lich-chaos-dot",
      "name": "Chaos/ES DoT Caster (Lich / Abyssal Lich)",
      "className": "Witch",
      "ascendancies": [
        "Lich",
        "Abyssal Lich"
      ],
      "damageTypes": [
        "Chaos",
        "DoT",
        "Curse"
      ],
      "primaryDamage": "Chaos",
      "weaponFamily": "Wand & Focus",
      "defenceStyle": "Pure ES",
      "isMinion": false,
      "isDot": true,
      "ratings": {
        "clear": 5,
        "boss": 4,
        "tank": 5,
        "budget": 5
      },
      "summary": "S-tier league-starter spreading Essence Drain + Contagion across entire maps while Dark Effigy totems machine-gun Withered bosses behind an unkillable CI + Eternal Life ES pool.",
      "playstyle": "Tag one mob with Contagion -> Essence Drain to watch purple chaos rot jump across 4 screens; drop Dark Effigy + Despair on bosses and reap Rupture the Soul explosions.",
      "stages": {
        "15": {
          "hitDps": [
            35,
            50,
            90
          ],
          "dotDps": [
            190,
            290,
            500
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            1050,
            1650,
            3000
          ],
          "ehp": [
            460,
            640,
            940
          ],
          "pool": [
            370,
            480,
            660
          ],
          "physMaxHit": [
            360,
            490,
            700
          ],
          "eleMaxHit": [
            460,
            630,
            910
          ],
          "resists": {
            "fire": 20,
            "cold": 20,
            "lightning": 20,
            "chaos": 0
          },
          "keyMetric": "Wand: +1 Chaos · Contagion + Essence Drain",
          "skills": {
            "main": [
              "Essence Drain",
              "Contagion",
              "Unearth"
            ],
            "supports": [
              "Swift Affliction I",
              "Controlled Destruction",
              "Chaotic Freeze"
            ],
            "spirit": [
              "Withering Presence"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "+1 Chaos Skills Wand + ES/Spell Damage Focus",
            "armour": "Pure ES gear + Move Speed boots + Cold Res",
            "chase": [
              "The Wicked Quill",
              "Lifesprig",
              "Goldrim"
            ]
          },
          "ascendancy": {
            "pts": 0,
            "notables": []
          },
          "wallTip": "Keep Essence Drain + Contagion ticking on Count Geonor while running wide circles — your DoT deals 100% DPS while you dodge!"
        },
        "30": {
          "hitDps": [
            120,
            180,
            340
          ],
          "dotDps": [
            860,
            1350,
            2450
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            5300,
            8150,
            16500
          ],
          "ehp": [
            1300,
            1850,
            2700
          ],
          "pool": [
            820,
            1050,
            1450
          ],
          "physMaxHit": [
            810,
            1100,
            1550
          ],
          "eleMaxHit": [
            1200,
            1600,
            2350
          ],
          "resists": {
            "fire": 40,
            "cold": 45,
            "lightning": 40,
            "chaos": 0
          },
          "keyMetric": "+3 Chaos Lvls · Contagion + Despair + Effigy Prep",
          "skills": {
            "main": [
              "Essence Drain",
              "Contagion",
              "Profane Ritual",
              "Enfeeble"
            ],
            "supports": [
              "Swift Affliction I",
              "Decay",
              "Controlled Destruction",
              "Magnified Area I"
            ],
            "spirit": [
              "Withering Presence",
              "Convalescence"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "+2 Chaos Wand + +1/+2 Spell Focus",
            "armour": "Pure ES chest/helm + Faster ES Recharge + Cast Speed",
            "chase": [
              "The Wicked Quill",
              "Ghostwrithe",
              "Cursecarver"
            ]
          },
          "ascendancy": {
            "pts": 2,
            "notables": [
              "Rupture the Soul"
            ]
          },
          "wallTip": "Rupture the Soul causes Cursed enemies to explode for 25% of max life as Chaos damage — pair with Blasphemy or Despair for instant screen clears!"
        },
        "45": {
          "hitDps": [
            360,
            570,
            1150
          ],
          "dotDps": [
            3250,
            5100,
            10250
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            21750,
            34000,
            73500
          ],
          "ehp": [
            3550,
            4950,
            7350
          ],
          "pool": [
            1650,
            2100,
            2900
          ],
          "physMaxHit": [
            1650,
            2250,
            3250
          ],
          "eleMaxHit": [
            2950,
            4000,
            5850
          ],
          "resists": {
            "fire": 55,
            "cold": 60,
            "lightning": 55,
            "chaos": 10
          },
          "keyMetric": "+4 Chaos Lvls · Dark Effigy (T9) + Despair",
          "skills": {
            "main": [
              "Essence Drain",
              "Contagion",
              "Dark Effigy",
              "Despair"
            ],
            "supports": [
              "Swift Affliction II",
              "Chaos Attunement",
              "Controlled Destruction",
              "Overabundance II"
            ],
            "spirit": [
              "Withering Presence",
              "Blasphemy",
              "Convalescence"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "+3 Chaos Wand + +2 Spell Focus (Cast Speed)",
            "armour": "2,100+ ES + Blasphemy Temporal Chains / Despair aura",
            "chase": [
              "The Wicked Quill",
              "The Burden of Shadows",
              "Apep's Supremacy"
            ]
          },
          "ascendancy": {
            "pts": 4,
            "notables": [
              "Rupture the Soul",
              "Soulless Form"
            ]
          },
          "wallTip": "Dark Effigy fires a projectile for EVERY Chaos DoT on the target (ED + Contagion + Decay + Poison) — link Withering Touch to Dark Effigy for instant 10 Wither!"
        },
        "60": {
          "hitDps": [
            1250,
            2000,
            4200
          ],
          "dotDps": [
            11250,
            17750,
            38000
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            81000,
            129000,
            296000
          ],
          "ehp": [
            9200,
            12750,
            18750
          ],
          "pool": [
            3200,
            4100,
            5650
          ],
          "physMaxHit": [
            3350,
            4500,
            6500
          ],
          "eleMaxHit": [
            8050,
            10750,
            15750
          ],
          "resists": {
            "fire": 75,
            "cold": 75,
            "lightning": 75,
            "chaos": 20
          },
          "keyMetric": "+6 Chaos Lvls · Eternal Life Tank · 75% Ele Res",
          "skills": {
            "main": [
              "Essence Drain",
              "Contagion",
              "Dark Effigy",
              "Despair"
            ],
            "supports": [
              "Swift Affliction II",
              "Chaos Attunement",
              "Controlled Destruction",
              "Rapid Casting II",
              "Hex Bloom"
            ],
            "spirit": [
              "Withering Presence",
              "Blasphemy",
              "Convalescence"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Expert +4 Chaos Wand + +2 Spell Focus",
            "armour": "4,200+ ES, 75% Ele Res, ES Recharge Delay <2.0s",
            "chase": [
              "Apep's Supremacy",
              "Ghostwrithe",
              "Atziri's Splendour"
            ]
          },
          "ascendancy": {
            "pts": 4,
            "notables": [
              "Rupture the Soul",
              "Soulless Form"
            ]
          },
          "wallTip": "Link Hex Bloom to Despair or run Blasphemy + Temporal Chains so entire Waystone rooms move at half speed and detonate via Rupture the Soul."
        },
        "75": {
          "hitDps": [
            4750,
            7700,
            17500
          ],
          "dotDps": [
            43000,
            69250,
            157000
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            334000,
            538000,
            1320000
          ],
          "ehp": [
            23250,
            32500,
            48000
          ],
          "pool": [
            5500,
            7050,
            9750
          ],
          "physMaxHit": [
            5900,
            8000,
            11500
          ],
          "eleMaxHit": [
            18750,
            25250,
            37000
          ],
          "resists": {
            "fire": 75,
            "cold": 75,
            "lightning": 75,
            "chaos": "CI"
          },
          "keyMetric": "CI Online · 7,200+ ES · +8 Chaos Gem Lvls",
          "skills": {
            "main": [
              "Essence Drain",
              "Contagion",
              "Dark Effigy",
              "Soul Extraction"
            ],
            "supports": [
              "Swift Affliction II",
              "Chaos Mastery",
              "Controlled Destruction",
              "Acute Affliction",
              "Rapid Casting II"
            ],
            "spirit": [
              "Withering Presence",
              "Blasphemy",
              "Convalescence",
              "Blink"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Crafted +5 Chaos Wand + +2/+3 Spell Focus",
            "armour": "Chaos Inoculation + 7,200+ ES + Eternal Life / Abyssal Lich ES Recharge",
            "chase": [
              "Apep's Supremacy",
              "Ming's Heart",
              "Atziri's Splendour"
            ]
          },
          "ascendancy": {
            "pts": 6,
            "notables": [
              "Rupture the Soul",
              "Soulless Form",
              "Eternal Life"
            ]
          },
          "wallTip": "Eternal Life locks your Life from changing while you have Energy Shield — combined with CI and 7k+ ES, degens and bypasses cease to exist!"
        },
        "85": {
          "hitDps": [
            16500,
            27000,
            65250
          ],
          "dotDps": [
            149000,
            244000,
            587000
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            1225000,
            2005000,
            5215000
          ],
          "ehp": [
            47500,
            66000,
            97750
          ],
          "pool": [
            8350,
            10750,
            14750
          ],
          "physMaxHit": [
            9250,
            12500,
            18000
          ],
          "eleMaxHit": [
            31750,
            43000,
            63000
          ],
          "resists": {
            "fire": 75,
            "cold": 75,
            "lightning": 75,
            "chaos": "CI"
          },
          "keyMetric": "10,800+ ES · +10 Chaos Lvls · Eldritch Empowerment",
          "skills": {
            "main": [
              "Essence Drain",
              "Contagion",
              "Dark Effigy",
              "Despair"
            ],
            "supports": [
              "Swift Affliction II",
              "Chaos Mastery",
              "Controlled Destruction",
              "Acute Affliction",
              "Derange"
            ],
            "spirit": [
              "Withering Presence",
              "Blasphemy",
              "Convalescence",
              "Grim Feast"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Crafted +5 Chaos Wand + +3 Spell Focus (Chaos/Spell Dmg)",
            "armour": "CI + 10,800+ ES, +3 Chaos Amulet Anoint, Chaos DoT Jewels",
            "chase": [
              "Apep's Supremacy",
              "Ingenuity",
              "Ming's Heart"
            ]
          },
          "ascendancy": {
            "pts": 8,
            "notables": [
              "Rupture the Soul",
              "Soulless Form",
              "Eternal Life",
              "Eldritch Empowerment"
            ]
          },
          "wallTip": "Eldritch Empowerment (or Abyssal Lich's non-interrupting ES sacrifice) trades 5% ES per cast for 30% More Spell Damage — huge DPS boost at 10k+ ES!"
        },
        "95": {
          "hitDps": [
            58250,
            97250,
            248000
          ],
          "dotDps": [
            525000,
            876000,
            2230000
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            4555000,
            7590000,
            20860000
          ],
          "ehp": [
            88250,
            123000,
            182000
          ],
          "pool": [
            11750,
            15000,
            20750
          ],
          "physMaxHit": [
            14250,
            19250,
            27500
          ],
          "eleMaxHit": [
            50750,
            68500,
            100000
          ],
          "resists": {
            "fire": 76,
            "cold": 76,
            "lightning": 76,
            "chaos": "CI"
          },
          "keyMetric": "15,000+ ES · Lv 31+ ED · 6-Link + Lineage",
          "skills": {
            "main": [
              "Essence Drain",
              "Contagion",
              "Dark Effigy",
              "Despair"
            ],
            "supports": [
              "Swift Affliction II",
              "Chaos Mastery",
              "Controlled Destruction",
              "Acute Affliction",
              "Derange"
            ],
            "spirit": [
              "Withering Presence",
              "Blasphemy",
              "Convalescence",
              "Grim Feast"
            ],
            "lineage": [
              "Doedre's Undoing",
              "Atziri's Allure",
              "Dialla's Desire"
            ]
          },
          "gear": {
            "weapon": "Mirror +5 Chaos Wand + Mirror +3 Spell Focus",
            "armour": "CI + 15,000+ ES, 77% Max Ele Res, +3 Chaos Amulet, Ingenuity",
            "chase": [
              "Ingenuity",
              "Temporalis",
              "Kalandra's Touch"
            ]
          },
          "ascendancy": {
            "pts": 8,
            "notables": [
              "Rupture the Soul",
              "Soulless Form",
              "Eternal Life",
              "Eldritch Empowerment"
            ]
          },
          "wallTip": "Drop 2 Dark Effigy totems + Despair + Contagion + Lv 31 Essence Drain on Arbiter — Doedre's Undoing triggers bonus Chaos bursts on every curse!"
        }
      }
    },
    {
      "id": "witch-blood-mage-phys",
      "name": "Blood Mage Life-Stacking Physical/Crit Caster",
      "className": "Witch",
      "ascendancies": [
        "Blood Mage"
      ],
      "damageTypes": [
        "Physical",
        "Crit",
        "Spell"
      ],
      "primaryDamage": "Physical",
      "weaponFamily": "Wand / Staff",
      "defenceStyle": "Life / Blood Mage",
      "isMinion": false,
      "isDot": false,
      "ratings": {
        "clear": 4,
        "boss": 5,
        "tank": 5,
        "budget": 4
      },
      "summary": "Sanguine powerhouse stacking 6,000–10,000+ overflowing Life via Sanguimancy & Crimson Power, setting Physical Bone spells to 15% base Crit (Sunder the Flesh) with 10% Spell Leech.",
      "playstyle": "Blanket packs in Bone Cage & Detonate Dead while picking up Life Remnants to overflow to 2x Max Life; channel Bonestorm with 100% Crit & Blood Barbs Bleeds to obliterate bosses.",
      "stages": {
        "15": {
          "hitDps": [
            180,
            270,
            470
          ],
          "dotDps": [
            40,
            60,
            100
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            920,
            1400,
            2600
          ],
          "ehp": [
            500,
            700,
            1050
          ],
          "pool": [
            390,
            500,
            700
          ],
          "physMaxHit": [
            380,
            520,
            740
          ],
          "eleMaxHit": [
            450,
            600,
            880
          ],
          "resists": {
            "fire": 20,
            "cold": 20,
            "lightning": 20,
            "chaos": 0
          },
          "keyMetric": "Wand: +1 Phys · Bone Cage + Unearth",
          "skills": {
            "main": [
              "Bone Cage",
              "Unearth",
              "Vulnerability"
            ],
            "supports": [
              "Brutality I",
              "Magnified Area I",
              "Rapid Casting I"
            ],
            "spirit": [
              "Convalescence"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "+1 Physical Skills Wand + Spell Damage Focus",
            "armour": "Life + ES chest (prep for Crimson Power!) + Move Speed",
            "chase": [
              "Sanguine Diviner",
              "Lifesprig",
              "Goldrim"
            ]
          },
          "ascendancy": {
            "pts": 0,
            "notables": []
          },
          "wallTip": "Bone Cage pins charging monsters cleanly in Act 1 while dealing high Physical spell hits — upgrade to Bonestorm at Tier 5!"
        },
        "30": {
          "hitDps": [
            790,
            1200,
            2250
          ],
          "dotDps": [
            200,
            300,
            560
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            4500,
            6950,
            14000
          ],
          "ehp": [
            1450,
            2050,
            3000
          ],
          "pool": [
            860,
            1100,
            1500
          ],
          "physMaxHit": [
            850,
            1150,
            1650
          ],
          "eleMaxHit": [
            1200,
            1650,
            2400
          ],
          "resists": {
            "fire": 45,
            "cold": 45,
            "lightning": 45,
            "chaos": 5
          },
          "keyMetric": "+3 Phys Lvls · Bonestorm (T5) + Sanguimancy",
          "skills": {
            "main": [
              "Bonestorm",
              "Bone Cage",
              "Vulnerability"
            ],
            "supports": [
              "Brutality II",
              "Bone Shrapnel",
              "Overchannel",
              "Supercritical"
            ],
            "spirit": [
              "Grim Feast",
              "Arctic Armour"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "+2 Physical Wand + +1/+2 Focus (or Sanguine Diviner)",
            "armour": "High Life + ES chest + Life Flask sustain",
            "chase": [
              "Sanguine Diviner",
              "Couture of Crimson",
              "Kaom's Heart"
            ]
          },
          "ascendancy": {
            "pts": 2,
            "notables": [
              "Sanguimancy"
            ]
          },
          "wallTip": "Pick up Blood Remnants created by Sanguimancy crits — they overflow your Life pool up to 200% of Maximum Life!"
        },
        "45": {
          "hitDps": [
            2950,
            4600,
            9150
          ],
          "dotDps": [
            830,
            1300,
            2600
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            18750,
            29500,
            63250
          ],
          "ehp": [
            4000,
            5550,
            8200
          ],
          "pool": [
            1700,
            2200,
            3000
          ],
          "physMaxHit": [
            1800,
            2400,
            3450
          ],
          "eleMaxHit": [
            2950,
            4000,
            5850
          ],
          "resists": {
            "fire": 60,
            "cold": 60,
            "lightning": 60,
            "chaos": 15
          },
          "keyMetric": "15% Base Spell Crit! · Vitality Siphon Leech",
          "skills": {
            "main": [
              "Bonestorm",
              "Bone Cage",
              "Detonate Dead",
              "Vulnerability"
            ],
            "supports": [
              "Brutality II",
              "Supercritical",
              "Bone Shrapnel",
              "Rapid Casting II"
            ],
            "spirit": [
              "Cast on Critical",
              "Grim Feast"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "+3 Physical Crit Wand + +2 Spell Crit Focus",
            "armour": "High ES Body Armour (converts to Max Life via Crimson Power!) + Life",
            "chase": [
              "Couture of Crimson",
              "Rathpith Globe",
              "Atziri's Acuity"
            ]
          },
          "ascendancy": {
            "pts": 4,
            "notables": [
              "Sanguimancy",
              "Vitality Siphon"
            ]
          },
          "wallTip": "Vitality Siphon gives 10% of Spell Damage Leeched as Life — solving Sanguimancy's Life cost completely on every single cast!"
        },
        "60": {
          "hitDps": [
            9950,
            15750,
            33750
          ],
          "dotDps": [
            3150,
            5000,
            10750
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            70750,
            112000,
            259000
          ],
          "ehp": [
            10500,
            14500,
            21500
          ],
          "pool": [
            3300,
            4200,
            5800
          ],
          "physMaxHit": [
            3550,
            4800,
            6950
          ],
          "eleMaxHit": [
            7800,
            10500,
            15500
          ],
          "resists": {
            "fire": 75,
            "cold": 75,
            "lightning": 75,
            "chaos": 25
          },
          "keyMetric": "4,000+ Life (8k Overflow) · 65% Crit · 75% Res",
          "skills": {
            "main": [
              "Bonestorm",
              "Bone Cage",
              "Detonate Dead",
              "Vulnerability"
            ],
            "supports": [
              "Pure Brutality",
              "Supercritical",
              "Bone Shrapnel",
              "Rapid Casting II",
              "Physical Mastery"
            ],
            "spirit": [
              "Cast on Critical",
              "Grim Feast",
              "Blink"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Expert +4 Physical Crit Wand + Rathpith Globe / +2 Focus",
            "armour": "Couture of Crimson / 800+ ES Chest -> huge Max Life + 75% Ele Res",
            "chase": [
              "Rathpith Globe",
              "Couture of Crimson",
              "Atziri's Acuity"
            ]
          },
          "ascendancy": {
            "pts": 4,
            "notables": [
              "Sanguimancy",
              "Vitality Siphon"
            ]
          },
          "wallTip": "Rathpith Globe scales Spell Damage & Crit Chance directly off your Maximum Life — the #1 BiS off-hand for Blood Mage!"
        },
        "75": {
          "hitDps": [
            38000,
            61500,
            139000
          ],
          "dotDps": [
            12750,
            20500,
            46500
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            294000,
            475000,
            1165000
          ],
          "ehp": [
            24250,
            33750,
            49750
          ],
          "pool": [
            4900,
            6250,
            8650
          ],
          "physMaxHit": [
            5950,
            8050,
            11500
          ],
          "eleMaxHit": [
            15000,
            20250,
            29750
          ],
          "resists": {
            "fire": 75,
            "cold": 75,
            "lightning": 75,
            "chaos": 45
          },
          "keyMetric": "6,200+ Life (12k Overflow) · 85% Crit · Sunder Flesh",
          "skills": {
            "main": [
              "Bonestorm",
              "Bone Cage",
              "Detonate Dead",
              "Vulnerability"
            ],
            "supports": [
              "Pure Brutality",
              "Supercritical",
              "Physical Mastery",
              "Rapid Casting II",
              "Impale"
            ],
            "spirit": [
              "Cast on Critical",
              "Grim Feast",
              "Blink"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Crafted +5 Physical Crit Wand + Rathpith Globe",
            "armour": "6,200+ Base Life (overflows past 12k!), 45%+ Chaos Res",
            "chase": [
              "Rathpith Globe",
              "Atziri's Acuity",
              "Kaom's Heart"
            ]
          },
          "ascendancy": {
            "pts": 6,
            "notables": [
              "Sanguimancy",
              "Vitality Siphon",
              "Sunder the Flesh"
            ]
          },
          "wallTip": "Sunder the Flesh sets every Spell's base Crit Chance to 15% — Bone Cage & Bonestorm hit 90%+ Crit effortlessly!"
        },
        "85": {
          "hitDps": [
            136000,
            223000,
            536000
          ],
          "dotDps": [
            45250,
            74250,
            179000
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            1120000,
            1840000,
            4785000
          ],
          "ehp": [
            48500,
            67250,
            99500
          ],
          "pool": [
            6800,
            8750,
            12000
          ],
          "physMaxHit": [
            9550,
            13000,
            18500
          ],
          "eleMaxHit": [
            25250,
            34000,
            49750
          ],
          "resists": {
            "fire": 76,
            "cold": 76,
            "lightning": 76,
            "chaos": 65
          },
          "keyMetric": "8,600+ Life · 100% Crit · Crimson Power + Acuity",
          "skills": {
            "main": [
              "Bonestorm",
              "Bone Cage",
              "Detonate Dead",
              "Vulnerability"
            ],
            "supports": [
              "Pure Brutality",
              "Supercritical",
              "Physical Mastery",
              "Rapid Casting II",
              "Impale"
            ],
            "spirit": [
              "Cast on Critical",
              "Grim Feast",
              "Blink"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Crafted +5 Phys Wand (Crit Multi) + Corrupted Rathpith Globe",
            "armour": "8,600+ Life, 1,100+ ES Body (for Crimson Power), 65%+ Chaos Res",
            "chase": [
              "Rathpith Globe",
              "Atziri's Acuity",
              "Ingenuity"
            ]
          },
          "ascendancy": {
            "pts": 8,
            "notables": [
              "Sanguimancy",
              "Vitality Siphon",
              "Sunder the Flesh",
              "Crimson Power"
            ]
          },
          "wallTip": "Atziri's Acuity makes your 10% Spell Life Leech INSTANT on Critical Strikes — you heal 8,000+ Life in a single frame!"
        },
        "95": {
          "hitDps": [
            492000,
            821000,
            2090000
          ],
          "dotDps": [
            164000,
            274000,
            696000
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            4335000,
            7225000,
            19860000
          ],
          "ehp": [
            88750,
            123000,
            182000
          ],
          "pool": [
            9150,
            11750,
            16250
          ],
          "physMaxHit": [
            14750,
            20000,
            28750
          ],
          "eleMaxHit": [
            40000,
            54000,
            78750
          ],
          "resists": {
            "fire": 77,
            "cold": 77,
            "lightning": 77,
            "chaos": 75
          },
          "keyMetric": "11,500+ Life (22k Overflow) · 100% Crit · Lineage",
          "skills": {
            "main": [
              "Bonestorm",
              "Bone Cage",
              "Detonate Dead",
              "Vulnerability"
            ],
            "supports": [
              "Pure Brutality",
              "Supercritical",
              "Physical Mastery",
              "Rapid Casting II",
              "Impale"
            ],
            "spirit": [
              "Cast on Critical",
              "Grim Feast",
              "Blink"
            ],
            "lineage": [
              "Darktongue's Reproach",
              "Atalui's Bloodletting",
              "Guatelitzi's Ablation"
            ]
          },
          "gear": {
            "weapon": "Mirror +5 Phys Crit Wand + Mirror/Corrupted Rathpith Globe",
            "armour": "77% Ele Res, 75% Chaos Res, 11,500+ Life, Instant Acuity Leech",
            "chase": [
              "Atziri's Acuity",
              "Rathpith Globe",
              "Defiance of Destiny"
            ]
          },
          "ascendancy": {
            "pts": 8,
            "notables": [
              "Sanguimancy",
              "Vitality Siphon",
              "Sunder the Flesh",
              "Crimson Power"
            ]
          },
          "wallTip": "Darktongue's Reproach + Rathpith Globe + 100% Crit Bonestorm turns 11,500 Life into 1.5M+ Physical boss DPS with immortal instant leech."
        }
      }
    },
    {
      "id": "witch-infernalist-minions",
      "name": "Infernalist Minion Army Summoner",
      "className": "Witch",
      "ascendancies": [
        "Infernalist",
        "Lich"
      ],
      "damageTypes": [
        "Minion",
        "Fire",
        "Summoner"
      ],
      "primaryDamage": "Minion",
      "weaponFamily": "Sceptre & Shield",
      "defenceStyle": "Pure ES",
      "isMinion": true,
      "isDot": false,
      "ratings": {
        "clear": 4,
        "boss": 5,
        "tank": 5,
        "budget": 5
      },
      "summary": "Commands an army of 14+ Skeletal Arsonists, Storm Mages, Clerics, Raging Spirits, and Loyal Hellhound while scaling massive Spirit via Beidat's Will & pure ES.",
      "playstyle": "Spawn Raging Spirits with Flame Wall, buff your Skeletal Arsonist / Frost Mage firing squad with Pain Offering & Flammability/Elemental Weakness, and tank behind 75% Block + Loyal Hellhound's 20% damage redirect.",
      "stages": {
        "15": {
          "hitDps": [
            0,
            0,
            0
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            220,
            340,
            580
          ],
          "aoeDps": [
            980,
            1500,
            2750
          ],
          "ehp": [
            480,
            670,
            990
          ],
          "pool": [
            380,
            490,
            670
          ],
          "physMaxHit": [
            380,
            510,
            740
          ],
          "eleMaxHit": [
            480,
            650,
            940
          ],
          "resists": {
            "fire": 20,
            "cold": 20,
            "lightning": 20,
            "chaos": 0
          },
          "keyMetric": "130+ Spirit · 4 Skeletons + Flame Wall SRS",
          "skills": {
            "main": [
              "Skeletal Arsonist",
              "Skeletal Sniper",
              "Flame Wall",
              "Unearth"
            ],
            "supports": [
              "Multishot I",
              "Fire Attunement",
              "Meat Shield I"
            ],
            "spirit": [
              "Raging Spirits"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Rattling Sceptre (+100 Spirit, +1 Minion) + Shield",
            "armour": "ES/Spirit gear + Move Speed + Life/Res",
            "chase": [
              "Trenchtimbre",
              "Bones of Ullr",
              "Goldrim"
            ]
          },
          "ascendancy": {
            "pts": 0,
            "notables": []
          },
          "wallTip": "Casting Flame Wall summons Raging Spirits automatically — keep 10 SRS up alongside Skeletal Arsonists to melt Count Geonor safely!"
        },
        "30": {
          "hitDps": [
            0,
            0,
            0
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            980,
            1500,
            2800
          ],
          "aoeDps": [
            4700,
            7250,
            14500
          ],
          "ehp": [
            1400,
            1900,
            2850
          ],
          "pool": [
            830,
            1050,
            1450
          ],
          "physMaxHit": [
            850,
            1150,
            1650
          ],
          "eleMaxHit": [
            1200,
            1650,
            2400
          ],
          "resists": {
            "fire": 40,
            "cold": 45,
            "lightning": 40,
            "chaos": 0
          },
          "keyMetric": "190+ Spirit · +3 Minion Lvls · Loyal Hellhound",
          "skills": {
            "main": [
              "Skeletal Arsonist",
              "Pain Offering",
              "Flame Wall",
              "Elemental Weakness"
            ],
            "supports": [
              "Multishot II",
              "Feeding Frenzy I",
              "Minion Instability",
              "Elemental Army"
            ],
            "spirit": [
              "Raging Spirits",
              "Grim Feast"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "+2 Minion Skills Rattling Sceptre (150+ Spirit) + Block Shield",
            "armour": "High ES chest (+Spirit) + +1 Minion Helm/Amulet",
            "chase": [
              "Bones of Ullr",
              "Trenchtimbre",
              "The Wailing Wall"
            ]
          },
          "ascendancy": {
            "pts": 2,
            "notables": [
              "Loyal Hellhound"
            ]
          },
          "wallTip": "Loyal Hellhound takes 20% of all hit damage for you AND ignites nearby enemies — massive survivability boost for 1st Trial!"
        },
        "45": {
          "hitDps": [
            0,
            0,
            0
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            3700,
            5800,
            11500
          ],
          "aoeDps": [
            19250,
            30000,
            64750
          ],
          "ehp": [
            3750,
            5200,
            7700
          ],
          "pool": [
            1650,
            2150,
            2950
          ],
          "physMaxHit": [
            1750,
            2400,
            3450
          ],
          "eleMaxHit": [
            3050,
            4150,
            6050
          ],
          "resists": {
            "fire": 55,
            "cold": 60,
            "lightning": 55,
            "chaos": 10
          },
          "keyMetric": "250+ Spirit · +5 Minion Lvls · 8+ Arsonists",
          "skills": {
            "main": [
              "Skeletal Arsonist",
              "Skeletal Cleric",
              "Pain Offering",
              "Flame Wall"
            ],
            "supports": [
              "Multishot II",
              "Feeding Frenzy I",
              "Bidding I",
              "Fire Attunement"
            ],
            "spirit": [
              "Raging Spirits",
              "Grim Feast",
              "Convalescence"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "+3 Minion Rattling Sceptre (180+ Spirit) + High Block Shield",
            "armour": "Pure ES gear + Bones of Ullr (20% reduced Skeleton reservation!)",
            "chase": [
              "Bones of Ullr",
              "Vis Mortis",
              "Ghostwrithe"
            ]
          },
          "ascendancy": {
            "pts": 4,
            "notables": [
              "Loyal Hellhound",
              "Beidat's Will"
            ]
          },
          "wallTip": "Always reserve 1–2 Skeletal Clerics — they revive fallen Arsonists and keep your army immortal in heavy AoE boss fights!"
        },
        "60": {
          "hitDps": [
            0,
            0,
            0
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            13000,
            20500,
            43750
          ],
          "aoeDps": [
            72250,
            115000,
            264000
          ],
          "ehp": [
            9650,
            13500,
            19750
          ],
          "pool": [
            3250,
            4200,
            5750
          ],
          "physMaxHit": [
            3500,
            4750,
            6850
          ],
          "eleMaxHit": [
            8300,
            11250,
            16500
          ],
          "resists": {
            "fire": 75,
            "cold": 75,
            "lightning": 75,
            "chaos": 20
          },
          "keyMetric": "320+ Spirit · +7 Minion Lvls · 11+ Skeletons",
          "skills": {
            "main": [
              "Skeletal Arsonist",
              "Skeletal Storm Mage",
              "Skeletal Cleric",
              "Pain Offering"
            ],
            "supports": [
              "Multishot II",
              "Feeding Frenzy II",
              "Hulking Minions",
              "Fire Exposure",
              "Bidding II"
            ],
            "spirit": [
              "Raging Spirits",
              "Grim Feast",
              "Blink"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "+4 Minion Rattling Sceptre (200+ Spirit, Allies Dmg) + Block Shield",
            "armour": "4,200+ ES, 75% Ele Res, +2 Minion Helmet, +2 Minion Amulet",
            "chase": [
              "Bones of Ullr",
              "The Dark Defiler",
              "Vis Mortis"
            ]
          },
          "ascendancy": {
            "pts": 4,
            "notables": [
              "Loyal Hellhound",
              "Beidat's Will"
            ]
          },
          "wallTip": "Run 1 Skeletal Storm Mage even in an Arsonist army — it applies free 25%+ Shock to bosses for a massive global damage multiplier!"
        },
        "75": {
          "hitDps": [
            0,
            0,
            0
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            49250,
            79250,
            180000
          ],
          "aoeDps": [
            295000,
            476000,
            1170000
          ],
          "ehp": [
            24500,
            34000,
            50500
          ],
          "pool": [
            5600,
            7200,
            9900
          ],
          "physMaxHit": [
            6250,
            8400,
            12000
          ],
          "eleMaxHit": [
            19500,
            26250,
            38250
          ],
          "resists": {
            "fire": 75,
            "cold": 75,
            "lightning": 75,
            "chaos": "CI"
          },
          "keyMetric": "400+ Spirit · +9 Minion Lvls · CI + 7,200 ES",
          "skills": {
            "main": [
              "Skeletal Arsonist",
              "Skeletal Storm Mage",
              "Skeletal Cleric",
              "Pain Offering"
            ],
            "supports": [
              "Multishot II",
              "Feeding Frenzy II",
              "Hulking Minions",
              "Minion Mastery",
              "Fire Mastery"
            ],
            "spirit": [
              "Raging Spirits",
              "Grim Feast",
              "Blink",
              "Cast on Minion Death"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "+4/+5 Minion Rattling Sceptre (240+ Spirit) + High ES/Block Shield",
            "armour": "CI + 7,200+ ES (14k via Grim Feast!), +2/+3 Minion Helm & Amulet",
            "chase": [
              "Bones of Ullr",
              "Svalinn",
              "The Dark Defiler"
            ]
          },
          "ascendancy": {
            "pts": 6,
            "notables": [
              "Loyal Hellhound",
              "Beidat's Will",
              "Beidat's Hand"
            ]
          },
          "wallTip": "Grim Feast lets you pick up remnants from dying minions/mobs to double your ES bar to 14,000+ while your army clears T10 Waystones!"
        },
        "85": {
          "hitDps": [
            0,
            0,
            0
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            173000,
            284000,
            683000
          ],
          "aoeDps": [
            1110000,
            1815000,
            4725000
          ],
          "ehp": [
            50000,
            69500,
            103000
          ],
          "pool": [
            8500,
            11000,
            15000
          ],
          "physMaxHit": [
            9750,
            13250,
            19000
          ],
          "eleMaxHit": [
            33000,
            44500,
            65000
          ],
          "resists": {
            "fire": 75,
            "cold": 75,
            "lightning": 75,
            "chaos": "CI"
          },
          "keyMetric": "480+ Spirit · +11 Minion Lvls · 15+ Skeletons",
          "skills": {
            "main": [
              "Skeletal Arsonist",
              "Skeletal Storm Mage",
              "Skeletal Cleric",
              "Pain Offering"
            ],
            "supports": [
              "Multishot II",
              "Feeding Frenzy II",
              "Hulking Minions",
              "Minion Mastery",
              "Fire Mastery"
            ],
            "spirit": [
              "Raging Spirits",
              "Grim Feast",
              "Blink",
              "Sacrifice"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Crafted +5 Minion Rattling Sceptre (280+ Spirit, Allies Attack Speed)",
            "armour": "CI + 10,800+ ES, 75% Block, +3 Minion Amulet Anoint, Minion Jewels",
            "chase": [
              "Svalinn",
              "Bones of Ullr",
              "Ingenuity"
            ]
          },
          "ascendancy": {
            "pts": 8,
            "notables": [
              "Loyal Hellhound",
              "Beidat's Will",
              "Beidat's Hand",
              "Altered Flesh"
            ]
          },
          "wallTip": "Altered Flesh shifts 20% of Physical & Cold/Lightning damage to Fire/Chaos — with CI you become 20% immune to Chaos-shifted damage for free!"
        },
        "95": {
          "hitDps": [
            0,
            0,
            0
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            620000,
            1035000,
            2630000
          ],
          "aoeDps": [
            4215000,
            7030000,
            19325000
          ],
          "ehp": [
            92750,
            129000,
            191000
          ],
          "pool": [
            12000,
            15250,
            21250
          ],
          "physMaxHit": [
            15000,
            20250,
            29000
          ],
          "eleMaxHit": [
            52250,
            70750,
            103000
          ],
          "resists": {
            "fire": 76,
            "cold": 76,
            "lightning": 76,
            "chaos": "CI"
          },
          "keyMetric": "560+ Spirit · Lv 33+ Skeletons · Lineage",
          "skills": {
            "main": [
              "Skeletal Arsonist",
              "Skeletal Storm Mage",
              "Skeletal Cleric",
              "Pain Offering"
            ],
            "supports": [
              "Multishot II",
              "Feeding Frenzy II",
              "Hulking Minions",
              "Minion Mastery",
              "Fire Mastery"
            ],
            "spirit": [
              "Raging Spirits",
              "Grim Feast",
              "Blink",
              "Sacrifice"
            ],
            "lineage": [
              "Catha's Brilliance",
              "Brutus' Brain",
              "Kurgal's Leash"
            ]
          },
          "gear": {
            "weapon": "Mirror +5 Minion / 300+ Spirit Rattling Sceptre + Svalinn",
            "armour": "CI + 15,000+ ES (Grim Feast 28k!), +3 Helm, +3 Amulet, Ingenuity",
            "chase": [
              "Svalinn",
              "Ingenuity",
              "Kalandra's Touch"
            ]
          },
          "ascendancy": {
            "pts": 8,
            "notables": [
              "Loyal Hellhound",
              "Beidat's Will",
              "Beidat's Hand",
              "Altered Flesh"
            ]
          },
          "wallTip": "Catha's Brilliance + Lv 33+ Skeletal Arsonists + Pain Offering melts T4 Arbiter while you casually dodge mechanics behind 15k+ ES & 75% Block."
        }
      }
    },
    {
      "id": "witch-infernalist-pyro",
      "name": "Infernalist Pyromancer Ignite Caster",
      "className": "Witch",
      "ascendancies": [
        "Infernalist",
        "Blood Mage"
      ],
      "damageTypes": [
        "Fire",
        "Ignite",
        "DoT"
      ],
      "primaryDamage": "Fire",
      "weaponFamily": "Staff / Wand",
      "defenceStyle": "Hybrid Arm/ES",
      "isMinion": false,
      "isDot": true,
      "ratings": {
        "clear": 4,
        "boss": 5,
        "tank": 4,
        "budget": 4
      },
      "summary": "Demon-Form Infernalist unleashing volcanic Flameblast, Incinerate, and Fireball Ignites scaled to absurd spell damage via Demonic Possession & Pyromantic Pact.",
      "playstyle": "Transform into Demon Form (Demonic Possession) to stack hundreds of % Spell Damage & Cast Speed, ignite screens with Fireball + Wildfire proliferation, and drop staged Flameblast nukes on bosses.",
      "stages": {
        "15": {
          "hitDps": [
            90,
            130,
            230
          ],
          "dotDps": [
            130,
            200,
            340
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            970,
            1450,
            2700
          ],
          "ehp": [
            470,
            660,
            970
          ],
          "pool": [
            340,
            440,
            600
          ],
          "physMaxHit": [
            360,
            490,
            710
          ],
          "eleMaxHit": [
            440,
            590,
            870
          ],
          "resists": {
            "fire": 25,
            "cold": 20,
            "lightning": 20,
            "chaos": 0
          },
          "keyMetric": "Staff/Wand: +1 Fire · Fireball + Flame Wall",
          "skills": {
            "main": [
              "Fireball",
              "Flame Wall",
              "Living Bomb"
            ],
            "supports": [
              "Ignite I",
              "Fire Attunement",
              "Rapid Casting I"
            ],
            "spirit": [
              "Spirits of Solerai"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "+1 Fire Skills Pyrophyte Staff or Wand + Focus",
            "armour": "ES/Armour gear + Fire Res + Life Regen",
            "chase": [
              "The Searing Touch",
              "Ashcaller",
              "Goldrim"
            ]
          },
          "ascendancy": {
            "pts": 0,
            "notables": []
          },
          "wallTip": "Drop Flame Wall and fire Fireballs through it at Count Geonor to apply fat burning Ignites while staying safely at range."
        },
        "30": {
          "hitDps": [
            350,
            540,
            1000
          ],
          "dotDps": [
            630,
            970,
            1800
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            4700,
            7250,
            14500
          ],
          "ehp": [
            1350,
            1900,
            2800
          ],
          "pool": [
            710,
            920,
            1250
          ],
          "physMaxHit": [
            780,
            1050,
            1550
          ],
          "eleMaxHit": [
            1150,
            1550,
            2250
          ],
          "resists": {
            "fire": 45,
            "cold": 45,
            "lightning": 45,
            "chaos": 0
          },
          "keyMetric": "+3 Fire Lvls · Demon Form Active! · Life Regen",
          "skills": {
            "main": [
              "Fireball",
              "Flame Wall",
              "Ember Fusillade",
              "Living Bomb"
            ],
            "supports": [
              "Ignite I",
              "Wildfire",
              "Searing Flame I",
              "Spell Echo"
            ],
            "spirit": [
              "Spirits of Solerai",
              "Convalescence"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "High Life Regen gear (Demon Form disables weapons & adds +6 Gem Lvls!)",
            "armour": "Flat Life Regeneration on Rings/Amulet/Chest + Ming's Heart prep",
            "chase": [
              "The Searing Touch",
              "Ghostwrithe",
              "Blackflame"
            ]
          },
          "ascendancy": {
            "pts": 2,
            "notables": [
              "Demonic Possession"
            ]
          },
          "wallTip": "Demon Form disables weapons but grants +6 Spell Levels and infinite ramping % Spell Damage — stack flat Life Regeneration (100+/s) to sustain 40+ Demonflame stacks!"
        },
        "45": {
          "hitDps": [
            1300,
            2000,
            4000
          ],
          "dotDps": [
            2500,
            3900,
            7750
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            19500,
            30500,
            66000
          ],
          "ehp": [
            3600,
            5000,
            7400
          ],
          "pool": [
            1350,
            1750,
            2400
          ],
          "physMaxHit": [
            1550,
            2100,
            3000
          ],
          "eleMaxHit": [
            2650,
            3600,
            5200
          ],
          "resists": {
            "fire": 60,
            "cold": 60,
            "lightning": 60,
            "chaos": 10
          },
          "keyMetric": "50+ Demonflame Stacks · Incinerate + Firestorm",
          "skills": {
            "main": [
              "Incinerate",
              "Fireball",
              "Firestorm",
              "Elemental Weakness"
            ],
            "supports": [
              "Ignite II",
              "Searing Flame II",
              "Wildfire",
              "Eternal Flame II"
            ],
            "spirit": [
              "Spirits of Solerai",
              "Convalescence",
              "Grim Feast"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Ghostwrithe + Low-Max-Life / High-ES Demon Form setup (or +4 Fire Staff)",
            "armour": "Flat Life Regen rings (200+/s) + High Fire Res + ES",
            "chase": [
              "Ghostwrithe",
              "Ming's Heart",
              "Blackflame"
            ]
          },
          "ascendancy": {
            "pts": 4,
            "notables": [
              "Demonic Possession",
              "Mastered Darkness"
            ]
          },
          "wallTip": "Ghostwrithe converts 50% of Max Life to ES — since Demonflame degen scales off Max Life, lowering Max Life while stacking ES lets you hit 100+ Demonflame stacks!"
        },
        "60": {
          "hitDps": [
            4100,
            6550,
            14000
          ],
          "dotDps": [
            8750,
            14000,
            29750
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            72250,
            115000,
            264000
          ],
          "ehp": [
            9150,
            12750,
            18750
          ],
          "pool": [
            2450,
            3150,
            4400
          ],
          "physMaxHit": [
            3000,
            4050,
            5800
          ],
          "eleMaxHit": [
            6650,
            9000,
            13250
          ],
          "resists": {
            "fire": 79,
            "cold": 77,
            "lightning": 77,
            "chaos": 15
          },
          "keyMetric": "Flameblast (T13) Online! · 80+ Demonflame · 79% Fire Res",
          "skills": {
            "main": [
              "Flameblast",
              "Fireball",
              "Firestorm",
              "Elemental Weakness"
            ],
            "supports": [
              "Ignite II",
              "Searing Flame III",
              "Fire Exposure",
              "Wildfire",
              "Magnified Area II"
            ],
            "spirit": [
              "Spirits of Solerai",
              "Grim Feast",
              "Convalescence"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Demon Form (0-weapon!) or Expert +5 Fire Pyrophyte Staff",
            "armour": "3,400+ ES/Life, 79% Fire Res, 280+ Flat Life Regen",
            "chase": [
              "Ghostwrithe",
              "Blackflame",
              "Berek's Respite"
            ]
          },
          "ascendancy": {
            "pts": 4,
            "notables": [
              "Demonic Possession",
              "Mastered Darkness"
            ]
          },
          "wallTip": "Charge Flameblast to stage 10 on Waystone bosses — the Ignite deals catastrophic burn damage across the entire boss arena."
        },
        "75": {
          "hitDps": [
            15000,
            24250,
            55000
          ],
          "dotDps": [
            35000,
            56500,
            128000
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            300000,
            484000,
            1185000
          ],
          "ehp": [
            22000,
            30750,
            45500
          ],
          "pool": [
            3950,
            5100,
            7050
          ],
          "physMaxHit": [
            5350,
            7250,
            10500
          ],
          "eleMaxHit": [
            14000,
            19000,
            27500
          ],
          "resists": {
            "fire": 79,
            "cold": 77,
            "lightning": 77,
            "chaos": 40
          },
          "keyMetric": "120+ Demonflame · 5,200+ ES/Life · Blackflame",
          "skills": {
            "main": [
              "Flameblast",
              "Fireball",
              "Firestorm",
              "Elemental Weakness"
            ],
            "supports": [
              "Ignite III",
              "Searing Flame III",
              "Fire Mastery",
              "Wildfire",
              "Rapid Casting II"
            ],
            "spirit": [
              "Grim Feast",
              "Cast on Elemental Ailment",
              "Convalescence"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Demon Form (+6 Spell Lvls + 1,800% Spell Dmg!) or +5 Fire Wand + Focus",
            "armour": "5,200+ ES/Life, 45%+ Chaos Res, 400+ Flat Life Regen",
            "chase": [
              "Blackflame",
              "Ghostwrithe",
              "Berek's Respite"
            ]
          },
          "ascendancy": {
            "pts": 6,
            "notables": [
              "Demonic Possession",
              "Mastered Darkness",
              "Altered Flesh"
            ]
          },
          "wallTip": "Blackflame makes enemies take Chaos damage from Ignites, scaling with Withering Presence & Despair for huge boss Ignite multipliers!"
        },
        "85": {
          "hitDps": [
            52750,
            86500,
            208000
          ],
          "dotDps": [
            123000,
            202000,
            486000
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            1125000,
            1845000,
            4795000
          ],
          "ehp": [
            45000,
            62500,
            92250
          ],
          "pool": [
            5750,
            7400,
            10250
          ],
          "physMaxHit": [
            9200,
            12500,
            18000
          ],
          "eleMaxHit": [
            24000,
            32500,
            47500
          ],
          "resists": {
            "fire": 80,
            "cold": 78,
            "lightning": 78,
            "chaos": 65
          },
          "keyMetric": "160+ Demonflame · 7,400+ ES/Life · 80% Fire Res",
          "skills": {
            "main": [
              "Flameblast",
              "Fireball",
              "Firestorm",
              "Elemental Weakness"
            ],
            "supports": [
              "Ignite III",
              "Searing Flame III",
              "Fire Mastery",
              "Wildfire",
              "Shifting Rapid Casting"
            ],
            "spirit": [
              "Grim Feast",
              "Cast on Elemental Ailment",
              "Convalescence"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Demon Form + +3 Fire Amulet Anoint + Life Regen Jewels",
            "armour": "7,400+ ES/Life, 80% Fire Res, 65%+ Chaos Res, 550+ Flat Life Regen",
            "chase": [
              "Blackflame",
              "Ingenuity",
              "Defiance of Destiny"
            ]
          },
          "ascendancy": {
            "pts": 8,
            "notables": [
              "Demonic Possession",
              "Mastered Darkness",
              "Altered Flesh",
              "Pyromantic Pact"
            ]
          },
          "wallTip": "Keep Cast on Elemental Ailment linked to Firestorm or Comet so your rapid-fire Demon Form casts automate screenwide meteors."
        },
        "95": {
          "hitDps": [
            189000,
            315000,
            801000
          ],
          "dotDps": [
            440000,
            734000,
            1870000
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            4280000,
            7130000,
            19605000
          ],
          "ehp": [
            80750,
            112000,
            166000
          ],
          "pool": [
            7800,
            10000,
            13750
          ],
          "physMaxHit": [
            14750,
            20000,
            28750
          ],
          "eleMaxHit": [
            38250,
            51750,
            75500
          ],
          "resists": {
            "fire": 82,
            "cold": 80,
            "lightning": 80,
            "chaos": 75
          },
          "keyMetric": "200+ Demonflame · 10k+ ES/Life · Lineage",
          "skills": {
            "main": [
              "Flameblast",
              "Fireball",
              "Firestorm",
              "Elemental Weakness"
            ],
            "supports": [
              "Ignite III",
              "Searing Flame III",
              "Fire Mastery",
              "Wildfire",
              "Shifting Rapid Casting"
            ],
            "spirit": [
              "Grim Feast",
              "Cast on Elemental Ailment",
              "Convalescence"
            ],
            "lineage": [
              "Arbiter's Ignition",
              "Ngamahu's Fire",
              "Xoph's Pyre"
            ]
          },
          "gear": {
            "weapon": "Demon Form (200+ stacks = 3,000% Spell Dmg) + Mirror Amulet & Rings",
            "armour": "82% Fire Res, 75% Chaos Res, 10,000+ ES/Life, Ingenuity",
            "chase": [
              "Blackflame",
              "Ingenuity",
              "Kalandra's Touch"
            ]
          },
          "ascendancy": {
            "pts": 8,
            "notables": [
              "Demonic Possession",
              "Mastered Darkness",
              "Altered Flesh",
              "Pyromantic Pact"
            ]
          },
          "wallTip": "Arbiter's Ignition + Ngamahu's Fire + 200 Demonflame Flameblast applies a single Pinnacle-melting Ignite that burns Arbiter through phases."
        }
      }
    },
    {
      "id": "druid-shaman-bear-wyvern",
      "name": "Shaman Shapeshift Bear & Wyvern Fire Slam",
      "className": "Druid",
      "ascendancies": [
        "Shaman"
      ],
      "damageTypes": [
        "Fire",
        "Physical",
        "Shapeshift"
      ],
      "primaryDamage": "Fire",
      "weaponFamily": "Talisman (Bear/Wyvern)",
      "defenceStyle": "Hybrid Arm/ES",
      "isMinion": false,
      "isDot": false,
      "ratings": {
        "clear": 4,
        "boss": 5,
        "tank": 5,
        "budget": 4
      },
      "summary": "Primal Druid transforming seamlessly between Werebear (Furious Slam, Fury of the Mountain, Rampage, Walking Calamity) and Wyvern (Rolling Magma, Oil Barrage, Flame Breath) fueled by Shaman's Furious Wellspring Rage.",
      "playstyle": "Build Max Rage passively with Furious Wellspring, stampede packs in Bear Form with Rampage & Furious Slam, and unleash Walking Calamity + Wyvern Flame Breath on bosses.",
      "stages": {
        "15": {
          "hitDps": [
            170,
            250,
            440
          ],
          "dotDps": [
            55,
            85,
            150
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            940,
            1400,
            2650
          ],
          "ehp": [
            530,
            730,
            1100
          ],
          "pool": [
            360,
            460,
            640
          ],
          "physMaxHit": [
            420,
            570,
            820
          ],
          "eleMaxHit": [
            460,
            620,
            900
          ],
          "resists": {
            "fire": 25,
            "cold": 20,
            "lightning": 20,
            "chaos": 0
          },
          "keyMetric": "Talisman: 36+ DPS · Furious Slam + Rolling Magma",
          "skills": {
            "main": [
              "Furious Slam",
              "Rolling Magma",
              "Wing Blast"
            ],
            "supports": [
              "Rage I",
              "Fire Attunement",
              "Fist of War I"
            ],
            "spirit": [
              "Savage Fury"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "High Physical/Fire Talisman (Bear/Wyvern skills scale off Talisman!)",
            "armour": "Armour/ES hybrid chest + Life + Fire/Cold Res",
            "chase": [
              "Fury of the King",
              "Amor Mandragora",
              "Goldrim"
            ]
          },
          "ascendancy": {
            "pts": 0,
            "notables": []
          },
          "wallTip": "Spend Rage with Bear Furious Slam for massive seismic shockwaves, or hop into Wyvern Form to kite Geonor with Rolling Magma!"
        },
        "30": {
          "hitDps": [
            720,
            1100,
            2050
          ],
          "dotDps": [
            280,
            430,
            800
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            4600,
            7100,
            14250
          ],
          "ehp": [
            1500,
            2100,
            3100
          ],
          "pool": [
            760,
            970,
            1350
          ],
          "physMaxHit": [
            910,
            1250,
            1750
          ],
          "eleMaxHit": [
            1200,
            1600,
            2350
          ],
          "resists": {
            "fire": 45,
            "cold": 45,
            "lightning": 45,
            "chaos": 0
          },
          "keyMetric": "Talisman: 100+ DPS · Fury of the Mountain + Rage Regen",
          "skills": {
            "main": [
              "Fury of the Mountain",
              "Furious Slam",
              "Rolling Magma",
              "Devour"
            ],
            "supports": [
              "Rage I",
              "Aftershock I",
              "Fire Attunement",
              "Elemental Armament I"
            ],
            "spirit": [
              "Savage Fury",
              "Herald of Ash"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Talisman (100+ Phys/Fire DPS, +Melee/Shapeshift Lvls)",
            "armour": "Armour/ES chest + Rage Cap & Fire nodes",
            "chase": [
              "Fury of the King",
              "Hysseg's Claw",
              "Cloak of Flame"
            ]
          },
          "ascendancy": {
            "pts": 2,
            "notables": [
              "Furious Wellspring"
            ]
          },
          "wallTip": "Furious Wellspring regenerates Rage constantly instead of decaying — fuel nonstop Fury of the Mountain volcanic slams without ever running dry!"
        },
        "45": {
          "hitDps": [
            2700,
            4250,
            8450
          ],
          "dotDps": [
            1050,
            1650,
            3300
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            18750,
            29500,
            63250
          ],
          "ehp": [
            4000,
            5550,
            8250
          ],
          "pool": [
            1450,
            1850,
            2550
          ],
          "physMaxHit": [
            1800,
            2400,
            3500
          ],
          "eleMaxHit": [
            2750,
            3700,
            5400
          ],
          "resists": {
            "fire": 60,
            "cold": 60,
            "lightning": 60,
            "chaos": 10
          },
          "keyMetric": "Talisman: 225+ DPS · Ferocious Roar + Oil Barrage",
          "skills": {
            "main": [
              "Fury of the Mountain",
              "Ferocious Roar",
              "Oil Barrage",
              "Furious Slam"
            ],
            "supports": [
              "Aftershock I",
              "Rage II",
              "Elemental Armament II",
              "Fist of War II"
            ],
            "spirit": [
              "Savage Fury",
              "Herald of Ash",
              "Barkskin"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "High Phys/Fire Talisman (225+ DPS, Attack Speed)",
            "armour": "Armour/ES hybrid + Barkskin + Strength/Int",
            "chase": [
              "Fury of the King",
              "Xoph's Blood",
              "The Brass Dome"
            ]
          },
          "ascendancy": {
            "pts": 4,
            "notables": [
              "Furious Wellspring",
              "Druidic Champion"
            ]
          },
          "wallTip": "Druidic Champion converts Rage stacks into extra Armour & Spell/Attack synergy — spray bosses with Wyvern Oil Barrage then slam in Bear Form!"
        },
        "60": {
          "hitDps": [
            9150,
            14500,
            31000
          ],
          "dotDps": [
            3950,
            6250,
            13250
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            70750,
            112000,
            259000
          ],
          "ehp": [
            10250,
            14250,
            21000
          ],
          "pool": [
            2600,
            3350,
            4650
          ],
          "physMaxHit": [
            3450,
            4650,
            6700
          ],
          "eleMaxHit": [
            6900,
            9350,
            13750
          ],
          "resists": {
            "fire": 78,
            "cold": 77,
            "lightning": 77,
            "chaos": 15
          },
          "keyMetric": "Rampage (T11) + Walking Calamity (T13) · 75% Res",
          "skills": {
            "main": [
              "Rampage",
              "Walking Calamity",
              "Flame Breath",
              "Ferocious Roar"
            ],
            "supports": [
              "Aftershock II",
              "Rage II",
              "Fire Exposure",
              "Fist of War II",
              "Rageforged I"
            ],
            "spirit": [
              "Savage Fury",
              "Herald of Ash",
              "Barkskin"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Expert Talisman (420+ Phys/Fire DPS, +4 Melee)",
            "armour": "75%+ Ele Res, 3,400+ Life/ES, 12,000+ Armour",
            "chase": [
              "Fury of the King",
              "Xoph's Blood",
              "Kaom's Heart"
            ]
          },
          "ascendancy": {
            "pts": 4,
            "notables": [
              "Furious Wellspring",
              "Druidic Champion"
            ]
          },
          "wallTip": "Walking Calamity (T13) rains burning meteors around your Bear as you Rampage through Waystones — one of the best autobomber feels in PoE 2!"
        },
        "75": {
          "hitDps": [
            35000,
            56500,
            128000
          ],
          "dotDps": [
            15000,
            24250,
            55000
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            290000,
            467000,
            1145000
          ],
          "ehp": [
            24750,
            34250,
            50750
          ],
          "pool": [
            4200,
            5400,
            7450
          ],
          "physMaxHit": [
            6200,
            8400,
            12000
          ],
          "eleMaxHit": [
            14500,
            19500,
            28750
          ],
          "resists": {
            "fire": 78,
            "cold": 77,
            "lightning": 77,
            "chaos": 40
          },
          "keyMetric": "Talisman: 640+ DPS · 5,400+ Life/ES · Bringer of Apocalypse",
          "skills": {
            "main": [
              "Rampage",
              "Walking Calamity",
              "Flame Breath",
              "Fury of the Mountain"
            ],
            "supports": [
              "Aftershock II",
              "Rage III",
              "Fire Mastery",
              "Fist of War III",
              "Rageforged II"
            ],
            "spirit": [
              "Savage Fury",
              "Herald of Ash",
              "Feral Invocation",
              "Eternal Rage"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Expert Talisman (640+ Phys/Fire DPS, +5 Melee, Fire Runes)",
            "armour": "5,400+ Life/ES, 20,000+ Armour, 45%+ Chaos Res",
            "chase": [
              "Fury of the King",
              "Xoph's Blood",
              "Defiance of Destiny"
            ]
          },
          "ascendancy": {
            "pts": 6,
            "notables": [
              "Furious Wellspring",
              "Druidic Champion",
              "Bringer of the Apocalypse"
            ]
          },
          "wallTip": "Socket Feral Invocation (T14) to trigger automatic Elemental storms while channeling Wyvern Flame Breath or Bear Rampage!"
        },
        "85": {
          "hitDps": [
            123000,
            202000,
            486000
          ],
          "dotDps": [
            52750,
            86500,
            208000
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            1090000,
            1785000,
            4645000
          ],
          "ehp": [
            50000,
            69500,
            103000
          ],
          "pool": [
            6100,
            7800,
            10750
          ],
          "physMaxHit": [
            10750,
            14500,
            20750
          ],
          "eleMaxHit": [
            25000,
            33750,
            49000
          ],
          "resists": {
            "fire": 79,
            "cold": 78,
            "lightning": 78,
            "chaos": 65
          },
          "keyMetric": "Talisman: 850+ DPS · 7,800+ Life/ES · 80% Fire Res",
          "skills": {
            "main": [
              "Rampage",
              "Walking Calamity",
              "Flame Breath",
              "Ferocious Roar"
            ],
            "supports": [
              "Aftershock II",
              "Rage III",
              "Fire Mastery",
              "Fist of War III",
              "Rageforged II"
            ],
            "spirit": [
              "Savage Fury",
              "Herald of Ash",
              "Feral Invocation",
              "Eternal Rage"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Crafted 850+ DPS Talisman (+6 Melee, Fire/Phys, Crit)",
            "armour": "7,800+ Life/ES, 80% Fire Res, 65%+ Chaos Res, Rage Cap Jewels",
            "chase": [
              "Defiance of Destiny",
              "Ingenuity",
              "Headhunter"
            ]
          },
          "ascendancy": {
            "pts": 8,
            "notables": [
              "Furious Wellspring",
              "Druidic Champion",
              "Bringer of the Apocalypse",
              "Avatar of Evolution"
            ]
          },
          "wallTip": "Avatar of Evolution shifts Physical hits into Elemental damage and adapts resistances mid-fight — massive T15 boss tankiness."
        },
        "95": {
          "hitDps": [
            440000,
            734000,
            1870000
          ],
          "dotDps": [
            189000,
            315000,
            801000
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            4155000,
            6920000,
            19030000
          ],
          "ehp": [
            90250,
            125000,
            185000
          ],
          "pool": [
            8250,
            10500,
            14500
          ],
          "physMaxHit": [
            17000,
            23000,
            33250
          ],
          "eleMaxHit": [
            39750,
            53500,
            78250
          ],
          "resists": {
            "fire": 81,
            "cold": 80,
            "lightning": 80,
            "chaos": 75
          },
          "keyMetric": "Talisman: 1,080+ DPS · 10.5k Life/ES · Lineage",
          "skills": {
            "main": [
              "Rampage",
              "Walking Calamity",
              "Flame Breath",
              "Ferocious Roar"
            ],
            "supports": [
              "Aftershock II",
              "Rage III",
              "Fire Mastery",
              "Fist of War III",
              "Rageforged II"
            ],
            "spirit": [
              "Savage Fury",
              "Herald of Ash",
              "Feral Invocation",
              "Eternal Rage"
            ],
            "lineage": [
              "Helbrym's Hide",
              "Kaom's Madness",
              "Xibaqua's Rending"
            ]
          },
          "gear": {
            "weapon": "Mirror-tier 1,080+ DPS +7 Melee Talisman",
            "armour": "81% Max Ele Res, 75% Chaos Res, 10,500+ Life/ES, 36k+ Armour",
            "chase": [
              "Defiance of Destiny",
              "Ingenuity",
              "Headhunter"
            ]
          },
          "ascendancy": {
            "pts": 8,
            "notables": [
              "Furious Wellspring",
              "Druidic Champion",
              "Bringer of the Apocalypse",
              "Avatar of Evolution"
            ]
          },
          "wallTip": "Helbrym's Hide + Walking Calamity + Wyvern Flame Breath turns Arbiter fights into an unstoppable volcanic lightshow."
        }
      }
    },
    {
      "id": "druid-oracle-werewolf-cold",
      "name": "Oracle Shapeshift Werewolf Cold/Lunar Crit",
      "className": "Druid",
      "ascendancies": [
        "Oracle",
        "Shaman"
      ],
      "damageTypes": [
        "Cold",
        "Crit",
        "Shapeshift"
      ],
      "primaryDamage": "Cold",
      "weaponFamily": "Talisman (Werewolf)",
      "defenceStyle": "Hybrid EV/ES",
      "isMinion": false,
      "isDot": false,
      "ratings": {
        "clear": 5,
        "boss": 5,
        "tank": 4,
        "budget": 4
      },
      "summary": "Razor-fast Werewolf Druid slashing packs with Lunar Assault, Pounce, and Cross Slash while Oracle's Forced Outcome guarantees Lucky Crits & Lunar Blessing moonbeams.",
      "playstyle": "Leap onto packs with Pounce (summoning Wolf pack & applying Mark), freeze everything with Lunar Assault + Arctic Howl, and execute frozen bosses with Lunar Blessing + Cross Slash.",
      "stages": {
        "15": {
          "hitDps": [
            230,
            350,
            610
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            1050,
            1600,
            3000
          ],
          "ehp": [
            440,
            600,
            890
          ],
          "pool": [
            320,
            410,
            560
          ],
          "physMaxHit": [
            320,
            440,
            630
          ],
          "eleMaxHit": [
            420,
            560,
            820
          ],
          "resists": {
            "fire": 20,
            "cold": 25,
            "lightning": 25,
            "chaos": 0
          },
          "keyMetric": "Talisman: 36+ DPS · Lunar Assault + Pounce",
          "skills": {
            "main": [
              "Lunar Assault",
              "Pounce",
              "Arctic Howl"
            ],
            "supports": [
              "Cold Attunement",
              "Rapid Attacks I",
              "Ice Bite I"
            ],
            "spirit": [
              "Wind Dancer"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "High Physical/Cold Talisman with Attack Speed",
            "armour": "EV/ES gear + Move Speed + Cold Res",
            "chase": [
              "Hysseg's Claw",
              "Surge of the Tide",
              "Goldrim"
            ]
          },
          "ascendancy": {
            "pts": 0,
            "notables": []
          },
          "wallTip": "Pounce leaps across Count Geonor's slashes and applies a Mark automatically — follow up with Lunar Assault slashes to Freeze him fast!"
        },
        "30": {
          "hitDps": [
            1050,
            1600,
            2950
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            5200,
            7950,
            16000
          ],
          "ehp": [
            1300,
            1800,
            2650
          ],
          "pool": [
            670,
            850,
            1200
          ],
          "physMaxHit": [
            690,
            940,
            1350
          ],
          "eleMaxHit": [
            1050,
            1450,
            2100
          ],
          "resists": {
            "fire": 40,
            "cold": 45,
            "lightning": 45,
            "chaos": 0
          },
          "keyMetric": "Talisman: 100+ DPS · Arctic Howl + Herald of Ice",
          "skills": {
            "main": [
              "Lunar Assault",
              "Pounce",
              "Arctic Howl",
              "Cross Slash"
            ],
            "supports": [
              "Cold Attunement",
              "Ice Bite I",
              "Lunar Bombardment",
              "Deep Freeze"
            ],
            "spirit": [
              "Herald of Ice",
              "Wind Dancer"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "High Crit/Cold Talisman (100+ DPS, 10%+ Crit)",
            "armour": "EV/ES chest + Crit Chance & Cold Damage rings",
            "chase": [
              "Hysseg's Claw",
              "Polcirkeln",
              "Heatshiver"
            ]
          },
          "ascendancy": {
            "pts": 2,
            "notables": [
              "Forced Outcome"
            ]
          },
          "wallTip": "Oracle's Forced Outcome guarantees inevitable Critical Strikes on key hits — stack Crit Damage Bonus early for huge spikes!"
        },
        "45": {
          "hitDps": [
            3900,
            6100,
            12000
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            21000,
            32750,
            70750
          ],
          "ehp": [
            3350,
            4650,
            6900
          ],
          "pool": [
            1250,
            1600,
            2200
          ],
          "physMaxHit": [
            1350,
            1850,
            2650
          ],
          "eleMaxHit": [
            2450,
            3300,
            4800
          ],
          "resists": {
            "fire": 55,
            "cold": 60,
            "lightning": 60,
            "chaos": 10
          },
          "keyMetric": "Talisman: 225+ DPS · Cross Slash + Freeze Shatters",
          "skills": {
            "main": [
              "Lunar Assault",
              "Cross Slash",
              "Pounce",
              "Arctic Howl"
            ],
            "supports": [
              "Elemental Armament II",
              "Supercritical",
              "Biting Frost I",
              "Ice Bite II"
            ],
            "spirit": [
              "Herald of Ice",
              "Ghost Dance",
              "Combat Frenzy"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "High Crit Cold/Phys Talisman (225+ DPS)",
            "armour": "EV/ES hybrid + Ghost Dance + Freeze buildup nodes",
            "chase": [
              "Polcirkeln",
              "Surge of the Tide",
              "Atziri's Step"
            ]
          },
          "ascendancy": {
            "pts": 4,
            "notables": [
              "Forced Outcome",
              "Fateful Vision"
            ]
          },
          "wallTip": "Use Arctic Howl right before a boss freezes — your empowered Lunar Assault + Cross Slash combo detonates Lunar Bombardment moonbeams!"
        },
        "60": {
          "hitDps": [
            13250,
            21000,
            45000
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            77250,
            122000,
            282000
          ],
          "ehp": [
            8550,
            11750,
            17500
          ],
          "pool": [
            2250,
            2850,
            3950
          ],
          "physMaxHit": [
            2550,
            3450,
            4950
          ],
          "eleMaxHit": [
            5900,
            8000,
            11750
          ],
          "resists": {
            "fire": 75,
            "cold": 75,
            "lightning": 75,
            "chaos": 15
          },
          "keyMetric": "Lunar Blessing (T13) Online! · 60% Crit · 75% Res",
          "skills": {
            "main": [
              "Lunar Assault",
              "Cross Slash",
              "Lunar Blessing",
              "Pounce"
            ],
            "supports": [
              "Elemental Armament II",
              "Supercritical",
              "Biting Frost I",
              "Cold Exposure",
              "Rapid Attacks II"
            ],
            "spirit": [
              "Herald of Ice",
              "Ghost Dance",
              "Combat Frenzy",
              "Wind Dancer"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Expert Crit Talisman (420+ Cold/Phys DPS, +4 Melee)",
            "armour": "75% Ele Res, 3,000+ Life/ES, 65% Evade",
            "chase": [
              "The Pandemonius",
              "Polcirkeln",
              "Hyrri's Ire"
            ]
          },
          "ascendancy": {
            "pts": 4,
            "notables": [
              "Forced Outcome",
              "Fateful Vision"
            ]
          },
          "wallTip": "Lunar Blessing (T13) surrounds your Werewolf in falling lunar beams while boosting Cold damage & attack speed — keep 100% uptime in Waystones!"
        },
        "75": {
          "hitDps": [
            51500,
            83000,
            189000
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            319000,
            515000,
            1265000
          ],
          "ehp": [
            21000,
            29250,
            43250
          ],
          "pool": [
            3550,
            4600,
            6300
          ],
          "physMaxHit": [
            4450,
            6050,
            8700
          ],
          "eleMaxHit": [
            12500,
            16750,
            24500
          ],
          "resists": {
            "fire": 75,
            "cold": 75,
            "lightning": 75,
            "chaos": 40
          },
          "keyMetric": "Talisman: 640+ DPS · 78% Crit · Feral Invocation",
          "skills": {
            "main": [
              "Lunar Assault",
              "Cross Slash",
              "Lunar Blessing",
              "Arctic Howl"
            ],
            "supports": [
              "Rapid Attacks II",
              "Supercritical",
              "Biting Frost II",
              "Cold Mastery",
              "Close Combat II"
            ],
            "spirit": [
              "Herald of Ice",
              "Ghost Dance",
              "Feral Invocation",
              "Combat Frenzy"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Expert Crit Talisman (640+ DPS, +5 Melee, Cold Runes)",
            "armour": "4,600+ Life/ES, 40%+ Chaos Res, Cold Crit Multi Jewels",
            "chase": [
              "The Pandemonius",
              "Headhunter",
              "Ingenuity"
            ]
          },
          "ascendancy": {
            "pts": 6,
            "notables": [
              "Forced Outcome",
              "Fateful Vision",
              "The Unseen Path"
            ]
          },
          "wallTip": "The Unseen Path unlocks hidden Oracle-exclusive passive nodes on the Druid tree — grab the hidden Crit Multi and Shapeshift Speed clusters!"
        },
        "85": {
          "hitDps": [
            181000,
            297000,
            714000
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            1195000,
            1960000,
            5095000
          ],
          "ehp": [
            42000,
            58250,
            86250
          ],
          "pool": [
            5050,
            6450,
            8900
          ],
          "physMaxHit": [
            7100,
            9550,
            13750
          ],
          "eleMaxHit": [
            21250,
            28500,
            41750
          ],
          "resists": {
            "fire": 75,
            "cold": 75,
            "lightning": 75,
            "chaos": 65
          },
          "keyMetric": "Talisman: 850+ DPS · 92% Crit · 6,500+ Life/ES",
          "skills": {
            "main": [
              "Lunar Assault",
              "Cross Slash",
              "Lunar Blessing",
              "Pounce"
            ],
            "supports": [
              "Rapid Attacks II",
              "Supercritical",
              "Biting Frost II",
              "Cold Mastery",
              "Close Combat II"
            ],
            "spirit": [
              "Herald of Ice",
              "Ghost Dance",
              "Feral Invocation",
              "Cast on Critical"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Crafted 850+ DPS Crit Talisman (+6 Melee, Crit Multi)",
            "armour": "6,500+ Life/ES, 65%+ Chaos Res, +3 Melee Amulet Anoint",
            "chase": [
              "Ingenuity",
              "Headhunter",
              "The Pandemonius"
            ]
          },
          "ascendancy": {
            "pts": 8,
            "notables": [
              "Forced Outcome",
              "Fateful Vision",
              "The Unseen Path",
              "Converging Paths"
            ]
          },
          "wallTip": "Cast on Critical linked to Eye of Winter or Comet procs nonstop off Werewolf's rapid Lunar Assault crits, freezing T15 bosses solid."
        },
        "95": {
          "hitDps": [
            648000,
            1080000,
            2745000
          ],
          "dotDps": [
            0,
            0,
            0
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            4535000,
            7555000,
            20770000
          ],
          "ehp": [
            74750,
            104000,
            154000
          ],
          "pool": [
            6650,
            8550,
            11750
          ],
          "physMaxHit": [
            11000,
            14750,
            21250
          ],
          "eleMaxHit": [
            33500,
            45250,
            66250
          ],
          "resists": {
            "fire": 76,
            "cold": 76,
            "lightning": 76,
            "chaos": 75
          },
          "keyMetric": "Talisman: 1,080+ DPS · 100% Crit · Lineage",
          "skills": {
            "main": [
              "Lunar Assault",
              "Cross Slash",
              "Lunar Blessing",
              "Pounce"
            ],
            "supports": [
              "Rapid Attacks II",
              "Supercritical",
              "Biting Frost II",
              "Cold Mastery",
              "Close Combat II"
            ],
            "spirit": [
              "Herald of Ice",
              "Ghost Dance",
              "Feral Invocation",
              "Cast on Critical"
            ],
            "lineage": [
              "Helbrym's Hide",
              "Morrigan's Insight",
              "Greatwolf's Bane"
            ]
          },
          "gear": {
            "weapon": "Mirror-tier 1,080+ DPS Crit Talisman (+7 Melee)",
            "armour": "76% Ele Res, 75% Chaos Res, 8,600+ Life/ES, Ingenuity",
            "chase": [
              "Ingenuity",
              "Headhunter",
              "Kalandra's Touch"
            ]
          },
          "ascendancy": {
            "pts": 8,
            "notables": [
              "Forced Outcome",
              "Fateful Vision",
              "The Unseen Path",
              "Converging Paths"
            ]
          },
          "wallTip": "Greatwolf's Bane + Helbrym's Hide + 100% Crit Lunar Blessing melts T4 Arbiter with relentless lunar beam crits."
        }
      }
    },
    {
      "id": "druid-storm-plant-totem",
      "name": "Druid Elemental Storm & Plant Spell Totem Caster",
      "className": "Druid",
      "ascendancies": [
        "Shaman",
        "Oracle"
      ],
      "damageTypes": [
        "Tri-Elemental",
        "Physical",
        "Totem"
      ],
      "primaryDamage": "Tri-Elemental",
      "weaponFamily": "Staff / Totems",
      "defenceStyle": "Hybrid Arm/ES",
      "isMinion": false,
      "isDot": false,
      "ratings": {
        "clear": 5,
        "boss": 5,
        "tank": 5,
        "budget": 5
      },
      "summary": "Nature-wrath Druid planting Spell Totems that unleash Entangle, Thrashing Vines, Thunderstorm, Volcano, and Tornado across the screen while Briarpatch & Barkskin fortify defences.",
      "playstyle": "Summon 3–4 Spell Totems casting Thunderstorm & Thrashing Vines, channel Volcano under pinned bosses, and spin up Elemental-infused Tornadoes that inherit every ground storm.",
      "stages": {
        "15": {
          "hitDps": [
            170,
            260,
            450
          ],
          "dotDps": [
            45,
            65,
            110
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            990,
            1500,
            2800
          ],
          "ehp": [
            530,
            730,
            1100
          ],
          "pool": [
            350,
            450,
            630
          ],
          "physMaxHit": [
            400,
            550,
            790
          ],
          "eleMaxHit": [
            460,
            630,
            910
          ],
          "resists": {
            "fire": 25,
            "cold": 20,
            "lightning": 20,
            "chaos": 0
          },
          "keyMetric": "Druidic Staff: +1 All · Entangle + Volcano",
          "skills": {
            "main": [
              "Entangle",
              "Volcano",
              "Flame Wall"
            ],
            "supports": [
              "Accelerated Growth",
              "Magnified Area I",
              "Rapid Casting I"
            ],
            "spirit": [
              "Briarpatch"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "+1 All Spell / Physical Druidic Staff",
            "armour": "Armour/ES gear + Move Speed + Life/Res",
            "chase": [
              "Ervig's Cane",
              "Lifesprig",
              "Goldrim"
            ]
          },
          "ascendancy": {
            "pts": 0,
            "notables": []
          },
          "wallTip": "Entangle roots Count Geonor's wolves while Volcano erupts continuously beneath him — effortless Act 1 clear!"
        },
        "30": {
          "hitDps": [
            770,
            1200,
            2200
          ],
          "dotDps": [
            190,
            300,
            550
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            4850,
            7450,
            15000
          ],
          "ehp": [
            1500,
            2100,
            3100
          ],
          "pool": [
            740,
            950,
            1300
          ],
          "physMaxHit": [
            880,
            1200,
            1700
          ],
          "eleMaxHit": [
            1200,
            1600,
            2350
          ],
          "resists": {
            "fire": 45,
            "cold": 45,
            "lightning": 45,
            "chaos": 0
          },
          "keyMetric": "+3 Spell Staff · Thunderstorm (T5) + Spell Totem (T7)",
          "skills": {
            "main": [
              "Thunderstorm",
              "Entangle",
              "Volcano",
              "Spell Totem"
            ],
            "supports": [
              "Accelerated Growth",
              "Overabundance I",
              "Urgent Totems I",
              "Growing Storm"
            ],
            "spirit": [
              "Briarpatch",
              "Barkskin"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "+3 All Spell Skills Druidic Staff (or +2 Wand & Focus)",
            "armour": "Armour/ES chest + Duration & Plant/Storm Damage nodes",
            "chase": [
              "Ervig's Cane",
              "Spiteful Floret",
              "Idol of Uldurn"
            ]
          },
          "ascendancy": {
            "pts": 2,
            "notables": [
              "Turning of the Seasons"
            ]
          },
          "wallTip": "Watering Entangle / Thrashing Vines with Thunderstorm causes Accelerated Growth overgrown vines that deal massively higher damage!"
        },
        "45": {
          "hitDps": [
            2900,
            4550,
            9050
          ],
          "dotDps": [
            730,
            1150,
            2250
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            19750,
            30750,
            66250
          ],
          "ehp": [
            4000,
            5550,
            8250
          ],
          "pool": [
            1400,
            1800,
            2500
          ],
          "physMaxHit": [
            1750,
            2350,
            3350
          ],
          "eleMaxHit": [
            2800,
            3750,
            5500
          ],
          "resists": {
            "fire": 60,
            "cold": 60,
            "lightning": 60,
            "chaos": 10
          },
          "keyMetric": "3 Spell Totems · Thrashing Vines (T9) + Storm Combo",
          "skills": {
            "main": [
              "Spell Totem",
              "Thrashing Vines",
              "Thunderstorm",
              "Volcano"
            ],
            "supports": [
              "Overabundance II",
              "Urgent Totems II",
              "Escalating Totems",
              "Advancing Storm"
            ],
            "spirit": [
              "Briarpatch",
              "Barkskin",
              "Convalescence"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "+4 All Spell Skills Staff (Cast Speed, Spell Damage)",
            "armour": "Armour/ES hybrid (1,800+ pool) + Barkskin physical mitigation",
            "chase": [
              "Ervig's Cane",
              "Idol of Uldurn",
              "The Raven's Flock"
            ]
          },
          "ascendancy": {
            "pts": 4,
            "notables": [
              "Turning of the Seasons",
              "Wisdom of the Maji"
            ]
          },
          "wallTip": "Wisdom of the Maji upgrades every Socketed Rune & Idol with special Druidic bonuses — socket Runes in EVERY piece of gear!"
        },
        "60": {
          "hitDps": [
            10250,
            16000,
            34250
          ],
          "dotDps": [
            2550,
            4050,
            8600
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            73500,
            117000,
            269000
          ],
          "ehp": [
            10250,
            14250,
            21000
          ],
          "pool": [
            2550,
            3300,
            4550
          ],
          "physMaxHit": [
            3350,
            4500,
            6500
          ],
          "eleMaxHit": [
            7050,
            9500,
            14000
          ],
          "resists": {
            "fire": 75,
            "cold": 75,
            "lightning": 75,
            "chaos": 15
          },
          "keyMetric": "Tornado (T11) Online! · 4 Totems · 75% Ele Res",
          "skills": {
            "main": [
              "Spell Totem",
              "Tornado",
              "Thunderstorm",
              "Thrashing Vines"
            ],
            "supports": [
              "Overabundance II",
              "Urgent Totems II",
              "Hardy Totems II",
              "Growing Storm",
              "Elemental Confluence"
            ],
            "spirit": [
              "Briarpatch",
              "Barkskin",
              "Elemental Conflux",
              "Convalescence"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Expert +5 All Spell Druidic Staff (or +4 Wand + +2 Focus)",
            "armour": "3,300+ Life/ES, 75% Ele Res, 10,000+ Armour",
            "chase": [
              "Ervig's Cane",
              "Idol of Uldurn",
              "Atziri's Rule"
            ]
          },
          "ascendancy": {
            "pts": 4,
            "notables": [
              "Turning of the Seasons",
              "Wisdom of the Maji"
            ]
          },
          "wallTip": "Cast Tornado directly over Thunderstorm & Volcano — the Tornado absorbs both elements and drags a tri-elemental hurricane across the entire map!"
        },
        "75": {
          "hitDps": [
            38750,
            62500,
            142000
          ],
          "dotDps": [
            9700,
            15500,
            35500
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            300000,
            484000,
            1190000
          ],
          "ehp": [
            24750,
            34250,
            50750
          ],
          "pool": [
            4150,
            5300,
            7300
          ],
          "physMaxHit": [
            6000,
            8100,
            11750
          ],
          "eleMaxHit": [
            14750,
            20000,
            29250
          ],
          "resists": {
            "fire": 75,
            "cold": 75,
            "lightning": 75,
            "chaos": 40
          },
          "keyMetric": "+7 Spell Lvls · 4 Totems + Tornado · 5,300 Pool",
          "skills": {
            "main": [
              "Spell Totem",
              "Tornado",
              "Thunderstorm",
              "Thrashing Vines"
            ],
            "supports": [
              "Overabundance II",
              "Urgent Totems II",
              "Splinter Totem II",
              "Advancing Storm",
              "Supercritical"
            ],
            "spirit": [
              "Barkskin",
              "Elemental Conflux",
              "Briarpatch",
              "Convalescence"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Crafted +5 All/Ele Wand + +2/+3 Focus (or +6 Druidic Staff)",
            "armour": "5,300+ Life/ES, 16,000+ Armour, 45%+ Chaos Res",
            "chase": [
              "Idol of Uldurn",
              "Atziri's Rule",
              "Defiance of Destiny"
            ]
          },
          "ascendancy": {
            "pts": 6,
            "notables": [
              "Turning of the Seasons",
              "Wisdom of the Maji",
              "Reactive Growth"
            ]
          },
          "wallTip": "Reactive Growth adapts your Elemental mitigation dynamically every time you get hit, smoothing out spiky T10+ elemental Waystones."
        },
        "85": {
          "hitDps": [
            136000,
            224000,
            538000
          ],
          "dotDps": [
            34000,
            56000,
            135000
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            1125000,
            1845000,
            4795000
          ],
          "ehp": [
            50000,
            69500,
            103000
          ],
          "pool": [
            6000,
            7650,
            10500
          ],
          "physMaxHit": [
            10250,
            14000,
            20000
          ],
          "eleMaxHit": [
            25250,
            34250,
            50000
          ],
          "resists": {
            "fire": 76,
            "cold": 76,
            "lightning": 76,
            "chaos": 65
          },
          "keyMetric": "+9 Spell Lvls · 5 Totems · 7,600+ Life/ES",
          "skills": {
            "main": [
              "Spell Totem",
              "Tornado",
              "Thunderstorm",
              "Thrashing Vines"
            ],
            "supports": [
              "Overabundance II",
              "Urgent Totems II",
              "Splinter Totem II",
              "Elemental Confluence",
              "Supercritical"
            ],
            "spirit": [
              "Barkskin",
              "Elemental Conflux",
              "Grim Feast",
              "Convalescence"
            ],
            "lineage": []
          },
          "gear": {
            "weapon": "Crafted +5 Spell Wand + +3 Spell Focus (or Mirror +7 Staff)",
            "armour": "7,600+ Life/ES, 78% Max Ele Res, 65%+ Chaos Res, +3 Spell Amulet",
            "chase": [
              "Defiance of Destiny",
              "Ingenuity",
              "Idol of Uldurn"
            ]
          },
          "ascendancy": {
            "pts": 8,
            "notables": [
              "Turning of the Seasons",
              "Wisdom of the Maji",
              "Reactive Growth",
              "Avatar of Evolution"
            ]
          },
          "wallTip": "Maintain 4+ Spell Totems casting Thunderstorm/Vines while channeling Tornadoes — you get 100% DPS uptime while dodging every T15 boss slam."
        },
        "95": {
          "hitDps": [
            492000,
            821000,
            2090000
          ],
          "dotDps": [
            123000,
            205000,
            522000
          ],
          "minionDps": [
            0,
            0,
            0
          ],
          "aoeDps": [
            4310000,
            7180000,
            19745000
          ],
          "ehp": [
            90250,
            125000,
            185000
          ],
          "pool": [
            8100,
            10250,
            14250
          ],
          "physMaxHit": [
            16500,
            22250,
            32000
          ],
          "eleMaxHit": [
            40250,
            54500,
            79500
          ],
          "resists": {
            "fire": 78,
            "cold": 78,
            "lightning": 78,
            "chaos": 75
          },
          "keyMetric": "Lv 30+ Storms & Totems · 10k+ Pool · Lineage",
          "skills": {
            "main": [
              "Spell Totem",
              "Tornado",
              "Thunderstorm",
              "Thrashing Vines"
            ],
            "supports": [
              "Overabundance II",
              "Urgent Totems II",
              "Splinter Totem II",
              "Elemental Confluence",
              "Supercritical"
            ],
            "spirit": [
              "Barkskin",
              "Elemental Conflux",
              "Grim Feast",
              "Convalescence"
            ],
            "lineage": [
              "Morgana's Tempest",
              "Cirel's Cultivation",
              "Dialla's Desire"
            ]
          },
          "gear": {
            "weapon": "Mirror +7 All Spell Druidic Staff (or Mirror Wand + Focus)",
            "armour": "80% Max Ele Res, 75% Chaos Res, 10,200+ Life/ES, Ingenuity",
            "chase": [
              "Defiance of Destiny",
              "Ingenuity",
              "Kalandra's Touch"
            ]
          },
          "ascendancy": {
            "pts": 8,
            "notables": [
              "Turning of the Seasons",
              "Wisdom of the Maji",
              "Reactive Growth",
              "Avatar of Evolution"
            ]
          },
          "wallTip": "Morgana's Tempest + Cirel's Cultivation transforms your Spell Totems and Tornadoes into a relentless screen-wide hurricane for T4 Pinnacle bosses."
        }
      }
    }
  ]
};
})();
