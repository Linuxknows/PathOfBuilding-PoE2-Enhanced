describe("TestItemsDnD", function()
	local origGetCursorPos
	local origGetVirtualScreenSize
	local origGetScreenSize
	local origShowErrMsg
	local origDisableDevAutoSave

	local function ensureItemDBsLoaded()
		for _ = 1, 50 do
			if not main.uniqueDB.loading and not main.rareDB.loading then
				break
			end
			runCallback("OnFrame")
		end
		assert.is_nil(main.uniqueDB.loading)
		assert.is_nil(main.rareDB.loading)
	end

	local function setCursor(x, y)
		GetCursorPos = function()
			return x, y
		end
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

	local function getSlotCenter(slot)
		local x, y = slot:GetPos()
		local w, h = slot:GetSize()
		return x + math.floor(w * 0.5), y + math.floor(h * 0.5)
	end

	local function getListRowCenter(listCtrl, rowIndex)
		local x, y = listCtrl:GetPos()
		local region = listCtrl:GetRowRegion()
		local scrollV = listCtrl.controls.scrollBarV and listCtrl.controls.scrollBarV.offset or 0
		local rx = x + region.x + 40
		local ry = y + region.y + (rowIndex - 1) * listCtrl.rowHeight - scrollV + math.floor(listCtrl.rowHeight * 0.5)
		return rx, ry
	end

	local function findItemListRowByName(itemsTab, nameSub)
		local il = itemsTab.controls.itemList
		for idx, itemId in ipairs(il.list) do
			local itm = itemsTab.items[itemId]
			if itm and itm.name and itm.name:find(nameSub, 1, true) then
				return idx, itm
			end
		end
		return nil
	end

	local function filterDBAndFindRow(dbCtrl, query, nameSub)
		dbCtrl.controls.search:SetText(query)
		dbCtrl.listBuildFlag = true
		for _ = 1, 5 do
			runCallback("OnFrame")
			if not dbCtrl.listBuilder and #dbCtrl.list > 0 then
				break
			end
		end
		for idx, itm in ipairs(dbCtrl.list) do
			if itm and itm.name and itm.name:find(nameSub, 1, true) then
				return idx, itm
			end
		end
		return nil
	end

	local function addRawItem(raw, equip)
		local item = new("Item"):Item(raw)
		item:NormaliseQuality()
		build.itemsTab:AddItem(item, true)
		if equip then
			local slotName = equip == true and item:GetPrimarySlot() or equip
			build.itemsTab.slots[slotName]:SetSelItemId(item.id)
		end
		build.itemsTab:PopulateSlots()
		build.itemsTab:AddUndoState()
		build.buildFlag = true
		runCallback("OnFrame")
		return item
	end

	before_each(function()
		origGetCursorPos = GetCursorPos
		origGetVirtualScreenSize = GetVirtualScreenSize
		origGetScreenSize = GetScreenSize
		origShowErrMsg = launch.ShowErrMsg
		origDisableDevAutoSave = main.disableDevAutoSave

		main.disableDevAutoSave = true
		wipeTable(main.popups)
		GetVirtualScreenSize = function() return 1920, 1080 end
		GetScreenSize = function() return 1920, 1080 end

		newBuild()
		ensureItemDBsLoaded()
		build.viewMode = "ITEMS"
		runCallback("OnFrame")
	end)

	after_each(function()
		GetCursorPos = origGetCursorPos
		GetVirtualScreenSize = origGetVirtualScreenSize
		GetScreenSize = origGetScreenSize
		launch.ShowErrMsg = origShowErrMsg
		main.disableDevAutoSave = origDisableDevAutoSave
		wipeTable(main.popups)
	end)

	describe("ItemsTab list/DB to ItemSlotControl drag-and-drop", function()
		it("drags an item from itemList onto Ring 1, equips it, and triggers recalculation", function()
			local itemsTab = build.itemsTab
			local ring = addRawItem([[
Rarity: Rare
Drag Test Ring
Ruby Ring
+40 to maximum Life
+30% to Fire Resistance
]], false)
			itemsTab.controls.itemList:UpdateList()
			runCallback("OnFrame")

			local rowIdx = findItemListRowByName(itemsTab, "Drag Test Ring")
			assert.is_not_nil(rowIdx)

			local lifeBefore = build.calcsTab.mainOutput.Life
			local fireResBefore = build.calcsTab.mainOutput.FireResist
			local revBefore = build.outputRevision

			local il = itemsTab.controls.itemList
			local startX, startY = getListRowCenter(il, rowIdx)
			local ring1 = itemsTab.slots["Ring 1"]
			local dstX, dstY = getSlotCenter(ring1)

			pressMouse(startX, startY, "LEFTBUTTON", false)
			moveMouse(dstX, dstY)
			assert.is_true(il.selDragActive)
			assert.are.equal(ring1, il.dragTarget)
			assert.are.equal(il, ring1.otherDragSource)
			assert.is_true(ring1.otherDragTargeting)

			releaseMouse(dstX, dstY, "LEFTBUTTON")
			-- One extra frame ensures calcs.perform completes if queued during release OnFrame
			runCallback("OnFrame")

			assert.is_false(il.selDragActive)
			assert.is_nil(ring1.otherDragSource)
			assert.is_false(ring1.otherDragTargeting)
			assert.are.equal(ring.id, ring1.selItemId)
			assert.is_true(build.outputRevision > revBefore)
			assert.is_true(build.calcsTab.mainOutput.Life > lifeBefore)
			assert.is_true(build.calcsTab.mainOutput.FireResist > fireResBefore)
		end)

		it("drags a unique item from uniqueDB onto Helmet, adds to build, equips, and recalculates", function()
			local itemsTab = build.itemsTab
			local udb = itemsTab.controls.uniqueDB
			assert.is_true(udb:IsShown())

			local rowIdx, dbItem = filterDBAndFindRow(udb, "Black Sun Crest", "Black Sun Crest")
			assert.is_not_nil(rowIdx)
			assert.is_not_nil(dbItem)

			local strBefore = build.calcsTab.mainOutput.Str
			local revBefore = build.outputRevision
			local countBefore = #itemsTab.itemOrderList

			local startX, startY = getListRowCenter(udb, rowIdx)
			local helmetSlot = itemsTab.slots["Helmet"]
			local dstX, dstY = getSlotCenter(helmetSlot)

			pressMouse(startX, startY, "LEFTBUTTON", false)
			moveMouse(dstX, dstY)
			assert.is_true(udb.selDragActive)
			assert.are.equal(helmetSlot, udb.dragTarget)
			assert.is_true(helmetSlot.otherDragTargeting)

			releaseMouse(dstX, dstY, "LEFTBUTTON")
			runCallback("OnFrame")

			assert.is_false(udb.selDragActive)
			assert.is_nil(helmetSlot.otherDragSource)
			assert.are.equal(countBefore + 1, #itemsTab.itemOrderList)
			assert.is_true(helmetSlot.selItemId > 0)
			local equipped = itemsTab.items[helmetSlot.selItemId]
			assert.is_not_nil(equipped)
			assert.is_truthy(equipped.name:find("Black Sun Crest", 1, true))
			assert.is_true(build.outputRevision > revBefore)
			assert.is_true(build.calcsTab.mainOutput.Str > strBefore)
		end)

		it("drags a rare template from rareDB onto Weapon 1, adds to build, equips, and recalculates", function()
			local itemsTab = build.itemsTab
			local rdb = itemsTab.controls.rareDB
			assert.is_true(rdb:IsShown())

			local rowIdx, dbItem = filterDBAndFindRow(rdb, "Physical 1H Mace", "Physical 1H Mace")
			assert.is_not_nil(rowIdx)
			assert.is_not_nil(dbItem)

			local revBefore = build.outputRevision
			local countBefore = #itemsTab.itemOrderList

			local startX, startY = getListRowCenter(rdb, rowIdx)
			local w1 = itemsTab.slots["Weapon 1"]
			local dstX, dstY = getSlotCenter(w1)

			pressMouse(startX, startY, "LEFTBUTTON", false)
			moveMouse(dstX, dstY)
			assert.is_true(rdb.selDragActive)
			assert.are.equal(w1, rdb.dragTarget)

			releaseMouse(dstX, dstY, "LEFTBUTTON")
			runCallback("OnFrame")

			assert.is_false(rdb.selDragActive)
			assert.is_nil(w1.otherDragSource)
			assert.are.equal(countBefore + 1, #itemsTab.itemOrderList)
			assert.is_true(w1.selItemId > 0)
			local equipped = itemsTab.items[w1.selItemId]
			assert.is_not_nil(equipped)
			assert.are.equal("One Hand Mace", equipped.type)
			assert.is_true(build.outputRevision > revBefore)
			assert.is_true((build.calcsTab.mainOutput.TotalDPS or 0) > 0)
		end)

		it("equips Life Flask onto Flask 1 and Mana Flask onto Flask 2 via drag-and-drop", function()
			local itemsTab = build.itemsTab
			local lifeFlask = addRawItem("Rarity: Normal\nUltimate Life Flask", false)
			local manaFlask = addRawItem("Rarity: Normal\nUltimate Mana Flask", false)
			itemsTab.controls.itemList:UpdateList()
			runCallback("OnFrame")

			local il = itemsTab.controls.itemList
			local f1 = itemsTab.slots["Flask 1"]
			local f2 = itemsTab.slots["Flask 2"]

			local lfIdx = findItemListRowByName(itemsTab, "Ultimate Life Flask")
			assert.is_not_nil(lfIdx)
			local lx, ly = getListRowCenter(il, lfIdx)
			local f1x, f1y = getSlotCenter(f1)
			pressMouse(lx, ly, "LEFTBUTTON", false)
			moveMouse(f1x, f1y)
			assert.are.equal(f1, il.dragTarget)
			releaseMouse(f1x, f1y, "LEFTBUTTON")
			runCallback("OnFrame")
			assert.are.equal(lifeFlask.id, f1.selItemId)

			local mfIdx = findItemListRowByName(itemsTab, "Ultimate Mana Flask")
			assert.is_not_nil(mfIdx)
			local mx, my = getListRowCenter(il, mfIdx)
			local f2x, f2y = getSlotCenter(f2)
			pressMouse(mx, my, "LEFTBUTTON", false)
			moveMouse(f2x, f2y)
			assert.are.equal(f2, il.dragTarget)
			releaseMouse(f2x, f2y, "LEFTBUTTON")
			runCallback("OnFrame")
			assert.are.equal(manaFlask.id, f2.selItemId)
		end)
	end)

	describe("ItemSlotControl slot-to-slot swap/move and XML round-trip", function()
		it("swaps Ring 1 <-> Ring 2 cleanly, updates calculations, and round-trips via XML", function()
			local itemsTab = build.itemsTab
			local ringA = addRawItem([[
Rarity: Rare
Solar Band
Ruby Ring
+35% to Fire Resistance
]], "Ring 1")
			local ringB = addRawItem([[
Rarity: Rare
Frost Loop
Sapphire Ring
+35% to Cold Resistance
]], "Ring 2")

			local r1 = itemsTab.slots["Ring 1"]
			local r2 = itemsTab.slots["Ring 2"]
			assert.are.equal(ringA.id, r1.selItemId)
			assert.are.equal(ringB.id, r2.selItemId)

			local r1x, r1y = getSlotCenter(r1)
			local r2x, r2y = getSlotCenter(r2)

			-- Drag Ring 1 -> Ring 2
			pressMouse(r1x, r1y, "LEFTBUTTON", false)
			assert.is_true(r1.dragPending)
			moveMouse(r2x, r2y)
			assert.is_true(r1.selDragActive)
			assert.are.equal(r2, r1.dragTarget)
			assert.is_true(r2.otherDragTargeting)
			releaseMouse(r2x, r2y, "LEFTBUTTON")
			runCallback("OnFrame")

			assert.is_false(r1.selDragActive)
			assert.is_nil(r2.otherDragSource)
			assert.are.equal(ringB.id, r1.selItemId)
			assert.are.equal(ringA.id, r2.selItemId)

			-- Move Ring 1 -> empty slot scenario: clear Ring 2, drag Ring 1 -> Ring 2
			r2:SetSelItemId(0)
			itemsTab:PopulateSlots()
			build.buildFlag = true
			runCallback("OnFrame")
			local fireBefore = build.calcsTab.mainOutput.FireResist
			local coldBefore = build.calcsTab.mainOutput.ColdResist

			pressMouse(r1x, r1y, "LEFTBUTTON", false)
			moveMouse(r2x, r2y)
			assert.is_true(r1.selDragActive)
			assert.are.equal(r2, r1.dragTarget)
			releaseMouse(r2x, r2y, "LEFTBUTTON")
			runCallback("OnFrame")

			assert.are.equal(0, r1.selItemId)
			assert.are.equal(ringB.id, r2.selItemId)
			assert.are.equal(fireBefore, build.calcsTab.mainOutput.FireResist)
			assert.are.equal(coldBefore, build.calcsTab.mainOutput.ColdResist)

			-- Equip ringA in Ring 1 again, swap back, and verify XML save/load round-trip
			r1:SetSelItemId(ringA.id)
			itemsTab:PopulateSlots()
			build.buildFlag = true
			runCallback("OnFrame")

			pressMouse(r1x, r1y, "LEFTBUTTON", false)
			moveMouse(r2x, r2y)
			releaseMouse(r2x, r2y, "LEFTBUTTON")
			runCallback("OnFrame")

			assert.are.equal(ringB.id, r1.selItemId)
			assert.are.equal(ringA.id, r2.selItemId)
			local fireAfterSwap = build.calcsTab.mainOutput.FireResist
			local coldAfterSwap = build.calcsTab.mainOutput.ColdResist

			local savedXml = build:SaveDB("items_dnd_rings.xml")
			loadBuildFromXML(savedXml, "items_dnd_rings")
			assert.are.equal("Solar Band, Ruby Ring", build.itemsTab.items[build.itemsTab.slots["Ring 2"].selItemId].name)
			assert.are.equal("Frost Loop, Sapphire Ring", build.itemsTab.items[build.itemsTab.slots["Ring 1"].selItemId].name)
			assert.are.equal(fireAfterSwap, build.calcsTab.mainOutput.FireResist)
			assert.are.equal(coldAfterSwap, build.calcsTab.mainOutput.ColdResist)
		end)

		it("swaps Weapon 1 <-> Weapon 2 cleanly, updates DPS, and round-trips via XML", function()
			local itemsTab = build.itemsTab
			build.skillsTab:PasteSocketGroup("Leap Slam 20/0  1")
			build.mainSocketGroup = 1
			local mace1 = addRawItem([[
Rarity: Rare
Main Crusher
Marauding Mace
Adds 40 to 80 Physical Damage
]], "Weapon 1")
			local mace2 = addRawItem([[
Rarity: Rare
Off Cudgel
Marauding Mace
Adds 10 to 20 Fire Damage
]], "Weapon 2")

			local w1 = itemsTab.slots["Weapon 1"]
			local w2 = itemsTab.slots["Weapon 2"]
			assert.are.equal(mace1.id, w1.selItemId)
			assert.are.equal(mace2.id, w2.selItemId)

			local mhBefore = build.calcsTab.mainOutput.MainHand.TotalDPS
			local ohBefore = build.calcsTab.mainOutput.OffHand.TotalDPS
			assert.is_true(mhBefore > ohBefore)
			local w1x, w1y = getSlotCenter(w1)
			local w2x, w2y = getSlotCenter(w2)

			pressMouse(w1x, w1y, "LEFTBUTTON", false)
			moveMouse(w2x, w2y)
			assert.is_true(w1.selDragActive)
			assert.are.equal(w2, w1.dragTarget)
			releaseMouse(w2x, w2y, "LEFTBUTTON")
			runCallback("OnFrame")

			assert.are.equal(mace2.id, w1.selItemId)
			assert.are.equal(mace1.id, w2.selItemId)
			assert.is_near(ohBefore, build.calcsTab.mainOutput.MainHand.TotalDPS, 1e-6)
			assert.is_near(mhBefore, build.calcsTab.mainOutput.OffHand.TotalDPS, 1e-6)
			local mhAfterSwap = build.calcsTab.mainOutput.MainHand.TotalDPS
			local ohAfterSwap = build.calcsTab.mainOutput.OffHand.TotalDPS

			local savedXml = build:SaveDB("items_dnd_weapons.xml")
			loadBuildFromXML(savedXml, "items_dnd_weapons")
			assert.are.equal("Off Cudgel, Marauding Mace", build.itemsTab.items[build.itemsTab.slots["Weapon 1"].selItemId].name)
			assert.are.equal("Main Crusher, Marauding Mace", build.itemsTab.items[build.itemsTab.slots["Weapon 2"].selItemId].name)
			assert.is_near(mhAfterSwap, build.calcsTab.mainOutput.MainHand.TotalDPS, 1e-6)
			assert.is_near(ohAfterSwap, build.calcsTab.mainOutput.OffHand.TotalDPS, 1e-6)
		end)

		it("swaps Charm 1 <-> Charm 2 cleanly, updates resistances, and round-trips via XML", function()
			local itemsTab = build.itemsTab
			build.characterLevel = 20
			addRawItem("Rarity: Normal\nRawhide Belt\nImplicits: 1\nHas 3 Charm Slots", "Belt")
			local charm1 = addRawItem("Rarity: Normal\nRuby Charm", "Charm 1")
			local charm2 = addRawItem("Rarity: Normal\nSapphire Charm", "Charm 2")

			-- Activate Charm 1 only so swapping Charm 1 <-> Charm 2 changes active charm buffs
			itemsTab.slots["Charm 1"].controls.activate.changeFunc(true)
			runCallback("OnFrame")

			local fireBefore = build.calcsTab.mainOutput.FireResist
			local coldBefore = build.calcsTab.mainOutput.ColdResist

			local c1 = itemsTab.slots["Charm 1"]
			local c2 = itemsTab.slots["Charm 2"]
			local c1x, c1y = getSlotCenter(c1)
			local c2x, c2y = getSlotCenter(c2)

			pressMouse(c1x, c1y, "LEFTBUTTON", false)
			moveMouse(c2x, c2y)
			assert.is_true(c1.selDragActive)
			assert.are.equal(c2, c1.dragTarget)
			releaseMouse(c2x, c2y, "LEFTBUTTON")
			runCallback("OnFrame")

			assert.are.equal(charm2.id, c1.selItemId)
			assert.are.equal(charm1.id, c2.selItemId)
			assert.is_true(build.calcsTab.mainOutput.FireResist < fireBefore)
			assert.is_true(build.calcsTab.mainOutput.ColdResist > coldBefore)

			local fireAfter = build.calcsTab.mainOutput.FireResist
			local coldAfter = build.calcsTab.mainOutput.ColdResist

			local savedXml = build:SaveDB("items_dnd_charms.xml")
			loadBuildFromXML(savedXml, "items_dnd_charms")
			assert.are.equal("Sapphire Charm", build.itemsTab.items[build.itemsTab.slots["Charm 1"].selItemId].name)
			assert.are.equal("Ruby Charm", build.itemsTab.items[build.itemsTab.slots["Charm 2"].selItemId].name)
			assert.are.equal(fireAfter, build.calcsTab.mainOutput.FireResist)
			assert.are.equal(coldAfter, build.calcsTab.mainOutput.ColdResist)
		end)
	end)

	describe("Incompatible drag/swap, out-of-bounds release, and cancel safety", function()
		it("rejects incompatible slot drags (Ring 1 onto Boots/Body Armour, Life Flask onto Flask 2) without mutating build", function()
			local itemsTab = build.itemsTab
			local ring = addRawItem("Rarity: Normal\nRuby Ring", "Ring 1")
			local boots = addRawItem("Rarity: Normal\nIron Greaves", "Boots")
			local lifeFlask = addRawItem("Rarity: Normal\nUltimate Life Flask", "Flask 1")
			local manaFlask = addRawItem("Rarity: Normal\nUltimate Mana Flask", "Flask 2")

			local r1 = itemsTab.slots["Ring 1"]
			local bootsSlot = itemsTab.slots["Boots"]
			local bodySlot = itemsTab.slots["Body Armour"]
			local f1 = itemsTab.slots["Flask 1"]
			local f2 = itemsTab.slots["Flask 2"]

			local revBefore = build.outputRevision
			local r1x, r1y = getSlotCenter(r1)

			-- Ring 1 -> Boots (occupied incompatible)
			local bx, by = getSlotCenter(bootsSlot)
			pressMouse(r1x, r1y, "LEFTBUTTON", false)
			moveMouse(bx, by)
			assert.is_true(r1.selDragActive)
			assert.is_nil(r1.dragTarget)
			assert.are.equal(bootsSlot, r1.dragInvalidTarget)
			assert.is_true(bootsSlot.otherDragInvalid)
			releaseMouse(bx, by, "LEFTBUTTON")

			assert.is_false(r1.selDragActive)
			assert.is_false(bootsSlot.otherDragInvalid)
			assert.are.equal(ring.id, r1.selItemId)
			assert.are.equal(boots.id, bootsSlot.selItemId)
			assert.are.equal(revBefore, build.outputRevision)

			-- Ring 1 -> Body Armour (empty incompatible)
			local bax, bay = getSlotCenter(bodySlot)
			pressMouse(r1x, r1y, "LEFTBUTTON", false)
			moveMouse(bax, bay)
			assert.is_nil(r1.dragTarget)
			assert.are.equal(bodySlot, r1.dragInvalidTarget)
			releaseMouse(bax, bay, "LEFTBUTTON")

			assert.is_false(r1.selDragActive)
			assert.are.equal(ring.id, r1.selItemId)
			assert.are.equal(0, bodySlot.selItemId)
			assert.are.equal(revBefore, build.outputRevision)

			-- Flask 1 (Life) -> Flask 2 (Mana) in PoE 2
			local f1x, f1y = getSlotCenter(f1)
			local f2x, f2y = getSlotCenter(f2)
			pressMouse(f1x, f1y, "LEFTBUTTON", false)
			moveMouse(f2x, f2y)
			assert.is_nil(f1.dragTarget)
			assert.are.equal(f2, f1.dragInvalidTarget)
			releaseMouse(f2x, f2y, "LEFTBUTTON")

			assert.is_false(f1.selDragActive)
			assert.are.equal(lifeFlask.id, f1.selItemId)
			assert.are.equal(manaFlask.id, f2.selItemId)
			assert.are.equal(revBefore, build.outputRevision)
		end)

		it("rejects slot swaps where reverse or post-swap compatibility fails (Weapon 1 Mace vs Shield / Sceptre)", function()
			local itemsTab = build.itemsTab
			local mace = addRawItem("Rarity: Normal\nMarauding Mace", "Weapon 1")
			local shield = addRawItem("Rarity: Normal\nSplintered Tower Shield", "Weapon 2")

			local w1 = itemsTab.slots["Weapon 1"]
			local w2 = itemsTab.slots["Weapon 2"]
			local revBefore = build.outputRevision

			-- Shield can't go into Weapon 1, so swapping Weapon 1 <-> Weapon 2 must be rejected in both directions
			assert.is_false(w2:CanReceiveDrag("Item", mace, w1))
			assert.is_false(w1:CanReceiveDrag("Item", shield, w2))

			local w1x, w1y = getSlotCenter(w1)
			local w2x, w2y = getSlotCenter(w2)
			pressMouse(w1x, w1y, "LEFTBUTTON", false)
			moveMouse(w2x, w2y)
			assert.is_true(w1.selDragActive)
			assert.is_nil(w1.dragTarget)
			assert.are.equal(w2, w1.dragInvalidTarget)
			releaseMouse(w2x, w2y, "LEFTBUTTON")

			assert.is_false(w1.selDragActive)
			assert.are.equal(mace.id, w1.selItemId)
			assert.are.equal(shield.id, w2.selItemId)
			assert.are.equal(revBefore, build.outputRevision)

			-- Post-swap dependency check: Weapon 1 Mace <-> Weapon 2 Sceptre (Sceptre in Weapon 1 cannot dual-wield Mace in Weapon 2)
			local sceptre = addRawItem("Rarity: Normal\nRattling Sceptre", "Weapon 2")
			revBefore = build.outputRevision
			assert.is_false(w2:CanReceiveDrag("Item", mace, w1))
			assert.is_false(w1:CanReceiveDrag("Item", sceptre, w2))
			pressMouse(w2x, w2y, "LEFTBUTTON", false)
			moveMouse(w1x, w1y)
			assert.is_true(w2.selDragActive)
			assert.is_nil(w2.dragTarget)
			assert.are.equal(w1, w2.dragInvalidTarget)
			releaseMouse(w1x, w1y, "LEFTBUTTON")
			assert.is_false(w2.selDragActive)
			assert.are.equal(mace.id, w1.selItemId)
			assert.are.equal(sceptre.id, w2.selItemId)
			assert.are.equal(revBefore, build.outputRevision)
		end)

		it("leaves state unchanged with zero orphaned drag state on OOB release, ESCAPE, and RIGHTBUTTON", function()
			local itemsTab = build.itemsTab
			local ring = addRawItem("Rarity: Normal\nRuby Ring", "Ring 1")
			local unusedRing = addRawItem("Rarity: Normal\nSapphire Ring", false)
			itemsTab.controls.itemList:UpdateList()
			runCallback("OnFrame")

			local r1 = itemsTab.slots["Ring 1"]
			local r2 = itemsTab.slots["Ring 2"]
			local il = itemsTab.controls.itemList
			local revBefore = build.outputRevision
			local r1x, r1y = getSlotCenter(r1)
			local r2x, r2y = getSlotCenter(r2)

			-- 1a. Out-of-bounds release from ItemSlotControl
			pressMouse(r1x, r1y, "LEFTBUTTON", false)
			moveMouse(1880, 1040)
			assert.is_true(r1.selDragActive)
			assert.is_nil(r1.dragTarget)
			releaseMouse(1880, 1040, "LEFTBUTTON")
			assert.is_false(r1.selDragActive)
			assert.is_false(r1.dragPending)
			assert.is_nil(itemsTab.selControl)
			assert.is_nil(r2.otherDragSource)
			assert.are.equal(ring.id, r1.selItemId)
			assert.are.equal(0, r2.selItemId)
			assert.are.equal(revBefore, build.outputRevision)

			-- 1a-bis. Sub-threshold (<6px) drag released off-slot must not trap selControl
			pressMouse(r1x, r1y + 9, "LEFTBUTTON", false)
			moveMouse(r1x, r1y + 12)
			assert.is_true(r1.dragPending)
			assert.is_false(r1.selDragActive)
			releaseMouse(r1x, r1y + 12, "LEFTBUTTON")
			assert.is_false(r1.dragPending)
			assert.is_false(r1.selDragActive)
			assert.is_false(r1.dropped)
			assert.is_nil(itemsTab.selControl)
			assert.are.equal(ring.id, r1.selItemId)
			assert.are.equal(revBefore, build.outputRevision)

			-- 1b. Out-of-bounds release from itemList
			local unusedIdx = findItemListRowByName(itemsTab, "Sapphire Ring")
			assert.is_not_nil(unusedIdx)
			local ux, uy = getListRowCenter(il, unusedIdx)
			pressMouse(ux, uy, "LEFTBUTTON", false)
			moveMouse(1880, 1040)
			assert.is_true(il.selDragActive)
			assert.is_nil(il.dragTarget)
			releaseMouse(1880, 1040, "LEFTBUTTON")
			assert.is_false(il.selDragActive)
			assert.is_nil(r1.otherDragSource)
			assert.are.equal(ring.id, r1.selItemId)
			assert.are.equal(0, r2.selItemId)
			assert.are.equal(revBefore, build.outputRevision)

			-- 2. ESCAPE mid-drag on ItemSlotControl
			pressMouse(r1x, r1y, "LEFTBUTTON", false)
			moveMouse(r2x, r2y)
			assert.is_true(r1.selDragActive)
			assert.are.equal(r2, r1.dragTarget)
			pressKey("ESCAPE")
			assert.is_false(r1.selDragActive)
			assert.is_false(r1.dragPending)
			assert.is_nil(r2.otherDragSource)
			assert.is_false(r2.otherDragTargeting)
			releaseMouse(r2x, r2y, "LEFTBUTTON")
			assert.are.equal(ring.id, r1.selItemId)
			assert.are.equal(0, r2.selItemId)
			assert.are.equal(revBefore, build.outputRevision)

			-- 3. RIGHTBUTTON mid-drag on ItemSlotControl
			pressMouse(r1x, r1y, "LEFTBUTTON", false)
			moveMouse(r2x, r2y)
			assert.is_true(r1.selDragActive)
			assert.are.equal(r2, r1.dragTarget)
			pressMouse(r2x, r2y, "RIGHTBUTTON", false)
			assert.is_false(r1.selDragActive)
			assert.is_false(r1.dragPending)
			assert.is_nil(r2.otherDragSource)
			assert.is_false(r2.otherDragTargeting)
			releaseMouse(r2x, r2y, "LEFTBUTTON")
			assert.are.equal(ring.id, r1.selItemId)
			assert.are.equal(0, r2.selItemId)
			assert.are.equal(revBefore, build.outputRevision)
		end)
	end)

	describe("Multi-resolution OnFrame, responsiveness, and error-free tab sweep", function()
		local tabs = { "ITEMS", "TREE", "SKILLS", "CALCS", "CONFIG", "IMPORT", "COMPARE", "PARTY", "NOTES" }

		it("renders and responds to hover/scroll across all 9 tabs at 1920x1080, 1280x720, and 1024x768 with zero errors or churn", function()
			local f = assert(io.open("Builds/Pathfinder.xml", "r"))
			local xml = f:read("*a")
			f:close()
			loadBuildFromXML(xml, "Pathfinder")

			local errors = {}
			launch.ShowErrMsg = function(self, fmt, ...)
				table.insert(errors, string.format(tostring(fmt), ...))
			end

			for _, res in ipairs({ { 1920, 1080 }, { 1280, 720 }, { 1024, 768 } }) do
				local w, h = res[1], res[2]
				GetVirtualScreenSize = function() return w, h end
				GetScreenSize = function() return w, h end

				for _, vm in ipairs(tabs) do
					build.viewMode = vm
					assert.has_no.errors(function()
						runCallback("OnFrame")
					end)

					local revStable = build.outputRevision
					-- Position cursor in an empty margin inside the tab viewport (away from DropDownControls that scroll values on wheel)
					setCursor(320, 42)
					assert.has_no.errors(function()
						runCallback("OnFrame")
						runCallback("OnKeyDown", "WHEELDOWN", false)
						runCallback("OnFrame")
						runCallback("OnKeyUp", "WHEELDOWN")
						runCallback("OnFrame")
						runCallback("OnKeyDown", "WHEELUP", false)
						runCallback("OnFrame")
						runCallback("OnKeyUp", "WHEELUP")
						runCallback("OnFrame")
					end)
					assert.are.equal(revStable, build.outputRevision,
						string.format("Idle hover/scroll on %s at %dx%d triggered unexpected recalculation", vm, w, h))

					if vm == "TREE" and build.treeTab and build.treeTab.controls and build.treeTab.controls.versionSelect then
						local vs = build.treeTab.controls.versionSelect
						local _, _ = vs:GetPos()
						local vw, _ = vs:GetSize()
						assert.is_true(vw > 60,
							string.format("TreeTab versionSelect width (%d) too narrow for Beta labels at %dx%d", vw, w, h))
					end

					if vm == "ITEMS" then
						if h - 32 < 980 then
							assert.is_true(build.itemsTab.controls.selectDBLabel:IsShown())
						else
							assert.is_false(build.itemsTab.controls.selectDBLabel:IsShown())
						end
					end
				end
			end

			assert.are.equal(0, #errors, "Unexpected ShowErrMsg errors: " .. table.concat(errors, "; "))
		end)
	end)
end)
