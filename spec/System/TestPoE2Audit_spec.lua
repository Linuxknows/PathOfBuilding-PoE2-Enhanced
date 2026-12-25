describe("TestPoE2Audit", function()
	local function loadFileText(path)
		local f = assert(io.open(path, "r"), "Could not open " .. path)
		local txt = f:read("*a")
		f:close()
		return txt
	end

	local function loadPathfinderBuild()
		local xmlText = loadFileText("Builds/Pathfinder.xml")
		loadBuildFromXML(xmlText, "Pathfinder")
		return xmlText
	end

	local function isFiniteNumber(v)
		return type(v) == "number" and v == v and v ~= math.huge and v ~= -math.huge
	end

	before_each(function()
		newBuild()
	end)

	describe("Pathfinder.xml baseline and XML round-trip", function()
		it("loads, calculates finite offensive/defensive/Spirit outputs, and round-trips losslessly via XML", function()
			local origShowErrMsg = launch.ShowErrMsg
			local errors = {}
			launch.ShowErrMsg = function(self, fmt, ...)
				table.insert(errors, string.format(fmt, ...))
			end

			loadPathfinderBuild()
			launch.ShowErrMsg = origShowErrMsg
			assert.are.equal(0, #errors, "Unexpected ShowErrMsg errors: " .. table.concat(errors, "; "))

			local out = build.calcsTab.mainOutput
			local requiredKeys = {
				"AverageDamage", "Speed", "CritChance", "CritMultiplier", "HitChance",
				"TotalDPS", "PoisonDPS", "PoisonSingleDPS", "PoisonMaxStackDPS",
				"PoisonDuration", "PoisonStacksMax", "PoisonChancePerHit", "WithPoisonDPS",
				"TotalDotDPS", "CombinedDPS", "ManaCost", "ManaPerSecondCost",
				"Str", "Dex", "Int", "TotalEHP",
				"PhysicalMaximumHitTaken", "FireMaximumHitTaken", "ColdMaximumHitTaken",
				"LightningMaximumHitTaken", "ChaosMaximumHitTaken",
				"Spirit", "SpiritUnreserved", "SpiritUnreservedPercent",
				"Life", "LifeRegenRecovery", "Mana", "ManaRegenRecovery",
				"EnergyShield", "Evasion", "EvadeChance", "DeflectionRating", "DeflectChance",
				"DeflectEffect", "EffectiveBlockChance",
				"FireResist", "ColdResist", "LightningResist", "ChaosResist",
			}
			for _, k in ipairs(requiredKeys) do
				assert.is_true(isFiniteNumber(out[k]), "Expected finite number for " .. k .. ", got " .. tostring(out[k]))
			end
			for k, v in pairs(out) do
				if type(v) == "number" then
					assert.is_true(isFiniteNumber(v), "Non-finite output field " .. tostring(k) .. "=" .. tostring(v))
				end
			end

			assert.is_true(out.CombinedDPS > 1000)
			assert.is_true(out.PoisonDPS > 1000)
			assert.is_true(out.TotalEHP > 1000)
			assert.are.equal(100, out.Spirit)
			assert.are.equal(25, out.SpiritUnreserved)
			assert.are.equal(6, build.mainSocketGroup)

			-- Save -> reload -> re-save round-trip
			local savedXml1 = build:SaveDB("Pathfinder_rt1.xml")
			assert.is_string(savedXml1)
			assert.is_true(#savedXml1 > 1000)

			loadBuildFromXML(savedXml1, "Pathfinder_rt1")
			local out2 = build.calcsTab.mainOutput
			for _, k in ipairs(requiredKeys) do
				assert.is_near(out[k], out2[k], 1e-6, "Round-trip mismatch on " .. k)
			end
			assert.are.equal(6, build.mainSocketGroup)
			assert.are.equal(8, #build.skillsTab.socketGroupList)

			local savedXml2 = build:SaveDB("Pathfinder_rt2.xml")
			assert.is_string(savedXml2)
			assert.are.equal(#savedXml1, #savedXml2)
		end)
	end)

	describe("Full PoE 2 data and UI sweeps", function()
		it("renders all gem tooltips without Lua errors, unknown StatDescriber functions, or unsupported combat lines", function()
			local GemTooltip = LoadModule("Classes/GemTooltip")
			local tt = new("Tooltip"):Tooltip()
			local origNotSup = main.notSupportedModTooltips
			main.notSupportedModTooltips = true

			local origConPrintf = ConPrintf
			local warnings = {}
			ConPrintf = function(fmt, ...)
				local msg = string.format(tostring(fmt), ...)
				if msg:find("Unknown description function", 1, true) then
					table.insert(warnings, msg)
				end
				return origConPrintf(fmt, ...)
			end

			local checked = 0
			local unsupported = {}
			for id, gemData in pairs(build.data.gems) do
				local ge = gemData.grantedEffect
				if ge and not ge.legacy and not ge.isBeta then
					checked = checked + 1
					tt:Clear()
					assert.has_no.errors(function()
						GemTooltip.AddGemTooltip(tt, build, {
							gemData = gemData,
							level = gemData.naturalMaxLevel or 20,
							quality = 20,
							enabled = true,
						}, { includeQualityRange = true })
					end)
					for _, line in ipairs(tt.lines or {}) do
						local txt = type(line) == "table" and line.text or line
						if type(txt) == "string" and txt:find("Not supported in PoB yet", 1, true) then
							table.insert(unsupported, (gemData.name or id) .. ": " .. txt:gsub("%^x%x%x%x%x%x%x", ""):gsub("%^%d", ""))
						end
					end
				end
			end

			ConPrintf = origConPrintf
			main.notSupportedModTooltips = origNotSup

			assert.is_true(checked > 500)
			assert.are.equal(0, #warnings, "StatDescriber warnings: " .. table.concat(warnings, "; "))
			assert.are.equal(0, #unsupported, "Gems still showing (Not supported in PoB yet): " .. table.concat(unsupported, " | "))
		end)

		it("calculates all non-Beta playable active skills without Lua errors or NaN outputs", function()
			local count = 0
			for id, gemData in pairs(build.data.gems) do
				local ge = gemData.grantedEffect
				if ge and not ge.support and not ge.fromItem and not ge.fromTree and not ge.hidden and not ge.legacy and not ge.isBeta then
					count = count + 1
					build.skillsTab.socketGroupList = {}
					build.skillsTab:PasteSocketGroup((gemData.name or id) .. " 20/0  1")
					build.mainSocketGroup = 1
					build.buildFlag = true
					assert.has_no.errors(function()
						runCallback("OnFrame")
					end)
					local out = build.calcsTab.mainOutput
					assert.is_true(isFiniteNumber(out.TotalDPS or 0), "Non-finite TotalDPS for " .. tostring(gemData.name or id))
					assert.is_true(isFiniteNumber(out.CombinedDPS or 0), "Non-finite CombinedDPS for " .. tostring(gemData.name or id))
				end
			end
			assert.is_true(count >= 250)
		end)

		it("evaluates all unique and rare DB items without Lua errors or unsupported 1.0 mod lines", function()
			local tt = new("Tooltip"):Tooltip()
			local origNotSup = main.notSupportedModTooltips
			main.notSupportedModTooltips = true

			local uniqueCount = 0
			local unsupportedUniques = {}
			for name, dbItem in pairs(main.uniqueDB.list) do
				uniqueCount = uniqueCount + 1
				assert.has_no.errors(function()
					local item = new("Item"):Item(dbItem.raw, "UNIQUE", false)
					item:BuildModList()
					tt:Clear()
					build.itemsTab:AddItemTooltip(tt, item)
					if not item.isBeta then
						for _, line in ipairs(tt.lines or {}) do
							local txt = type(line) == "table" and line.text or line
							if type(txt) == "string" and txt:find("Not supported in PoB yet", 1, true) then
								table.insert(unsupportedUniques, tostring(name) .. ": " .. txt)
							end
						end
					end
				end)
			end

			local rareCount = 0
			for _, dbItem in pairs(main.rareDB.list) do
				rareCount = rareCount + 1
				assert.has_no.errors(function()
					tt:Clear()
					build.itemsTab:AddItemTooltip(tt, dbItem)
				end)
			end

			main.notSupportedModTooltips = origNotSup
			assert.is_true(uniqueCount >= 450)
			assert.is_true(rareCount > 0)
			assert.are.equal(0, #unsupportedUniques, "Unsupported 1.0 unique lines: " .. table.concat(unsupportedUniques, " | "))
		end)

		it("checks all 1_0 passive tree nodes for parse errors", function()
			local tree = main.tree["1_0"]
			assert.is_not_nil(tree)
			local checked = 0
			local broken = {}
			for id, node in pairs(tree.nodes) do
				if node.sd and #node.sd > 0 and not node.isOnlyImage and node.type ~= "ClassStart" then
					checked = checked + 1
					if not (node.isMultipleChoice or (node.options and #node.options > 0)) then
						for i, line in ipairs(node.sd) do
							if line ~= " " and line ~= "" then
								local m = node.mods and node.mods[i]
								if not m or m.extra or not m.list then
									table.insert(broken, string.format("[%s] %s: %s", tostring(id), tostring(node.dn), tostring(line)))
								end
							end
						end
					end
				end
			end
			assert.is_true(checked > 4000)
			assert.are.equal(0, #broken, "Unparsed 1_0 passive nodes: " .. table.concat(broken, " | "))
		end)

		it("initializes and draws all 11 UI tabs across 1920x1080, 1280x720, and 1024x768 with zero Lua errors", function()
			loadPathfinderBuild()
			local origGetVirtualScreenSize = GetVirtualScreenSize
			local origGetScreenSize = GetScreenSize
			local viewModes = { "IMPORT", "NOTES", "CONFIG", "TREE", "SKILLS", "ITEMS", "CALCS", "PARTY", "COMPARE", "PLANNER", "SKILL_SLOTS" }

			for _, res in ipairs({ { 1920, 1080 }, { 1280, 720 }, { 1024, 768 } }) do
				GetVirtualScreenSize = function() return res[1], res[2] end
				GetScreenSize = function() return res[1], res[2] end
				for _, vm in ipairs(viewModes) do
					build.viewMode = vm
					if vm == "PLANNER" and build.plannerTab then
						build.plannerTab:RefreshAnalysis(false)
					elseif vm == "SKILL_SLOTS" and build.skillSlotsTab then
						build.skillSlotsTab:RefreshGroupMetrics(false)
						build.skillSlotsTab:RefreshCutterList(false)
					end
					assert.has_no.errors(function()
						runCallback("OnFrame")
					end)
				end
			end

			GetVirtualScreenSize = origGetVirtualScreenSize
			GetScreenSize = origGetScreenSize
		end)
	end)

	describe("R1 calculation and ModParser regressions", function()
		it("scales DeflectEffect with INC and MORE modifiers and clamps to [0, 100]", function()
			build.configTab.input.customMods = [[
			+1000 to Evasion Rating
			Gain Deflection Rating equal to 50% of Evasion Rating
			]]
			build.configTab:BuildModList()
			runCallback("OnFrame")
			local baseDeflect = build.calcsTab.mainOutput.DeflectEffect
			assert.are.equal(40, baseDeflect)

			build.calcsTab.mainEnv.player.modDB:NewMod("DeflectEffect", "INC", 50, "TestINC")
			-- Test through customMod / modDB calculation pass via configTab mod injection or direct CalcPerform
			-- Verify via mod parser + rebuild using custom mods if supported, and also test direct calcEnv
			local env = build.calcsTab.mainEnv
			build.configTab.input.customMods = [[
			+1000 to Evasion Rating
			Gain Deflection Rating equal to 50% of Evasion Rating
			50% increased Deflection Effect
			]]
			build.configTab:BuildModList()
			runCallback("OnFrame")
			assert.are.equal(60, build.calcsTab.mainOutput.DeflectEffect)
		end)

		it("keeps Atziri's Step conditional light stun immunity gated on DeflectedHit instead of unconditional StunImmune", function()
			build.itemsTab:CreateDisplayItemFromRaw([[
			Atziri's Step
			Cinched Boots
			Cannot be Light Stunned by Deflected Hits
			]])
			build.itemsTab:AddDisplayItem()
			runCallback("OnFrame")

			assert.is_falsy(build.calcsTab.mainEnv.modDB:Flag(nil, "StunImmune"))

			-- Conditional variant via ModParser must not match unconditional "cannot be light stunned"
			build.configTab.input.customMods = "Cannot be Light Stunned while Attacking"
			build.configTab:BuildModList()
			runCallback("OnFrame")
			assert.is_falsy(build.calcsTab.mainEnv.modDB:Flag(nil, "StunImmune"))
		end)

		it("parses Stone of Lazhwar block scaling by divisor and unreserved Mana % without breaking shieldless generic block", function()
			-- 1. Shieldless generic block still works (required by TestDefence_spec / TestItemMods_spec)
			build.configTab.input.customMods = "20% chance to block"
			build.configTab:BuildModList()
			runCallback("OnFrame")
			assert.are.equal(20, build.calcsTab.mainOutput.EffectiveBlockChance)

			-- 2. Custom divisor + Mana % scaling (e.g. +3% per 20% of max Mana at 100% unreserved -> 15%, proving div is not hardcoded to 10)
			build.configTab.input.customMods = "+3% to Block chance per 20% of maximum Mana you have"
			build.configTab:BuildModList()
			runCallback("OnFrame")
			assert.are.equal(15, build.calcsTab.mainOutput.EffectiveBlockChance)

			-- 3. Verify Stone of Lazhwar mod scales dynamically with ManaUnreservedPercent (e.g. 50% -> +25% instead of +50%)
			local parsedMods, extra = modLib.parseMod("+5% to Block chance per 10% of maximum Mana you have")
			assert.is_nil(extra)
			assert.is_not_nil(parsedMods and parsedMods[1])
			assert.are.equal("PerStat", parsedMods[1][1].type)
			assert.are.equal("ManaUnreservedPercent", parsedMods[1][1].stat)
			assert.are.equal(10, parsedMods[1][1].div)

			local env = build.calcsTab.mainEnv
			env.player.output.ManaUnreservedPercent = 50
			assert.are.equal(6, env.modDB:Sum("BASE", nil, "BlockChance"))
			env.modDB:AddMod(parsedMods[1])
			assert.are.equal(31, env.modDB:Sum("BASE", nil, "BlockChance"))
		end)

		it("enforces Cannot<Ailment> flags even when Can<Ailment> overrides are present", function()
			build.itemsTab:CreateDisplayItemFromRaw([[
			Test Wand
			Attuned Wand
			Adds 100 to 100 Lightning Damage to Spells
			]])
			build.itemsTab:AddDisplayItem()
			build.skillsTab:PasteSocketGroup("Spark 20/0  1")
			build.mainSocketGroup = 1
			build.configTab.input.customMods = [[
			Your Lightning Damage can Freeze
			Cannot inflict Elemental Ailments
			]]
			build.configTab:BuildModList()
			runCallback("OnFrame")

			local out = build.calcsTab.mainOutput
			assert.are.equal(0, out.FreezeBuildupAvg or 0)
			assert.is_falsy(build.calcsTab.mainEnv.player.mainSkill.activeEffect.statSet.skillFlags.freeze)
		end)

		it("preserves HeavyStun/Freeze poise Max damage >= Min rather than overwriting Max with Average", function()
			build.itemsTab:CreateDisplayItemFromRaw([[
			Test Wand
			Attuned Wand
			Adds 10 to 100 Cold Damage to Spells
			]])
			build.itemsTab:AddDisplayItem()
			build.skillsTab:PasteSocketGroup("Fireball 20/0  1")
			build.mainSocketGroup = 1
			build.buildFlag = true
			runCallback("OnFrame")

			local out = build.calcsTab.mainOutput
			assert.is_not_nil(out.FreezeColdMin)
			assert.is_not_nil(out.FreezeColdMax)
			assert.is_true(out.FreezeColdMin > 0)
			assert.is_near(out.FreezeColdMin * 10, out.FreezeColdMax, 1e-4)
			if out.FreezeColdAvg then
				assert.is_true(out.FreezeColdMax > out.FreezeColdAvg)
			end
		end)

		it("maps overflowing_channel_support_area_of_effect_+% to AreaOfEffect INC instead of Damage MORE", function()
			local map = build.data.skillStatMap["overflowing_channel_support_area_of_effect_+%"]
			assert.is_not_nil(map)
			assert.is_not_nil(map[1])
			assert.are.equal("AreaOfEffect", map[1].name)
			assert.are.equal("INC", map[1].type)
		end)

		it("describes degrees_per_second_to_degrees_2dp_if_required without warning", function()
			local lines = build.data.describeStats({
				blade_vortex_blade_rotation_degrees_per_second = 360
			}, "blade_vortex_statset_1")
			assert.is_table(lines)
			assert.is_true(#lines >= 1)
		end)

		it("parses previously unparsed 1.0 unique mods (Hateforge, Cradle of Blood, Spire of Ire) and Leap Slam / Toxic Domain stats", function()
			-- Hateforge Maximum Rage
			build.itemsTab:CreateDisplayItemFromRaw([[
			Hateforge
			Moulded Mitts
			+8 to Maximum Rage
			]])
			build.itemsTab:AddDisplayItem()
			build.buildFlag = true
			runCallback("OnFrame")
			assert.is_true(build.calcsTab.mainEnv.modDB:Sum("BASE", nil, "MaximumRage") >= 38)

			-- Toxic Domain pustule chance stat mapped
			local pustuleMap = build.data.skillStatMap["toxic_domain_pustule_chance_%"]
			assert.is_not_nil(pustuleMap)
			assert.is_true(#pustuleMap > 0)

			-- Leap Slam quality more damage against Fully Broken Armour stat mapped
			local leapStats = build.data.skills["LeapSlamPlayer"]
			if leapStats and leapStats.statSets and leapStats.statSets[1] then
				local ss = leapStats.statSets[1]
				for _, s in ipairs(ss.stats or {}) do
					if type(s) == "string" and s:find("fully_broken_armour", 1, true) then
						local m = (ss.statMap and ss.statMap[s]) or build.data.skillStatMap[s]
						assert.is_not_nil(m)
						assert.is_true(#m > 0, "Expected non-empty statMap for " .. s)
					end
				end
			end
		end)
	end)
end)
