-- Path of Building
--
-- Class: Item Slot
-- Item Slot control, extends the basic dropdown control.
--
local pairs = pairs
local ipairs = ipairs
local t_insert = table.insert
local m_min = math.min
local m_max = math.max

local itemSlotHelper = LoadModule("Modules/ItemSlotHelper")
local BuildExportPoE2 = LoadModule("Modules/BuildExportPoE2")
---@class ItemSlotControl: DropDownControl
local ItemSlotClass = newClass("ItemSlotControl", "DropDownControl")

---@param anchor Anchor?
---@param x Prop<number>
---@param y Prop<number>
---@param itemsTab ItemsTab
---@param slotName string
---@param slotLabel? string
---@param nodeId integer?
function ItemSlotClass:ItemSlotControl(anchor, x, y, itemsTab, slotName, slotLabel, nodeId)
	self:DropDownControl(anchor, {x, y, 310, 20}, { }, function(index, value)
		if self.items[index] ~= self.selItemId then
			self:SetSelItemId(self.items[index])
			itemsTab:PopulateSlots()
			itemsTab:AddUndoState()
			itemsTab.build.buildFlag = true
		end
	end)
	self.anchor.collapse = true
	self.enabled = function()
		return #self.items > 1
	end
	self.shown = function()
		return not self.inactive
	end
	self.itemsTab = itemsTab
	self.items = { }
	self.selItemId = 0
	self.slotName = slotName
	self.slotNum = tonumber(baseWeaponSlotName(slotName):match("%d+$") or slotName:match("%d+"))
	if data.buildFileInventorySlotMap[slotName] then
		self.controls.noteButton = new("ButtonControl"):ButtonControl({"LEFT",self,"RIGHT"}, {2, 0, 20, 20}, "~", function()
			local item = itemsTab.items[self.selItemId]
			main:OpenNoteEditPopup(self.slotName, self.note or "", function(note)
				self.note = note
				itemsTab:PopulateSlots()
				itemsTab:AddUndoState()
				itemsTab.build.buildFlag = true
			end, item and BuildExportPoE2.ItemAdditionalText(item))
		end)
		self.controls.noteButton.tooltipFunc = function(tooltip)
			tooltip:Clear()
			tooltip:AddBuildPlannerNote(14, self.note and self.note ~= "" and self.note or "Add a note for this item slot")
		end
	end
	if slotName:match("Flask") then
		self.controls.activate = new("CheckBoxControl"):CheckBoxControl({ "RIGHT", self, "LEFT" }, { -2, 0, 20 }, nil, function(state)
			self.active = state
			itemsTab.activeItemSet[self.slotName].active = state
			itemsTab:AddUndoState()
			itemsTab.build.buildFlag = true
		end)
		self.controls.activate.enabled = function()
			return self.selItemId ~= 0
		end
		self.controls.activate.tooltipText = "Activate this flask."
		self.labelOffset = -24
	elseif slotName:match("Charm") then
		self.controls.activate = new("CheckBoxControl"):CheckBoxControl({ "RIGHT", self, "LEFT" }, { -2, 0, 20 }, nil, function(state)
			self.active = state
			itemsTab.activeItemSet[self.slotName].active = state
			itemsTab:AddUndoState()
			itemsTab.build.buildFlag = true
		end)
		self.controls.activate.enabled = function()
			return self.selItemId ~= 0
		end
		self.controls.activate.tooltipText = "Activate this charm."
		self.labelOffset = -24
	else
		self.labelOffset = -2
	end
	self.socketList = { }
	self.jewelSocketList = { }
	self.tooltipFunc = function(tooltip, mode, index, itemId)
		local item = itemsTab.items[self.items[index]]
		-- not selControl.ListControl allows hover when All Items or Unique/Rare DB Sections are in focus
		if main.popups[1] or mode == "OUT" or not item
			or self.controls.noteButton and self:GetMouseOverControl() == self.controls.noteButton -- Note button has its own tooltip
			or (not self.dropped and itemsTab.selControl and itemsTab.selControl ~= self.controls.activate and not itemsTab.selControl.ListControl) then
			tooltip:Clear(true)
			elseif tooltip:CheckForUpdate(item, launch.devModeAlt, itemsTab.build.outputRevision, IsKeyDown("SHIFT")) then
			itemsTab:AddItemTooltip(tooltip, item, self)
		end
	end
	self.label = slotLabel or slotName
	self.hideSelDetail = true
	self.nodeId = nodeId
	return self
end

function ItemSlotClass:SetSelItemId(selItemId)
	if self.nodeId then
		if self.itemsTab.build.spec then
			self.itemsTab.build.spec.jewels[self.nodeId] = selItemId
			if selItemId ~= self.selItemId then
				self.itemsTab.build.spec:BuildClusterJewelGraphs()
			end
		end
	else
		self.itemsTab.activeItemSet[self.slotName].selItemId = selItemId
	end
	self.selItemId = selItemId
end

function ItemSlotClass:Populate()
	wipeTable(self.items)
	wipeTable(self.list)
	self.items[1] = 0
	self.list[1] = "None"
	self.selIndex = 1
	for _, item in pairs(self.itemsTab.items) do
		if self.itemsTab:IsItemValidForSlot(item, self.slotName) then
			t_insert(self.items, item.id)
			t_insert(self.list, { label = colorCodes[item.rarity]..item.name })
			if item.id == self.selItemId then
				self.selIndex = #self.list
			end
		end
	end
	if not self.selItemId or not self.itemsTab.items[self.selItemId] or not self.itemsTab:IsItemValidForSlot(self.itemsTab.items[self.selItemId], self.slotName) then
		self:SetSelItemId(0)
	end

	-- Update Jewel Sockets
	local jewelSocketCount = 0
	if self.selItemId > 0 then
		local selItem = self.itemsTab.items[self.selItemId]
		jewelSocketCount = selItem.jewelSocketCount or 0
	end
	for i, jewelSocket in ipairs(self.jewelSocketList) do
		jewelSocket.inactive = i > jewelSocketCount
	end
	if not self.nodeId then
		self.itemsTab.activeItemSet[self.slotName].note = self.note
	end
end

function ItemSlotClass:UpdateEquippedDetails()
	local equipped = { }
	for _, slot in ipairs(self.itemsTab.orderedSlots) do
		if not slot.inactive then
			equipped[slot.selItemId] = true
		end
	end
	for index, entry in ipairs(self.list) do
		if type(entry) == "table" then
			entry.detail = equipped[self.items[index]] and "^8(equipped)" or nil
		end
	end
end

function ItemSlotClass:CanReceiveDrag(type, value, source)
	if type ~= "Item" or not value or not self:IsShown() then
		return false
	end
	if source and source._className == "ItemSlotControl" then
		if source == self then
			return false
		end
		return self.itemsTab:CanSwapSlotItems(source.slotName, self.slotName)
	end
	return self.itemsTab:IsItemValidForSlot(value, self.slotName)
end

function ItemSlotClass:ReceiveDrag(type, value, source)
	if type ~= "Item" or not value then
		return
	end
	if source and source._className == "ItemSlotControl" then
		if source == self then
			return
		end
		local srcItemId = source.selItemId or 0
		if srcItemId == 0 then
			return
		end
		if not self.itemsTab:CanSwapSlotItems(source.slotName, self.slotName) then
			return
		end
		local dstOldId = self.selItemId or 0
		self:SetSelItemId(srcItemId)
		source:SetSelItemId(dstOldId)
		self.itemsTab:PopulateSlots()
		self.itemsTab:AddUndoState()
		self.itemsTab.build.buildFlag = true
		return
	end
	if value.id and self.itemsTab.items[value.id] then
		self:SetSelItemId(value.id)
	else
		local newItem = new("Item"):Item(value.raw)
		newItem:NormaliseQuality()
		self.itemsTab:AddItem(newItem, true)
		self:SetSelItemId(newItem.id)
	end
	self.itemsTab:PopulateSlots()
	self.itemsTab:AddUndoState()
	self.itemsTab.build.buildFlag = true
end

function ItemSlotClass:ClearDragTargets()
	if self.dragTargetList then
		for _, target in ipairs(self.dragTargetList) do
			target.otherDragSource = nil
			target.otherDragTargeting = false
			target.otherDragInvalid = false
		end
	end
	self.dragInvalidTarget = nil
end

function ItemSlotClass:CancelSlotDrag()
	self:ClearDragTargets()
	self.dragPending = false
	self.selDragActive = false
	self.dragType = nil
	self.dragValue = nil
	self.dragTarget = nil
	self.dragInvalidTarget = nil
end

function ItemSlotClass:UpdateSlotDrag()
	local cursorX, cursorY = GetCursorPos()
	if self.dragPending and not self.selDragActive then
		local dx = cursorX - (self.dragStartX or cursorX)
		local dy = cursorY - (self.dragStartY or cursorY)
		if dx * dx + dy * dy >= 36 then
			local item = self.selItemId > 0 and self.itemsTab.items[self.selItemId]
			if item then
				self.selDragActive = true
				self.dropped = false
				self.dragType = "Item"
				self.dragValue = item
				if self.dragTargetList then
					for _, target in ipairs(self.dragTargetList) do
						if not target.CanReceiveDrag or target:CanReceiveDrag(self.dragType, self.dragValue, self) then
							target.otherDragSource = self
						end
					end
				end
			else
				self.dragPending = false
			end
		end
	end
	if self.selDragActive and self.dragTargetList then
		self.dragTarget = nil
		self.dragInvalidTarget = nil
		for _, target in ipairs(self.dragTargetList) do
			target.otherDragInvalid = false
			if not self.dragTarget and target.otherDragSource == self and target:IsMouseOver() then
				self.dragTarget = target
				target.otherDragTargeting = true
			else
				target.otherDragTargeting = false
				if not self.dragTarget and not self.dragInvalidTarget and target ~= self and target._className == "ItemSlotControl" and target:IsShown() and target:IsMouseOver() then
					self.dragInvalidTarget = target
					target.otherDragInvalid = true
				end
			end
		end
	end
end

function ItemSlotClass:FinishSlotDrag()
	self:UpdateSlotDrag()
	if self.selDragActive and self.dragTarget and self.dragTarget.ReceiveDrag then
		self.dragTarget:ReceiveDrag(self.dragType, self.dragValue, self)
	end
	self:CancelSlotDrag()
end

function ItemSlotClass:Draw(viewPort)
	self:UpdateSlotDrag()
	local x, y = self:GetPos()
	local width, height = self:GetSize()
	DrawString(x + self.labelOffset, y + 2, "RIGHT_X", height - 4, "VAR", "^7"..self.label..":")
	self.DropDownControl:Draw(viewPort)
	if self.otherDragSource then
		if self.otherDragTargeting then
			SetDrawColor(0.2, 1.0, 0.35, 0.30)
			DrawImage(nil, x + 1, y + 1, width - 2, height - 2)
			SetDrawColor(0.3, 1.0, 0.45, 1)
		else
			SetDrawColor(0.2, 0.8, 0.3, 0.85)
		end
		DrawImage(nil, x, y, width, 1)
		DrawImage(nil, x, y + height - 1, width, 1)
		DrawImage(nil, x, y, 1, height)
		DrawImage(nil, x + width - 1, y, 1, height)
		SetDrawColor(1, 1, 1, 1)
	elseif self.otherDragInvalid then
		SetDrawColor(0.95, 0.25, 0.25, 0.26)
		DrawImage(nil, x + 1, y + 1, width - 2, height - 2)
		SetDrawColor(1.0, 0.3, 0.3, 1)
		DrawImage(nil, x, y, width, 1)
		DrawImage(nil, x, y + height - 1, width, 1)
		DrawImage(nil, x, y, 1, height)
		DrawImage(nil, x + width - 1, y, 1, height)
		SetDrawColor(1, 1, 1, 1)
	end
	self:DrawControls(viewPort)
	if self.selDragActive and self.dragValue then
		local cursorX, cursorY = GetCursorPos()
		local title = (colorCodes[self.dragValue.rarity] or "^7") .. (self.dragValue.title or self.dragValue.name or "Item")
		local hint = ""
		if self.dragTarget then
			local targetLabel = self.dragTarget.label or "Target"
			hint = colorCodes.POSITIVE .. " -> " .. targetLabel
		elseif self.dragInvalidTarget then
			local invLabel = self.dragInvalidTarget.label or "Slot"
			hint = colorCodes.NEGATIVE .. " (Incompatible: " .. invLabel .. ")"
		else
			hint = " ^8(Drop on compatible slot)"
		end
		local ghostText = title .. hint
		local boxW = m_max(180, (DrawStringWidth(14, "VAR", ghostText) or 120) + 16)
		local gx = cursorX + 12
		local gy = cursorY + 12
		SetDrawLayer(nil, 100)
		SetDrawColor(0.08, 0.10, 0.14, 0.92)
		DrawImage(nil, gx, gy, boxW, 22)
		if self.dragTarget then
			SetDrawColor(0.25, 0.95, 0.45, 1)
		elseif self.dragInvalidTarget then
			SetDrawColor(0.95, 0.30, 0.30, 1)
		else
			SetDrawColor(0.65, 0.70, 0.80, 1)
		end
		DrawImage(nil, gx, gy, boxW, 1)
		DrawImage(nil, gx, gy + 21, boxW, 1)
		DrawImage(nil, gx, gy, 1, 22)
		DrawImage(nil, gx + boxW - 1, gy, 1, 22)
		DrawString(gx + 8, gy + 4, "LEFT", 14, "VAR", ghostText)
		SetDrawLayer(nil, 0)
	end
	if not main.popups[1] and self.nodeId and (self.dropped or (self:IsMouseOver() and (self.otherDragSource or not self.itemsTab.selControl))) then
		local width = 308
		local height = 280
		local viewerY
		if self.DropDownControl.dropUp and self.DropDownControl.dropped then
			viewerY = y + 20
		else
			viewerY = m_min(y - height - 4, viewPort.y + viewPort.height - height)
		end
		itemSlotHelper.DrawViewer(self.itemsTab, self.nodeId, x, viewerY, width, height)
	end
end

function ItemSlotClass:OnKeyDown(key)
	if not self:IsShown() then
		return
	end
	if (self.dragPending or self.selDragActive) and (key == "ESCAPE" or key == "RIGHTBUTTON") then
		self:CancelSlotDrag()
		return
	end
	local mOverControl = self:GetMouseOverControl()
	-- Notes don't care if the item slot is enabled or not
	if mOverControl and mOverControl == self.controls.noteButton then
		return mOverControl:OnKeyDown(key)
	end
	if mOverControl and mOverControl == self.controls.activate and self:IsEnabled() then
		return mOverControl:OnKeyDown(key)
	end
	if key == "LEFTBUTTON" and not self.dropped and self.selItemId and self.selItemId > 0 and self.itemsTab.items[self.selItemId] then
		local mOver, mOverComp = self:IsMouseOver()
		if mOver and (mOverComp == "BODY" or mOverComp == nil) then
			self.dragPending = true
			self.selDragActive = false
			self.dragStartX, self.dragStartY = GetCursorPos()
			return self
		end
	end
	if not self:IsEnabled() then
		return
	end
	if not self.dropped and not self:IsMouseOver() and key:match("BUTTON") then
		return
	end
	local ret = self.DropDownControl:OnKeyDown(key)
	if self.dropped then
		self:UpdateEquippedDetails()
	end
	return ret
end

function ItemSlotClass:OnKeyUp(key)
	if self.selDragActive or self.dragPending then
		if key == "LEFTBUTTON" then
			if self.selDragActive then
				self:FinishSlotDrag()
				return
			else
				self.dragPending = false
				if self:IsShown() and self:IsEnabled() and self:IsMouseOver() then
					self.dropped = true
					self:ScrollSelIntoView()
					self:UpdateEquippedDetails()
				end
				if self.dropped then
					return self
				end
				return nil
			end
		elseif key == "RIGHTBUTTON" or key == "ESCAPE" then
			self:CancelSlotDrag()
			return
		end
	end
	if not self:IsShown() or not self:IsEnabled() then
		return
	end
	return self.DropDownControl:OnKeyUp(key)
end

function ItemSlotClass:OnHoverKeyUp(key)
	if itemLib.wiki.matchesKey(key) then
		local index = self.DropDownControl:GetHoverIndex()
		if index then
			local itemIndex = self.items[index]
			local item = self.itemsTab.items[itemIndex]

			if item then
				itemLib.wiki.openItem(item)
			end
		end
	end
end