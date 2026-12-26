describe("TestSkillSlotsDnD", function()
	local function loadPathfinder()
		local f = assert(io.open("Builds/Pathfinder.xml", "r"))
		local xml = f:read("*a")
		f:close()
		loadBuildFromXML(xml, "Pathfinder")
		build.viewMode = "SKILL_SLOTS"
		if build.skillSlotsTab then
			build.skillSlotsTab:RefreshGroupMetrics(false)
			build.skillSlotsTab:RefreshCutterList(false)
		end
		runCallback("OnFrame")
	end

	local function approxTextWidth(height, text)
		local clean = StripEscapes(tostring(text or ""))
		return math.ceil(#clean * (height or 14) * 0.52)
	end

	local function rectOverlap(a, b)
		return a.x1 < b.x2 and a.x2 > b.x1 and a.y1 < b.y2 and a.y2 > b.y1
	end

	local function renderAtResolution(w, h)
		local origGetV = GetVirtualScreenSize
		local origGetS = GetScreenSize
		local origDSW = DrawStringWidth
		local origDS = DrawString
		local origSV = SetViewport

		local vpX, vpY = 0, 0
		local drawnStrings = {}

		GetVirtualScreenSize = function() return w, h end
		GetScreenSize = function() return w, h end
		DrawStringWidth = function(height, font, text)
			return approxTextWidth(height, text)
		end
		SetViewport = function(x, y, vw, vh)
			vpX = x or 0
			vpY = y or 0
			if origSV then return origSV(x, y, vw, vh) end
		end
		DrawString = function(left, top, align, height, font, text)
			local tw = approxTextWidth(height, text)
			local ax = vpX + (left or 0)
			local ay = vpY + (top or 0)
			local x1 = ax
			if align == "CENTER_X" or align == "CENTER" then
				x1 = ax - tw * 0.5
			elseif align == "RIGHT_X" or align == "RIGHT" then
				x1 = ax - tw
			end
			table.insert(drawnStrings, {
				text = StripEscapes(tostring(text or "")),
				raw = tostring(text or ""),
				x1 = x1,
				y1 = ay,
				x2 = x1 + tw,
				y2 = ay + (height or 14),
				align = align,
				vpX = vpX,
				vpY = vpY,
			})
			if origDS then return origDS(left, top, align, height, font, text) end
		end

		build.viewMode = "SKILL_SLOTS"
		runCallback("OnFrame")

		GetVirtualScreenSize = origGetV
		GetScreenSize = origGetS
		DrawStringWidth = origDSW
		DrawString = origDS
		SetViewport = origSV

		return drawnStrings
	end

	local function findDrawn(strings, pattern)
		local out = {}
		for _, s in ipairs(strings) do
			if s.text:find(pattern, 1, true) then
				table.insert(out, s)
			end
		end
		return out
	end

	local function findHitZone(kind, groupIdx, socketSlot)
		for _, hz in ipairs(build.skillSlotsTab.hitZones or {}) do
			if hz.kind == kind
				and (not groupIdx or hz.groupIdx == groupIdx)
				and (not socketSlot or hz.socketSlot == socketSlot) then
				return hz
			end
		end
		return nil
	end

	local function setCursor(x, y)
		GetCursorPos = function() return x, y end
	end

	local function pressMouse(x, y, btn, doubleClick)
		setCursor(x, y)
		runCallback("OnKeyDown", btn or "LEFTBUTTON", doubleClick)
		runCallback("OnFrame")
	end

	local function moveMouse(x, y)
		setCursor(x, y)
		runCallback("OnFrame")
	end

	local function releaseMouse(x, y, btn)
		setCursor(x, y)
		runCallback("OnKeyUp", btn or "LEFTBUTTON")
		runCallback("OnFrame")
	end

	local function pressKey(key)
		runCallback("OnKeyDown", key, false)
		runCallback("OnFrame")
		runCallback("OnKeyUp", key)
		runCallback("OnFrame")
	end

	local origGetCursorPos
	local origDisableDevAutoSave
	before_each(function()
		origGetCursorPos = GetCursorPos
		origDisableDevAutoSave = main.disableDevAutoSave
		main.disableDevAutoSave = true
		wipeTable(main.popups)
		newBuild()
		loadPathfinder()
	end)

	after_each(function()
		GetCursorPos = origGetCursorPos
		main.disableDevAutoSave = origDisableDevAutoSave
		wipeTable(main.popups)
	end)

	describe("R2 multi-resolution layout & caching", function()
		for _, res in ipairs({ { 1920, 1080 }, { 1280, 720 }, { 1024, 768 } }) do
			it(string.format("renders cleanly without overlaps or clipping at %dx%d", res[1], res[2]), function()
				local w, h = res[1], res[2]
				local strings = renderAtResolution(w, h)
				local tab = build.skillSlotsTab

				-- Spirit readout must remain visible at all resolutions including 1024x768
				local spiritMatches = findDrawn(strings, "Spirit")
				assert.is_true(#spiritMatches >= 1, "Expected Spirit readout visible at " .. w .. "x" .. h)

				-- Class title and Spirit readout must not overlap
				local classTitles = findDrawn(strings, "Skill Slots")
				if #classTitles > 0 then
					for _, sp in ipairs(spiritMatches) do
						if sp.y1 < tab.y + 72 then
							assert.is_false(rectOverlap(classTitles[1], sp),
								"classTitle overlaps Spirit readout at " .. w .. "x" .. h)
						end
					end
				end

				-- Board header SUPPORT SOCKETS must not overlap GEAR DPS
				local sockHeaders = findDrawn(strings, "SUPPORT SOCKETS")
				local dpsHeaders = findDrawn(strings, "GEAR DPS")
				assert.is_true(#sockHeaders >= 1 and #dpsHeaders >= 1)
				assert.is_false(rectOverlap(sockHeaders[1], dpsHeaders[1]),
					"SUPPORT SOCKETS header overlaps GEAR DPS at " .. w .. "x" .. h)

				-- All socket hitZones must sit left of GEAR DPS and inside the board
				local dpsHeader = dpsHeaders[1]
				for _, hz in ipairs(tab.hitZones or {}) do
					if hz.kind == "SOCKET" then
						assert.is_true(hz.x + hz.w <= dpsHeader.x1 + 2,
							string.format("Socket %d.%d (x2=%.1f) overlaps GEAR DPS (x1=%.1f) at %dx%d",
								hz.groupIdx, hz.socketSlot, hz.x + hz.w, dpsHeader.x1, w, h))
					end
				end

				-- "Qual:" label must not overlap qualMinus button
				local qualLabels = findDrawn(strings, "Qual:")
				assert.is_true(#qualLabels >= 1)
				local qmX = tab.controls.qualMinus:GetPos()
				assert.is_true(qualLabels[1].x2 <= qmX + 1,
					string.format("'Qual:' right (%.1f) overlaps qualMinus (%.1f) at %dx%d",
						qualLabels[1].x2, qmX, w, h))

				-- Controls stay within viewport bounds
				for cname, ctrl in pairs(tab.controls) do
					if ctrl.IsShown and ctrl:IsShown() and ctrl.GetPos and ctrl.GetSize then
						local cx, cy = ctrl:GetPos()
						local cw, ch = ctrl:GetSize()
						assert.is_true(cx + cw <= w + 2,
							string.format("Control %s overflows right edge (%d > %d) at %dx%d", cname, cx + cw, w, w, h))
						assert.is_true(cy + ch <= h + 2,
							string.format("Control %s overflows bottom edge (%d > %d) at %dx%d", cname, cy + ch, h, w, h))
					end
				end
			end)
		end

		it("does not rerun full support pool calculations when clicking between empty sockets of the same group", function()
			local tab = build.skillSlotsTab
			tab:SelectSkillGroup(1, 1, false)
			tab:RefreshCutterList(false)

			local miscSpy = spy.on(build.calcsTab, "GetMiscCalculator")
			local rawMiscSpy = spy.on(build.calcsTab.calcs, "getMiscCalculator")

			-- Select two guaranteed empty support sockets in group 3 regardless of how many supports are slotted
			local grp3 = build.skillsTab.socketGroupList[3]
			local supportCount = 0
			for _, g in ipairs(grp3.gemList) do
				local ge = g.gemData and g.gemData.grantedEffect
				if ge and ge.support then
					supportCount = supportCount + 1
				end
			end
			local emptySlot1 = supportCount + 1
			local emptySlot2 = supportCount + 2
			tab:SelectSkillGroup(3, emptySlot1, false)
			tab:RefreshCutterList(false)
			miscSpy.calls = {}
			rawMiscSpy.calls = {}

			tab:SelectSkillGroup(3, emptySlot2, false)
			tab:RefreshCutterList(false)

			assert.spy(miscSpy).was_not_called()
			assert.spy(rawMiscSpy).was_not_called()
		end)
	end)

	describe("R3 Drag-and-Drop interactions", function()
		it("drags a support gem from SkillCutterListControl into an empty socket and recalculates", function()
			local tab = build.skillSlotsTab
			tab:SelectSkillGroup(3, nil, false)
			runCallback("OnFrame")

			local grp = build.skillsTab.socketGroupList[3]
			local beforeGemCount = #grp.gemList
			local beforeRev = build.outputRevision

			-- Find a compatible support row in cutterDisplayRows
			local rowIdx = 1
			local targetRow = tab.cutterDisplayRows[rowIdx]
			assert.is_not_nil(targetRow)
			assert.is_not_nil(targetRow.gemData)

			local cl = tab.controls.cutterList
			local clX, clY = cl:GetPos()
			local startX, startY = clX + 40, clY + 26 + (rowIdx - 1) * 16
			local targetHz = findHitZone("SOCKET", 3, #grp.gemList)
			if not targetHz or #grp.gemList >= 1 then
				-- Target the next empty socket on group 3
				local emptySlot = #grp.gemList -- active is slot 1 of gemList, so supports count = #grp.gemList - 1
				targetHz = findHitZone("SOCKET", 3, emptySlot)
			end
			assert.is_not_nil(targetHz)

			pressMouse(startX, startY, "LEFTBUTTON", false)
			assert.is_not_nil(tab.dragState)
			assert.are.equal("CUTTER_GEM", tab.dragState.kind)

			moveMouse(targetHz.x + targetHz.w * 0.5, targetHz.y + targetHz.h * 0.5)
			assert.is_true(tab.dragState.active)
			assert.is_not_nil(tab.dragState.target)
			assert.is_true(tab.dragState.target.valid)

			releaseMouse(targetHz.x + targetHz.w * 0.5, targetHz.y + targetHz.h * 0.5, "LEFTBUTTON")
			assert.is_nil(tab.dragState)
			assert.are.equal(beforeGemCount + 1, #grp.gemList)
			assert.is_true(build.outputRevision > beforeRev)
		end)

		it("rejects duplicate support gem drag from Gem Cutter without mutating the group", function()
			local tab = build.skillSlotsTab
			tab:SelectSkillGroup(6, nil, false)
			runCallback("OnFrame")

			local grp = build.skillsTab.socketGroupList[6]
			local existingSupportName = grp.gemList[2] and grp.gemList[2].nameSpec
			assert.is_not_nil(existingSupportName)

			-- Switch filter to ALL so existing/incompatible gems appear if needed, or search for the duplicate
			tab.cutterSearchText = existingSupportName:lower()
			tab:ApplyCutterFilterAndSort()
			runCallback("OnFrame")

			local dupIdx
			for i, r in ipairs(tab.cutterDisplayRows) do
				if r.gemData and r.gemData.name == existingSupportName then
					dupIdx = i
					break
				end
			end
			if dupIdx then
				local cl = tab.controls.cutterList
				local clX, clY = cl:GetPos()
				local startX, startY = clX + 40, clY + 26 + (dupIdx - 1) * 16
				local targetHz = findHitZone("SOCKET", 6, 3)
				assert.is_not_nil(targetHz)

				local beforeCount = #grp.gemList
				pressMouse(startX, startY, "LEFTBUTTON", false)
				moveMouse(targetHz.x + targetHz.w * 0.5, targetHz.y + targetHz.h * 0.5)
				assert.is_true(tab.dragState.active)
				assert.is_false(tab.dragState.target.valid)
				releaseMouse(targetHz.x + targetHz.w * 0.5, targetHz.y + targetHz.h * 0.5, "LEFTBUTTON")
				assert.is_nil(tab.dragState)
				assert.are.equal(beforeCount, #grp.gemList)
			end
		end)

		it("drags an active gem from Gem Cutter onto the board to create a new skill group", function()
			local tab = build.skillSlotsTab
			-- Switch to ACTIVE cutter mode via button or state
			tab.controls.cutterModeSwitch.onClick()
			runCallback("OnFrame")
			assert.are.equal("ACTIVE", tab.cutterMode)
			assert.is_true(#tab.cutterDisplayRows > 0)

			local beforeGroups = #build.skillsTab.socketGroupList
			local cl = tab.controls.cutterList
			local clX, clY = cl:GetPos()
			local startX, startY = clX + 40, clY + 26

			local row1Hz = findHitZone("ROW", 1)
			assert.is_not_nil(row1Hz)
			local dropX = row1Hz.x + row1Hz.w * 0.5
			local dropY = row1Hz.y + 4

			pressMouse(startX, startY, "LEFTBUTTON", false)
			assert.is_not_nil(tab.dragState)
			assert.are.equal("CUTTER_GEM", tab.dragState.kind)

			moveMouse(dropX, dropY)
			assert.is_true(tab.dragState.active)
			assert.is_not_nil(tab.dragState.target)
			assert.is_true(tab.dragState.target.valid)

			releaseMouse(dropX, dropY, "LEFTBUTTON")
			assert.is_nil(tab.dragState)
			assert.are.equal(beforeGroups + 1, #build.skillsTab.socketGroupList)
		end)

		it("swaps two occupied support sockets on the same row via drag-and-drop", function()
			local tab = build.skillSlotsTab
			local grp = build.skillsTab.socketGroupList[6]
			local s1Name = grp.gemList[2].nameSpec
			local s2Name = grp.gemList[3].nameSpec
			assert.are_not.equal(s1Name, s2Name)

			local hz1 = findHitZone("SOCKET", 6, 1)
			local hz2 = findHitZone("SOCKET", 6, 2)
			assert.is_not_nil(hz1)
			assert.is_not_nil(hz2)

			pressMouse(hz1.x + hz1.w * 0.5, hz1.y + hz1.h * 0.5, "LEFTBUTTON", false)
			assert.is_not_nil(tab.dragState)
			assert.are.equal("SUPPORT_SOCKET", tab.dragState.kind)

			moveMouse(hz2.x + hz2.w * 0.5, hz2.y + hz2.h * 0.5)
			assert.is_true(tab.dragState.active)
			assert.is_true(tab.dragState.target.valid)

			releaseMouse(hz2.x + hz2.w * 0.5, hz2.y + hz2.h * 0.5, "LEFTBUTTON")
			assert.is_nil(tab.dragState)
			assert.are.equal(s2Name, grp.gemList[2].nameSpec)
			assert.are.equal(s1Name, grp.gemList[3].nameSpec)
		end)

		it("moves/swaps a compatible support gem across skill rows and updates calculations", function()
			local tab = build.skillSlotsTab
			local srcGrp = build.skillsTab.socketGroupList[6]
			local dstGrp = build.skillsTab.socketGroupList[4] -- Toxic Growth (bow poison skill)
			local srcCountBefore = #srcGrp.gemList
			local dstCountBefore = #dstGrp.gemList

			-- Find a support in group 6 that is not already in group 4 and is compatible with group 4
			local srcSlot
			local dstSet = {}
			for i = 2, #dstGrp.gemList do dstSet[dstGrp.gemList[i].nameSpec] = true end
			for i = 2, #srcGrp.gemList do
				local g = srcGrp.gemList[i]
				if g and g.gemData and not dstSet[g.nameSpec] and calcLib.canGrantedEffectSupportActiveSkill(g.gemData.grantedEffect, tab.groupMetrics[4].mainSkill) then
					srcSlot = i - 1
					break
				end
			end
			if srcSlot then
				local movedName = srcGrp.gemList[srcSlot + 1].nameSpec
				local srcHz = findHitZone("SOCKET", 6, srcSlot)
				local dstEmptySlot = #dstGrp.gemList -- active is 1, so next empty support slot index is #dstGrp.gemList
				local dstHz = findHitZone("SOCKET", 4, math.min(5, dstEmptySlot))
				assert.is_not_nil(srcHz)
				assert.is_not_nil(dstHz)

				pressMouse(srcHz.x + srcHz.w * 0.5, srcHz.y + srcHz.h * 0.5, "LEFTBUTTON", false)
				moveMouse(dstHz.x + dstHz.w * 0.5, dstHz.y + dstHz.h * 0.5)
				assert.is_true(tab.dragState.active)
				assert.is_true(tab.dragState.target.valid)
				releaseMouse(dstHz.x + dstHz.w * 0.5, dstHz.y + dstHz.h * 0.5, "LEFTBUTTON")

				assert.is_nil(tab.dragState)
				assert.are.equal(srcCountBefore - 1, #srcGrp.gemList)
				assert.are.equal(dstCountBefore + 1, #dstGrp.gemList)
				local foundInDst = false
				for i = 2, #dstGrp.gemList do
					if dstGrp.gemList[i].nameSpec == movedName then foundInDst = true end
				end
				assert.is_true(foundInDst)
			end
		end)

		it("reorders skill rows via drag-and-drop while preserving supports, Spirit, mainSocketGroup, and XML round-trip", function()
			local tab = build.skillSlotsTab
			local mainGrp = build.skillsTab.socketGroupList[6]
			local mainLabel = mainGrp.gemList[1].nameSpec
			local mainSupportsBefore = #mainGrp.gemList
			local spiritBefore = build.calcsTab.mainOutput.SpiritUnreserved

			local row6Hz = findHitZone("ROW", 6)
			local row2Hz = findHitZone("ROW", 2)
			assert.is_not_nil(row6Hz)
			assert.is_not_nil(row2Hz)

			-- Drag from row 6 body (right of sockets / near label area) to top of row 2
			pressMouse(row6Hz.x + 80, row6Hz.y + 12, "LEFTBUTTON", false)
			assert.is_not_nil(tab.dragState)
			assert.are.equal("SKILL_ROW", tab.dragState.kind)

			moveMouse(row2Hz.x + 80, row2Hz.y + 6)
			assert.is_true(tab.dragState.active)
			assert.is_true(tab.dragState.target.valid)

			releaseMouse(row2Hz.x + 80, row2Hz.y + 6, "LEFTBUTTON")
			assert.is_nil(tab.dragState)

			-- mainSocketGroup must now track moved group to its new index
			local newMainGrp = build.skillsTab.socketGroupList[build.mainSocketGroup]
			assert.are.equal(mainLabel, newMainGrp.gemList[1].nameSpec)
			assert.are.equal(mainSupportsBefore, #newMainGrp.gemList)
			assert.are.equal(spiritBefore, build.calcsTab.mainOutput.SpiritUnreserved)

			-- Verify XML save/load preserves the new order & mainSocketGroup
			local newMainIdx = build.mainSocketGroup
			local savedXml = build:SaveDB("dnd_reorder.xml")
			loadBuildFromXML(savedXml, "dnd_reorder")
			assert.are.equal(newMainIdx, build.mainSocketGroup)
			assert.are.equal(mainLabel, build.skillsTab.socketGroupList[build.mainSocketGroup].gemList[1].nameSpec)
			assert.are.equal(mainSupportsBefore, #build.skillsTab.socketGroupList[build.mainSocketGroup].gemList)
		end)

		it("cancels cleanly on out-of-bounds release, ESCAPE, and RIGHTBUTTON with zero orphaned dragState", function()
			local tab = build.skillSlotsTab
			local beforeGroups = #build.skillsTab.socketGroupList
			local beforeMain = build.mainSocketGroup
			local beforeRev = build.outputRevision
			local hz1 = findHitZone("SOCKET", 6, 1)
			assert.is_not_nil(hz1)

			-- 1. Out-of-bounds release
			pressMouse(hz1.x + hz1.w * 0.5, hz1.y + hz1.h * 0.5, "LEFTBUTTON", false)
			moveMouse(5, 5)
			assert.is_true(tab.dragState.active)
			releaseMouse(5, 5, "LEFTBUTTON")
			assert.is_nil(tab.dragState)
			assert.are.equal(beforeGroups, #build.skillsTab.socketGroupList)
			assert.are.equal(beforeMain, build.mainSocketGroup)
			assert.are.equal(beforeRev, build.outputRevision)

			-- 2. ESCAPE mid-drag from Gem Cutter
			local cl = tab.controls.cutterList
			local clX, clY = cl:GetPos()
			pressMouse(clX + 40, clY + 26, "LEFTBUTTON", false)
			moveMouse(hz1.x + 10, hz1.y + 10)
			assert.is_true(tab.dragState.active)
			pressKey("ESCAPE")
			assert.is_nil(tab.dragState)
			releaseMouse(hz1.x + 10, hz1.y + 10, "LEFTBUTTON")
			assert.is_nil(tab.dragState)
			assert.are.equal(beforeRev, build.outputRevision)

			-- 3. RIGHTBUTTON cancel mid-drag on skill row
			local row6Hz = findHitZone("ROW", 6)
			pressMouse(row6Hz.x + 80, row6Hz.y + 12, "LEFTBUTTON", false)
			moveMouse(row6Hz.x + 80, row6Hz.y - 40)
			assert.is_true(tab.dragState.active)
			pressMouse(row6Hz.x + 80, row6Hz.y - 40, "RIGHTBUTTON", false)
			assert.is_nil(tab.dragState)
			releaseMouse(row6Hz.x + 80, row6Hz.y - 40, "LEFTBUTTON")
			assert.is_nil(tab.dragState)
			assert.are.equal(beforeMain, build.mainSocketGroup)
			assert.are.equal(beforeRev, build.outputRevision)
		end)
	end)
end)
