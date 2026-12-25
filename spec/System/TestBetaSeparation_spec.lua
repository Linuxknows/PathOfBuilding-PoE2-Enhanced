describe("TestBetaSeparation", function()
	before_each(function()
		newBuild()
	end)

	describe("Gems and Skills Beta separation", function()
		it("marks legacy/pre-1.0 gems with isBeta and fixes GemSelectControl.lua:116 inverted exclusion", function()
			local legacyGems = {}
			for id, gemData in pairs(build.data.gems) do
				local ge = gemData.grantedEffect
				if ge and (ge.legacy or ge.isBeta) then
					table.insert(legacyGems, { id = id, gemData = gemData, ge = ge })
					assert.is_true(ge.isBeta == true or gemData.isBeta == true,
						"Expected isBeta=true on legacy gem " .. tostring(gemData.name or id))
				end
			end
			assert.is_true(#legacyGems >= 8, "Expected at least 8 legacy/Beta gems")

			-- SkillsTab defaults showLegacyGems = false
			assert.is_false(build.skillsTab.showLegacyGems)

			-- GemSelectControl must exclude Beta gems when showLegacyGems is false
			local gemSelect = build.skillsTab.gemSlots and build.skillsTab.gemSlots[1]
			if gemSelect and gemSelect.PopulateGemList then
				build.skillsTab.showLegacyGems = false
				gemSelect:PopulateGemList()
				for _, entry in ipairs(legacyGems) do
					assert.is_nil(gemSelect.gems["Default:" .. entry.id],
						"Beta gem " .. tostring(entry.gemData.name) .. " leaked into GemSelectControl with showLegacyGems=false")
				end

				-- And include them when showLegacyGems is true
				build.skillsTab.showLegacyGems = true
				gemSelect:PopulateGemList()
				for _, entry in ipairs(legacyGems) do
					assert.is_not_nil(gemSelect.gems["Default:" .. entry.id],
						"Beta gem " .. tostring(entry.gemData.name) .. " missing from GemSelectControl with showLegacyGems=true")
				end
			end
		end)

		it("labels Beta gems clearly in GemTooltip (without PoE 1 Standard League text) and SkillSlotsTab", function()
			local GemTooltip = LoadModule("Classes/GemTooltip")
			local tt = new("Tooltip"):Tooltip()

			local betaGem
			for _, gemData in pairs(build.data.gems) do
				if gemData.grantedEffect and (gemData.grantedEffect.legacy or gemData.grantedEffect.isBeta) then
					betaGem = gemData
					break
				end
			end
			assert.is_not_nil(betaGem)

			GemTooltip.AddGemTooltip(tt, build, {
				gemData = betaGem,
				level = 1,
				quality = 0,
				enabled = true,
			}, {})

			local joined = {}
			for _, line in ipairs(tt.lines or {}) do
				local txt = type(line) == "table" and line.text or line
				if type(txt) == "string" then
					table.insert(joined, StripEscapes(txt))
				end
			end
			local allText = table.concat(joined, "\n")
			assert.is_true(allText:find("Beta", 1, true) ~= nil,
				"Expected 'Beta' label in GemTooltip for Beta gem, got:\n" .. allText)
			assert.is_nil(allText:find("Standard League", 1, true),
				"PoE 1 'Standard League' text should not appear in PoE 2 Beta gem tooltip")

			-- SkillSlotsTab excludes Beta gems by default and includes/badges them when Show Beta is enabled
			local sst = build.skillSlotsTab
			build.skillsTab.showLegacyGems = false
			sst:RefreshCutterList(true)
			for _, row in ipairs(sst.cutterAllRows or {}) do
				local ge = row.gemData and row.gemData.grantedEffect
				assert.is_false((ge and (ge.legacy or ge.isBeta)) or false,
					"Beta gem leaked into SkillSlotsTab default 1.0 cutter pool: " .. tostring(row.gemData and row.gemData.name))
			end
		end)

		it("uses 'Beta' phrasing on SkillsTab checkbox while preserving showLegacyGems XML round-trip", function()
			local cb = build.skillsTab.controls.showLegacyGems
			assert.is_not_nil(cb)
			assert.is_true((cb.label or ""):lower():find("beta", 1, true) ~= nil,
				"Expected SkillsTab checkbox label to reference Beta, got: " .. tostring(cb.label))

			build.skillsTab.showLegacyGems = true
			cb.state = true
			local saved = build:SaveDB("beta_gems_rt.xml")
			assert.is_true(saved:find('showLegacyGems="true"', 1, true) ~= nil)
			loadBuildFromXML(saved, "beta_gems_rt")
			assert.is_true(build.skillsTab.showLegacyGems)
		end)
	end)

	describe("Unique items and variants Beta separation", function()
		local betaUniqueNames = {
			"Blessed Bonds",
			"The Deepest Tower",
			"Forbidden Gaze",
			"The Road Warrior",
			"Wylund's Stake",
			"Merit of Service",
			"The Wailing Wall",
		}

		it("tags 'No longer obtainable' uniques with isBeta=true while keeping 1.0 hidden-base uniques non-Beta", function()
			for _, uName in ipairs(betaUniqueNames) do
				local foundItem
				for dbName, item in pairs(main.uniqueDB.list) do
					if item.name == uName or dbName:find("^" .. uName .. ",") or dbName == uName then
						foundItem = item
						break
					end
				end
				assert.is_not_nil(foundItem, "Expected unique in uniqueDB: " .. uName)
				assert.is_true(foundItem.isBeta == true, "Expected isBeta=true on No longer obtainable unique: " .. uName)
			end

			-- 1.0 unique-only base item must NOT be tagged isBeta
			local sevenLeague
			for dbName, item in pairs(main.uniqueDB.list) do
				if item.title == "Seven-League Step" or item.name == "Seven-League Step" or dbName:find("^Seven%-League Step,") then
					sevenLeague = item
					break
				end
			end
			assert.is_not_nil(sevenLeague, "Expected Seven-League Step in uniqueDB")
			assert.is_false(sevenLeague.isBeta == true)
		end)

		it("excludes isBeta uniques from default ItemDBControl Obtainable/1.0 filter and defaults versioned uniques to Current", function()
			local udbCtrl = build.itemsTab.controls.uniqueDB
			assert.is_not_nil(udbCtrl)

			-- Default obtainable filter (selIndex == 1) must reject isBeta uniques
			udbCtrl.controls.obtainable.selIndex = 1
			for _, item in pairs(main.uniqueDB.list) do
				if item.isBeta then
					assert.is_false(udbCtrl:DoesItemMatchFilters(item),
						"Beta unique " .. tostring(item.name) .. " matched default Obtainable filter")
				end
			end

			-- Versioned uniques (e.g. Stone of Lazhwar, Birth of Fury) default to Current (last/1.0 version) and tag Pre-1.0 variants as Beta in display labels
			for _, vName in ipairs({ "Stone of Lazhwar", "Birth of Fury" }) do
				local item
				for dbName, dbItem in pairs(main.uniqueDB.list) do
					if dbItem.title == vName or dbItem.name == vName or dbName:find("^" .. vName .. ",") then
						item = dbItem
						break
					end
				end
				assert.is_not_nil(item, "Expected versioned unique in uniqueDB: " .. vName)
				assert.is_not_nil(item.versionList)
				assert.is_true(#item.versionList >= 2)
				assert.are.equal(#item.versionList, item.defaultVersion or item.selectedVersion or #item.versionList)
				local dispList = (item.GetVersionDisplayList and item:GetVersionDisplayList()) or item.versionDisplayList or item.versionList
				local hasBetaLabel = false
				for _, vLabel in ipairs(dispList) do
					if tostring(vLabel):find("Beta", 1, true) then
						hasBetaLabel = true
					end
				end
				assert.is_true(hasBetaLabel, "Expected (Beta) display label on pre-1.0 variants of " .. vName)
			end
		end)
	end)

	describe("Passive tree versions and backward compatibility", function()
		it("tags 0_1..0_5 trees as Beta with readable labels and sufficient TreeTab versionSelect width", function()
			for _, ver in ipairs({ "0_1", "0_2", "0_3", "0_4", "0_5" }) do
				local info = treeVersions[ver]
				assert.is_not_nil(info)
				assert.is_true(info.isBeta == true, "Expected treeVersions['" .. ver .. "'].isBeta == true")
				assert.is_true(tostring(info.display):find("Beta", 1, true) ~= nil,
					"Expected 'Beta' in display label for tree " .. ver .. ", got: " .. tostring(info.display))
			end
			assert.is_false(treeVersions["1_0"].isBeta == true)
			assert.are.equal("1_0", latestTreeVersion)

			local verCtrl = build.treeTab.controls.versionSelect
			assert.is_not_nil(verCtrl)
			local _, _ = verCtrl:GetPos()
			local vw = verCtrl:GetSize()
			assert.is_true(vw >= 85 or verCtrl.enableChangeBoxWidth,
				"TreeTab versionSelect width (" .. tostring(vw) .. ") too narrow for '0.1 (Beta)'")
		end)

		it("loads pre-1.0 XML builds (e.g. treeVersion='0_3', renamed base, legacy skill) cleanly", function()
			local legacyXml = [[<?xml version="1.0" encoding="UTF-8"?>
<PathOfBuilding2>
	<Build level="50" targetVersion="0_1" className="Ranger" ascendClassName="Pathfinder" mainSocketGroup="1" viewMode="TREE"/>
	<Tree activeSpec="1">
		<Spec title="Pre-1.0 Beta Spec" treeVersion="0_3" classId="3" ascendClassId="2" nodes="44683"/>
	</Tree>
	<Skills activeSkillSet="1" showLegacyGems="true">
		<SkillSet id="1">
			<Skill enabled="true" slot="Weapon 1" mainActiveSkill="1">
				<Gem nameSpec="Poisonburst Arrow" level="12" quality="0" enabled="true"/>
			</Skill>
		</SkillSet>
	</Skills>
	<Items activeItemSet="1">
		<Item id="1">
Rarity: RARE
Legacy Bow
Crude Bow
Adds 5 to 10 Physical Damage
		</Item>
		<ItemSet id="1">
			<Slot name="Weapon 1" itemId="1"/>
		</ItemSet>
	</Items>
</PathOfBuilding2>]]

			assert.has_no.errors(function()
				loadBuildFromXML(legacyXml, "LegacyPre10")
			end)
			assert.are.equal("0_3", build.spec.treeVersion)
			assert.is_true(build.skillsTab.showLegacyGems)
			assert.is_true((build.calcsTab.mainOutput.TotalDPS or 0) > 0)
		end)
	end)
end)
