describe("TestMultiClassDPS", function()
	local function findClassAndAsc(className, ascName)
		for cid, c in pairs(build.spec.tree.classes or { }) do
			if c.name == className then
				if not ascName then
					return cid, 0
				end
				for aid, ac in pairs(c.classes or { }) do
					if ac.name == ascName then
						return cid, aid
					end
				end
				return cid, 0
			end
		end
		return nil, nil
	end

	local function initFreshBuild(level, className, ascName)
		newBuild()
		runCallback("OnFrame")
		build.characterLevel = level or 78
		if build.spec and className then
			local cid, aid = findClassAndAsc(className, ascName)
			if cid then
				build.spec:SelectClass(cid)
				if aid and aid > 0 then
					build.spec:SelectAscendClass(aid)
				end
			end
		end
		build.buildFlag = true
		runCallback("OnFrame")
	end

	local function equipItemText(slotName, rawText)
		local item = new("Item"):Item(rawText)
		item:BuildAndParseRaw()
		build.itemsTab:AddItem(item, true)
		build.itemsTab.slots[slotName]:SetSelItemId(item.id)
		build.itemsTab:PopulateSlots()
		return item
	end

	local function allocateNodeByName(nodeName)
		for _, node in pairs(build.spec.nodes) do
			if node.dn == nodeName then
				build.spec:AllocNode(node)
				return node
			end
		end
		return nil
	end

	local function addGemGroup(gemNames, level)
		local grp = {
			enabled = true,
			includeInFullDPS = false,
			label = "",
			gemList = { },
		}
		for _, name in ipairs(gemNames) do
			local gd = build.data.gemsByName and build.data.gemsByName[name]
			if not gd then
				for _, g in pairs(build.data.gems or { }) do
					if g.name == name then
						gd = g
						break
					end
				end
			end
			assert.is_not_nil(gd, "Expected gem in build.data.gems: " .. tostring(name))
			table.insert(grp.gemList, {
				gemId = gd.id,
				skillId = gd.grantedEffectId,
				nameSpec = gd.name,
				gemData = gd,
				level = level or 18,
				quality = 0,
				count = 1,
				enabled = true,
				enableGlobal1 = true,
				enableGlobal2 = true,
			})
		end
		table.insert(build.skillsTab.socketGroupList, grp)
		build.skillsTab:ProcessSocketGroup(grp)
		return #build.skillsTab.socketGroupList, grp
	end

	it("calculates Level 78 Giant's Blood Titan (2H Mace + Shield, Slams, Totems, Meta, Mountain Splitter)", function()
		initFreshBuild(78, "Warrior", "Titan")

		-- Allocate Giant's Blood and Mountain Splitter BEFORE OnFrame to verify immediate IsItemValidForSlot!
		local gbNode = allocateNodeByName("Giant's Blood")
		local msNode = allocateNodeByName("Mountain Splitter")
		assert.is_not_nil(gbNode, "Expected Giant's Blood keystone on 1.0 tree")
		assert.is_not_nil(msNode, "Expected Mountain Splitter ascendancy node on 1.0 tree")

		local mace = equipItemText("Weapon 1", [[
Rarity: RARE
Titan Crusher
Cultist Greathammer
Item Level: 78
120% increased Physical Damage
Adds 25 to 55 Physical Damage
+200 to Strength
]])
		local shield = equipItemText("Weapon 2", [[
Rarity: RARE
Titan Bulwark
Stone Tower Shield
Item Level: 78
+250 to Armour
+80 to maximum Life
+120 to Strength
]])
		assert.is_true(build.itemsTab:IsItemValidForSlot(shield, "Weapon 2"),
			"Shield must remain valid in Weapon 2 immediately with Giant's Blood allocated")
		assert.are.equal(mace.id, build.itemsTab.slots["Weapon 1"].selItemId)
		assert.are.equal(shield.id, build.itemsTab.slots["Weapon 2"].selItemId)

		-- Rolling Slam (non-damaging statSet[1], dps_display_statset_index=1 -> First Slam)
		local rsIdx = addGemGroup({ "Rolling Slam" }, 18)
		-- Volcanic Fissure (Fissure slam: Mountain Splitter must NOT add +100% aftershock)
		local vfIdx = addGemGroup({ "Volcanic Fissure" }, 18)
		-- Shockwave Totem (non-damaging totem summon wrapper -> Shockwave Slam; Mountain Splitter must NOT apply)
		local swtIdx = addGemGroup({ "Shockwave Totem" }, 18)
		-- Ancestral Warrior Totem + Sunder (Meta totem wrapper -> Sunder)
		local awtIdx = addGemGroup({ "Ancestral Warrior Totem", "Sunder" }, 18)
		-- Hammer of the Gods (Cooldown Slam)
		local hotgIdx = addGemGroup({ "Hammer of the Gods" }, 18)

		local function checkGroup(idx)
			build.mainSocketGroup = idx
			build.buildFlag = true
			runCallback("OnFrame")
			return build.calcsTab.mainOutput
		end

		local rsOut = checkGroup(rsIdx)
		assert.is_true((rsOut.CombinedDPS or 0) > 0, "Rolling Slam default DPS must be > 0")
		assert.is_true((rsOut.AftershockChance or 0) >= 100, "Mountain Splitter must grant +100% AftershockChance to Rolling Slam")

		local vfOut = checkGroup(vfIdx)
		assert.is_true((vfOut.AftershockChance or 0) < 100, "Mountain Splitter must NOT apply to Fissure slams")

		local swtOut = checkGroup(swtIdx)
		assert.is_true((swtOut.CombinedDPS or 0) > 0, "Shockwave Totem default DPS must be > 0")
		assert.is_true((swtOut.AftershockChance or 0) < 100, "Mountain Splitter must NOT apply to Totem slams")

		local awtOut = checkGroup(awtIdx)
		assert.is_true((awtOut.CombinedDPS or 0) > 0, "Ancestral Warrior Totem + Sunder default DPS must be > 0")

		local hotgOut = checkGroup(hotgIdx)
		assert.is_true((hotgOut.CombinedDPS or 0) > 0 or (hotgOut.AverageDamage or 0) > 0, "Hammer of the Gods default DPS must be > 0")

		-- Verify PlannerTab & SkillSlotsTab show Warrior Armour/Block & non-zero DPS
		build.mainSocketGroup = rsIdx
		build.buildFlag = true
		runCallback("OnFrame")
		build.plannerTab:RefreshAnalysis(true, false)
		assert.is_truthy(build.plannerTab.summaryLine2:find("Arm:", 1, true), "PlannerTab summary should show Armour for Titan")
		build.skillSlotsTab:RefreshGroupMetrics(true)
		assert.is_true((build.skillSlotsTab.groupMetrics[rsIdx].combinedDPS or 0) > 0)
		assert.is_true((build.skillSlotsTab.groupMetrics[swtIdx].combinedDPS or 0) > 0)
		assert.is_true((build.skillSlotsTab.groupMetrics[awtIdx].combinedDPS or 0) > 0)
	end)

	it("calculates Minion DPS (Skeletal Arsonist) in SkillSlotsTab and PlannerTab", function()
		initFreshBuild(78, "Witch", nil)
		equipItemText("Weapon 1", [[
Rarity: RARE
Omen Sceptre
Rattling Sceptre
Item Level: 78
+100 to Spirit
+100 to Intelligence
]])
		local idx = addGemGroup({ "Skeletal Arsonist" }, 18)
		build.mainSocketGroup = idx
		build.buildFlag = true
		runCallback("OnFrame")

		local out = build.calcsTab.mainOutput
		assert.is_not_nil(out.Minion, "Skeletal Arsonist must produce Minion output")
		assert.is_true((out.Minion.CombinedDPS or out.Minion.TotalDPS or 0) > 0, "Skeletal Arsonist Minion DPS must be > 0")

		build.skillSlotsTab:RefreshGroupMetrics(true)
		local gm = build.skillSlotsTab.groupMetrics[idx]
		assert.is_true(gm.isMinion == true, "SkillSlotsTab must detect Minion skill")
		assert.is_true((gm.combinedDPS or 0) > 0, "SkillSlotsTab must display non-zero Minion DPS")

		build.plannerTab:RefreshAnalysis(true, false)
		assert.is_truthy(build.plannerTab.summaryLine1:find("Minion DPS:", 1, true), "PlannerTab summary must display Minion DPS")
	end)

	it("auto-selects damaging statSet or sub-skill for multi-part skills across classes", function()
		initFreshBuild(75, "Monk", nil)
		equipItemText("Weapon 1", [[
Rarity: RARE
Test Staff
Gothic Quarterstaff
Item Level: 75
100% increased Physical Damage
+150 to Dexterity
+150 to Intelligence
+150 to Strength
]])
		local skillsToTest = { "Tempest Bell", "Charged Staff", "Dark Effigy" }
		for _, sname in ipairs(skillsToTest) do
			local idx = addGemGroup({ sname }, 16)
			build.mainSocketGroup = idx
			build.buildFlag = true
			runCallback("OnFrame")
			local out = build.calcsTab.mainOutput
			local dps = math.max(out.CombinedDPS or 0, out.TotalDPS or 0, out.AverageDamage or 0)
			assert.is_true(dps > 0, sname .. " should calculate > 0 DPS by default without manual part selection")
		end
	end)
end)
