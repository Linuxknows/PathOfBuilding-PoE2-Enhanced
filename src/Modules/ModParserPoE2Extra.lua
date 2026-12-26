-- Path of Building PoE 2
--
-- Module: Mod Parser PoE 2 Extra
-- Comprehensive modifier rules for PoE 2 1.0 passive tree, ascendancies,
-- uniques, runes, base implicits, flasks, charms, jewels, and item affixes.
-- Loaded into specialModList / exactSpecialModList without overwriting upstream entries.

local specialModList, exactSpecialModList, mod, flag, bor, firstToUpper = ...

local function addPat(pat, val)
	if not specialModList[pat] then
		specialModList[pat] = val
	end
end
local function addExact(str, val)
	local key = str:lower()
	if not exactSpecialModList[key] then
		exactSpecialModList[key] = val
	end
end

-- =========================================================================
-- WAVE 1: PoE 2 1.0 PASSIVE TREE & ASCENDANCY PATTERNS (PARAMETRIC)
-- =========================================================================

-- Elemental Infusions & Remnants
addPat("(%d+)%% increased elemental infusion duration", function(num) return { mod("ElementalInfusionDuration", "INC", num) } end)
addPat("%+(%d+) to maximum number of elemental infusions", function(num) return { mod("MaxElementalInfusions", "BASE", num) } end)
addPat("%+(%d+) to maximum (%a+) infusions", function(num, _, elem) return { mod("Max" .. firstToUpper(elem) .. "Infusions", "BASE", num) } end)
addPat("skills have (%d+)%% chance to not remove elemental infusions but still count as consuming them", function(num) return { mod("ElementalInfusionNotConsumedChance", "BASE", num) } end)
addPat("skills have (%d+)%% chance to not remove elemental infusions but still count as consuming them if you've lost an archon buff in the past (%d+) seconds", function(num) return { mod("ElementalInfusionNotConsumedChance", "BASE", num, { type = "Condition", var = "LostArchonRecently" }) } end)
addPat("(%d+)%% chance when collecting an elemental infusion to gain an additional elemental infusion of the same type", function(num) return { mod("AdditionalElementalInfusionChance", "BASE", num) } end)
addPat("(%d+)%% chance when collecting an elemental infusion to gain an", function(num) return { mod("AdditionalElementalInfusionChance", "BASE", num) } end)
addPat("(%d+)%% chance when collecting an elemental infusion to gain another different elemental infusion", function(num) return { mod("AdditionalDifferentElementalInfusionChance", "BASE", num) } end)
addPat("when collecting an elemental infusion, gain another different elemental infusion", { mod("AdditionalDifferentElementalInfusionChance", "BASE", 100) })
addPat("create (%a+) infusion remnants instead of (%a+)", function(_, a, b) return { flag("InfusionRemnant" .. firstToUpper(b) .. "To" .. firstToUpper(a)) } end)
addPat("remnants can be collected from (%d+)%% further away", function(num) return { mod("RemnantPickupRange", "INC", num) } end)
addPat("(%d+)%% chance to create an additional remnant", function(num) return { mod("AdditionalRemnantChance", "BASE", num) } end)
addPat("(%d+)%% chance for remnants you create to grant their effects twice", function(num) return { mod("RemnantDoubleEffectChance", "BASE", num) } end)
addPat("(%d+)%% chance for remnants you pick up to count as picking up an additional remnant", function(num) return { mod("AdditionalRemnantPickupChance", "BASE", num) } end)
addPat("remnants you create have (%d+)%% reduced effect", function(num) return { mod("RemnantEffect", "INC", -num) } end)
addPat("remnants you create reappear once, (%d+) seconds after being collected", { flag("RemnantsReappear") })
addPat("regenerate (%d+%.?%d*)%% of maximum life per second if you have collected a remnant recently", function(num) return { mod("LifeRegenPercent", "BASE", num, { type = "Condition", var = "CollectedRemnantRecently" }) } end)
addPat("regenerate (%d+%.?%d*)%% of maximum mana per second if you have collected a remnant recently", function(num) return { mod("ManaRegenPercent", "BASE", num, { type = "Condition", var = "CollectedRemnantRecently" }) } end)
addPat("(%d+)%% chance to gain a random elemental infusion when you use a mana flask", function(num) return { mod("ElementalInfusionOnManaFlaskChance", "BASE", num) } end)
addPat("(%d+)%% increased (%a+) damage if you've collected a (%a+) infusion in the past (%d+) seconds", function(num, _, dmgType) return { mod(firstToUpper(dmgType) .. "Damage", "INC", num, { type = "Condition", var = "CollectedInfusionPast8s" }) } end)
addPat("(%d+)%% increased reservation efficiency of remnant skills", function(num) return { mod("SpiritReservationEfficiency", "INC", num, { type = "SkillType", skillType = SkillType.GeneratesRemnants }) } end)

-- Archon Buffs
addPat("(%d+)%% increased effect of archon buffs on you", function(num) return { mod("ArchonBuffEffect", "INC", num) } end)
addPat("(%d+)%% less effect of archon buffs on you", function(num) return { mod("ArchonBuffEffect", "MORE", -num) } end)
addPat("(%d+)%% increased archon buff duration", function(num) return { mod("ArchonBuffDuration", "INC", num) } end)
addPat("archon recovery period expires (%d+)%% faster", function(num) return { mod("ArchonRecoveryRate", "INC", num) } end)
addPat("archon recovery period expires (%d+)%% slower", function(num) return { mod("ArchonRecoveryRate", "INC", -num) } end)
addPat("archon buffs have no recovery period after you lose one", { flag("NoArchonRecoveryPeriod") })
addPat("archon buffs also grant %+(%d+)%% to all elemental resistances", function(num) return { mod("ElementalResist", "BASE", num, { type = "Condition", var = "AffectedByArchon" }) } end)
addPat("archon buffs also grant (%d+)%% increased movement speed", function(num) return { mod("MovementSpeed", "INC", num, { type = "Condition", var = "AffectedByArchon" }) } end)
addPat("archon buffs also grant (%d+)%% increased critical damage bonus", function(num) return { mod("CritMultiplier", "BASE", num, { type = "Condition", var = "AffectedByArchon" }) } end)
addPat("(%d+)%% faster start of energy shield recharge while affected by an archon buff", function(num) return { mod("EnergyShieldRechargeFaster", "INC", num, { type = "Condition", var = "AffectedByArchon" }) } end)
addPat("immune to bleeding while affected by an archon buff", { flag("BleedImmune", { type = "Condition", var = "AffectedByArchon" }) })
addPat("immune to freeze and chill while affected by an archon buff", { flag("FreezeImmune", { type = "Condition", var = "AffectedByArchon" }), flag("ChillImmune", { type = "Condition", var = "AffectedByArchon" }) })
addPat("immune to shock while affected by an archon buff", { flag("ShockImmune", { type = "Condition", var = "AffectedByArchon" }) })
addPat("(%d+)%% chance to gain archon of undeath when you use a command skill", function(num) return { mod("ArchonOfUndeathChance", "BASE", num), flag("Condition:CanGainArchon") } end)
addPat("(%d+)%% chance to gain archon of undeath when you create an offering", function(num) return { mod("ArchonOfUndeathChance", "BASE", num), flag("Condition:CanGainArchon") } end)
addPat("(%d+)%% chance to gain nature's archon when your plants overgrow", function(num) return { mod("NaturesArchonChance", "BASE", num), flag("Condition:CanGainArchon") } end)
addPat("gain elemental archon after spending (%d+)%% of your maximum mana", { flag("Condition:CanGainArchon"), flag("ElementalArchonOnManaSpent") })
addPat("gain elemental archon when your energy shield recharge begins", { flag("Condition:CanGainArchon"), flag("ElementalArchonOnESRecharge") })
addPat("grant elemental archon to your minions for (%d+) seconds when they revive", { mod("MinionModifier", "LIST", { mod = flag("Condition:AffectedByArchon") }) })

-- Fissures, Slams, Aftershocks & Jagged Ground
addPat("(%d+)%% surpassing chance to create an additional fissure", function(num) return { mod("AdditionalFissureChance", "BASE", num) } end)
addPat("skills which create fissures have a (%d+)%% chance to create an additional fissure", function(num) return { mod("AdditionalFissureChance", "BASE", num) } end)
addPat("(%d+)%% surpassing chance for fissures to branch an additional time", function(num) return { mod("FissureBranchChance", "BASE", num) } end)
addPat("fissures branch an additional time", { mod("FissureBranchCount", "BASE", 1) })
addPat("skills which create fissures deal (%d+)%% increased damage", function(num) return { mod("Damage", "INC", num, { type = "SkillType", skillType = SkillType.CreatesFissure }) } end)
addPat("skills which create fissures have (%d+)%% increased duration", function(num) return { mod("Duration", "INC", num, { type = "SkillType", skillType = SkillType.CreatesFissure }) } end)
addPat("(%d+)%% increased jagged ground duration", function(num) return { mod("JaggedGroundDuration", "INC", num) } end)
addPat("(%d+)%% chance for slam skills to create jagged ground", function(num) return { mod("SlamJaggedGroundChance", "BASE", num) } end)
addPat("aftershocks of slam skills have (%d+)%% chance to create jagged ground", function(num) return { mod("AftershockJaggedGroundChance", "BASE", num) } end)
addPat("enemies in jagged ground you create take (%d+)%% increased damage", function(num) return { mod("EnemyModifier", "LIST", { mod = mod("DamageTaken", "INC", num, { type = "Condition", var = "OnJaggedGround" }) }) } end)
addPat("slam skills you use yourself have (%d+)%% increased aftershock area of effect", function(num) return { mod("AreaOfEffect", "INC", num, { type = "SkillType", skillType = SkillType.Slam }) } end)
addPat("slams have (%d+)%% chance to cause an additional aftershock", function(num) return { mod("AftershockChance", "BASE", num, { type = "SkillType", skillType = SkillType.Slam }) } end)
addPat("(%d+)%% more area of effect of ground surfaces you create", function(num) return { mod("AreaOfEffect", "MORE", num, { type = "SkillType", skillType = SkillType.CreatesGroundEffect }) } end)

-- Glory, Banners & Valour
addPat("(%d+)%% increased glory generation", function(num) return { mod("GloryGeneration", "INC", num) } end)
addPat("(%d+)%% increased glory generation for banner skills", function(num) return { mod("GloryGeneration", "INC", num, { type = "SkillType", skillType = SkillType.Banner }) } end)
addPat("allies in your presence have (%d+)%% increased glory generation", function(num) return { mod("ExtraAura", "LIST", { mod = mod("GloryGeneration", "INC", num), onlyAllies = true }) } end)
addPat("body armour grants (%d+)%% increased glory generation", function(num) return { mod("GloryGeneration", "INC", num) } end)
addPat("skills which require glory generate (%d+) glory every (%d+) seconds?", function(num, _, sec) return { mod("GloryRegen", "BASE", num / (tonumber(sec) or 1)) } end)
addPat("skills which require glory generate (%d+) glory every", function(num) return { mod("GloryRegen", "BASE", num) } end)
addPat("skills gain (%d+) glory every (%d+) seconds for each rare or unique monster in your presence", function(num, _, sec) return { mod("GloryRegen", "BASE", num / (tonumber(sec) or 1), { type = "ActorCondition", actor = "enemy", var = "RareOrUnique" }) } end)
addPat("skills gain (%d+) glory when you use a boosted skill", function(num) return { mod("GloryOnBoostedSkill", "BASE", num) } end)
addPat("generate (%d+) glory when you kill an enemy", function(num) return { mod("GloryOnKill", "BASE", num) } end)
addPat("generate (%d+) glory when hit by an enemy", function(num) return { mod("GloryOnHit", "BASE", num) } end)
addPat("skills generate (%d+) glory when you warcry", function(num) return { mod("GloryOnWarcry", "BASE", num) } end)
addPat("skills have a (%d+)%% chance to not consume glory", function(num) return { mod("GloryNotConsumedChance", "BASE", num) } end)
addPat("(%d+)%% chance for skills to retain (%d+)%% of glory on use", function(num) return { mod("GloryRetainChance", "BASE", num) } end)
addPat("skills can store up to double their maximum glory", { mod("MaxGlory", "MORE", 100) })
addPat("banners gain (%d+) glory per second", function(num) return { mod("GloryRegen", "BASE", num, { type = "SkillType", skillType = SkillType.Banner }) } end)
addPat("banner buffs linger on you for (%d+) seconds after you leave the area", function(num) return { mod("BannerLingerDuration", "BASE", num) } end)
addPat("when a banner expires, recover (%d+)%% of the glory required for that banner", function(num) return { mod("BannerGloryRefundPercent", "BASE", num) } end)
addPat("recover (%d+)%% of maximum life when you place a banner", function(num) return { mod("LifeOnBannerPlacePercent", "BASE", num) } end)
addPat("recover (%d+)%% of maximum mana when you place a banner", function(num) return { mod("ManaOnBannerPlacePercent", "BASE", num) } end)
addPat("gain (%d+) valour every (%d+) seconds while a rare or unique monster is in your presence", function(num) return { mod("ValourRegen", "BASE", num) } end)
addPat("gain (%d+) valour per (%d+) glory consumed", function(num) return { mod("ValourPerGlory", "BASE", num) } end)
addPat("%+(%d+) maximum rage if you've used a skill that requires glory in the past (%d+) seconds", function(num) return { mod("MaximumRage", "BASE", num, { type = "Condition", var = "UsedGlorySkillRecently" }) } end)
addPat("consuming glory grants you (%d+)%% increased attack damage per glory consumed for (%d+) seconds,? up to (%d+)%%", function(num, _, _, limit) return { mod("Damage", "INC", num, nil, ModFlag.Attack, 0, { type = "Multiplier", var = "GloryConsumedRecently", limit = tonumber(limit), limitTotal = true }) } end)
addPat("damage penetrates (%d+)%% elemental resistances for each time you've used a skill that requires glory in the past (%d+) seconds", function(num) return { mod("ElementalPenetration", "BASE", num, { type = "Multiplier", var = "UsedGlorySkillPast6s" }) } end)

-- Fragment Skills
addPat("fragment skills deal (%d+)%% increased damage", function(num) return { mod("Damage", "INC", num, { type = "SkillType", skillType = SkillType.Fragment }) } end)
addPat("fragment skills have (%d+)%% increased area of effect", function(num) return { mod("AreaOfEffect", "INC", num, { type = "SkillType", skillType = SkillType.Fragment }) } end)
addPat("fragment skills have (%d+)%% increased freeze buildup", function(num) return { mod("EnemyFreezeBuildup", "INC", num, { type = "SkillType", skillType = SkillType.Fragment }) } end)
addPat("fragment skills have (%d+)%% reduced detonation time", function(num) return { mod("DetonationTime", "INC", -num, { type = "SkillType", skillType = SkillType.Fragment }) } end)
addPat("fragment skills have (%d+)%% increased detonation time", function(num) return { mod("DetonationTime", "INC", num, { type = "SkillType", skillType = SkillType.Fragment }) } end)
addPat("fragment skills fire (%d+) additional projectiles?", function(num) return { mod("ProjectileCount", "BASE", num, { type = "SkillType", skillType = SkillType.Fragment }) } end)
addPat("fragment skills fire (%d+) additional projectiles if no fragments have been triggered recently", function(num) return { mod("ProjectileCount", "BASE", num, { type = "SkillType", skillType = SkillType.Fragment }, { type = "Condition", var = "TriggeredFragmentRecently", neg = true }) } end)
addPat("fragment skills have (%d+)%% increased area of effect per second of detonation time", function(num) return { mod("AreaOfEffect", "INC", num, { type = "SkillType", skillType = SkillType.Fragment }) } end)
addPat("fragments have a (%d+)%% chance to detonate a second time", function(num) return { mod("FragmentDoubleDetonateChance", "BASE", num) } end)

-- Boosted, Sealed, Invocation, Sand Disks, Shades, Buried Blades, Traps, Hazards, Offerings
addPat("boosted skills deal (%d+)%% increased damage", function(num) return { mod("Damage", "INC", num, { type = "Condition", var = "Boosted" }) } end)
addPat("boosted skills have (%d+)%% increased area of effect", function(num) return { mod("AreaOfEffect", "INC", num, { type = "Condition", var = "Boosted" }) } end)
addPat("boosted skills have a (%d+)%% chance to intimidate on hit", function(num) return { mod("EnemyModifier", "LIST", { mod = flag("Condition:Intimidated") }, { type = "Condition", var = "Boosted" }) } end)
addPat("(%d+)%% increased effect of intimidate inflicted by boosted skills", function(num) return { mod("IntimidateEffect", "INC", num, { type = "Condition", var = "Boosted" }) } end)
addPat("(%d+)%% increased effect of intimidate", function(num) return { mod("IntimidateEffect", "INC", num) } end)
addPat("gain onslaught for (%d+) seconds on killing blow with boosted skills", { flag("Condition:CanGainOnslaught") })
addPat("sealed skills have (%d+)%% increased seal gain frequency", function(num) return { mod("SealGainFrequency", "INC", num, { type = "SkillType", skillType = SkillType.HasSeals }) } end)
addPat("sealed skills have %+(%d+) to maximum seals?", function(num) return { mod("MaxSeals", "BASE", num, { type = "SkillType", skillType = SkillType.HasSeals }) } end)
addPat("invocation spells have (%d+)%% increased critical damage bonus", function(num) return { mod("CritMultiplier", "BASE", num, { type = "SkillType", skillType = SkillType.Invocation }) } end)
addPat("invoked spells consume (%d+)%% less energy", function(num) return { mod("EnergyCost", "MORE", -num, { type = "SkillType", skillType = SkillType.Invocation }) } end)
addPat("(%d+)%% increased sand disk travel distance", function(num) return { mod("SandDiskTravelDistance", "INC", num, { type = "SkillType", skillType = SkillType.CreatesSandDisk }) } end)
addPat("(%d+)%% reduced sand disk travel distance", function(num) return { mod("SandDiskTravelDistance", "INC", -num, { type = "SkillType", skillType = SkillType.CreatesSandDisk }) } end)
addPat("sand disks have (%d+)%% increased area of effect", function(num) return { mod("AreaOfEffect", "INC", num, { type = "SkillType", skillType = SkillType.CreatesSandDisk }) } end)
addPat("sand disks have (%d+)%% reduced area of effect", function(num) return { mod("AreaOfEffect", "INC", -num, { type = "SkillType", skillType = SkillType.CreatesSandDisk }) } end)
addPat("your sand disks deal (%d+)%% more damage against frozen enemies", function(num) return { mod("Damage", "MORE", num, { type = "SkillType", skillType = SkillType.CreatesSandDisk }, { type = "ActorCondition", actor = "enemy", var = "Frozen" }) } end)
addPat("(%d+)%% increased damage with shades", function(num) return { mod("Damage", "INC", num, { type = "SkillType", skillType = SkillType.CreatesShades }) } end)
addPat("%+(%d+) to shade limit", function(num) return { mod("ShadeLimit", "BASE", num) } end)
addPat("%+(%d+) to buried blade limit", function(num) return { mod("BuriedBladeLimit", "BASE", num) } end)
addPat("(%d+)%% increased magnitude of poison you inflict per shade you have", function(num) return { mod("AilmentMagnitude", "INC", num, nil, 0, KeywordFlag.Poison, { type = "Multiplier", var = "ActiveShades" }) } end)
addPat("(%d+)%% chance to gain a power charge when your shades die", { flag("Condition:CanGainPowerCharge") })
addPat("(%d+)%% of damage from hits is taken from your nearest shade's life before you", function(num) return { mod("DamageTakenFromShadeBeforeLife", "BASE", num) } end)
addPat("you recoup (%d+)%% of damage taken by your shades as life", function(num) return { mod("ShadeDamageRecoupAsLife", "BASE", num) } end)
addPat("(%d+)%% surpassing chance to gain a puppet master stack whenever you use a command skill", function(num) return { mod("PuppetMasterGainChance", "BASE", num) } end)
addPat("(%d+)%% increased effect of puppet master", function(num) return { mod("PuppetMasterEffect", "INC", num) } end)
addPat("(%d+)%% increased duration of each puppet master stack", function(num) return { mod("PuppetMasterDuration", "INC", num) } end)
addPat("%+(%d+) maximum stacks of puppet master", function(num) return { mod("MaxPuppetMasterStacks", "BASE", num) } end)
addPat("offerings have (%d+)%% increased maximum life", function(num) return { mod("OfferingLife", "INC", num) } end)
addPat("offerings have (%d+)%% reduced maximum life", function(num) return { mod("OfferingLife", "INC", -num) } end)
addPat("(%d+)%% increased minion damage while you have at least two different active offerings", function(num) return { mod("MinionModifier", "LIST", { mod = mod("Damage", "INC", num) }, { type = "Condition", var = "HasTwoOfferings" }) } end)
addPat("you recoup (%d+)%% of damage taken by your offerings as life", function(num) return { mod("OfferingDamageRecoupAsLife", "BASE", num) } end)
addPat("traps have (%d+)%% surpassing chance to rearm", function(num) return { mod("TrapRearmChance", "BASE", num) } end)
addPat("hazards have (%d+)%% surpassing chance to rearm", function(num) return { mod("HazardRearmChance", "BASE", num) } end)
addPat("skills which throw traps have %+(%d+) cooldown uses?", function(num) return { mod("CooldownUses", "BASE", num, { type = "SkillType", skillType = SkillType.ThrowsTrap }) } end)
addPat("non%-instant skills with cooldowns have %+(%d+) cooldown uses?", function(num) return { mod("CooldownUses", "BASE", num, { type = "SkillType", skillType = SkillType.Instant, neg = true }) } end)
addPat("(%d+)%% chance per ailment on enemies you kill to gain a cooldown use of your traps", function(num) return { mod("TrapCooldownOnKillChance", "BASE", num) } end)
addPat("hazards gain (%d+)%% critical damage bonus per second while armed,? up to (%d+)%%", function(_, _, limit) return { mod("CritMultiplier", "BASE", tonumber(limit), { type = "SkillType", skillType = SkillType.Hazard }) } end)
addPat("first trap: %+(%d+)%% surpassing chance to rearm", function(num) return { mod("FirstTrapRearmChance", "BASE", num) } end)
addPat("second trap: %+(%d+)%% surpassing chance to rearm", function(num) return { mod("SecondTrapRearmChance", "BASE", num) } end)
addPat("third trap: %+(%d+)%% surpassing chance to rearm", function(num) return { mod("ThirdTrapRearmChance", "BASE", num) } end)
addPat("first trap: (%d+)%% chance for damage with hits to be lucky", function(num) return { mod("FirstTrapLuckyHitChance", "BASE", num) } end)
addPat("second trap: (%d+)%% chance for damage with hits to be lucky", function(num) return { mod("SecondTrapLuckyHitChance", "BASE", num) } end)
addPat("third trap: (%d+)%% chance for damage with hits to be lucky", function(num) return { mod("ThirdTrapLuckyHitChance", "BASE", num) } end)
addPat("first trap: (%d+)%% increased damage", function(num) return { mod("Damage", "INC", num, { type = "SkillType", skillType = SkillType.ThrowsTrap }) } end)
addPat("second trap: (%d+)%% increased immobilisation buildup", function(num) return { mod("EnemyImmobilisationBuildup", "INC", num, { type = "SkillType", skillType = SkillType.ThrowsTrap }) } end)
addPat("third trap: (%d+)%% increased magnitude of non%-damaging ailments", function(num) return { mod("EnemyAilmentMagnitude", "INC", num, { type = "SkillType", skillType = SkillType.ThrowsTrap }) } end)

-- Darkness & Runic Ward
addPat("%+(%d+) to maximum darkness", function(num) return { mod("Darkness", "BASE", num) } end)
addPat("regenerate (%d+) darkness per second", function(num) return { mod("DarknessRegen", "BASE", num) } end)
addPat("gain (%d+) darkness on hit with chaos skills", function(num) return { mod("DarknessOnHit", "BASE", num) } end)
addPat("gain (%d+) darkness when you enter stealth", function(num) return { mod("DarknessOnStealth", "BASE", num) } end)
addPat("(%d+)%% increased blind effect per darkness spent in the last (%d+) seconds up to (%d+)%%", function(num, _, _, limit) return { mod("EnemyModifier", "LIST", { mod = mod("BlindEffect", "INC", num, { type = "Multiplier", var = "DarknessSpentPast8s", actor = "parent", limit = tonumber(limit), limitTotal = true }) }) } end)
addPat("(%d+)%% increased chaos damage per darkness spent in the last (%d+) seconds up to (%d+)%%", function(num, _, _, limit) return { mod("ChaosDamage", "INC", num, { type = "Multiplier", var = "DarknessSpentPast8s", limit = tonumber(limit), limitTotal = true }) } end)
addPat("skills that consume darkness count as consuming (%d+)%% increased amount of darkness", function(num) return { mod("DarknessConsumedScale", "INC", num) } end)
addPat("%+(%d+) to maximum runic ward per (%d+) armour and evasion on equipped body armour", function(num, _, div) return { mod("WardFromBodyArmourArmourEvasionPercent", "BASE", num * 100 / tonumber(div)) } end)
addPat("%+(%d+) to maximum runic ward per (%d+) energy shield on equipped body armour", function(num, _, div) return { mod("WardFromBodyArmourESPercent", "BASE", num * 100 / tonumber(div)) } end)
addPat("has %+(%d+) to maximum runic ward per (%d+) player levels", function(num, _, div) return { mod("WardPerLevel", "BASE", num / tonumber(div)) } end)
addPat("has %+(%d+) to maximum energy shield per (%d+) player levels", function(num, _, div) return { mod("EnergyShieldPerLevel", "BASE", num / tonumber(div)) } end)
addPat("has %+(%d+) to evasion rating per (%d+) player levels", function(num, _, div) return { mod("EvasionPerLevel", "BASE", num / tonumber(div)) } end)
addPat("recover (%d+) runic ward when a charm is used", function(num) return { mod("WardOnCharmUse", "BASE", num) } end)
addPat("recover (%d+)%% of maximum runic ward when one of your reviving minions is killed", function(num) return { mod("WardOnMinionKilledPercent", "BASE", num) } end)
addPat("recover (%d+)%% of maximum runic ward on kill", function(num) return { mod("WardOnKillPercent", "BASE", num) } end)
addPat("recover (%d+)%% of maximum runic ward on reaching maximum rage", function(num) return { mod("WardOnMaxRagePercent", "BASE", num) } end)

-- Charges & Charge Recovery / Conversion
addPat("(%d+)%% chance that if you would gain endurance charges, you instead gain up to maximum endurance charges", function(num) return { mod("MaxEnduranceChargeOnGainChance", "BASE", num) } end)
addPat("(%d+)%% chance that if you would gain frenzy charges, you instead gain up to your maximum number of frenzy charges", function(num) return { mod("MaxFrenzyChargeOnGainChance", "BASE", num) } end)
addPat("(%d+)%% chance that if you would gain power charges, you instead gain up to your maximum number of power charges", function(num) return { mod("MaxPowerChargeOnGainChance", "BASE", num) } end)
addPat("(%d+)%% chance that if you would gain power charges, you instead gain up to", function(num) return { mod("MaxPowerChargeOnGainChance", "BASE", num) } end)
addPat("(%d+)%% chance when you gain an? (%a+) charge to gain an additional (%a+) charge", function(num, _, chg) return { mod("Additional" .. firstToUpper(chg) .. "ChargeChance", "BASE", num) } end)
addPat("(%d+)%% chance when you gain a charge to gain an additional charge", function(num) return { mod("AdditionalChargeChance", "BASE", num) } end)
addPat("skills have (%d+)%% chance to not remove charges but still count as consuming them", function(num) return { mod("ChargeNotConsumedChance", "BASE", num) } end)
addPat("recover (%d+)%% of maximum life for each endurance charge consumed", function(num) return { mod("LifeOnEnduranceChargeConsumePercent", "BASE", num) } end)
addPat("recover (%d+)%% of maximum mana when you consume a power charge", function(num) return { mod("ManaOnPowerChargeConsumePercent", "BASE", num) } end)
addPat("when you consume a charge, trigger elemental surge to gain (%d+) (%a+) surges?", function(_, _, elem) return { flag("TriggerElementalSurge" .. firstToUpper(elem)) } end)
addPat("spells which do not already consume power charges consume a power charge if able to deal (%d+)%% more damage", function(num) return { mod("Damage", "MORE", num, nil, ModFlag.Spell, 0, { type = "Condition", var = "ConsumedPowerCharge" }) } end)
addPat("(%d+)%% chance to gain an? (%a+) charge on kill", function(_, _, chg) return { flag("Condition:CanGain" .. firstToUpper(chg) .. "Charge") } end)
addPat("(%d+)%% chance to gain an? (%a+) charge on critical hit", function(_, _, chg) return { flag("Condition:CanGain" .. firstToUpper(chg) .. "Charge") } end)
addPat("(%d+)%% chance to gain an? (%a+) charge on hit", function(_, _, chg) return { flag("Condition:CanGain" .. firstToUpper(chg) .. "Charge") } end)
addPat("(%d+)%% chance to gain an? (%a+) charge when you block", function(_, _, chg) return { flag("Condition:CanGain" .. firstToUpper(chg) .. "Charge") } end)
addPat("(%d+)%% chance to gain an? (%a+) charge when you stun.*", function(_, _, chg) return { flag("Condition:CanGain" .. firstToUpper(chg) .. "Charge") } end)
addPat("(%d+)%% chance to gain an? (%a+) charge when you consume a corpse", function(_, _, chg) return { flag("Condition:CanGain" .. firstToUpper(chg) .. "Charge") } end)
addPat("(%d+)%% chance to gain a power, frenzy, or endurance charge on kill", { flag("Condition:CanGainPowerCharge"), flag("Condition:CanGainFrenzyCharge"), flag("Condition:CanGainEnduranceCharge") })
addPat("(%d+)%% chance to gain a charge when you kill an enemy", function(num) return { mod("FlaskChargeOnKillChance", "BASE", num) } end)

-- Armour Break, Defend with Armour, Corrupted Blood, Deflection
local function armourBreakPctMod(dmgType, num, extraTag)
	local t = dmgType and dmgType:lower() or ""
	if t == "" or t == "hit" or t == "all" then
		return mod("ArmourBreakPercentOfDamage", "BASE", num, extraTag)
	elseif t == "attack" then
		return mod("ArmourBreakPercentOfDamage", "BASE", num, nil, ModFlag.Attack, 0, extraTag)
	end
	return mod("ArmourBreakPercentOf" .. firstToUpper(t) .. "Damage", "BASE", num, extraTag)
end
addPat("breaks (%d+) armour on hit", function(num) return { flag("Condition:CanArmourBreak", { type = "GlobalEffect", effectType = "Buff", effectName = "ArmourBreak" }), mod("ArmourBreakPerHit", "BASE", num) } end)
addPat("critical hits break (%d+) armour", function(num) return { flag("Condition:CanArmourBreak", { type = "GlobalEffect", effectType = "Buff", effectName = "ArmourBreak" }), mod("ArmourBreakPerHit", "BASE", num, { type = "Condition", var = "CriticalStrike" }) } end)
addPat("ambushing hits with this weapon break (%d+) armour", function(num) return { flag("Condition:CanArmourBreak", { type = "GlobalEffect", effectType = "Buff", effectName = "ArmourBreak" }), mod("ArmourBreakPerHit", "BASE", num, { type = "Condition", var = "Ambushing" }) } end)
addPat("critical hits break (%d+)%% increased armour", function(num) return { mod("ArmourBreakPerHit", "INC", num, { type = "Condition", var = "CriticalStrike" }) } end)
addPat("break armour equal to (%d+)%% of (%a+) damage dealt", function(num, _, dmgType) return { flag("Condition:CanArmourBreak", { type = "GlobalEffect", effectType = "Buff", effectName = "ArmourBreak" }), armourBreakPctMod(dmgType, num) } end)
addPat("breaks armour equal to (%d+)%% of damage from hits with this weapon", function(num) return { flag("Condition:CanArmourBreak", { type = "GlobalEffect", effectType = "Buff", effectName = "ArmourBreak" }), mod("ArmourBreakPercentOfDamage", "BASE", num, nil, ModFlag.Attack) } end)
addPat("minions break armour equal to (%d+)%% of (%a+) damage dealt", function(num, _, dmgType) return { mod("MinionModifier", "LIST", { mod = flag("Condition:CanArmourBreak") }), mod("MinionModifier", "LIST", { mod = armourBreakPctMod(dmgType, num) }) } end)
addPat("hits against you break armour equal to (%d+)%% of physical damage", function(num) return { mod("ArmourBreakTakenPercent", "BASE", num) } end)
addPat("(%d+)%% increased armour break duration", function(num) return { mod("ArmourBreakDuration", "INC", num) } end)
addPat("(%d+)%% reduced armour break taken", function(num) return { mod("ArmourBreakTaken", "INC", -num) } end)
addPat("(%d+)%% chance to sunder fully broken armour on hit", function(num) return { mod("SunderBrokenArmourChance", "BASE", num) } end)
addPat("(%d+)%% reduced additional life loss from corrupted blood", function(num) return { mod("CorruptedBloodLifeLoss", "INC", -num) } end)
addPat("ambushing hits inflict corrupted blood equal to (%d+)%% of damage", function(num) return { mod("AmbushingCorruptedBloodPercent", "BASE", num) } end)
addPat("inflicts? corrupted blood equal to (%d+)%% of physical hit damage", function(num) return { mod("CorruptedBloodOnHitPercent", "BASE", num) } end)
addPat("hits inflict corrupted blood equal to (%d+)%% of damage", function(num) return { mod("CorruptedBloodOnHitPercent", "BASE", num) } end)
addPat("inflict anaemia on hit, increasing additional life loss from corrupted blood by (%d+)%%", function(num) return { mod("EnemyCorruptedBloodLifeLoss", "INC", num) } end)
addPat("defend with (%d+)%% of armour against projectile attacks", function(num) return { mod("ArmourDefense", "MAX", num - 100, { type = "Condition", var = "EnemyProjectileAttack" }) } end)
addPat("defend with (%d+)%% of armour against hits from enemies that are further than (%d+)m away", function(num) return { mod("ArmourDefense", "MAX", num - 100) } end)
addPat("defend with (%d+)%% of armour against critical hits", function(num) return { mod("ArmourDefense", "MAX", num - 100) } end)
addPat("(%d+)%% of damage taken from deflected hits recouped as life", function(num) return { mod("LifeRecoup", "BASE", num, { type = "Condition", var = "DeflectedHit" }) } end)
addPat("prevent %+(%d+)%% of damage from deflected critical hits", function(num) return { mod("DeflectCritDamagePrevent", "BASE", num) } end)
addPat("prevent %+(%d+)%% of damage from deflected hits while you have a magic barrier", function(num) return { mod("DeflectEffect", "BASE", num, { type = "Condition", var = "HasMagicBarrier" }) } end)
addPat("prevent %+(%d+)%% of damage from deflected hits if you've deflected no hits recently", function(num) return { mod("DeflectEffect", "BASE", num, { type = "Condition", var = "DeflectedRecently", neg = true }) } end)
addPat("prevent %+(%d+)%% of damage from deflected hits if you've", function(num) return { mod("DeflectEffect", "BASE", num) } end)
addPat("%+(%d+) to deflection rating per (%d+) missing energy shield", function(num, _, div) return { mod("DeflectionRating", "BASE", num, { type = "Multiplier", var = "MissingESPer" .. div }) } end)
addPat("(%d+)%% of (%a+) damage prevented recouped as life", function(num, _, dmgType) return { mod(firstToUpper(dmgType) .. "PreventedRecoupAsLife", "BASE", num) } end)
addPat("(%d+)%% of physical damage prevented recouped as energy shield per monster power", function(num) return { mod("PhysicalPreventedRecoupAsES", "BASE", num) } end)
addPat("(%d+)%% of chaos damage you prevent when hit recouped as life and mana during effect", function(num) return { mod("ChaosPreventedRecoupAsLife", "BASE", num), mod("ChaosPreventedRecoupAsMana", "BASE", num) } end)
addPat("(%d+)%% of damage blocked is recouped as mana", function(num) return { mod("BlockedDamageRecoupAsMana", "BASE", num) } end)
addPat("(%d+)%% of physical damage taken as (%a+) damage while blocking", function(num, _, toType) return { mod("PhysicalDamageTakenAs" .. firstToUpper(toType), "BASE", num, { type = "Condition", var = "Blocking" }) } end)
addPat("(%d+)%% of non%-fire damage is taken as fire damage", function(num) return {
	mod("PhysicalDamageTakenAsFire", "BASE", num),
	mod("ColdDamageTakenAsFire", "BASE", num),
	mod("LightningDamageTakenAsFire", "BASE", num),
	mod("ChaosDamageTakenAsFire", "BASE", num),
} end)

-- Flasks, Charms & Recovery
addPat("recover (%d+) life when used", function(num) return { mod("CharmLifeRecovery", "BASE", num) } end)
addPat("recover (%d+) mana when used", function(num) return { mod("CharmManaRecovery", "BASE", num) } end)
addPat("(%d+)%% more recovery if used while on low mana", function(num) return { mod("FlaskManaRecovery", "MORE", num, { type = "Condition", var = "LowMana" }) } end)
addPat("(%d+)%% less life flask recovery", function(num) return { mod("FlaskLifeRecovery", "MORE", -num) } end)
addPat("grants (%d+)%% of life recovery to minions", function(num) return { mod("LifeFlaskRecoveryToMinionsPercent", "BASE", num) } end)
addPat("removes (%d+)%% of mana recovered from life when used", function(num) return { mod("ManaFlaskRemovesLifePercent", "BASE", num) } end)
addPat("grants immunity to corrupted blood for (%d+) seconds if used while affected by corrupted blood", { flag("FlaskCorruptedBloodImmunity") })
addPat("(%d+)%% chance when a charm is used to use another charm without consuming charges", function(num) return { mod("CharmTriggerAnotherChance", "BASE", num) } end)
addPat("(%d+)%% increased corrupted charms effect duration", function(num) return { mod("CharmDuration", "INC", num) } end)
addPat("%+(%d+) to maximum life per charm", function(num) return { mod("Life", "BASE", num, { type = "Multiplier", var = "EquippedCharms" }) } end)
addPat("(%d+)%% of life recovery from flasks also applies to mana", function(num) return { mod("LifeFlaskRecoveryAppliesToMana", "BASE", num) } end)
addPat("(%d+)%% of mana recovery from flasks also applies to life", function(num) return { mod("ManaFlaskRecoveryAppliesToLife", "BASE", num) } end)
addPat("recover life equal to (%d+)%% of mana flask's recovery amount when used", function(num) return { mod("ManaFlaskRecoveryAppliesToLife", "BASE", num) } end)
addPat("recover mana equal to (%d+)%% of life flask's recovery amount when used", function(num) return { mod("LifeFlaskRecoveryAppliesToMana", "BASE", num) } end)
addPat("(%d+)%% of life flask recovery applied instantly when on low life", function(num) return { mod("FlaskInstantRecovery", "BASE", num, { type = "Condition", var = "LowLife" }) } end)
addPat("charms applied to you have (%d+)%% increased effect per empty charm slot", function(num) return { mod("CharmEffect", "INC", num, { type = "Multiplier", var = "EmptyCharmSlots" }) } end)
addPat("(%d+)%% increased life recovery rate per (%d+)%% missing unreserved life", function(num) return { mod("LifeRecoveryRate", "INC", num, { type = "Multiplier", var = "MissingLife5Pct" }) } end)
addPat("(%d+)%% increased effect of arcane surge on you per ten percent missing mana", function(num) return { mod("ArcaneSurgeEffect", "INC", num, { type = "Multiplier", var = "MissingMana10Pct" }) } end)
addPat("mana flasks gain ([%d%.]+) charges per second while they have less than (%d+) charges", function(num) return { mod("ManaFlaskChargesGenerated", "BASE", num) } end)
addPat("remove (%a+) on you when you use a (%a+) flask", function(_, ailment) return { flag("Remove" .. firstToUpper(ailment) .. "OnFlask") } end)
addPat("remove corrupted blood from you when you use a life flask", { flag("RemoveCorruptedBloodOnLifeFlask") })
addPat("remove a curse on you when you use a mana flask", { flag("RemoveCurseOnManaFlask") })
addPat("remove a curse after channelling for (%d+) seconds", { flag("RemoveCurseOnChannel") })
addPat("remove corrupted blood equal to (%d+)%% of your maximum life per second", function(num) return { mod("CorruptedBloodRemovalPercent", "BASE", num) } end)
addPat("recover (%d+)%% of maximum life and mana when you use a warcry", function(num) return { mod("LifeOnWarcryPercent", "BASE", num), mod("ManaOnWarcryPercent", "BASE", num) } end)
addPat("recover (%d+)%% of maximum life when you use a warcry", function(num) return { mod("LifeOnWarcryPercent", "BASE", num) } end)
addPat("recover (%d+)%% of maximum life when one of your minions is revived", function(num) return { mod("LifeOnMinionRevivePercent", "BASE", num) } end)
addPat("recover (%d+)%% of maximum life on killing a (%a+) enemy", function(num, _, cond) return { mod("LifeOnKill", "BASE", 1, { type = "PercentStat", stat = "Life", percent = num }, { type = "ActorCondition", actor = "enemy", var = firstToUpper(cond) }) } end)
addPat("recover (%d+)%% of maximum life when you create an offering", function(num) return { mod("LifeOnOfferingPercent", "BASE", num) } end)
addPat("recover (%d+)%% of maximum life when you heavy stun a rare or unique enemy", function(num) return { mod("LifeOnHeavyStunRareUniquePercent", "BASE", num) } end)
addPat("recover (%d+)%% of your maximum life when an enemy dies in your presence", function(num) return { mod("LifeOnEnemyDeathInPresencePercent", "BASE", num) } end)
addPat("recover (%d+)%% of your maximum mana when an enemy dies in your presence", function(num) return { mod("ManaOnEnemyDeathInPresencePercent", "BASE", num) } end)
addPat("recover (%d+)%% of missing life before being hit by an enemy", function(num) return { mod("RecoverMissingLifeBeforeHitPercent", "BASE", num) } end)
addPat("recover (%d+)%% of maximum life when you expend at least (%d+) combo", function(num) return { mod("LifeOnComboSpendPercent", "BASE", num) } end)
addPat("recover (%d+)%% of maximum mana when you expend at least (%d+) combo", function(num) return { mod("ManaOnComboSpendPercent", "BASE", num) } end)
addPat("recover (%d+) mana when you kill an enemy with a critical hit", function(num) return { mod("ManaOnCritKill", "BASE", num) } end)
addPat("(%d+)%% chance to recover (%d+)%% of maximum mana when you use a skill", function(num, _, pct) return { mod("ManaOnSkillUsePercent", "BASE", tonumber(pct) * tonumber(num) / 100) } end)
addPat("regenerate (%d+)%% of maximum life over (%d+) seconds? when stunned", function(num) return { mod("LifeRegenWhenStunnedPercent", "BASE", num) } end)
addPat("regenerate (%d+)%% of maximum life per second if you have used a command skill recently", function(num) return { mod("LifeRegenPercent", "BASE", num, { type = "Condition", var = "UsedCommandSkillRecently" }) } end)
addPat("regenerate mana equal to ([%d%.]+)%% of maximum life per second", function(num) return { mod("ManaRegen", "BASE", 1, { type = "PercentStat", stat = "Life", percent = num }) } end)
addPat("(%d+)%% of damage taken during effect recouped as life", function(num) return { mod("LifeRecoup", "BASE", num, { type = "Condition", var = "UsingFlask" }) } end)
addPat("(%d+)%% of damage taken from enemies with an open weakness recouped as life", function(num) return { mod("LifeRecoup", "BASE", num) } end)
addPat("(%d+)%% of your base life regeneration is granted to allies in your presence", function(num) return { mod("LifeRegenSharedToAlliesPercent", "BASE", num) } end)
addPat("allies in your presence regenerate (%d+)%% of their maximum life per second", function(num) return { mod("ExtraAura", "LIST", { mod = mod("LifeRegenPercent", "BASE", num), onlyAllies = true }) } end)
addPat("allies in your presence regenerate life equal to (%d+)%% of your maximum life per second", function(num) return { mod("ExtraAura", "LIST", { mod = mod("LifeRegenPercent", "BASE", num), onlyAllies = true }) } end)
addPat("allies in your presence regenerate mana equal to (%d+)%% of your maximum mana per second", function(num) return { mod("ExtraAura", "LIST", { mod = mod("ManaRegenPercent", "BASE", num), onlyAllies = true }) } end)
addPat("every (%d+) seconds, consume a nearby corpse to recover (%d+)%% of maximum life", function(_, _, pct) return { mod("LifeRegenCorpsePercent", "BASE", tonumber(pct)) } end)
addPat("(%d+)%% increased life regeneration rate per soul", function(num) return { mod("LifeRegen", "INC", num, { type = "Multiplier", var = "Souls" }) } end)

-- Rage, Warcries, Empowered Attacks, Totems, Stance, Shapeshift
addPat("(%d+)%% less effects of rage", function(num) return { mod("RageEffect", "MORE", -num) } end)
addPat("gain (%d+) rage when your hit ignites a target", function(num) return { flag("Condition:CanGainRage"), mod("RageOnIgnite", "BASE", num) } end)
addPat("gain (%d+) rage when you kill a bleeding enemy", function(num) return { flag("Condition:CanGainRage"), mod("RageOnKillBleeding", "BASE", num) } end)
addPat("gain (%d+) rage when you summon a totem", function(num) return { flag("Condition:CanGainRage"), mod("RageOnSummonTotem", "BASE", num) } end)
addPat("gain (%d+) rage when you use a life flask", function(num) return { flag("Condition:CanGainRage"), mod("RageOnLifeFlask", "BASE", num) } end)
addPat("gain (%d+) rage when hit by an enemy during effect", function(num) return { flag("Condition:CanGainRage"), mod("RageWhenHit", "BASE", num) } end)
addPat("gain (%d+) rage when critically hit by an enemy", function(num) return { flag("Condition:CanGainRage"), mod("RageWhenCrit", "BASE", num) } end)
addPat("gain (%d+) rage when any life flask effect ends if you have at least (%d+) strength", function(num) return { flag("Condition:CanGainRage"), mod("RageOnLifeFlaskEnd", "BASE", num) } end)
addPat("gain (%d+) rage per second while sprinting", function(num) return { flag("Condition:CanGainRage"), mod("RageRegen", "BASE", num, { type = "Condition", var = "Sprinting" }) } end)
addPat("warcries grant (%d+) rage per (%d+) power of enemies in range", function(num) return { flag("Condition:CanGainRage"), mod("RageOnWarcry", "BASE", num) } end)
addPat("gains (%d+) to (%d+) added chaos damage per rage", function(min, _, max) return { mod("ChaosMin", "BASE", min, { type = "Multiplier", var = "Rage" }), mod("ChaosMax", "BASE", tonumber(max), { type = "Multiplier", var = "Rage" }) } end)
addPat("(%d+)%% chance that if you would gain rage on hit, you instead gain up to your maximum rage", function(num) return { mod("MaxRageOnHitChance", "BASE", num) } end)
addPat("(%d+)%% faster start of inherent rage loss", function(num) return { mod("RageLossDelay", "INC", -num) } end)
addPat("regenerate (%d+) rage per second per (%d+) rage spent recently", function(num) return { flag("Condition:CanGainRage"), mod("RageRegen", "BASE", num) } end)
addPat("allies in your presence regenerate (%d+) rage per second if you have gained rage recently", function(num) return { mod("ExtraAura", "LIST", { mod = mod("RageRegen", "BASE", num), onlyAllies = true }) } end)
addPat("every five rage also grants you (%d+)%% increased minion attack speed", function(num) return { mod("MinionModifier", "LIST", { mod = mod("Speed", "INC", num, nil, ModFlag.Attack, 0, { type = "Multiplier", var = "Rage", actor = "parent", div = 5 }) }) } end)
addPat("(%d+)%% increased damage for each different warcry you've used recently", function(num) return { mod("Damage", "INC", num, { type = "Multiplier", var = "DifferentWarcriesUsedRecently" }) } end)
addPat("(%d+)%% increased stun threshold during empowered attacks", function(num) return { mod("StunThreshold", "INC", num, { type = "Condition", var = "Empowered" }) } end)
addPat("empowered attacks gain (%d+)%% of (%a+) damage as extra (%a+) damage", function(num, _, fromType, toType) return { mod(firstToUpper(fromType) .. "DamageGainAs" .. firstToUpper(toType), "BASE", num, nil, ModFlag.Attack, 0, { type = "Condition", var = "Empowered" }) } end)
addPat("empowered attacks have (%d+)%% increased stun buildup", function(num) return { mod("EnemyStunBuildup", "INC", num, nil, ModFlag.Attack, 0, { type = "Condition", var = "Empowered" }) } end)
addPat("(%d+)%% increased totem placement range", function(num) return { mod("TotemPlacementRange", "INC", num) } end)
addPat("%+(%d+) to maximum number of summoned totems which cast spells", function(num) return { mod("ActiveTotemLimit", "BASE", num, nil, ModFlag.Spell) } end)
addPat("%+(%d+) to maximum number of summoned totems which use attacks", function(num) return { mod("ActiveTotemLimit", "BASE", num, nil, ModFlag.Attack) } end)
addPat("(%d+)%% more armour from equipped boots while you have a totem", function(num) return { mod("BootsArmour", "MORE", num, { type = "Condition", var = "HasTotem" }) } end)
addPat("(%d+)%% reduced duration of (%a+) inflicted on you while you have a totem", function(num, _, ailment) return { mod("Self" .. firstToUpper(ailment:gsub("s$", "")) .. "Duration", "INC", -num, { type = "Condition", var = "HasTotem" }) } end)
addPat("totems regenerate (%d+%.?%d*)%% of maximum life per second", function(num) return { mod("TotemLifeRegenPercent", "BASE", num) } end)
addPat("(%d+)%% increased elemental ailment application if you have shapeshifted to an animal form recently", function(num) return { mod("EnemyElementalAilmentChance", "INC", num, { type = "Condition", var = "ShapeshiftedRecently" }) } end)
addPat("(%d+)%% increased bonuses gained from shapeshifting forms", function(num) return { mod("ShapeshiftFormEffect", "INC", num) } end)
addPat("when you shapeshift to human form, gain (%d+)%% increased spell damage per second you were shapeshifted,? up to a maximum of (%d+)%%,? for (%d+) seconds", function(num, _, limit) return { mod("Damage", "INC", num, nil, ModFlag.Spell, 0, { type = "Multiplier", var = "SecondsShapeshifted", limit = tonumber(limit), limitTotal = true }) } end)

-- Conditional Damage, Scaling, Crit, Cast Speed, Duration, Ailments, Combat, Uniques & Runes
addPat("(%d+)%% more attack speed per (%d+) item evasion on equipped armour items", function(num, _, div) return { mod("Speed", "MORE", num, nil, ModFlag.Attack, 0, { type = "PerStat", stat = "EvasionOnArmour", div = tonumber(div) }) } end)
addPat("(%d+)%% increased chaos damage over time per (%d+)%% capped chaos resistance", function(num, _, div) return { mod("Damage", "INC", num, nil, ModFlag.Dot, KeywordFlag.Chaos, { type = "PerStat", stat = "ChaosResist", div = tonumber(div) }) } end)
addPat("(%d+)%% increased spell damage per (%d+) unreserved spirit", function(num, _, div) return { mod("Damage", "INC", num, nil, ModFlag.Spell, 0, { type = "PerStat", stat = "SpiritUnreserved", div = tonumber(div) }) } end)
addPat("(%d+)%% increased mana regeneration rate per (%d+) reserved spirit", function(num, _, div) return { mod("ManaRegen", "INC", num, { type = "PerStat", stat = "SpiritReserved", div = tonumber(div) }) } end)
addPat("non%-channelling skills deal (%d+)%% increased spell damage per (%d+) maximum life", function(num, _, div) return { mod("Damage", "INC", num, nil, ModFlag.Spell, 0, { type = "SkillType", skillType = SkillType.Channel, neg = true }, { type = "PerStat", stat = "Life", div = tonumber(div) }) } end)
addPat("non%-channelling skills deal (%d+)%% increased spell damage per (%d+) maximum mana", function(num, _, div) return { mod("Damage", "INC", num, nil, ModFlag.Spell, 0, { type = "SkillType", skillType = SkillType.Channel, neg = true }, { type = "PerStat", stat = "Mana", div = tonumber(div) }) } end)
addPat("increases movement speed by (%d+)%%, plus (%d+)%% per (%d+) evasion rating, up to a maximum of (%d+)%%", function(base, _, step, div, cap) return {
	mod("MovementSpeed", "INC", base),
	mod("MovementSpeed", "INC", tonumber(step), { type = "PerStat", stat = "Evasion", div = tonumber(div), limit = tonumber(cap) - base, limitTotal = true })
} end)
addPat("take (%d+)%% less damage from hits", function(num) return { mod("DamageTakenWhenHit", "MORE", -num) } end)
addPat("(%d+)%% reduced duration of curses on you", function(num) return { mod("SelfCurseDuration", "INC", -num) } end)
addPat("(%d+)%% increased duration of curses on you", function(num) return { mod("SelfCurseDuration", "INC", num) } end)
addPat("(%d+)%% increased mana cost efficiency of spells", function(num) return { mod("ManaCostEfficiency", "INC", num, nil, ModFlag.Spell) } end)
addPat("(%d+)%% increased mana cost efficiency if you have dodge rolled recently", function(num) return { mod("ManaCostEfficiency", "INC", num, { type = "Condition", var = "DodgeRolledRecently" }) } end)
addPat("(%d+)%% chance to maim on hit", function(num) return { mod("MaimChance", "BASE", num) } end)
addPat("(%d+)%% chance to crush on hit", function(num) return { mod("CrushChance", "BASE", num) } end)
addPat("(%d+)%% increased chance to poison", function(num) return { mod("PoisonChance", "INC", num) } end)
addPat("(%d+)%% increased chance to inflict bleeding", function(num) return { mod("BleedChance", "INC", num) } end)
addPat("poisons you inflict deal damage (%d+)%% slower", function(num) return { mod("PoisonFaster", "INC", -num) } end)
addPat("(%d+)%% increased magnitude of unholy might buffs you grant", function(num) return { mod("UnholyMightEffect", "INC", num) } end)
addPat("(%d+)%% increased magnitude of critical weakness inflicted", function(num) return { mod("CriticalWeaknessMagnitude", "INC", num) } end)
addPat("(%d+)%% increased skill speed while in storm skills you use yourself", function(num) return { mod("Speed", "INC", num, { type = "Condition", var = "InYourStorm" }) } end)
addPat("enemies in your storms have (%-%d+)%% to all elemental resistances", function(num) return { mod("EnemyModifier", "LIST", { mod = mod("ElementalResist", "BASE", num, { type = "Condition", var = "InYourStorm" }) }) } end)
addPat("%+(%d+)%% to all elemental resistances per rune in your equipment", function(num) return { mod("ElementalResist", "BASE", num, { type = "Multiplier", var = "SocketedRunes" }) } end)
addPat("%+(%d+)%% to maximum block chance if you've blocked a hit with a blocking skill recently", function(num) return { mod("BlockChanceMax", "BASE", num, { type = "Condition", var = "BlockedRecently" }) } end)
addPat("%+(%d+)%% chance to block per undead minion", function(num) return { mod("BlockChance", "BASE", num, { type = "Multiplier", var = "UndeadMinions" }) } end)
addPat("%+(%d+) to armour per undead minion", function(num) return { mod("Armour", "BASE", num, { type = "Multiplier", var = "UndeadMinions" }) } end)
addPat("gain (%d+)%% of damage as chaos damage per undead minion", function(num) return { mod("DamageGainAsChaos", "BASE", num, { type = "Multiplier", var = "UndeadMinions" }) } end)
addPat("%+(%d+)%% to block chance per (%d+)%% of maximum mana you have", function(num, _, div) return { mod("BlockChance", "BASE", num, { type = "PerStat", stat = "ManaUnreservedPercent", div = tonumber(div) }) } end)
addPat("(%d+)%% increased damage per each different companion in your presence", function(num) return { mod("Damage", "INC", num, { type = "Multiplier", var = "DifferentCompanionsInPresence" }) } end)
addPat("(%d+)%% increased minion damage per different command skill used in the past (%d+) seconds", function(num) return { mod("MinionModifier", "LIST", { mod = mod("Damage", "INC", num, { type = "Multiplier", var = "DifferentCommandSkillsUsed", actor = "parent" }) }) } end)
addPat("(%d+)%% increased movement speed while sprinting per persistent minion", function(num) return { mod("MovementSpeed", "INC", num, { type = "Condition", var = "Sprinting" }, { type = "Multiplier", var = "PersistentMinions" }) } end)
addPat("(%d+)%% increased movement speed while on burning, chilled or shocked ground", function(num) return { mod("MovementSpeed", "INC", num, { type = "Condition", var = "OnElementalGround" }) } end)
addPat("(%d+)%% increased critical damage bonus for each enemy you've pinned in the past (%d+) seconds,? up to (%d+)%%", function(num, _, _, limit) return { mod("CritMultiplier", "BASE", num, { type = "Multiplier", var = "EnemiesPinnedPast8s", limit = tonumber(limit), limitTotal = true }) } end)
addPat("(%d+)%% increased attack damage for each different non%-instant spell you've used in the past (%d+) seconds", function(num) return { mod("Damage", "INC", num, nil, ModFlag.Attack, 0, { type = "Multiplier", var = "DifferentNonInstantSpellsPast8s" }) } end)
addPat("(%d+)%% increased spell damage for each different non%-instant attack you've used in the past (%d+) seconds", function(num) return { mod("Damage", "INC", num, nil, ModFlag.Spell, 0, { type = "Multiplier", var = "DifferentNonInstantAttacksPast8s" }) } end)
addPat("(%d+)%% increased cast speed for each different spell you've cast in the last eight seconds", function(num) return { mod("Speed", "INC", num, nil, ModFlag.Cast, 0, { type = "Multiplier", var = "DifferentSpellsCastPast8s" }) } end)
addPat("(%d+)%% increased area of effect for attacks per enemy you've ignited in the past (%d+) seconds,? up to (%d+)%%", function(num, _, _, limit) return { mod("AreaOfEffect", "INC", num, nil, ModFlag.Attack, 0, { type = "Multiplier", var = "EnemiesIgnitedPast8s", limit = tonumber(limit), limitTotal = true }) } end)
addPat("(%d+)%% increased skill effect duration per enemy you've frozen in the past (%d+) seconds,? up to (%d+)%%", function(num, _, _, limit) return { mod("Duration", "INC", num, { type = "Multiplier", var = "EnemiesFrozenPast8s", limit = tonumber(limit), limitTotal = true }) } end)
addPat("(%d+)%% increased physical damage per blinded enemy in your presence", function(num) return { mod("PhysicalDamage", "INC", num, { type = "Multiplier", var = "BlindedEnemiesInPresence" }) } end)
addPat("(%d+)%% increased critical damage bonus with ambushing skills", function(num) return { mod("CritMultiplier", "BASE", num, { type = "Condition", var = "Ambushing" }) } end)
addPat("(%d+)%% increased critical hit chance with ambushing skills", function(num) return { mod("CritChance", "INC", num, { type = "Condition", var = "Ambushing" }) } end)
addPat("(%d+)%% increased critical damage bonus against high alert enemies", function(num) return { mod("CritMultiplier", "BASE", num, { type = "ActorCondition", actor = "enemy", var = "HighAlert" }) } end)
addPat("(%d+)%% increased damage against high alert enemies", function(num) return { mod("Damage", "INC", num, { type = "ActorCondition", actor = "enemy", var = "HighAlert" }) } end)
addPat("(%d+)%% increased flask charges gained on kill from high alert enemies", function(num) return { mod("FlaskChargesGained", "INC", num, { type = "ActorCondition", actor = "enemy", var = "HighAlert" }) } end)
addPat("(%d+)%% increased damage against demons", function(num) return { mod("Damage", "INC", num, { type = "ActorCondition", actor = "enemy", var = "Demon" }) } end)
addPat("(%d+)%% more damage against enemies affected by blood boils", function(num) return { mod("Damage", "MORE", num, { type = "ActorCondition", actor = "enemy", var = "BloodBoils" }) } end)
addPat("(%d+)%% increased projectile damage with spears while there are no enemies within (%d+)m", function(num) return { mod("Damage", "INC", num, nil, bor(ModFlag.Projectile, ModFlag.Spear), 0, { type = "Condition", var = "NoEnemyWithin3m" }) } end)
addPat("(%d+)%% chance to aggravate bleeding on targets you hit with attacks", function(num) return { mod("AggravateBleedChance", "BASE", num, nil, ModFlag.Attack) } end)
addPat("(%d+)%% chance to aggravate bleeding on targets you critically hit with attacks", function(num) return { mod("AggravateBleedChance", "BASE", num, nil, ModFlag.Attack, 0, { type = "Condition", var = "CriticalStrike" }) } end)
addPat("(%d+)%% chance to aggravate bleeding on hit", function(num) return { mod("AggravateBleedChance", "BASE", num) } end)
addPat("(%d+)%% chance for bleeding to be aggravated when inflicted against enemies on jagged ground", function(num) return { mod("AggravateBleedChance", "BASE", num, { type = "ActorCondition", actor = "enemy", var = "OnJaggedGround" }) } end)
addPat("(%d+)%% chance to hinder enemies on hit with spells", function() return { mod("EnemyModifier", "LIST", { mod = flag("Condition:Hindered") }, nil, ModFlag.Spell) } end)
addPat("(%d+)%% increased hinder duration", function(num) return { mod("EnemyHinderDuration", "INC", num) } end)
addPat("(%d+)%% chance to wither on hit for (%d+) seconds per necrotic poison on targets", function(num) return { flag("Condition:CanWither"), mod("WitherOnHitChance", "BASE", num, { type = "Multiplier", var = "NecroticPoisonOnEnemy", actor = "enemy" }) } end)
addPat("(%d+)%% chance to wither on hit for (%d+) seconds with ambushing dagger skills", function(num) return { flag("Condition:CanWither"), mod("WitherOnHitChance", "BASE", num, nil, ModFlag.Dagger) } end)
addPat("spells have a (%d+)%% chance to inflict withered for (%d+) seconds on hit", function(num) return { flag("Condition:CanWither"), mod("WitherOnHitChance", "BASE", num, nil, ModFlag.Spell) } end)
addPat("(%d+)%% chance to intimidate enemies for (%d+) seconds on hit", function() return { mod("EnemyModifier", "LIST", { mod = flag("Condition:Intimidated") }) } end)
addPat("(%d+)%% chance to gain onslaught on killing blow with axes", { flag("Condition:CanGainOnslaught") })
addPat("(%d+)%% chance to gain onslaught for (%d+) seconds when you kill an enemy affected by abyssal wasting", { flag("Condition:CanGainOnslaught") })
addPat("(%d+)%% chance to gain onslaught for (%d+) seconds when you kill an", { flag("Condition:CanGainOnslaught") })
addPat("(%d+)%% chance to not destroy corpses when consuming them", function(num) return { mod("CorpseNotDestroyedChance", "BASE", num) } end)
addPat("(%d+)%% chance for damage of enemies hitting you to be unlucky", function(num) return { mod("EnemyDamageUnluckyChance", "BASE", num) } end)
addPat("(%d+)%% chance for spell damage with critical hits to be lucky", function(num) return { mod("SpellCritLuckyChance", "BASE", num, nil, ModFlag.Spell) } end)
addPat("(%d+)%% chance to avoid death from hits", function(num) return { mod("AvoidDeathChance", "BASE", num) } end)
addPat("(%d+)%% increased chance to block if you've blocked a hit with a blocking skill recently", function(num) return { mod("BlockChance", "INC", num, { type = "Condition", var = "BlockedRecently" }) } end)
addPat("(%d+)%% increased movement speed penalty from using skills while moving", function(num) return { mod("MoveSpeedPenaltyWhileUsingSkills", "INC", num) } end)
addPat("(%d+)%% less knockback distance for blocked hits", function(num) return { mod("BlockedKnockbackDistance", "MORE", -num) } end)
addPat("(%d+)%% less damage taken of each elemental damage type per matching adaptation", function(num) return { mod("ElementalDamageTaken", "MORE", -num, { type = "Multiplier", var = "MatchingAdaptation" }) } end)
addPat("%+(%d+)%% to maximum resistances of each elemental damage type you have been hit with recently", function(num) return { mod("ElementalResistMax", "BASE", num, { type = "Condition", var = "BeenHitRecently" }) } end)
addPat("(%-%d+)%% increased spirit reservation efficiency", function(num) return { mod("SpiritReservationEfficiency", "INC", num) } end)
addPat("%-(%d+%.?%d*) seconds? to current energy shield recharge delay per combo expended when using skills", function(num) return { mod("EnergyShieldRechargeFaster", "BASE", -num) } end)
addPat("%-(%d+%.?%d*) seconds? to energy shield recharge delay when you enter stealth", function(num) return { mod("EnergyShieldRechargeFaster", "BASE", -num, { type = "Condition", var = "InStealth" }) } end)
addPat("%-(%d+%.?%d*) seconds? to base energy shield recharge delay", function(num) return { mod("EnergyShieldRechargeFaster", "BASE", -num) } end)
addPat("(%d+)%% increased effect of bonuses gained from socketed jewel", function(num) return { mod("SocketedJewelEffect", "INC", num) } end)
addPat("(%d+)%% reduced effect of small passive skills in radius", function(num) return { mod("JewelSmallPassiveSkillEffect", "INC", -num) } end)
addPat("(%d+)%% of blood loss on enemies leeched as life on killing blow", function(num) return { mod("BloodLossLeechOnKillPercent", "BASE", num) } end)
addPat("(%d+)%% chance to revive a random permanent minion whenever you use a command skill", function(num) return { mod("ReviveMinionOnCommandChance", "BASE", num) } end)
addPat("(%d+)%% chance to revive one of your persistent minions when you kill an.*", function(num) return { mod("ReviveMinionOnKillChance", "BASE", num) } end)
addPat("(%d+)%% chance on consuming a shock on an enemy to reapply it", function(num) return { mod("ReapplyShockOnConsumeChance", "BASE", num) } end)
addPat("(%d+)%% surpassing chance per monster power for freeze you inflict to be consumable %+(%d+) times? before being removed", function(num) return { mod("ExtraFreezeConsumeChance", "BASE", num) } end)
addPat("freeze you inflict can be consumed %+(%d+) times? before being removed", function(num) return { mod("ExtraFreezeConsume", "BASE", num) } end)
addPat("pinned you inflict on rare or unique targets can be consumed %+(%d+) times? before being removed", function(num) return { mod("ExtraPinConsume", "BASE", num) } end)
addPat("(%d+)%% surpassing chance per enemy power to gain mountain's teachings on immobilising an enemy,? up to a maximum of (%d+)", function(num) return { mod("MountainsTeachingsChance", "BASE", num) } end)
addPat("repeatable attacks have (%d+)%% chance to repeat an additional time", function(num) return { mod("AttackRepeatChance", "BASE", num) } end)
addPat("repeatable spells have (%d+)%% chance to repeat an additional time", function(num) return { mod("SpellRepeatChance", "BASE", num) } end)
addPat("repeatable attacks with this bow repeat %+(%d+) times? if no enemies are in your presence", function(num)
	return {
		mod("RepeatCount", "BASE", num, nil, ModFlag.Bow, 0, { type = "SkillType", skillType = SkillType.Barrageable }, { type = "Condition", var = "EnemyInPresence", neg = true }),
		mod("ExtraRepeats", "BASE", num, nil, ModFlag.Bow, 0, { type = "SkillType", skillType = SkillType.Barrageable }, { type = "Condition", var = "EnemyInPresence", neg = true }),
	}
end)
addPat("cascadable spells have (%d+)%% chance to echo", function(num) return { mod("SpellEchoChance", "BASE", num, { type = "SkillType", skillType = SkillType.Cascadable }) } end)
addPat("echoed spells have (%d+)%% increased area of effect", function(num) return { mod("AreaOfEffect", "INC", num, nil, ModFlag.Spell) } end)
addPat("dagger skills have (%d+)%% chance to double number of projectiles fired", function(num) return { mod("DoubleProjectileChance", "BASE", num, nil, ModFlag.Dagger) } end)
addPat("(%d+)%% chance to double projectiles of merging skills", function(num) return { mod("DoubleProjectileChance", "BASE", num, { type = "SkillType", skillType = SkillType.Merging }) } end)
addPat("projectiles have (%d+)%% additional chance to chain", function(num) return { mod("ChainChance", "BASE", num) } end)
addPat("projectile attacks have (%d+)%% chance to chain", function(num) return { mod("ChainChance", "BASE", num, nil, bor(ModFlag.Attack, ModFlag.Projectile)) } end)
addPat("projectiles have (%d+)%% chance to fork", function(num) return { mod("ForkChance", "BASE", num) } end)
addPat("lightning skills chain %+(%d+) times?", function(num) return { mod("ChainCountMax", "BASE", num, { type = "SkillType", skillType = SkillType.Lightning }) } end)
addPat("projectiles from spells chain %+(%d+) times?", function(num) return { mod("ChainCountMax", "BASE", num, nil, ModFlag.Spell) } end)
addPat("bolts pierce (%d+) additional targets?", function(num) return { mod("PierceCount", "BASE", num, { type = "SkillType", skillType = SkillType.CrossbowSkill }) } end)
addPat("melee attacks fire (%d+) additional projectiles?", function(num) return { mod("ProjectileCount", "BASE", num, nil, bor(ModFlag.Attack, ModFlag.Melee)) } end)
addPat("melee attacks fire an additional projectile", { mod("ProjectileCount", "BASE", 1, nil, bor(ModFlag.Attack, ModFlag.Melee)) })
addPat("bow rain skills fire (%d+)%% increased number of projectiles", function(num) return { mod("ProjectileCount", "INC", num, nil, ModFlag.Bow, 0, { type = "SkillType", skillType = SkillType.Rain }) } end)
addPat("bow attacks sacrifice a random reviving minion to fire (%d+) additional arrows", function(num) return { mod("ProjectileCount", "BASE", num, nil, ModFlag.Bow) } end)
addPat("bow attacks that sacrifice a minion gain (%d+)%% of damage as extra (%a+) damage", function(num, _, dmgType) return { mod("DamageGainAs" .. firstToUpper(dmgType), "BASE", num, nil, ModFlag.Bow) } end)
addPat("minions have %+(%d+)%% surpassing chance to fire an additional projectile", function(num) return { mod("MinionModifier", "LIST", { mod = mod("ProjectileCount", "BASE", num / 100) }) } end)
addPat("(%d+)%% reduced projectile range", function(num) return { mod("ProjectileRange", "INC", -num) } end)
addPat("ammunition skills load (%d+)%% increased number of bolts", function(num) return { mod("CrossbowBoltsLoaded", "INC", num) } end)
addPat("mark skills have %+(%d+) to limit", function(num) return { mod("EnemyMarkLimit", "BASE", num) } end)
addPat("%+(%d+) to limit for (%a+) skills", function(num, _, elem) return { mod("Active" .. firstToUpper(elem) .. "SkillLimit", "BASE", num) } end)
addPat("skills which create bells have %+(%d+) to limit", function(num) return { mod("TempestBellLimit", "BASE", num) } end)
addPat("tempest bells are destroyed after an additional (%d+) hits", function(num) return { mod("TempestBellHits", "BASE", num) } end)
addPat("sword skills used from ready stance have (%d+)%% chance to be echoed", function(num) return { mod("ReadyStanceEchoChance", "BASE", num, nil, ModFlag.Sword) } end)
addPat("ready stance has (%d+)%% less movement speed penalty", function(num) return { mod("ReadyStanceMoveSpeedPenalty", "MORE", -num) } end)
addPat("minions revive (%d+)%% faster if all your minions are companions", function(num) return { mod("MinionReviveSpeed", "INC", num) } end)
addPat("minions gain (%d+)%% increased movement speed if they have dealt a critical hit recently", function(num) return { mod("MinionModifier", "LIST", { mod = mod("MovementSpeed", "INC", num, { type = "Condition", var = "CritRecently" }) }) } end)
addPat("your heavy stun buildup empties (%d+)%% faster", function(num) return { mod("HeavyStunDecayRate", "INC", num) } end)
addPat("your heavy stun buildup empties (%d+)%% faster if you've successfully parried recently", function(num) return { mod("HeavyStunDecayRate", "INC", num, { type = "Condition", var = "ParriedRecently" }) } end)
addPat("enemies standing on chilled ground take (%d+)%% increased fire damage", function(num) return { mod("EnemyModifier", "LIST", { mod = mod("FireDamageTaken", "INC", num, { type = "Condition", var = "OnChilledGround" }) }) } end)
addPat("enemies standing on ignited ground take (%d+)%% increased cold damage", function(num) return { mod("EnemyModifier", "LIST", { mod = mod("ColdDamageTaken", "INC", num, { type = "Condition", var = "OnIgnitedGround" }) }) } end)
addPat("enemies pinned by you deal (%d+)%% reduced damage", function(num) return { mod("EnemyModifier", "LIST", { mod = mod("Damage", "INC", -num, { type = "Condition", var = "Pinned" }) }) } end)
addPat("enemies ignited by you permanently take (%d+)%% increased fire damage for each second they have ever been ignited by you,? up to a maximum of (%d+)%%", function(num, _, limit) return { mod("EnemyModifier", "LIST", { mod = mod("FireDamageTaken", "INC", num, { type = "Multiplier", var = "SecondsEnemyIgnited", limit = tonumber(limit), limitTotal = true }) }) } end)
addPat("enemies take (%d+)%% increased cold damage for each time you have consumed freeze from them in the past (%d+) seconds", function(num) return { mod("EnemyModifier", "LIST", { mod = mod("ColdDamageTaken", "INC", num, { type = "Multiplier", var = "FreezeConsumedPast8s", actor = "parent" }) }) } end)
addPat("enemies take (%d+)%% increased damage for each elemental ailment type among your ailments on them", function(num) return { mod("EnemyModifier", "LIST", { mod = mod("DamageTaken", "INC", num, { type = "Multiplier", var = "ElementalAilmentOnEnemy" }) }) } end)
addPat("enemies take (%d+)%% increased damage for each elemental ailment type among", function(num) return { mod("EnemyModifier", "LIST", { mod = mod("DamageTaken", "INC", num, { type = "Multiplier", var = "ElementalAilmentOnEnemy" }) }) } end)
addPat("enemies your undead minions critically hit have (%d+)%% reduced life regeneration rate for (%d+) seconds", function(num) return { mod("EnemyModifier", "LIST", { mod = mod("LifeRegen", "INC", -num) }) } end)
addPat("enemies you critically hit get (%d+)%% reduced life regeneration rate for (%d+) seconds", function(num) return { mod("EnemyModifier", "LIST", { mod = mod("LifeRegen", "INC", -num) }) } end)
addPat("withered also causes enemies to deal (%d+)%% reduced damage", function(num) return { mod("EnemyModifier", "LIST", { mod = mod("Damage", "INC", -num, { type = "Multiplier", var = "WitheredStack" }) }) } end)
addPat("take (%-%d+) physical damage from hits while you have defiler", function(num) return { mod("PhysicalDamageTakenWhenHit", "BASE", num, { type = "Condition", var = "HasDefiler" }) } end)
addPat("bone spells remove (%d+) defiler if able to gain (%d+)%% increased critical hit chance", function(_, _, num) return { mod("CritChance", "INC", tonumber(num), { type = "SkillType", skillType = SkillType.Bone }, { type = "Condition", var = "HasDefiler" }) } end)
addPat("skills consuming heat gain (%d+)%% of damage as extra (%a+) damage", function(num, _, dmgType) return { mod("DamageGainAs" .. firstToUpper(dmgType), "BASE", num, { type = "Condition", var = "ConsumedHeat" }) } end)
addPat("skills detonated by detonators deal (%d+)%% more damage", function(num) return { mod("Damage", "MORE", num, { type = "Condition", var = "DetonatedByDetonator" }) } end)
addPat("deal up to (%d+)%% more damage to enemies based on their missing concentration", function(num) return { mod("Damage", "MORE", num, { type = "Condition", var = "EnemyMissingConcentration" }) } end)
addPat("successfully parrying a melee hit grants (%d+)%% increased damage to your next projectile attack", function(num) return { mod("Damage", "INC", num, nil, bor(ModFlag.Attack, ModFlag.Projectile), 0, { type = "Condition", var = "ParriedRecently" }) } end)
addPat("successfully parrying a projectile hit grants (%d+)%% increased damage to your next melee attack", function(num) return { mod("Damage", "INC", num, nil, bor(ModFlag.Attack, ModFlag.Melee), 0, { type = "Condition", var = "ParriedRecently" }) } end)
addPat("(%d+)%% increased freeze buildup inflicted on parried targets", function(num) return { mod("EnemyFreezeBuildup", "INC", num, { type = "ActorCondition", actor = "enemy", var = "Parried" }) } end)
addPat("stags deal (%d+)%% more damage per leap", function(num) return { mod("StagLeapDamage", "MORE", num) } end)
addPat("stags have (%d+)%% more shock magnitude per leap", function(num) return { mod("StagLeapShockMagnitude", "MORE", num) } end)
addPat("gain added (%a+) attack damage equal to (%d+)%% of thrown weapon's (%a+) damage", function(_, dmgType, num) return { mod("ThrownWeaponAdded" .. firstToUpper(dmgType) .. "Percent", "BASE", tonumber(num)) } end)
addPat("parried debuff lasts for an additional %+(%d+) seconds?", function(num) return { mod("ParriedDuration", "BASE", num) } end)
addPat("parried lasts for an additional %+(%d+) seconds?", function(num) return { mod("ParriedDuration", "BASE", num) } end)
addPat("gain guard for (%d+) seconds equal to (%d+)%% of damage blocked", function(_, _, num) return { mod("GuardFromBlockPercent", "BASE", tonumber(num)) } end)
addPat("gain (%d+) guard for ([%d%.]+) seconds per combo expended when using skills", function(num) return { mod("GuardOnComboSpend", "BASE", num) } end)
addPat("gain guard equal to (%d+)%% of missing energy shield for (%d+) seconds when you dodge roll", function(num) return { mod("GuardOnDodgePercent", "BASE", num) } end)
addPat("gain guard equal to (%d+)%% of maximum life for (%d+) seconds on taking savage hit", function(num) return { mod("GuardOnSavageHitPercent", "BASE", num) } end)
addPat("every (%d+) seconds, gain guard equal to (%d+)%% of maximum runic ward for (%d+) seconds", function(_, _, num) return { mod("GuardFromWardPercent", "BASE", tonumber(num)) } end)
addPat("excess life recovery added as guard for (%d+) seconds", function(num) return { mod("ExcessLifeAsGuardDuration", "BASE", num) } end)
addPat("skills lose combo (%d+)%% slower", function(num) return { mod("ComboDuration", "INC", num) } end)
addPat("enemies within (%d+) metres have (%d+)%% reduced stealth detection range", function(_, _, num) return { mod("EnemyStealthDetectionRange", "INC", -tonumber(num)) } end)
addPat("unique tamed beasts have (%d+)%% increased movement speed", function(num) return { mod("MinionModifier", "LIST", { mod = mod("MovementSpeed", "INC", num) }) } end)
addPat("summon (%d+) additional infernal hounds?", function(num) return { mod("InfernalHoundLimit", "BASE", num) } end)
addPat("plants have a (%d+)%% chance to immediately overgrow.*", function(num) return { mod("PlantImmediateOvergrowChance", "BASE", num) } end)
addPat("lose (%d+)%% of maximum life and energy shield when you use a chaos skill", function(num) return { mod("ChaosSkillLifeESLossPercent", "BASE", num) } end)
addPat("sacrifice (%d+)%% of maximum energy shield when you cast a spell", function(num) return { mod("SpellESSacrificePercent", "BASE", num) } end)
addPat("sacrifice (%d+)%% of maximum life to gain that much energy shield when you cast a spell", function(num) return { mod("SpellLifeToESPercent", "BASE", num) } end)
addPat("sacrifice (%d+)%% of maximum life to gain that much guard when you dodge roll", function(num) return { mod("DodgeLifeToGuardPercent", "BASE", num) } end)
addPat("4 seconds after being damaged by an enemy hit, take damage equal to (%d+)%% of that hit's damage", function(num) return { mod("DelayedHitDamagePercent", "BASE", num) } end)
addPat("(%d+)%% increased quantity of gold dropped by slain enemies", function(num) return { mod("GoldQuantity", "INC", num) } end)
addPat("(%d+)%% reduced quantity of gold dropped by slain enemies", function(num) return { mod("GoldQuantity", "INC", -num) } end)
addPat("(%d+)%% increased experience gain", function(num) return { mod("ExperienceGain", "INC", num) } end)
addPat("(%d+)%% reduced experience gain", function(num) return { mod("ExperienceGain", "INC", -num) } end)
addPat("(%d+)%% reduced experience gained per (%d+) player levels", function(num) return { mod("ExperienceGain", "INC", -num) } end)
addPat("(%d+)%% increased rarity of items dropped by enemies killed with a critical hit", function(num) return { mod("LootRarity", "INC", num) } end)
addPat("(%d+)%% chance to deal your thorns damage to enemies you hit with melee attacks", function(num) return { mod("ThornsOnMeleeHitChance", "BASE", num) } end)
addPat("(%d+) to (%d+) added physical thorns damage per runic plate", function(min, _, max) return { mod("PhysicalMin", "BASE", min, nil, ModFlag.Thorns, 0, { type = "Multiplier", var = "RunicPlates" }), mod("PhysicalMax", "BASE", tonumber(max), nil, ModFlag.Thorns, 0, { type = "Multiplier", var = "RunicPlates" }) } end)
addPat("(%d+)%% of melee physical damage taken reflected to attacker", function(num) return { mod("MeleePhysReflectPercent", "BASE", num) } end)
addPat("reflects (%d+) to (%d+) (%a+) damage to .*", { flag("ReflectDamage") })
addPat("reflects (%d+) (%a+) damage to .*", { flag("ReflectDamage") })
addPat("(%d+)%% of damage taken from hits bypasses energy shield if energy shield is below half", function(num) return {
	mod("PhysicalEnergyShieldBypass", "BASE", num, { type = "Condition", var = "LowEnergyShield" }),
	mod("FireEnergyShieldBypass", "BASE", num, { type = "Condition", var = "LowEnergyShield" }),
	mod("ColdEnergyShieldBypass", "BASE", num, { type = "Condition", var = "LowEnergyShield" }),
	mod("LightningEnergyShieldBypass", "BASE", num, { type = "Condition", var = "LowEnergyShield" }),
	mod("ChaosEnergyShieldBypass", "BASE", num, { type = "Condition", var = "LowEnergyShield" }),
} end)
addPat("(%d+)%% of chaos damage from hits taken as damage of a random element", function(num) return {
	mod("ChaosDamageTakenAsFire", "BASE", num / 3),
	mod("ChaosDamageTakenAsCold", "BASE", num / 3),
	mod("ChaosDamageTakenAsLightning", "BASE", num / 3),
} end)
addPat("(%d+)%% increased maximum divinity", function(num) return { mod("DivinityMax", "INC", num) } end)
addPat("(%d+)%% reduced maximum divinity per corrupted item equipped", function(num) return { mod("DivinityMax", "INC", -num, { type = "Multiplier", var = "CorruptedItem" }) } end)
addPat("(%d+)%% increased chance to be afflicted by ailments when hit", function(num) return { mod("SelfAilmentChance", "INC", num) } end)
addPat("%+(%d+)%% chance to be (%a+)", function(num, _, ailment) return { mod("Self" .. firstToUpper(ailment) .. "Chance", "BASE", num) } end)
addPat("(%d+)%% chance to be inflicted with bleeding when hit", function(num) return { mod("SelfBleedChance", "BASE", num) } end)
addPat("(%d+)%% less movement and skill speed per dodge roll in the past (%d+) seconds", function(num) return { mod("MovementSpeed", "MORE", -num, { type = "Multiplier", var = "DodgeRollsPast20s" }), mod("Speed", "MORE", -num, { type = "Multiplier", var = "DodgeRollsPast20s" }) } end)
addPat("(%d+)%% reduced critical spell damage bonus per critical hit you've dealt with spells recently", function(num) return { mod("CritMultiplier", "BASE", -num, nil, ModFlag.Spell, 0, { type = "Multiplier", var = "SpellCritsRecently" }) } end)
addPat("(%d+)%% reduced slowing potency of debuffs on you if you've used a charm recently", function(num) return { mod("SlowPotency", "INC", -num, { type = "Condition", var = "UsedCharmRecently" }) } end)
addPat("(%d+)%% increased broken stance magnitude", function(num) return { mod("BrokenStanceMagnitude", "INC", num) } end)
addPat("rallies for (%d+)%% of weapon damage", function(num) return { mod("RallyWeaponDamagePercent", "BASE", num) } end)
addPat("ancestral boost has (%d+)%% increased effect on your skills per summoned spirit of ngamahu", function(num) return { mod("AncestralBoostEffect", "INC", num) } end)
addPat("convert (%d+)%% of (%a+) damage with (%a+) skills to (%a+) damage", function(num, _, fromType, wepType, toType)
	local mflag = ModFlag[firstToUpper(wepType)] or 0
	return { mod(firstToUpper(fromType) .. "DamageConvertTo" .. firstToUpper(toType), "BASE", num, nil, mflag) }
end)
addPat("critical hits with spells apply (%d+) stacks? of critical weakness", function(num) return { mod("CriticalWeaknessOnSpellCrit", "BASE", num), flag("Condition:CanInflictCriticalWeakness") } end)
addPat("deal (%d+)%% of overkill damage to enemies within (%d+) metres of the enemy killed", function(num) return { mod("OverkillSplashPercent", "BASE", num) } end)
addPat("allies in your presence gain (%d+)%% of the total armour on your equipped armour items", function(num) return { mod("AlliesGainEquippedArmourPercent", "BASE", num) } end)
addPat("allies in your presence gain (%d+)%% of the total evasion on your equipped armour items", function(num) return { mod("AlliesGainEquippedEvasionPercent", "BASE", num) } end)
addPat("grants (%d+)%% of this item's armour to allies in your presence", function(num) return { mod("AlliesGainItemArmourPercent", "BASE", num) } end)
addPat("leech (%d+)%% of physical attack damage as life against ignited enemies", function(num) return { mod("PhysicalDamageLifeLeech", "BASE", num, nil, ModFlag.Attack, 0, { type = "ActorCondition", actor = "enemy", var = "Ignited" }) } end)
addPat("gain (%d+)%% of damage as extra physical damage per ten percent missing mana", function(num) return { mod("DamageGainAsPhysical", "BASE", num, { type = "Multiplier", var = "MissingMana10Pct" }) } end)
addPat("(%d+)%% chance to count as being boosted by (%a+) ground,?", { flag("ElementalGroundBoostChance") })
addPat("possessed by spirit of the (%a+) for (%d+) seconds on use", function(_, spirit) return { flag("PossessedBySpiritOfThe" .. firstToUpper(spirit)) } end)
addPat("possessed by spirit of the (%a+)", function(_, spirit) return { flag("PossessedBySpiritOfThe" .. firstToUpper(spirit)) } end)
addPat("grants effect of guided (%a+) shrine", function(_, s) return { flag("Guided" .. firstToUpper(s) .. "Shrine") } end)
addPat("grants effect of dreaming (%a+) shrine", function(_, s) return { flag("Dreaming" .. firstToUpper(s) .. "Shrine") } end)
addPat("you cannot be (%a+) for (%d+) seconds after being (%a+)", function(_, ailment) return { flag("CooldownImmunity" .. firstToUpper(ailment)) } end)
addPat("you can only socket (%d+) (%a+) jewel in this item", { flag("RestrictedJewelSocket") })
addPat("hits with this weapon inflict (%d+) gruelling madness", function(num) return { mod("GruellingMadnessOnHit", "BASE", num) } end)
addPat("minions have (%d+)%% chance to inflict gruelling madness on hit", function(num) return { mod("MinionGruellingMadnessChance", "BASE", num) } end)
addPat("blocking damage poisons the enemy as though dealing (%d+) base chaos damage", function(num) return { mod("BlockPoisonBaseChaos", "BASE", num) } end)
addPat("enemies in your presence are ignited as though dealt (%d+) base fire damage", function(num) return { mod("PresenceIgniteBaseFire", "BASE", num) } end)
addPat("every (%d+) seconds during effect, deal (%d+)%% of mana spent in those seconds as chaos damage to enemies within (%d+) metres", { flag("FlaskManaSpentChaosNova") })
addPat("gain (%d+) explosive rhythm every (%d+) times? you use a grenade skill", { flag("GainExplosiveRhythm") })
addPat("gain (%d+) (%a+) flask charges when you consume a corpse", function(num, _, ftype) return { mod(firstToUpper(ftype) .. "FlaskChargesOnCorpseConsume", "BASE", num) } end)
addPat("gains (%d+) charges when you use a skill per (%d+)%% of maximum life in that skill's upfront cost", { flag("FlaskChargesOnLifeCost") })
addPat("skills have (%d+)%% longer perfect timing window during effect", function(num) return { mod("PerfectTimingWindow", "INC", num) } end)
addPat("skills which empower an attack have (%d+)%% chance to not count that attack", function(num) return { mod("EmpowerNotConsumedChance", "BASE", num) } end)
addPat("take (%d+)%% of mana costs you pay for skills as physical damage", function(num) return { mod("ManaCostTakenAsPhysPercent", "BASE", num) } end)
addPat("the next (%d+) fire spells you cast after gaining a fire infusion are ancestrally boosted", { flag("AncestralBoostFireSpellAfterInfusion") })
addPat("totems gain fire thorns damage equal to (%d+)%% of their maximum life", function(num) return { mod("TotemFireThornsLifePercent", "BASE", num) } end)
addPat("your totems ignite enemies within a radius of (%d+) metres as though dealing base fire damage equal to (%d+)%% of their maximum life", { flag("TotemsIgniteNearby") })
addPat("attack projectiles return if they pierced at least (%d+) times", { flag("ReturnAfterPierces") })
addPat("(%d+)%% chance to load a bolt into all crossbow skills on kill", function(num) return { mod("ReloadBoltOnKillChance", "BASE", num) } end)
addPat("(%d+)%% chance to gain volatility on kill", function(num) return { mod("VolatilityOnKillChance", "BASE", num) } end)
addPat("(%d+)%% chance to grant volatility on critical hit", function(num) return { mod("VolatilityOnCritChance", "BASE", num) } end)
addPat("when your marks are consumed, they have (%d+)%% chance to mark another enemy within (%d+) metres", function(num) return { mod("MarkTransferOnConsumeChance", "BASE", num) } end)
addPat("(%d+)%% increased quantity of fish caught", function(num) return { mod("FishQuantity", "INC", num) } end)
addPat("(%d+)%% reduced quantity of fish caught", function(num) return { mod("FishQuantity", "INC", -num) } end)
addPat("(%d+)%% increased rarity of fish caught", function(num) return { mod("FishRarity", "INC", num) } end)
addPat("(%d+)%% increased fishing line strength", function(num) return { mod("FishingLineStrength", "INC", num) } end)
addPat("(%d+)%% increased fishing range", function(num) return { mod("FishingRange", "INC", num) } end)
addPat("(%d+)%% reduced fishing pool consumption", function(num) return { mod("FishingPoolConsumption", "INC", -num) } end)
addPat("(%d+)%% increased fishing pool consumption", function(num) return { mod("FishingPoolConsumption", "INC", num) } end)
addPat("hits have (%d+)%% chance to refresh bleeding duration", function(num) return { mod("RefreshBleedDurationChance", "BASE", num) } end)
addPat("can roll (%a+) modifiers", function(_, kind) return { flag("CanRoll" .. firstToUpper(kind) .. "Modifiers") } end)
addPat("triggers? level (%d+) (.+)", { flag("TriggerSkillOnCondition") })
addPat("trigger (.+) if (.+)", { flag("TriggerSkillOnCondition") })
addPat("consume (%d+) crushing pressure to trigger mountain's wake every ([%d%.]+) seconds while moving", { flag("CrushingPressureTrigger") })
addPat("trigger (.+) when (.+)", { flag("TriggerSkillOnCondition") })
addPat("trigger (.+) on (.+)", { flag("TriggerSkillOnCondition") })
addPat("cast level (%d+) (.+)", { flag("TriggerSkillOnCondition") })
addPat("grants level (%d+) (.+) skill", { flag("GrantsSkill") })
addPat("grants skill: level (%d+) (.+)", { flag("GrantsSkill") })
addPat("grants skill: (.+)", { flag("GrantsSkill") })
addPat("socketed gems are supported by level (%d+) (.+)", { flag("SocketedGemSupport") })
addPat("socketed minion gems are supported by level (%d+) (.+)", { flag("SocketedGemSupport") })
addPat("%+(%d+) to level of socketed (%a+) gems", function(num) return { mod("GemProperty", "LIST", { keyword = "all", key = "level", value = num }) } end)
addPat("%+(%d+) to level of all soul crystal:.*", function(num) return { mod("SoulCrystalSkillLevel", "BASE", num) } end)
addPat("minions explode on death, dealing (%d+)%% of their maximum life as physical damage to enemies within (%d+) metres", function(num) return { mod("MinionExplodePercent", "BASE", num) } end)
addPat("minions explode on death, dealing (%d+)%% of their maximum", function(num) return { mod("MinionExplodePercent", "BASE", num) } end)
addPat("burning enemies you kill have a (%d+)%% chance to explode, dealing a tenth of their maximum life as fire damage", function(num) return { mod("ExplodeChance", "BASE", num) } end)
addPat("burning enemies you kill have a (%d+)%% chance to explode, dealing a", function(num) return { mod("ExplodeChance", "BASE", num) } end)
addPat("on hitting an enemy, gains maximum added (%a+) damage equal to the enemy's power for (%d+) seconds,? up to a total of (%d+)", function(_, dmgType, _, cap) return { mod(firstToUpper(dmgType) .. "Max", "BASE", tonumber(cap)) } end)
addPat("on hitting an enemy, gains maximum added (%a+) damage equal to", { flag("GainMaxAddedDamageByEnemyPower") })
addPat("ice crystals have (%-?%d+)%% reduced maximum life per (%d+)%% cold resistance you have", function(num) return { mod("IceCrystalLife", "INC", -num) } end)
addPat("gain (%d+)%% of damage as extra damage of a random element per rune socketed in equipped items", function(num) return { mod("DamageGainAsRandomElement", "BASE", num, { type = "Multiplier", var = "SocketedRunes" }) } end)
addPat("gain (%d+)%% of damage as extra damage of a random element per", function(num) return { mod("DamageGainAsRandomElement", "BASE", num) } end)
addPat("gain maximum energy shield equal to (%d+)%% of total strength requirements of equipped armour items", function(num) return { mod("EnergyShieldFromStrReqPercent", "BASE", num) } end)
addPat("gain maximum energy shield equal to (%d+)%% of total", function(num) return { mod("EnergyShieldFromStrReqPercent", "BASE", num) } end)
addPat("gain maximum runic ward equal to (%d+)%% of this weapon's maximum damage", function(num) return { mod("WardFromWeaponMaxDamagePercent", "BASE", num) } end)
addPat("(%d+)%% of your current energy shield is added to your armour for determining your physical damage reduction from armour", function(num) return { mod("ESAddedToArmourPercent", "BASE", num) } end)
addPat("(%d+)%% of your current energy shield is added to your armour for", function(num) return { mod("ESAddedToArmourPercent", "BASE", num) } end)
addPat("allies in your presence gain added attack damage equal to (%d+)%% of your main hand weapon's damage", function(num) return { mod("AlliesAddedAttackDamagePercent", "BASE", num) } end)
addPat("allies in your presence gain added attack damage equal", { flag("AlliesAddedAttackDamage") })
addPat("attacks using your weapons have added physical damage equal to (%d+)%% of the accuracy rating on the weapon", function(num) return {
	mod("PhysicalMin", "BASE", 1, nil, ModFlag.Attack, { type = "PercentStat", stat = "AccuracyOnWeapon 1", percent = num }, { type = "SkillType", skillType = SkillType.Attack }, { type = "Condition", var = "MainHandAttack" }),
	mod("PhysicalMax", "BASE", 1, nil, ModFlag.Attack, { type = "PercentStat", stat = "AccuracyOnWeapon 1", percent = num }, { type = "SkillType", skillType = SkillType.Attack }, { type = "Condition", var = "MainHandAttack" }),
} end)
addPat("attacks using your weapons have added physical damage equal", { flag("WeaponAccuracyAddedPhys") })
addPat("ambushing hits with this weapon inflict corrupted blood on hit equal to (%d+)%% of damage dealt", function(num) return { mod("AmbushingCorruptedBloodPercent", "BASE", num) } end)
addPat("hit equal to (%d+)%% of damage dealt", function(num) return { mod("AmbushingCorruptedBloodPercent", "BASE", num) } end)
addPat("gain (%d+)%% increased critical hit chance each second, up to (%d+)%%%. this critical hit chance is lost whenever you critically hit", function(_, _, cap) return { mod("CritChance", "INC", tonumber(cap)) } end)
addPat("companions deal (%d+)%% more damage for each different type of dead companion you have", function(num) return { mod("MinionModifier", "LIST", { mod = mod("Damage", "MORE", num, { type = "Multiplier", var = "DeadCompanionTypes", actor = "parent" }) }) } end)
addPat("companions in your presence gain (%d+)%% of damage as extra damage of a random element", function(num) return { mod("MinionModifier", "LIST", { mod = mod("DamageGainAsRandomElement", "BASE", num) }) } end)
addPat("companions in your presence have (%-%d+)%% to all elemental resistances", function(num) return { mod("MinionModifier", "LIST", { mod = mod("ElementalResist", "BASE", num) }) } end)
addPat("companions in your presence gain (%d+) rage on hit", { mod("MinionModifier", "LIST", { mod = flag("Condition:CanGainRage") }) })
addPat("socketed non%-curse aura gems have (%d+)%% increased aura effect", function(num) return { mod("AuraEffect", "INC", num) } end)
addPat("%+(%d+) to maximum sockets", function(num) return { mod("MaxSockets", "BASE", num) } end)
addPat("%+(%d+) to maximum number of spectral spirits", function(num) return { mod("SpectralSpiritLimit", "BASE", num) } end)
addPat("you take %+?%%? of damage from blocked hits while blocking", { flag("BlockedHitDamageTakenMod") })
addPat("prevent ([%d%.]+)%% of life loss from hits per rage,? up to a maximum of (%d+)%%,? then lose that much life over (%d+) seconds", function(num) return { mod("RageStaggerHitLifeLossPercent", "BASE", num) } end)
addPat("prevent ([%d%.]+)%% of life loss from hits per rage,? up to a maximum of (%d+)%%,? then lose", function(num) return { mod("RageStaggerHitLifeLossPercent", "BASE", num) } end)
addPat("ignites you inflict deal damage (%d+)%% faster per ignite you have inflicted recently,? up to a maximum of (%d+)%%", function(num, _, cap) return { mod("IgniteFaster", "INC", num, { type = "Multiplier", var = "IgnitesInflictedRecently", limit = tonumber(cap), limitTotal = true }) } end)
addPat("ignites you inflict deal damage (%d+)%% faster per ignite you", function(num) return { mod("IgniteFaster", "INC", num) } end)
addPat("gain (%d+)%% increased (.+) per (%d+) (.+) on you", function(num) return { mod("ConditionalScalingBonus", "INC", num) } end)
addPat("(%d+)%% increased damage with hits for each level higher the enemy is than you", function(num) return { mod("Damage", "INC", num) } end)
addPat("(%d+)%% increased damage with hits  for each level higher the enemy is than you", function(num) return { mod("Damage", "INC", num) } end)
addPat("(%d+)%% increased (%a+) damage while affected by herald of (%a+)", function(num, _, dmgType) return { mod(firstToUpper(dmgType) .. "Damage", "INC", num) } end)
addPat("(%d+)%% increased (%a+) damage while your off hand is empty", function(num, _, dmgType) return { mod(firstToUpper(dmgType) .. "Damage", "INC", num, { type = "Condition", var = "OffHandIsEmpty" }) } end)
addPat("(%d+)%% increased attack speed with maces or sceptres", function(num) return { mod("Speed", "INC", num, nil, ModFlag.Mace) } end)
addPat("(%d+)%% increased critical hit chance with maces or sceptres", function(num) return { mod("CritChance", "INC", num, nil, ModFlag.Mace) } end)
addPat("%+(%d+)%% to critical damage bonus with maces or sceptres", function(num) return { mod("CritMultiplier", "BASE", num, nil, ModFlag.Mace) } end)
addPat("(%d+)%% increased unarmed attack speed with melee skills", function(num) return { mod("Speed", "INC", num, nil, bor(ModFlag.Unarmed, ModFlag.Melee)) } end)
addPat("(%d+)%% less magnitude of ignite you inflict", function(num) return { mod("AilmentMagnitude", "MORE", -num, nil, 0, KeywordFlag.Ignite) } end)
addPat("(%d+)%% increased freeze buildup inflicted on ignited targets", function(num) return { mod("EnemyFreezeBuildup", "INC", num, { type = "ActorCondition", actor = "enemy", var = "Ignited" }) } end)
addPat("(%d+)%% reduced damage taken from projectile hits", function(num) return { mod("ProjectileDamageTaken", "INC", -num) } end)
addPat("(%d+)%% increased damage taken from melee attacks", function(num) return { mod("MeleeDamageTaken", "INC", num) } end)
addPat("(%d+)%% increased armour while chilled or frozen", function(num) return { mod("Armour", "INC", num, { type = "Condition", varList = { "Chilled", "Frozen" } }) } end)
addPat("(%d+)%% increased attack damage if you've blocked a hit with a blocking skill recently", function(num) return { mod("Damage", "INC", num, nil, ModFlag.Attack, 0, { type = "Condition", var = "BlockedRecently" }) } end)
addPat("(%d+)%% increased fire damage per (%d+)%% of target's armour that is broken", function(num) return { mod("FireDamage", "INC", num) } end)
addPat("(%d+)%% increased attack damage per power of target", function(num) return { mod("Damage", "INC", num, nil, ModFlag.Attack) } end)
addPat("(%d+)%% increased culling strike threshold if you've dealt a culling strike recently", function(num) return { mod("CullPercent", "INC", num, { type = "Condition", var = "CulledRecently" }) } end)
addPat("(%d+)%% increased duration of poisons you inflict when you've consumed a frenzy charge recently", function(num) return { mod("EnemyPoisonDuration", "INC", num, { type = "Condition", var = "ConsumedFrenzyChargeRecently" }) } end)
addPat("(%d+)%% increased attributes per allocated keystone", function(num) return { mod("Str", "INC", num, { type = "Multiplier", var = "AllocatedKeystone" }), mod("Dex", "INC", num, { type = "Multiplier", var = "AllocatedKeystone" }), mod("Int", "INC", num, { type = "Multiplier", var = "AllocatedKeystone" }) } end)
addPat("(%d+)%% increased attack speed per overcapped block chance", function(num) return { mod("Speed", "INC", num, nil, ModFlag.Attack, 0, { type = "PerStat", stat = "BlockChanceOverCap" }) } end)
addPat("(%d+)%% increased area of effect for unarmed attacks per (%d+) intelligence", function(num, _, div) return { mod("AreaOfEffect", "INC", num, nil, bor(ModFlag.Attack, ModFlag.Unarmed), 0, { type = "PerStat", stat = "Int", div = tonumber(div) }) } end)
addPat("(%d+)%% increased opening blow threshold", function(num) return { mod("OpeningBlowThreshold", "INC", num) } end)
addPat("(%d+)%% increased magnitudes of non%-curse auras from your skills", function(num) return { mod("AuraEffect", "INC", num) } end)
addPat("(%d+)%% of chaos damage taken bypasses energy shield", function(num) return { mod("ChaosEnergyShieldBypass", "BASE", num) } end)
addPat("(%d+)%% increased attack and movement speed while you have a bestial minion", function(num) return { mod("Speed", "INC", num, nil, ModFlag.Attack), mod("MovementSpeed", "INC", num) } end)
addPat("%+(%d+) life per (%d+)%% increased rarity of items found", function(num, _, div) return { mod("Life", "BASE", num, { type = "PerStat", stat = "LootRarity", div = tonumber(div) }) } end)
addPat("skills deal (%d+)%% more damage for each warcry empowering them", function(num) return { mod("Damage", "MORE", num, { type = "Multiplier", var = "WarcriesEmpowering" }) } end)
addPat("skills deal (%d+)%% increased damage per combo consumed", function(num) return { mod("Damage", "INC", num, { type = "Multiplier", var = "ComboConsumed" }) } end)
addPat("minion to deal (%d+)%% more damage", function(num) return { mod("MinionModifier", "LIST", { mod = mod("Damage", "MORE", num) }) } end)
addPat("that spell deals (%d+)%% more chaos damage over time per flask charge removed this way", function(num) return { mod("Damage", "MORE", num, nil, ModFlag.Dot, KeywordFlag.Chaos) } end)
addPat("undead minions deal (%d+)%% less damage per (%d+)%% of maximum life they have missing", function(num) return { mod("MinionModifier", "LIST", { mod = mod("Damage", "MORE", -num) }) } end)
addPat("meta skills gain (%d+)%% increased energy for each critical hit you've dealt with spells recently", function(num) return { mod("MetaEnergyGain", "INC", num, { type = "Multiplier", var = "SpellCritsRecently" }) } end)
addPat("gain physical thorns damage equal to ([%d%.]+)%% of item armour on equipped body armour", function(num) return { mod("ThornsFromBodyArmourPercent", "BASE", num) } end)
addPat("quarterstaff skills deal (%d+) to (%d+) added physical damage per (%d+)%% block chance", function(min, _, max) return {
	mod("PhysicalMin", "BASE", min, nil, ModFlag.Staff, 0, { type = "PerStat", stat = "BlockChance" }),
	mod("PhysicalMax", "BASE", tonumber(max), nil, ModFlag.Staff, 0, { type = "PerStat", stat = "BlockChance" }),
} end)
addPat("hits are resisted by (%d+)%% (%a+) resistance instead of target's value", function(num, _, elem) return { mod("EnemyModifier", "LIST", { mod = mod(firstToUpper(elem) .. "Resist", "OVERRIDE", num) }) } end)
addPat("(%d+)%% increased damage with bleeding inflicted on (%a+) enemies", function(num, _, cond) return { mod("Damage", "INC", num, nil, 0, KeywordFlag.Bleed, { type = "ActorCondition", actor = "enemy", var = firstToUpper(cond) }) } end)
addPat("(%d+)%% of damage with werewolf and ice fragment skills converted to lightning damage", function(num) return {
	mod("PhysicalDamageConvertToLightning", "BASE", num, { type = "SkillType", skillType = SkillType.Wolf }),
	mod("ColdDamageConvertToLightning", "BASE", num, { type = "SkillType", skillType = SkillType.IceFragment }),
} end)

-- =========================================================================
-- WAVE 1 + WAVE 2 EXACT MODS (PASSIVE TREE, UNIQUES, RUNES, BASES, ITEMS)
-- =========================================================================
local exactMods = {
	-- Passive tree & Ascendancy mechanical / calculated effects
	["strikes deal splash damage"] = { flag("MeleeSplash") },
	["minions' strikes have melee splash"] = { mod("MinionModifier", "LIST", { mod = flag("MeleeSplash") }) },
	["cold damage from hits also contributes to flammability and ignite magnitudes"] = { flag("ColdCanIgnite") },
	["lightning damage from hits also contributes to flammability and ignite magnitudes"] = { flag("LightningCanIgnite") },
	["chaos damage from hits also contributes to flammability and ignite magnitudes"] = { flag("ChaosCanIgnite") },
	["fire damage from hits also contributes to poison magnitude"] = { flag("FireCanPoison") },
	["lightning damage from hits also contributes to poison magntiude"] = { flag("LightningCanPoison") },
	["lightning damage from hits also contributes to poison magnitude"] = { flag("LightningCanPoison") },
	["physical damage from hits also contributes to chill magnitude"] = { flag("PhysicalCanChill") },
	["physical damage from hits also contributes to shock chance"] = { flag("PhysicalCanShock") },
	["all damage dealt by minions contributes to freeze buildup"] = { mod("MinionModifier", "LIST", { mod = flag("AllDamageCanFreeze") }) },
	["lightning damage from hits does not contribute to shock chance"] = { flag("LightningCannotShock") },
	["lightning damage from hits against enemies on shocked ground contributes to electrocution buildup"] = { flag("LightningCanElectrocuteOnShockedGround") },
	["damage of enemies hitting you is unlucky"] = { flag("EnemyDamageIsUnlucky") },
	["damage of enemies hitting you is unlucky while you are on low life"] = { flag("EnemyDamageIsUnlucky", { type = "Condition", var = "LowLife" }) },
	["damage of enemies hitting you is unlucky while you are on full life"] = { flag("EnemyDamageIsUnlucky", { type = "Condition", var = "FullLife" }) },
	["lightning damage of enemies hitting you is unlucky"] = { flag("EnemyLightningDamageIsUnlucky") },
	["lightning damage of enemies hitting you is unlucky during effect"] = { flag("EnemyLightningDamageIsUnlucky", { type = "Condition", var = "UsingFlask" }) },
	["physical damage of enemies hitting you is unlucky"] = { flag("EnemyPhysicalDamageIsUnlucky") },
	["curses you inflict have infinite duration"] = { mod("Duration", "BASE", 1e9, { type = "SkillType", skillType = SkillType.AppliesCurse }) },
	["curses on enemies pinned by you do not expire"] = { flag("CursesDoNotExpireOnPinned") },
	["hits ignore physical damage reduction of pinned enemy monsters"] = { flag("IgnoreEnemyPhysicalDamageReduction", { type = "ActorCondition", actor = "enemy", var = "Pinned" }) },
	["enemies you fully armour break cannot regenerate life"] = { mod("EnemyModifier", "LIST", { mod = flag("NoLifeRegen", { type = "Condition", var = "ArmourFullyBroken" }) }) },
	["enemies you fully armour break are maimed"] = { mod("EnemyModifier", "LIST", { mod = flag("Condition:Maimed", { type = "Condition", var = "ArmourFullyBroken" }) }) },
	["enemies are intimidated for 4 seconds when you immobilise them"] = { mod("EnemyModifier", "LIST", { mod = flag("Condition:Intimidated") }) },
	["enemies you heavy stun while shapeshifted are intimidated for 6 seconds"] = { mod("EnemyModifier", "LIST", { mod = flag("Condition:Intimidated") }) },
	["intimidate enemies in your presence on kill"] = { mod("EnemyModifier", "LIST", { mod = flag("Condition:Intimidated") }) },
	["intimidate enemies on block for 8 seconds"] = { mod("EnemyModifier", "LIST", { mod = flag("Condition:Intimidated") }) },
	["intimidate enemies when they hit you"] = { mod("EnemyModifier", "LIST", { mod = flag("Condition:Intimidated") }) },
	["enemies are maimed for 4 seconds after becoming unpinned"] = { mod("EnemyModifier", "LIST", { mod = flag("Condition:Maimed") }) },
	["maim on critical hit"] = { mod("MaimChance", "BASE", 100, { type = "Condition", var = "CriticalStrike" }) },
	["enemies near enemies you mark are blinded"] = { mod("EnemyModifier", "LIST", { mod = flag("Condition:Blinded") }) },
	["blind chilled enemies on hit"] = { mod("EnemyModifier", "LIST", { mod = flag("Condition:Blinded", { type = "Condition", var = "Chilled" }) }) },
	["blind targets when you poison them"] = { mod("EnemyModifier", "LIST", { mod = flag("Condition:Blinded", { type = "Condition", var = "Poisoned" }) }) },
	["warcries inflict blind"] = { mod("EnemyModifier", "LIST", { mod = flag("Condition:Blinded") }) },
	["you cannot recover energy shield from regeneration"] = { flag("NoEnergyShieldRegen") },
	["you have no mana regeneration"] = { flag("NoManaRegen") },
	["you cannot be electrocuted"] = { flag("ElectrocuteImmune") },
	["you cannot be light stunned if you've been stunned recently"] = { flag("StunImmune", { type = "Condition", var = "StunnedRecently" }) },
	["cannot be light stunned by deflected hits"] = { flag("StunImmune", { type = "Condition", var = "DeflectedHit" }) },
	["cannot be light stunned while attacking"] = { flag("StunImmune", { type = "Condition", var = "Attacking" }) },
	["cannot be light stunned while channeling"] = { flag("StunImmune", { type = "Condition", var = "Channelling" }) },
	["cannot be light stunned while channelling"] = { flag("StunImmune", { type = "Condition", var = "Channelling" }) },
	["cannot be light stunned while dodge rolling"] = { flag("StunImmune", { type = "Condition", var = "InDodgeRoll" }) },
	["stun threshold is doubled while blocking"] = { mod("StunThreshold", "MORE", 100, { type = "Condition", var = "Blocking" }) },
	["you are unaffected by chill while dodge rolling"] = { flag("UnaffectedByChill", { type = "Condition", var = "InDodgeRoll" }) },
	["you are unaffected by curses"] = { flag("UnaffectedByCurses") },
	["you are unaffected by shock"] = { flag("UnaffectedByShock") },
	["you are unaffected by ignite"] = { flag("UnaffectedByIgnite") },
	["flammability cannot be inflicted on you"] = { flag("IgniteImmune") },
	["ignore attribute requirements to equip gloves"] = { flag("IgnoreGloveAttributeRequirements") },
	["ignore strength requirements of main hand weapon"] = { flag("IgnoreMainHandStrReq") },
	["you have onslaught while at maximum satiated"] = { flag("Condition:Onslaught", { type = "Condition", var = "AtMaxSatiated" }) },
	["gain onslaught when you use a flask"] = { flag("Condition:CanGainOnslaught"), flag("Condition:Onslaught", { type = "Condition", var = "UsingFlask" }) },
	["grants onslaught during effect"] = { flag("Condition:Onslaught", { type = "Condition", var = "UsingFlask" }) },
	["gain onslaught for 4 seconds when a minion dies"] = { flag("Condition:CanGainOnslaught") },
	["gain onslaught for 4 seconds when your marks activate"] = { flag("Condition:CanGainOnslaught") },
	["gain onslaught for 3 seconds when hit"] = { flag("Condition:CanGainOnslaught") },
	["you gain onslaught for 6 seconds when hit"] = { flag("Condition:CanGainOnslaught") },
	["companions in your presence have onslaught while you are shapeshifted"] = { mod("MinionModifier", "LIST", { mod = flag("Condition:Onslaught") }, { type = "Condition", var = "Shapeshifted" }) },
	["companions gain onslaught for 4 seconds on hitting your marked targets"] = { mod("MinionModifier", "LIST", { mod = flag("Condition:Onslaught") }) },
	["minions in your presence have onslaught while you are on low runic ward"] = { mod("MinionModifier", "LIST", { mod = flag("Condition:Onslaught") }) },
	["your totems grant onslaught to allies in their presence if they have been summoned for 4 seconds"] = { flag("Condition:CanGainOnslaught") },
	["gain arcane surge when a minion dies"] = { flag("Condition:CanGainArcaneSurge") },
	["gain arcane surge when you use a mana flask"] = { flag("Condition:CanGainArcaneSurge") },
	["gain unholy might for 10 seconds when your minions revive"] = { flag("Condition:CanGainUnholyMight") },
	["your minions gain unholy might for 10 seconds when they revive"] = { mod("MinionModifier", "LIST", { mod = flag("Condition:UnholyMight") }) },
	["culling strike against beasts while your companion is in your presence"] = { flag("CullingStrike", { type = "ActorCondition", actor = "enemy", var = "Beast" }) },
	["culling strike against unique enemies"] = { flag("CullingStrike", { type = "ActorCondition", actor = "enemy", var = "Unique" }) },
	["brinerot arc chains an additional time"] = { mod("ChainCountMax", "BASE", 1, { type = "SkillName", skillName = "Brinerot Arc" }) },
	["projectile attacks chain an additional time"] = { mod("ChainCountMax", "BASE", 1, nil, bor(ModFlag.Attack, ModFlag.Projectile)) },
	["projectiles from spells fork"] = { flag("Fork", nil, ModFlag.Spell) },
	["rain skills fire an additional projectile"] = { mod("ProjectileCount", "BASE", 1, { type = "SkillType", skillType = SkillType.Rain }) },
	["projectiles pierce all ignited enemies"] = { flag("PierceAllTargets", { type = "ActorCondition", actor = "enemy", var = "Ignited" }) },
	["your hits are crushing blows"] = { flag("CrushingBlows") },
	["decimating strike"] = { flag("DecimatingStrike") },
	["increases and reductions to mana regeneration rate also apply to amount of mana recovered by flasks"] = { flag("ManaRegenAppliesToFlaskManaRecovery") },
	["increases and reductions to projectile speed also apply to projectile damage"] = { flag("ProjectileSpeedAppliesToProjectileDamage") },
	["increases and reductions to movement speed also apply to energy shield recharge rate"] = { flag("MovementSpeedAppliesToEnergyShieldRecharge") },
	["increases and reductions to light radius also apply to ignite magnitude"] = { flag("LightRadiusAppliesToIgniteMagnitude") },
	["increases and reductions to magnitude of bleeding also apply to blood ground damage over time"] = { flag("BleedMagnitudeAppliesToBloodGround") },
	["modifiers which add a percentage of maximum energy shield to your stun or ailment threshold add a percentage of maximum mana to your stun or ailment threshold instead"] = { flag("ManaToStunAilmentThresholdInsteadOfES") },
	["attribute passive skills can instead grant 5% increased armour, evasion and energy shield"] = { flag("AttributePassivesCanGrantDefences") },
	["hit damage is taken from mana before life if your current mana is higher than your current life"] = { mod("DamageTakenFromManaBeforeLife", "BASE", 100, { type = "Condition", var = "ManaHigherThanLife" }) },
	["damaging ailments cannot be inflicted on you while you already have one"] = { flag("SingleDamagingAilmentLimit") },
	["deflected hits cannot inflict bleeding on you"] = { flag("DeflectedHitsCannotBleed") },
	["deflected hits cannot inflict maim on you"] = { flag("DeflectedHitsCannotMaim") },
	["deflect hits you take if you haven't deflected recently"] = { flag("GuaranteedDeflectIfNotRecently") },
	["deflect all hits while in stealth"] = { flag("DeflectAllInStealth") },
	["deflected hits do not break stealth"] = { flag("DeflectedHitsKeepStealth") },
	["deflecting grants a frenzy charge if you haven't deflected recently"] = { flag("Condition:CanGainFrenzyCharge") },
	["deflect all hits you take while you have endurance charges"] = { flag("DeflectAllWithEnduranceCharges") },
	["chance to deflect hits is lucky if stealth has broken recently"] = { flag("LuckyDeflectOnStealthBreak") },
	["life leech can overflow maximum life"] = { flag("LifeLeechCanOverflow") },
	["life recovery from flasks can overflow maximum life"] = { flag("LifeFlaskCanOverflow") },
	["life regeneration can overflow maximum life"] = { flag("LifeRegenCanOverflow") },
	["mana recovery from flasks can overflow maximum mana during effect"] = { flag("ManaFlaskCanOverflow") },
	["runic ward recovery can overflow maximum runic ward"] = { flag("WardCanOverflow") },
	["damage over time bypasses your energy shield"] = { flag("DotBypassesEnergyShield") },
	["damage over time cannot bypass your energy shield"] = { flag("DotCannotBypassEnergyShield") },
	["damage cannot bypass energy shield"] = { flag("DamageCannotBypassEnergyShield") },
	["inflicts bleeding on hit"] = { mod("BleedChance", "BASE", 100) },
	["ambushing hits with this weapon inflict bleeding"] = { mod("BleedChance", "BASE", 100, { type = "Condition", var = "Ambushing" }) },
	["ambushing hits inflict poison"] = { mod("PoisonChance", "BASE", 100, { type = "Condition", var = "Ambushing" }) },
	["knocks back enemies on hit"] = { mod("EnemyKnockbackChance", "BASE", 100) },
	["hits treat frozen enemy monster elemental resistance values as inverted"] = { mod("HitsInvertEleResChance", "CHANCE", 1, { type = "ActorCondition", actor = "enemy", var = "Frozen" }) },
	["maximum base critical hit chance for spells is 15%"] = { mod("SpellCritChanceBaseMax", "OVERRIDE", 15) },
	["critical hit chance is lucky against parried enemies"] = { flag("CritChanceLucky", { type = "ActorCondition", actor = "enemy", var = "Parried" }) },
	["damage of ambushing hits with this weapon is lucky"] = { flag("LuckyHits", { type = "Condition", var = "Ambushing" }) },
	["thorns damage is lucky against targets with fully broken armour"] = { flag("ThornsDamageLucky", { type = "ActorCondition", actor = "enemy", var = "ArmourFullyBroken" }) },
	["enemies which are on full life cannot evade your hits"] = { flag("CannotBeEvaded", { type = "ActorCondition", actor = "enemy", var = "FullLife" }) },
	["enemies you heavy stun are permanently crushed"] = { mod("EnemyModifier", "LIST", { mod = flag("Condition:Crushed") }) },
	["enemies you hinder are dazed"] = { mod("EnemyModifier", "LIST", { mod = flag("Condition:Dazed") }) },
	["hits daze enemies that are on full life"] = { mod("EnemyModifier", "LIST", { mod = flag("Condition:Dazed", { type = "Condition", var = "FullLife" }) }) },
	["no movement speed penalty from blocking skills"] = { flag("NoMoveSpeedPenaltyWhileBlocking") },
	["fire resistance is unaffected by area penalties"] = { flag("FireResistUnaffectedByAreaPenalties") },
	["cold resistance is unaffected by area penalties"] = { flag("ColdResistUnaffectedByAreaPenalties") },
	["lightning resistance is unaffected by area penalties"] = { flag("LightningResistUnaffectedByAreaPenalties") },
	["your armour cannot be broken"] = { flag("ArmourCannotBeBroken") },
	["energy generation is doubled"] = { mod("MetaEnergyGain", "MORE", 100) },
	["other modifiers to movement speed except for sprinting do not apply"] = { flag("FixedMovementSpeedExceptSprinting") },
	["your speed is unaffected by slows while sprinting"] = { flag("UnaffectedBySlowsWhileSprinting") },
	["enemies cannot leech life from you while you have a totem"] = { flag("EnemiesCannotLeechWhileHasTotem") },
	["gain arcane surge when you shapeshift to human form after being shapeshifted for at least 8 seconds"] = { flag("Condition:CanGainArcaneSurge") },
	["gloves you equip have their base type transformed to fists of stone while equipped, and their explicit modifiers are transformed into more powerful related modifiers"] = { flag("FistsOfStoneGloves") },
	["ignites you inflict spread to other enemies that stay within 1.5 metres for 0.5 seconds"] = { flag("IgniteSpreads") },
	["ignites inflicted with this weapon spread to other enemies that stay within 2 metres for 0.5 seconds"] = { flag("IgniteSpreads") },
	["your melee totems can be overgrown nskills used by overgrown totems have:"] = { flag("MeleeTotemsCanBeOvergrown") },
	["your melee totems can be overgrown skills used by overgrown totems have:"] = { flag("MeleeTotemsCanBeOvergrown") },
	["can attack as though using a quarterstaff while both of your hand slots are empty"] = { flag("UnarmedAsQuarterstaff") },
	["base unarmed physical damage replaced with damage based on their skill level"] = { flag("UnarmedBaseDamageFromSkillLevel") },
	["unarmed attacks that would use an equipped quarterstaff's damage have:"] = { flag("UnarmedQuarterstaffHeader") },
	["storm and plant spells:"] = { flag("StormAndPlantSpellsHeader") },
	["cost 50% less"] = { mod("ManaCost", "MORE", -50) },
	["have 75% less duration"] = { mod("Duration", "MORE", -75) },
	["that much life over 4 seconds"] = {},

	-- Passive tree structural / flavor / PoE 2 mechanics
	["select a warband to reveal new passive skills"] = { flag("WarbandSelection") },
	["select a skill learned from your time with a warband"] = { flag("WarbandSkillSelection") },
	["select a clever trick learned in your youth"] = { flag("CleverTrickSelection") },
	["select 1 free weapon mastery for each weapon set"] = { flag("FreeWeaponMastery") },
	["choose a culture from which to learn and unlock passive benefits"] = { flag("CultureSelection") },
	["enables a set of passives associated with the selected skill"] = { flag("SkillAssociatedPassives") },
	["sinister jewel socket"] = { flag("SinisterJewelSocket") },
	["unlocks: soul contracts"] = { flag("UnlocksSoulContracts") },
	["you discovered maligaro's workshop and stole the black venom, granting:"] = { flag("MaligarosWorkshop") },
	["you infiltrated the forges of kalguur, and returned with the secrets of runeforging:"] = { flag("ForgesOfKalguur") },
	["you secretly entered the lord's labyrinth, taking its defences for your own:"] = { flag("LordsLabyrinth") },
	["traps triggered by breaking stealth grant bonuses to the skills they trigger based on order triggered:"] = { flag("StealthTrapOrderBonuses") },
	["traps triggered by breaking stealth gain bonuses based on order triggered:"] = { flag("StealthTrapOrderBonuses") },
	["traps triggered by breaking stealth grant bonuses based on order triggered:"] = { flag("StealthTrapOrderBonuses") },
	["mark skills have +1 to limit"] = { mod("EnemyMarkLimit", "BASE", 1) },
	["your melee totems can be overgrown"] = { flag("MeleeTotemsCanBeOvergrown") },
	["skills used by overgrown totems have:"] = { flag("OvergrownTotemSkillsHeader") },
	["adapt to the highest elemental damage type of each hit you take"] = { flag("AdaptToHighestElementalHit") },
	["adaptations have a duration of 5 seconds"] = { mod("AdaptationDuration", "BASE", 5) },
	["double adaptation effect"] = { mod("AdaptationEffect", "MORE", 100) },
	["attack hits aggravate any bleeding on targets which is older than 4 seconds"] = { flag("AggravateOldBleedOnAttack") },
	["attack hits aggravate any bleeding on targets which is older than 3 seconds"] = { flag("AggravateOldBleedOnAttack") },
	["bear spirit gains embrace of the wild"] = { flag("BearSpiritEmbraceOfTheWild") },
	["blind enemies 3 metres in front of you every 0.25 seconds while blocking"] = { flag("BlindInFrontWhileBlocking") },
	["blind you inflict with hits against enemies is also applied to you"] = { flag("BlindReflectedToSelf") },
	["break enemy concentration on hit equal to 100% of damage dealt"] = { flag("BreakEnemyConcentration") },
	["enemies have maximum concentration equal to 30% of their maximum life"] = { flag("EnemyConcentrationEnabled") },
	["enemies regain 10% of concentration every second if they haven't lost concentration in the past 5 seconds"] = { flag("EnemyConcentrationRegen") },
	["can have up to one unique tamed beast summoned"] = { flag("UniqueTamedBeastLimit") },
	["tame beast can capture unique beasts"] = { flag("TameUniqueBeasts") },
	["unique tamed beasts are possessed by random azmeri spirits, changing every 20 seconds"] = { flag("UniqueTamedBeastAzmeriPossessed") },
	["can instead consume 20% of maximum mana to trigger charms with insufficient charges"] = { flag("SpendManaForCharms") },
	["can only use a normal body armour"] = { flag("OnlyNormalBodyArmour") },
	["cannot inflict non-necrotic poison on targets already inflicted with non-necrotic poison"] = { flag("SingleNonNecroticPoison") },
	["non-necrotic poison you inflict has 50% chance to be re-inflicted as necrotic poison after expiring, with an unscalable duration of 16 seconds"] = { flag("NecroticPoisonReinflict") },
	["central projectile of owl feather-empowered skills leaves a trail of soaring ground"] = { flag("OwlFeatherSoaringGround") },
	["chance is doubled against undead and demons"] = { flag("DoubledChanceVsUndeadDemons") },
	["chosen skill has 100% increased runic ward cost efficiency and no reservation"] = { flag("ChosenSkillRunicWardEfficiency") },
	["collect all remnants in your presence when stealth breaks"] = { flag("CollectRemnantsOnStealthBreak") },
	["conduit of the stormy seas also triggers brinerot arc when you use a strike within its radius"] = { flag("ConduitTriggersBrinerotArc") },
	["conduit of the stormy seas creates two conduits"] = { flag("ConduitCreatesTwo") },
	["consume all rage when shapeshifting to human form to recover 1% of maximum life per rage consumed"] = { flag("ConsumeRageOnHumanShapeshift") },
	["consuming redblade-forged causes a forged mirage to echo the strike"] = { flag("RedbladeForgedMirageEcho") },
	["molten eruptions grant redblade-forged on hit"] = { flag("MoltenEruptionsRedbladeForged") },
	["create 3 tempests with 40% less durability"] = { flag("CreateThreeTempests") },
	["tempests destroyed by projectiles trigger icy slam under enemies within their radius"] = { flag("TempestTriggerIcySlam") },
	["tempests no longer copy projectiles"] = { flag("TempestNoCopyProjectiles") },
	["darkness remnants you create also grant 5 shadowcloak"] = { flag("DarknessRemnantsGrantShadowcloak") },
	["dodging can expend up to 2 owl feathers, granting primal bounty 100% more empowerment effect per additional feather expended"] = { flag("DodgeExpendsTwoOwlFeathers") },
	["dodging can expend up to 2 owl feathers, granting primal bounty 100% more"] = { flag("DodgeExpendsTwoOwlFeathers") },
	["empowerment effect per additional feather expended"] = { flag("OwlFeatherEmpowermentLine") },
	["expend an owl feather when you dodge to trigger primal bounty"] = { flag("OwlFeatherPrimalBounty") },
	["gain a primal owl feather every 4 seconds, up to a maximum of 3"] = { flag("GainPrimalOwlFeather") },
	["gain owl feathers 50% faster"] = { mod("OwlFeatherGainSpeed", "INC", 50) },
	["electrocute you inflict with hazards can be consumed an additional time"] = { mod("HazardExtraElectrocuteConsume", "BASE", 1) },
	["freeze you inflict with hazards can be consumed an additional time"] = { mod("HazardExtraFreezeConsume", "BASE", 1) },
	["enemies killed by your melee totems have a 10% chance to explode, dealing 25% of their maximum life as fire damage"] = { mod("ExplodeChance", "BASE", 10) },
	["enemies you kill on blood ground have a 10% chance to explode, dealing a tenth of their maximum life as physical damage"] = { mod("ExplodeChance", "BASE", 10) },
	["enemies within 2 metres of your shades are haunted"] = { flag("EnemiesNearShadesHaunted") },
	["enemies you kill inflict 20% of their decay on another enemy within 3 metres"] = { flag("DecaySpreadOnKill") },
	["every 3 seconds, consume a corpse in your presence to gain 1 defiler"] = { flag("GainDefilerFromCorpse") },
	["lose 1 defiler when you take physical damage from a hit"] = { flag("LoseDefilerOnPhysHit") },
	["every third slam skill that doesn't create fissures which you use yourself causes 3 additional aftershocks ahead and to each side of the initial area"] = { flag("ThirdSlamThreeAftershocks") },
	["expend all vivid wisps to trigger vivid stampede when you attack"] = { flag("VividWispStampede") },
	["gain a vivid wisp for every 10 metres you move, up to a maximum of 3"] = { flag("GainVividWispOnMove") },
	["gain a vivid wisp when vivid stampede ends"] = { flag("GainVividWispOnStampedeEnd") },
	["vivid stags leap towards enemies"] = { flag("VividStagsLeap") },
	["exposure you inflict does not expire on enemies affected by an elemental ailment"] = { flag("ExposureDoesNotExpire") },
	["final echo of cascadable spells also cascades to either side of the targeted area along a random axis"] = { flag("FinalEchoSideCascade") },
	["final strikes can be performed twice in succession"] = { flag("DoubleFinalStrike") },
	["fissures created by empowered attacks create jagged ground with a radius of 2 metres at the end of the fissures"] = { flag("EmpoweredFissureJaggedGround") },
	["gain 1 killstreak per power of slain enemies"] = { flag("GainKillstreakOnKill") },
	["gain 1 reaper's touch per power of slain rare or unique enemies"] = { flag("GainReapersTouchOnKill") },
	["gain 1 satiated each second while standing on blood ground"] = { flag("GainSatiatedOnBloodGround") },
	["gain champion of sarn for 8 seconds when you enter a sand stance"] = { flag("ChampionOfSarn") },
	["gain champion of theopolis for 8 seconds when you enter a blood stance"] = { flag("ChampionOfTheopolis") },
	["when you have both champion of sarn and champion of theopolis become a master of the arena for 20 seconds instead"] = { flag("MasterOfTheArena") },
	["gain combo from all attack hits"] = { flag("ComboFromAllAttackHits") },
	["when you gain combo, gain an additional combo"] = { mod("AdditionalCombo", "BASE", 1) },
	["skills can build and retain combo regardless of weapon set"] = { flag("RetainComboAcrossWeaponSets") },
	["gain endurance charges instead of power charges"] = { flag("GainEnduranceInsteadOfPower") },
	["gain frenzy charges instead of endurance charges"] = { flag("GainFrenzyInsteadOfEndurance") },
	["gain power charges instead of frenzy charges"] = { flag("GainPowerInsteadOfFrenzy") },
	["gain a power charge when you consume an elemental infusion"] = { flag("Condition:CanGainPowerCharge") },
	["gain an endurance charge when you heavy stun a rare or unique enemy"] = { flag("Condition:CanGainEnduranceCharge") },
	["gain a stack of jade every second"] = { flag("GainJadeEverySecond") },
	["grants sands of time"] = { flag("SandsOfTime") },
	["grants thaumaturgical dynamism"] = { flag("ThaumaturgicalDynamism") },
	["grenade skills require consuming 10 mana flask charges"] = { flag("GrenadesConsumeManaFlaskCharges") },
	["hits from your sand disks inflict 1 wind blade"] = { flag("SandDisksInflictWindBlade") },
	["hits taken while sprinting only cause 35% heavy stun buildup"] = { flag("ReducedHeavyStunWhileSprinting") },
	["movement speed bonus from sprinting is halved"] = { flag("SprintSpeedBonusHalved") },
	["if you would gain a charge, allies in your presence gain that charge instead"] = { flag("ShareChargesInsteadOfSelf") },
	["if you would gain a frenzy charge, allies in your presence gain that charge instead"] = { flag("ShareChargesInsteadOfSelf") },
	["if you would gain a power charge, allies in your presence gain that charge instead"] = { flag("ShareChargesInsteadOfSelf") },
	["if you would gain an endurance charge, allies in your presence gain that charge instead"] = { flag("ShareChargesInsteadOfSelf") },
	["if you would lose energy shield or life from taking damage, reserve that much nightguard instead if able"] = { flag("NightguardDamageReservation") },
	["nightguard reservation lasts for 5 seconds"] = { mod("NightguardDuration", "BASE", 5) },
	["ignites you cause are reflected back to you"] = { flag("IgniteReflectedToSelf") },
	["poison you inflict is reflected to you"] = { flag("PoisonReflectedToSelf") },
	["curses you inflict are reflected back to you"] = { flag("CurseReflectedToSelf") },
	["invocation skills cannot gain energy while triggering spells"] = { flag("InvocationNoEnergyWhileTriggering") },
	["invocation skills instead trigger spells every 2 seconds"] = { flag("InvocationAutoTrigger") },
	["leeching life from your hits causes your companion to also leech the same amount of life"] = { flag("CompanionSharesLifeLeech") },
	["leeching life from your hits causes allies in your presence to also leech the same amount of life"] = { flag("AlliesShareLifeLeech") },
	["leeching life from your hits causes allies in your presence to"] = { flag("AlliesShareLifeLeech") },
	["life flask effects do not queue"] = { flag("LifeFlaskEffectsDoNotQueue") },
	["life flasks also recover mana"] = { flag("LifeFlasksAlsoRecoverMana") },
	["mana flasks also recover life"] = { flag("ManaFlasksAlsoRecoverLife") },
	["life recovery from your flasks also applies to your companions"] = { flag("LifeFlaskAppliesToCompanions") },
	["your companions use your life flasks when reaching low life"] = { flag("CompanionsUseLifeFlaskOnLowLife") },
	["your life flask also applies to your minions"] = { flag("LifeFlaskAppliesToMinions") },
	["mana flask effects are not removed when unreserved mana is filled if used while on low mana"] = { flag("LowManaFlaskPersists") },
	["effect is not removed when unreserved life is filled"] = { flag("LifeFlaskPersistsAtFullLife") },
	["lose a mountain's teaching when you are hit, or when you use or sustain an attack that benefits from mountain's teachings"] = { flag("MountainsTeachingLoss") },
	["no charge requirement for placing totems"] = { flag("TotemsNoChargeRequirement") },
	["non-persistent area fire skills are detonators"] = { flag("AreaFireSkillsAreDetonators") },
	["offerings cannot be damaged if they have been created recently"] = { flag("OfferingsUndamagableRecently") },
	["overgrow allied plants in your presence when you use a flask"] = { flag("OvergrowPlantsOnFlask") },
	["pinned enemies cannot perform actions"] = { flag("PinnedEnemiesCannotAct") },
	["raise shield inflicts parried on hit"] = { flag("RaiseShieldInflictsParried") },
	["remove ignite when you warcry"] = { flag("RemoveIgniteOnWarcry") },
	["remove all damaging ailments on you when you place a banner"] = { flag("RemoveDamagingAilmentsOnBanner") },
	["remove a damaging ailment when you use a command skill"] = { flag("RemoveDamagingAilmentOnCommand") },
	["reveal weaknesses against rare and unique enemies"] = { flag("RevealWeaknesses") },
	["sacrificing energy shield does not interrupt recharge"] = { flag("ESSacrificeDoesNotInterruptRecharge") },
	["shocking hits have a 50% chance to also shock enemies in a 1.5 metre radius"] = { flag("ShockProliferation") },
	["targets you electrocute are shocked"] = { flag("ElectrocutedTargetsAreShocked") },
	["the next attack you use within 4 seconds after heavy stunning a rare or unique enemy is ancestrally boosted"] = { flag("AncestralBoostAfterHeavyStun") },
	["the next fire spell you cast yourself after using a warcry is ancestrally boosted"] = { flag("AncestralBoostFireSpellAfterWarcry") },
	["totems die 6 seconds after their life is reduced to 0"] = { flag("TotemsDelayedDeath") },
	["totems only use skills when you fire an attack projectile"] = { flag("TotemsFireOnYourProjectile") },
	["totems' action speed cannot be modified to below base value"] = { flag("TotemActionSpeedFloor") },
	["trigger dart traps when one of your hazards detonate"] = { flag("TriggerDartTrapsOnHazard") },
	["unique bosses drop prospero's coins when slain"] = { flag("BossesDropProsperosCoins") },
	["warcries do not expend their cooldown when used"] = { flag("WarcriesNoCooldown") },
	["when you become honourbound, gain a random non-damaging shrine buff for 20 seconds"] = { flag("HonourboundShrineBuff") },
	["when you create a shade consume all your power charges to create an additional shade per power charge consumed"] = { flag("ConsumePowerChargesForShades") },
	["you and your keeper of the flame melee hits grant the other flame training"] = { flag("KeeperOfTheFlameTraining") },
	["you can have two companions of different types"] = { mod("MaxCompanions", "MAX", 2) },
	["you can have any number of companions of different types"] = { flag("UnlimitedCompanionTypes") },
	["you have stolen sight while a blinded enemy is in your presence"] = { flag("StolenSight") },
	["your blood ground applies blood fever on enemies, causing them to gain 2% of their maximum life as corrupted blood per second"] = { flag("BloodGroundBloodFever") },
	["your molten fissures aftershock every 4 seconds"] = { flag("MoltenFissuresAutoAftershock") },
	["your warcries cause your molten fissures to aftershock"] = { flag("WarcriesAftershockMoltenFissures") },
	["your shades are spectral"] = { flag("SpectralShades") },
	["your strikes are vampirically boosted once every 6 seconds"] = { flag("VampiricBoostStrikes") },
	["your next strike skill is vampirically boosted after using a life flask"] = { flag("VampiricBoostAfterLifeFlask") },
	["your strikes are holyflame boosted once every 8 seconds"] = { flag("HolyflameBoostStrikes") },
	["your totems apply ravenous on hit for 8 seconds"] = { flag("TotemsApplyRavenous") },
	["your totems cannot die if they have been summoned recently"] = { flag("TotemsCannotDieRecently") },

	-- Uniques, Runes, Bases, Desecrated, Bloodmarked, Prospero's Coin exact mechanics
	["your other modifiers to rarity of items found do not apply"] = { flag("OtherRarityDoesNotApply") },
	["you cannot increase the rarity of items found"] = { flag("CannotIncreaseRarity") },
	["feral"] = { flag("Feral") },
	["bejewelled"] = { flag("Bejewelled") },
	["aimed shot"] = { flag("AimedShot") },
	["unblockable"] = { flag("Unblockable") },
	["packleader"] = { flag("Packleader") },
	["runic influx"] = { flag("RunicInflux") },
	["divine flight"] = { flag("DivineFlight") },
	["wayfarer"] = { flag("Wayfarer") },
	["extra blood"] = { flag("ExtraBlood") },
	["karui stone hook"] = { flag("KaruiStoneHook") },
	["rhoa feather lure"] = { flag("RhoaFeatherLure") },
	["bears the mark of the abyssal lord"] = { flag("MarkOfTheAbyssalLord") },
	["all damage taken from hits while bleeding contributes to magnitude of chill on you"] = { flag("AllDamageTakenCanChillWhileBleeding") },
	["all damage taken from hits contributes to magnitude of chill inflicted on you"] = { flag("AllDamageTakenCanChill") },
	["bleeding enemies you kill with hits shatter"] = { flag("BleedingEnemiesShatter") },
	["fully armour broken enemies you kill with hits shatter"] = { flag("BrokenArmourEnemiesShatter") },
	["enemies killed by your hits are destroyed"] = { flag("EnemiesKilledDestroyed") },
	["curses you inflict spread to enemies within 3 metres when cursed enemy dies"] = { flag("CurseSpreadOnDeath") },
	["remove all explosive rhythm on reaching 10 to gain explosive fervour for 10 seconds"] = { flag("ExplosiveFervour") },
	["withered does not expire on enemies ignited by you"] = { flag("WitheredDoesNotExpireOnIgnited") },
	["withered you inflict also increases fire hit damage taken"] = { flag("WitheredIncreasesFireHitDamageTaken") },
	["withered you inflict has infinite duration"] = { flag("WitheredInfiniteDuration") },
	["you take fire damage instead of physical damage from bleeding"] = { flag("BleedDealsFireToSelf") },
	["abyssal wasting you inflict also gives targets 10% chance to explode on death, dealing a tenth of their life as physical damage"] = { flag("AbyssalWastingExplode") },
	["abyssal wasting you inflict has infinite duration"] = { flag("AbyssalWastingInfiniteDuration") },
	["after spending 200 mana your next plant skill will be overgrown"] = { flag("OvergrowPlantAfter200Mana") },
	["aggravate bleeding on enemies when they enter your presence"] = { flag("AggravateBleedInPresence") },
	["aggravate bleeding on targets you critically hit with attacks"] = { flag("AggravateBleedOnAttackCrit") },
	["aggravate bleeding on targets you freeze"] = { flag("AggravateBleedOnFreeze") },
	["aggravating any bleeding with this weapon also aggravates all ignites on the target"] = { flag("AggravateBleedAlsoAggravatesIgnite") },
	["all hits count as consuming the parried debuff while in your main hand"] = { flag("MainHandConsumesParried") },
	["hits do not remove the parried debuff while in your main hand"] = { flag("MainHandKeepsParried") },
	["engage applies parried on hit while in off-hand"] = { flag("OffHandEngageAppliesParried") },
	["allies in your presence have block chance equal to yours"] = { flag("AlliesShareBlockChance") },
	["allies in your presence share charges with you"] = { flag("AlliesShareCharges") },
	["share charges with allies in your presence"] = { flag("ShareChargesWithAllies") },
	["arrows return if they have pierced a target which had fully broken armour"] = { flag("ArrowsReturnAfterBrokenArmourPierce") },
	["attack hits inflict spectral fire for 8 seconds"] = { flag("AttackHitsInflictSpectralFire") },
	["banners always have maximum valour"] = { flag("BannersAlwaysMaxValour") },
	["bells you create are immune to elemental ailments"] = { flag("BellsImmuneToElementalAilments") },
	["benefits granted by archmage also apply to attacks"] = { flag("ArchmageAppliesToAttacks") },
	["benefits granted by mana tempest also apply to attacks"] = { flag("ManaTempestAppliesToAttacks") },
	["bow attacks that sacrifice a minion are pinning"] = { flag("SacrificeBowAttacksPin") },
	["break your armour equal to 1% of physical damage you deal with hits"] = { flag("SelfArmourBreakOnPhysHit") },
	["cannot be used manually"] = { flag("CannotBeUsedManually") },
	["cannot use life flasks"] = { flag("CannotUseLifeFlasks") },
	["flasks do not recover life"] = { flag("FlasksDoNotRecoverLife") },
	["consume 1 crushing pressure to trigger mountain's wake every 0.2 seconds while moving"] = { flag("CrushingPressureTrigger") },
	["consume a corpse in your presence every 3 seconds"] = { flag("AutoConsumeCorpse") },
	["consume all power charges every 8 seconds to cause mana flasks to gain 20 flask charges per power charge consumed"] = { flag("PowerChargesToManaFlaskCharges") },
	["convert 100% of maximum energy shield to maximum divinity"] = { flag("ESConvertToDivinity") },
	["create a fragment of divinity in your presence every 4 seconds"] = { flag("CreateFragmentOfDivinity") },
	["creates ignited ground for 4 seconds when used, igniting enemies as though dealing fire damage equal to 500% of your maximum life"] = { flag("FlaskCreatesIgnitedGround") },
	["damage blocked is recouped as mana"] = { mod("BlockedDamageRecoupAsMana", "BASE", 100) },
	["damaging attacks which do not already consume endurance charges consume an endurance charges if able to critically hit"] = { flag("EnduranceChargeGuaranteedCrit") },
	["damaging attacks which do not already consume endurance charges consume an endurance charges if able to gain 150% of damage as chaos damage"] = { mod("DamageGainAsChaos", "BASE", 150, nil, ModFlag.Attack, 0, { type = "Condition", var = "ConsumedEnduranceCharge" }) },
	["deal physical damage equal to 5% of target's corrupted blood when inflicting parried"] = { flag("ParryCorruptedBloodBurst") },
	["deal your thorns damage to enemies you stun with melee attacks"] = { flag("ThornsOnMeleeStun") },
	["deals 25% of current mana as chaos damage to you when effect ends"] = { flag("FlaskEndsChaosSelfDamage") },
	["desecration makes this item unstable"] = { flag("UnstableDesecration") },
	["dodge roll avoids all hits"] = { flag("DodgeRollAvoidsAllHits") },
	["dodge roll passes through enemies"] = { flag("DodgeRollPhasing") },
	["drop ignited ground while moving, which lasts 8 seconds and ignites as though dealing fire damage equal to 10% of your maximum life"] = { flag("DropIgnitedGroundWhileMoving") },
	["drop shocked ground while moving, lasting 8 seconds"] = { flag("DropShockedGroundWhileMoving") },
	["each arrow fired is a crescendo, splinter, reversing, diamond, covetous, or blunt arrow"] = { flag("RandomSpecialArrows") },
	["eat a soul when you hit an enemy with an open weakness"] = { flag("EatSoulOnOpenWeakness") },
	["enemies pinned by you are pacified"] = { flag("PinnedEnemiesPacified") },
	["enemies are culled on block"] = { flag("CullOnBlock") },
	["enemies in your presence gain 10% of their physical damage as extra fire damage"] = { flag("EnemiesGainExtraFireInPresence") },
	["enemies in your presence count as having double power"] = { flag("EnemiesDoublePowerInPresence") },
	["enemies in your presence have double power"] = { flag("EnemiesDoublePowerInPresence") },
	["enemies in your presence gain 1 gruelling madness each second"] = { flag("EnemiesGainGruellingMadness") },
	["enemies in your presence have additional power equal to their gruelling madness"] = { flag("GruellingMadnessAddsPower") },
	["enemies in your presence killed by anyone count as being killed by you instead"] = { flag("GravebindPresenceKills") },
	["energy shield recharge is not interrupted by damage if recharge began recently"] = { flag("ESRechargeUninterruptibleRecently") },
	["energy shield recharge starts on use"] = { flag("ESRechargeStartsOnUse") },
	["energy shield recharge starts when you use a mana flask"] = { flag("ESRechargeStartsOnManaFlask") },
	["your energy shield recharge starts when your minions are revived by the timer"] = { flag("ESRechargeStartsOnMinionRevive") },
	["every 10 seconds, gain a random non-damaging shrine buff for 20 seconds"] = { flag("PeriodicShrineBuff") },
	["every 4 seconds, recover 4 life for every 0.5 life recovery per second from regeneration"] = { flag("PeriodicLifeRegenBurst") },
	["every second slam skill you use while shapeshifted is ancestrally boosted"] = { flag("ShapeshiftSlamAncestralBoost") },
	["every second strike skill you use while shapeshifted is ancestrally boosted"] = { flag("ShapeshiftStrikeAncestralBoost") },
	["excess life recovery from leech is applied to energy shield"] = { flag("ExcessLifeLeechToES") },
	["freezes targets with opening blows"] = { flag("OpeningBlowsFreeze") },
	["heavy stuns targets with opening blows"] = { flag("OpeningBlowsHeavyStun") },
	["gain 1 crushing pressure every 0.25 seconds while stationary, up to a maximum of 15"] = { flag("GainCrushingPressure") },
	["gain 1 daresso's dance whenever you consume a frenzy charge"] = { flag("GainDaressosDance") },
	["gain 1 druidic prowess for every 20 total rage spent"] = { flag("GainDruidicProwess") },
	["gain 2 druidic prowess when you heavy stun a rare or unique enemy"] = { flag("GainDruidicProwess") },
	["gain 1 entropic wasting every 1 seconds if you haven't perfectly timed a skill recently"] = { flag("GainEntropicWasting") },
	["gain 1 fear incarnate when you cull a target"] = { flag("GainFearIncarnate") },
	["gain 1 frenzy charge every 1 second while at maximum sacrificial flame"] = { flag("Condition:CanGainFrenzyCharge") },
	["gain 1 magic barrier when you inflict parried"] = { flag("GainMagicBarrier") },
	["gain 1 rage when you kill an enemy affected by abyssal wasting"] = { flag("Condition:CanGainRage") },
	["gain 1 reckoning when hit by an enemy"] = { flag("GainReckoning") },
	["gain 1 runefather's boast per power of targets affected by runefather's challenge you kill"] = { flag("GainRunefathersBoast") },
	["gain 1 runic binding on hit with spells, no more than once every 0.5 seconds"] = { flag("GainRunicBinding") },
	["gain 1 tailwind when you enter stealth"] = { flag("Condition:CanGainTailwind") },
	["gain 1 tailwind after expending a total of 10 combo"] = { flag("Condition:CanGainTailwind") },
	["gain tailwind on critical hit, no more than once per second"] = { flag("Condition:CanGainTailwind") },
	["gain 1 endurance charge on reaching low life, only once every 2 seconds"] = { flag("Condition:CanGainEnduranceCharge") },
	["gain a power charge every 3 seconds while sprinting"] = { flag("Condition:CanGainPowerCharge") },
	["gain a random charge on reaching maximum rage, no more than once every 6 seconds"] = { flag("Condition:CanGainFrenzyCharge"), flag("Condition:CanGainPowerCharge"), flag("Condition:CanGainEnduranceCharge") },
	["gain a random charge on reaching maximum rage, no more than once every 3 seconds"] = { flag("Condition:CanGainFrenzyCharge"), flag("Condition:CanGainPowerCharge"), flag("Condition:CanGainEnduranceCharge") },
	["gain an additional charge when you gain a charge"] = { mod("AdditionalChargeChance", "BASE", 100) },
	["gain deflection rating equal to 100% of missing armour"] = { flag("DeflectionFromMissingArmour") },
	["gain finality for 0.5 seconds per combo expended when using skills"] = { flag("GainFinality") },
	["gain fortified when you block a hit while your shield is raised"] = { flag("Condition:CanGainFortify") },
	["gain guard equal to current runic ward for 10 seconds when effect ends"] = { flag("GuardFromRunicWard") },
	["gain overencumbrance for 4 seconds when you dodge roll"] = { flag("GainOverencumbrance") },
	["gain redblade ferocity for 8 seconds when your warcry counts at least 20 power"] = { flag("GainRedbladeFerocity") },
	["gain sand-ingrained after inflicting a total of 50 wind blades"] = { flag("GainSandIngrained") },
	["gain sand-ingrained after using a skill from ready stance"] = { flag("GainSandIngrained") },
	["grants a frenzy charge on use"] = { flag("Condition:CanGainFrenzyCharge") },
	["grants up to your maximum rage on use"] = { flag("Condition:CanGainRage") },
	["hits that freeze targets always inflict bleeding"] = { flag("FreezingHitsInflictBleed") },
	["hits which inflict wind blades on unique targets inflict +1 wind blade"] = { flag("ExtraWindBladeOnUnique") },
	["hits with this weapon have 5% chance to trigger molten shower per 25 strength"] = { flag("TriggerMoltenShower") },
	["hits with this weapon do not count towards the number of hits bells take to destroy"] = { flag("BellNoHitDecay") },
	["inactive ammunition skills overload a bolt every second"] = { flag("OverloadInactiveBolts") },
	["incubating a new modifier on drop"] = { flag("IncubatingModifier") },
	["inflict cold exposure on igniting an enemy"] = { flag("ColdExposureOnIgnite") },
	["inflict fire exposure on shocking an enemy"] = { flag("FireExposureOnShock") },
	["inflict lightning exposure on critical hit"] = { flag("LightningExposureOnCrit") },
	["inflict elemental exposure to enemies 3 metres in front of you"] = { flag("ElementalExposureInFront") },
	["inflicts elemental exposure when this weapon fully breaks armour"] = { flag("ElementalExposureOnArmourBreak") },
	["attacks with this weapon have 10% chance to inflict exposure"] = { flag("ExposureOnHit") },
	["inflict corrupted blood equal to 200% of your maximum life when you block"] = { flag("CorruptedBloodOnBlock") },
	["inflicts runefather's challenge on enemies 6 metres in front of you when raised, no more than once every 2 seconds"] = { flag("RunefathersChallengeOnRaise") },
	["off-hand hits inflict runefather's challenge"] = { flag("OffHandRunefathersChallenge") },
	["inflicts a random curse on you when your totems die, ignoring curse limit"] = { flag("SelfCurseOnTotemDeath") },
	["insufficient mana doesn't prevent your sword skills"] = { flag("SwordSkillsIgnoreInsufficientMana") },
	["leeches 1% of maximum life when you cast a spell"] = { flag("LifeLeechOnSpellCast") },
	["life recovery other than flasks cannot recover life to above low life"] = { flag("OnlyFlasksAboveLowLife") },
	["life and mana flasks can be equipped in either slot"] = { flag("FlexibleFlaskSlots") },
	["lose 1 daresso's dance when you take damage from a hit"] = { flag("LoseDaressosDanceOnHit") },
	["lose 1 endurance charge when you take damage from a deflected hit"] = { flag("LoseEnduranceOnDeflect") },
	["lose 1% of maximum life per second while you have a soul"] = { mod("LifeDegenPercent", "BASE", 1, { type = "Condition", var = "HasSoul" }) },
	["lose 10% of your maximum mana when you block"] = { flag("LoseManaOnBlock") },
	["lose 5 life when you use a skill"] = { flag("LoseLifeOnSkillUse") },
	["lose all entropic wasting when you perfectly time a skill"] = { flag("LoseEntropicWastingOnPerfectTiming") },
	["lose all fragile regrowth when hit"] = { flag("LoseFragileRegrowthOnHit") },
	["maximum 10 fragile regrowth"] = { mod("MaxFragileRegrowth", "OVERRIDE", 10) },
	["lose all power charges on reaching maximum power charges"] = { flag("LosePowerChargesAtMax") },
	["lose all rage on reaching maximum rage"] = { flag("LoseRageAtMax") },
	["lose all rage when you use a warcry to empower 1 additional attack per 15 rage lost"] = { flag("WarcryConsumesRageForEmpowers") },
	["lose all runic bindings when you shapeshift to gain that much unbound potential"] = { flag("RunicBindingsToUnboundPotential") },
	["lose all tailwind when hit"] = { flag("LoseTailwindOnHit") },
	["losing life causes you to gain that much corrupted blood"] = { flag("LosingLifeGrantsCorruptedBlood") },
	["mana recovery other than regeneration cannot recover mana"] = { flag("OnlyRegenRecoversMana") },
	["minions cannot die while affected by a life flask"] = { flag("MinionsImmortalDuringLifeFlask") },
	["modifiers gained this way are lost after 30 seconds or when you next shapeshift"] = { flag("CopiedModifiersDuration") },
	["modifiers which make ignite deal damage faster also affect how quickly it spreads"] = { flag("IgniteFasterAffectsSpread") },
	["moving while bleeding doesn't cause you to take extra damage"] = { flag("NoExtraBleedDamageWhileMoving") },
	["non-unique life flasks apply their effects constantly"] = { flag("ConstantNonUniqueLifeFlasks") },
	["this flask cannot be used but applies its effect constantly"] = { flag("ConstantFlaskEffect") },
	["on killing a rare monster, a random linked minion gains its modifiers for 60 seconds"] = { flag("MinionHeadhunter") },
	["when you kill a rare monster, you gain its modifiers for 60 seconds"] = { flag("Headhunter") },
	["on-kill effects happen twice"] = { flag("OnKillEffectsTwice") },
	["parried enemies take more spell damage instead of more attack damage"] = { flag("ParriedIncreasesSpellDamage") },
	["parrying applies 10 stacks of critical weakness"] = { flag("ParryAppliesCriticalWeakness") },
	["pin enemies which are primed for pinning"] = { flag("PinPrimedEnemies") },
	["place up to your totem limit when placing a ballista totem"] = { flag("BallistaPlaceMaxTotems") },
	["poison inflicted with this weapon is necrotic"] = { flag("WeaponPoisonIsNecrotic") },
	["projectiles from dagger skills can chain from any number of bleeding targets"] = { flag("DaggerChainBleeding") },
	["raise zombie does not consume a corpse or power charge"] = { flag("FreeRaiseZombie") },
	["raised zombies are always empowered"] = { flag("ZombiesAlwaysEmpowered") },
	["raised zombies have infinite duration"] = { flag("ZombiesInfiniteDuration") },
	["recover all mana when used"] = { flag("RecoverAllManaOnUse") },
	["recover 1% of maximum life per maximum rage over 4 seconds when you warcry while at maximum rage"] = { flag("WarcryMaxRageLifeRecovery") },
	["recover energy shield equal to 2% of armour over 4 seconds when you block"] = { flag("BlockArmourToES") },
	["recovery from life flasks cannot be instant"] = { flag("LifeFlaskCannotBeInstant") },
	["recovery from your life flasks cannot be applied to anything other than you"] = { flag("LifeFlaskSelfOnly") },
	["regenerate 0.33 life per second per 10 corrupted blood removed by your hits recently"] = { flag("LifeRegenPerCorruptedBloodRemoved") },
	["remnants you create affect allies in your presence as well as you when collected"] = { flag("RemnantsAffectAllies") },
	["rolls only the minimum or maximum damage value for each damage type"] = { flag("ExtremalDamageRolls") },
	["rolls only the minimum or maximum damage value for physical damage"] = { flag("ExtremalPhysicalDamageRolls") },
	["sacrifice 300 life to not consume the last bolt when firing"] = { flag("SacrificeLifeForLastBolt") },
	["shade duration is infinite"] = { flag("ShadeInfiniteDuration") },
	["shades cannot be damaged by enemies while you have no equipped helmet"] = { flag("ShadesImmortalWithoutHelmet") },
	["shocks you when you reach maximum power charges"] = { flag("SelfShockAtMaxPowerCharges") },
	["skills cost divinity instead of mana or life"] = { flag("SkillsCostDivinity") },
	["skills have 33% chance to not expend their cooldowns when used"] = { mod("CooldownNotExpendedChance", "BASE", 33) },
	["skills which leap into the air trigger thunderous impact when you land"] = { flag("LeapTriggersThunderousImpact") },
	["skills which leap into the air grant agility when you land"] = { flag("LeapGrantsAgility") },
	["spear skills inflict a bloodstone lance on hit, up to a maximum of 30 on each target"] = { flag("SpearBloodstoneLance") },
	["spells fire projectiles in a circle"] = { flag("SpellNovaProjectiles") },
	["strike skills which create bells are ancestrally boosted"] = { flag("BellStrikesAncestrallyBoosted") },
	["strikes are ancestrally boosted, no more than once every 6 seconds"] = { flag("PeriodicAncestralBoostStrikes") },
	["surprise enemies in your presence when you break stealth"] = { flag("SurpriseOnStealthBreak") },
	["take 100 chaos damage per second per entropic wasting while not on low life"] = { flag("EntropicWastingChaosDegen") },
	["take physical damage equal to 20% of your maximum life plus maximum energy shield when you raise a zombie"] = { flag("RaiseZombieSelfDamage") },
	["take physical damage equal to 8% of your maximum life when you use an attack"] = { flag("AttackSelfPhysDamage") },
	["targets affected by abyssal wasting in your presence have double power"] = { flag("AbyssalWastingDoublePower") },
	["the bodach haunts your presence"] = { flag("BodachHauntsPresence") },
	["thorns can retaliate against all hits"] = { flag("ThornsRetaliatesAllHits") },
	["undead minions cannot be killed"] = { flag("UndeadMinionsImmortal") },
	["use a random charm when you deflect a hit"] = { flag("RandomCharmOnDeflect") },
	["used when you release a skill with perfect timing"] = { flag("CharmTrigger") },
	["when corrupted blood reaches half your maximum life, remove it to gain petrified blood"] = { flag("CorruptedBloodToPetrifiedBlood") },
	["when you consume a charge trigger chaotic surge to gain 2 chaos surges"] = { flag("TriggerChaoticSurge") },
	["when you cast a spell, set a mana flask with greater than 50% of maximum charges remaining to 50%"] = { flag("SpellSetsManaFlaskToHalf") },
	["you are blood-soaked"] = { flag("BloodSoaked") },
	["you count as on low life if you reached low life in the past 20 seconds"] = { flag("LingeringLowLife") },
	["you have divine strikes while your armour is fully broken"] = { flag("DivineStrikesOnBrokenArmour") },
	["you have executioner"] = { flag("Executioner") },
	["you have a smoke cloud around you while stationary"] = { flag("SmokeCloudWhileStationary") },
	["your critical hit chance cannot be rerolled"] = { flag("CritChanceCannotBeRerolled") },
	["20% chance for energy shield recharge to start when you kill an enemy"] = { flag("ESRechargeOnKillChance") },
	["25% chance when you reload an empty clip for that crossbow skill to not expend ammunition for 4 seconds"] = { flag("FreeReloadChance") },
	["33% chance for recouped life or mana to have 1000% increased recoup speed"] = { flag("FastRecoupProcChance") },
	["50% of charges consumed by used charms are granted to your life flasks"] = { flag("CharmChargesToLifeFlasks") },
	["50% of charges consumed by used life flasks are granted to your charms"] = { flag("LifeFlaskChargesToCharms") },
	["10% of physical damage dealt by your hits causes blood loss"] = { flag("PhysHitsCauseBloodLoss") },
	["-1.5 seconds to minion revival timer when you cast bunkerbuster"] = { flag("BunkerbusterMinionRevival") },
	["a random skill that requires glory generates 50% of its maximum glory when your marks activate"] = { flag("GloryOnMarkActivate") },
	["ambushing strikes are lunaris boosted"] = { flag("AmbushingStrikesLunarisBoosted") },
	["buried blades are ancestrally boosted"] = { flag("BuriedBladesAncestrallyBoosted") },
	["attacks break armour equal to 15% of maximum runic ward"] = { flag("ArmourBreakFromRunicWard") },
	["attacks spend 5% of your maximum runic ward if possible to gain that much added physical damage"] = { flag("SpendRunicWardForPhysDamage") },
	["can have 1 additional crafted modifier"] = { flag("AdditionalCraftedModifier") },
	["chance to poison is calculated from your base chance to inflict bleeding instead"] = { flag("PoisonChanceFromBleedChance") },
	["chance to inflict bleeding is calculated from your base chance to poison instead"] = { flag("BleedChanceFromPoisonChance") },
	["chill nearby enemies when you block"] = { flag("ChillOnBlock") },
	["consume all power charges when you enter stealth to gain equivalent reaper's touch"] = { flag("PowerChargesToReapersTouchOnStealth") },
	["corrupting will always result in change"] = { flag("CorruptAlwaysChanges") },
	["destroys all augment sockets on the item to create a jewel socket"] = { flag("ConvertAugmentToJewelSocket") },
	["every 5 seconds, gain a verisium infusion"] = { flag("VerisiumInfusion") },
	["fangs of agnar inflicts bleeding"] = { flag("FangsOfAgnarBleeds") },
	["gain armour equal to 35% of life lost from hits in the past 8 seconds"] = { flag("ArmourFromRecentLifeLost") },
	["inflict 1 critical weakness on enemies within 3 metres of shades you create"] = { flag("ShadeCriticalWeakness") },
	["inflict haunted for 6 seconds on blinding an enemy"] = { flag("HauntedOnBlind") },
	["lunar blessing remains active in bear and wyvern forms"] = { flag("LunarBlessingAllForms") },
	["walking calamity remains active in werewolf and wyvern forms"] = { flag("WalkingCalamityAllForms") },
	["maintain ready stance when you parry"] = { flag("MaintainReadyStanceOnParry") },
	["on corruption, item gains two enchantments"] = { flag("DoubleCorruptionEnchant") },
	["one of your persistent minions revives when an offering expires"] = { flag("MinionRevivesOnOfferingExpire") },
	["purifies on killing blow"] = { flag("PurifiesOnKill") },
	["shield skills fully break armour when they heavy stun targets"] = { flag("ShieldHeavyStunBreaksArmour") },
	["shrine buffs you gain become vampiric shrine buffs"] = { flag("VampiricShrineBuffs") },
	["snares targets hit"] = { flag("SnaresOnHit") },
	["spend a frenzy charge if able when hitting an enemy to trigger buried blade"] = { flag("SpendFrenzyForBuriedBlade") },
	["spend a power charge if able when you hit an enemy to trigger moonbeams"] = { flag("SpendPowerForMoonbeams") },
	["spend an endurance charge if able when you slam to trigger crater"] = { flag("SpendEnduranceForCrater") },
	["the final bolt of crossbow attacks inflicts bleeding on hit"] = { flag("FinalBoltInflictsBleed") },
	["transforms all cold and lightning modifiers on the item into equivalent fire modifiers"] = { flag("TransformModsToFire") },
	["transforms all fire and cold modifiers on the item into equivalent lightning modifiers"] = { flag("TransformModsToLightning") },
	["transforms all fire, cold and lightning modifiers on the item into equivalent chaos modifiers"] = { flag("TransformModsToChaos") },
	["when socketed, transforms all fire and lightning modifiers to equivalent cold modifiers"] = { flag("TransformModsToCold") },
	["trap rearm time is 4 seconds"] = { mod("TrapRearmTime", "OVERRIDE", 4) },
	["upgrades a socketed rune"] = { flag("UpgradesSocketedRune") },
	["when socketed into a unique kalguuran or ezomyte item, destroys the item to create a rune imbued with that item's power"] = { flag("ImbueUniqueIntoRune") },
	["when you stop sprinting, gain guard equal to 4% of maximum life per second spent sprinting, up to a maximum of 20%, for 4 seconds"] = { flag("SprintEndGuard") },
	["your minions are gigantic if they have revived recently"] = { flag("GiganticRevivedMinions") },
	["your sand disks are vampiric"] = { flag("VampiricSandDisks") },
	["blind enemies on hit while you have a ruby and a sapphire socketed in your tree"] = { mod("EnemyModifier", "LIST", { mod = flag("Condition:Blinded") }) },
	["debilitate enemies on hit while you have an emerald and a sapphire socketed in your tree"] = { mod("EnemyModifier", "LIST", { mod = flag("Condition:Debilitated") }) },
	["inflict elemental exposure on hit while you have a ruby and an emerald socketed in your tree"] = { flag("ExposureOnHit") },
	["increases and reductions to cold and fire damage in radius are transformed to apply to lightning damage"] = { flag("JewelTransformToLightning") },
	["increases and reductions to cold and lightning damage in radius are transformed to apply to fire damage"] = { flag("JewelTransformToFire") },
	["increases and reductions to fire and lightning damage in radius are transformed to apply to cold damage"] = { flag("JewelTransformToCold") },
	["energy shield recharge starts after spending a total of 2000 mana, no more than once every 2 seconds"] = { flag("ESRechargeOnManaSpent") },

	-- Multi-line item/unique/rune/coin split-line halves (so both combined AND uncombined lines never show red unsupported)
	["your maximum number of power charges"] = {},
	["additional elemental infusion of the same type"] = {},
	["apply to amount of mana recovered by flasks"] = {},
	["being shapeshifted for at least 8 seconds"] = {},
	["stay within 1.5 metres for 0.5 seconds"] = {},
	["enemies that stay within 2 metres for 0.5 seconds"] = {},
	["their explicit modifiers are transformed into more powerful related modifiers"] = {},
	["gain arcane surge when you shapeshift to human form after"] = { flag("Condition:CanGainArcaneSurge") },
	["gloves you equip have their base type transformed to fists of stone while equipped, and"] = { flag("FistsOfStoneGloves") },
	["ignites you inflict spread to other enemies that"] = { flag("IgniteSpreads") },
	["ignites inflicted with this weapon spread to other"] = { flag("IgniteSpreads") },
	["increases and reductions to mana regeneration rate also"] = { flag("ManaRegenAppliesToFlaskManaRecovery") },
	["wind skills which can be boosted by elemental ground surfaces count"] = { flag("WindSkillsBoostedByGround") },
	["wind skills which can be boosted by elemental ground surfaces have:"] = { flag("WindSkillsBoostedByGround") },
	["as being boosted by chilled ground"] = {},
	["as being boosted by ignited ground"] = {},
	["as being boosted by shocked ground"] = {},
	[" enemy affected by abyssal wasting"] = {},
	["enemy affected by abyssal wasting"] = {},
	[" grant 100% increased flask charges"] = {},
	["grant 100% increased flask charges"] = {},
	["20% chance when you spawn a remnant for it to"] = { flag("RemnantToPowerChargeChance") },
	["be a power charge remnant instead"] = {},
	["200% of that amount as guard for 10 seconds"] = {},
	["lose 50% of current runic ward when effect ends to gain"] = { flag("RunicWardToGuardOnEnd") },
	["ambushing hits with this weapon inflict corrupted blood on"] = { flag("AmbushingCorruptedBlood") },
	["attacks that consume blood-soaked deal 3 to 6 added physical"] = { flag("BloodSoakedAddedPhys") },
	["attacks that consume blood-soaked deal 3 to 6 added physical "] = { flag("BloodSoakedAddedPhys") },
	["damage per 10 blood loss on you"] = {},
	["copy a random modifier from each enemy in your presence when"] = { flag("CopyEnemyModsOnShapeshift") },
	["you shapeshift to an animal form"] = {},
	["enemies you kill while they are affected by abyssal wasting"] = { flag("AbyssalWastingKillBonus") },
	["fully broken armour"] = {},
	["inflict sundered armour on knocking back enemies with"] = { flag("SunderedArmourOnKnockback") },
	["increases and reductions to light radius also"] = { flag("LightRadiusAppliesToIgniteMagnitude") },
	["apply to ignite magnitude"] = {},
	["increases and reductions to movement speed also"] = { flag("MovementSpeedAppliesToEnergyShieldRecharge") },
	["apply to energy shield recharge rate"] = {},
	[" apply to energy shield recharge rate"] = {},
	["physical damage taken this way causes blood loss"] = { flag("PhysTakenCausesBloodLoss") },
	["spells you cast remove 100% of your maximum life from a nearby"] = { flag("SpellConsumesMinionLife") },
	["spells you cast remove 100% of your maximum life from a nearby "] = { flag("SpellConsumesMinionLife") },
	["when a party member in your presence casts a spell, you"] = { flag("PartySpellManaLeech") },
	["sacrifice 20% of mana and they leech that mana"] = {},
	["when you reload, triggers gemini surge to alternately"] = { flag("ReloadTriggersGeminiSurge") },
	["gain 2 cold surges or 2 fire surges"] = {},
	["gain 6 cold surges or 6 fire surges"] = {},
	["also leech the same amount of life"] = {},
	["for 4 seconds, every 0.25 seconds while raised"] = {},
	["have inflicted recently, up to a maximum of 200%"] = {},
	["life as physical damage to enemies within 2 metres"] = {},
	["second if you have used a life flask recently"] = {},
	["the enemy's power for 20 seconds, up to a total of 500"] = {},
	["the enemy's power for 20 seconds, up to a total of 120"] = {},
	["until you take no damage to life for 3 seconds"] = {},
	["until you take no damage to life for 5 seconds"] = {},
	[" 2000 mana, no more than once every 2 seconds"] = {},
	["2000 mana, no more than once every 2 seconds"] = {},
	["energy shield recharge starts after spending a total of"] = { flag("ESRechargeOnManaSpent") },
	[" cold and fire damage in radius are transformed to apply to lightning damage"] = {},
	[" cold and lightning damage in radius are transformed to apply to fire damage"] = {},
	[" fire and lightning damage in radius are transformed to apply to cold damage"] = {},
	["increases and reductions to"] = {},
	["deflected no hits recently"] = {},
	["rune socketed in equipped items"] = {},
	["strength requirements of equipped armour items"] = {},
	["skills which can be boosted by elemental ground surfaces can"] = { flag("ElementalGroundSkillsBoostedByBloodGround") },
	["also be boosted by blood ground"] = {},
	["determining your physical damage reduction from armour"] = {},
	["tenth of their maximum life as fire damage"] = {},
	["your ailments on them"] = {},
}

addPat("gain (%d+) cold surges or (%d+) fire surges", {})
addPat("to (%d+)%% of the accuracy rating on the weapon", {})
addPat("to (%d+)%% of your main hand weapon's damage", {})

-- =========================================================================
-- WAVE 3: REMAINING PoE 2 1.0 RUNES, UNIQUES, & ITEM AFFIXES
-- =========================================================================
addPat("(%d+)%% chance to gain an additional random charge when you gain a charge", function(num) return { mod("AdditionalChargeChance", "BASE", num) } end)
addPat("companions in your presence have (%-?%d+)%% to (%a+) resistance", function(num, _, res)
	local r = firstToUpper(res)
	if r == "Elemental" then
		return { mod("MinionModifier", "LIST", { mod = mod("ElementalResist", "BASE", num) }) }
	end
	return { mod("MinionModifier", "LIST", { mod = mod(r .. "Resist", "BASE", num) }) }
end)
addPat("curse zones erupt after (%d+)%% (increased|reduced) delay", function(num, _, dir) return { mod("CurseDelay", "INC", dir == "reduced" and -num or num) } end)
addPat("gain finality for ([%d%.]+) seconds? per combo expended when using skills", { flag("GainFinality") })
addPat("recover (%d+)%% of maximum (life|mana) when you collect a remnant", function(num, _, res) return { mod(firstToUpper(res) .. "OnRemnantPercent", "BASE", num) } end)
addPat("([%d%.]+)%% increased guard gained", function(num) return { mod("Guard", "INC", num) } end)
addPat("0%% to maximum (%a+) resistance", {})
addPat("0%% to amount of damage prevented by deflection", {})
addPat("0%.00 seconds to avian's (flight|might) duration", {})
addPat("(%d+)%% increased critical damage bonus per (%d+)%% increased culling strike threshold", function(num, _, div) return { mod("CritMultiplier", "BASE", num, { type = "PerStat", stat = "CullPercent", div = tonumber(div) }) } end)
addPat("(%d+)%% increased melee physical damage with unarmed attacks per (%d+) dexterity allocated in radius", function(num, _, div) return { mod("PhysicalDamage", "INC", num, nil, bor(ModFlag.Melee, ModFlag.Unarmed), 0, { type = "PerStat", stat = "Dex", div = tonumber(div) }) } end)
addPat("(%d+)%% chance to steal power, frenzy, and endurance charges on hit", function(num) return { flag("Condition:CanGainPowerCharge"), flag("Condition:CanGainFrenzyCharge"), flag("Condition:CanGainEnduranceCharge"), mod("StealChargeOnHitChance", "BASE", num) } end)
addPat("(%d+)%% chance to gain (%d+) defiler when you hit a rare or unique target with a bone skill", function(num) return { mod("DefilerOnBoneHitChance", "BASE", num) } end)
addPat("(%d+)%% increased defiler magnitude", function(num) return { mod("DefilerMagnitude", "INC", num) } end)
addPat("(%d+)%% increased critical hit chance against targets that are on low life", function(num) return { mod("CritChance", "INC", num, { type = "ActorCondition", actor = "enemy", var = "LowLife" }) } end)
addPat("(%d+)%% increased critical hit chance if you have culled an enemy recently", function(num) return { mod("CritChance", "INC", num, { type = "Condition", var = "CulledRecently" }) } end)
addPat("(%d+)%% increased critical damage bonus if you have culled an enemy recently", function(num) return { mod("CritMultiplier", "BASE", num, { type = "Condition", var = "CulledRecently" }) } end)
addPat("(%d+)%% increased damage with hits per different skill on cooldown", function(num) return { mod("Damage", "INC", num, nil, ModFlag.Hit, 0, { type = "Multiplier", var = "SkillsOnCooldown" }) } end)
addPat("(%d+)%% faster dodge roll if you haven't dodge rolled recently", function(num) return { mod("DodgeRollSpeed", "INC", num, { type = "Condition", var = "DodgeRolledRecently", neg = true }) } end)
addPat("(%d+)%% chance for energy shield recharge to start when you block", function(num) return { mod("ESRechargeOnBlockChance", "BASE", num) } end)
addPat("(%d+)%% increased blind duration", function(num) return { mod("EnemyBlindDuration", "INC", num) } end)
addPat("(%d+)%% increased energy shield recharge rate per (%d+)%% missing energy shield", function(num) return { mod("EnergyShieldRecharge", "INC", num, { type = "Multiplier", var = "MissingES5Pct" }) } end)
addPat("(%d+)%% increased mana regeneration rate per (%d+)%% missing mana", function(num) return { mod("ManaRegen", "INC", num, { type = "Multiplier", var = "MissingMana10Pct" }) } end)
addPat("(%d+)%% increased magnitude of damaging ailments you inflict on targets which are on low life", function(num) return { mod("AilmentMagnitude", "INC", num, nil, 0, bor(KeywordFlag.Bleed, KeywordFlag.Poison, KeywordFlag.Ignite), { type = "ActorCondition", actor = "enemy", var = "LowLife" }) } end)
addPat("(%d+)%% increased magnitude of damaging ailments you inflict with opening blows", function(num) return { mod("AilmentMagnitude", "INC", num, nil, 0, bor(KeywordFlag.Bleed, KeywordFlag.Poison, KeywordFlag.Ignite), { type = "Condition", var = "OpeningBlow" }) } end)
addPat("(%d+)%% increased cooldown recovery rate per different skill with a cooldown you've used recently", function(num) return { mod("CooldownRecovery", "INC", num, { type = "Multiplier", var = "CooldownSkillsUsedRecently" }) } end)
addPat("(%d+)%% increased movement speed if all equipped armour items grant evasion rating", function(num) return { mod("MovementSpeed", "INC", num) } end)
addPat("(%d+)%% of (%a+) and (%a+) damage taken as (%a+)", function(num, _, f1, f2, to)
	local t = firstToUpper(to)
	return {
		mod(firstToUpper(f1) .. "DamageTakenAs" .. t, "BASE", num),
		mod(firstToUpper(f2) .. "DamageTakenAs" .. t, "BASE", num),
	}
end)
addPat("(%d+)%% increased mana regeneration rate while an ally is in your presence", function(num) return { mod("ManaRegen", "INC", num, { type = "Condition", var = "AllyInPresence" }) } end)
addPat("(%d+)%% of damage taken from enemies with an open weakness recouped as life and energy shield", function(num) return { mod("LifeRecoup", "BASE", num), mod("EnergyShieldRecoup", "BASE", num) } end)
addPat("(%d+)%% of maximum mana is converted to twice that much armour", function(num) return { mod("Armour", "BASE", 2, { type = "PercentStat", stat = "Mana", percent = num }), mod("Mana", "MORE", -num) } end)
addPat("(%d+)%% increased strength, dexterity or intelligence", function(num) return { mod("Str", "INC", num), mod("Dex", "INC", num), mod("Int", "INC", num) } end)
addPat("(%d+)%% increased armour and evasion rating if you've killed a taunted enemy recently", function(num) return { mod("ArmourAndEvasion", "INC", num, { type = "Condition", var = "KilledTauntedRecently" }) } end)
addPat("buffs on you expire (%d+)%% faster", function(num) return { mod("BuffExpireFaster", "MORE", num) } end)
addPat("gain additional critical hit chance equal to (%d+)%% of excess chance to hit with attacks", function(num) return { mod("CritChanceFromExcessHitChance", "BASE", num) } end)
addPat("defend with (%d+)%% of armour while on low life", function(num) return { mod("ArmourDefense", "MAX", num - 100, { type = "Condition", var = "LowLife" }) } end)
addPat("fire skills cover enemies in ash for (%d+) seconds? on hit", { mod("CoveredInAshEffect", "BASE", 20, { type = "SkillType", skillType = SkillType.Fire }), flag("Condition:CanCoverInAsh") })
addPat("gain (%d+) life per elemental ailment on enemies hit with attacks", function(num) return { mod("LifeOnHit", "BASE", num, nil, ModFlag.Attack) } end)
addPat("gain (%d+) life per elemental ailment on enemies hit with spells", function(num) return { mod("LifeOnHit", "BASE", num, nil, ModFlag.Spell) } end)
addPat("gain (%d+) life per bleeding enemy hit", function(num) return { mod("LifeOnHit", "BASE", num, { type = "ActorCondition", actor = "enemy", var = "Bleeding" }) } end)
addPat("increases and reductions to light radius also apply to area of effect at (%d+)%% of their value", function(num) return { mod("LightRadiusAppliesToAreaOfEffectPercent", "BASE", num) } end)
addPat("minions deal (%d+)%% of your life as additional cold damage with attacks", function(num) return { mod("MinionModifier", "LIST", { mod = mod("ColdMin", "BASE", 1, nil, ModFlag.Attack, 0, { type = "PercentStat", stat = "Life", percent = num, actor = "parent" }) }), mod("MinionModifier", "LIST", { mod = mod("ColdMax", "BASE", 1, nil, ModFlag.Attack, 0, { type = "PercentStat", stat = "Life", percent = num, actor = "parent" }) }) } end)
addPat("minions deal (%d+)%% increased damage per (%d+) of your maximum life", function(num, _, div) return { mod("MinionModifier", "LIST", { mod = mod("Damage", "INC", num, { type = "PerStat", stat = "Life", div = tonumber(div), actor = "parent" }) }) } end)
addPat("minions have (%d+)%% increased critical hit chance per (%d+) of your maximum life", function(num, _, div) return { mod("MinionModifier", "LIST", { mod = mod("CritChance", "INC", num, { type = "PerStat", stat = "Life", div = tonumber(div), actor = "parent" }) }) } end)
addPat("nearby allies have (%d+)%% increased armour, evasion and energy shield per (%d+) strength you have", function(num, _, div) return { mod("ExtraAura", "LIST", { mod = mod("Defences", "INC", num, { type = "PerStat", stat = "Str", div = tonumber(div), actor = "parent" }), onlyAllies = true }) } end)
addPat("non%-channelling attacks cost an additional (%d+)%% of your maximum mana", function(num) return { mod("ManaPercentCost", "BASE", num, nil, ModFlag.Attack, 0, { type = "SkillType", skillType = SkillType.Channel, neg = true }) } end)
addPat("non%-channelling attacks have added lightning damage equal to (%d+)%% of maximum mana", function(num) return { mod("LightningMin", "BASE", 1, nil, ModFlag.Attack, 0, { type = "SkillType", skillType = SkillType.Channel, neg = true }, { type = "PercentStat", stat = "Mana", percent = num }), mod("LightningMax", "BASE", 1, nil, ModFlag.Attack, 0, { type = "SkillType", skillType = SkillType.Channel, neg = true }, { type = "PercentStat", stat = "Mana", percent = num }) } end)
addPat("parrying applies (%d+) stacks? of critical weakness", function(num) return { flag("Condition:CanInflictCriticalWeakness"), mod("ParryCriticalWeaknessStacks", "BASE", num) } end)
addPat("recover ([%d%.]+)%% of maximum life per poison affecting enemies you kill", function(num) return { mod("LifeOnKill", "BASE", 1, { type = "PercentStat", stat = "Life", percent = num }, { type = "Multiplier", var = "PoisonStacks", actor = "enemy" }) } end)
addPat("recover (%d+)%% of your maximum mana per second if you inflicted a curse recently", function(num) return { mod("ManaRegenPercent", "BASE", num, { type = "Condition", var = "InflictedCurseRecently" }) } end)
addPat("recover (%d+)%% of the total evasion rating on your equipped items as life over (%d+) seconds when you deflect a hit", function(num) return { mod("DeflectEvasionLifeRecoveryPercent", "BASE", num) } end)
addPat("regenerate (%d+)%% of maximum life per second while an ally is in your presence", function(num) return { mod("LifeRegenPercent", "BASE", num, { type = "Condition", var = "AllyInPresence" }) } end)
addPat("regenerate (%d+)%% of maximum life per second if you've taken a savage hit in the past (%d+) seconds?", function(num) return { mod("LifeRegenPercent", "BASE", num, { type = "Condition", var = "TakenSavageHitRecently" }) } end)
addPat("skills lose combo (%d+)%% faster", function(num) return { mod("ComboDuration", "INC", -num) } end)
addPat("spells have (%d+)%% increased area of effect if you haven't cast a spell recently", function(num) return { mod("AreaOfEffect", "INC", num, nil, ModFlag.Spell, 0, { type = "Condition", var = "CastSpellRecently", neg = true }) } end)
addPat("you and your totems regenerate ([%d%.]+)%% of maximum life per second for each summoned totem", function(num) return { mod("LifeRegenPercent", "BASE", num, { type = "Multiplier", var = "ActiveTotems" }) } end)
addPat("you deal (%d+)%% more damage per (%d+) total power of your undead minions", function(num, _, div) return { mod("Damage", "MORE", num, { type = "Multiplier", var = "UndeadMinionPower", div = tonumber(div) }) } end)
addPat("your marked targets take (%d+)%% increased damage from critical hits", function(num) return { mod("EnemyModifier", "LIST", { mod = mod("CritDamageTaken", "INC", num, { type = "Condition", var = "Marked" }) }) } end)
addPat("your spells have (%d+)%% chance to shock against frozen enemies", function(num) return { mod("EnemyShockChance", "BASE", num, nil, ModFlag.Spell, 0, { type = "ActorCondition", actor = "enemy", var = "Frozen" }) } end)
addPat("(%d+)%% chance to gain a frenzy charge when hit while channelling", { flag("Condition:CanGainFrenzyCharge") })
addPat("(%d+)%% chance to gain a power charge on killing an enemy affected by fewer than (%d+) poisons", { flag("Condition:CanGainPowerCharge") })
addPat("(%d+)%% chance to gain a frenzy charge on killing an enemy affected by at least (%d+) poisons", { flag("Condition:CanGainFrenzyCharge") })
addPat("(%d+)%% chance to gain an additional vaal soul on kill", function(num) return { mod("AdditionalVaalSoulOnKillChance", "BASE", num) } end)
addPat("(%d+)%% chance to gain onslaught for (%d+) seconds when you kill an  enemy affected by abyssal wasting", { flag("Condition:CanGainOnslaught") })

for k, v in pairs({
	["damage of enemies hitting you is unlucky if your runic ward has been damaged recently"] = { flag("EnemyDamageIsUnlucky", { type = "Condition", var = "RunicWardDamagedRecently" }) },
	["damage of enemies hitting you is unlucky if"] = { flag("EnemyDamageIsUnlucky", { type = "Condition", var = "RunicWardDamagedRecently" }) },
	["your runic ward has been damaged recently"] = {},
	["always critical hit shocked enemies"] = { mod("CritChance", "OVERRIDE", 100, { type = "ActorCondition", actor = "enemy", var = "Shocked" }) },
	["all elemental damage from hits contributes to shock chance"] = { flag("FireCanShock"), flag("ColdCanShock") },
	["all damage with attacks contributes to electrocution buildup"] = { flag("AllAttackDamageCanElectrocute") },
	["physical damage from hits contributes to flammability and ignite magnitudes, freeze buildup, and shock chance"] = { flag("PhysicalCanIgnite"), flag("PhysicalCanFreeze"), flag("PhysicalCanShock") },
	["cold damage from hits also contributes to poison magnitude"] = { flag("ColdCanPoison") },
	["bleeding you inflict on low life targets is aggravated"] = { mod("AggravateBleedChance", "BASE", 100, { type = "ActorCondition", actor = "enemy", var = "LowLife" }) },
	["can't use helmets"] = { flag("CannotUseHelmets") },
	["your critical hit chance is lucky"] = { flag("CritChanceLucky") },
	["your damage with critical hits is lucky"] = { flag("CritLucky") },
	["enemies' damage with critical hits against you is lucky"] = { flag("EnemyCritDamageIsLucky") },
	["chance to hit with attacks can exceed 100%"] = { flag("HitChanceCanExceed100") },
	["chaos damage taken does not cause double loss of energy shield"] = { flag("ChaosNotDoubleESDamage") },
	["chaos damage taken does not cause double loss of energy shield while not on low life"] = { flag("ChaosNotDoubleESDamage", { type = "Condition", var = "LowLife", neg = true }) },
	["curses have no activation delay while you are on low mana"] = { mod("CurseDelay", "MORE", -100, { type = "Condition", var = "LowMana" }) },
	["damage with critical hits against pinned targets is lucky"] = { flag("CritLucky", { type = "ActorCondition", actor = "enemy", var = "Pinned" }) },
	["deal double damage to enemies that are on full life"] = { mod("DoubleDamageChance", "BASE", 100, { type = "ActorCondition", actor = "enemy", var = "FullLife" }) },
	["elemental damage from your hits is resisted by the enemy's lowest elemental resistance"] = { flag("HitsTreatEnemyEleResAsLowest") },
	["enemy hits on you roll low damage"] = { flag("EnemyDamageIsUnlucky") },
	["energy shield recharge starts when you are stunned"] = { flag("ESRechargeStartsWhenStunned") },
	["energy shield starts at zero"] = { flag("EnergyShieldStartsAtZero") },
	["life leech effects are not removed when unreserved life is filled"] = { flag("LifeLeechDoesNotEndAtFullLife") },
	["gain fortified when you block a hit with a quarterstaff blocking skill"] = { flag("Condition:CanGainFortify") },
	["gain no inherent bonus from dexterity"] = { flag("NoDexterityInherentBonus") },
	["lightning damage is lucky against electrocuted targets"] = { mod("LightningLuckyHitsChance", "BASE", 100, { type = "ActorCondition", actor = "enemy", var = "Electrocuted" }) },
	["lightning damage of enemies hitting you is lucky"] = { flag("EnemyLightningDamageIsLucky") },
	["mana recovery from regeneration overflows maximum mana"] = { flag("ManaRegenCanOverflow") },
	["non-instant recovery from mana flasks also applies to life"] = { flag("ManaFlaskAppliesToLife") },
	["opening blows crush targets"] = { mod("EnemyModifier", "LIST", { mod = flag("Condition:Crushed") }, { type = "Condition", var = "OpeningBlow" }) },
	["physical damage with plant skills is pinning"] = { flag("PhysicalCanPin", { type = "SkillType", skillType = SkillType.Plant }) },
	["you count as on full life while you are on low life"] = { flag("Condition:FullLife", { type = "Condition", var = "LowLife" }) },
	["you count as on full mana while you are on low mana"] = { flag("Condition:FullMana", { type = "Condition", var = "LowMana" }) },
	["your attacks do not cost mana"] = { flag("AttacksCostNoMana") },
	["your elemental resistances cannot be lowered by curses"] = { flag("ElementalResistUnaffectedByCurses") },
	["your increases and reductions to quantity of items found also apply to damage"] = { flag("LootQuantityAppliesToDamage") },
	["your speed is unaffected by slows while dodge rolling"] = { flag("UnaffectedBySlows", { type = "Condition", var = "InDodgeRoll" }) },
	["all hits count as consuming the parried debuff while in your main hand"] = { flag("MainHandConsumesParried") },
	["hits do not remove the parried debuff while in your main hand"] = { flag("MainHandKeepsParried") },
	["physical damage taken this way causes blood loss"] = { flag("PhysTakenCausesBloodLoss") },
}) do
	addExact(k, v)
end

addPat("gain (%d+) cold surges or (%d+) fire surges", {})
addPat("to (%d+)%% of the accuracy rating on the weapon", {})
addPat("to (%d+)%% of your main hand weapon's damage", {})

for k, v in pairs(exactMods) do
	addExact(k, v)
end
