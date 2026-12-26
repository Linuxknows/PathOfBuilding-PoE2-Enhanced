describe("TestPlannerTab", function()
	local function loadPathfinder()
		local f = assert(io.open("Builds/Pathfinder.xml", "r"))
		local xml = f:read("*a")
		f:close()
		loadBuildFromXML(xml, "Pathfinder")
		build.viewMode = "PLANNER"
		if build.plannerTab then
			build.plannerTab:RefreshAnalysis(false)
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

	local function renderPlannerAt(w, h)
		local origGetV = GetVirtualScreenSize
		local origGetS = GetScreenSize
		local origDSW = DrawStringWidth
		local origDS = DrawString
		local origSV = SetViewport

		local vpX, vpY, vpW, vpH = 0, 0, w, h
		local drawnStrings = {}

		GetVirtualScreenSize = function() return w, h end
		GetScreenSize = function() return w, h end
		DrawStringWidth = function(height, font, text)
			return approxTextWidth(height, text)
		end
		SetViewport = function(x, y, vw, vh)
			vpX = x or 0
			vpY = y or 0
			vpW = vw or w
			vpH = vh or h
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
				x1 = x1,
				y1 = ay,
				x2 = x1 + tw,
				y2 = ay + (height or 14),
				clipped = (vpW < w) and (x1 + tw > vpX + vpW + 2),
				vpX = vpX,
				vpW = vpW,
			})
			if origDS then return origDS(left, top, align, height, font, text) end
		end

		build.viewMode = "PLANNER"
		runCallback("OnFrame")

		GetVirtualScreenSize = origGetV
		GetScreenSize = origGetS
		DrawStringWidth = origDSW
		DrawString = origDS
		SetViewport = origSV

		return drawnStrings
	end

	local origGetCursorPos
	local origGetVirtualScreenSize
	local origGetScreenSize
	local origDisableDevAutoSave
	before_each(function()
		origGetCursorPos = GetCursorPos
		origGetVirtualScreenSize = GetVirtualScreenSize
		origGetScreenSize = GetScreenSize
		origDisableDevAutoSave = main.disableDevAutoSave
		main.disableDevAutoSave = true
		wipeTable(main.popups)
		GetVirtualScreenSize = function() return 1920, 1080 end
		GetScreenSize = function() return 1920, 1080 end
		newBuild()
		loadPathfinder()
	end)

	after_each(function()
		GetCursorPos = origGetCursorPos
		GetVirtualScreenSize = origGetVirtualScreenSize
		GetScreenSize = origGetScreenSize
		main.disableDevAutoSave = origDisableDevAutoSave
		wipeTable(main.popups)
	end)

	describe("R2 multi-resolution layout and clipping", function()
		for _, res in ipairs({ { 1920, 1080 }, { 1280, 720 }, { 1024, 768 } }) do
			it(string.format("fits toolbar controls and card text cleanly within viewport at %dx%d", res[1], res[2]), function()
				local w, h = res[1], res[2]
				local strings = renderPlannerAt(w, h)
				local tab = build.plannerTab

				-- Check all shown controls fit strictly inside viewport
				local topControls = {}
				for cname, ctrl in pairs(tab.controls) do
					if ctrl.IsShown and ctrl:IsShown() and ctrl.GetPos and ctrl.GetSize then
						local cx, cy = ctrl:GetPos()
						local cw, ch = ctrl:GetSize()
						assert.is_true(cx >= tab.x - 1,
							string.format("Control %s left clipped (%d < %d) at %dx%d", cname, cx, tab.x, w, h))
						assert.is_true(cx + cw <= tab.x + tab.width + 2,
							string.format("Control %s overflows right edge (%d > %d) at %dx%d", cname, cx + cw, tab.x + tab.width, w, h))
						assert.is_true(cy + ch <= tab.y + tab.height + 2,
							string.format("Control %s overflows bottom edge (%d > %d) at %dx%d", cname, cy + ch, tab.y + tab.height, w, h))
						if cy < tab.y + 42 and cw > 0 and ch > 0 then
							table.insert(topControls, { name = cname, x1 = cx, y1 = cy, x2 = cx + cw, y2 = cy + ch })
						end
					end
				end

				-- Check toolbar controls do not overlap one another
				for i = 1, #topControls do
					for j = i + 1, #topControls do
						assert.is_false(rectOverlap(topControls[i], topControls[j]),
							string.format("Toolbar overlap between %s and %s at %dx%d", topControls[i].name, topControls[j].name, w, h))
					end
				end

				-- Check card strings inside PlannerTab do not overflow right edge unless viewport-clipped
				for _, s in ipairs(strings) do
					if s.x1 >= tab.x and s.y1 >= tab.y + 34 and s.vpW >= tab.width - 40 then
						assert.is_true(s.x2 <= tab.x + tab.width - 6,
							string.format("Unclipped string '%s' overflows right edge (%.1f > %d) at %dx%d",
								s.text, s.x2, tab.x + tab.width - 6, w, h))
					end
				end
			end)
		end
	end)

	describe("R2 & R4 filtering and caching", function()
		it("includes 1.0 unique-only hidden-base uniques in PlannerTab upgrade pools and populates treeRows", function()
			local tab = build.plannerTab
			assert.is_true(#(tab.treeRows or {}) > 0, "Expected PlannerTab treeRows populated for Pathfinder.xml")
			-- Switch to Browse All (index 5) so non-upgrade unique-only base uniques also appear
			tab.upgradeFilterIndex = 5
			if tab.controls.upgradeFilter then
				tab.controls.upgradeFilter.selIndex = 5
			end

			-- Select Boots slot and verify Seven-League Step (base.hidden == true in 1.0) is included
			local bootsRow
			for _, gr in ipairs(tab.gearRows) do
				if gr.slot == "Boots" then
					bootsRow = gr
					break
				end
			end
			assert.is_not_nil(bootsRow)
			tab.selectedGear = bootsRow
			tab:RefreshUpgradesForSelectedSlot(true)

			local foundSevenLeague = false
			for _, ur in ipairs(tab.allUpgradeRows) do
				if ur.item and ur.item.name and ur.item.name:find("Seven-League Step", 1, true) then
					foundSevenLeague = true
					break
				end
			end
			assert.is_true(foundSevenLeague, "Expected 1.0 unique-only base item Seven-League Step in PlannerTab Boots pool")
		end)

		it("excludes Beta (No longer obtainable) uniques and Beta support gems from PlannerTab pools", function()
			local tab = build.plannerTab
			tab.upgradeFilterIndex = 5 -- Browse All

			local betaChecks = {
				{ slot = "Gloves", name = "Blessed Bonds" },
				{ slot = "Helmet", name = "The Deepest Tower" },
				{ slot = "Weapon 2", name = "The Wailing Wall" },
			}
			for _, chk in ipairs(betaChecks) do
				local slotRow
				for _, gr in ipairs(tab.gearRows) do
					if gr.slot == chk.slot then slotRow = gr break end
				end
				assert.is_not_nil(slotRow)
				tab.selectedGear = slotRow
				tab:RefreshUpgradesForSelectedSlot(true)
				for _, ur in ipairs(tab.allUpgradeRows) do
					local nm = ur.item and ur.item.name or ""
					assert.is_false(nm:find(chk.name, 1, true) ~= nil,
						"Beta unique " .. chk.name .. " should not appear in PlannerTab " .. chk.slot .. " pool")
				end
			end

			-- Support Gem Choices mode
			tab.rightModeIndex = 2
			tab:RefreshSupportChoices(true)
			for _, row in ipairs(tab.allGemRows or {}) do
				local ge = row.gemData and row.gemData.grantedEffect
				assert.is_false((ge and (ge.legacy or ge.isBeta)) or false,
					"Beta support gem " .. tostring(row.gemData and row.gemData.name) .. " leaked into PlannerTab")
			end
		end)

		it("performs zero heavy recalculations on hover, scroll, or subsequent idle OnFrame ticks", function()
			local tab = build.plannerTab
			tab:RefreshAnalysis(false)
			runCallback("OnFrame")

			local taskSpy = spy.on(tab, "RunPendingTask")
			local rawMiscSpy = spy.on(build.calcsTab.calcs, "getMiscCalculator")

			-- Simulate cursor hover + wheel scroll + idle frames
			GetCursorPos = function() return tab.x + 120, tab.y + 240 end
			runCallback("OnKeyDown", "WHEELDOWN", false)
			runCallback("OnFrame")
			runCallback("OnKeyUp", "WHEELDOWN")
			GetCursorPos = function() return tab.x + 220, tab.y + 480 end
			runCallback("OnFrame")
			runCallback("OnFrame")

			assert.spy(taskSpy).was_not_called()
			assert.spy(rawMiscSpy).was_not_called()
		end)
	end)

	describe("Gear Drag-and-Drop (PlannerTab & ItemsTab)", function()
		local function listRowCenter(listCtrl, rowIdx)
			local lx, ly = listCtrl:GetPos()
			local reg = listCtrl:GetRowRegion()
			local scrollOff = (listCtrl.controls and listCtrl.controls.scrollBarV and listCtrl.controls.scrollBarV.offset) or 0
			local ry = ly + reg.y + (rowIdx - 1) * listCtrl.rowHeight - scrollOff + listCtrl.rowHeight * 0.5
			return lx + reg.x + math.min(60, reg.width * 0.4), ry
		end

		local function findGearRowIndex(slotName)
			for i, r in ipairs(build.plannerTab.gearRows or {}) do
				if r.slot == slotName then
					return i, r
				end
			end
			return nil, nil
		end

		local function pressMouse(x, y, btn, doubleClick)
			GetCursorPos = function() return x, y end
			runCallback("OnKeyDown", btn or "LEFTBUTTON", doubleClick)
			runCallback("OnFrame")
		end

		local function moveMouse(x, y)
			GetCursorPos = function() return x, y end
			runCallback("OnFrame")
		end

		local function releaseMouse(x, y, btn)
			GetCursorPos = function() return x, y end
			runCallback("OnKeyUp", btn or "LEFTBUTTON")
			runCallback("OnFrame")
		end

		it("drags an upgrade item from upgradeList onto a compatible gearList slot in PlannerTab and recalculates", function()
			local tab = build.plannerTab
			tab.upgradeFilterIndex = 5 -- Browse All
			local bootsIdx, bootsRow = findGearRowIndex("Boots")
			assert.is_not_nil(bootsIdx)
			tab.selectedGear = bootsRow
			tab:RefreshUpgradesForSelectedSlot(true, false)
			runCallback("OnFrame")

			assert.is_true(#tab.upgradeRows > 0)
			local upgradeRow = tab.upgradeRows[1]
			local expectedName = upgradeRow.item.title or upgradeRow.item.name
			local beforeId = build.itemsTab.slots["Boots"].selItemId
			local beforeRev = build.outputRevision

			-- Ensure target row is visible in gearList scroll region
			tab.controls.gearList.controls.scrollBarV:SetOffset((bootsIdx - 1) * tab.controls.gearList.rowHeight)
			runCallback("OnFrame")

			local ux, uy = listRowCenter(tab.controls.upgradeList, 1)
			local bx, by = listRowCenter(tab.controls.gearList, bootsIdx)

			pressMouse(ux, uy, "LEFTBUTTON", false)
			assert.is_not_nil(tab.dragState)
			assert.are.equal("UPGRADE_ITEM", tab.dragState.kind)

			moveMouse(bx, by)
			assert.is_true(tab.dragState.active)
			assert.is_not_nil(tab.dragState.target)
			assert.is_true(tab.dragState.target.valid)
			assert.are.equal("Boots", tab.dragState.target.slot)

			releaseMouse(bx, by, "LEFTBUTTON")
			assert.is_nil(tab.dragState)
			local afterId = build.itemsTab.slots["Boots"].selItemId
			assert.are_not.equal(beforeId, afterId)
			assert.is_true(build.outputRevision > beforeRev)
			local equipped = build.itemsTab.items[afterId]
			assert.is_not_nil(equipped)
			assert.is_true((equipped.title or equipped.name or ""):find(expectedName, 1, true) ~= nil)
		end)

		it("swaps equipped gear across compatible slots (Ring 1 <-> Ring 2) and rejects incompatible drops in PlannerTab", function()
			local tab = build.plannerTab
			local r1Idx, r1Row = findGearRowIndex("Ring 1")
			local r2Idx, r2Row = findGearRowIndex("Ring 2")
			local bootsIdx, _ = findGearRowIndex("Boots")
			assert.is_not_nil(r1Idx)
			assert.is_not_nil(r2Idx)
			assert.is_not_nil(bootsIdx)

			-- Ensure Ring 1 has an item; if empty, equip something first via slot 2 or Browse All
			local r1IdBefore = build.itemsTab.slots["Ring 1"].selItemId
			local r2IdBefore = build.itemsTab.slots["Ring 2"].selItemId
			assert.is_true((r1IdBefore or 0) > 0, "Expected Ring 1 equipped in Pathfinder.xml")

			-- Scroll gearList so Ring 1, Ring 2, and Boots are visible
			local minIdx = math.min(r1Idx, r2Idx, bootsIdx)
			tab.controls.gearList.controls.scrollBarV:SetOffset((minIdx - 1) * tab.controls.gearList.rowHeight)
			runCallback("OnFrame")

			local x1, y1 = listRowCenter(tab.controls.gearList, r1Idx)
			local x2, y2 = listRowCenter(tab.controls.gearList, r2Idx)
			local xb, yb = listRowCenter(tab.controls.gearList, bootsIdx)

			-- 1. Incompatible drop: Ring 1 -> Boots must be marked invalid and leave slots untouched
			local revBefore = build.outputRevision
			pressMouse(x1, y1, "LEFTBUTTON", false)
			assert.is_not_nil(tab.dragState)
			assert.are.equal("GEAR_SLOT", tab.dragState.kind)
			moveMouse(xb, yb)
			assert.is_true(tab.dragState.active)
			assert.is_false(tab.dragState.target.valid)
			releaseMouse(xb, yb, "LEFTBUTTON")
			assert.is_nil(tab.dragState)
			assert.are.equal(r1IdBefore, build.itemsTab.slots["Ring 1"].selItemId)
			assert.are.equal(revBefore, build.outputRevision)

			-- 2. Compatible swap: Ring 1 <-> Ring 2
			pressMouse(x1, y1, "LEFTBUTTON", false)
			moveMouse(x2, y2)
			assert.is_true(tab.dragState.active)
			assert.is_true(tab.dragState.target.valid)
			assert.are.equal("Ring 2", tab.dragState.target.slot)
			releaseMouse(x2, y2, "LEFTBUTTON")
			assert.is_nil(tab.dragState)
			assert.are.equal(r2IdBefore, build.itemsTab.slots["Ring 1"].selItemId)
			assert.are.equal(r1IdBefore, build.itemsTab.slots["Ring 2"].selItemId)
			assert.is_true(build.outputRevision > revBefore)
		end)

		it("cancels PlannerTab gear drags cleanly on OOB release, ESCAPE, and RIGHTBUTTON", function()
			local tab = build.plannerTab
			local r1Idx = findGearRowIndex("Ring 1")
			assert.is_not_nil(r1Idx)
			tab.controls.gearList.controls.scrollBarV:SetOffset((r1Idx - 1) * tab.controls.gearList.rowHeight)
			runCallback("OnFrame")

			local x1, y1 = listRowCenter(tab.controls.gearList, r1Idx)
			local r1IdBefore = build.itemsTab.slots["Ring 1"].selItemId
			local revBefore = build.outputRevision

			-- OOB release
			pressMouse(x1, y1, "LEFTBUTTON", false)
			moveMouse(5, 5)
			assert.is_true(tab.dragState.active)
			releaseMouse(5, 5, "LEFTBUTTON")
			assert.is_nil(tab.dragState)
			assert.are.equal(r1IdBefore, build.itemsTab.slots["Ring 1"].selItemId)
			assert.are.equal(revBefore, build.outputRevision)

			-- ESCAPE cancel
			pressMouse(x1, y1, "LEFTBUTTON", false)
			moveMouse(x1 + 30, y1 + 15)
			assert.is_true(tab.dragState.active)
			runCallback("OnKeyDown", "ESCAPE", false)
			runCallback("OnFrame")
			assert.is_nil(tab.dragState)
			releaseMouse(x1 + 30, y1 + 15, "LEFTBUTTON")
			assert.is_nil(tab.dragState)
			assert.are.equal(revBefore, build.outputRevision)

			-- RIGHTBUTTON cancel
			pressMouse(x1, y1, "LEFTBUTTON", false)
			moveMouse(x1 + 30, y1 + 15)
			assert.is_true(tab.dragState.active)
			runCallback("OnKeyDown", "RIGHTBUTTON", false)
			runCallback("OnFrame")
			assert.is_nil(tab.dragState)
			releaseMouse(x1 + 30, y1 + 15, "LEFTBUTTON")
			assert.is_nil(tab.dragState)
			assert.are.equal(r1IdBefore, build.itemsTab.slots["Ring 1"].selItemId)
		end)

		it("supports compatible slot <-> slot swaps, incompatible rejection, and cancel in ItemsTab (ItemSlotControl)", function()
			build.viewMode = "ITEMS"
			runCallback("OnFrame")

			local itemsTab = build.itemsTab
			local ring1 = itemsTab.slots["Ring 1"]
			local ring2 = itemsTab.slots["Ring 2"]
			local boots = itemsTab.slots["Boots"]
			assert.is_not_nil(ring1)
			assert.is_not_nil(ring2)
			assert.is_not_nil(boots)

			local r1IdBefore = ring1.selItemId
			local r2IdBefore = ring2.selItemId
			local bootsIdBefore = boots.selItemId
			assert.is_true(r1IdBefore > 0)

			local function slotCenter(ctrl)
				local sx, sy = ctrl:GetPos()
				local sw, sh = ctrl:GetSize()
				return sx + sw * 0.4, sy + sh * 0.5
			end

			local x1, y1 = slotCenter(ring1)
			local x2, y2 = slotCenter(ring2)
			local xb, yb = slotCenter(boots)

			-- 1. Incompatible drag Ring 1 -> Boots
			pressMouse(x1, y1, "LEFTBUTTON", false)
			assert.is_true(ring1.dragPending)
			moveMouse(xb, yb)
			assert.is_true(ring1.selDragActive)
			assert.is_nil(ring1.dragTarget)
			assert.are.equal(boots, ring1.dragInvalidTarget)
			releaseMouse(xb, yb, "LEFTBUTTON")
			assert.is_false(ring1.selDragActive)
			assert.is_false(ring1.dragPending)
			assert.are.equal(r1IdBefore, ring1.selItemId)
			assert.are.equal(bootsIdBefore, boots.selItemId)

			-- 2. ESCAPE cancels active slot drag without orphaned state
			pressMouse(x1, y1, "LEFTBUTTON", false)
			moveMouse(x2, y2)
			assert.is_true(ring1.selDragActive)
			runCallback("OnKeyDown", "ESCAPE", false)
			runCallback("OnFrame")
			assert.is_false(ring1.selDragActive)
			assert.is_false(ring1.dragPending)
			assert.is_nil(ring2.otherDragSource)
			releaseMouse(x2, y2, "LEFTBUTTON")
			assert.are.equal(r1IdBefore, ring1.selItemId)
			assert.are.equal(r2IdBefore, ring2.selItemId)

			-- 3. Valid swap Ring 1 <-> Ring 2
			local revBefore = build.outputRevision
			pressMouse(x1, y1, "LEFTBUTTON", false)
			moveMouse(x2, y2)
			assert.is_true(ring1.selDragActive)
			assert.are.equal(ring2, ring1.dragTarget)
			releaseMouse(x2, y2, "LEFTBUTTON")
			runCallback("OnFrame")
			assert.is_false(ring1.selDragActive)
			assert.is_false(ring1.dragPending)
			assert.is_nil(ring2.otherDragSource)
			assert.are.equal(r2IdBefore, ring1.selItemId)
			assert.are.equal(r1IdBefore, ring2.selItemId)
			assert.is_true(build.outputRevision > revBefore)
		end)
	end)

	describe("Item type separation & sorting in Gear Choices", function()
		local function selectSlot(tab, slotName)
			for _, gr in ipairs(tab.gearRows) do
				if gr.slot == slotName then
					tab.selectedGear = gr
					tab:RefreshUpgradesForSelectedSlot(true, false)
					return gr
				end
			end
			return nil
		end

		local function hasTypeOption(tab, typeId)
			for idx, opt in ipairs(tab.upgradeTypeOptions or {}) do
				if opt.id == typeId then
					return idx, opt
				end
			end
			return nil, nil
		end

		it("separates weapons, offhands, and armour into distinct types and specific sets (Wand, Cuirass, Hammer, Mace, Tower Shield, Buckler, etc.)", function()
			local tab = build.plannerTab
			tab.upgradeFilterIndex = 1 -- All Gear (must include EVERY weapon & armour type even without Bases!)
			if tab.controls.upgradeFilter then
				tab.controls.upgradeFilter.selIndex = 1
			end

			-- 1. Weapon 1 separates ALL weapon classes + specific Mace/Hammer/Maul sets
			assert.is_not_nil(selectSlot(tab, "Weapon 1"))
			for _, reqType in ipairs({ "Bow", "Crossbow", "Wand", "Staff", "Quarterstaff", "Sceptre", "Spear", "Talisman",
				"One Hand Mace", "Two Hand Mace", "One Hand Axe", "Two Hand Axe", "One Hand Sword", "Two Hand Sword", "Dagger", "Claw", "Flail",
				"SET:Hammer", "SET:Greathammer", "SET:Maul", "SET:Mace" }) do
				assert.is_not_nil(hasTypeOption(tab, reqType), "Expected " .. reqType .. " in Weapon 1 All Gear")
			end

			tab.upgradeTypeKey = "SET:Hammer"
			tab:ApplyUpgradeFilterAndSort()
			assert.is_true(#tab.upgradeRows > 0, "Expected Hammer rows after filtering")
			for _, r in ipairs(tab.upgradeRows) do
				assert.are.equal("SET:Hammer", r.setKey)
			end

			-- 2. Weapon 2 (Offhand / Quiver) includes Wand, Focus, Quiver, Sceptre, Shield (All), AND specific shield sets
			assert.is_not_nil(selectSlot(tab, "Weapon 2"))
			for _, reqType in ipairs({ "Wand", "Quiver", "Focus", "Sceptre", "Shield",
				"SET:Tower Shield", "SET:Buckler", "SET:Targe", "SET:Crest Shield" }) do
				assert.is_not_nil(hasTypeOption(tab, reqType), "Expected " .. reqType .. " in Weapon 2 All Gear")
			end
			-- Verify filtering Weapon 2 to Wand shows only Wands
			tab.upgradeTypeKey = "Wand"
			tab:ApplyUpgradeFilterAndSort()
			assert.is_true(#tab.upgradeRows > 0, "Expected Wand rows in Weapon 2")
			for _, r in ipairs(tab.upgradeRows) do
				assert.are.equal("Wand", r.typeKey)
			end

			-- 3. Body Armour separates defence types AND specific armour sets (Cuirass, Plate, Mail, Coat, Jacket, Vest, Robe, Mantle, Vestments, etc.)
			assert.is_not_nil(selectSlot(tab, "Body Armour"))
			for _, reqType in ipairs({ "Armour:Armour", "Armour:Evasion", "Armour:Energy Shield", "Armour:Armour/Evasion",
				"SET:Cuirass", "SET:Plate", "SET:Mail", "SET:Coat", "SET:Jacket", "SET:Vest", "SET:Robe", "SET:Mantle", "SET:Vestments" }) do
				assert.is_not_nil(hasTypeOption(tab, reqType), "Expected " .. reqType .. " in Body Armour All Gear")
			end
			-- Previous Wand filter should auto-reset to ALL on Body Armour
			assert.are.equal("ALL", tab.upgradeTypeKey)
			tab.upgradeTypeKey = "SET:Cuirass"
			tab:ApplyUpgradeFilterAndSort()
			assert.is_true(#tab.upgradeRows > 0, "Expected Cuirass rows after filtering")
			for _, r in ipairs(tab.upgradeRows) do
				assert.are.equal("SET:Cuirass", r.setKey)
			end

			-- Reset to ALL and verify clicking Type column (col 2) sorts cleanly
			tab.upgradeTypeKey = "ALL"
			tab.controls.upgradeList:ReSort(2)
			assert.are.equal(2, tab.upgradeSort.col)
			assert.is_true(tab.upgradeSort.asc)
			for i = 2, #tab.upgradeRows do
				assert.is_true((tab.upgradeRows[i - 1].typeSortKey or "") <= (tab.upgradeRows[i].typeSortKey or ""),
					"Expected ascending sort by Type column")
			end
		end)
	end)
end)
