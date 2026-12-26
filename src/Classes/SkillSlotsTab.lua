-- Path of Building
--
-- Module: Skill Slots Tab
-- Authentic Path of Exile 2 in-game Skills ("G" screen) visual socket board
-- with real PoE 2 gem art, 5-socket linked support chains, live Gem Cutter,
-- and real-time gear/tree DPS & Poison calculations.
--
local pairs = pairs
local ipairs = ipairs
local t_insert = table.insert
local t_remove = table.remove
local t_sort = table.sort
local m_min = math.min
local m_max = math.max
local m_floor = math.floor
local m_abs = math.abs
local s_format = string.format

local GemTooltip = LoadModule("Classes/GemTooltip")

local SUPPORT_FILTERS = {
	{ label = "All Compatible", id = "COMPAT" },
	{ label = "Dexterity (Green)", id = "DEX" },
	{ label = "Strength (Red)", id = "STR" },
	{ label = "Intelligence (Blue)", id = "INT" },
	{ label = "Lineage (Unique)", id = "LINEAGE" },
	{ label = "All Supports (incl. Incompat)", id = "ALL" },
}

local ACTIVE_FILTERS = {
	{ label = "All Active & Spirit Gems", id = "ALL" },
	{ label = "Dexterity (Green)", id = "DEX" },
	{ label = "Strength (Red)", id = "STR" },
	{ label = "Intelligence (Blue)", id = "INT" },
	{ label = "Spirit / Persistent Buffs", id = "SPIRIT" },
	{ label = "Bow & Crossbow Skills", id = "BOW" },
}

local ATTR_PALETTE = {
	[1] = { r = 0.78, g = 0.22, b = 0.22, hr = 1.00, hg = 0.50, hb = 0.48, code = colorCodes.STRENGTH, tag = "Str" },
	[2] = { r = 0.18, g = 0.70, b = 0.35, hr = 0.48, hg = 0.98, hb = 0.65, code = colorCodes.DEXTERITY, tag = "Dex" },
	[3] = { r = 0.22, g = 0.48, b = 0.94, hr = 0.56, hg = 0.76, hb = 1.00, code = colorCodes.INTELLIGENCE, tag = "Int" },
	LINEAGE = { r = 0.84, g = 0.63, b = 0.22, hr = 1.00, hg = 0.88, hb = 0.52, code = colorCodes.UNIQUE, tag = "Lineage" },
	NEUTRAL = { r = 0.62, g = 0.65, b = 0.72, hr = 0.88, hg = 0.90, hb = 0.95, code = colorCodes.GEM, tag = "Gem" },
}

-- Shared lazy texture cache
local uiAssets
local skillAssetMap

local function ensureUIAssets()
	if uiAssets then
		return uiAssets
	end
	uiAssets = { }
	local paths = {
		skillFrame = "Assets/skillpanelskilliconframe.png",
		gemHeader = "Assets/gemhovertitle.png",
		gemHeaderUnique = "Assets/gemhovertitleunique.png",
		gemSeparator = "Assets/itemsseparatorgem.png",
		gemModBg = "Assets/gemhovermodbg.png",
		ring = "Assets/small_ring.png",
	}
	for k, path in pairs(paths) do
		local h = NewImageHandle()
		h:Load(path)
		local w, hh = h:ImageSize()
		uiAssets[k] = { handle = h, found = (w or 0) > 0, w = w or 0, h = hh or 0 }
	end
	return uiAssets
end

local function getSkillAsset(name)
	if not name or name == "" or not data or not data.skillAssets then
		return nil
	end
	if not skillAssetMap then
		skillAssetMap = { }
		for file, fileInfo in pairs(data.skillAssets.ddsCoords or { }) do
			local handle = NewImageHandle()
			handle:Load("Data/Skills/" .. file, "CLAMP")
			local w, h = handle:ImageSize()
			for assetName, posData in pairs(fileInfo) do
				local asset = {
					found = (w or 0) > 0,
					handle = handle,
					width = w or 0,
					height = h or 0,
				}
				skillAssetMap[assetName] = applyDDSCoords(asset, posData, w or 1, h or 1)
			end
		end
	end
	local entry = skillAssetMap[name]
	if entry and entry.found then
		return entry
	end
	return nil
end

local function getEffectiveOutputDps(o)
	if not o then return 0, false end
	local minO = o.Minion
	local minDps = minO and m_max(minO.CombinedDPS or 0, minO.TotalDPS or 0, minO.TotalDotDPS or 0, minO.AverageDamage or 0) or 0
	local playerDps = m_max(o.CombinedDPS or 0, o.TotalDPS or 0, o.TotalDotDPS or 0)
	if playerDps <= 0 and minDps > 0 then
		return minDps, true
	end
	if playerDps <= 0 and (o.AverageDamage or 0) > 0 then
		return o.AverageDamage, false
	end
	return playerDps, false
end

local function fmtCompact(n)
	n = tonumber(n) or 0
	local absN = m_abs(n)
	if absN >= 1e6 then
		return s_format("%.2fM", n / 1e6)
	elseif absN >= 1e4 then
		return s_format("%.1fk", n / 1e3)
	elseif absN >= 1e3 then
		return s_format("%.2fk", n / 1e3)
	elseif absN >= 100 then
		return s_format("%.0f", n)
	elseif absN >= 10 then
		return s_format("%.1f", n)
	else
		return s_format("%.2f", n)
	end
end

local function fmtSignedPct(v)
	v = tonumber(v) or 0
	if m_abs(v) < 0.05 then
		return "^80.0%"
	end
	local col = v > 0 and colorCodes.POSITIVE or colorCodes.NEGATIVE
	return s_format("%s%+.1f%%", col, v)
end

local function truncStr(s, maxChars)
	s = tostring(s or "")
	if #s <= maxChars then
		return s
	end
	-- UTF-8 safe truncation so multi-byte characters are never split mid-sequence
	local limit = m_max(1, maxChars - 1)
	local i, count, lastEnd = 1, 0, 0
	local len = #s
	while i <= len do
		local b = s:byte(i) or 0
		local step = 1
		if b >= 0xF0 then step = 4
		elseif b >= 0xE0 then step = 3
		elseif b >= 0xC0 then step = 2
		end
		if i + step - 1 > len then break end
		count = count + 1
		if count > limit then
			return s:sub(1, lastEnd) .. "."
		end
		lastEnd = i + step - 1
		i = lastEnd + 1
	end
	return s
end

local function buildSkillPartOptions(grp, activeGem, ge)
	local opts = { }
	local curIdx = 1
	local curActiveIdx = (grp and grp.mainActiveSkill) or 1
	local dsl = grp and grp.displaySkillList
	if dsl and #dsl > 1 then
		for ai, sk in ipairs(dsl) do
			local ae = sk and sk.activeEffect
			local sge = ae and ae.grantedEffect
			local srcInst = ae and ae.srcInstance
			local sname = (sge and sge.name) or ("Skill " .. ai)
			local sets = (sge and sge.statSets) or { }
			local curSS = (srcInst and srcInst.statSet and sge and srcInst.statSet[sge.id])
				or (ae and ae.statSet and ae.statSet.index) or 1
			if #sets > 1 then
				for si, ss in ipairs(sets) do
					t_insert(opts, {
						label = s_format("%s: %s", truncStr(sname, 12), ss.label or ("Part " .. si)),
						activeSkillIdx = ai,
						statSetIdx = si,
						grantedEffectId = sge and sge.id,
						srcInstance = srcInst,
					})
					if ai == curActiveIdx and si == curSS then
						curIdx = #opts
					end
				end
			else
				t_insert(opts, {
					label = sname,
					activeSkillIdx = ai,
					statSetIdx = 1,
					grantedEffectId = sge and sge.id,
					srcInstance = srcInst,
				})
				if ai == curActiveIdx then
					curIdx = #opts
				end
			end
		end
	elseif ge and ge.statSets and #ge.statSets > 1 then
		local ae = dsl and dsl[1] and dsl[1].activeEffect
		local curStatSet = (activeGem and activeGem.statSet and activeGem.statSet[ge.id])
			or (ae and ae.statSet and ae.statSet.index) or 1
		for si, ss in ipairs(ge.statSets) do
			t_insert(opts, {
				label = ss.label or ("Part " .. si),
				activeSkillIdx = 1,
				statSetIdx = si,
				grantedEffectId = ge.id,
				srcInstance = activeGem,
			})
			if si == curStatSet then
				curIdx = #opts
			end
		end
	else
		t_insert(opts, {
			label = (ge and ge.statSets and ge.statSets[1] and ge.statSets[1].label) or "Single Part",
			activeSkillIdx = 1,
			statSetIdx = 1,
			grantedEffectId = ge and ge.id,
			srcInstance = activeGem,
		})
	end
	return opts, curIdx
end

local function isBetaGem(gemData, grantedEffect)
	local ge = grantedEffect or (gemData and gemData.grantedEffect)
	return (gemData and gemData.isBeta == true) or (ge and (ge.isBeta == true or ge.legacy == true)) or false
end

local function makeMonogram(name)
	name = tostring(name or ""):gsub(" Support$", "")
	local words = { }
	for w in name:gmatch("[%w]+") do
		t_insert(words, w)
	end
	if #words >= 2 then
		return (words[1]:sub(1, 1) .. words[2]:sub(1, 1)):upper()
	elseif #words == 1 then
		return words[1]:sub(1, 2):upper()
	end
	return "?"
end

local function getGemPalette(gemData, grantedEffect)
	local ge = grantedEffect or (gemData and gemData.grantedEffect)
	if ge and ge.isLineage then
		return ATTR_PALETTE.LINEAGE
	end
	local c = ge and ge.color
	if c and ATTR_PALETTE[c] then
		return ATTR_PALETTE[c]
	end
	if gemData and gemData.tags then
		if gemData.tags.strength then return ATTR_PALETTE[1] end
		if gemData.tags.dexterity then return ATTR_PALETTE[2] end
		if gemData.tags.intelligence then return ATTR_PALETTE[3] end
	end
	return ATTR_PALETTE.NEUTRAL
end

local function getGrantedEffect(gemInstance)
	if not gemInstance then return nil end
	return gemInstance.grantedEffect or (gemInstance.gemData and gemInstance.gemData.grantedEffect)
end

-- Separates a PoB2 socketGroup into its primary active gem and its ordered support gem slots.
local function splitSocketGroup(socketGroup)
	local activeGem = nil
	local activeListIdx = nil
	local supports = { }
	if not socketGroup then
		return nil, nil, supports
	end
	-- Find active gem in gemList first
	for i, g in ipairs(socketGroup.gemList or { }) do
		local ge = getGrantedEffect(g)
		if ge and ge.support then
			t_insert(supports, { gem = g, listIdx = i, ge = ge })
		elseif not activeGem then
			activeGem = g
			activeListIdx = i
		end
	end
	-- For weapon/item-granted skills, the active gem may live in displayGemList[1]
	if not activeGem and socketGroup.displayGemList then
		for _, g in ipairs(socketGroup.displayGemList) do
			local ge = getGrantedEffect(g)
			if ge and not ge.support then
				activeGem = g
				break
			end
		end
	end
	return activeGem, activeListIdx, supports
end

local function getSpiritReservation(activeGem, ge)
	if not ge then return 0 end
	local lvl = (activeGem and activeGem.level) or 1
	local lvlData = ge.levels and (ge.levels[lvl] or ge.levels[1])
	if lvlData and lvlData.spiritReservationFlat and lvlData.spiritReservationFlat > 0 then
		return lvlData.spiritReservationFlat
	end
	if ge.baseFlags and ge.baseFlags.persistent and lvlData and lvlData.cost and lvlData.cost.Spirit then
		return lvlData.cost.Spirit
	end
	return 0
end

local function drawRectBorder(x, y, w, h, r, g, b, a, thickness)
	thickness = thickness or 1
	SetDrawColor(r, g, b, a or 1)
	DrawImage(nil, x, y, w, thickness)
	DrawImage(nil, x, y + h - thickness, w, thickness)
	DrawImage(nil, x, y, thickness, h)
	DrawImage(nil, x + w - thickness, y, thickness, h)
end

local function drawDiamond(cx, cy, r, cr, cg, cb, ca)
	SetDrawColor(cr, cg, cb, ca or 1)
	DrawImageQuad(nil,
		cx, cy - r,
		cx + r, cy,
		cx, cy + r,
		cx - r, cy
	)
end

local function drawDiamondTopFacet(cx, cy, r, cr, cg, cb, ca)
	SetDrawColor(cr, cg, cb, ca or 1)
	DrawImageQuad(nil,
		cx, cy - r,
		cx + r * 0.55, cy - r * 0.15,
		cx, cy + r * 0.12,
		cx - r * 0.82, cy - r * 0.05
	)
end

local function pointInRect(px, py, x, y, w, h)
	return px >= x and px <= x + w and py >= y and py <= y + h
end

--------------------------------------------------------------------------------
-- Custom Gem Cutter ListControl (sortable by clicking headers!)
--------------------------------------------------------------------------------
---@class SkillCutterListControl: ListControl
local SkillCutterListClass = newClass("SkillCutterListControl", "ListControl")

function SkillCutterListClass:SkillCutterListControl(anchor, rect, tab)
	self:ListControl(anchor, rect, 20, "VERTICAL", false, tab.cutterDisplayRows)
	self.tab = tab
	self.colList = {
		{ width = 165, label = function() return tab:GetCutterColLabel(1) end, sortable = true },
		{ width = 68, label = function() return tab:GetCutterColLabel(2) end, sortable = true },
		{ width = 68, label = function() return tab:GetCutterColLabel(3) end, sortable = true },
		{ width = 62, label = function() return tab:GetCutterColLabel(4) end, sortable = true },
	}
	self.colLabels = true
	return self
end

function SkillCutterListClass:ReSort(colIndex)
	self.tab:ToggleCutterSort(colIndex)
end

function SkillCutterListClass:GetRowValue(column, index, row)
	if not row then return "" end
	if column == 1 then return row.col1 or ""
	elseif column == 2 then return row.col2 or ""
	elseif column == 3 then return row.col3 or ""
	elseif column == 4 then return row.col4 or ""
	end
	return ""
end

function SkillCutterListClass:OnSelClick(index, row, doubleClick)
	if doubleClick and row then
		self.tab:CommitSelectedCutterGem(row)
	end
end

function SkillCutterListClass:OnKeyDown(key, doubleClick)
	if not self:IsShown() or not self:IsEnabled() then
		return
	end
	local cursorX, cursorY = GetCursorPos()
	local hoverRow = (key == "LEFTBUTTON" and not doubleClick) and self:GetHoverValue() or nil
	local ret = self.ListControl.OnKeyDown(self, key, doubleClick)
	if key == "LEFTBUTTON" and not doubleClick and hoverRow and hoverRow.gemData and self.tab then
		self.tab:BeginDrag("CUTTER_GEM", {
			gemData = hoverRow.gemData,
			level = hoverRow.level or 1,
			quality = hoverRow.quality or 0,
			cutterMode = self.tab.cutterMode,
			startX = cursorX,
			startY = cursorY,
		})
	end
	return ret
end

function SkillCutterListClass:AddValueTooltip(tooltip, index, row)
	if self.tab and self.tab.dragState and self.tab.dragState.active then
		tooltip:Clear()
		return
	end
	if not row or not row.gemData then return end
	if tooltip:CheckForUpdate(row.gemData.id, self.tab.cutterMode, self.tab.selectedGroupIdx, self.tab.selectedSocketSlot, self.tab.build.outputRevision) then
		tooltip:Clear()
		local previewInst = {
			gemId = row.gemData.id,
			skillId = row.gemData.grantedEffectId,
			nameSpec = row.gemData.name,
			gemData = row.gemData,
			level = row.level or 1,
			quality = row.quality or 0,
			enabled = true,
			count = 1,
		}
		GemTooltip.AddGemTooltip(tooltip, self.tab.build, previewInst, { includeQualityRange = false })
		if self.tab.cutterMode == "SUPPORT" and row.compat then
			local compareOut = self.tab:CalcAccurateSupportCompare(row)
			if compareOut and self.tab.lastCutterBase then
				tooltip:AddSeparator(10)
				local actionText = self.tab.isReplacingFilledSocket
					and "^7Swapping into this socket will give you:"
					or "^7Slotting this gem will give you:"
				self.tab.build:AddStatComparesToTooltip(tooltip, self.tab.lastCutterBase, compareOut, actionText)
			end
		elseif row.incompatReason then
			tooltip:AddSeparator(10)
			tooltip:AddLine(16, colorCodes.NEGATIVE .. row.incompatReason)
		end
	end
end

--------------------------------------------------------------------------------
-- Main SkillSlotsTab Class
--------------------------------------------------------------------------------
---@class SkillSlotsTab: ControlHost, Control
local SkillSlotsTabClass = newClass("SkillSlotsTab", "ControlHost", "Control")

function SkillSlotsTabClass:SkillSlotsTab(build)
	self:ControlHost()
	self:Control()

	self.build = build
	self.selectedGroupIdx = build.mainSocketGroup or 1
	self.selectedSocketSlot = nil -- 1..6 when a support socket on selectedGroupIdx is targeted
	self.cutterMode = "SUPPORT" -- "SUPPORT" or "ACTIVE"
	self.supportFilterIdx = 1
	self.activeFilterIdx = 1
	self.skillSearchText = ""
	self.cutterSearchText = ""
	self.cutterSortCol = 2
	self.cutterSortDesc = true
	self.cutterFilterMode = "SUPPORT"

	-- Cached calculation results
	self.metricsRev = -1
	self.groupMetrics = { }
	self.cutterCacheKey = nil
	self.cutterAllRows = { }
	self.cutterDisplayRows = { }
	self.lastCutterBase = nil
	self.isReplacingFilledSocket = false
	self.lastPartGroup = nil
	self.lastPartRevision = -1

	-- Hitboxes rebuilt each Draw() for crisp interactive PoE 2 socket canvas
	self.hitZones = { }
	self.hoverTooltip = new("Tooltip"):Tooltip()
	self.dragState = nil
	self.boardRect = nil

	-- Top Header Controls
	self.controls.skillSearch = new("EditControl"):EditControl(nil, { 0, 0, 170, 22 }, "", "Filter skills...", nil, 40, function(buf)
		self.skillSearchText = (buf or ""):lower()
	end)
	self.controls.cutNewSkillBtn = new("ButtonControl"):ButtonControl(nil, { 0, 0, 136, 22 }, "+ Cut New Skill", function()
		self.cutterMode = "ACTIVE"
		self.selectedSocketSlot = nil
		self.cutterSortCol = 1
		self.cutterSortDesc = false
		self:RefreshCutterList(true)
	end)
	self.controls.refreshBtn = new("ButtonControl"):ButtonControl(nil, { 0, 0, 74, 22 }, "Recalc", function()
		self.metricsRev = -1
		self.cutterCacheKey = nil
		self:RefreshGroupMetrics(true)
		self:RefreshCutterList(true)
	end)

	-- Scrollbar for the PoE 2 Skill Rows Board
	self.controls.boardScroll = new("ScrollBarControl"):ScrollBarControl(nil, { 0, 0, 16, 400 }, 78, "VERTICAL", false)

	-- Right Inspector Controls (Selected Skill Config)
	local hasSelectedGroup = function()
		return self:GetSelectedGroup() ~= nil
	end
	self.controls.lvlMinus = new("ButtonControl"):ButtonControl(nil, { 0, 0, 22, 20 }, "-", function()
		self:AdjustSelectedActiveGem("level", -1)
	end)
	self.controls.lvlMinus.shown = hasSelectedGroup
	self.controls.lvlPlus = new("ButtonControl"):ButtonControl(nil, { 0, 0, 22, 20 }, "+", function()
		self:AdjustSelectedActiveGem("level", 1)
	end)
	self.controls.lvlPlus.shown = hasSelectedGroup
	self.controls.qualMinus = new("ButtonControl"):ButtonControl(nil, { 0, 0, 22, 20 }, "-", function()
		self:AdjustSelectedActiveGem("quality", -5)
	end)
	self.controls.qualMinus.shown = hasSelectedGroup
	self.controls.qualPlus = new("ButtonControl"):ButtonControl(nil, { 0, 0, 22, 20 }, "+", function()
		self:AdjustSelectedActiveGem("quality", 5)
	end)
	self.controls.qualPlus.shown = hasSelectedGroup
	self.controls.partSelect = new("DropDownControl"):DropDownControl(nil, { 0, 0, 140, 20 }, { { label = "Default", index = 1 } }, function(index, value)
		self:SetSelectedSkillPart(value or index)
	end)
	self.controls.partSelect.shown = hasSelectedGroup
	self.controls.partSelect.enabled = function()
		return self.controls.partSelect.list and #self.controls.partSelect.list > 1
	end

	self.controls.btnMakeMain = new("ButtonControl"):ButtonControl(nil, { 0, 0, 88, 20 }, "Set Main", function()
		local grp = self:GetSelectedGroup()
		if grp then
			self.build.mainSocketGroup = self.selectedGroupIdx
			self.build.modFlag = true
			self.build.buildFlag = true
			self.build:OnFrame({ })
			self:RefreshGroupMetrics(true)
			self:RefreshCutterList(true)
		end
	end)
	self.controls.btnMakeMain.shown = hasSelectedGroup
	self.controls.btnToggleEnabled = new("ButtonControl"):ButtonControl(nil, { 0, 0, 74, 20 }, "Enabled", function()
		local grp = self:GetSelectedGroup()
		if grp then
			grp.enabled = not grp.enabled
			self.build.skillsTab:ProcessSocketGroup(grp)
			self.build.skillsTab:AddUndoState()
			self.build.buildFlag = true
			self.build:OnFrame({ })
			self:RefreshGroupMetrics(true)
			self:RefreshCutterList(true)
		end
	end)
	self.controls.btnToggleEnabled.shown = hasSelectedGroup
	self.controls.btnToggleFullDps = new("ButtonControl"):ButtonControl(nil, { 0, 0, 76, 20 }, "Full DPS", function()
		local grp = self:GetSelectedGroup()
		if grp then
			grp.includeInFullDPS = not grp.includeInFullDPS
			self.build.skillsTab:AddUndoState()
			self.build.buildFlag = true
			self.build:OnFrame({ })
			self:RefreshGroupMetrics(true)
		end
	end)
	self.controls.btnToggleFullDps.shown = hasSelectedGroup
	self.controls.btnWeaponSet = new("ButtonControl"):ButtonControl(nil, { 0, 0, 74, 20 }, "Set: Both", function()
		self:CycleSelectedWeaponSet()
	end)
	self.controls.btnWeaponSet.shown = hasSelectedGroup
	self.controls.btnDeleteSkill = new("ButtonControl"):ButtonControl(nil, { 0, 0, 62, 20 }, "Delete", function()
		self:DeleteSkillGroup(self.selectedGroupIdx)
	end)
	self.controls.btnDeleteSkill.shown = hasSelectedGroup
	self.controls.btnDeleteSkill.enabled = function()
		local grp = self:GetSelectedGroup()
		return grp ~= nil and grp.source == nil
	end

	-- Right Gem Cutter Controls
	self.controls.cutterModeSwitch = new("ButtonControl"):ButtonControl(nil, { 0, 0, 128, 20 }, "+ New Active Skill", function()
		if self.cutterMode == "SUPPORT" then
			self.cutterMode = "ACTIVE"
			self.selectedSocketSlot = nil
			self.cutterSortCol = 1
			self.cutterSortDesc = false
		else
			self.cutterMode = "SUPPORT"
			self.cutterSortCol = 2
			self.cutterSortDesc = true
		end
		self:RefreshCutterList(true)
	end)
	self.controls.cutterSearch = new("EditControl"):EditControl(nil, { 0, 0, 170, 20 }, "", "Search gems / tags...", nil, 48, function(buf)
		self.cutterSearchText = (buf or ""):lower()
		self:ApplyCutterFilterAndSort()
	end)
	self.controls.cutterFilter = new("DropDownControl"):DropDownControl(nil, { 0, 0, 165, 20 }, { unpack(SUPPORT_FILTERS) }, function(index, value)
		if self.cutterMode == "SUPPORT" then
			self.supportFilterIdx = index
			-- Rebuild if switching to/from "ALL" (which includes incompatible supports)
			self:RefreshCutterList(true)
		else
			self.activeFilterIdx = index
			self:ApplyCutterFilterAndSort()
		end
	end)

	self.controls.cutterList = new("SkillCutterListControl"):SkillCutterListControl(nil, { 0, 0, 360, 260 }, self)
	self.controls.showBetaGems = new("CheckBoxControl"):CheckBoxControl(nil, { 0, 0, 16 }, "^xC8B084Show Beta gems", function(state)
		if self.build.skillsTab then
			self.build.skillsTab.showLegacyGems = state
			if self.build.skillsTab.controls and self.build.skillsTab.controls.showLegacyGems then
				self.build.skillsTab.controls.showLegacyGems.state = state
			end
		end
		self.cutterCacheKey = nil
		self:RefreshCutterList(true)
	end, "Include pre-1.0 Beta gems that are no longer available in Path of Building / PoE 2 1.0.", self.build.skillsTab and self.build.skillsTab.showLegacyGems == true)
	self.controls.showBetaGems.labelRight = true

	self.controls.btnSlotGem = new("ButtonControl"):ButtonControl(nil, { 0, 0, 152, 22 }, "Slot Support Gem", function()
		local row = self.controls.cutterList.selValue
		if row then
			self:CommitSelectedCutterGem(row)
		end
	end)
	self.controls.btnSlotGem.enabled = function()
		return self.controls.cutterList.selValue ~= nil
	end
	self.controls.btnToggleSocketGem = new("ButtonControl"):ButtonControl(nil, { 0, 0, 96, 22 }, "Toggle On/Off", function()
		if self.selectedSocketSlot then
			self:ToggleSupportSocket(self.selectedGroupIdx, self.selectedSocketSlot)
		end
	end)
	self.controls.btnToggleSocketGem.enabled = function()
		return self:GetTargetedSupportEntry() ~= nil
	end
	self.controls.btnRemoveSocketGem = new("ButtonControl"):ButtonControl(nil, { 0, 0, 96, 22 }, "Unsocket Gem", function()
		if self.selectedSocketSlot then
			self:RemoveSupportSocket(self.selectedGroupIdx, self.selectedSocketSlot)
		end
	end)
	self.controls.btnRemoveSocketGem.enabled = function()
		return self:GetTargetedSupportEntry() ~= nil
	end

	return self
end

--------------------------------------------------------------------------------
-- Helpers & Selection State
--------------------------------------------------------------------------------
function SkillSlotsTabClass:GetSelectedGroup()
	local list = self.build.skillsTab and self.build.skillsTab.socketGroupList
	if not list or #list == 0 then
		self.selectedGroupIdx = nil
		return nil
	end
	if not self.selectedGroupIdx or not list[self.selectedGroupIdx] then
		self.selectedGroupIdx = (self.build.mainSocketGroup and list[self.build.mainSocketGroup]) and self.build.mainSocketGroup or 1
	end
	return list[self.selectedGroupIdx]
end

function SkillSlotsTabClass:GetTargetedSupportEntry()
	if self.cutterMode ~= "SUPPORT" or not self.selectedSocketSlot then
		return nil
	end
	local grp = self:GetSelectedGroup()
	if not grp then return nil end
	local _, _, supports = splitSocketGroup(grp)
	return supports[self.selectedSocketSlot]
end

function SkillSlotsTabClass:SelectSkillGroup(groupIdx, socketSlot, makeMain)
	local list = self.build.skillsTab and self.build.skillsTab.socketGroupList
	if not list or not list[groupIdx] then return end
	self.selectedGroupIdx = groupIdx
	self.selectedSocketSlot = socketSlot
	self.cutterMode = "SUPPORT"
	if makeMain and self.build.mainSocketGroup ~= groupIdx then
		self.build.mainSocketGroup = groupIdx
		self.build.modFlag = true
		self.build.buildFlag = true
		self.build:OnFrame({ })
	end
	self.build.skillsTab:SetDisplayGroup(list[groupIdx])
	self:SyncInspectorControls()
	self:RefreshCutterList(false)
end

function SkillSlotsTabClass:SyncInspectorControls()
	local grp = self:GetSelectedGroup()
	if not grp then return end
	local activeGem, _, _ = splitSocketGroup(grp)
	local ge = getGrantedEffect(activeGem)

	-- Update Skill Part dropdown (unified across both multi-effect displaySkillList and statSets!)
	local partList, curIdx = buildSkillPartOptions(grp, activeGem, ge)
	self.controls.partSelect:SetList(partList)
	self.controls.partSelect.selIndex = curIdx

	-- Update toggle button labels (ASCII-safe for PoB2 font)
	local compactBtns = (self.lastRightW ~= nil and self.lastRightW < 380)
	self.controls.btnMakeMain.label = (self.build.mainSocketGroup == self.selectedGroupIdx)
		and (compactBtns and "^xE8C872*Main" or "^xE8C872* Main")
		or (compactBtns and "Main" or "Set Main")
	self.controls.btnToggleEnabled.label = grp.enabled
		and (colorCodes.POSITIVE .. (compactBtns and "On" or "Enabled"))
		or (colorCodes.NEGATIVE .. (compactBtns and "Off" or "Disabled"))
	self.controls.btnToggleFullDps.label = grp.includeInFullDPS
		and (colorCodes.POSITIVE .. (compactBtns and "Full" or "Full DPS"))
		or (compactBtns and "Full" or "Full DPS")
	local wsLabel = self.build.skillsTab:GetSocketGroupWeaponSetLabel(grp)
	self.controls.btnWeaponSet.label = compactBtns and wsLabel or ("Set: " .. wsLabel)
	self.controls.btnDeleteSkill.label = compactBtns and "Del" or "Delete"

	-- Level/Quality buttons disabled for item/weapon granted skills
	local canEditGem = activeGem ~= nil and not activeGem.fromItem and not activeGem.fromTree and not (grp.source ~= nil)
	self.controls.lvlMinus.enabled = canEditGem
	self.controls.lvlPlus.enabled = canEditGem
	self.controls.qualMinus.enabled = canEditGem
	self.controls.qualPlus.enabled = canEditGem
	if self.controls.showBetaGems and self.build.skillsTab then
		self.controls.showBetaGems.state = self.build.skillsTab.showLegacyGems == true
	end
end

--------------------------------------------------------------------------------
-- Live Skill / Socket Editing Mutations (100% synced with SkillsTab & XML)
--------------------------------------------------------------------------------
function SkillSlotsTabClass:CommitAndRecalc(grp, refreshCutter)
	local skillsTab = self.build.skillsTab
	if grp then
		skillsTab:ProcessSocketGroup(grp)
		skillsTab:SetDisplayGroup(grp)
	end
	skillsTab:AddUndoState()
	self.build.modFlag = true
	self.build.buildFlag = true
	self.build:OnFrame({ })
	self.metricsRev = -1
	self:RefreshGroupMetrics(true)
	self:SyncInspectorControls()
	if refreshCutter ~= false then
		self.cutterCacheKey = nil
		self:RefreshCutterList(true)
	end
end

function SkillSlotsTabClass:AdjustSelectedActiveGem(field, delta)
	local grp = self:GetSelectedGroup()
	if not grp or grp.source ~= nil then return end
	local activeGem = splitSocketGroup(grp)
	if not activeGem or activeGem.fromItem or activeGem.fromTree then return end
	if field == "level" then
		local maxLvl = (activeGem.gemData and activeGem.gemData.naturalMaxLevel or 20) + 1
		activeGem.level = m_max(1, m_min(maxLvl, (activeGem.level or 1) + delta))
	elseif field == "quality" then
		activeGem.quality = m_max(0, m_min(23, (activeGem.quality or 0) + delta))
	end
	self:CommitAndRecalc(grp, true)
end

function SkillSlotsTabClass:SetSelectedSkillPart(partIdxOrOpt)
	local grp = self:GetSelectedGroup()
	if not grp then return end
	local activeGem = splitSocketGroup(grp)
	local ge = getGrantedEffect(activeGem)
	local opt
	if type(partIdxOrOpt) == "table" then
		opt = partIdxOrOpt
	else
		local list = self.controls.partSelect and self.controls.partSelect.list
		opt = list and list[partIdxOrOpt]
	end
	if opt then
		if opt.activeSkillIdx then
			grp.mainActiveSkill = opt.activeSkillIdx
			grp.mainActiveSkillCalcs = opt.activeSkillIdx
		end
		local inst = opt.srcInstance or activeGem
		local geId = opt.grantedEffectId or (ge and ge.id)
		if inst and geId and opt.statSetIdx then
			inst.statSet = inst.statSet or { }
			inst.statSetCalcs = inst.statSetCalcs or { }
			inst.statSet[geId] = opt.statSetIdx
			inst.statSetCalcs[geId] = opt.statSetIdx
		end
		self:CommitAndRecalc(grp, true)
		return
	end
	if not activeGem or not ge or not ge.statSets or not ge.statSets[partIdxOrOpt] then return end
	activeGem.statSet = activeGem.statSet or { }
	activeGem.statSetCalcs = activeGem.statSetCalcs or { }
	activeGem.statSet[ge.id] = partIdxOrOpt
	activeGem.statSetCalcs[ge.id] = partIdxOrOpt
	self:CommitAndRecalc(grp, true)
end

function SkillSlotsTabClass:CycleSkillPart(groupIdx)
	local list = self.build.skillsTab.socketGroupList
	local grp = list and list[groupIdx]
	if not grp then return end
	local activeGem = splitSocketGroup(grp)
	local ge = getGrantedEffect(activeGem)
	local opts, curIdx = buildSkillPartOptions(grp, activeGem, ge)
	if #opts <= 1 then return end
	local nxt = opts[(curIdx % #opts) + 1]
	self.selectedGroupIdx = groupIdx
	self:SetSelectedSkillPart(nxt)
end

function SkillSlotsTabClass:CycleSelectedWeaponSet()
	local grp = self:GetSelectedGroup()
	if not grp then return end
	if grp.forcedBoth or self.build.skillsTab:IsSocketGroupWeaponSetLocked(grp) then
		return
	end
	local s1 = grp.set1 ~= false
	local s2 = grp.set2 ~= false
	if s1 and s2 then
		grp.set1 = true; grp.set2 = false
	elseif s1 and not s2 then
		grp.set1 = false; grp.set2 = true
	else
		grp.set1 = true; grp.set2 = true
	end
	self:CommitAndRecalc(grp, true)
end

function SkillSlotsTabClass:ToggleSupportSocket(groupIdx, socketSlot)
	local grp = self.build.skillsTab.socketGroupList[groupIdx]
	if not grp then return end
	local _, _, supports = splitSocketGroup(grp)
	local entry = supports[socketSlot]
	if not entry or not entry.gem then return end
	entry.gem.enabled = not entry.gem.enabled
	self.selectedGroupIdx = groupIdx
	self.selectedSocketSlot = socketSlot
	self:CommitAndRecalc(grp, true)
end

function SkillSlotsTabClass:RemoveSupportSocket(groupIdx, socketSlot)
	local grp = self.build.skillsTab.socketGroupList[groupIdx]
	if not grp then return end
	local _, _, supports = splitSocketGroup(grp)
	local entry = supports[socketSlot]
	if not entry or not entry.listIdx then return end
	t_remove(grp.gemList, entry.listIdx)
	self.selectedGroupIdx = groupIdx
	-- Keep targeting the now-empty slot (or next open slot) so user can immediately slot a replacement!
	self.selectedSocketSlot = m_min(socketSlot, 5)
	self.cutterMode = "SUPPORT"
	self:CommitAndRecalc(grp, true)
end

function SkillSlotsTabClass:SlotSupportGem(groupIdx, socketSlot, gemData)
	local grp = self.build.skillsTab.socketGroupList[groupIdx]
	if not grp or not gemData then return false end
	local _, _, supports = splitSocketGroup(grp)
	local existing = socketSlot and supports[socketSlot]
	local ok = self:ValidateSupportForGroup(gemData, groupIdx, existing and socketSlot or nil)
	if not ok then return false end
	local skillsTab = self.build.skillsTab
	local newGem = {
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
		corruptLevel = 0,
		corrupted = false,
	}
	if existing and existing.listIdx then
		-- Replace the targeted support gem in-place!
		grp.gemList[existing.listIdx] = newGem
		self.selectedSocketSlot = socketSlot
	else
		-- Append into the next available support socket
		t_insert(grp.gemList, newGem)
		local newSlot = #supports + 1
		-- Advance target to next empty socket if < 5 so rapid slotting feels effortless!
		self.selectedSocketSlot = (newSlot < 5) and (newSlot + 1) or newSlot
	end
	self.selectedGroupIdx = groupIdx
	self:CommitAndRecalc(grp, true)
	return true
end

function SkillSlotsTabClass:AddNewActiveSkill(gemData, insertIdx)
	if not gemData then return false end
	local skillsTab = self.build.skillsTab
	local list = skillsTab.socketGroupList
	local activeInst = {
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
		corruptLevel = 0,
		corrupted = false,
	}
	local newGroup = {
		label = "",
		enabled = true,
		includeInFullDPS = false,
		gemList = { activeInst },
	}
	local dstIdx = insertIdx and m_max(1, m_min(#list + 1, insertIdx)) or (#list + 1)
	t_insert(list, dstIdx, newGroup)
	if self.build.mainSocketGroup and self.build.mainSocketGroup >= dstIdx then
		self.build.mainSocketGroup = self.build.mainSocketGroup + 1
	end
	if self.build.calcsTab and self.build.calcsTab.input and self.build.calcsTab.input.skill_number and self.build.calcsTab.input.skill_number >= dstIdx then
		self.build.calcsTab.input.skill_number = self.build.calcsTab.input.skill_number + 1
	end
	self.selectedGroupIdx = dstIdx
	self.selectedSocketSlot = 1 -- Ready to immediately slot Support #1!
	self.cutterMode = "SUPPORT"
	self.cutterSortCol = 2
	self.cutterSortDesc = true
	self:CommitAndRecalc(newGroup, true)
	-- Scroll new skill row into view if appended at end
	if dstIdx == #list then
		local totalH = #list * 80
		if self.controls.boardScroll and self.controls.boardScroll.enabled then
			self.controls.boardScroll:SetOffset(totalH)
		end
	end
	return true
end

function SkillSlotsTabClass:DeleteSkillGroup(groupIdx)
	local list = self.build.skillsTab.socketGroupList
	local grp = list and list[groupIdx]
	if not grp or grp.source ~= nil then return end
	t_remove(list, groupIdx)
	if self.build.mainSocketGroup == groupIdx then
		self.build.mainSocketGroup = m_max(1, m_min(#list, groupIdx))
	elseif self.build.mainSocketGroup > groupIdx then
		self.build.mainSocketGroup = self.build.mainSocketGroup - 1
	end
	if self.build.calcsTab and self.build.calcsTab.input and self.build.calcsTab.input.skill_number then
		local calcIdx = self.build.calcsTab.input.skill_number
		if calcIdx == groupIdx then
			self.build.calcsTab.input.skill_number = m_max(1, m_min(#list, groupIdx))
		elseif calcIdx > groupIdx then
			self.build.calcsTab.input.skill_number = calcIdx - 1
		end
	end
	self.selectedGroupIdx = (#list > 0) and m_max(1, m_min(#list, groupIdx)) or nil
	self.selectedSocketSlot = nil
	self:CommitAndRecalc(self:GetSelectedGroup(), true)
end

function SkillSlotsTabClass:CommitSelectedCutterGem(row)
	if not row or not row.gemData then return false end
	if self.cutterMode == "ACTIVE" then
		return self:AddNewActiveSkill(row.gemData)
	else
		local grp = self:GetSelectedGroup()
		if not grp then return false end
		local replaceSlot = (self:GetTargetedSupportEntry() ~= nil) and self.selectedSocketSlot or nil
		local ok = self:ValidateSupportForGroup(row.gemData, self.selectedGroupIdx, replaceSlot)
		if not ok then return false end
		return self:SlotSupportGem(self.selectedGroupIdx, self.selectedSocketSlot, row.gemData)
	end
end

--------------------------------------------------------------------------------
-- Live Per-Group Gear & Tree Calculation Engine (Cached by outputRevision)
--------------------------------------------------------------------------------
function SkillSlotsTabClass:RefreshGroupMetrics(force)
	local rev = self.build.outputRevision or 0
	if not force and self.metricsRev == rev then
		return
	end
	self.metricsRev = rev
	wipeTable(self.groupMetrics)

	local skillsTab = self.build.skillsTab
	local list = skillsTab and skillsTab.socketGroupList or { }
	local mainEnv = self.build.calcsTab and self.build.calcsTab.mainEnv
	local calcs = self.build.calcsTab and self.build.calcsTab.calcs
	if not calcs then return end

	for i, grp in ipairs(list) do
		local activeGem, _, supports = splitSocketGroup(grp)
		local ge = getGrantedEffect(activeGem)
		local spiritRes = getSpiritReservation(activeGem, ge)
		local m = {
			combinedDPS = 0,
			hitDPS = 0,
			avgHit = 0,
			poisonDPS = 0,
			poisonMaxStackDPS = 0,
			maxPoisonStacks = 0,
			bleedDPS = 0,
			igniteDPS = 0,
			aftershockChance = 0,
			isMinion = false,
			critChance = 0,
			critMulti = 0,
			speed = 0,
			hitChance = 0,
			manaCost = 0,
			spiritCost = spiritRes,
			isBuffOnly = false,
			invalidSupports = { },
		}

		local env
		if i == self.build.mainSocketGroup and mainEnv and mainEnv.player and mainEnv.player.output then
			env = mainEnv
		else
			local ok, computedEnv = pcall(calcs.initEnv, self.build, "MAIN", {
				mainSocketGroup = i,
				skipWeaponSetContexts = true,
			})
			if ok and computedEnv then
				pcall(calcs.perform, computedEnv)
				env = computedEnv
			end
		end

		if env and env.player and env.player.output then
			local o = env.player.output
			local ms = env.player.mainSkill
			local effDps, isMinion = getEffectiveOutputDps(o)
			local srcO = (isMinion and o.Minion) or o
			m.isMinion = isMinion
			m.combinedDPS = effDps
			m.hitDPS = srcO.TotalDPS or 0
			m.avgHit = srcO.AverageDamage or 0
			m.poisonDPS = srcO.TotalPoisonDPS or srcO.PoisonDPS or 0
			m.poisonMaxStackDPS = srcO.PoisonMaxStackDPS or 0
			m.maxPoisonStacks = srcO.PoisonStacksMax or srcO.PoisonStacks or 1
			m.bleedDPS = srcO.BleedDPS or 0
			m.igniteDPS = srcO.IgniteDPS or 0
			m.aftershockChance = srcO.AftershockChance or 0
			m.critChance = srcO.CritChance or 0
			m.critMulti = srcO.CritMultiplier or 1
			m.speed = srcO.Speed or 0
			m.hitChance = srcO.HitChance or 0
			m.manaCost = o.ManaCost or 0
			m.mainSkill = ms
			if ms and ms.skillData and ms.skillData.spiritReservationFlat and ms.skillData.spiritReservationFlat > 0 then
				m.spiritCost = ms.skillData.spiritReservationFlat
			end
			-- Check each slotted support's compatibility with the active skill
			if ms then
				for sIdx, entry in ipairs(supports) do
					if entry.ge and not calcLib.canGrantedEffectSupportActiveSkill(entry.ge, ms) then
						m.invalidSupports[sIdx] = true
					end
				end
			end
			if m.combinedDPS <= 0 and m.poisonMaxStackDPS <= 0 and m.avgHit <= 0 then
				m.isBuffOnly = true
			end
		end
		self.groupMetrics[i] = m
	end
	self:SyncInspectorControls()
end

--------------------------------------------------------------------------------
-- Live Gem Cutter Engine (Supports + Active/Spirit Skills, Scored with Gear!)
--------------------------------------------------------------------------------
function SkillSlotsTabClass:GetCutterColLabel(col)
	local arrow = ""
	if self.cutterSortCol == col then
		arrow = self.cutterSortDesc and " v" or " ^"
	end
	if self.cutterMode == "ACTIVE" then
		if col == 1 then return "Active / Spirit Gem" .. arrow
		elseif col == 2 then return "Attr" .. arrow
		elseif col == 3 then return "Type / Spirit" .. arrow
		else return "Req" .. arrow
		end
	else
		if col == 1 then return "Support Gem" .. arrow
		elseif col == 2 then return "DPS %" .. arrow
		elseif col == 3 then return (self.cutterCol3Label or "Avg Hit") .. arrow
		else return "Attr" .. arrow
		end
	end
end

function SkillSlotsTabClass:CalcAccurateSupportCompare(row)
	if not row or not row.gemData or not self.lastCutterCalcFunc then
		return row and row.compareOut
	end
	local grp = self:GetSelectedGroup()
	if not grp then return nil end
	local _, _, supports = splitSocketGroup(grp)
	local replaceEntry = self.selectedSocketSlot and supports[self.selectedSocketSlot] or nil
	local replaceListIdx = replaceEntry and replaceEntry.listIdx or nil
	local slotIdx = replaceListIdx or (#grp.gemList + 1)
	local savedGem = replaceListIdx and grp.gemList[replaceListIdx] or nil
	local origMainGroup = self.build.mainSocketGroup
	self.build.mainSocketGroup = self.selectedGroupIdx
	grp.gemList[slotIdx] = {
		gemId = row.gemData.id,
		skillId = row.gemData.grantedEffectId,
		nameSpec = row.gemData.name,
		gemData = row.gemData,
		level = row.level or 1,
		quality = row.quality or 0,
		count = 1,
		enabled = true,
		enableGlobal1 = true,
		enableGlobal2 = true,
	}
	-- Run full unaccelerated calc once for the hovered gem so EHP/defences are accurate!
	local ok, res = pcall(self.lastCutterCalcFunc, nil, false)
	grp.gemList[slotIdx] = savedGem
	self.build.mainSocketGroup = origMainGroup
	if ok and res then
		return res
	end
	return row.compareOut
end

function SkillSlotsTabClass:ToggleCutterSort(col)
	if self.cutterSortCol == col then
		self.cutterSortDesc = not self.cutterSortDesc
	else
		self.cutterSortCol = col
		self.cutterSortDesc = (col == 2 or col == 3)
	end
	self:ApplyCutterFilterAndSort()
end

function SkillSlotsTabClass:RefreshCutterList(force)
	local grp = self:GetSelectedGroup()
	local rev = self.build.outputRevision or 0
	local filterId = (self.cutterMode == "SUPPORT")
		and (SUPPORT_FILTERS[self.supportFilterIdx] and SUPPORT_FILTERS[self.supportFilterIdx].id or "COMPAT")
		or (ACTIVE_FILTERS[self.activeFilterIdx] and ACTIVE_FILTERS[self.activeFilterIdx].id or "ALL")

	local replacedGemId = "EMPTY"
	if self.cutterMode == "SUPPORT" and grp and self.selectedSocketSlot then
		local _, _, supports = splitSocketGroup(grp)
		local entry = supports[self.selectedSocketSlot]
		if entry and entry.gem then
			replacedGemId = tostring(entry.gem.gemId or entry.gem.nameSpec or "FILLED")
		end
	end
	local showBeta = (self.build.skillsTab and self.build.skillsTab.showLegacyGems == true)
	local incIncompat = (self.cutterMode == "SUPPORT" and filterId == "ALL") and "INC_INCOMPAT" or "COMPAT_ONLY"
	local cacheKey = s_format("%d|%s|%s|%s|%s|%s",
		rev, tostring(self.selectedGroupIdx), replacedGemId, self.cutterMode, incIncompat, showBeta and "BETA1" or "BETA0")

	if self.controls.showBetaGems then
		self.controls.showBetaGems.state = showBeta
	end

	-- Keep dropdown list synced to mode (shallow copy because DropDownControl:SetList wipes self.list!)
	if self.cutterFilterMode ~= self.cutterMode then
		self.cutterFilterMode = self.cutterMode
		local targetFilterList = (self.cutterMode == "ACTIVE") and ACTIVE_FILTERS or SUPPORT_FILTERS
		self.controls.cutterFilter:SetList({ unpack(targetFilterList) })
		self.controls.cutterFilter.selIndex = (self.cutterMode == "ACTIVE") and self.activeFilterIdx or self.supportFilterIdx
	end

	-- Update action button labels
	local targetedEntry = self:GetTargetedSupportEntry()
	self.isReplacingFilledSocket = (targetedEntry ~= nil)
	if self.cutterMode == "ACTIVE" then
		self.controls.cutterModeSwitch.label = "<- Supports"
		self.controls.btnSlotGem.label = "+ Add Skill to Board"
	else
		self.controls.cutterModeSwitch.label = "+ Cut New Skill"
		if targetedEntry then
			self.controls.btnSlotGem.label = s_format("Swap Socket #%d", self.selectedSocketSlot)
		elseif self.selectedSocketSlot then
			self.controls.btnSlotGem.label = s_format("Slot Socket #%d", self.selectedSocketSlot)
		else
			self.controls.btnSlotGem.label = "Slot Support Gem"
		end
	end

	if not force and self.cutterCacheKey == cacheKey then
		return
	end
	self.cutterCacheKey = cacheKey
	wipeTable(self.cutterAllRows)
	self.lastCutterBase = nil
	self.lastCutterCalcFunc = nil

	local skillsTab = self.build.skillsTab
	local charLevel = self.build.characterLevel or 1

	-- Mode A: Cut / Add a new Active or Spirit Skill Gem
	if self.cutterMode == "ACTIVE" then
		for gemId, gemData in pairs(self.build.data.gems or { }) do
			local ge = gemData.grantedEffect
			local beta = isBetaGem(gemData, ge)
			if ge and not ge.support and not ge.fromItem and not ge.fromTree and not ge.hidden and not ge.hideFromSideBar
			and (showBeta or not beta) then
				local pal = getGemPalette(gemData, ge)
				local reqLvl = (ge.levels and ge.levels[1] and ge.levels[1].levelRequirement) or 1
				local spiritRes = getSpiritReservation(nil, ge)
				local tags = gemData.tagString or ""
				local fam = gemData.gemFamily or ""
				local isSpirit = (spiritRes > 0) or (gemData.gemType == "Spirit") or (tags:lower():find("persistent") ~= nil)
				local isBow = (tags:lower():find("bow") ~= nil) or (tags:lower():find("crossbow") ~= nil) or (fam:lower():find("bow") ~= nil)
				local catStr = isSpirit and (s_format("^x66D9D9%d Spirit", spiritRes > 0 and spiritRes or 30))
					or (fam ~= "" and ("^7" .. truncStr(fam, 14)) or ("^8" .. truncStr(gemData.gemType or "Skill", 14)))
				local betaBadge = beta and " ^xE09050[Beta]" or ""
				t_insert(self.cutterAllRows, {
					gemData = gemData,
					level = skillsTab:ProcessGemLevel(gemData),
					quality = skillsTab.defaultGemQuality or 0,
					plainName = (gemData.name or ""):lower(),
					searchBlob = ((gemData.name or "") .. " " .. tags .. " " .. fam .. " " .. pal.tag .. (beta and " beta legacy" or "")):lower(),
					attrTag = pal.tag,
					isSpirit = isSpirit,
					isBow = isBow,
					isBeta = beta,
					isLineage = ge.isLineage == true,
					sortNum2 = ge.color or 4,
					sortNum3 = spiritRes,
					sortNum4 = reqLvl,
					col1 = pal.code .. gemData.name .. betaBadge,
					col2 = pal.code .. pal.tag,
					col3 = catStr,
					col4 = "^7Lv " .. reqLvl,
				})
			end
		end
		self:ApplyCutterFilterAndSort()
		return
	end

	-- Mode B: Support Gem Cutter — live-scored for the SELECTED skill group & TARGET socket with equipped gear!
	if not grp then
		self:ApplyCutterFilterAndSort()
		return
	end

	-- Ensure we have the resolved activeSkill for this group
	self:RefreshGroupMetrics(false)
	local gm = self.groupMetrics[self.selectedGroupIdx]
	local targetActiveSkill = gm and gm.mainSkill

	-- Build an exact calculator anchored to the SELECTED skill group (even when it isn't the sidebar mainSkill!)
	local origMainGroup = self.build.mainSocketGroup
	local calcFunc, base
	if self.selectedGroupIdx == origMainGroup then
		calcFunc, base = self.build.calcsTab:GetMiscCalculator(self.build)
	else
		self.build.mainSocketGroup = self.selectedGroupIdx
		local okCalc, cf, cb = pcall(self.build.calcsTab.calcs.getMiscCalculator, self.build)
		self.build.mainSocketGroup = origMainGroup
		if okCalc then
			calcFunc, base = cf, cb
		end
	end

	if not calcFunc or not base then
		self:ApplyCutterFilterAndSort()
		return
	end
	self.lastCutterBase = base
	self.lastCutterCalcFunc = calcFunc

	-- Track already-slotted supports in this group (except the one we are swapping out!)
	local _, _, supports = splitSocketGroup(grp)
	local replaceEntry = self.selectedSocketSlot and supports[self.selectedSocketSlot] or nil
	local replaceListIdx = replaceEntry and replaceEntry.listIdx or nil
	local equippedIds = { }
	for _, s in ipairs(supports) do
		if s.listIdx ~= replaceListIdx and s.gem then
			if s.gem.gemId then equippedIds[s.gem.gemId] = true end
			if s.gem.nameSpec then equippedIds[s.gem.nameSpec] = true end
		end
	end

	local baseDps, baseIsMinion = getEffectiveOutputDps(base)
	local baseSrc = (baseIsMinion and base.Minion) or base
	local secMode, secBase, secColor
	if (baseSrc.PoisonMaxStackDPS or 0) > 0 then
		secMode = "POISON"; secBase = baseSrc.PoisonMaxStackDPS; secColor = colorCodes.CHAOS; self.cutterCol3Label = "Max Psn"
	elseif (baseSrc.BleedDPS or 0) > 0 then
		secMode = "BLEED"; secBase = baseSrc.BleedDPS; secColor = colorCodes.NEGATIVE; self.cutterCol3Label = "Bleed"
	elseif (baseSrc.IgniteDPS or 0) > 0 then
		secMode = "IGNITE"; secBase = baseSrc.IgniteDPS; secColor = colorCodes.FIRE; self.cutterCol3Label = "Ignite"
	else
		secMode = "AVG"; secBase = baseSrc.AverageDamage or 0; secColor = colorCodes.POSITIVE; self.cutterCol3Label = baseIsMinion and "Min Hit" or "Avg Hit"
	end
	local includeIncompat = (filterId == "ALL")
	local slotIdx = replaceListIdx or (#grp.gemList + 1)
	local savedGem = replaceListIdx and grp.gemList[replaceListIdx] or nil
	local fastCalcOptions = { nodeAlloc = true, requirementsItems = true, requirementsGems = true, skipEHP = true }

	self.build.mainSocketGroup = self.selectedGroupIdx
	for gemId, gemData in pairs(self.build.data.gems or { }) do
		local ge = gemData.grantedEffect
		local beta = isBetaGem(gemData, ge)
		if ge and ge.support and not ge.fromItem and not ge.fromTree and not ge.hidden
		and (showBeta or not beta)
		and not equippedIds[gemId] and not equippedIds[gemData.name] then
			local reqLvl = (ge.levels and ge.levels[1] and ge.levels[1].levelRequirement) or 1
			local compat = (not targetActiveSkill) or calcLib.canGrantedEffectSupportActiveSkill(ge, targetActiveSkill)
			if (compat and reqLvl <= charLevel + 20) or includeIncompat then
				local pal = getGemPalette(gemData, ge)
				local lvl = skillsTab:ProcessGemLevel(gemData)
				local qual = skillsTab.defaultGemQuality or 0
				local dpsPct, secPct = 0, 0
				local out = nil
				if compat then
					grp.gemList[slotIdx] = {
						gemId = gemData.id,
						skillId = gemData.grantedEffectId,
						nameSpec = gemData.name,
						gemData = gemData,
						level = lvl,
						quality = qual,
						count = 1,
						enabled = true,
						enableGlobal1 = true,
						enableGlobal2 = true,
					}
					local ok, res = pcall(calcFunc, nil, false, fastCalcOptions, true)
					if ok and res then
						out = res
						local resDps = getEffectiveOutputDps(res)
						local resSrc = (baseIsMinion and res.Minion) or res
						dpsPct = baseDps > 0 and (resDps - baseDps) / baseDps * 100 or 0
						local resSec = secMode == "POISON" and (resSrc.PoisonMaxStackDPS or 0)
							or (secMode == "BLEED" and (resSrc.BleedDPS or 0))
							or (secMode == "IGNITE" and (resSrc.IgniteDPS or 0))
							or (resSrc.AverageDamage or 0)
						secPct = secBase > 0 and (resSec - secBase) / secBase * 100 or 0
					end
				end
				local noteStr
				if not compat then
					noteStr = colorCodes.NEGATIVE .. "Incompat"
				elseif ge.isLineage then
					noteStr = colorCodes.UNIQUE .. "Lineage"
				else
					noteStr = pal.code .. pal.tag
				end
				local tags = gemData.tagString or ""
				local betaBadge = beta and " ^xE09050[Beta]" or ""
				t_insert(self.cutterAllRows, {
					gemData = gemData,
					level = lvl,
					quality = qual,
					plainName = (gemData.name or ""):lower(),
					searchBlob = ((gemData.name or "") .. " " .. tags .. " " .. pal.tag .. (ge.isLineage and " lineage unique" or "") .. (beta and " beta legacy" or "")):lower(),
					attrTag = pal.tag,
					isBeta = beta,
					isLineage = ge.isLineage == true,
					compat = compat,
					incompatReason = (not compat) and "Cannot support the selected active skill." or nil,
					compareOut = out,
					sortNum2 = compat and dpsPct or -99999,
					sortNum3 = compat and secPct or -99999,
					sortNum4 = ge.isLineage and 0 or (ge.color or 4),
					col1 = (compat and pal.code or "^x666666") .. gemData.name .. betaBadge,
					col2 = compat and fmtSignedPct(dpsPct) or "^x666666--",
					col3 = (compat and secBase > 0) and (
						m_abs(secPct) >= 0.05
							and s_format("%s%+.1f%%", secPct >= 0 and secColor or colorCodes.NEGATIVE, secPct)
							or "^80.0%"
					) or "^8-",
					col4 = noteStr,
				})
			end
		end
	end
	-- Restore exact original socket group & main group state!
	grp.gemList[slotIdx] = savedGem
	self.build.mainSocketGroup = origMainGroup

	self:ApplyCutterFilterAndSort()
end

function SkillSlotsTabClass:ApplyCutterFilterAndSort()
	local prevSel = self.controls.cutterList and self.controls.cutterList.selValue
	local prevGemId = prevSel and prevSel.gemData and prevSel.gemData.id or nil
	wipeTable(self.cutterDisplayRows)
	local q = self.cutterSearchText or ""
	local filterId = (self.cutterMode == "ACTIVE")
		and (ACTIVE_FILTERS[self.activeFilterIdx] and ACTIVE_FILTERS[self.activeFilterIdx].id or "ALL")
		or (SUPPORT_FILTERS[self.supportFilterIdx] and SUPPORT_FILTERS[self.supportFilterIdx].id or "COMPAT")

	for _, row in ipairs(self.cutterAllRows) do
		local ok = true
		if self.cutterMode == "ACTIVE" then
			if filterId == "DEX" then ok = (row.attrTag == "Dex")
			elseif filterId == "STR" then ok = (row.attrTag == "Str")
			elseif filterId == "INT" then ok = (row.attrTag == "Int")
			elseif filterId == "SPIRIT" then ok = row.isSpirit
			elseif filterId == "BOW" then ok = row.isBow
			end
		else
			if filterId == "COMPAT" then ok = row.compat
			elseif filterId == "DEX" then ok = row.compat and (row.attrTag == "Dex")
			elseif filterId == "STR" then ok = row.compat and (row.attrTag == "Str")
			elseif filterId == "INT" then ok = row.compat and (row.attrTag == "Int")
			elseif filterId == "LINEAGE" then ok = row.compat and row.isLineage
			end
		end
		if ok and q ~= "" and not row.searchBlob:find(q, 1, true) then
			ok = false
		end
		if ok then
			t_insert(self.cutterDisplayRows, row)
		end
	end

	local col = self.cutterSortCol
	local desc = self.cutterSortDesc
	t_sort(self.cutterDisplayRows, function(a, b)
		local av, bv
		if col == 1 then
			av, bv = a.plainName, b.plainName
		elseif col == 2 then
			av, bv = a.sortNum2 or 0, b.sortNum2 or 0
		elseif col == 3 then
			av, bv = a.sortNum3 or 0, b.sortNum3 or 0
		else
			av, bv = a.sortNum4 or 0, b.sortNum4 or 0
		end
		if av == bv then
			return a.plainName < b.plainName
		end
		if desc then return av > bv else return av < bv end
	end)

	local newSelIdx = (#self.cutterDisplayRows > 0) and 1 or nil
	if prevGemId then
		for idx, r in ipairs(self.cutterDisplayRows) do
			if r.gemData and r.gemData.id == prevGemId then
				newSelIdx = idx
				break
			end
		end
	end
	self.controls.cutterList.selIndex = newSelIdx
	self.controls.cutterList.selValue = newSelIdx and self.cutterDisplayRows[newSelIdx] or nil
end

--------------------------------------------------------------------------------
-- Drawing Helpers (PoE 2 Visual Styling)
--------------------------------------------------------------------------------
function SkillSlotsTabClass:DrawActiveSkillIcon(x, y, size, activeGem, ge, enabled, isMain, isSelected)
	local assets = ensureUIAssets()
	-- Dark recessed slot backing
	SetDrawColor(0.05, 0.055, 0.07, 1)
	DrawImage(nil, x, y, size, size)

	local iconAsset = ge and getSkillAsset(ge.icon)
	if iconAsset then
		if enabled then
			SetDrawColor(1, 1, 1, 1)
		else
			SetDrawColor(0.38, 0.38, 0.42, 0.85)
		end
		DrawImage(iconAsset.handle, x + 2, y + 2, size - 4, size - 4, unpack(iconAsset))
	else
		-- Crisp faceted fallback gem icon when an item/custom skill lacks a DDS sprite
		local pal = getGemPalette(activeGem and activeGem.gemData, ge)
		local mult = enabled and 1 or 0.4
		local cx, cy = x + size * 0.5, y + size * 0.5
		drawDiamond(cx, cy, size * 0.36, pal.r * mult, pal.g * mult, pal.b * mult, 1)
		drawDiamondTopFacet(cx, cy, size * 0.32, pal.hr * mult, pal.hg * mult, pal.hb * mult, 0.7)
		local mono = makeMonogram((activeGem and activeGem.nameSpec) or (ge and ge.name) or "?")
		DrawString(cx, cy - 7, "CENTER_X", 14, "FONTIN SC", "^7" .. mono)
	end

	-- Official PoE 2 Skill Panel Square Gold Frame
	if assets.skillFrame and assets.skillFrame.found then
		if isMain then
			SetDrawColor(1.0, 0.92, 0.68, 1)
		elseif isSelected then
			SetDrawColor(0.95, 0.84, 0.58, 1)
		elseif enabled then
			SetDrawColor(0.84, 0.78, 0.68, 1)
		else
			SetDrawColor(0.45, 0.42, 0.38, 0.9)
		end
		DrawImage(assets.skillFrame.handle, x - 1, y - 1, size + 2, size + 2)
	else
		drawRectBorder(x, y, size, size, isMain and 0.92 or 0.60, isMain and 0.76 or 0.48, isMain and 0.38 or 0.28, 1, isMain and 2 or 1)
	end

	-- Level badge (bottom-right) & Quality badge (top-right)
	if activeGem then
		local lvl = activeGem.level or 1
		local lvlStr = tostring(lvl)
		local bw = m_max(16, DrawStringWidth(11, "VAR", lvlStr) + 5)
		SetDrawColor(0.04, 0.04, 0.06, 0.88)
		DrawImage(nil, x + size - bw - 1, y + size - 14, bw, 13)
		DrawString(x + size - bw * 0.5 - 1, y + size - 13, "CENTER_X", 11, "VAR", "^xE6D2A2" .. lvlStr)

		local qual = activeGem.quality or 0
		if qual > 0 then
			local qStr = "+" .. qual .. "%"
			local qw = DrawStringWidth(10, "VAR", qStr) + 4
			SetDrawColor(0.05, 0.08, 0.14, 0.88)
			DrawImage(nil, x + size - qw - 1, y + 1, qw, 12)
			DrawString(x + size - qw * 0.5 - 1, y + 2, "CENTER_X", 10, "VAR", "^x76B4FF" .. qStr)
		end
	end
end

function SkillSlotsTabClass:ComputeRowGeometry(boardW, numSockets)
	numSockets = m_max(5, m_min(6, numSockets or 5))
	local compact = boardW < 460
	local medium = (not compact) and (boardW < 620)
	local iconX = compact and 14 or 16
	local iconSize = compact and 38 or 50
	local nameColX = iconX + iconSize + (compact and 4 or 6)
	local nameColW = compact and 92 or (medium and 136 or m_min(190, m_floor(boardW * 0.24)))
	local dpsColW = compact and 82 or (medium and 112 or 130)
	local chainStartX = nameColX + nameColW + 8
	local chainEndX = boardW - dpsColW - 8
	local chainW = m_max(40, chainEndX - chainStartX)
	local sockSpacing = m_min(68, m_floor(chainW / numSockets))
	local maxR = m_max(6, m_floor(sockSpacing * 0.5) - 2)
	local sockR = m_max(6, m_min(17, m_min(maxR, m_floor(sockSpacing * 0.36))))
	local totalChainSpan = numSockets * sockSpacing
	local firstSockX = chainStartX + m_floor((chainW - totalChainSpan) * 0.5) + m_floor(sockSpacing * 0.5)
	local lastSockX = firstSockX + (numSockets - 1) * sockSpacing
	return {
		compact = compact,
		medium = medium,
		iconX = iconX,
		iconSize = iconSize,
		nameColX = nameColX,
		nameColW = nameColW,
		dpsColW = dpsColW,
		chainStartX = chainStartX,
		chainEndX = chainEndX,
		chainW = chainW,
		numSockets = numSockets,
		sockSpacing = sockSpacing,
		sockR = sockR,
		firstSockX = firstSockX,
		lastSockX = lastSockX,
	}
end

function SkillSlotsTabClass:DrawSupportSocket(cx, cy, radius, entry, isTarget, isHovered, isInvalid, groupEnabled, dragHighlight, sockSpacing)
	local assets = ensureUIAssets()
	local r = radius
	local compactSock = r <= 11
	local maxLblChars = (sockSpacing and sockSpacing < 34) and 4 or ((sockSpacing and sockSpacing < 48) and 7 or 10)
	local lblFontH = compactSock and 8 or 10

	-- Outer drag / selection / hover halo
	if dragHighlight == "VALID" then
		drawDiamond(cx, cy, r + 4.5, 0.25, 0.92, 0.52, 0.96)
		drawDiamond(cx, cy, r + 2, 0.08, 0.14, 0.10, 1)
	elseif dragHighlight == "INVALID" then
		drawDiamond(cx, cy, r + 4.5, 0.94, 0.22, 0.22, 0.96)
		drawDiamond(cx, cy, r + 2, 0.14, 0.06, 0.06, 1)
	elseif isTarget then
		drawDiamond(cx, cy, r + 4, 0.96, 0.80, 0.40, 0.95)
		drawDiamond(cx, cy, r + 2, 0.10, 0.09, 0.07, 1)
	elseif isHovered then
		drawDiamond(cx, cy, r + 3, 0.84, 0.68, 0.36, 0.85)
		drawDiamond(cx, cy, r + 1.5, 0.09, 0.09, 0.11, 1)
	end

	-- Forged bronze/obsidian octagonal socket bezel
	if entry and entry.gem then
		local pal = getGemPalette(entry.gem.gemData, entry.ge)
		local gemEnabled = (entry.gem.enabled ~= false) and groupEnabled
		local mult = (dragHighlight == "SOURCE") and 0.30 or (gemEnabled and 1.0 or 0.34)

		-- Outer metallic bezel
		drawDiamond(cx, cy, r, isTarget and 0.90 or 0.56, isTarget and 0.74 or 0.45, isTarget and 0.38 or 0.27, (dragHighlight == "SOURCE") and 0.55 or 1)
		-- Inner obsidian socket recess
		drawDiamond(cx, cy, m_max(2, r - 2.5), 0.05, 0.055, 0.07, 1)
		-- Cut colored jewel body
		drawDiamond(cx, cy, m_max(2, r - 4), pal.r * mult, pal.g * mult, pal.b * mult, 1)
		-- Upper-left specular crystal facet
		if r >= 9 then
			drawDiamondTopFacet(cx, cy, m_max(2, r - 4.5), pal.hr * mult, pal.hg * mult, pal.hb * mult, 0.68)
		end
		-- Crisp subtle inner ring gleam
		if assets.ring and assets.ring.found and r >= 11 then
			SetDrawColor(pal.hr * mult, pal.hg * mult, pal.hb * mult, 0.25)
			DrawImage(assets.ring.handle, cx - r * 0.62, cy - r * 0.62, r * 1.24, r * 1.24)
		end

		-- Monogram inside gem
		local mono = makeMonogram(entry.gem.nameSpec or (entry.ge and entry.ge.name) or "?")
		local monoH = compactSock and 8 or 11
		DrawString(cx + 1, cy - m_floor(monoH * 0.45), "CENTER_X", monoH, "FONTIN SC", "^x08080A" .. mono)
		DrawString(cx, cy - m_floor(monoH * 0.55), "CENTER_X", monoH, "FONTIN SC", (gemEnabled and "^7" or "^x777777") .. mono)

		-- Disabled slash or Incompatible red dot
		if entry.gem.enabled == false then
			SetDrawColor(0.90, 0.26, 0.26, 0.9)
			DrawImage(nil, cx - r * 0.55, cy - 1, r * 1.1, 2)
		elseif isInvalid then
			SetDrawColor(0.92, 0.18, 0.18, 1)
			DrawImage(nil, cx + r * 0.35, cy - r * 0.78, 9, 9)
			DrawString(cx + r * 0.35 + 4.5, cy - r * 0.78, "CENTER_X", 9, "VAR", "^7!")
		end

		-- Truncated support name under the socket (skip when ultra-narrow to prevent neighbor overlap)
		if (not sockSpacing or sockSpacing >= 30) and maxLblChars >= 4 then
			local shortName = truncStr((entry.gem.nameSpec or (entry.ge and entry.ge.name) or "?"):gsub(" Support$", ""), maxLblChars)
			DrawString(cx, cy + r + 3, "CENTER_X", lblFontH, "VAR", (gemEnabled and pal.code or "^x646464") .. shortName)
		end
	else
		-- Empty PoE 2 Socket Well
		local rimR = (dragHighlight == "VALID") and 0.25 or ((dragHighlight == "INVALID") and 0.90 or (isTarget and 0.88 or (isHovered and 0.72 or 0.36)))
		local rimG = (dragHighlight == "VALID") and 0.88 or ((dragHighlight == "INVALID") and 0.22 or (isTarget and 0.72 or (isHovered and 0.58 or 0.30)))
		local rimB = (dragHighlight == "VALID") and 0.50 or ((dragHighlight == "INVALID") and 0.22 or (isTarget and 0.36 or (isHovered and 0.32 or 0.20)))
		drawDiamond(cx, cy, r, rimR, rimG, rimB, 0.95)
		drawDiamond(cx, cy, m_max(2, r - 2.5), 0.045, 0.048, 0.062, 1)
		if r >= 9 then
			drawDiamond(cx, cy, m_max(2, r - 5.5), 0.08, 0.085, 0.105, 0.85)
		end
		local plusCol = (dragHighlight == "VALID") and "^x68F09C" or ((isTarget or isHovered) and "^xF0CA78" or "^x5E503B")
		local plusH = compactSock and 12 or 16
		DrawString(cx, cy - m_floor(plusH * 0.5), "CENTER_X", plusH, "VAR", plusCol .. "+")
		if (not sockSpacing or sockSpacing >= 30) and maxLblChars >= 4 then
			local lblCol = (dragHighlight == "VALID") and "^x68F09C" or (isTarget and "^xE8C872" or (isHovered and "^xC8A55C" or "^x4A443A"))
			local lblTxt = (dragHighlight == "VALID") and "Drop" or (isTarget and "Target" or (isHovered and "Slot" or "Empty"))
			DrawString(cx, cy + r + 3, "CENTER_X", lblFontH, "VAR", lblCol .. truncStr(lblTxt, maxLblChars))
		end
	end
end

function SkillSlotsTabClass:DrawSpiritOrb(x, y, out, compact)
	local assets = ensureUIAssets()
	local totalSpirit = m_floor((out and out.Spirit) or 0)
	local freeSpirit = m_floor((out and out.SpiritUnreserved) or 0)
	local usedSpirit = m_floor((out and out.SpiritReserved) or (totalSpirit - freeSpirit))
	local deficit = freeSpirit < 0

	local r = compact and 14 or 17
	local cx, cy = x + r + 2, y + (compact and 17 or 20)
	-- Orb glow
	SetDrawColor(deficit and 0.55 or 0.10, deficit and 0.10 or 0.38, deficit and 0.12 or 0.44, 0.85)
	DrawImage(nil, cx - r + 2, cy - r + 2, (r - 2) * 2, (r - 2) * 2)
	if assets.ring and assets.ring.found then
		SetDrawColor(deficit and 0.95 or 0.58, deficit and 0.32 or 0.88, deficit and 0.32 or 0.86, 0.95)
		DrawImage(assets.ring.handle, cx - r - 2, cy - r - 2, (r + 2) * 2, (r + 2) * 2)
	else
		drawRectBorder(cx - r, cy - r, r * 2, r * 2, deficit and 0.95 or 0.50, deficit and 0.30 or 0.85, deficit and 0.30 or 0.85, 1, 2)
	end
	DrawString(cx, cy - (compact and 6 or 7), "CENTER_X", compact and 11 or 13, "FONTIN SC", (deficit and colorCodes.NEGATIVE or "^x9AF2EE") .. tostring(freeSpirit))

	local tx = x + (r * 2 + 8)
	local col = deficit and colorCodes.NEGATIVE or "^x8CE6E2"
	DrawString(tx, y + (compact and 3 or 4), "LEFT", compact and 12 or 14, "FONTIN SC", col .. s_format("SPIRIT  %d / %d", freeSpirit, totalSpirit))
	local sub = deficit
		and (colorCodes.NEGATIVE .. s_format("Over by %d!", m_abs(freeSpirit)))
		or ("^x9A9284" .. s_format("Reserved: %d", usedSpirit))
	DrawString(tx, y + (compact and 19 or 22), "LEFT", compact and 11 or 12, "VAR", sub)
end

--------------------------------------------------------------------------------
-- Drag-and-Drop Engine (Cutter -> Sockets, Support Move/Swap, Row Reorder)
--------------------------------------------------------------------------------
function SkillSlotsTabClass:ValidateSupportForGroup(gemData, groupIdx, replaceSocketSlot)
	local list = self.build.skillsTab and self.build.skillsTab.socketGroupList
	local grp = list and list[groupIdx]
	if not grp or not gemData or not gemData.grantedEffect then
		return false, "Invalid skill group"
	end
	local ge = gemData.grantedEffect
	if not ge.support then
		return false, "Only support gems can be socketed here"
	end
	local activeGem, _, supports = splitSocketGroup(grp)
	if not activeGem then
		return false, "No active skill in group"
	end
	local replaceEntry = replaceSocketSlot and supports[replaceSocketSlot] or nil
	local replaceListIdx = replaceEntry and replaceEntry.listIdx or nil
	for _, s in ipairs(supports) do
		if s.listIdx ~= replaceListIdx and s.gem then
			if (gemData.id and s.gem.gemId == gemData.id) or (gemData.name and s.gem.nameSpec == gemData.name) then
				return false, "Duplicate support in skill"
			end
		end
	end
	if not replaceEntry and #supports >= 5 then
		return false, "All 5 support sockets full"
	end
	self:RefreshGroupMetrics(false)
	local gm = self.groupMetrics[groupIdx]
	local activeSkill = gm and gm.mainSkill
	if activeSkill and (not activeSkill.socketGroup or activeSkill.socketGroup == grp) then
		if not calcLib.canGrantedEffectSupportActiveSkill(ge, activeSkill) then
			return false, "Incompatible with " .. (activeGem.nameSpec or "skill")
		end
	end
	return true
end

function SkillSlotsTabClass:MoveOrSwapSupportSocket(srcGroupIdx, srcSocketSlot, dstGroupIdx, dstSocketSlot)
	local skillsTab = self.build.skillsTab
	local list = skillsTab and skillsTab.socketGroupList
	local srcGrp = list and list[srcGroupIdx]
	local dstGrp = list and list[dstGroupIdx]
	if not srcGrp or not dstGrp then return false end

	local _, _, srcSupports = splitSocketGroup(srcGrp)
	local srcEntry = srcSupports[srcSocketSlot]
	if not srcEntry or not srcEntry.gem or not srcEntry.listIdx then return false end

	local _, _, dstSupports = splitSocketGroup(dstGrp)
	local dstEntry = dstSocketSlot and dstSupports[dstSocketSlot] or nil

	if srcGroupIdx == dstGroupIdx then
		if dstSocketSlot == srcSocketSlot then
			return false
		end
		if dstEntry and dstEntry.listIdx then
			local tmp = srcGrp.gemList[srcEntry.listIdx]
			srcGrp.gemList[srcEntry.listIdx] = srcGrp.gemList[dstEntry.listIdx]
			srcGrp.gemList[dstEntry.listIdx] = tmp
			self.selectedSocketSlot = dstSocketSlot
		else
			local moved = t_remove(srcGrp.gemList, srcEntry.listIdx)
			t_insert(srcGrp.gemList, moved)
			local _, _, updated = splitSocketGroup(srcGrp)
			self.selectedSocketSlot = #updated
		end
		self.selectedGroupIdx = srcGroupIdx
		self.cutterMode = "SUPPORT"
		self:CommitAndRecalc(srcGrp, true)
		return true
	end

	-- Cross-row validation: forward compatibility on dstGrp + reverse compatibility if swapping!
	local dstGemData = srcEntry.gem.gemData
	if dstGemData then
		local okFwd = self:ValidateSupportForGroup(dstGemData, dstGroupIdx, dstEntry and dstSocketSlot or nil)
		if not okFwd then return false end
	end
	if dstEntry and dstEntry.gem and dstEntry.gem.gemData then
		local okRev = self:ValidateSupportForGroup(dstEntry.gem.gemData, srcGroupIdx, srcSocketSlot)
		if not okRev then return false end
	end

	local newSelectedSlot
	if dstEntry and dstEntry.listIdx then
		local tmp = srcGrp.gemList[srcEntry.listIdx]
		srcGrp.gemList[srcEntry.listIdx] = dstGrp.gemList[dstEntry.listIdx]
		dstGrp.gemList[dstEntry.listIdx] = tmp
		newSelectedSlot = dstSocketSlot
	else
		local moved = t_remove(srcGrp.gemList, srcEntry.listIdx)
		t_insert(dstGrp.gemList, moved)
		local _, _, updatedDst = splitSocketGroup(dstGrp)
		newSelectedSlot = #updatedDst
	end

	skillsTab:ProcessSocketGroup(srcGrp)
	skillsTab:ProcessSocketGroup(dstGrp)
	skillsTab:SetDisplayGroup(dstGrp)
	skillsTab:AddUndoState()
	self.build.modFlag = true
	self.build.buildFlag = true
	self.build:OnFrame({ })
	self.selectedGroupIdx = dstGroupIdx
	self.selectedSocketSlot = newSelectedSlot
	self.cutterMode = "SUPPORT"
	self.metricsRev = -1
	self:RefreshGroupMetrics(true)
	self:SyncInspectorControls()
	self.cutterCacheKey = nil
	self:RefreshCutterList(true)
	return true
end

function SkillSlotsTabClass:ReorderSkillGroup(srcIdx, insertIdx)
	local skillsTab = self.build.skillsTab
	local list = skillsTab and skillsTab.socketGroupList
	if not list or not list[srcIdx] then return false end
	insertIdx = m_max(1, m_min(#list + 1, insertIdx))
	if insertIdx == srcIdx or insertIdx == srcIdx + 1 then
		return false
	end
	local dstIdx = (insertIdx > srcIdx) and (insertIdx - 1) or insertIdx
	local movedGrp = t_remove(list, srcIdx)
	t_insert(list, dstIdx, movedGrp)

	local mainIdx = self.build.mainSocketGroup
	if mainIdx == srcIdx then
		self.build.mainSocketGroup = dstIdx
	elseif mainIdx > srcIdx and mainIdx <= dstIdx then
		self.build.mainSocketGroup = mainIdx - 1
	elseif mainIdx < srcIdx and mainIdx >= dstIdx then
		self.build.mainSocketGroup = mainIdx + 1
	end

	local calcIdx = self.build.calcsTab and self.build.calcsTab.input and self.build.calcsTab.input.skill_number
	if calcIdx then
		if calcIdx == srcIdx then
			self.build.calcsTab.input.skill_number = dstIdx
		elseif calcIdx > srcIdx and calcIdx <= dstIdx then
			self.build.calcsTab.input.skill_number = calcIdx - 1
		elseif calcIdx < srcIdx and calcIdx >= dstIdx then
			self.build.calcsTab.input.skill_number = calcIdx + 1
		end
	end

	self.selectedGroupIdx = dstIdx
	skillsTab:SetDisplayGroup(movedGrp)
	if skillsTab.controls and skillsTab.controls.groupList then
		skillsTab.controls.groupList.selIndex = dstIdx
		skillsTab.controls.groupList.selValue = movedGrp
	end
	skillsTab:AddUndoState()
	self.build.modFlag = true
	self.build.buildFlag = true
	self.build:OnFrame({ })
	self.metricsRev = -1
	self:RefreshGroupMetrics(true)
	self:SyncInspectorControls()
	self.cutterCacheKey = nil
	self:RefreshCutterList(true)
	return true
end

function SkillSlotsTabClass:ComputeBoardInsertIndex(y)
	local br = self.boardRect
	local list = self.build.skillsTab and self.build.skillsTab.socketGroupList or { }
	if not br or not br.rowPositions or #br.rowPositions == 0 then
		return #list + 1
	end
	for _, rp in ipairs(br.rowPositions) do
		if y < rp.midY then
			return rp.groupIdx
		end
	end
	local last = br.rowPositions[#br.rowPositions]
	return (last and (last.groupIdx + 1)) or (#list + 1)
end

function SkillSlotsTabClass:BeginDrag(kind, payload)
	payload = payload or { }
	local sx = payload.startX or 0
	local sy = payload.startY or 0
	self.dragState = {
		kind = kind,
		active = (payload.active == true),
		startX = sx,
		startY = sy,
		curX = sx,
		curY = sy,
		gemData = payload.gemData,
		level = payload.level,
		quality = payload.quality,
		cutterMode = payload.cutterMode,
		srcGroupIdx = payload.srcGroupIdx,
		srcSocketSlot = payload.srcSocketSlot,
		srcGem = payload.srcGem,
		target = { kind = "NONE", valid = false },
	}
	if self.dragState.active then
		self.dragState.target = self:ResolveDragTarget(self.dragState, sx, sy)
	end
	return self.dragState
end

function SkillSlotsTabClass:ResolveDragTarget(ds, x, y)
	if not ds then return { kind = "NONE", valid = false } end
	local br = self.boardRect
	local overBoard = br and pointInRect(x, y, br.x, br.y, br.w, br.h) or false
	local list = self.build.skillsTab and self.build.skillsTab.socketGroupList or { }

	if not overBoard then
		return { kind = "NONE", valid = false }
	end

	-- Find most specific hitZone under (x, y)
	local hitSocket, hitRow
	for hIdx = #self.hitZones, 1, -1 do
		local hz = self.hitZones[hIdx]
		if pointInRect(x, y, hz.x, hz.y, hz.w, hz.h) then
			if hz.kind == "SOCKET" and not hitSocket then
				hitSocket = hz
			elseif (hz.kind == "ROW" or hz.kind == "ROW_HANDLE" or hz.kind == "ACTIVE_ICON") and not hitRow then
				hitRow = hz
			end
		end
	end

	if ds.kind == "CUTTER_GEM" then
		local ge = ds.gemData and ds.gemData.grantedEffect
		if ge and ge.support then
			if hitSocket then
				local ok, reason = self:ValidateSupportForGroup(ds.gemData, hitSocket.groupIdx, hitSocket.socketSlot)
				return {
					kind = "SOCKET",
					groupIdx = hitSocket.groupIdx,
					socketSlot = hitSocket.socketSlot,
					valid = ok,
					reason = reason,
				}
			elseif hitRow then
				local grp = list[hitRow.groupIdx]
				local _, _, supports = splitSocketGroup(grp)
				local targetSlot = #supports + 1
				local ok, reason = self:ValidateSupportForGroup(ds.gemData, hitRow.groupIdx, nil)
				return {
					kind = "SOCKET",
					groupIdx = hitRow.groupIdx,
					socketSlot = m_min(5, targetSlot),
					appendToRow = true,
					valid = ok,
					reason = reason,
				}
			end
			return { kind = "NONE", valid = false, reason = "Drop onto a skill row or support socket" }
		elseif ge and not ge.support then
			if hitSocket then
				return {
					kind = "SOCKET",
					groupIdx = hitSocket.groupIdx,
					socketSlot = hitSocket.socketSlot,
					valid = false,
					reason = "Active skill cannot go in support socket",
				}
			end
			local insertIdx = self:ComputeBoardInsertIndex(y)
			return {
				kind = (#list == 0) and "NEW_ROW" or "ROW_GAP",
				insertIdx = insertIdx,
				valid = true,
			}
		end
		return { kind = "NONE", valid = false }
	elseif ds.kind == "SUPPORT_SOCKET" then
		local srcGrp = list[ds.srcGroupIdx]
		local _, _, srcSupports = splitSocketGroup(srcGrp)
		local srcEntry = srcSupports[ds.srcSocketSlot]
		if not srcEntry or not srcEntry.gem then
			return { kind = "NONE", valid = false }
		end
		if hitSocket then
			local dstGroupIdx, dstSocketSlot = hitSocket.groupIdx, hitSocket.socketSlot
			if dstGroupIdx == ds.srcGroupIdx and dstSocketSlot == ds.srcSocketSlot then
				return { kind = "NONE", valid = false }
			end
			if dstGroupIdx == ds.srcGroupIdx then
				return {
					kind = "SOCKET",
					groupIdx = dstGroupIdx,
					socketSlot = dstSocketSlot,
					valid = true,
				}
			end
			local dstGrp = list[dstGroupIdx]
			local _, _, dstSupports = splitSocketGroup(dstGrp)
			local dstEntry = dstSupports[dstSocketSlot]
			local okFwd, reasonFwd = self:ValidateSupportForGroup(srcEntry.gem.gemData, dstGroupIdx, dstEntry and dstSocketSlot or nil)
			if not okFwd then
				return { kind = "SOCKET", groupIdx = dstGroupIdx, socketSlot = dstSocketSlot, valid = false, reason = reasonFwd }
			end
			if dstEntry and dstEntry.gem and dstEntry.gem.gemData then
				local okRev, reasonRev = self:ValidateSupportForGroup(dstEntry.gem.gemData, ds.srcGroupIdx, ds.srcSocketSlot)
				if not okRev then
					return { kind = "SOCKET", groupIdx = dstGroupIdx, socketSlot = dstSocketSlot, valid = false, reason = reasonRev }
				end
			end
			return {
				kind = "SOCKET",
				groupIdx = dstGroupIdx,
				socketSlot = dstSocketSlot,
				valid = true,
			}
		elseif hitRow and hitRow.groupIdx ~= ds.srcGroupIdx then
			local dstGrp = list[hitRow.groupIdx]
			local _, _, dstSupports = splitSocketGroup(dstGrp)
			local okFwd, reasonFwd = self:ValidateSupportForGroup(srcEntry.gem.gemData, hitRow.groupIdx, nil)
			return {
				kind = "SOCKET",
				groupIdx = hitRow.groupIdx,
				socketSlot = m_min(5, #dstSupports + 1),
				appendToRow = true,
				valid = okFwd,
				reason = reasonFwd,
			}
		end
		return { kind = "NONE", valid = false }
	elseif ds.kind == "SKILL_ROW" then
		local insertIdx = self:ComputeBoardInsertIndex(y)
		if insertIdx == ds.srcGroupIdx or insertIdx == ds.srcGroupIdx + 1 then
			return { kind = "NONE", valid = false }
		end
		return {
			kind = "ROW_GAP",
			insertIdx = insertIdx,
			valid = true,
		}
	end

	return { kind = "NONE", valid = false }
end

function SkillSlotsTabClass:UpdateDrag(x, y)
	local ds = self.dragState
	if not ds then return nil end
	ds.curX = x
	ds.curY = y
	if not ds.active then
		local dx = x - ds.startX
		local dy = y - ds.startY
		if dx * dx + dy * dy >= 36 then
			ds.active = true
		end
	end
	if ds.active then
		-- Smooth auto-scroll when dragging near top or bottom 24px of board
		local br = self.boardRect
		if br and self.controls.boardScroll and self.controls.boardScroll.enabled
		and x >= br.x and x <= br.x + br.w then
			local oldOffset = self.controls.boardScroll.offset or 0
			if y >= br.y and y < br.y + 24 then
				self.controls.boardScroll:SetOffset(oldOffset - 12)
			elseif y > br.y + br.h - 24 and y <= br.y + br.h then
				self.controls.boardScroll:SetOffset(oldOffset + 12)
			end
			local newOffset = self.controls.boardScroll.offset or 0
			local deltaScroll = newOffset - oldOffset
			if deltaScroll ~= 0 then
				br.scrollOffset = newOffset
				for _, rp in ipairs(br.rowPositions or { }) do
					rp.absRy = rp.absRy - deltaScroll
					rp.midY = rp.midY - deltaScroll
				end
				for _, hz in ipairs(self.hitZones) do
					hz.y = hz.y - deltaScroll
				end
			end
		end
		ds.target = self:ResolveDragTarget(ds, x, y)
	else
		ds.target = { kind = "NONE", valid = false }
	end
	return ds.target
end

function SkillSlotsTabClass:ExecuteDrop(ds)
	if not ds or not ds.active or not ds.target or not ds.target.valid then
		return false
	end
	local t = ds.target
	if ds.kind == "CUTTER_GEM" then
		local ge = ds.gemData and ds.gemData.grantedEffect
		if ge and ge.support and t.kind == "SOCKET" and t.groupIdx then
			local slotArg = (not t.appendToRow) and t.socketSlot or nil
			return self:SlotSupportGem(t.groupIdx, slotArg, ds.gemData)
		elseif ge and not ge.support and (t.kind == "ROW_GAP" or t.kind == "NEW_ROW") then
			return self:AddNewActiveSkill(ds.gemData, t.insertIdx)
		end
	elseif ds.kind == "SUPPORT_SOCKET" then
		if t.kind == "SOCKET" and t.groupIdx then
			local dstSlot = (not t.appendToRow) and t.socketSlot or nil
			return self:MoveOrSwapSupportSocket(ds.srcGroupIdx, ds.srcSocketSlot, t.groupIdx, dstSlot)
		end
	elseif ds.kind == "SKILL_ROW" then
		if t.kind == "ROW_GAP" and t.insertIdx then
			return self:ReorderSkillGroup(ds.srcGroupIdx, t.insertIdx)
		end
	end
	return false
end

function SkillSlotsTabClass:FinishDrag(x, y)
	local ds = self.dragState
	if not ds then return false end
	if x and y then
		self:UpdateDrag(x, y)
	end
	self.dragState = nil
	if not ds.active or not ds.target or not ds.target.valid then
		return false
	end
	return self:ExecuteDrop(ds)
end

function SkillSlotsTabClass:CancelDrag()
	self.dragState = nil
end

function SkillSlotsTabClass:DrawBoardInsertionLine(boardX, boardY, boardW, boardH, insertIdx)
	local br = self.boardRect
	if not br or not br.rowPositions then return end
	local lineY = boardY + 4
	if #br.rowPositions > 0 then
		local found = false
		for _, rp in ipairs(br.rowPositions) do
			if insertIdx <= rp.groupIdx then
				lineY = rp.absRy - 3
				found = true
				break
			end
		end
		if not found then
			local last = br.rowPositions[#br.rowPositions]
			lineY = last.absRy + br.rowH + 3
		end
	end
	lineY = m_max(boardY + 2, m_min(boardY + boardH - 3, lineY))
	SetDrawLayer(nil, 105)
	SetDrawColor(0.32, 0.94, 0.58, 0.95)
	DrawImage(nil, boardX + 8, lineY - 1, boardW - 16, 3)
	DrawImage(nil, boardX + 6, lineY - 4, 4, 9)
	DrawImage(nil, boardX + boardW - 10, lineY - 4, 4, 9)
	SetDrawLayer(nil, 0)
end

function SkillSlotsTabClass:DrawDragFeedback(viewPort)
	local ds = self.dragState
	if not ds or not ds.active then return end
	local t = ds.target or { kind = "NONE", valid = false }
	local x, y = ds.curX, ds.curY
	SetDrawLayer(nil, 110)

	local brdR, brdG, brdB = 0.88, 0.72, 0.36
	if t.valid then
		brdR, brdG, brdB = 0.30, 0.90, 0.55
	elseif t.kind ~= "NONE" or t.reason then
		brdR, brdG, brdB = 0.92, 0.24, 0.24
	end

	if ds.kind == "SKILL_ROW" then
		local list = self.build.skillsTab and self.build.skillsTab.socketGroupList
		local grp = list and list[ds.srcGroupIdx]
		local activeGem, _, supports = splitSocketGroup(grp)
		local label = (grp and (grp.displayLabel or (activeGem and activeGem.nameSpec))) or "Skill Group"
		local w, h = 196, 32
		local gx = m_min(viewPort.x + viewPort.width - w - 4, x + 14)
		local gy = m_min(viewPort.y + viewPort.height - h - 4, y - 16)
		SetDrawColor(0.08, 0.085, 0.11, 0.92)
		DrawImage(nil, gx, gy, w, h)
		drawRectBorder(gx, gy, w, h, brdR, brdG, brdB, 0.95, 2)
		DrawString(gx + 10, gy + 4, "LEFT", 13, "FONTIN SC", "^xF5DFAC" .. truncStr(label, 22))
		DrawString(gx + 10, gy + 18, "LEFT", 10, "VAR", s_format("^x9A9284%d linked support%s", #supports, #supports == 1 and "" or "s"))
	else
		local gemData = ds.gemData or (ds.srcGem and ds.srcGem.gemData)
		local ge = getGrantedEffect(ds.srcGem) or (gemData and gemData.grantedEffect)
		local pal = getGemPalette(gemData, ge)
		local name = (gemData and gemData.name) or (ds.srcGem and ds.srcGem.nameSpec) or "Gem"
		local w, h = 178, 28
		local gx = m_min(viewPort.x + viewPort.width - w - 4, x + 14)
		local gy = m_min(viewPort.y + viewPort.height - h - 22, y - 14)
		SetDrawColor(0.07, 0.075, 0.10, 0.94)
		DrawImage(nil, gx, gy, w, h)
		drawRectBorder(gx, gy, w, h, brdR, brdG, brdB, 0.95, 2)
		drawDiamond(gx + 15, gy + 14, 9, pal.r, pal.g, pal.b, 1)
		DrawString(gx + 29, gy + 7, "LEFT", 12, "VAR", pal.code .. truncStr(name, 21))
		if not t.valid and t.reason then
			local rw = m_max(w, DrawStringWidth(11, "VAR", t.reason) + 14)
			SetDrawColor(0.18, 0.05, 0.05, 0.95)
			DrawImage(nil, gx, gy + h + 2, rw, 17)
			drawRectBorder(gx, gy + h + 2, rw, 17, 0.90, 0.25, 0.25, 0.95, 1)
			DrawString(gx + 6, gy + h + 4, "LEFT", 11, "VAR", colorCodes.NEGATIVE .. t.reason)
		end
	end

	SetDrawLayer(nil, 0)
end

--------------------------------------------------------------------------------
-- Main Draw + Input Handling
--------------------------------------------------------------------------------
function SkillSlotsTabClass:HandleBoardInput(inputEvents, boardX, boardY, boardW, boardH, cursorX, cursorY)
	local overBoard = pointInRect(cursorX, cursorY, boardX, boardY, boardW, boardH)
	if self.dragState then
		self:UpdateDrag(cursorX, cursorY)
	end

	for id, event in ipairs(inputEvents) do
		-- Global drag termination & cancellation BEFORE ProcessControlsInput (even when overBoard == false!)
		if self.dragState then
			if (event.type == "KeyDown" or event.type == "KeyUp") and (event.key == "ESCAPE" or event.key == "RIGHTBUTTON") then
				self:CancelDrag()
				inputEvents[id] = nil
			elseif event.type == "KeyUp" and event.key == "LEFTBUTTON" then
				local wasActive = self.dragState.active
				self:FinishDrag(cursorX, cursorY)
				if wasActive or overBoard then
					inputEvents[id] = nil
				end
			end
		end

		if inputEvents[id] and event.type == "KeyDown" then
			if overBoard and event.key == "WHEELUP" then
				self.controls.boardScroll:Scroll(-1)
				inputEvents[id] = nil
			elseif overBoard and event.key == "WHEELDOWN" then
				self.controls.boardScroll:Scroll(1)
				inputEvents[id] = nil
			elseif overBoard and (event.key == "LEFTBUTTON" or event.key == "RIGHTBUTTON" or event.key == "MIDDLEBUTTON") then
				-- Check hit zones in reverse (most specific child first!)
				for hIdx = #self.hitZones, 1, -1 do
					local hz = self.hitZones[hIdx]
					if pointInRect(cursorX, cursorY, hz.x, hz.y, hz.w, hz.h) then
						if hz.kind == "SOCKET" then
							if event.key == "LEFTBUTTON" then
								self:SelectSkillGroup(hz.groupIdx, hz.socketSlot, false)
								local grp = self.build.skillsTab.socketGroupList[hz.groupIdx]
								local _, _, supports = splitSocketGroup(grp)
								local entry = supports[hz.socketSlot]
								if entry and entry.gem then
									self:BeginDrag("SUPPORT_SOCKET", {
										srcGroupIdx = hz.groupIdx,
										srcSocketSlot = hz.socketSlot,
										srcGem = entry.gem,
										startX = cursorX,
										startY = cursorY,
									})
								end
							elseif event.key == "RIGHTBUTTON" then
								if IsKeyDown("SHIFT") then
									self:RemoveSupportSocket(hz.groupIdx, hz.socketSlot)
								else
									self:ToggleSupportSocket(hz.groupIdx, hz.socketSlot)
								end
							elseif event.key == "MIDDLEBUTTON" then
								self:RemoveSupportSocket(hz.groupIdx, hz.socketSlot)
							end
							inputEvents[id] = nil
							break
						elseif hz.kind == "PART_PILL" and event.key == "LEFTBUTTON" then
							self:CycleSkillPart(hz.groupIdx)
							inputEvents[id] = nil
							break
						elseif hz.kind == "TOGGLE_ON" and event.key == "LEFTBUTTON" then
							local grp = self.build.skillsTab.socketGroupList[hz.groupIdx]
							if grp then
								grp.enabled = not grp.enabled
								self.selectedGroupIdx = hz.groupIdx
								self:CommitAndRecalc(grp, true)
							end
							inputEvents[id] = nil
							break
						elseif hz.kind == "TOGGLE_MAIN" and event.key == "LEFTBUTTON" then
							self:SelectSkillGroup(hz.groupIdx, nil, true)
							inputEvents[id] = nil
							break
						elseif hz.kind == "TOGGLE_FULL" and event.key == "LEFTBUTTON" then
							local grp = self.build.skillsTab.socketGroupList[hz.groupIdx]
							if grp then
								grp.includeInFullDPS = not grp.includeInFullDPS
								self.selectedGroupIdx = hz.groupIdx
								self:CommitAndRecalc(grp, false)
							end
							inputEvents[id] = nil
							break
						elseif hz.kind == "DELETE_ROW" and event.key == "LEFTBUTTON" then
							self:DeleteSkillGroup(hz.groupIdx)
							inputEvents[id] = nil
							break
						elseif hz.kind == "ACTIVE_ICON" and event.key == "LEFTBUTTON" then
							self:SelectSkillGroup(hz.groupIdx, nil, true)
							inputEvents[id] = nil
							break
						elseif (hz.kind == "ROW_HANDLE" or hz.kind == "ROW") and event.key == "LEFTBUTTON" then
							self:SelectSkillGroup(hz.groupIdx, nil, false)
							self:BeginDrag("SKILL_ROW", {
								srcGroupIdx = hz.groupIdx,
								startX = cursorX,
								startY = cursorY,
							})
							inputEvents[id] = nil
							break
						elseif (hz.kind == "ROW_HANDLE" or hz.kind == "ROW") and event.key == "RIGHTBUTTON" then
							self:SelectSkillGroup(hz.groupIdx, nil, true)
							inputEvents[id] = nil
							break
						end
					end
				end
			end
		end
	end
end

function SkillSlotsTabClass:BuildHoverTooltip(cursorX, cursorY, boardX, boardY, boardW, boardH)
	if self.dragState and self.dragState.active then
		return nil
	end
	if not pointInRect(cursorX, cursorY, boardX, boardY, boardW, boardH) then
		return nil
	end
	for hIdx = #self.hitZones, 1, -1 do
		local hz = self.hitZones[hIdx]
		if pointInRect(cursorX, cursorY, hz.x, hz.y, hz.w, hz.h) then
			if hz.kind == "SOCKET" then
				local grp = self.build.skillsTab.socketGroupList[hz.groupIdx]
				if not grp then return nil end
				local _, _, supports = splitSocketGroup(grp)
				local entry = supports[hz.socketSlot]
				if entry and entry.gem and entry.gem.gemData then
					if self.hoverTooltip:CheckForUpdate("SOCK", hz.groupIdx, hz.socketSlot, entry.gem.gemId, entry.gem.enabled, self.build.outputRevision) then
						self.hoverTooltip:Clear()
						GemTooltip.AddGemTooltip(self.hoverTooltip, self.build, entry.gem, { includeQualityRange = false })
						self.hoverTooltip:AddSeparator(8)
						if hz.isInvalid then
							self.hoverTooltip:AddLine(15, colorCodes.NEGATIVE .. "Warning: This support cannot support this active skill.")
						end
						self.hoverTooltip:AddLine(14, colorCodes.TIP .. "Left-Click: Select  |  Drag: Move/Swap  |  Right-Click: Toggle On/Off  |  Shift+R: Unsocket")
					end
					return hz
				else
					if self.hoverTooltip:CheckForUpdate("EMPTY_SOCK", hz.groupIdx, hz.socketSlot) then
						self.hoverTooltip:Clear()
						self.hoverTooltip:AddLine(16, "^xE6D2A2Empty Support Socket #" .. hz.socketSlot, "FONTIN SC")
						self.hoverTooltip:AddLine(14, "^7Left-click to open the live Support Gem Cutter or drag a gem here.")
					end
					return hz
				end
			elseif hz.kind == "ACTIVE_ICON" then
				local grp = self.build.skillsTab.socketGroupList[hz.groupIdx]
				if not grp then return nil end
				local activeGem = splitSocketGroup(grp)
				if activeGem and activeGem.gemData then
					if self.hoverTooltip:CheckForUpdate("ACT", hz.groupIdx, activeGem.gemId, activeGem.level, activeGem.quality, self.build.outputRevision) then
						self.hoverTooltip:Clear()
						GemTooltip.AddGemTooltip(self.hoverTooltip, self.build, activeGem, { includeQualityRange = false })
						self.hoverTooltip:AddSeparator(8)
						self.hoverTooltip:AddLine(14, colorCodes.TIP .. "Left-Click: Select & Set as Main Skill  |  Drag row to reorder")
					end
					return hz
				else
					if self.hoverTooltip:CheckForUpdate("ACT_GRP", hz.groupIdx, self.build.outputRevision) then
						self.hoverTooltip:Clear()
						self.build.skillsTab:AddSocketGroupTooltip(self.hoverTooltip, grp)
					end
					return hz
				end
			end
		end
	end
	return nil
end

function SkillSlotsTabClass:Draw(viewPort, inputEvents)
	self.x = viewPort.x
	self.y = viewPort.y
	self.width = viewPort.width
	self.height = viewPort.height

	local assets = ensureUIAssets()
	self:RefreshGroupMetrics(false)
	self:RefreshCutterList(false)

	local pad = 10
	local headerH = 68
	local topY = self.y + headerH + 6
	local bodyH = m_max(320, self.height - headerH - 14)

	-- Fit strictly inside self.width at EVERY resolution with zero right-edge clipping!
	local availW = m_max(460, self.width - pad * 3)
	local rightW = (self.width < 680)
		and m_max(220, m_floor(availW * 0.42))
		or m_max(298, m_min(440, m_floor(availW * 0.37)))
	local leftW = m_max(230, availW - rightW)
	local leftX = self.x + pad
	local rightX = leftX + leftW + pad
	if self.lastRightW ~= rightW then
		self.lastRightW = rightW
		self:SyncInspectorControls()
	end

	local boardHeaderH = 26
	local boardX = leftX
	local boardY = topY + boardHeaderH
	local boardW = leftW - 18 -- leave 18px for vertical scrollbar
	local boardH = bodyH - boardHeaderH

	-- Position all child controls cleanly before processing input
	local hx = self.x + pad
	local hy = self.y + 8
	local rightEdgeX = self.x + self.width - pad
	local narrowHeader = (self.width < 920)
	local ultraNarrow = (self.width < 640)
	local refW = ultraNarrow and 48 or (narrowHeader and 56 or 68)
	local cutBtnW = ultraNarrow and 86 or (narrowHeader and 104 or 134)
	local searchW = ultraNarrow and 86 or (narrowHeader and 118 or 160)
	self.controls.cutNewSkillBtn.label = narrowHeader and "+ New Skill" or "+ Cut New Skill"
	self.controls.refreshBtn.x = rightEdgeX - refW
	self.controls.refreshBtn.y = hy + 30
	self.controls.refreshBtn.width = refW
	self.controls.cutNewSkillBtn.x = self.controls.refreshBtn.x - cutBtnW - 6
	self.controls.cutNewSkillBtn.y = hy + 30
	self.controls.cutNewSkillBtn.width = cutBtnW
	self.controls.skillSearch.x = self.controls.cutNewSkillBtn.x - searchW - 6
	self.controls.skillSearch.y = hy + 30
	self.controls.skillSearch.width = searchW

	self.controls.boardScroll.x = leftX + leftW - 16
	self.controls.boardScroll.y = boardY
	self.controls.boardScroll.width = 16
	self.controls.boardScroll.height = boardH

	-- Right Inspector Panel Layout (responsive widths inside rightW, clean spacing around Qual:)
	local inspH = 258
	local inspX, inspY = rightX, topY
	local rowCtrlY = inspY + 76
	local compactInsp = (rightW < 340)
	local ultraCompactInsp = (rightW < 270)
	local lvlLblX, lvlMinusX, lvlValX, lvlPlusX, qualLblX, qualMinusX, qualValX, qualPlusX, partX, pmBtnW
	if ultraCompactInsp then
		pmBtnW = 16
		lvlLblX = inspX + 6
		lvlMinusX = inspX + 26
		lvlValX = inspX + 51
		lvlPlusX = inspX + 59
		qualLblX = inspX + 79
		qualMinusX = inspX + 105
		qualValX = inspX + 130
		qualPlusX = inspX + 139
		partX = inspX + 159
	elseif compactInsp then
		pmBtnW = 18
		lvlLblX = inspX + 8
		lvlMinusX = inspX + 33
		lvlValX = inspX + 61
		lvlPlusX = inspX + 71
		qualLblX = inspX + 95
		qualMinusX = inspX + 132
		qualValX = inspX + 163
		qualPlusX = inspX + 177
		partX = inspX + 200
	else
		pmBtnW = 20
		lvlLblX = inspX + 10
		lvlMinusX = inspX + 36
		lvlValX = inspX + 68
		lvlPlusX = inspX + 80
		qualLblX = inspX + 108
		qualMinusX = inspX + 146
		qualValX = inspX + 182
		qualPlusX = inspX + 198
		partX = inspX + 224
	end
	self.controls.lvlMinus.x = lvlMinusX
	self.controls.lvlMinus.y = rowCtrlY
	self.controls.lvlMinus.width = pmBtnW
	self.controls.lvlPlus.x = lvlPlusX
	self.controls.lvlPlus.y = rowCtrlY
	self.controls.lvlPlus.width = pmBtnW
	self.controls.qualMinus.x = qualMinusX
	self.controls.qualMinus.y = rowCtrlY
	self.controls.qualMinus.width = pmBtnW
	self.controls.qualPlus.x = qualPlusX
	self.controls.qualPlus.y = rowCtrlY
	self.controls.qualPlus.width = pmBtnW
	self.controls.partSelect.x = partX
	self.controls.partSelect.y = rowCtrlY
	self.controls.partSelect.width = m_max(46, (inspX + rightW - 8) - partX)

	-- 5 toggle buttons cleanly distributed across rightW - 20
	local togY = inspY + 104
	local innerW = rightW - 20
	local bGap = 4
	local wMain = m_floor(innerW * 0.21)
	local wEn = m_floor(innerW * 0.20)
	local wFull = m_floor(innerW * 0.21)
	local wSet = m_floor(innerW * 0.21)
	local wDel = innerW - (wMain + wEn + wFull + wSet + bGap * 4)
	self.controls.btnMakeMain.x = inspX + 10
	self.controls.btnMakeMain.y = togY
	self.controls.btnMakeMain.width = wMain
	self.controls.btnToggleEnabled.x = self.controls.btnMakeMain.x + wMain + bGap
	self.controls.btnToggleEnabled.y = togY
	self.controls.btnToggleEnabled.width = wEn
	self.controls.btnToggleFullDps.x = self.controls.btnToggleEnabled.x + wEn + bGap
	self.controls.btnToggleFullDps.y = togY
	self.controls.btnToggleFullDps.width = wFull
	self.controls.btnWeaponSet.x = self.controls.btnToggleFullDps.x + wFull + bGap
	self.controls.btnWeaponSet.y = togY
	self.controls.btnWeaponSet.width = wSet
	self.controls.btnDeleteSkill.x = self.controls.btnWeaponSet.x + wSet + bGap
	self.controls.btnDeleteSkill.y = togY
	self.controls.btnDeleteSkill.width = m_max(28, wDel)

	-- Right Gem Cutter Layout
	local cutY = inspY + inspH + 8
	local cutH = m_max(180, bodyH - inspH - 8)
	local modeSwitchW = compactInsp and 104 or 116
	self.controls.cutterModeSwitch.width = modeSwitchW
	self.controls.cutterModeSwitch.x = rightX + rightW - modeSwitchW - 8
	self.controls.cutterModeSwitch.y = cutY + 7

	local searchY = cutY + 34
	local filterW = m_min(164, m_floor((rightW - 26) * 0.46))
	self.controls.cutterSearch.x = rightX + 10
	self.controls.cutterSearch.y = searchY
	self.controls.cutterSearch.width = rightW - filterW - 26
	self.controls.cutterFilter.x = self.controls.cutterSearch.x + self.controls.cutterSearch.width + 6
	self.controls.cutterFilter.y = searchY
	self.controls.cutterFilter.width = filterW

	local betaBarY = searchY + 24
	if self.controls.showBetaGems then
		self.controls.showBetaGems.x = rightX + 10
		self.controls.showBetaGems.y = betaBarY
		self.controls.showBetaGems.state = (self.build.skillsTab and self.build.skillsTab.showLegacyGems == true)
	end

	local listY = searchY + 46
	local listH = m_max(80, cutH - 116)
	self.controls.cutterList.x = rightX + 10
	self.controls.cutterList.y = listY
	self.controls.cutterList.width = rightW - 20
	self.controls.cutterList.height = listH

	-- Update pixel widths of SkillCutterListControl columns so every gem name & stat is crystal clear!
	local colAvail = m_max(200, self.controls.cutterList.width - 18)
	local c2 = m_floor(colAvail * 0.19)
	local c3 = m_floor(colAvail * 0.19)
	local c4 = m_floor(colAvail * 0.17)
	local c1 = m_max(90, colAvail - c2 - c3 - c4)
	self.controls.cutterList.colList[1].width = c1
	self.controls.cutterList.colList[2].width = c2
	self.controls.cutterList.colList[3].width = c3
	self.controls.cutterList.colList[4].width = c4

	-- Bottom 3 Cutter action buttons cleanly distributed inside rightW - 20
	local actY = listY + listH + 6
	local actW = rightW - 20
	local wTog = m_floor(actW * 0.27)
	local wRem = m_floor(actW * 0.27)
	local wSlot = actW - wTog - wRem - 10
	self.controls.btnSlotGem.x = rightX + 10
	self.controls.btnSlotGem.y = actY
	self.controls.btnSlotGem.width = m_max(60, wSlot)
	self.controls.btnToggleSocketGem.x = self.controls.btnSlotGem.x + self.controls.btnSlotGem.width + 5
	self.controls.btnToggleSocketGem.y = actY
	self.controls.btnToggleSocketGem.width = wTog
	self.controls.btnToggleSocketGem.label = ultraCompactInsp and "Tog" or "Toggle"
	self.controls.btnRemoveSocketGem.x = self.controls.btnToggleSocketGem.x + wTog + 5
	self.controls.btnRemoveSocketGem.y = actY
	self.controls.btnRemoveSocketGem.width = wRem
	self.controls.btnRemoveSocketGem.label = ultraCompactInsp and "Rem" or "Unsocket"

	local cursorX, cursorY = GetCursorPos()
	local noTooltip = (self.dragState ~= nil and self.dragState.active)

	-- Process board clicks/wheel & global drag termination BEFORE standard controls
	self:HandleBoardInput(inputEvents, boardX, boardY, boardW, boardH, cursorX, cursorY)
	self:ProcessControlsInput(inputEvents, viewPort)

	-- 1. Full Obsidian PoE 2 Background
	SetDrawLayer(0)
	SetDrawColor(0.042, 0.045, 0.058, 1)
	DrawImage(nil, self.x, self.y, self.width, self.height)

	-- 2. Ornate Top PoE 2 Skills Header Bar
	SetDrawColor(0.072, 0.076, 0.096, 1)
	DrawImage(nil, self.x, self.y, self.width, headerH)
	drawRectBorder(self.x, self.y, self.width, headerH, 0.46, 0.37, 0.22, 0.95, 1)
	-- Antique gold bottom accent rule
	SetDrawColor(0.68, 0.54, 0.30, 0.85)
	DrawImage(nil, self.x, self.y + headerH - 2, self.width, 2)

	DrawString(hx + 6, hy + 2, "LEFT", 24, "FONTIN SC", "^xE8D4A8SKILLS")
	local spiritX = m_max(hx + 165, m_min(hx + 240, self.controls.skillSearch.x - 186))
	local clsName = (self.build.spec and self.build.spec.curAscendClassName ~= "None" and self.build.spec.curAscendClassName)
		or (self.build.spec and self.build.spec.curClassName) or "Exile"
	local classTitle = s_format("^x9E9585Lv %d %s", self.build.characterLevel or 1, truncStr(clsName, 16))
	DrawString(hx + 6, hy + 32, "LEFT", 12, "VAR", classTitle)

	-- Spirit Orb & Meter (always visible, compact when narrow)
	local mainOut = self.build.calcsTab and self.build.calcsTab.mainOutput
	local spiritCompact = (self.controls.skillSearch.x - spiritX < 176)
	if self.controls.skillSearch.x - spiritX >= 100 then
		self:DrawSpiritOrb(spiritX, hy + 8, mainOut, spiritCompact)
	else
		local freeSp = m_floor((mainOut and mainOut.SpiritUnreserved) or 0)
		local totSp = m_floor((mainOut and mainOut.Spirit) or 0)
		DrawString(hx + 86, hy + 8, "LEFT", 12, "FONTIN SC", (freeSp < 0 and colorCodes.NEGATIVE or "^x8CE6E2") .. s_format("Sp %d/%d", freeSp, totSp))
	end

	-- Live Gear Totals strip (top-right above search bar)
	local dpsTxt
	if narrowHeader then
		dpsTxt = s_format("^xB8A682DPS: ^7%s  ^xB8A682Psn: ^xB66CE8%s  ^xB8A682Full: ^7%s  ^xB8A682EHP: ^x6AC97F%s",
			fmtCompact(mainOut and mainOut.CombinedDPS or 0),
			fmtCompact(mainOut and mainOut.PoisonMaxStackDPS or 0),
			fmtCompact(mainOut and mainOut.FullDPS or 0),
			fmtCompact(mainOut and mainOut.TotalEHP or 0))
	else
		dpsTxt = s_format("^xB8A682Main DPS: ^7%s   ^xB8A682Max Poison: ^xB66CE8%s   ^xB8A682Full DPS: ^7%s   ^xB8A682EHP: ^x6AC97F%s",
			fmtCompact(mainOut and mainOut.CombinedDPS or 0),
			fmtCompact(mainOut and mainOut.PoisonMaxStackDPS or 0),
			fmtCompact(mainOut and mainOut.FullDPS or 0),
			fmtCompact(mainOut and mainOut.TotalEHP or 0))
	end
	DrawString(self.x + self.width - pad - 2, hy + 6, "RIGHT_X", narrowHeader and 12 or 13, "VAR", dpsTxt)

	-- 3. Left Panel: PoE 2 Skill Slots Board
	SetDrawColor(0.058, 0.062, 0.080, 1)
	DrawImage(nil, leftX, topY, leftW, bodyH)
	drawRectBorder(leftX, topY, leftW, bodyH, 0.44, 0.36, 0.22, 0.90, 1)

	local hdrGeom = self:ComputeRowGeometry(boardW, 5)
	-- Board Column Header Strip
	SetDrawColor(0.088, 0.092, 0.118, 1)
	DrawImage(nil, leftX + 1, topY + 1, leftW - 2, boardHeaderH - 1)
	SetDrawColor(0.42, 0.34, 0.21, 0.85)
	DrawImage(nil, leftX + 1, topY + boardHeaderH - 1, leftW - 2, 1)
	local hdrFontH = hdrGeom.compact and 11 or 13
	DrawString(leftX + 12, topY + 6, "LEFT", hdrFontH, "FONTIN SC", "^xC8B084SKILL GEM")
	local availMid = (boardW - hdrGeom.dpsColW) - hdrGeom.chainStartX
	local midHdrLabel
	if availMid >= 420 then
		midHdrLabel = "^xC8B084SUPPORT SOCKETS  ^x7A7264(L-Click: Slot | Drag: Move/Reorder | R-Click: On/Off)"
	elseif availMid >= 190 then
		midHdrLabel = "^xC8B084SUPPORT SOCKETS  ^x7A7264(Drag / Click)"
	elseif availMid >= 110 then
		midHdrLabel = "^xC8B084SUPPORT SOCKETS"
	else
		midHdrLabel = "^xC8B084SOCKETS"
	end
	DrawString(leftX + hdrGeom.chainStartX, topY + 6, "LEFT", hdrFontH, "FONTIN SC", midHdrLabel)
	DrawString(leftX + boardW - 10, topY + 6, "RIGHT_X", hdrFontH, "FONTIN SC", "^xC8B084GEAR DPS")

	-- Build filtered list of socket groups
	local list = self.build.skillsTab and self.build.skillsTab.socketGroupList or { }
	local visibleIndices = { }
	for i, grp in ipairs(list) do
		local activeGem = splitSocketGroup(grp)
		local label = (grp.displayLabel or (activeGem and activeGem.nameSpec) or "Skill"):lower()
		local match = (self.skillSearchText == "") or (label:find(self.skillSearchText, 1, true) ~= nil)
		if not match and self.skillSearchText ~= "" then
			for _, g in ipairs(grp.gemList or { }) do
				if (g.nameSpec or ""):lower():find(self.skillSearchText, 1, true) then
					match = true
					break
				end
			end
		end
		if match then
			t_insert(visibleIndices, i)
		end
	end

	local rowH = 74
	local rowGap = 6
	local rowPitch = rowH + rowGap
	local contentH = #visibleIndices * rowPitch + 12
	self.controls.boardScroll:SetContentDimension(contentH, boardH)
	local scrollOffset = self.controls.boardScroll.offset or 0

	wipeTable(self.hitZones)
	local rowPositions = { }
	self.boardRect = {
		x = boardX,
		y = boardY,
		w = boardW,
		h = boardH,
		rowH = rowH,
		rowGap = rowGap,
		rowPitch = rowPitch,
		scrollOffset = scrollOffset,
		visibleIndices = visibleIndices,
		rowPositions = rowPositions,
	}

	local ds = self.dragState
	local dragTarget = (ds and ds.active) and ds.target or nil

	-- Clipped viewport for the scrollable PoE 2 skill rows!
	SetViewport(boardX, boardY, boardW, boardH)
	if #visibleIndices == 0 then
		DrawString(boardW * 0.5, 48, "CENTER_X", 15, "FONTIN SC", "^x9E927E" .. (#list == 0 and "No skill gems yet - click '+ Cut New Skill' above!" or "No skills match your search filter."))
	else
		for vPos, groupIdx in ipairs(visibleIndices) do
			local grp = list[groupIdx]
			local ry = 6 + (vPos - 1) * rowPitch - scrollOffset
			local absRy = boardY + ry
			t_insert(rowPositions, { groupIdx = groupIdx, absRy = absRy, midY = absRy + rowH * 0.5 })

			if ry + rowH >= -10 and ry <= boardH + 10 then
				local activeGem, _, supports = splitSocketGroup(grp)
				local ge = getGrantedEffect(activeGem)
				local gm = self.groupMetrics[groupIdx] or { }
				local isSelected = (groupIdx == self.selectedGroupIdx)
				local isMain = (groupIdx == self.build.mainSocketGroup)
				local isRowHover = pointInRect(cursorX, cursorY, boardX + 6, absRy, boardW - 12, rowH)
				local isRowSource = (ds and ds.active and ds.kind == "SKILL_ROW" and ds.srcGroupIdx == groupIdx)
				local isRowDropTarget = (dragTarget and dragTarget.groupIdx == groupIdx and dragTarget.appendToRow)

				-- Register row hitbox (added first so child hitboxes take priority!)
				t_insert(self.hitZones, {
					kind = "ROW", groupIdx = groupIdx,
					x = boardX + 6, y = absRy, w = boardW - 12, h = rowH,
				})

				-- Row Surface
				if isSelected then
					SetDrawColor(0.150, 0.130, 0.096, isRowSource and 0.45 or 1)
				elseif isRowHover then
					SetDrawColor(0.122, 0.128, 0.158, isRowSource and 0.45 or 1)
				elseif grp.enabled then
					SetDrawColor(0.090, 0.096, 0.122, isRowSource and 0.45 or 1)
				else
					SetDrawColor(0.068, 0.070, 0.086, isRowSource and 0.45 or 0.95)
				end
				DrawImage(nil, 6, ry, boardW - 12, rowH)

				-- Subtle alternating horizontal PoE 2 gem mod background sheen
				if assets.gemModBg and assets.gemModBg.found and isSelected and not isRowSource then
					SetDrawColor(1, 0.90, 0.65, 0.12)
					DrawImage(assets.gemModBg.handle, 6, ry + 1, boardW - 12, rowH - 2)
				end

				-- Row Border (reflects valid/invalid row drop target when dragging onto row body)
				if isRowDropTarget then
					if dragTarget.valid then
						drawRectBorder(6, ry, boardW - 12, rowH, 0.30, 0.90, 0.55, 1, 2)
					else
						drawRectBorder(6, ry, boardW - 12, rowH, 0.92, 0.24, 0.24, 1, 2)
					end
				elseif isSelected then
					drawRectBorder(6, ry, boardW - 12, rowH, 0.84, 0.68, 0.36, 1, 2)
				elseif isMain then
					drawRectBorder(6, ry, boardW - 12, rowH, 0.66, 0.56, 0.32, 0.95, 1)
				else
					drawRectBorder(6, ry, boardW - 12, rowH, 0.30, 0.26, 0.20, 0.85, 1)
				end

				-- Left Main-Skill vertical gold bar + subtle row drag grip dots
				if isMain then
					SetDrawColor(0.92, 0.74, 0.34, 1)
					DrawImage(nil, 6, ry + 2, 4, rowH - 4)
				elseif not grp.enabled then
					SetDrawColor(0.55, 0.20, 0.20, 0.85)
					DrawImage(nil, 6, ry + 2, 3, rowH - 4)
				end
				SetDrawColor(0.58, 0.50, 0.34, 0.65)
				for dotRow = 0, 2 do
					DrawImage(nil, 10, ry + 27 + dotRow * 8, 2, 3)
				end
				t_insert(self.hitZones, {
					kind = "ROW_HANDLE", groupIdx = groupIdx,
					x = boardX + 6, y = absRy, w = 8, h = rowH,
				})

				local rowGeom = self:ComputeRowGeometry(boardW, m_max(5, m_min(6, #supports)))
				local iconX, iconY, iconSize = rowGeom.iconX, ry + m_floor((rowH - rowGeom.iconSize) * 0.5), rowGeom.iconSize
				self:DrawActiveSkillIcon(iconX, iconY, iconSize, activeGem, ge, grp.enabled, isMain, isSelected)
				t_insert(self.hitZones, {
					kind = "ACTIVE_ICON", groupIdx = groupIdx,
					x = boardX + iconX, y = absRy + (iconY - ry), w = iconSize, h = iconSize,
				})

				-- B. Skill Title, Part Pill & Quick Controls
				local nameColX = rowGeom.nameColX
				local skillTitle = grp.displayLabel or (activeGem and activeGem.nameSpec) or "Empty Skill Group"
				local titleCol = not grp.enabled and "^x6A655C" or (isMain and "^xF5DFAC" or "^xE8DBC0")
				local maxTitleChars = rowGeom.compact and 12 or (rowGeom.medium and 16 or 20)
				DrawString(nameColX, ry + 8, "LEFT", rowGeom.compact and 13 or 15, "FONTIN SC", titleCol .. truncStr(skillTitle, maxTitleChars))

				-- Line 2: Part / Sub-Skill selector pill (supports both multi-effect skills like Shockwave Totem / Ancestral Warrior Totem and multi-part statSets like Rolling Slam / Gas Arrow!)
				local metaX = nameColX
				local metaY = ry + 28
				local hasPill = false
				local partOpts, curPartOptIdx = buildSkillPartOptions(grp, activeGem, ge)
				if #partOpts > 1 then
					hasPill = true
					local partName = (partOpts[curPartOptIdx] and partOpts[curPartOptIdx].label) or "Part"
					local pillTxt = truncStr(partName, rowGeom.compact and 7 or 12) .. " v"
					local pw = m_min(rowGeom.nameColW - 2, m_max(38, DrawStringWidth(11, "VAR", pillTxt) + 10))
					if rowGeom.compact then
						pw = m_min(rowGeom.nameColW - 2, m_max(46, #pillTxt * 6 + 8))
					end
					local pillHover = pointInRect(cursorX, cursorY, boardX + metaX, absRy + 28, pw, 16)
					SetDrawColor(pillHover and 0.28 or 0.16, pillHover and 0.23 or 0.15, pillHover and 0.14 or 0.18, 1)
					DrawImage(nil, metaX, metaY, pw, 16)
					drawRectBorder(metaX, metaY, pw, 16, 0.62, 0.50, 0.28, 0.9, 1)
					DrawString(metaX + 4, metaY + 2, "LEFT", rowGeom.compact and 10 or 11, "VAR", "^xE6D2A2" .. pillTxt)
					t_insert(self.hitZones, {
						kind = "PART_PILL", groupIdx = groupIdx,
						x = boardX + metaX, y = absRy + 28, w = pw, h = 16,
					})
					metaX = metaX + pw + 4
				end
				if (not rowGeom.compact or not hasPill) then
					if (gm.spiritCost or 0) > 0 then
						DrawString(metaX, metaY + 2, "LEFT", rowGeom.compact and 10 or 11, "VAR", s_format("^x66D9D9%d Sp", gm.spiritCost))
					elseif (gm.manaCost or 0) > 0 then
						DrawString(metaX, metaY + 2, "LEFT", rowGeom.compact and 10 or 11, "VAR", s_format("^x72A8F8%d Mana", m_floor(gm.manaCost + 0.5)))
					elseif grp.source then
						local srcTag = grp.source == "Default Attack" and "Wpn" or "Item"
						DrawString(metaX, metaY + 2, "LEFT", rowGeom.compact and 10 or 11, "VAR", "^xB89862" .. srcTag)
					end
				end

				-- Line 3: Compact interactive micro-pills [ON/OFF] [*Main] [Full] [x]
				local py = ry + 50
				local px = nameColX
				local pillGap = rowGeom.compact and 2 or 4
				local onW = rowGeom.compact and 22 or 30
				local mainW = rowGeom.compact and 26 or 38
				local fullW = rowGeom.compact and 22 or 34
				local delW = rowGeom.compact and 14 or 18

				SetDrawColor(grp.enabled and 0.11 or 0.22, grp.enabled and 0.24 or 0.10, grp.enabled and 0.14 or 0.10, 1)
				DrawImage(nil, px, py, onW, 15)
				drawRectBorder(px, py, onW, 15, grp.enabled and 0.25 or 0.55, grp.enabled and 0.58 or 0.22, grp.enabled and 0.30 or 0.22, 0.9, 1)
				DrawString(px + onW * 0.5, py + 2, "CENTER_X", 10, "VAR", grp.enabled and "^x72E08AON" or "^xE06060OFF")
				t_insert(self.hitZones, { kind = "TOGGLE_ON", groupIdx = groupIdx, x = boardX + px, y = absRy + 50, w = onW, h = 15 })
				px = px + onW + pillGap

				SetDrawColor(isMain and 0.28 or 0.12, isMain and 0.22 or 0.12, isMain and 0.10 or 0.15, 1)
				DrawImage(nil, px, py, mainW, 15)
				drawRectBorder(px, py, mainW, 15, isMain and 0.84 or 0.34, isMain and 0.68 or 0.32, isMain and 0.32 or 0.34, 0.9, 1)
				local mainPillTxt = rowGeom.compact and (isMain and "^xF5D27A*M" or "^x8E8880M") or (isMain and "^xF5D27A*Main" or "^x8E8880Main")
				DrawString(px + mainW * 0.5, py + 2, "CENTER_X", 10, "VAR", mainPillTxt)
				t_insert(self.hitZones, { kind = "TOGGLE_MAIN", groupIdx = groupIdx, x = boardX + px, y = absRy + 50, w = mainW, h = 15 })
				px = px + mainW + pillGap

				local incFull = grp.includeInFullDPS == true
				SetDrawColor(incFull and 0.14 or 0.11, incFull and 0.22 or 0.12, incFull and 0.28 or 0.15, 1)
				DrawImage(nil, px, py, fullW, 15)
				drawRectBorder(px, py, fullW, 15, incFull and 0.38 or 0.32, incFull and 0.65 or 0.32, incFull and 0.88 or 0.34, 0.9, 1)
				local fullPillTxt = rowGeom.compact and (incFull and "^x80C8FFF" or "^x7A7876F") or (incFull and "^x80C8FFFull" or "^x7A7876Full")
				DrawString(px + fullW * 0.5, py + 2, "CENTER_X", 10, "VAR", fullPillTxt)
				t_insert(self.hitZones, { kind = "TOGGLE_FULL", groupIdx = groupIdx, x = boardX + px, y = absRy + 50, w = fullW, h = 15 })
				px = px + fullW + pillGap

				if grp.source == nil then
					SetDrawColor(0.20, 0.10, 0.10, 0.9)
					DrawImage(nil, px, py, delW, 15)
					drawRectBorder(px, py, delW, 15, 0.50, 0.22, 0.22, 0.9, 1)
					DrawString(px + delW * 0.5, py + 2, "CENTER_X", 10, "VAR", "^xE07070x")
					t_insert(self.hitZones, { kind = "DELETE_ROW", groupIdx = groupIdx, x = boardX + px, y = absRy + 50, w = delW, h = 15 })
				end

				-- C. Iconic PoE 2 Connected 5-Socket Support Chain (strictly bounded inside chainStartX..chainEndX!)
				local numSockets = rowGeom.numSockets
				local sockSpacing = rowGeom.sockSpacing
				local sockR = rowGeom.sockR
				local sockY = ry + 30
				local firstSockX = rowGeom.firstSockX
				local lastSockX = rowGeom.lastSockX

				-- Forged horizontal link track connecting sockets
				local trackY = sockY - 3
				SetDrawColor(0.20, 0.17, 0.13, 0.95)
				DrawImage(nil, firstSockX, trackY, lastSockX - firstSockX, 6)
				SetDrawColor(0.42, 0.34, 0.20, 0.80)
				DrawImage(nil, firstSockX, trackY + 2, lastSockX - firstSockX, 2)

				-- Highlighted antique gold link segments between filled sockets
				if #supports > 0 then
					local filledEndX = firstSockX + (m_min(numSockets, #supports) - 1) * sockSpacing
					if filledEndX > firstSockX then
						SetDrawColor(0.76, 0.60, 0.30, 0.95)
						DrawImage(nil, firstSockX, trackY + 1, filledEndX - firstSockX, 4)
						SetDrawColor(0.96, 0.82, 0.48, 0.85)
						DrawImage(nil, firstSockX, trackY + 2, filledEndX - firstSockX, 1)
					end
				end

				for sIdx = 1, numSockets do
					local sx = firstSockX + (sIdx - 1) * sockSpacing
					local entry = supports[sIdx]
					local isTarget = (isSelected and self.cutterMode == "SUPPORT" and self.selectedSocketSlot == sIdx)
					local hzPad = m_min(3, m_max(1, m_floor(sockSpacing * 0.5 - sockR)))
					local isSockHover = pointInRect(cursorX, cursorY, boardX + sx - sockR - hzPad, absRy + (sockY - ry) - sockR - hzPad, (sockR + hzPad) * 2, (sockR + hzPad) * 2)
					local isInvalid = (gm.invalidSupports and gm.invalidSupports[sIdx]) == true
					local dragHighlight = nil
					if ds and ds.active then
						if ds.kind == "SUPPORT_SOCKET" and ds.srcGroupIdx == groupIdx and ds.srcSocketSlot == sIdx then
							dragHighlight = "SOURCE"
						elseif dragTarget and dragTarget.kind == "SOCKET" and dragTarget.groupIdx == groupIdx and dragTarget.socketSlot == sIdx then
							dragHighlight = dragTarget.valid and "VALID" or "INVALID"
						end
					end

					self:DrawSupportSocket(sx, sockY, sockR, entry, isTarget, isSockHover, isInvalid, grp.enabled, dragHighlight, sockSpacing)

					t_insert(self.hitZones, {
						kind = "SOCKET",
						groupIdx = groupIdx,
						socketSlot = sIdx,
						isInvalid = isInvalid,
						x = boardX + sx - sockR - hzPad,
						y = absRy + (sockY - ry) - sockR - hzPad,
						w = (sockR + hzPad) * 2,
						h = (sockR + hzPad) * 2,
					})
				end

				-- D. Right Column: Per-Row Live Gear-Calculated DPS & Poison
				local rightEdge = boardW - 10
				if gm.isBuffOnly then
					local buffLbl = (gm.spiritCost or 0) > 0 and "^x66D9D9Spirit" or "^x9A958ABuff"
					if not rowGeom.compact then
						buffLbl = (gm.spiritCost or 0) > 0 and "^x66D9D9Spirit Buff" or "^x9A958AUtility / Buff"
					end
					DrawString(rightEdge, ry + 18, "RIGHT_X", rowGeom.compact and 12 or 14, "FONTIN SC", buffLbl)
					DrawString(rightEdge, ry + 38, "RIGHT_X", rowGeom.compact and 10 or 11, "VAR", grp.enabled and "^x72E08AActive" or "^x806060Disabled")
				else
					local dpsCol = grp.enabled and "^xF2E4C4" or "^x6C6860"
					local dpsSuffix = gm.isMinion and " MinDPS" or " DPS"
					DrawString(rightEdge, ry + 11, "RIGHT_X", rowGeom.compact and 13 or 16, "FONTIN SC", dpsCol .. fmtCompact(gm.combinedDPS) .. dpsSuffix)
					if (gm.poisonMaxStackDPS or 0) > 0 then
						local stacks = m_floor(gm.maxPoisonStacks or 1)
						local psnFmt = rowGeom.compact and "^xC47CF2Psn %s x%d" or "^xC47CF2Max Psn: %s (x%d)"
						DrawString(rightEdge, ry + 32, "RIGHT_X", rowGeom.compact and 10 or 11, "VAR",
							s_format(psnFmt, fmtCompact(gm.poisonMaxStackDPS), stacks))
					elseif (gm.bleedDPS or 0) > 0 then
						DrawString(rightEdge, ry + 32, "RIGHT_X", rowGeom.compact and 10 or 11, "VAR",
							s_format("^xE06060Bleed: %s DPS", fmtCompact(gm.bleedDPS)))
					elseif (gm.igniteDPS or 0) > 0 then
						DrawString(rightEdge, ry + 32, "RIGHT_X", rowGeom.compact and 10 or 11, "VAR",
							s_format("^xFF8833Ignite: %s DPS", fmtCompact(gm.igniteDPS)))
					elseif (gm.aftershockChance or 0) > 0 then
						DrawString(rightEdge, ry + 32, "RIGHT_X", rowGeom.compact and 10 or 11, "VAR",
							s_format("^xE8B858Avg %s | %d%% AS", fmtCompact(gm.avgHit), m_floor(gm.aftershockChance)))
					else
						local hitFmt = rowGeom.compact and "^xA0A6B4%s | %.0f%%c" or "^xA0A6B4Avg %s | %.1f%% Crit"
						DrawString(rightEdge, ry + 32, "RIGHT_X", rowGeom.compact and 10 or 11, "VAR",
							s_format(hitFmt, fmtCompact(gm.avgHit or gm.hitDPS), gm.critChance or 0))
					end
					local spdFmt = rowGeom.compact and "^x88847C%.2f/s" or "^x88847C%.2f/s | %.0f%% Hit"
					DrawString(rightEdge, ry + 49, "RIGHT_X", rowGeom.compact and 10 or 11, "VAR",
						s_format(spdFmt, gm.speed or 0, gm.hitChance or 0))
				end
			end
		end
	end
	SetViewport()

	-- Insertion bar for ROW_GAP / NEW_ROW drags
	if dragTarget and dragTarget.valid and (dragTarget.kind == "ROW_GAP" or dragTarget.kind == "NEW_ROW") and dragTarget.insertIdx then
		self:DrawBoardInsertionLine(boardX, boardY, boardW, boardH, dragTarget.insertIdx)
	end

	-- 4. Right Panel Top: Selected Skill Inspector Card (with Real PoE 2 Gem Banner Art!)
	SetDrawColor(0.064, 0.068, 0.088, 1)
	DrawImage(nil, inspX, inspY, rightW, inspH)
	drawRectBorder(inspX, inspY, rightW, inspH, 0.56, 0.45, 0.26, 0.95, 1)

	local selGrp = self:GetSelectedGroup()
	local selActive, _, selSupports = splitSocketGroup(selGrp)
	local selGe = getGrantedEffect(selActive)
	local selGm = (self.selectedGroupIdx and self.groupMetrics[self.selectedGroupIdx]) or { }

	-- Atmospheric official PoE 2 gem art background banner inside header
	local bannerH = 66
	local bgArt = selGe and getSkillAsset(selGe.id)
	if bgArt then
		SetDrawColor(0.75, 0.72, 0.68, 0.32)
		DrawImage(bgArt.handle, inspX + rightW - 220, inspY + 1, 219, bannerH + 24, unpack(bgArt))
	end
	if assets.gemHeader and assets.gemHeader.found then
		SetDrawColor(0.95, 0.90, 0.80, 0.92)
		DrawImage(assets.gemHeader.handle, inspX + 1, inspY + 1, m_min(rightW - 2, 370), 56)
	end
	if assets.gemSeparator and assets.gemSeparator.found then
		SetDrawColor(0.88, 0.78, 0.58, 0.85)
		DrawImage(assets.gemSeparator.handle, inspX + 12, inspY + bannerH - 4, rightW - 24, 8)
	end

	if selGrp then
		self:DrawActiveSkillIcon(inspX + 12, inspY + 8, 50, selActive, selGe, selGrp.enabled, self.selectedGroupIdx == self.build.mainSocketGroup, true)
		local selName = selGrp.displayLabel or (selActive and selActive.nameSpec) or "Selected Skill"
		local selBeta = isBetaGem(selActive and selActive.gemData, selGe)
		local nameMaxChars = compactInsp and 18 or 24
		local betaSuffix = selBeta and " ^xE09050[Beta]" or ""
		DrawString(inspX + 70, inspY + 10, "LEFT", compactInsp and 16 or 18, "FONTIN SC", "^xF2E0B6" .. truncStr(selName, nameMaxChars) .. betaSuffix)
		local tagStr = (selActive and selActive.gemData and selActive.gemData.tagString) or (selGrp.source or "Skill Gem")
		DrawString(inspX + 70, inspY + 34, "LEFT", 12, "VAR", "^x9A9284" .. truncStr(tagStr, compactInsp and 32 or 44))
		DrawString(inspX + 70, inspY + 50, "LEFT", 11, "VAR",
			s_format("^xC8B084Linked Supports: ^7%d / 5", #selSupports))

		-- Level & Quality numeric readouts between [-] and [+] buttons (cleanly spaced from Qual:)
		DrawString(lvlLblX, rowCtrlY + 3, "LEFT", ultraCompactInsp and 11 or 12, "VAR", ultraCompactInsp and "^xC8B084Lv:" or "^xC8B084Lvl:")
		DrawString(lvlValX, rowCtrlY + 3, "CENTER_X", ultraCompactInsp and 11 or 12, "VAR", "^7" .. tostring((selActive and selActive.level) or 1))
		DrawString(qualLblX, rowCtrlY + 3, "LEFT", ultraCompactInsp and 11 or 12, "VAR", ultraCompactInsp and "^xC8B084Q:" or "^xC8B084Qual:")
		DrawString(qualValX, rowCtrlY + 3, "CENTER_X", ultraCompactInsp and 11 or 12, "VAR", "^x76B4FF" .. tostring((selActive and selActive.quality) or 0) .. "%")

		-- Live Gear-Calculated 8-Stat Breakdown Box
		local boxX, boxY = inspX + 10, inspY + 132
		local boxW, boxH = rightW - 20, inspH - 142
		SetDrawColor(0.045, 0.048, 0.064, 0.96)
		DrawImage(nil, boxX, boxY, boxW, boxH)
		drawRectBorder(boxX, boxY, boxW, boxH, 0.34, 0.28, 0.18, 0.9, 1)
		DrawString(boxX + 8, boxY + 5, "LEFT", compactInsp and 11 or 12, "FONTIN SC",
			compactInsp and "^xC8B084LIVE CALCULATION (GEAR & TREE)" or "^xC8B084LIVE CALCULATION WITH EQUIPPED GEAR & TREE")

		local col1X = boxX + 8
		local col1ValX = boxX + m_floor(boxW * 0.48)
		local col2X = boxX + m_floor(boxW * 0.52)
		local col2ValX = boxX + boxW - 8
		local sy = boxY + 25
		local lineStep = 22
		local compactBox = (boxW < 380)
		local ultraCompactBox = (boxW < 240)
		local statFontH = ultraCompactBox and 10 or (compactBox and 11 or 12)
		local r1RightLbl, r1RightVal, r2RightLbl, r2RightVal
		if (selGm.poisonMaxStackDPS or 0) > 0 then
			r1RightLbl = ultraCompactBox and "PsnMax:" or (compactBox and "Max Psn:" or "Max-Stack Poison:")
			r1RightVal = "^xC47CF2" .. (ultraCompactBox and s_format("%s x%d", fmtCompact(selGm.poisonMaxStackDPS), m_floor(selGm.maxPoisonStacks or 1))
				or s_format("%s (x%d)", fmtCompact(selGm.poisonMaxStackDPS), m_floor(selGm.maxPoisonStacks or 1)))
			r2RightLbl = compactBox and "Psn/Stk:" or "Poison DPS / Stack:"
			r2RightVal = "^xB67AE8" .. ((selGm.poisonDPS or 0) > 0 and fmtCompact(selGm.poisonDPS) or "-")
		elseif (selGm.bleedDPS or 0) > 0 or (selGm.igniteDPS or 0) > 0 then
			r1RightLbl = (selGm.bleedDPS or 0) >= (selGm.igniteDPS or 0) and "Bleed DPS:" or "Ignite DPS:"
			r1RightVal = (selGm.bleedDPS or 0) >= (selGm.igniteDPS or 0) and ("^xE06060" .. fmtCompact(selGm.bleedDPS)) or ("^xFF8833" .. fmtCompact(selGm.igniteDPS))
			r2RightLbl = compactBox and "Avg Hit:" or "Average Hit:"
			r2RightVal = "^7" .. fmtCompact(selGm.avgHit or 0)
		else
			r1RightLbl = compactBox and "Avg Hit:" or "Average Hit:"
			r1RightVal = "^7" .. fmtCompact(selGm.avgHit or 0)
			if (selGm.aftershockChance or 0) > 0 then
				r2RightLbl = compactBox and "Aftershk:" or "Aftershock Chance:"
				r2RightVal = s_format("^xE8B858%d%%", m_floor(selGm.aftershockChance))
			else
				r2RightLbl = compactBox and "Dot/Ail:" or "Bleed / Ignite:"
				r2RightVal = "^8-"
			end
		end

		local rows = {
			{ selGm.isMinion and (compactBox and "Minion:" or "Minion DPS:") or (compactBox and "Combined:" or "Combined DPS:"), "^xF5E3BC" .. fmtCompact(selGm.combinedDPS), r1RightLbl, r1RightVal },
			{ ultraCompactBox and "Hit:" or "Hit DPS:", "^7" .. fmtCompact(selGm.hitDPS), r2RightLbl, r2RightVal },
			{ compactBox and "Crit:" or "Crit Chance / Multi:", s_format("^7%.1f%% x %.0f%%", selGm.critChance or 0, (selGm.critMulti or 1) * 100), compactBox and "Speed:" or "Attack / Cast Speed:", s_format("^7%.2f/s", selGm.speed or 0) },
			{ compactBox and "Hit %:" or "Hit Chance:", s_format("^7%.0f%%", selGm.hitChance or 0), compactBox and "Cost:" or "Mana / Spirit Cost:", (selGm.spiritCost or 0) > 0 and s_format("^x66D9D9%d Sp", selGm.spiritCost) or s_format("^x72A8F8%d Mn", m_floor((selGm.manaCost or 0) + 0.5)) },
		}
		for rIdx, rData in ipairs(rows) do
			local ly = sy + (rIdx - 1) * lineStep
			if rIdx % 2 == 1 then
				SetDrawColor(0.08, 0.085, 0.11, 0.65)
				DrawImage(nil, boxX + 2, ly - 2, boxW - 4, lineStep - 2)
			end
			DrawString(col1X, ly + 1, "LEFT", statFontH, "VAR", "^x9A9284" .. rData[1])
			DrawString(col1ValX, ly + 1, "RIGHT_X", statFontH, "VAR", rData[2])
			DrawString(col2X, ly + 1, "LEFT", statFontH, "VAR", "^x9A9284" .. rData[3])
			DrawString(col2ValX, ly + 1, "RIGHT_X", statFontH, "VAR", rData[4])
		end
	else
		DrawString(inspX + rightW * 0.5, inspY + 98, "CENTER_X", 14, "FONTIN SC", "^x9E927ENo Skill Selected")
		DrawString(inspX + rightW * 0.5, inspY + 122, "CENTER_X", 12, "VAR", "^x7A7264Select a row or click '+ New Skill'")
	end

	-- 5. Right Panel Bottom: Live Searchable Gem Cutter
	SetDrawColor(0.064, 0.068, 0.088, 1)
	DrawImage(nil, rightX, cutY, rightW, cutH)
	drawRectBorder(rightX, cutY, rightW, cutH, 0.56, 0.45, 0.26, 0.95, 1)

	local compactCutterHdr = (rightW < 380)
	local cutterHeader
	if self.cutterMode == "ACTIVE" then
		cutterHeader = compactCutterHdr and "^xE8D4A8CUT ACTIVE GEM" or "^xE8D4A8CUT ACTIVE / SPIRIT GEM"
	else
		local targetDesc = self.selectedSocketSlot and s_format(" [#%d]", self.selectedSocketSlot) or (compactCutterHdr and " [Next]" or " [Next Open]")
		cutterHeader = (compactCutterHdr and "^xE8D4A8SUPPORT CUTTER^xC8A55C" or "^xE8D4A8SUPPORT GEM CUTTER^xC8A55C") .. targetDesc
	end
	DrawString(rightX + 10, cutY + 9, "LEFT", compactCutterHdr and 13 or 14, "FONTIN SC", cutterHeader)
	DrawString(rightX + rightW - 10, betaBarY + 2, "RIGHT_X", 11, "VAR", s_format("^x8A8274%d gems", #self.cutterDisplayRows))

	-- Draw all interactive controls (buttons, dropdowns, search bars, scrollbar, Gem Cutter list)
	self:DrawControls(viewPort, noTooltip and self or nil)

	-- 6. Active Drag Floating Ghost
	if noTooltip then
		self:DrawDragFeedback(viewPort)
	else
		-- 7. Hover Tooltip Layer (PoE 2 Authentic GemTooltip on top!)
		local hoveredZone = self:BuildHoverTooltip(cursorX, cursorY, boardX, boardY, boardW, boardH)
		if hoveredZone then
			SetDrawLayer(nil, 100)
			self.hoverTooltip:Draw(hoveredZone.x, hoveredZone.y, hoveredZone.w, hoveredZone.h, viewPort)
			SetDrawLayer(nil, 0)
		end
	end
end

return SkillSlotsTabClass
