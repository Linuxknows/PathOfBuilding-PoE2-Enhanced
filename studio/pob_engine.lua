-- Path of Building (PoE2) Studio — Warm LuaJIT JSON-RPC Engine
-- Runs PoB2's exact HeadlessWrapper calculation engine (`src/`) and communicates
-- via line-delimited JSON on stdin/stdout (stdout carries ONLY single-line JSON).

local realStdout = io.stdout
local realStderr = io.stderr

-- Redirect print immediately so startup messages never pollute stdout JSON stream
local function logErr(...)
	local parts = {}
	for i = 1, select("#", ...) do
		parts[i] = tostring(select(i, ...))
	end
	realStderr:write(table.concat(parts, "\t") .. "\n")
	realStderr:flush()
end
print = logErr

-- =========================================================================
-- 1. WORKING DIRECTORY & BOOTSTRAP (works from repo root, studio/, or src/)
-- =========================================================================

local function ensureSrcWorkingDir()
	local f = io.open("HeadlessWrapper.lua", "r")
	if f then
		f:close()
		return
	end
	local ok, ffi = pcall(require, "ffi")
	if ok then
		pcall(ffi.cdef, [[ int chdir(const char *path); ]])
		for _, candidate in ipairs({ "src", "../src" }) do
			local cf = io.open(candidate .. "/HeadlessWrapper.lua", "r")
			if cf then
				cf:close()
				if ffi.C.chdir(candidate) == 0 then
					return
				end
			end
		end
	end
	realStderr:write("Error: Could not locate src/HeadlessWrapper.lua from current directory.\n")
	os.exit(2)
end

ensureSrcWorkingDir()

if not package.path:find("../runtime/lua/?.lua", 1, true) then
	package.path = "../runtime/lua/?.lua;../runtime/lua/?/init.lua;./?.lua;" .. package.path
end

-- Preload lua-utf8 shim (same pattern as spec/run_headless_specs.lua)
if not package.preload["lua-utf8"] then
	package.preload["lua-utf8"] = function()
		local utf8 = {}
		for k, v in pairs(string) do
			utf8[k] = v
		end
		function utf8.next(s, i, step)
			step = step or 1
			local pos = (i or 1) + step
			if pos < 1 or pos > #s + 1 then
				return nil
			end
			return pos
		end
		function utf8.len(s)
			return #s
		end
		return utf8
	end
end

-- Wrap loadfile & dofile to strip #@ shebang lines
function loadfile(filename, mode, env)
	local f, err = io.open(filename, "r")
	if not f then
		return nil, err
	end
	local content = f:read("*a")
	f:close()
	if content:sub(1, 2) == "#@" then
		local nl = content:find("\n", 1, true)
		if nl then
			content = "--" .. content:sub(1, nl - 1) .. content:sub(nl)
		else
			content = "--" .. content
		end
	end
	local chunk, lerr = loadstring(content, "@" .. filename)
	if not chunk then
		return nil, lerr
	end
	if env then
		setfenv(chunk, env)
	end
	return chunk
end

function dofile(filename)
	local chunk, err = loadfile(filename)
	if not chunk then
		error(err, 2)
	end
	return chunk()
end

-- Silence ConPrintf before and after HeadlessWrapper load
function ConPrintf(...) end

dofile("HeadlessWrapper.lua")
if main then main.disableDevAutoSave = true end

-- Re-silence prints/ConPrintf in case Launch.lua / Common.lua redefined them
print = logErr
function ConPrintf(...) end

-- Provide real zlib Deflate via LuaJIT FFI (headless _SimpleGraphic.def.lua stubs Deflate to "")
do
	local okFfi, ffi = pcall(require, "ffi")
	if okFfi then
		pcall(ffi.cdef, [[
			unsigned long compressBound(unsigned long sourceLen);
			int compress2(uint8_t *dest, unsigned long *destLen, const uint8_t *source, unsigned long sourceLen, int level);
		]])
		local okZ, libz
		for _, libName in ipairs({ "z", "zlib1", "zlib", "libz.1.dylib" }) do
			okZ, libz = pcall(ffi.load, libName)
			if okZ and libz then break end
		end
		if okZ and libz then
			function Deflate(data)
				if type(data) ~= "string" or #data == 0 then
					return ""
				end
				local srcLen = #data
				local bound = libz.compressBound(srcLen)
				local buf = ffi.new("uint8_t[?]", bound)
				local outLen = ffi.new("unsigned long[1]", bound)
				local rc = libz.compress2(buf, outLen, data, srcLen, 9)
				if rc ~= 0 then
					return nil, "zlib compress2 failed with code " .. tostring(rc)
				end
				return ffi.string(buf, tonumber(outLen[0]))
			end
		end
	end
end

-- =========================================================================
-- 2. MINIMAL SELF-CONTAINED PURE-LUA JSON CODEC
-- =========================================================================

local json = {}
local ARRAY_MT = { __jsontype = "array" }
local OBJECT_MT = { __jsontype = "object" }

local function asArray(t)
	return setmetatable(t or {}, ARRAY_MT)
end

local function asObject(t)
	return setmetatable(t or {}, OBJECT_MT)
end

local escapeMap = {
	['"'] = '\\"',
	['\\'] = '\\\\',
	['\b'] = '\\b',
	['\f'] = '\\f',
	['\n'] = '\\n',
	['\r'] = '\\r',
	['\t'] = '\\t',
}

local function escapeString(s)
	return '"' .. s:gsub('[%z\1-\31\\"]', function(c)
		return escapeMap[c] or string.format("\\u%04x", c:byte())
	end) .. '"'
end

local function isArrayTable(t)
	local mt = getmetatable(t)
	if mt == ARRAY_MT then return true end
	if mt == OBJECT_MT then return false end
	local count = 0
	local maxIdx = 0
	for k in pairs(t) do
		if type(k) ~= "number" or k <= 0 or math.floor(k) ~= k then
			return false
		end
		count = count + 1
		if k > maxIdx then maxIdx = k end
	end
	return count > 0 and count == maxIdx
end

local MAX_JSON_DEPTH = 64

local function encodeVal(v, seen, depth)
	depth = depth or 0
	local tv = type(v)
	if v == nil then
		return "null"
	elseif tv == "boolean" then
		return v and "true" or "false"
	elseif tv == "number" then
		if v ~= v or v == math.huge or v == -math.huge then
			return "0"
		end
		if math.floor(v) == v and math.abs(v) < 1e15 then
			return string.format("%.0f", v)
		end
		return string.format("%.10g", v)
	elseif tv == "string" then
		return escapeString(v)
	elseif tv == "table" then
		if depth >= MAX_JSON_DEPTH then
			error("JSON encode max depth exceeded")
		end
		if seen[v] then
			return "null"
		end
		seen[v] = true
		local nextDepth = depth + 1
		local res
		if isArrayTable(v) then
			local out = {}
			for i = 1, #v do
				out[i] = encodeVal(v[i], seen, nextDepth)
			end
			res = "[" .. table.concat(out, ",") .. "]"
		else
			local out = {}
			for k, val in pairs(v) do
				if val ~= nil and (type(k) == "string" or type(k) == "number") then
					out[#out + 1] = escapeString(tostring(k)) .. ":" .. encodeVal(val, seen, nextDepth)
				end
			end
			res = "{" .. table.concat(out, ",") .. "}"
		end
		seen[v] = nil
		return res
	else
		return "null"
	end
end

function json.encode(v)
	return encodeVal(v, {}, 0)
end

local function utf8FromCodepoint(cp)
	if cp <= 0x7F then
		return string.char(cp)
	elseif cp <= 0x7FF then
		return string.char(0xC0 + math.floor(cp / 0x40), 0x80 + (cp % 0x40))
	elseif cp <= 0xFFFF then
		return string.char(
			0xE0 + math.floor(cp / 0x1000),
			0x80 + (math.floor(cp / 0x40) % 0x40),
			0x80 + (cp % 0x40)
		)
	else
		return string.char(
			0xF0 + math.floor(cp / 0x40000),
			0x80 + (math.floor(cp / 0x1000) % 0x40),
			0x80 + (math.floor(cp / 0x40) % 0x40),
			0x80 + (cp % 0x40)
		)
	end
end

function json.decode(str)
	if type(str) ~= "string" then
		return nil, "expected string"
	end
	local len = #str
	local pos = 1

	local function skipWS()
		while pos <= len do
			local b = str:byte(pos)
			if b == 32 or b == 9 or b == 10 or b == 13 then
				pos = pos + 1
			else
				break
			end
		end
	end

	local parseValue

	local function parseString()
		pos = pos + 1 -- skip opening "
		local out = {}
		while pos <= len do
			local c = str:sub(pos, pos)
			if c == '"' then
				pos = pos + 1
				return table.concat(out)
			elseif c == '\\' then
				pos = pos + 1
				local esc = str:sub(pos, pos)
				if esc == '"' or esc == '\\' or esc == '/' then
					out[#out + 1] = esc
					pos = pos + 1
				elseif esc == 'b' then out[#out + 1] = '\b'; pos = pos + 1
				elseif esc == 'f' then out[#out + 1] = '\f'; pos = pos + 1
				elseif esc == 'n' then out[#out + 1] = '\n'; pos = pos + 1
				elseif esc == 'r' then out[#out + 1] = '\r'; pos = pos + 1
				elseif esc == 't' then out[#out + 1] = '\t'; pos = pos + 1
				elseif esc == 'u' then
					local hex = str:sub(pos + 1, pos + 4)
					local cp = tonumber(hex, 16)
					if not cp then error("invalid \\u escape at pos " .. pos) end
					pos = pos + 5
					-- Handle UTF-16 surrogate pair
					if cp >= 0xD800 and cp <= 0xDBFF and str:sub(pos, pos + 1) == "\\u" then
						local lo = tonumber(str:sub(pos + 2, pos + 5), 16)
						if lo and lo >= 0xDC00 and lo <= 0xDFFF then
							cp = 0x10000 + (cp - 0xD800) * 0x400 + (lo - 0xDC00)
							pos = pos + 6
						end
					end
					out[#out + 1] = utf8FromCodepoint(cp)
				else
					error("invalid escape '\\" .. esc .. "' at pos " .. pos)
				end
			else
				local nextSpec = str:find('[\\"]', pos)
				if not nextSpec then
					error("unterminated string")
				end
				out[#out + 1] = str:sub(pos, nextSpec - 1)
				pos = nextSpec
			end
		end
		error("unterminated string")
	end

	local function parseNumber()
		local s, e = str:find("^-?%d+%.?%d*[eE]?[%+%-]?%d*", pos)
		if not s then
			error("invalid number at pos " .. pos)
		end
		local num = tonumber(str:sub(s, e))
		if not num then
			error("invalid number '" .. str:sub(s, e) .. "'")
		end
		pos = e + 1
		return num
	end

	local function parseArray(depth)
		if depth >= MAX_JSON_DEPTH then
			error("JSON decode max depth exceeded")
		end
		pos = pos + 1
		local arr = {}
		skipWS()
		if str:sub(pos, pos) == "]" then
			pos = pos + 1
			return arr
		end
		local nextDepth = depth + 1
		local idx = 0
		while true do
			skipWS()
			idx = idx + 1
			arr[idx] = parseValue(nextDepth)
			skipWS()
			local c = str:sub(pos, pos)
			if c == "]" then
				pos = pos + 1
				return arr
			elseif c == "," then
				pos = pos + 1
			else
				error("expected ',' or ']' at pos " .. pos)
			end
		end
	end

	local function parseObject(depth)
		if depth >= MAX_JSON_DEPTH then
			error("JSON decode max depth exceeded")
		end
		pos = pos + 1
		local obj = {}
		skipWS()
		if str:sub(pos, pos) == "}" then
			pos = pos + 1
			return obj
		end
		local nextDepth = depth + 1
		while true do
			skipWS()
			if str:sub(pos, pos) ~= '"' then
				error("expected object key string at pos " .. pos)
			end
			local key = parseString()
			skipWS()
			if str:sub(pos, pos) ~= ":" then
				error("expected ':' at pos " .. pos)
			end
			pos = pos + 1
			skipWS()
			obj[key] = parseValue(nextDepth)
			skipWS()
			local c = str:sub(pos, pos)
			if c == "}" then
				pos = pos + 1
				return obj
			elseif c == "," then
				pos = pos + 1
			else
				error("expected ',' or '}' at pos " .. pos)
			end
		end
	end

	parseValue = function(depth)
		depth = depth or 0
		if depth > MAX_JSON_DEPTH then
			error("JSON decode max depth exceeded")
		end
		skipWS()
		local c = str:sub(pos, pos)
		if c == '"' then return parseString()
		elseif c == '{' then return parseObject(depth)
		elseif c == '[' then return parseArray(depth)
		elseif c == 't' and str:sub(pos, pos + 3) == "true" then pos = pos + 4; return true
		elseif c == 'f' and str:sub(pos, pos + 4) == "false" then pos = pos + 5; return false
		elseif c == 'n' and str:sub(pos, pos + 3) == "null" then pos = pos + 4; return nil
		elseif c == '-' or (c >= '0' and c <= '9') then return parseNumber()
		else
			error("unexpected character '" .. c .. "' at pos " .. pos)
		end
	end

	local ok, res = pcall(function()
		local val = parseValue(0)
		skipWS()
		return val
	end)
	if not ok then
		return nil, res
	end
	return res, nil
end

local function sendJSON(obj)
	local ok, encoded = pcall(json.encode, obj)
	if not ok then
		logErr("sendJSON encode error:", encoded)
		local idJson = "null"
		if type(obj) == "table" then
			if type(obj.id) == "number" and obj.id == obj.id and obj.id ~= math.huge and obj.id ~= -math.huge then
				idJson = string.format("%.0f", obj.id)
			elseif type(obj.id) == "string" then
				idJson = escapeString(obj.id)
			end
		end
		encoded = '{"id":' .. idJson .. ',"ok":false,"error":' .. escapeString("JSON encode error: " .. tostring(encoded)) .. '}'
	end
	realStdout:write(encoded .. "\n")
	realStdout:flush()
end

-- =========================================================================
-- 3. SHARED PO2 HELPERS, CLASSIFIER & CRAFTED TEMPLATES (from PlannerTab)
-- =========================================================================

local pairs = pairs
local ipairs = ipairs
local t_insert = table.insert
local t_remove = table.remove
local t_sort = table.sort
local m_max = math.max
local m_min = math.min
local m_abs = math.abs
local m_floor = math.floor
local m_ceil = math.ceil
local s_format = string.format

local function safeNum(v, fallback)
	if type(v) ~= "number" or v ~= v or v == math.huge or v == -math.huge then
		return fallback or 0
	end
	return v
end

local function stripColor(str)
	if not str then return "" end
	return (str:gsub("%^x%x%x%x%x%x%x", ""):gsub("%^%d", ""))
end

local function getEffectiveDps(out)
	if not out then return 0, false end
	local minO = out.Minion
	local minDps = minO and m_max(safeNum(minO.CombinedDPS), safeNum(minO.TotalDPS), safeNum(minO.TotalDotDPS), safeNum(minO.AverageDamage)) or 0
	local hitDps = safeNum(out.TotalDPS)
	local rawDot = safeNum(out.TotalDotDPS)
	local bleedDps = safeNum(out.TotalBleedDPS or out.BleedDPS)
	local poisonDps = safeNum(out.TotalPoisonDPS or out.PoisonDPS)
	local igniteDps = safeNum(out.TotalIgniteDPS or out.IgniteDPS)
	local dotSum = rawDot > 0 and rawDot or (bleedDps + poisonDps + igniteDps)
	local playerDps = m_max(safeNum(out.CombinedDPS), hitDps + dotSum)
	if playerDps <= 0 and minDps > 0 then
		return minDps, true
	end
	if playerDps <= 0 and safeNum(out.AverageDamage) > 0 then
		return safeNum(out.AverageDamage), false
	end
	return playerDps, false
end

local function isBetaItem(item)
	if not item then return false end
	if item.isBeta == true then return true end
	if item.source == "No longer obtainable" then return true end
	if item.league == "Race Events" then return true end
	return false
end

local OBTAINABLE_TIER0_ACTIVES = {
	["Summon Spectre"] = true,
	["Tamed Companion"] = true,
}

local function isBetaGem(gemData)
	if not gemData then return false end
	if gemData.isBeta == true or gemData.legacy == true then return true end
	local ge = gemData.grantedEffect
	if ge ~= nil and (ge.isBeta == true or ge.legacy == true) then return true end
	if (gemData.Tier or 0) <= 0 then
		local isSup = (gemData.tags and gemData.tags.support == true) or (ge ~= nil and ge.support == true)
		if isSup then
			local isLineage = (gemData.tags and gemData.tags.lineage == true) or (ge ~= nil and ge.isLineage == true)
			if not isLineage then return true end
		else
			if not (ge and (ge.fromItem or ge.fromTree)) and not OBTAINABLE_TIER0_ACTIVES[gemData.name] then
				return true
			end
		end
	end
	return false
end

local function isAnointable(item)
	return item ~= nil and (item.canBeAnointed == true or (item.base ~= nil and item.base.type == "Amulet"))
end

local function canHaveAugmentSockets(item)
	return item ~= nil and (
		(item.base ~= nil and item.base.socketLimit ~= nil and item.base.socketLimit > 0)
		or item.socketedAugmentTypeOverride ~= nil
		or (item.itemSocketCount ~= nil and item.itemSocketCount > 0)
	)
end

local function matchesSearch(haystack, query)
	if not query or query == "" then return true end
	local q = query:lower():match("^%s*(.-)%s*$")
	if q == "" then return true end
	for token in q:gmatch("%S+") do
		if not haystack:find(token, 1, true) then
			return false
		end
	end
	return true
end

local ARMOUR_SUBTYPE_INFO = {
	["Armour"] = { label = "Armour", short = "Arm" },
	["Evasion"] = { label = "Evasion", short = "Eva" },
	["Energy Shield"] = { label = "Energy Shield", short = "ES" },
	["Armour/Evasion"] = { label = "Armour / Evasion", short = "Arm/Eva" },
	["Armour/Energy Shield"] = { label = "Armour / ES", short = "Arm/ES" },
	["Evasion/Energy Shield"] = { label = "Evasion / ES", short = "Eva/ES" },
	["Armour/Evasion/Energy Shield"] = { label = "Armour / Eva / ES", short = "Tri" },
}

local function extractBaseFamily(baseName)
	if not baseName or baseName == "" then return nil end
	if baseName:find("Tower Shield", 1, true) then return "Tower Shield" end
	if baseName:find("Crest Shield", 1, true) then return "Crest Shield" end
	if baseName:find("Morning Star", 1, true) then return "Morning Star" end
	if baseName:find("Mail Breaker", 1, true) then return "Mail Breaker" end
	if baseName:find("Plate Piercer", 1, true) then return "Plate Piercer" end
	return baseName:match("(%S+)$")
end

local function getItemTypeInfo(item)
	if not item then
		return "OTHER", "Other", nil, nil, "Other"
	end
	local t = item.type or (item.base and item.base.type) or "Item"
	local sub = item.base and item.base.subType or nil
	local baseName = item.baseName or (item.base and item.base.name) or ""
	local fam = extractBaseFamily(baseName)

	if t == "Staff" then
		if sub == "Warstaff" then
			return "Quarterstaff", "Quarterstaff", nil, nil, "Qstaff"
		end
		return "Staff", "Staff", nil, nil, "Staff"
	elseif t == "Shield" then
		local setName = fam
		if sub == "Armour" then
			setName = "Tower Shield"
		elseif sub == "Evasion" then
			setName = "Buckler"
		elseif sub == "Armour/Evasion" then
			setName = "Targe"
		elseif sub == "Armour/Energy Shield" then
			setName = "Crest Shield"
		end
		local setKey = setName and ("SET:" .. setName) or nil
		return "Shield", "Shield (All)", setKey, setName, setName or "Shield"
	elseif t == "Body Armour" or t == "Helmet" or t == "Gloves" or t == "Boots" then
		local info = sub and ARMOUR_SUBTYPE_INFO[sub]
		local typeKey = info and ("Armour:" .. sub) or "Armour:Other"
		local typeLabel = info and info.label or "Other Armour"
		local defShort = info and info.short or "Arm"
		local setName = fam
		local setKey = setName and ("SET:" .. setName) or nil
		local colShort = setName and (setName .. " (" .. defShort .. ")") or typeLabel
		return typeKey, typeLabel, setKey, setName, colShort
	elseif t == "Flask" then
		if sub == "Life" then
			return "Flask:Life", "Life Flask", nil, nil, "Life Flask"
		elseif sub == "Mana" then
			return "Flask:Mana", "Mana Flask", nil, nil, "Mana Flask"
		end
		return "Flask", "Flask", nil, nil, "Flask"
	elseif t == "Ring" or t == "Amulet" or t == "Belt" or t == "Charm" then
		local bName = (baseName ~= "" and baseName) or t
		return t .. ":" .. bName, bName, nil, nil, bName
	else
		local setKey, setLabel
		if fam and fam ~= "" and fam:lower() ~= t:lower() then
			setKey = "SET:" .. fam
			setLabel = fam
		end
		local colShort = setLabel or t
		if colShort == "Quarterstaff" then colShort = "Qstaff" end
		return t, t, setKey, setLabel, colShort
	end
end

local RING_TEMPLATES = {
	{ name = "Crafted Tri-Res + Life + Flat Phys Ring", base = "Prismatic Ring", mods = { "+75 to maximum Life", "Adds 9 to 16 Physical Damage to Attacks", "+32% to Fire Resistance", "+32% to Lightning Resistance", "+30% to Cold Resistance" } },
	{ name = "Crafted Chaos Res + Dual Ele + Life Ring", base = "Amethyst Ring", mods = { "+75 to maximum Life", "+23% to Chaos Resistance", "+35% to Cold Resistance", "+35% to Lightning Resistance", "Adds 8 to 15 Physical Damage to Attacks" } },
	{ name = "Crafted Breach High-Flat Phys + Ele + Res Ring", base = "Breach Ring", mods = { "+65 to maximum Life", "Adds 12 to 22 Physical Damage to Attacks", "Adds 1 to 32 Lightning Damage to Attacks", "+32% to Cold Resistance", "+32% to Lightning Resistance" } },
	{ name = "Crafted Phys + Attack Speed + Leech + Res Ring", base = "Iron Ring", mods = { "+68 to maximum Life", "Adds 10 to 18 Physical Damage to Attacks", "8% increased Attack Speed", "Leeches 4% of Physical Attack Damage as Life", "+34% to Cold Resistance", "+34% to Lightning Resistance" } },
	{ name = "Crafted Bleed + High Flat Phys + Life + Res Iron Ring", base = "Iron Ring", mods = { "+100 to maximum Life", "Adds 16 to 28 Physical Damage to Attacks", "Leeches 4% of Physical Damage as Life", "+38% to Fire Resistance", "+36% to Cold Resistance", "+24% to Chaos Resistance" } },
	{ name = "Crafted Cold/Light Res + Evasion + Life Ring", base = "Sapphire Ring", mods = { "+78 to maximum Life", "+120 to Evasion Rating", "+36% to Cold Resistance", "+36% to Lightning Resistance", "+18% to Chaos Resistance" } },
	{ name = "Crafted Crit + Accuracy + Res + Life Ring", base = "Topaz Ring", mods = { "+65 to maximum Life", "+240 to Accuracy Rating", "+34% to Lightning Resistance", "+34% to Cold Resistance", "Adds 9 to 17 Physical Damage to Attacks" } },
}

local CRAFTED_RARE_TEMPLATES = {
	["Weapon 1"] = {
		{ name = "Crafted Endgame Phys + Melee Ruination Maul", base = "Ruination Maul", mods = { "170% increased Physical Damage", "Adds 42 to 78 Physical Damage", "+5 to Level of all Melee Skills", "14% increased Attack Speed", "+32 to Strength" } },
		{ name = "Crafted Mid-Tier Phys + Stun Fanatic Greathammer", base = "Fanatic Greathammer", mods = { "145% increased Physical Damage", "Adds 32 to 62 Physical Damage", "+4 to Level of all Melee Skills", "12% increased Attack Speed", "35% increased Stun Buildup" } },
		{ name = "Crafted Fire / Slam Tawhoan Greatclub", base = "Tawhoan Greatclub", mods = { "155% increased Physical Damage", "Adds 45 to 85 Fire Damage", "+4 to Level of all Melee Skills", "35% increased Elemental Damage with Attacks", "+30 to Strength" } },
		{ name = "Crafted 1H Phys + Melee Fortified Hammer", base = "Fortified Hammer", mods = { "160% increased Physical Damage", "Adds 24 to 46 Physical Damage", "+4 to Level of all Melee Skills", "15% increased Attack Speed", "+28 to Strength" } },
		{ name = "Crafted 1H Phys + Bleed Dread Hatchet", base = "Dread Hatchet", mods = { "160% increased Physical Damage", "Adds 24 to 44 Physical Damage", "+4 to Level of all Melee Skills", "15% increased Attack Speed", "25% increased Magnitude of Bleeding you inflict" } },
		{ name = "Crafted 2H Phys + Bleed Vile Greataxe", base = "Vile Greataxe", mods = { "165% increased Physical Damage", "Adds 38 to 72 Physical Damage", "+5 to Level of all Melee Skills", "14% increased Attack Speed", "25% increased Magnitude of Bleeding you inflict" } },
		{ name = "Crafted 1H Crit + Speed Imperial Sword", base = "Imperial Sword", mods = { "160% increased Physical Damage", "Adds 22 to 42 Physical Damage", "+3.2% to Critical Hit Chance", "16% increased Attack Speed", "+28 to Dexterity" } },
		{ name = "Crafted 2H Phys + Crit Balanced Longsword", base = "Balanced Longsword", mods = { "165% increased Physical Damage", "Adds 34 to 66 Physical Damage", "+3.4% to Critical Hit Chance", "15% increased Attack Speed", "+4 to Level of all Melee Skills" } },
		{ name = "Crafted Crit + Speed Crescent Dagger", base = "Crescent Dagger", mods = { "155% increased Physical Damage", "Adds 20 to 38 Physical Damage", "+3.8% to Critical Hit Chance", "+30% to Critical Damage Bonus", "16% increased Attack Speed" } },
		{ name = "Crafted Leech + Crit Talon Claw", base = "Talon Claw", mods = { "155% increased Physical Damage", "Adds 20 to 38 Physical Damage", "+3.4% to Critical Hit Chance", "16% increased Attack Speed", "Leeches 5% of Physical Attack Damage as Life" } },
		{ name = "Crafted Phys + Ele Abyssal Flail", base = "Abyssal Flail", mods = { "155% increased Physical Damage", "Adds 22 to 42 Physical Damage", "+4 to Level of all Melee Skills", "15% increased Attack Speed", "+26 to Intelligence" } },
		{ name = "Crafted Endgame Phys + Proj Siege Crossbow", base = "Siege Crossbow", mods = { "165% increased Physical Damage", "Adds 34 to 64 Physical Damage", "+4 to Level of all Projectile Skills", "16% increased Attack Speed", "25% increased Reload Speed" } },
		{ name = "Crafted Lv67 Phys + Bleed Stout Crossbow", base = "Stout Crossbow", mods = { "160% increased Physical Damage", "Adds 34 to 62 Physical Damage", "+4 to Level of all Projectile Skills", "18% increased Attack Speed", "+3.8% to Critical Hit Chance", "25% increased Magnitude of Bleeding you inflict" } },
		{ name = "Crafted Endgame Crit + Bleed Elegant Crossbow", base = "Elegant Crossbow", mods = { "175% increased Physical Damage", "Adds 44 to 78 Physical Damage", "+6 to Level of all Projectile Skills", "22% increased Attack Speed", "+4.5% to Critical Hit Chance", "25% increased Magnitude of Bleeding you inflict" } },
		{ name = "Crafted Endgame Phys + Bleed Siege Crossbow", base = "Siege Crossbow", mods = { "175% increased Physical Damage", "Adds 42 to 74 Physical Damage", "+5 to Level of all Projectile Skills", "18% increased Attack Speed", "25% increased Magnitude of Bleeding you inflict", "15% chance to Aggravate Bleeding on targets you Hit with Attacks" } },
		{ name = "Crafted Tri-Ele Extravagant Crossbow", base = "Extravagant Crossbow", mods = { "Adds 40 to 78 Fire Damage", "Adds 36 to 68 Cold Damage", "Adds 10 to 130 Lightning Damage", "16% increased Attack Speed", "+3.2% to Critical Hit Chance" } },
		{ name = "Crafted Endgame Phys + Crit Aegis Quarterstaff", base = "Aegis Quarterstaff", mods = { "165% increased Physical Damage", "Adds 30 to 58 Physical Damage", "+3.5% to Critical Hit Chance", "+30% to Critical Damage Bonus", "16% increased Attack Speed" } },
		{ name = "Crafted Phys + Crit + Speed Grand Spear", base = "Grand Spear", mods = { "160% increased Physical Damage", "Adds 26 to 48 Physical Damage", "+3.4% to Critical Hit Chance", "16% increased Attack Speed", "+3 to Level of all Projectile Skills" } },
		{ name = "Crafted Endgame Phys + Attack Maji Talisman", base = "Maji Talisman", mods = { "165% increased Physical Damage", "Adds 32 to 60 Physical Damage", "+4 to Level of all Melee Skills", "14% increased Attack Speed", "+30 to Strength" } },
		{ name = "Crafted +4 Spell + Cast Speed Dueling Wand", base = "Dueling Wand", mods = { "+4 to Level of all Spell Skills", "95% increased Spell Damage", "22% increased Cast Speed", "45% increased Critical Hit Chance for Spells", "+95 to maximum Mana" } },
		{ name = "Crafted +5 Spell + Cast Speed Ravenous Staff", base = "Ravenous Staff", mods = { "+5 to Level of all Spell Skills", "130% increased Spell Damage", "25% increased Cast Speed", "55% increased Critical Hit Chance for Spells", "+110 to maximum Mana" } },
		{ name = "Crafted +4 Minion + Spirit Hallowed Sceptre", base = "Hallowed Sceptre", mods = { "+4 to Level of all Minion Skills", "45% increased Spirit", "Allies in your Presence deal 45% increased Damage", "Allies in your Presence have 18% increased Attack Speed", "+30 to Intelligence" } },
		{ name = "Crafted Mid-Tier Phys Dualstring Bow", base = "Dualstring Bow", mods = { "145% increased Physical Damage", "Adds 22 to 40 Physical Damage", "16% increased Attack Speed", "+28% to Critical Damage Bonus", "+3 to Level of all Projectile Skills" } },
		{ name = "Crafted Endgame Phys + Speed Gemini Bow", base = "Gemini Bow", mods = { "170% increased Physical Damage", "Adds 30 to 52 Physical Damage", "18% increased Attack Speed", "+4 to Level of all Projectile Skills", "+3.5% to Critical Hit Chance" } },
		{ name = "Crafted Chaos / Poison Cultist Bow", base = "Cultist Bow", mods = { "140% increased Physical Damage", "Adds 24 to 44 Chaos Damage", "15% increased Attack Speed", "+3 to Level of all Projectile Skills", "25% chance to Poison on Hit" } },
		{ name = "Crafted Heavy Phys + Crit Bow", base = "Heavy Bow", mods = { "165% increased Physical Damage", "Adds 26 to 48 Physical Damage", "+3.8% to Critical Hit Chance", "+32% to Critical Damage Bonus", "14% increased Attack Speed" } },
		{ name = "Crafted High-Phys Warmonger Bow", base = "Warmonger Bow", mods = { "160% increased Physical Damage", "Adds 28 to 50 Physical Damage", "16% increased Attack Speed", "Leeches 5% of Physical Attack Damage as Mana", "+3 to Level of all Projectile Skills" } },
		{ name = "Crafted Phys + Bleed Warmonger Bow", base = "Warmonger Bow", mods = { "170% increased Physical Damage", "Adds 38 to 68 Physical Damage", "+4 to Level of all Projectile Skills", "18% increased Attack Speed", "+4.0% to Critical Hit Chance", "25% increased Magnitude of Bleeding you inflict" } },
		{ name = "Crafted Tri-Ele + Speed Zealot Bow", base = "Zealot Bow", mods = { "Adds 35 to 68 Fire Damage", "Adds 32 to 60 Cold Damage", "Adds 8 to 110 Lightning Damage", "18% increased Attack Speed", "+3.2% to Critical Hit Chance" } },
	},
	["Weapon 2"] = {
		{ name = "Crafted High-Armour + Block + Life Tawhoan Tower Shield", base = "Tawhoan Tower Shield", mods = { "+135 to maximum Life", "130% increased Armour", "+180 to Armour", "35% increased Block chance", "+35% to Fire Resistance", "+35% to Lightning Resistance" } },
		{ name = "Crafted Armour/Eva + Tri-Res Golden Targe", base = "Golden Targe", mods = { "+120 to maximum Life", "115% increased Armour and Evasion", "30% increased Block chance", "+34% to Fire Resistance", "+34% to Cold Resistance", "+34% to Lightning Resistance" } },
		{ name = "Crafted Armour/ES + Block Blacksteel Crest Shield", base = "Runeforged Blacksteel Crest Shield", mods = { "+115 to maximum Life", "115% increased Armour and Energy Shield", "30% increased Block chance", "+35% to Cold Resistance", "+35% to Lightning Resistance" } },
		{ name = "Crafted High-Evasion + Block Desert Buckler", base = "Desert Buckler", mods = { "+110 to maximum Life", "120% increased Evasion Rating", "30% increased Block chance", "+35% to Cold Resistance", "+35% to Lightning Resistance" } },
		{ name = "Crafted +2 Spell + High-ES + Cast Speed Tasalian Focus", base = "Tasalian Focus", mods = { "+2 to Level of all Spell Skills", "85% increased Spell Damage", "125% increased Energy Shield", "16% increased Cast Speed", "+34% to Cold Resistance", "+34% to Lightning Resistance" } },
		{ name = "Crafted Offhand +4 Spell + Cast Speed Dueling Wand", base = "Dueling Wand", mods = { "+4 to Level of all Spell Skills", "95% increased Spell Damage", "22% increased Cast Speed", "45% increased Critical Hit Chance for Spells", "+95 to maximum Mana" } },
		{ name = "Crafted Offhand +4 Minion + Spirit Hallowed Sceptre", base = "Hallowed Sceptre", mods = { "+4 to Level of all Minion Skills", "45% increased Spirit", "Allies in your Presence deal 45% increased Damage", "Allies in your Presence have 18% increased Attack Speed", "+30 to Intelligence" } },
		{ name = "Crafted Poison + Bow Dmg + IAS Toxic Quiver", base = "Toxic Quiver", mods = { "Adds 10 to 18 Physical Damage to Attacks", "38% increased Damage with Bow Skills", "12% increased Attack Speed", "25% increased Magnitude of Poison you inflict", "+2 to Level of all Projectile Skills" } },
		{ name = "Crafted Endgame +2 Proj + Poison + Speed Quiver", base = "Toxic Quiver", mods = { "Adds 13 to 24 Physical Damage to Attacks", "45% increased Damage with Bow Skills", "14% increased Attack Speed", "+2 to Level of all Projectile Skills", "28% increased Magnitude of Poison you inflict", "+28% to Critical Damage Bonus" } },
		{ name = "Crafted Crit + Bow Dmg + IAS Visceral Quiver", base = "Visceral Quiver", mods = { "Adds 11 to 20 Physical Damage to Attacks", "42% increased Damage with Bow Skills", "13% increased Attack Speed", "35% increased Critical Hit Chance for Attacks", "+32% to Critical Damage Bonus" } },
		{ name = "Crafted Proj Speed + Flat Phys Volant Quiver", base = "Volant Quiver", mods = { "Adds 12 to 22 Physical Damage to Attacks", "38% increased Damage with Bow Skills", "25% increased Projectile Speed", "12% increased Attack Speed", "+2 to Level of all Projectile Skills" } },
		{ name = "Crafted Flat Phys + Chaos + Life Broadhead Quiver", base = "Broadhead Quiver", mods = { "Adds 12 to 22 Physical Damage to Attacks", "Adds 10 to 18 Chaos Damage to Attacks", "+75 to maximum Life", "36% increased Damage with Bow Skills", "12% increased Attack Speed", "+2 to Level of all Projectile Skills" } },
		{ name = "Crafted Bleed + Flat Phys + Proj Broadhead Quiver", base = "Broadhead Quiver", mods = { "Adds 14 to 26 Physical Damage to Attacks", "42% increased Damage with Bow Skills", "28% increased Magnitude of Bleeding you inflict", "14% increased Attack Speed", "+2 to Level of all Projectile Skills" } },
	},
	["Helmet"] = {
		{ name = "Crafted High-Armour + Life + Tri-Res Imperial Greathelm", base = "Imperial Greathelm", mods = { "+130 to maximum Life", "125% increased Armour", "+120 to Armour", "+36% to Fire Resistance", "+36% to Cold Resistance", "+34% to Lightning Resistance" } },
		{ name = "Crafted Armour/Eva + Life + Tri-Res Gladiatorial Helm", base = "Gladiatorial Helm", mods = { "+120 to maximum Life", "115% increased Armour and Evasion", "+35% to Fire Resistance", "+35% to Cold Resistance", "+35% to Lightning Resistance" } },
		{ name = "Crafted +2 Minion + ES + Tri-Res Cryptic Crown", base = "Cryptic Crown", mods = { "+2 to Level of all Minion Skills", "+95 to maximum Life", "115% increased Armour and Energy Shield", "+35% to Cold Resistance", "+35% to Lightning Resistance", "+30% to Fire Resistance" } },
		{ name = "Crafted High-Evasion Tri-Res + Life Hood", base = "Hunter Hood", mods = { "+105 to maximum Life", "+35% to Cold Resistance", "+35% to Lightning Resistance", "+30% to Fire Resistance", "110% increased Evasion Rating", "+95 to Evasion Rating" } },
		{ name = "Crafted Evasion + Chaos Res + Life Cap", base = "Freebooter Cap", mods = { "+100 to maximum Life", "+23% to Chaos Resistance", "+35% to Cold Resistance", "+35% to Lightning Resistance", "105% increased Evasion Rating" } },
		{ name = "Crafted Eva/ES + Crit + Life Grinning Mask", base = "Grinning Mask", mods = { "+95 to maximum Life", "115% increased Evasion and Energy Shield", "28% increased Critical Hit Chance", "+35% to Cold Resistance", "+35% to Lightning Resistance" } },
		{ name = "Crafted Crit + Life + Dual-Res Hood", base = "Leatherbound Hood", mods = { "+95 to maximum Life", "28% increased Critical Hit Chance", "+35% to Cold Resistance", "+35% to Lightning Resistance", "95% increased Evasion Rating" } },
		{ name = "Crafted High-ES + Tri-Res Ancestral Tiara", base = "Ancestral Tiara", mods = { "+90 to maximum Life", "120% increased Energy Shield", "+85 to maximum Energy Shield", "+34% to Cold Resistance", "+34% to Lightning Resistance", "+30% to Fire Resistance" } },
		{ name = "Crafted Accuracy + Life + High-Res Circlet", base = "Runeforged Noble Circlet", mods = { "+95 to maximum Life", "115% increased Energy Shield", "+36% to Cold Resistance", "+36% to Lightning Resistance", "+20% to Chaos Resistance" } },
	},
	["Body Armour"] = {
		{ name = "Crafted Titan High-Armour + Life + Tri-Res Warlord Cuirass", base = "Warlord Cuirass", mods = { "+155 to maximum Life", "145% increased Armour", "+250 to Armour", "+38% to Fire Resistance", "+38% to Cold Resistance", "+36% to Lightning Resistance" } },
		{ name = "Crafted Titan High-Armour + Life + Tri-Res Plate", base = "Ornate Plate", mods = { "+155 to maximum Life", "140% increased Armour", "+240 to Armour", "+38% to Fire Resistance", "+38% to Cold Resistance", "+36% to Lightning Resistance" } },
		{ name = "Crafted Armour + Spirit + Chaos Res Plate", base = "Ornate Plate", mods = { "+48 to Spirit", "+145 to maximum Life", "125% increased Armour", "+25% to Chaos Resistance", "+36% to Fire Resistance", "+36% to Lightning Resistance" } },
		{ name = "Crafted Armour/Eva + Life + Tri-Res Thane Mail", base = "Runeforged Thane Mail", mods = { "+135 to maximum Life", "130% increased Armour and Evasion", "+36% to Fire Resistance", "+36% to Cold Resistance", "+36% to Lightning Resistance" } },
		{ name = "Crafted Armour/ES + Spirit + Tri-Res Seastorm Mantle", base = "Seastorm Mantle", mods = { "+48 to Spirit", "+125 to maximum Life", "125% increased Armour and Energy Shield", "+36% to Cold Resistance", "+36% to Lightning Resistance", "+32% to Fire Resistance" } },
		{ name = "Crafted Armour/ES + Life + Tri-Res Zenith Vestments", base = "Zenith Vestments", mods = { "+125 to maximum Life", "125% increased Armour and Energy Shield", "+36% to Fire Resistance", "+36% to Cold Resistance", "+36% to Lightning Resistance" } },
		{ name = "Crafted High-Evasion + Life + Tri-Res Corsair Coat", base = "Runeforged Corsair Coat", mods = { "+130 to maximum Life", "135% increased Evasion Rating", "+150 to Evasion Rating", "+36% to Cold Resistance", "+36% to Lightning Resistance", "+34% to Fire Resistance" } },
		{ name = "Crafted High-Evasion Tri-Res + Life Jacket", base = "Falconer's Jacket", mods = { "+125 to maximum Life", "+38% to Cold Resistance", "+38% to Lightning Resistance", "+34% to Fire Resistance", "130% increased Evasion Rating", "+140 to Evasion Rating" } },
		{ name = "Crafted +50 Spirit + Evasion + Tri-Res Jacket", base = "Sleek Jacket", mods = { "+50 to Spirit", "+115 to maximum Life", "+36% to Cold Resistance", "+36% to Lightning Resistance", "+32% to Fire Resistance", "115% increased Evasion Rating" } },
		{ name = "Crafted Evasion + Chaos Res + Spirit Vest", base = "Studded Vest", mods = { "+45 to Spirit", "+110 to maximum Life", "+25% to Chaos Resistance", "+36% to Cold Resistance", "+36% to Lightning Resistance", "110% increased Evasion Rating" } },
		{ name = "Crafted Eva/ES + Spirit + Tri-Res Austere Garb", base = "Runeforged Austere Garb", mods = { "+45 to Spirit", "+115 to maximum Life", "125% increased Evasion and Energy Shield", "+36% to Cold Resistance", "+36% to Lightning Resistance" } },
		{ name = "Crafted Armour/Evasion + Life + Tri-Res Armour", base = "Knight Armour", mods = { "+125 to maximum Life", "+38% to Cold Resistance", "+38% to Lightning Resistance", "+22% to Chaos Resistance", "125% increased Armour and Evasion" } },
		{ name = "Crafted High-ES + Spirit + Tri-Res Robe", base = "Hexer's Robe", mods = { "+48 to Spirit", "+110 to maximum Life", "120% increased Energy Shield", "+35% to Cold Resistance", "+35% to Lightning Resistance", "+30% to Fire Resistance" } },
		{ name = "Crafted High-ES + Tri-Res Feathered Raiment", base = "Runeforged Feathered Raiment", mods = { "+105 to maximum Life", "130% increased Energy Shield", "+110 to maximum Energy Shield", "+36% to Cold Resistance", "+36% to Lightning Resistance", "+32% to Fire Resistance" } },
	},
	["Gloves"] = {
		{ name = "Crafted +2 Melee + Flat Phys + Life + Armour Gauntlets", base = "Blacksteel Gauntlets", mods = { "+2 to Level of all Melee Skills", "+95 to maximum Life", "Adds 12 to 22 Physical Damage to Attacks", "12% increased Attack Speed", "+35% to Fire Resistance", "+35% to Lightning Resistance" } },
		{ name = "Crafted Armour/ES + Cast Speed + Life Adherent Cuffs", base = "Adherent Cuffs", mods = { "+85 to maximum Life", "115% increased Armour and Energy Shield", "12% increased Cast Speed", "+35% to Cold Resistance", "+35% to Lightning Resistance" } },
		{ name = "Crafted IAS + Flat Phys + Tri-Res + Life Bracers", base = "Fine Bracers", mods = { "+80 to maximum Life", "14% increased Attack Speed", "Adds 9 to 16 Physical Damage to Attacks", "+34% to Cold Resistance", "+34% to Lightning Resistance", "+28% to Fire Resistance" } },
		{ name = "Crafted Poison/Flat + IAS + Chaos Res Wraps", base = "Gauze Wraps", mods = { "+75 to maximum Life", "13% increased Attack Speed", "Adds 10 to 18 Physical Damage to Attacks", "+22% to Chaos Resistance", "+34% to Cold Resistance", "+34% to Lightning Resistance" } },
		{ name = "Crafted Bleed + High Flat Phys + IAS + Life Wraps", base = "Gauze Wraps", mods = { "+95 to maximum Life", "14% increased Attack Speed", "Adds 14 to 24 Physical Damage to Attacks", "22% increased Magnitude of Bleeding you inflict", "+36% to Fire Resistance", "+36% to Lightning Resistance" } },
		{ name = "Crafted Crit Bonus + IAS + Life + Res Gloves", base = "Intricate Gloves", mods = { "+75 to maximum Life", "12% increased Attack Speed", "+28% to Critical Damage Bonus", "+35% to Cold Resistance", "+35% to Lightning Resistance", "Adds 8 to 15 Physical Damage to Attacks" } },
		{ name = "Crafted High-Evasion + Leech + Dual-Res Bracers", base = "Suede Bracers", mods = { "+85 to maximum Life", "105% increased Evasion Rating", "Leeches 4% of Physical Attack Damage as Life", "+36% to Cold Resistance", "+36% to Lightning Resistance" } },
		{ name = "Crafted +2 Melee/Proj + Flat Phys + Life Mitts", base = "Bolstered Mitts", mods = { "+2 to Level of all Melee Skills", "+80 to maximum Life", "12% increased Attack Speed", "Adds 11 to 19 Physical Damage to Attacks", "+32% to Cold Resistance", "+32% to Lightning Resistance" } },
	},
	["Boots"] = {
		{ name = "Crafted 30% MS + High-Armour + Life + Tri-Res Greaves", base = "Tasalian Greaves", mods = { "30% increased Movement Speed", "+115 to maximum Life", "130% increased Armour", "+36% to Fire Resistance", "+36% to Cold Resistance", "+34% to Lightning Resistance" } },
		{ name = "Crafted 30% MS + Armour/Eva + Life + Tri-Res Sabatons", base = "Blacksteel Sabatons", mods = { "30% increased Movement Speed", "+110 to maximum Life", "120% increased Armour and Evasion", "+36% to Fire Resistance", "+36% to Cold Resistance", "+34% to Lightning Resistance" } },
		{ name = "Crafted 30% MS + Armour/ES + Tri-Res Leggings", base = "Cryptic Leggings", mods = { "30% increased Movement Speed", "+100 to maximum Life", "115% increased Armour and Energy Shield", "+35% to Cold Resistance", "+35% to Lightning Resistance" } },
		{ name = "Crafted 30% MS + High-ES + Tri-Res Sekhema Sandals", base = "Sekhema Sandals", mods = { "30% increased Movement Speed", "+85 to maximum Life", "120% increased Energy Shield", "+36% to Cold Resistance", "+36% to Lightning Resistance" } },
		{ name = "Crafted 30% MS + Tri-Res + High-Life Shoes", base = "Hunting Shoes", mods = { "30% increased Movement Speed", "+95 to maximum Life", "+36% to Cold Resistance", "+36% to Lightning Resistance", "+30% to Fire Resistance", "95% increased Evasion Rating" } },
		{ name = "Crafted 30% MS + Chaos Res + Evasion Boots", base = "Lizardscale Boots", mods = { "30% increased Movement Speed", "+90 to maximum Life", "+24% to Chaos Resistance", "+35% to Cold Resistance", "+35% to Lightning Resistance", "110% increased Evasion Rating" } },
		{ name = "Crafted 25% MS + High-Evasion + Dual-Res Boots", base = "Laced Boots", mods = { "25% increased Movement Speed", "+85 to maximum Life", "125% increased Evasion Rating", "+36% to Cold Resistance", "+36% to Lightning Resistance" } },
		{ name = "Crafted 25% MS + Armour/Eva + Tri-Res Sabatons", base = "Bold Sabatons", mods = { "25% increased Movement Speed", "+95 to maximum Life", "115% increased Armour and Evasion", "+35% to Cold Resistance", "+35% to Lightning Resistance", "+20% to Chaos Resistance" } },
		{ name = "Crafted 30% MS + ES/Eva + Dual-Res Shoes", base = "Frayed Shoes", mods = { "30% increased Movement Speed", "+80 to maximum Life", "+75 to maximum Energy Shield", "+35% to Cold Resistance", "+35% to Lightning Resistance" } },
	},
	["Amulet"] = {
		{ name = "Crafted +3 Melee Skills + Life + Str + Res Amber Amulet", base = "Amber Amulet", mods = { "+3 to Level of all Melee Skills", "+95 to maximum Life", "+34 to Strength", "+16% to all Elemental Resistances", "+34% to Fire Resistance" } },
		{ name = "Crafted +3 Spell Skills + Spirit + ES + Res Solar Amulet", base = "Solar Amulet", mods = { "+3 to Level of all Spell Skills", "+40 to Spirit", "+85 to maximum Energy Shield", "16% increased Cast Speed", "+16% to all Elemental Resistances" } },
		{ name = "Crafted +3 Minion Skills + Spirit + Life + Res Solar Amulet", base = "Solar Amulet", mods = { "+3 to Level of all Minion Skills", "+45 to Spirit", "+85 to maximum Life", "+16% to all Elemental Resistances", "+32% to Cold Resistance" } },
		{ name = "Crafted +45 Spirit + Life + Tri-Res Solar Amulet", base = "Solar Amulet", mods = { "+45 to Spirit", "+85 to maximum Life", "+16% to all Elemental Resistances", "+34% to Cold Resistance", "+34% to Lightning Resistance" } },
		{ name = "Crafted +2 Proj Skills + Life + All Res Amulet", base = "Stellar Amulet", mods = { "+2 to Level of all Projectile Skills", "+85 to maximum Life", "+16% to all Elemental Resistances", "+32% to Cold Resistance", "+32% to Lightning Resistance" } },
		{ name = "Crafted +3 Proj Skills + Spirit + Life Amulet", base = "Solar Amulet", mods = { "+3 to Level of all Projectile Skills", "+35 to Spirit", "+80 to maximum Life", "+15% to all Elemental Resistances", "+28% to Lightning Resistance" } },
		{ name = "Crafted Bleed +3 Proj + Crit + Spirit Solar Amulet", base = "Solar Amulet", mods = { "Allocates Bloodletting (enchant)", "+3 to Level of all Projectile Skills", "+48 to Spirit", "+110 to maximum Life", "+35% to Critical Damage Bonus", "+20% to all Elemental Resistances" } },
		{ name = "Crafted Crit + Flat Phys + Life + All Res Amulet", base = "Gold Amulet", mods = { "+80 to maximum Life", "Adds 10 to 18 Physical Damage to Attacks", "32% increased Critical Hit Chance", "+32% to Critical Damage Bonus", "+16% to all Elemental Resistances" } },
		{ name = "Crafted High-Evasion + Dex + Chaos Res Amulet", base = "Jade Amulet", mods = { "+85 to maximum Life", "+32 to Dexterity", "28% increased Evasion Rating", "+23% to Chaos Resistance", "+16% to all Elemental Resistances" } },
	},
	["Ring 1"] = RING_TEMPLATES,
	["Ring 2"] = RING_TEMPLATES,
	["Ring 3"] = RING_TEMPLATES,
	["Belt"] = {
		{ name = "Crafted Tri-Res + High-Life + Chaos Res Belt", base = "Rawhide Belt", mods = { "+105 to maximum Life", "+36% to Cold Resistance", "+36% to Lightning Resistance", "+32% to Fire Resistance", "+22% to Chaos Resistance" } },
		{ name = "Crafted Flask Recovery + Life + Tri-Res Belt", base = "Fine Belt", mods = { "+95 to maximum Life", "25% increased Life Recovery from Flasks", "+35% to Cold Resistance", "+35% to Lightning Resistance", "+30% to Fire Resistance" } },
		{ name = "Crafted Charm + Life + Chaos Res Utility Belt", base = "Utility Belt", mods = { "+95 to maximum Life", "+23% to Chaos Resistance", "+35% to Cold Resistance", "+35% to Lightning Resistance", "18% increased Charm Charges gained" } },
		{ name = "Crafted Strength + Armour + Tri-Res Heavy Belt", base = "Heavy Belt", mods = { "+105 to maximum Life", "+32 to Strength", "+180 to Armour", "+35% to Cold Resistance", "+35% to Lightning Resistance" } },
		{ name = "Crafted Endgame Life + Quad-Res Ornate Belt", base = "Ornate Belt", mods = { "+110 to maximum Life", "+38% to Cold Resistance", "+38% to Lightning Resistance", "+34% to Fire Resistance", "+24% to Chaos Resistance" } },
	},
	["Flask 1"] = {
		{ name = "Crafted Instant Recovery Ultimate Life Flask", base = "Ultimate Life Flask", mods = { "75% increased Amount Recovered", "50% of Recovery applied Instantly" } },
		{ name = "Crafted High-Recovery + Charge Gen Life Flask", base = "Transcendent Life Flask", mods = { "85% increased Amount Recovered", "Gains 0.25 Charges per Second" } },
	},
	["Flask 2"] = {
		{ name = "Crafted High-Recovery + Charge Gen Mana Flask", base = "Ultimate Mana Flask", mods = { "75% increased Amount Recovered", "Gains 0.25 Charges per Second" } },
	},
	["Charm 1"] = {
		{ name = "Crafted Guard + Reduced Charges Thawing Charm", base = "Thawing Charm", mods = { "Also grants 180 Guard", "20% reduced Charges per use" } },
		{ name = "Crafted Guard + Duration Staunching Charm", base = "Staunching Charm", mods = { "Also grants 180 Guard", "25% increased Duration" } },
	},
	["Charm 2"] = {
		{ name = "Crafted Guard + Reduced Charges Grounding Charm", base = "Grounding Charm", mods = { "Also grants 180 Guard", "20% reduced Charges per use" } },
		{ name = "Crafted Guard + Reduced Charges Antidote Charm", base = "Antidote Charm", mods = { "Also grants 180 Guard", "20% reduced Charges per use" } },
	},
	["Charm 3"] = {
		{ name = "Crafted Guard + Reduced Charges Stone Charm", base = "Stone Charm", mods = { "Also grants 180 Guard", "20% reduced Charges per use" } },
		{ name = "Crafted Guard + Reduced Charges Antidote Charm", base = "Antidote Charm", mods = { "Also grants 180 Guard", "20% reduced Charges per use" } },
	},
}

local craftedItemCache = {}
local baseItemCache = {}

local function makeCraftedRare(tpl, cacheKey)
	if cacheKey and craftedItemCache[cacheKey] then
		return craftedItemCache[cacheKey]
	end
	local baseList = data.itemBasesByName and data.itemBasesByName[tpl.base]
	local baseDef = baseList and baseList[1]
	if not baseDef then return nil end
	local impLines = {}
	if baseDef.implicit and baseDef.implicit ~= "" then
		for line in baseDef.implicit:gmatch("[^\n]+") do
			local clean = line:gsub("%b{}", "")
			if clean ~= "" then
				t_insert(impLines, itemLib.applyRange(clean, 0.75))
			end
		end
	end
	local lines = {
		"Rarity: RARE",
		tpl.name,
		tpl.base,
		"Quality: 20",
		"Implicits: " .. tostring(#impLines),
	}
	for _, imp in ipairs(impLines) do t_insert(lines, imp) end
	for _, m in ipairs(tpl.mods) do t_insert(lines, m) end
	local ok, item = pcall(function()
		local it = new("Item"):Item(table.concat(lines, "\n"))
		if it and it.base then
			it:BuildModList()
			return it
		end
		return nil
	end)
	local res = ok and item or nil
	if cacheKey and res then craftedItemCache[cacheKey] = res end
	return res
end

local function makeBaseItem(baseName, baseDef)
	if baseItemCache[baseName] then
		return baseItemCache[baseName]
	end
	if not baseDef then return nil end
	local impLines = {}
	if baseDef.implicit and baseDef.implicit ~= "" then
		for line in baseDef.implicit:gmatch("[^\n]+") do
			local clean = line:gsub("%b{}", "")
			if clean ~= "" then
				t_insert(impLines, itemLib.applyRange(clean, 0.75))
			end
		end
	end
	local lines = {
		"Rarity: NORMAL",
		baseName,
		"Quality: 20",
		"Implicits: " .. tostring(#impLines),
	}
	for _, imp in ipairs(impLines) do t_insert(lines, imp) end
	local ok, item = pcall(function()
		local it = new("Item"):Item(table.concat(lines, "\n"))
		if it and it.base then
			it:BuildModList()
			return it
		end
		return nil
	end)
	local res = ok and item or nil
	if res then baseItemCache[baseName] = res end
	return res
end

local function isItemCompatibleWithSlot(itemsTab, item, slotName)
	if not item or not item.base then return false end
	local baseSlot = baseWeaponSlotName(slotName)
	if itemsTab:IsItemValidForSlot(item, slotName) then
		return true
	end
	if baseSlot == "Weapon 2" then
		local t = item.type
		if t == "Quiver" or t == "Shield" or t == "Focus" or t == "Sceptre" or t == "Wand" then
			return true
		end
		if item.base.tags and (item.base.tags.onehand or item.base.tags.one_hand_weapon) then
			return true
		end
	end
	return false
end

local BASE_SLOT_NAMES_LIST = {
	"Weapon 1", "Weapon 2", "Helmet", "Body Armour", "Gloves", "Boots",
	"Amulet", "Ring 1", "Ring 2", "Belt", "Flask 1", "Flask 2",
	"Charm 1", "Charm 2", "Charm 3",
}

local function getAllowedBaseSlots(item)
	local out = {}
	if not item or not item.base or not build or not build.itemsTab then
		return out
	end
	local itemsTab = build.itemsTab
	for _, sName in ipairs(BASE_SLOT_NAMES_LIST) do
		if isItemCompatibleWithSlot(itemsTab, item, sName) then
			t_insert(out, sName)
		end
	end
	return out
end

-- =========================================================================
-- 4. EXACT ITEM SERIALIZATION (serializeItem)
-- =========================================================================

local function parseRangesFromLine(line)
	local ranges = {}
	if not line then return ranges end
	for sign, minStr, maxStr in line:gmatch("([%+-]?)%((%-?%d+%.?%d*)%-(%-?%d+%.?%d*)%)") do
		local mn = tonumber(minStr)
		local mx = tonumber(maxStr)
		if mn and mx then
			if sign == "-" then
				mn, mx = -mn, -mx
			end
			if mn > mx then
				mn, mx = mx, mn
			end
			t_insert(ranges, { min = mn, max = mx })
		end
	end
	return ranges
end

local function computeCurrentValue(minVal, maxVal, roll, valueScalar, baseValueScalar)
	if not minVal or not maxVal then return nil end
	local r = safeNum(roll, 0.5)
	local v = minVal + r * (maxVal - minVal)
	if baseValueScalar and type(baseValueScalar) == "number" and baseValueScalar ~= 1 then
		v = v * baseValueScalar
	end
	if valueScalar and type(valueScalar) == "number" and valueScalar ~= 1 then
		v = v * valueScalar
	end
	-- If both endpoints are integers, round to nearest integer
	if math.floor(minVal) == minVal and math.floor(maxVal) == maxVal then
		return math.floor(v + 0.5)
	end
	return math.floor(v * 100 + 0.5) / 100
end

local function getRuneMetadataForItem(item, runeName)
	if not item or not item.base or not runeName or runeName == "None" then
		return nil, 0, asArray({})
	end
	local runeDef = data.itemMods.Runes and data.itemMods.Runes[runeName]
	if not runeDef then
		return nil, 0, asArray({})
	end
	local baseType, specificType = item:GetSocketedAugmentTypes()
	local soulCoreTypes = item.socketedSoulCoreTypes or {}
	local gathered = {}
	if baseType and runeDef[baseType] then
		t_insert(gathered, runeDef[baseType])
	end
	if specificType and specificType ~= baseType and runeDef[specificType] then
		t_insert(gathered, runeDef[specificType])
	end
	for scType in pairs(soulCoreTypes) do
		local scMod = runeDef[scType]
		if scType ~= baseType and scType ~= specificType and scMod and scMod.type == "SoulCore" then
			t_insert(gathered, scMod)
		end
	end
	-- Fallback if item hasn't built mod list yet or has a single entry
	if #gathered == 0 then
		for _, mod in pairs(runeDef) do
			if type(mod) == "table" then
				t_insert(gathered, mod)
				break
			end
		end
	end
	local runeType = nil
	local levelReq = 0
	local lines = {}
	for _, mod in ipairs(gathered) do
		runeType = runeType or mod.type
		if mod.levelReq and mod.levelReq > levelReq then
			levelReq = mod.levelReq
		end
		for _, line in ipairs(mod) do
			t_insert(lines, stripColor(line))
		end
		if mod.bonded then
			for _, line in ipairs(mod.bonded) do
				t_insert(lines, "Bonded: " .. stripColor(line))
			end
		end
	end
	return runeType, levelReq, asArray(lines)
end

local function buildSlotMap()
	local itemsTab = build.itemsTab
	local spec = build.spec
	local map = {}
	if not itemsTab or not itemsTab.slots then return map end
	local ws = (itemsTab.activeItemSet and itemsTab.activeItemSet.weaponSet) or 1
	for slotName, slot in pairs(itemsTab.slots) do
		local isAllocSocket = not slot.nodeId or (spec and spec.allocNodes and spec.allocNodes[slot.nodeId] ~= nil)
		if not slot.inactive and isAllocSocket then
			local id = slot.selItemId
			if id and id > 0 then
				-- Prefer active weapon set slot over inactive swap slots
				local isSwap = slot.weaponSet and slot.weaponSet ~= ws
				if not map[id] or not isSwap then
					map[id] = slotName
				end
			end
		end
	end
	return map
end

local extractItemConditions

local function serializeItem(item, slotMap)
	if not item then return nil end
	local itemsTab = build.itemsTab
	local typeKey, typeLabel, setKey, setLabel, colShort = getItemTypeInfo(item)

	-- Socket & Rune info
	local sockCount = item.itemSocketCount or 0
	local runesOut = {}
	for i = 1, sockCount do
		local rName = (item.runes and item.runes[i]) or "None"
		local rType, rLvl, rLines = getRuneMetadataForItem(item, rName)
		t_insert(runesOut, {
			socketIdx = i,
			name = rName,
			type = rType,
			levelReq = rLvl,
			lines = rLines,
		})
	end

	-- Weapon data
	local wdOut = nil
	local wd = item.weaponData and item.weaponData[1]
	if wd and item.base and item.base.weapon then
		wdOut = {
			pDps = safeNum(wd.PhysicalDPS),
			eDps = safeNum(wd.ElementalDPS),
			cDps = safeNum(wd.ChaosDPS),
			totalDps = safeNum(wd.TotalDPS),
			aps = safeNum(wd.AttackRate),
			crit = safeNum(wd.CritChance),
			physMin = safeNum(wd.PhysicalMin),
			physMax = safeNum(wd.PhysicalMax),
		}
	end

	-- Armour data
	local adOut = nil
	if item.armourData and item.base and item.base.armour then
		adOut = {
			armour = safeNum(item.armourData.Armour),
			evasion = safeNum(item.armourData.Evasion),
			es = safeNum(item.armourData.EnergyShield),
			blockChance = safeNum(item.armourData.BlockChance),
		}
	end

	-- Requirements (fall back to base item requirements for plain/unrolled items)
	local req = item.requirements or {}
	local baseReq = (item.base and item.base.req) or {}
	local reqOut = {
		level = m_max(safeNum(req.level), safeNum(baseReq.level)),
		str = safeNum(req.strMod or req.str or baseReq.str),
		dex = safeNum(req.dexMod or req.dex or baseReq.dex),
		int = safeNum(req.intMod or req.int or baseReq.int),
	}

	-- Anoints
	local anoints = (itemsTab and itemsTab:getAnoint(item)) or {}

	-- Mod lines with exact roll ranges (BOTH standard rangeLineList AND crafted rare/magic affixes)
	local rangeLineIdxMap = {}
	for idx, ml in ipairs(item.rangeLineList or {}) do
		rangeLineIdxMap[ml] = idx
	end

	local modsOut = {}

	local function appendStandardModLine(section, ml)
		if not ml or not ml.line then return end
		if item.CheckModLineVariant and not item:CheckModLineVariant(ml) then
			return
		end
		local rangeLine = stripColor(ml.line)
		local roll = ml.range
		local valueScalar = ml.displayValueScalar and (ml.valueScalar or 1) * ml.displayValueScalar or ml.valueScalar
		local rolledLine = stripColor(itemLib.applyRange(ml.line, roll or 0.5, valueScalar, ml.corruptedRange))
		local rangeIdx = rangeLineIdxMap[ml]
		local entry = {
			section = section,
			rolledLine = rolledLine,
			rangeLine = rangeLine,
			editable = false,
			crafted = ml.crafted == true,
			custom = ml.custom == true,
			fractured = ml.fractured == true,
			isFractured = ml.fractured == true,
			unsupported = (ml.extra ~= nil) or (ml.unsupported == true),
			bonded = ml.bonded == true,
			disabled = ml.disabled == true,
		}
		if rangeIdx then
			local ranges = parseRangesFromLine(rangeLine)
			local rVal = safeNum(roll, 0.5)
			entry.editable = true
			entry.handle = { kind = "rangeLine", rangeIdx = rangeIdx }
			entry.roll = rVal
			if ranges[1] then
				entry.minVal = ranges[1].min
				entry.maxVal = ranges[1].max
				entry.curVal = computeCurrentValue(ranges[1].min, ranges[1].max, rVal, valueScalar, ml.corruptedRange)
			end
			if #ranges > 0 then
				entry.ranges = asArray(ranges)
			end
		end
		t_insert(modsOut, entry)
	end

	for _, ml in ipairs(item.enchantModLines or {}) do
		appendStandardModLine("enchant", ml)
	end
	for _, ml in ipairs(item.runeModLines or {}) do
		appendStandardModLine("rune", ml)
	end
	for _, ml in ipairs(item.implicitModLines or {}) do
		appendStandardModLine("implicit", ml)
	end

	local emittedCraftedAffix = false
	if item.crafted and item.affixes then
		local expByOrder = {}
		for _, ml in ipairs(item.explicitModLines or {}) do
			if ml and ml.order and not expByOrder[ml.order] then
				expByOrder[ml.order] = ml
			end
		end
		local function emitAffixList(affixKind, affixType, list)
			if not list then return end
			local limit = list.limit or (item.affixLimit and m_floor(item.affixLimit / 2)) or #list
			for i = 1, m_max(limit, #list) do
				local affix = list[i]
				if affix and affix.modId and affix.modId ~= "None" then
					local mod = item.affixes[affix.modId]
					if mod then
						emittedCraftedAffix = true
						local lineRanges = itemLib.getModLineRanges(mod, affix.range or 0.5)
						local rollOffset = 0
						for lineIdx, statTemplate in ipairs(mod) do
							local cleanTpl = stripColor(statTemplate)
							local ranges = parseRangesFromLine(cleanTpl)
							local lr = lineRanges[lineIdx]
							local order = mod.statOrder and mod.statOrder[lineIdx]
							local matchedMl = order and expByOrder[order] or nil
							local valueScalar = matchedMl and (matchedMl.displayValueScalar and (matchedMl.valueScalar or 1) * matchedMl.displayValueScalar or matchedMl.valueScalar) or nil
							local corruptedRange = matchedMl and matchedMl.corruptedRange or nil
							local rolledLine = stripColor(itemLib.applyRange(statTemplate, lr or 0.5, valueScalar, corruptedRange))
							local lineRoll
							if type(lr) == "table" then
								lineRoll = safeNum(lr[1], 0.5)
							else
								lineRoll = safeNum(lr, 0.5)
							end
							local editable = (#ranges > 0)
							local entry = {
								section = "explicit",
								rolledLine = rolledLine,
								rangeLine = cleanTpl,
								editable = editable,
								affixType = affixType,
								tierLabel = mod.affix or affix.modId,
								modId = affix.modId,
								fractured = affix.fractured == true,
								isFractured = affix.fractured == true,
								unsupported = matchedMl ~= nil and (matchedMl.extra ~= nil or matchedMl.unsupported == true),
								desecrated = affix.desecrated == true,
							}
							if editable then
								entry.handle = {
									kind = "craftedAffix",
									affixKind = affixKind,
									affixIdx = i,
									rollIdx = rollOffset + 1,
									rollCount = #ranges,
								}
								entry.roll = lineRoll
								entry.minVal = ranges[1].min
								entry.maxVal = ranges[1].max
								entry.curVal = computeCurrentValue(ranges[1].min, ranges[1].max, lineRoll, valueScalar, corruptedRange)
								entry.ranges = asArray(ranges)
							end
							t_insert(modsOut, entry)
							rollOffset = rollOffset + #ranges
						end
					end
				end
			end
		end

		emitAffixList("prefixes", "Prefix", item.prefixes)
		emitAffixList("suffixes", "Suffix", item.suffixes)

		-- Also emit custom explicit mod lines on crafted items
		for _, ml in ipairs(item.explicitModLines or {}) do
			if ml.custom or not emittedCraftedAffix then
				appendStandardModLine("explicit", ml)
			end
		end
	else
		for _, ml in ipairs(item.explicitModLines or {}) do
			appendStandardModLine("explicit", ml)
		end
	end

	return {
		id = item.id,
		title = item.title or item.name or item.baseName or "",
		name = item.name or item.title or item.baseName or "",
		baseName = item.baseName or (item.base and item.base.name) or "",
		rarity = item.rarity or "NORMAL",
		type = item.type or (item.base and item.base.type) or "",
		subType = item.base and item.base.subType or nil,
		typeKey = typeKey,
		typeLabel = typeLabel,
		setKey = setKey,
		setLabel = setLabel,
		colShort = colShort,
		itemLevel = safeNum(item.itemLevel),
		quality = safeNum(item.quality),
		maxQuality = (item.base and item.base.quality) or 0,
		canHaveQuality = (item.base ~= nil and item.base.quality ~= nil),
		corrupted = item.corrupted == true,
		crafted = item.crafted == true,
		isBeta = isBetaItem(item),
		equippedIn = (slotMap and item.id and slotMap[item.id]) or nil,
		allowedSlots = asArray(getAllowedBaseSlots(item)),
		canHaveSockets = canHaveAugmentSockets(item),
		itemSocketCount = sockCount,
		socketLimit = (item.base and item.base.socketLimit) or 0,
		runes = asArray(runesOut),
		weaponData = wdOut,
		armourData = adOut,
		requirements = reqOut,
		anoints = asArray(anoints),
		canBeAnointed = isAnointable(item),
		conditions = extractItemConditions(item),
		mods = asArray(modsOut),
	}
end

-- =========================================================================
-- 5. BUILD STATE, STATS, ALERTS, SKILLS & DELTA ENGINE
-- =========================================================================

local currentBuildName = "Unnamed"
local studioGlobalRev = 0
local catalogScoreCache = { rev = -1, entries = {} }
local runesScoreCache = { rev = -1, entries = {} }
local skillStatsCache = { rev = -1, ws = -1, groups = {} }
local studioItemCalcCache = { rev = -1, byWs = {} }
local studioTreeCalcCache = { rev = -1, byWs = {} }
local stashScoreCache = { rev = -1, ws = -1, entries = {} }
local statWeightsCache = { rev = -1, ws = -1, data = nil }
local studioAoeConfig = { packSize = 8, overlap = 1 }
local studioConditionOverrides = {} -- key = "player:Var" or "enemy:Var" -> boolean
local studioCondUndoStack = { {} }
local studioCondRedoStack = {}
local studioUndoLog = {} -- sequence of tab keys ("itemsTab" | "skillsTab" | "spec" | "configTab")
local studioRedoLog = {}

local function cloneConditionOverrides(src)
	local copy = {}
	for k, v in pairs(src or {}) do
		copy[k] = v
	end
	return copy
end

local function resetStudioCondUndoStacks()
	studioCondUndoStack = { cloneConditionOverrides(studioConditionOverrides) }
	studioCondRedoStack = {}
end

local function getUndoTargetTab(tabKey)
	if not build then return nil end
	if tabKey == "tree" or tabKey == "spec" then return build.spec end
	if tabKey == "items" or tabKey == "itemsTab" then return build.itemsTab end
	if tabKey == "skills" or tabKey == "skillsTab" then return build.skillsTab end
	if tabKey == "config" or tabKey == "configTab" then return build.configTab end
	return nil
end

local function ensureTabUndoBaseline(tab)
	if tab and tab.ResetUndo and (not tab.undo or #tab.undo == 0) then
		pcall(tab.ResetUndo, tab)
	end
end

local function recordUndo(tabKey)
	local tab = getUndoTargetTab(tabKey)
	if tab and tab.AddUndoState then
		ensureTabUndoBaseline(tab)
		pcall(tab.AddUndoState, tab)
	end
	if tabKey == "configTab" or tabKey == "config" then
		t_insert(studioCondUndoStack, cloneConditionOverrides(studioConditionOverrides))
		if #studioCondUndoStack > 100 then
			t_remove(studioCondUndoStack, 1)
		end
		studioCondRedoStack = {}
	end
	t_insert(studioUndoLog, tabKey)
	if #studioUndoLog > 100 then
		t_remove(studioUndoLog, 1)
	end
	studioRedoLog = {}
end

local function getUndoRedoFlags()
	local canUndo = false
	local canRedo = false
	for _, k in ipairs({ "itemsTab", "spec", "skillsTab", "configTab" }) do
		local tab = getUndoTargetTab(k)
		if tab and tab.undo and #tab.undo >= 2 then
			canUndo = true
		end
		if tab and tab.redo and #tab.redo >= 1 then
			canRedo = true
		end
	end
	if not canUndo and build and build.undoHandler then
		canUndo = (build.undoHandler.undo and #build.undoHandler.undo >= 2) == true
	end
	if not canRedo and build and build.undoHandler then
		canRedo = (build.undoHandler.redo and #build.undoHandler.redo >= 1) == true
	end
	return canUndo, canRedo
end

local IGNORED_ITEM_CONDS = {
	Combat = true, UsingBow = true, UsingSword = true, UsingAxe = true, UsingMace = true,
	UsingClaw = true, UsingDagger = true, UsingWand = true, UsingStaff = true, UsingSpear = true,
	UsingCrossbow = true, UsingFlail = true, UsingSceptre = true, UsingTalisman = true,
	UsingOneHandedWeapon = true, UsingTwoHandedWeapon = true, DualWielding = true, UsingShield = true,
	MainHandAttack = true, OffHandAttack = true, WeaponSet1 = true, WeaponSet2 = true, WeaponSet3 = true,
	averageRepeat = true, alwaysFinalRepeat = true, HasSeals = true, DamageSeal = true,
	SinglePoison = true, SingleBleed = true, SingleIgnite = true,
	CastOnFrostbolt = true, CannotConsumeCharges = true,
}

local function humanizeConditionVar(varName, actor, neg)
	if varName == "EnemyInPresence" then
		return neg and "No Enemies in Presence" or "Enemy in Presence"
	end
	local spaced = tostring(varName or ""):gsub("(%l)(%u)", "%1 %2"):gsub("(%u)(%u%l)", "%1 %2")
	if actor == "enemy" then
		return (neg and "Enemy Not " or "Enemy: ") .. spaced
	end
	if neg then
		if varName:match("Recently$") then
			return "Haven't " .. spaced
		end
		return "Not " .. spaced
	end
	return spaced
end

local function isConditionCurrentlyTrue(actor, varName)
	local key = actor .. ":" .. varName
	if studioConditionOverrides[key] ~= nil then
		return studioConditionOverrides[key]
	end
	local mainEnv = build and build.calcsTab and build.calcsTab.mainEnv
	if varName == "EnemyInPresence" then
		if mainEnv and mainEnv.player and mainEnv.player.modDB then
			return mainEnv.player.modDB:GetCondition("EnemyInPresence") == true
		end
		local cfg = build and build.configTab
		local dist = (cfg and cfg.input and cfg.input.enemyDistance) or (cfg and cfg.placeholder and cfg.placeholder.enemyDistance) or 20
		local pres = (build and build.calcsTab and build.calcsTab.mainOutput and build.calcsTab.mainOutput.PresenceRadiusMetres) or 4
		return dist <= pres * 10
	end
	if actor == "enemy" then
		return (mainEnv and mainEnv.enemy and mainEnv.enemy.modDB and mainEnv.enemy.modDB:GetCondition(varName)) == true
	else
		return (mainEnv and mainEnv.player and mainEnv.player.modDB and mainEnv.player.modDB:GetCondition(varName)) == true
	end
end

function extractItemConditions(item)
	local out = {}
	local seen = {}
	if not item then return asArray(out) end
	local sections = { item.enchantModLines, item.runeModLines, item.implicitModLines, item.explicitModLines }
	for _, list in ipairs(sections) do
		for _, ml in ipairs(list or {}) do
			if ml and not ml.disabled and ml.modList then
				for _, m in ipairs(ml.modList) do
					if type(m) == "table" then
						for ti = 1, #m do
							local tag = m[ti]
							if type(tag) == "table" and (tag.type == "Condition" or tag.type == "ActorCondition") then
								local vars = {}
								if type(tag.varList) == "table" then
									for _, v in ipairs(tag.varList) do
										if v then t_insert(vars, v) end
									end
								elseif tag.var then
									t_insert(vars, tag.var)
								end
								for _, varName in ipairs(vars) do
									if varName and not IGNORED_ITEM_CONDS[varName] and not varName:match("^CanGain") and not varName:match("^CanInflict") then
										local actor = (tag.type == "ActorCondition" and tag.actor == "enemy") and "enemy" or "player"
										local neg = tag.neg == true
										local dedup = actor .. "|" .. varName .. "|" .. (neg and "1" or "0")
										if not seen[dedup] then
											seen[dedup] = true
											local rawTrue = isConditionCurrentlyTrue(actor, varName)
											local active = rawTrue
											if neg then active = not rawTrue end
											t_insert(out, {
												id = dedup,
												actor = actor,
												var = varName,
												neg = neg,
												label = humanizeConditionVar(varName, actor, neg),
												active = active,
												modLine = stripColor(ml.line or ""),
											})
										end
									end
								end
							end
						end
					end
				end
			end
		end
	end
	return asArray(out)
end

local function studioCondToNativeConfigKey(actor, varName)
	if varName == "BleedAggravated" then
		return "conditionBleedAggravated"
	end
	return (actor == "enemy") and ("conditionEnemy" .. varName) or ("condition" .. varName)
end

local function syncFalseStudioConditionsToConfigInput()
	local cfgTab = build and build.configTab
	if not cfgTab or not cfgTab.input then return end
	for key, val in pairs(studioConditionOverrides) do
		if val == false then
			local actor, varName = key:match("^(%w+):(.+)$")
			if actor and varName and varName ~= "EnemyInPresence" then
				local nativeVar = studioCondToNativeConfigKey(actor, varName)
				cfgTab.input[nativeVar] = nil
				if varName == "BleedAggravated" then
					cfgTab.input.conditionEnemyMoving = nil
				end
			end
		end
	end
end

local function applyStudioConditionsToConfig()
	local cfgTab = build and build.configTab
	if not cfgTab or not cfgTab.modList or not cfgTab.enemyModList then return end
	for key, val in pairs(studioConditionOverrides) do
		local actor, varName = key:match("^(%w+):(.+)$")
		if actor and varName and varName ~= "EnemyInPresence" then
			local targetList = (actor == "enemy") and cfgTab.enemyModList or cfgTab.modList
			if val == true then
				targetList:NewMod("Condition:" .. varName, "FLAG", true, "StudioToggle")
			end
		end
	end
end

local function applyFalseStudioConditionsToEnv(env)
	if not env then return end
	for key, val in pairs(studioConditionOverrides) do
		if val == false then
			local actor, varName = key:match("^(%w+):(.+)$")
			if actor and varName and varName ~= "EnemyInPresence" then
				local condModName = "Condition:" .. varName
				local function clearOnDB(db)
					if not db then return end
					if db.conditions then db.conditions[varName] = false end
					if db.mods then db.mods[condModName] = nil end
					if db.parent then
						if db.parent.conditions then db.parent.conditions[varName] = false end
						if db.parent.mods then db.parent.mods[condModName] = nil end
					end
				end
				if actor == "enemy" then
					clearOnDB(env.enemyDB)
					if env.enemy and env.enemy.modDB and env.enemy.modDB ~= env.enemyDB then
						clearOnDB(env.enemy.modDB)
					end
				else
					clearOnDB(env.modDB)
					if env.player and env.player.modDB and env.player.modDB ~= env.modDB then
						clearOnDB(env.player.modDB)
					end
				end
			end
		end
	end
end

local function getActiveWeaponSet()
	return (build and build.itemsTab and build.itemsTab.activeItemSet and build.itemsTab.activeItemSet.weaponSet) or 1
end

local function resolveSlotEvalWeaponSet(itemsTab, slotName, activeWs)
	local slot = itemsTab and itemsTab.slots and slotName and itemsTab.slots[slotName]
	if slot and slot.weaponSet then
		return slot.weaponSet
	end
	return activeWs or getActiveWeaponSet()
end

local function itemHasGrantedPassiveOrEnchant(item)
	if not item then return false end
	if item.type == "Jewel" or (item.base and item.base.type == "Jewel") then
		return true
	end
	if item.enchantModLines and #item.enchantModLines > 0 then
		return true
	end
	for _, list in ipairs({ item.implicitModLines, item.explicitModLines, item.runeModLines }) do
		for _, ml in ipairs(list or {}) do
			if ml and not ml.disabled and ml.line and ml.line:find("Allocates ", 1, true) then
				return true
			end
		end
	end
	return false
end

local function buildItemEvalFastOpts(slotName, curItem, candItem)
	local baseSlot = baseWeaponSlotName(slotName or "")
	if baseSlot == "Amulet"
		or (slotName and slotName:match("^Jewel"))
		or itemHasGrantedPassiveOrEnchant(curItem)
		or itemHasGrantedPassiveOrEnchant(candItem) then
		return { requirementsGems = true }
	end
	return { nodeAlloc = true, requirementsGems = true }
end

local function buildWrappedMiscCalculator(calcsTab, targetWs)
	local rawCalcFunc, rawBaseOut = calcsTab.calcs.getMiscCalculator(build)
	if not rawCalcFunc then return nil, nil end
	local fastEnvNodesDirty = false
	local function wrappedCalcFunc(override, useFullDPS, fastCalcOptions, skipEHP)
		local effOverride
		if type(override) == "table" then
			if override.weaponSet == nil then
				effOverride = {}
				for k, v in pairs(override) do effOverride[k] = v end
				effOverride.weaponSet = targetWs
			else
				effOverride = override
			end
		else
			effOverride = { weaponSet = targetWs }
		end
		local opts = fastCalcOptions
		if opts then
			if not opts.nodeAlloc then
				fastEnvNodesDirty = true
			elseif fastEnvNodesDirty then
				opts = {}
				for k, v in pairs(fastCalcOptions) do opts[k] = v end
				opts.nodeAlloc = nil
				fastEnvNodesDirty = false
			end
		end
		return rawCalcFunc(effOverride, useFullDPS, opts, skipEHP)
	end

	local baseOut = nil
	if calcsTab.mainEnv and calcsTab.mainEnv.weaponSet == targetWs and calcsTab.mainOutput then
		baseOut = calcsTab.mainOutput
	else
		local mainGrp = build.skillsTab and build.skillsTab.socketGroupList and build.skillsTab.socketGroupList[build.mainSocketGroup or 1]
		local mainGrpWs = (build.skillsTab and build.skillsTab.GetSocketGroupWeaponSet and mainGrp and build.skillsTab:GetSocketGroupWeaponSet(mainGrp)) or getActiveWeaponSet()
		if mainGrpWs == targetWs and rawBaseOut then
			baseOut = rawBaseOut
		else
			local okBase, computedOut = pcall(wrappedCalcFunc, { weaponSet = targetWs }, false)
			if okBase and computedOut then
				baseOut = computedOut
			else
				baseOut = rawBaseOut
			end
		end
	end
	return wrappedCalcFunc, baseOut
end

local function getStudioItemMiscCalculator(targetWs)
	local rev = studioGlobalRev
	local ws = targetWs or getActiveWeaponSet()
	if studioItemCalcCache.rev ~= rev then
		studioItemCalcCache = { rev = rev, byWs = {} }
	end
	local entry = studioItemCalcCache.byWs[ws]
	if entry and entry.calcFunc and entry.baseOut then
		return entry.calcFunc, entry.baseOut
	end
	local calcsTab = build and build.calcsTab
	if not calcsTab or not calcsTab.calcs then return nil, nil end
	local calcFunc, baseOut = buildWrappedMiscCalculator(calcsTab, ws)
	if calcFunc and baseOut then
		studioItemCalcCache.byWs[ws] = { calcFunc = calcFunc, baseOut = baseOut }
		if ws == getActiveWeaponSet() then
			calcsTab.miscCalculator = { calcFunc, baseOut }
		end
	end
	return calcFunc, baseOut
end

local function getStudioTreeMiscCalculator(targetWs)
	local rev = studioGlobalRev
	local ws = targetWs or getActiveWeaponSet()
	if studioTreeCalcCache.rev ~= rev then
		studioTreeCalcCache = { rev = rev, byWs = {} }
	end
	local entry = studioTreeCalcCache.byWs[ws]
	if entry and entry.calcFunc and entry.baseOut then
		return entry.calcFunc, entry.baseOut
	end
	local calcsTab = build and build.calcsTab
	if not calcsTab or not calcsTab.calcs then return nil, nil end
	local calcFunc, baseOut = buildWrappedMiscCalculator(calcsTab, ws)
	if calcFunc and baseOut then
		studioTreeCalcCache.byWs[ws] = { calcFunc = calcFunc, baseOut = baseOut }
	end
	return calcFunc, baseOut
end

local function populateMainEnvMetadata(env)
	if not env or not env.player or not env.player.output then return end
	local output = env.player.output
	output.ExtraPoints = env.modDB:Sum("BASE", nil, "ExtraPoints")
	output.WeaponSetPassivePoints = env.modDB:Sum("BASE", nil, "WeaponSetPassivePoints")
	output.PassivePointsToWeaponSetPoints = env.modDB:Sum("BASE", nil, "PassivePointsToWeaponSetPoints")

	local specCfg = { source = "Tree" }
	output["Spec:LifeInc"] = env.modDB:Sum("INC", nil, "Life")
	output["Spec:ManaInc"] = env.modDB:Sum("INC", specCfg, "Mana")
	output["Spec:ArmourInc"] = env.modDB:Sum("INC", specCfg, "Armour", "ArmourAndEvasion")
	output["Spec:EvasionInc"] = env.modDB:Sum("INC", specCfg, "Evasion", "ArmourAndEvasion")
	output["Spec:EnergyShieldInc"] = env.modDB:Sum("INC", specCfg, "EnergyShield")

	env.skillsUsed = {}
	for _, activeSkill in ipairs(env.player.activeSkillList or {}) do
		for _, skillEffect in ipairs(activeSkill.effectList or {}) do
			if skillEffect.grantedEffect and skillEffect.grantedEffect.name then
				env.skillsUsed[skillEffect.grantedEffect.name] = true
			end
		end
		if activeSkill.minion and activeSkill.minion.activeSkillList then
			for _, mSkill in ipairs(activeSkill.minion.activeSkillList) do
				if mSkill.activeEffect and mSkill.activeEffect.grantedEffect and mSkill.activeEffect.grantedEffect.id then
					env.skillsUsed[mSkill.activeEffect.grantedEffect.id] = true
				end
			end
		end
	end

	env.conditionsUsed = {}
	env.enemyConditionsUsed = {}
	env.minionConditionsUsed = {}
	env.multipliersUsed = {}
	env.enemyMultipliersUsed = {}
	env.perStatsUsed = {}
	env.enemyPerStatsUsed = {}
	env.tagTypesUsed = {}
	env.modsUsed = {}

	local function addTo(outTbl, var, mod)
		if not var or mod.source == "Base" then return end
		if not outTbl[var] then outTbl[var] = {} end
		t_insert(outTbl[var], mod)
	end
	local function addVarTag(outTbl, tag, mod)
		if tag.varList then
			for _, var in ipairs(tag.varList) do addTo(outTbl, var, mod) end
		else
			addTo(outTbl, tag.var, mod)
		end
	end
	local function addStatTag(outTbl, tag, mod)
		if tag.statList then
			for _, var in ipairs(tag.statList) do addTo(outTbl, var, mod) end
		elseif tag.stat then
			addTo(outTbl, tag.stat, mod)
		end
	end
	local function addModTags(actor, mod)
		addTo(env.modsUsed, mod.name, mod)
		for dmgType, conditions in pairs({ ["[fi][ig][rn][ei]t?e?"] = { "Ignited", "Burning" }, ["[cf][or][le][de]z?e?"] = { "Frozen" } }) do
			if mod.name and mod.name:lower():match(dmgType) then
				for _, var in ipairs(conditions) do addTo(env.enemyConditionsUsed, var, mod) end
			end
		end
		for _, tag in ipairs(mod) do
			addTo(env.tagTypesUsed, tag.type, mod)
			if tag.type == "IgnoreCond" then
				break
			elseif tag.type == "Condition" then
				if actor == env.player then
					addVarTag(env.conditionsUsed, tag, mod)
				else
					addVarTag(env.minionConditionsUsed, tag, mod)
				end
			elseif tag.type == "ActorCondition" and tag.var then
				if tag.actor == "enemy" then
					addTo(env.enemyConditionsUsed, tag.var, mod)
				else
					addTo(env.conditionsUsed, tag.var, mod)
				end
			elseif tag.type == "Multiplier" or tag.type == "MultiplierThreshold" then
				if not tag.actor then
					if actor == env.player then addVarTag(env.multipliersUsed, tag, mod) end
				elseif tag.actor == "enemy" then
					addVarTag(env.enemyMultipliersUsed, tag, mod)
				end
			elseif tag.type == "PerStat" or tag.type == "StatThreshold" then
				if not tag.actor then
					if actor == env.player then addStatTag(env.perStatsUsed, tag, mod) end
				elseif tag.actor == "enemy" then
					addStatTag(env.enemyPerStatsUsed, tag, mod)
				end
			end
		end
	end

	for _, actor in ipairs({ env.player, env.minion }) do
		if actor and actor.modDB and actor.modDB.mods then
			for _, modList in pairs(actor.modDB.mods) do
				for _, mod in ipairs(modList) do addModTags(actor, mod) end
			end
		end
	end
	for _, activeSkill in pairs(env.player.activeSkillList or {}) do
		for _, mod in ipairs(activeSkill.baseSkillModList or {}) do addModTags(env.player, mod) end
		for _, mod in ipairs(activeSkill.skillModList or {}) do
			addTo(env.modsUsed, mod.name, mod)
			for _, tag in ipairs(mod) do addTo(env.tagTypesUsed, tag.type, mod) end
		end
		if activeSkill.minion and activeSkill.minion.activeSkillList then
			for _, mSkill in pairs(activeSkill.minion.activeSkillList) do
				for _, mod in ipairs(mSkill.baseSkillModList or {}) do addModTags(env.minion, mod) end
			end
		end
	end
	if env.enemyDB and env.enemyDB.mods then
		for _, modList in pairs(env.enemyDB.mods) do
			for _, mod in ipairs(modList) do
				for _, tag in ipairs(mod) do
					if tag.type == "IgnoreCond" then
						break
					elseif tag.type == "Condition" then
						addVarTag(env.enemyConditionsUsed, tag, mod)
					elseif tag.type == "ActorCondition" and tag.var then
						if tag.actor == "enemy" or tag.actor == "player" then
							addTo(env.conditionsUsed, tag.var, mod)
						else
							addTo(env.enemyConditionsUsed, tag.var, mod)
						end
					elseif tag.type == "Multiplier" or tag.type == "MultiplierThreshold" then
						if not tag.actor then
							addVarTag(env.enemyMultipliersUsed, tag, mod)
						elseif tag.actor == "enemy" or tag.actor == "player" then
							addVarTag(env.multipliersUsed, tag, mod)
						end
					end
				end
			end
		end
	end
end

local function hasAnyFullDPSGroup()
	local list = build and build.skillsTab and build.skillsTab.socketGroupList
	if not list then return false end
	for _, grp in ipairs(list) do
		if grp and grp.enabled ~= false and grp.includeInFullDPS == true then
			return true
		end
	end
	return false
end

local function rebuildBuild()
	if GlobalCache and GlobalCache.cachedData and wipeGlobalCache then
		wipeGlobalCache()
	end
	studioItemCalcCache = { rev = -1, byWs = {} }
	studioTreeCalcCache = { rev = -1, byWs = {} }
	if build and build.calcsTab then
		build.calcsTab.miscCalculator = nil
		build.calcsTab.calcsEnv = nil
		build.calcsTab.calcsOutput = build.calcsTab.calcsOutput or {}
	end
	if build and build.spec and build.spec.nodes then
		for _, node in pairs(build.spec.nodes) do
			node.finalModList = node.modList
		end
	end
	if build and build.configTab and build.configTab.BuildModList then
		syncFalseStudioConditionsToConfigInput()
		build.configTab:BuildModList()
		applyStudioConditionsToConfig()
	end
	if build then
		build.viewMode = "ITEMS"
	end
	local calcsTab = build and build.calcsTab
	if calcsTab and calcsTab.calcs then
		local function runMainPass(targetWs)
			local okInit, env, cachedPlayerDB, cachedEnemyDB, cachedMinionDB = pcall(calcsTab.calcs.initEnv, build, "MAIN", { weaponSet = targetWs })
			if not okInit or not env then return nil end
			applyFalseStudioConditionsToEnv(env)
			local okP = pcall(calcsTab.calcs.perform, env)
			if not okP or not env.player or not env.player.output then return nil end
			if hasAnyFullDPSGroup() and calcsTab.calcs.calcFullDPS then
				local okF, fullDPS = pcall(calcsTab.calcs.calcFullDPS, build, "CALCULATOR", {}, {
					cachedPlayerDB = cachedPlayerDB,
					cachedEnemyDB = cachedEnemyDB,
					cachedMinionDB = cachedMinionDB,
					env = nil,
				})
				if okF and fullDPS then
					env.player.output.SkillDPS = fullDPS.skills or {}
					env.player.output.FullDPS = fullDPS.combinedDPS or 0
					env.player.output.FullDotDPS = fullDPS.TotalDotDPS or 0
				else
					env.player.output.SkillDPS = env.player.output.SkillDPS or {}
				end
			else
				env.player.output.SkillDPS = {}
				env.player.output.FullDPS = 0
				env.player.output.FullDotDPS = 0
			end
			populateMainEnvMetadata(env)
			return env
		end

		local env = runMainPass(getActiveWeaponSet())
		if env then
			local charmsChanged = false
			if build.itemsTab and build.itemsTab.ReconcileCharmSlots then
				local okC, resC = pcall(build.itemsTab.ReconcileCharmSlots, build.itemsTab, env.player.output.CharmLimit or 3)
				if okC and resC then charmsChanged = true end
			end
			local wsChanged = false
			if build.skillsTab and build.skillsTab.ReconcileSocketGroupWeaponSets then
				local okW, resW = pcall(build.skillsTab.ReconcileSocketGroupWeaponSets, build.skillsTab, env)
				if okW and resW then wsChanged = true end
			end
			if charmsChanged or wsChanged then
				if GlobalCache and GlobalCache.cachedData and wipeGlobalCache then
					wipeGlobalCache()
				end
				local env2 = runMainPass(getActiveWeaponSet())
				if env2 then env = env2 end
				if build.skillsTab and build.skillsTab.CacheSocketGroupWeaponSetValidity then
					pcall(build.skillsTab.CacheSocketGroupWeaponSetValidity, build.skillsTab, env)
				end
			end
			calcsTab.mainEnv = env
			calcsTab.mainOutput = env.player.output
			calcsTab.calcsEnv = env
			calcsTab.calcsOutput = env.player.output
			studioGlobalRev = studioGlobalRev + 1
			build.outputRevision = studioGlobalRev
			build.buildFlag = false
			return
		end
	end
	build.buildFlag = true
	runCallback("OnFrame")
	studioGlobalRev = studioGlobalRev + 1
	if build then
		build.outputRevision = studioGlobalRev
	end
end

local function computeAoeMetrics(out, hitDps, dotDps, avgDamage, bleedDamage, skillObj)
	local packSize = m_max(1, m_min(30, m_floor(tonumber(studioAoeConfig.packSize) or 8)))
	local overlap = m_max(1, m_min(10, m_floor(tonumber(studioAoeConfig.overlap) or 1)))
	if not out then
		return {
			packSize = packSize, overlap = overlap,
			radius = 0, radiusSecondary = 0, aoeMod = 1, areaSqM = 0,
			isArea = false, projectiles = 1, pierce = 0, chain = 0, fork = 0, split = 0,
			maxReach = 1, effectiveTargets = 1,
			aoeHitDps = 0, aoeDotDps = 0, aoeTotalDps = 0, aoeDamagePerUse = 0,
		}
	end
	local mainEnv = build and build.calcsTab and build.calcsTab.mainEnv
	local mainSkill = skillObj or (mainEnv and mainEnv.player and mainEnv.player.mainSkill)
	local st = mainSkill and mainSkill.skillTypes
	local radius = safeNum(out.AreaOfEffectRadiusMetres)
	local radiusSec = safeNum(out.AreaOfEffectRadiusSecondaryMetres)
	local aoeMod = safeNum(out.AreaOfEffectMod, 1)
	if aoeMod <= 0 then aoeMod = 1 end
	local isArea = (radius > 0) or (radiusSec > 0) or (st ~= nil and SkillType and st[SkillType.Area] == true)
	local effRadius = radius > 0 and radius or radiusSec
	local areaSqM = effRadius > 0 and (math.pi * effRadius * effRadius) or 0

	local projectiles = m_max(1, m_floor(safeNum(out.ProjectileCount, 1)))
	local pierce = m_max(0, m_floor(safeNum(out.PierceCount, 0)))
	local chain = m_max(0, m_floor(safeNum(out.ChainMax or out.ChainCountMax, 0)))
	local fork = m_max(0, m_floor(safeNum(out.ForkCountMax, 0)))
	local split = m_max(0, m_floor(safeNum(out.SplitCount, 0)))

	-- Estimate max enemies reachable in a pack based on actual AoE area & projectile multi-target mechanics
	local areaReach = 1
	if effRadius > 0 then
		areaReach = m_max(1, m_min(30, m_floor(1 + areaSqM * 0.45 + 0.5)))
	elseif isArea then
		areaReach = m_max(1, m_min(30, m_floor(5 * m_max(0.5, aoeMod) + 0.5)))
	end

	local projReach = projectiles
	if fork > 0 then
		projReach = projReach * (1 + fork * 2)
	end
	if pierce > 0 then
		projReach = projReach + projectiles * m_min(pierce, 6)
	end
	if chain > 0 then
		projReach = projReach + projectiles * chain
	end
	if split > 0 then
		projReach = projReach + projectiles * split
	end
	projReach = m_max(1, m_min(30, m_floor(projReach)))

	local maxReach
	if effRadius > 0 and projReach > 1 then
		maxReach = m_min(30, m_floor(areaReach * (1 + (projReach - 1) * 0.5) + 0.5))
	else
		maxReach = m_max(areaReach, projReach)
	end

	local effectiveTargets = m_max(1, m_min(packSize, maxReach))
	local aoeHitDps = hitDps * effectiveTargets * overlap
	local aoeDotDps = dotDps * effectiveTargets
	local aoeTotalDps = aoeHitDps + aoeDotDps

	local bleedChance = m_max(0, m_min(100, safeNum(out.BleedChancePerHit or out.BleedChance, 0)))
	local bleedDur = safeNum(out.BleedDuration)
	local bleedSingleDps = safeNum(out.BleedSingleDPS)
	local bleedPerUse = 0
	if bleedSingleDps > 0 and bleedDur > 0 then
		bleedPerUse = bleedSingleDps * bleedDur * (bleedChance / 100)
	elseif (bleedDamage or 0) > 0 then
		bleedPerUse = (bleedDamage or 0) * (bleedChance / 100)
	elseif safeNum(out.TotalBleedDPS or out.BleedDPS) > 0 and bleedDur > 0 then
		bleedPerUse = safeNum(out.TotalBleedDPS or out.BleedDPS) * bleedDur
	end

	local poisonDur = safeNum(out.PoisonDuration)
	local poisonChance = m_max(0, m_min(100, safeNum(out.PoisonChancePerHit or out.PoisonChance, 0)))
	local poisonSingleDps = safeNum(out.PoisonSingleDPS)
	local poisonPerUse = 0
	if poisonSingleDps > 0 and poisonDur > 0 then
		poisonPerUse = poisonSingleDps * poisonDur * (poisonChance / 100)
	elseif safeNum(out.TotalPoisonDPS or out.PoisonDPS) > 0 and poisonDur > 0 then
		poisonPerUse = safeNum(out.TotalPoisonDPS or out.PoisonDPS) * poisonDur
	end

	local igniteDur = safeNum(out.IgniteDuration)
	local igniteChance = m_max(0, m_min(100, safeNum(out.IgniteChancePerHit or out.IgniteChance, 0)))
	local igniteSingleDps = safeNum(out.IgniteSingleDPS)
	local ignitePerUse = 0
	if igniteSingleDps > 0 and igniteDur > 0 then
		ignitePerUse = igniteSingleDps * igniteDur * (igniteChance / 100)
	elseif safeNum(out.TotalIgniteDPS or out.IgniteDPS) > 0 and igniteDur > 0 then
		ignitePerUse = safeNum(out.TotalIgniteDPS or out.IgniteDPS) * igniteDur
	end

	local aoeDamagePerUse = (avgDamage * effectiveTargets * overlap) + (bleedPerUse + poisonPerUse + ignitePerUse) * effectiveTargets
	return {
		packSize = packSize,
		overlap = overlap,
		radius = radius,
		radiusSecondary = radiusSec,
		aoeMod = aoeMod,
		areaSqM = areaSqM,
		isArea = isArea,
		projectiles = projectiles,
		pierce = pierce,
		chain = chain,
		fork = fork,
		split = split,
		maxReach = maxReach,
		effectiveTargets = effectiveTargets,
		aoeHitDps = aoeHitDps,
		aoeDotDps = aoeDotDps,
		aoeTotalDps = aoeTotalDps,
		aoeDamagePerUse = aoeDamagePerUse,
	}
end

local function extractMetrics(out, skillObj)
	if not out then
		return {
			combinedDps = 0, isMinion = false, hitDps = 0, dotDps = 0,
			avgDamage = 0, speed = 0, critChance = 0, hitChance = 0,
			manaCost = 0, manaPerSec = 0,
			aoeTotalDps = 0, aoeHitDps = 0, aoeDotDps = 0, aoeDamagePerUse = 0,
			aoeRadius = 0, aoeMod = 1, aoeAreaSqM = 0, aoeMaxReach = 1, aoeEffectiveTargets = 1,
			poisonDps = 0, poisonMaxStackDps = 0, poisonDuration = 0, poisonStacksMax = 0,
			bleedDps = 0, bleedDamage = 0, bleedDuration = 0, bleedChance = 0, bleedStacksMax = 0, bleedAggravateChance = 0,
			igniteDps = 0, igniteDuration = 0, igniteChance = 0,
			ehp = 0, life = 0, es = 0, armour = 0, evasion = 0,
			lifeRegen = 0, manaRegen = 0, esRegen = 0, lifeLeech = 0, moveSpeed = 0,
			evadeChance = 0, blockChance = 0, physDr = 0, spirit = 0,
			physMaxHit = 0, fireMaxHit = 0, coldMaxHit = 0, lightningMaxHit = 0, chaosMaxHit = 0,
			fireRes = 0, coldRes = 0, lightRes = 0, chaosRes = 0,
			fireResOverCap = 0, coldResOverCap = 0, lightResOverCap = 0, chaosResOverCap = 0,
		}
	end
	local effDps, isMinion = getEffectiveDps(out)
	local src = (isMinion and out.Minion) or out
	local hitDps = safeNum(src.TotalDPS)
	local poisonDps = safeNum(src.TotalPoisonDPS or src.PoisonDPS)
	local poisonMaxStackDps = safeNum(src.PoisonMaxStackDPS)
	local bleedDps = safeNum(src.TotalBleedDPS or src.BleedDPS)
	local bleedDamage = safeNum(src.BleedDamage)
	local bleedDuration = safeNum(src.BleedDuration)
	local bleedChance = safeNum(src.BleedChancePerHit or src.BleedChance)
	local bleedStacksMax = safeNum(src.BleedStacksMax)
	local bleedAggravateChance = safeNum(src.BleedAggravateChance)
	local igniteDps = safeNum(src.TotalIgniteDPS or src.IgniteDPS)
	local igniteDuration = safeNum(src.IgniteDuration)
	local igniteChance = safeNum(src.IgniteChancePerHit or src.IgniteChance)
	local rawDot = safeNum(src.TotalDotDPS)
	local dotDps = m_max(rawDot, poisonDps + bleedDps + igniteDps)
	local avgDmg = safeNum(src.AverageDamage)
	local aoe = computeAoeMetrics(src, hitDps, dotDps, avgDmg, bleedDamage, skillObj)
	return {
		combinedDps = effDps,
		isMinion = isMinion,
		hitDps = hitDps,
		dotDps = dotDps,
		avgDamage = avgDmg,
		aoeTotalDps = aoe.aoeTotalDps,
		aoeHitDps = aoe.aoeHitDps,
		aoeDotDps = aoe.aoeDotDps,
		aoeDamagePerUse = aoe.aoeDamagePerUse,
		aoeRadius = aoe.radius,
		aoeMod = aoe.aoeMod,
		aoeAreaSqM = aoe.areaSqM,
		aoeMaxReach = aoe.maxReach,
		aoeEffectiveTargets = aoe.effectiveTargets,
		speed = safeNum(src.Speed),
		critChance = safeNum(src.CritChance),
		hitChance = safeNum(src.HitChance),
		manaCost = safeNum(out.ManaCost),
		manaPerSec = safeNum(out.ManaPerSecondCost),
		poisonDps = poisonDps,
		poisonMaxStackDps = poisonMaxStackDps,
		poisonDuration = safeNum(src.PoisonDuration),
		poisonStacksMax = safeNum(src.PoisonStacksMax),
		bleedDps = bleedDps,
		bleedDamage = bleedDamage,
		bleedDuration = bleedDuration,
		bleedChance = bleedChance,
		bleedStacksMax = bleedStacksMax,
		bleedAggravateChance = bleedAggravateChance,
		igniteDps = igniteDps,
		igniteDuration = igniteDuration,
		igniteChance = igniteChance,
		ehp = safeNum(out.TotalEHP),
		life = safeNum(out.Life),
		es = safeNum(out.EnergyShield),
		armour = safeNum(out.Armour),
		evasion = safeNum(out.Evasion),
		lifeRegen = safeNum(out.LifeRegenRecovery ~= nil and out.LifeRegenRecovery or out.LifeRegen),
		manaRegen = safeNum(out.ManaRegenRecovery),
		esRegen = safeNum(out.EnergyShieldRegenRecovery),
		lifeLeech = safeNum(out.LifeLeechGainRate),
		moveSpeed = safeNum(out.EffectiveMovementSpeedMod, 1) * 100 - 100,
		evadeChance = safeNum(out.EvadeChance),
		blockChance = safeNum(out.EffectiveBlockChance or out.BlockChance),
		physDr = safeNum(out.PhysicalDamageReduction),
		spirit = safeNum(out.SpiritUnreserved),
		physMaxHit = safeNum(out.PhysicalMaximumHitTaken),
		fireMaxHit = safeNum(out.FireMaximumHitTaken),
		coldMaxHit = safeNum(out.ColdMaximumHitTaken),
		lightningMaxHit = safeNum(out.LightningMaximumHitTaken),
		chaosMaxHit = safeNum(out.ChaosMaximumHitTaken),
		fireRes = safeNum(out.FireResist),
		coldRes = safeNum(out.ColdResist),
		lightRes = safeNum(out.LightningResist),
		chaosRes = safeNum(out.ChaosResist),
		fireResOverCap = safeNum(out.FireResistOverCap),
		coldResOverCap = safeNum(out.ColdResistOverCap),
		lightResOverCap = safeNum(out.LightningResistOverCap),
		chaosResOverCap = safeNum(out.ChaosResistOverCap),
	}
end

local function snapshotOutput()
	return extractMetrics(build.calcsTab and build.calcsTab.mainOutput)
end

local function pctDelta(beforeVal, afterVal)
	if beforeVal > 0 then
		return (afterVal - beforeVal) / beforeVal * 100
	elseif afterVal > 0 then
		return 100
	else
		return 0
	end
end

local function computeDeltaFromOutputs(beforeSnap, afterOut)
	local after = extractMetrics(afterOut)
	local b = beforeSnap or extractMetrics(nil)
	local dFire = after.fireRes - b.fireRes
	local dCold = after.coldRes - b.coldRes
	local dLight = after.lightRes - b.lightRes
	local dChaos = after.chaosRes - b.chaosRes
	local dSpirit = after.spirit - b.spirit
	local dPoisonMax = after.poisonMaxStackDps - b.poisonMaxStackDps
	return {
		dps = after.combinedDps - b.combinedDps,
		dpsPct = pctDelta(b.combinedDps, after.combinedDps),
		hitDps = after.hitDps - b.hitDps,
		hitDpsPct = pctDelta(b.hitDps, after.hitDps),
		dotDps = after.dotDps - b.dotDps,
		dotDpsPct = pctDelta(b.dotDps, after.dotDps),
		aoeDps = after.aoeTotalDps - b.aoeTotalDps,
		aoeDpsPct = pctDelta(b.aoeTotalDps, after.aoeTotalDps),
		aoeRadius = after.aoeRadius - b.aoeRadius,
		aoeTargets = after.aoeEffectiveTargets - b.aoeEffectiveTargets,
		avgDamage = after.avgDamage - b.avgDamage,
		avgDamagePct = pctDelta(b.avgDamage, after.avgDamage),
		speed = after.speed - b.speed,
		speedPct = pctDelta(b.speed, after.speed),
		critChance = after.critChance - b.critChance,
		hitChance = after.hitChance - b.hitChance,
		manaCost = after.manaCost - b.manaCost,
		manaCostPct = pctDelta(b.manaCost, after.manaCost),
		manaPerSec = after.manaPerSec - b.manaPerSec,
		manaPerSecPct = pctDelta(b.manaPerSec, after.manaPerSec),
		poisonDps = after.poisonDps - b.poisonDps,
		poisonMax = dPoisonMax,
		poisonMaxDps = dPoisonMax,
		poisonMaxPct = pctDelta(b.poisonMaxStackDps, after.poisonMaxStackDps),
		poisonDuration = after.poisonDuration - b.poisonDuration,
		poisonDurationPct = pctDelta(b.poisonDuration, after.poisonDuration),
		poisonStacksMax = after.poisonStacksMax - b.poisonStacksMax,
		bleedDps = after.bleedDps - b.bleedDps,
		bleedDpsPct = pctDelta(b.bleedDps, after.bleedDps),
		bleedDamage = after.bleedDamage - b.bleedDamage,
		bleedDamagePct = pctDelta(b.bleedDamage, after.bleedDamage),
		bleedDuration = after.bleedDuration - b.bleedDuration,
		bleedDurationPct = pctDelta(b.bleedDuration, after.bleedDuration),
		bleedChance = after.bleedChance - b.bleedChance,
		bleedAggravateChance = after.bleedAggravateChance - b.bleedAggravateChance,
		igniteDps = after.igniteDps - b.igniteDps,
		igniteDpsPct = pctDelta(b.igniteDps, after.igniteDps),
		ehp = after.ehp - b.ehp,
		ehpPct = pctDelta(b.ehp, after.ehp),
		physMaxHit = after.physMaxHit - b.physMaxHit,
		fireMaxHit = after.fireMaxHit - b.fireMaxHit,
		coldMaxHit = after.coldMaxHit - b.coldMaxHit,
		lightningMaxHit = after.lightningMaxHit - b.lightningMaxHit,
		chaosMaxHit = after.chaosMaxHit - b.chaosMaxHit,
		life = after.life - b.life,
		lifePct = pctDelta(b.life, after.life),
		es = after.es - b.es,
		esPct = pctDelta(b.es, after.es),
		armour = after.armour - b.armour,
		armourPct = pctDelta(b.armour, after.armour),
		evasion = after.evasion - b.evasion,
		evasionPct = pctDelta(b.evasion, after.evasion),
		lifeRegen = after.lifeRegen - b.lifeRegen,
		lifeRegenPct = pctDelta(b.lifeRegen, after.lifeRegen),
		manaRegen = after.manaRegen - b.manaRegen,
		manaRegenPct = pctDelta(b.manaRegen, after.manaRegen),
		esRegen = after.esRegen - b.esRegen,
		lifeLeech = after.lifeLeech - b.lifeLeech,
		moveSpeed = after.moveSpeed - b.moveSpeed,
		evadeChance = after.evadeChance - b.evadeChance,
		block = after.blockChance - b.blockChance,
		fireRes = dFire,
		coldRes = dCold,
		lightRes = dLight,
		lightningRes = dLight,
		chaosRes = dChaos,
		fireResOverCap = after.fireResOverCap - b.fireResOverCap,
		coldResOverCap = after.coldResOverCap - b.coldResOverCap,
		lightResOverCap = after.lightResOverCap - b.lightResOverCap,
		lightningResOverCap = after.lightResOverCap - b.lightResOverCap,
		chaosResOverCap = after.chaosResOverCap - b.chaosResOverCap,
		resGain = dFire + dCold + dLight + dChaos,
		spirit = dSpirit,
		spiritGain = dSpirit,
	}
end

local function detectBuildArchetype(out, mainSkill)
	local m = extractMetrics(out)
	local ws = getActiveWeaponSet()
	local w1Slot = build and build.itemsTab and build.itemsTab.slots and build.itemsTab.slots[weaponSetSlotName("Weapon 1", ws)]
	local w1Item = w1Slot and w1Slot.selItemId and w1Slot.selItemId > 0 and build.itemsTab.items[w1Slot.selItemId] or nil
	local wType = w1Item and w1Item.base and w1Item.base.type or ""
	local wShort = wType ~= "" and wType or ""
	if wShort == "One Hand Mace" or wShort == "Two Hand Mace" then wShort = "Mace"
	elseif wShort == "One Hand Axe" or wShort == "Two Hand Axe" then wShort = "Axe"
	elseif wShort == "One Hand Sword" or wShort == "Two Hand Sword" then wShort = "Sword"
	elseif wShort == "Quarterstaff" then wShort = "Quarterstaff"
	end

	local sFlags = (mainSkill and ((mainSkill.activeEffect and mainSkill.activeEffect.statSet and mainSkill.activeEffect.statSet.skillFlags) or mainSkill.skillFlags)) or {}
	local id, tag = "hit", "Hit"
	local tot = m_max(1, m.combinedDps)
	if m.isMinion then
		id, tag = "minion", "Minion"
	elseif m.bleedDps > 0 and (m.bleedDps >= m.poisonDps and m.bleedDps >= m.igniteDps) and (m.bleedDps >= m.hitDps * 0.35 or m.bleedDps / tot >= 0.28) then
		id, tag = "bleed", "Bleed"
	elseif m.poisonDps > 0 and (m.poisonDps >= m.bleedDps and m.poisonDps >= m.igniteDps) and (m.poisonDps >= m.hitDps * 0.35 or m.poisonDps / tot >= 0.28) then
		id, tag = "poison", "Poison"
	elseif m.igniteDps > 0 and (m.igniteDps >= m.bleedDps and m.igniteDps >= m.poisonDps) and (m.igniteDps >= m.hitDps * 0.35 or m.igniteDps / tot >= 0.28) then
		id, tag = "ignite", "Ignite"
	elseif sFlags.spell then
		id, tag = "spell", "Spell"
	elseif m.critChance >= 35 then
		id, tag = "crit", "Crit"
	end

	local label = (wShort ~= "" and id ~= "minion") and (tag .. " " .. wShort) or tag
	return {
		id = id,
		tag = tag,
		weaponType = wType,
		label = label,
	}
end

local function scoreDeltaForArchetype(d, arch, baseMetrics, focus)
	if not d then return 0 end
	local aid = arch and arch.id or "hit"
	local f = focus and focus:lower() or "overall"
	local baseBleedCh = baseMetrics and baseMetrics.bleedChance or 100
	local bleedChanceBonus = (baseBleedCh < 100 and (d.bleedChance or 0) > 0) and (m_min(100 - baseBleedCh, d.bleedChance) * 0.28) or 0
	local bleedOff = (d.bleedDpsPct or 0) + (d.bleedDamagePct or 0) * 0.22 + bleedChanceBonus + m_max(0, (d.bleedAggravateChance or 0) * 0.15)

	if f == "bleed" then
		return bleedOff ~= 0 and bleedOff or ((d.bleedDps or 0) * 0.001)
	elseif f == "hit" or f == "hitdps" then
		return (d.hitDpsPct or 0) ~= 0 and d.hitDpsPct or ((d.hitDps or 0) * 0.001)
	elseif f == "dot" or f == "dotdps" then
		if aid == "bleed" then
			return bleedOff ~= 0 and bleedOff or ((d.dotDps or 0) * 0.001)
		elseif aid == "poison" then
			local pOff = (d.dotDpsPct or 0) + m_max(0, (d.poisonMaxPct or 0) - (d.dotDpsPct or 0)) * 0.45
			return pOff ~= 0 and pOff or ((d.dotDps or 0) * 0.001)
		end
		return (d.dotDpsPct or 0) ~= 0 and d.dotDpsPct or ((d.dotDps or 0) * 0.001)
	elseif f == "life" then
		return (d.lifePct or 0) ~= 0 and d.lifePct or (d.life or 0)
	elseif f == "armour" then
		return (d.armourPct or 0) ~= 0 and d.armourPct or (d.armour or 0)
	elseif f == "evasion" then
		return (d.evasionPct or 0) ~= 0 and d.evasionPct or (d.evasion or 0)
	elseif f == "es" then
		return (d.esPct or 0) ~= 0 and d.esPct or (d.es or 0)
	elseif f == "ehp" then
		return d.ehpPct or 0
	elseif f == "balanced" then
		local off = (d.dpsPct or 0)
		if aid == "bleed" then off = off + m_max(0, bleedOff - off) * 0.45
		elseif aid == "poison" then off = off + m_max(0, (d.poisonMaxPct or 0) - off) * 0.35
		end
		return off + (d.ehpPct or 0) * 1.0 + (d.lifePct or 0) * 0.3
	end

	-- Default / overall / combined: archetype-aware offence + defence balance
	local off = d.dpsPct or 0
	if aid == "bleed" then
		off = off + m_max(0, bleedOff - off) * 0.55 + bleedChanceBonus * 0.5
	elseif aid == "poison" then
		off = off + m_max(0, (d.poisonMaxPct or 0) - off) * 0.4
	elseif aid == "ignite" then
		off = off + m_max(0, (d.igniteDpsPct or 0) - off) * 0.4
	end
	return off + (d.ehpPct or 0) * 0.9
end

local function buildAlerts(out)
	local alerts = {}
	if not out then return asArray(alerts) end
	local function pushAlert(severity, title, message, action)
		local entry = {
			severity = severity,
			title = title,
			message = message,
			detail = message,
		}
		if action then
			entry.action = action
		end
		t_insert(alerts, entry)
	end

	local mainEnv = build.calcsTab and build.calcsTab.mainEnv
	local mainSkill = mainEnv and mainEnv.player and mainEnv.player.mainSkill
	local skillName = (mainSkill and mainSkill.activeEffect and mainSkill.activeEffect.grantedEffect and mainSkill.activeEffect.grantedEffect.name) or "Main Skill"
	local statSetLabel = mainSkill and mainSkill.activeEffect and mainSkill.activeEffect.statSet and mainSkill.activeEffect.statSet.label

	if mainSkill and mainSkill.skillModList then
		local scfg = mainSkill.skillCfg
		if mainSkill.skillModList:Flag(scfg, "CritChanceCannotBeRerolled")
			and (mainSkill.skillModList:Flag(scfg, "InevitableCriticalHits")
			or mainSkill.skillModList:Flag(scfg, "CritChanceLucky")
			or mainSkill.skillModList:Flag(scfg, "BifurcateCrit")) then
			pushAlert(
				"error",
				"Gear Conflict",
				"'Crit Chance cannot be Rerolled' blocks Inevitable/Lucky/Bifurcate Crit — swap Gloves or Amulet.",
				{ type = "items", label = "Inspect Gear", query = "Gloves" }
			)
		end
	end
	if safeNum(out.SpiritUnreserved) < 0 then
		pushAlert(
			"error",
			"Spirit Deficit",
			s_format("Short by %d Spirit (%d/%d) — add +Spirit on gear or disable a Spirit gem.", m_abs(m_floor(out.SpiritUnreserved)), m_floor(out.SpiritUnreserved), m_floor(safeNum(out.Spirit))),
			{ type = "skills", label = "Open Skills" }
		)
	end
	if (skillName == "Gas Arrow" and statSetLabel == "Arrow")
		or (skillName == "Poisonburst Arrow" and statSetLabel == "Arrow")
		or (skillName == "Toxic Growth" and statSetLabel == "Pustules") then
		local better = skillName == "Gas Arrow" and "Gas Cloud" or (skillName == "Poisonburst Arrow" and "Poison Burst" or "Explosion")
		pushAlert(
			"warning",
			"Skill Part Tip",
			s_format("%s is viewing '%s' — switch Skill Part to '%s' for true Poison DPS.", skillName, statSetLabel, better),
			{ type = "skills", label = "Switch Skill Part", query = better }
		)
	end
	local fireRes = safeNum(out.FireResist)
	local coldRes = safeNum(out.ColdResist)
	local lightRes = safeNum(out.LightningResist)
	local minEleRes = m_min(fireRes, coldRes, lightRes)
	if minEleRes < 75 then
		local gaps = {}
		local worstEle, worstVal = "Fire", fireRes
		if coldRes < worstVal then worstEle, worstVal = "Cold", coldRes end
		if lightRes < worstVal then worstEle, worstVal = "Lightning", lightRes end
		if fireRes < 75 then t_insert(gaps, s_format("Fire %d%%", m_floor(fireRes))) end
		if coldRes < 75 then t_insert(gaps, s_format("Cold %d%%", m_floor(coldRes))) end
		if lightRes < 75 then t_insert(gaps, s_format("Lightning %d%%", m_floor(lightRes))) end
		pushAlert(
			"warning",
			"Uncapped Resistances",
			"Uncapped ele res: " .. table.concat(gaps, ", "),
			{ type = "runes_res", label = "Fix " .. worstEle .. " Res", query = worstEle }
		)
	end
	if not out.ChaosInoculation and safeNum(out.ChaosResist) < 30 then
		pushAlert(
			"info",
			"Low Chaos Resistance",
			s_format("Chaos Resistance is %d%% — consider adding Chaos Res runes or gear suffixes.", m_floor(safeNum(out.ChaosResist))),
			{ type = "runes_res", label = "Fix Chaos Res", query = "Chaos" }
		)
	end
	-- Attribute requirement deficit check
	do
		local attrDefs = {}
		local worstAttr, worstShort = nil, 0
		local str, reqStr = safeNum(out.Str), safeNum(out.ReqStr)
		local dex, reqDex = safeNum(out.Dex), safeNum(out.ReqDex)
		local intv, reqInt = safeNum(out.Int), safeNum(out.ReqInt)
		if reqStr > str then
			local short = m_ceil(reqStr - str)
			t_insert(attrDefs, s_format("Strength -%d (%d/%d)", short, m_floor(str), m_ceil(reqStr)))
			if short > worstShort then worstAttr, worstShort = "Strength", short end
		end
		if reqDex > dex then
			local short = m_ceil(reqDex - dex)
			t_insert(attrDefs, s_format("Dexterity -%d (%d/%d)", short, m_floor(dex), m_ceil(reqDex)))
			if short > worstShort then worstAttr, worstShort = "Dexterity", short end
		end
		if reqInt > intv then
			local short = m_ceil(reqInt - intv)
			t_insert(attrDefs, s_format("Intelligence -%d (%d/%d)", short, m_floor(intv), m_ceil(reqInt)))
			if short > worstShort then worstAttr, worstShort = "Intelligence", short end
		end
		if #attrDefs > 0 then
			pushAlert(
				"error",
				"Attribute Deficit",
				"Missing attributes: " .. table.concat(attrDefs, ", "),
				{ type = "tree_search", label = "Find " .. worstAttr .. " on Tree", query = worstAttr }
			)
		end
	end
	if safeNum(out.PoisonDPS) > 0 and safeNum(out.PoisonStackPotentialPercent, 100) < 85 and safeNum(out.PoisonMaxStackDPS) > safeNum(out.PoisonDPS) * 1.15 then
		pushAlert(
			"info",
			"Poison Stack Potential",
			s_format("At %.0f%% stack cap (%.0f%% chance) — capping %d stacks unlocks %.0f Poison DPS.",
				safeNum(out.PoisonStackPotentialPercent), safeNum(out.PoisonChancePerHit), safeNum(out.PoisonStacksMax, 1), safeNum(out.PoisonMaxStackDPS)),
			{ type = "tree_search", label = "Find Poison Nodes", query = "Poison" }
		)
	end
	local bleedDpsVal = safeNum(out.TotalBleedDPS or out.BleedDPS)
	local bleedChanceVal = safeNum(out.BleedChancePerHit or out.BleedChance)
	if bleedDpsVal > 0 and bleedChanceVal > 0 and bleedChanceVal < 100 then
		pushAlert(
			"info",
			"Bleed Chance Gap",
			s_format("At %.0f%% Bleed chance on hit — capping 100%% makes Bleed application consistent on every hit.", bleedChanceVal),
			{ type = "tree_search", label = "Find Bleed Chance", query = "Bleeding" }
		)
	end
	local cfgInp = build.configTab and build.configTab.input
	if bleedDpsVal > 0 and cfgInp and not (cfgInp.conditionBleedAggravated or cfgInp.conditionEnemyMoving) then
		pushAlert(
			"info",
			"Aggravated Bleed (2×)",
			"Enemy is set to Stationary / Non-Aggravated — toggle Aggravated (2×) in the combat bar to see Aggravated/Moving Bleed DPS.",
			{ type = "toggle_aggravated", label = "Toggle Aggravated (2×)" }
		)
	end
	-- Flag any equipped Beta / Removed-in-1.0 gems so builds stay 100% playable in PoE 2 1.0
	if build.skillsTab and build.skillsTab.socketGroupList then
		local betaGems, seenBeta = {}, {}
		for _, sg in ipairs(build.skillsTab.socketGroupList) do
			if sg.enabled ~= false then
				for _, g in ipairs(sg.gemList or {}) do
					if g.enabled ~= false and g.gemData and isBetaGem(g.gemData) then
						local nm = g.gemData.name or g.nameSpec or "?"
						if not seenBeta[nm] then
							seenBeta[nm] = true
							t_insert(betaGems, nm)
						end
					end
				end
			end
		end
		if #betaGems > 0 then
			pushAlert(
				"warning",
				"Beta / Removed 1.0 Gems",
				"Unobtainable in PoE 2 1.0: " .. table.concat(betaGems, ", ") .. " — swap for 1.0 gems in Skills.",
				{ type = "skills", label = "Swap Gems in Skills" }
			)
		end
	end
	return asArray(alerts)
end

local function gemAttrColor(gemData, grantedEffect)
	if gemData and gemData.tags then
		if gemData.tags.strength then return "str" end
		if gemData.tags.dexterity then return "dex" end
		if gemData.tags.intelligence then return "int" end
	end
	local col = grantedEffect and grantedEffect.color
	if col == 1 then return "str"
	elseif col == 2 then return "dex"
	elseif col == 3 then return "int"
	end
	return "neutral"
end

local function getGrantedEffectSpiritCost(ge, level)
	if not ge then return 0 end
	local lvl = safeNum(level, 1)
	local lvlData = ge.levels and (ge.levels[lvl] or ge.levels[1])
	if lvlData then
		if lvlData.spiritReservationFlat and lvlData.spiritReservationFlat > 0 then
			return safeNum(lvlData.spiritReservationFlat)
		end
		if lvlData.cost and lvlData.cost.Spirit and lvlData.cost.Spirit > 0 then
			return safeNum(lvlData.cost.Spirit)
		end
	end
	if ge.statSets and ge.statSets[1] and ge.statSets[1].levels then
		local sl = ge.statSets[1].levels[lvl] or ge.statSets[1].levels[1]
		if sl and sl.spiritReservationFlat and sl.spiritReservationFlat > 0 then
			return safeNum(sl.spiritReservationFlat)
		end
	end
	return 0
end

local gemMetaCache = {}

local function describeGemMetadata(gemData, grantedEffect, level, quality)
	local ge = grantedEffect or (gemData and gemData.grantedEffect)
	if not ge then
		return {
			costMultiplier = nil,
			reqLevel = 1,
			reqStr = 0,
			reqDex = 0,
			reqInt = 0,
			description = "",
			statLines = asArray({}),
		}
	end
	local lvl = safeNum(level, 1)
	local qual = safeNum(quality, 0)
	local cacheKey = tostring((gemData and gemData.id) or ge.id or ge.name or "") .. "|" .. tostring(lvl) .. "|" .. tostring(qual)
	local cached = gemMetaCache[cacheKey]
	if cached then
		return cached
	end

	local lvlStats = (ge.levels and (ge.levels[lvl] or ge.levels[1])) or {}
	local multRaw = lvlStats.manaMultiplier or lvlStats.reservationMultiplier
	local costMultiplier = multRaw and (multRaw + 100) or (ge.support and 100 or nil)
	local reqLevel = safeNum(lvlStats.levelRequirement, 1)
	local reqStr, reqDex, reqInt = 0, 0, 0
	if gemData and calcLib and calcLib.getGemStatRequirement then
		local okS, vS = pcall(calcLib.getGemStatRequirement, reqLevel, gemData.reqStr or 0, ge.support)
		local okD, vD = pcall(calcLib.getGemStatRequirement, reqLevel, gemData.reqDex or 0, ge.support)
		local okI, vI = pcall(calcLib.getGemStatRequirement, reqLevel, gemData.reqInt or 0, ge.support)
		reqStr = okS and safeNum(vS) or 0
		reqDex = okD and safeNum(vD) or 0
		reqInt = okI and safeNum(vI) or 0
	end

	local statLines = {}
	local seenLine = {}
	if build and build.data and build.data.describeStats and calcLib and calcLib.buildSkillInstanceStats and ge.statSets then
		local fakeInst = { level = lvl, quality = qual, gemData = gemData }
		for sIdx, statSet in ipairs(ge.statSets) do
			if #statLines >= 24 then break end
			local okStats, stats = pcall(calcLib.buildSkillInstanceStats, fakeInst, ge, statSet, false)
			if okStats and type(stats) == "table" then
				local okDesc, descriptions = pcall(build.data.describeStats, stats, statSet.statDescriptionScope)
				if okDesc and type(descriptions) == "table" then
					if sIdx > 1 and statSet.label and statSet.label ~= "" and statSet.label ~= ge.name and #descriptions > 0 then
						local hdr = "— " .. stripColor(statSet.label) .. " —"
						if not seenLine[hdr] then
							seenLine[hdr] = true
							t_insert(statLines, hdr)
						end
					end
					for _, rawLine in ipairs(descriptions) do
						local clean = stripColor(rawLine or ""):match("^%s*(.-)%s*$")
						if clean ~= "" and not seenLine[clean] then
							seenLine[clean] = true
							t_insert(statLines, clean)
							if #statLines >= 24 then break end
						end
					end
				end
			end
		end
	end

	local res = {
		costMultiplier = costMultiplier,
		reqLevel = reqLevel,
		reqStr = reqStr,
		reqDex = reqDex,
		reqInt = reqInt,
		description = stripColor(ge.description or ""),
		statLines = asArray(statLines),
	}
	gemMetaCache[cacheKey] = res
	return res
end

local function extractGroupSkillStats(out, activeSkill, fallbackSpiritCost)
	local m = extractMetrics(out, activeSkill)
	local src = (m.isMinion and out and out.Minion) or out
	local spiritCost = safeNum(out and out.SpiritCost)
	if spiritCost <= 0 and activeSkill then
		local baseFlat = (activeSkill.skillData and activeSkill.skillData.spiritReservationFlat)
			or (activeSkill.activeEffect and activeSkill.activeEffect.grantedEffectLevel and activeSkill.activeEffect.grantedEffectLevel.spiritReservationFlat)
			or 0
		local extraSpirit = (activeSkill.skillModList and activeSkill.skillModList:Sum("BASE", activeSkill.skillCfg, "ExtraSpirit")) or 0
		spiritCost = safeNum(baseFlat) + safeNum(extraSpirit)
	end
	if spiritCost <= 0 then
		spiritCost = safeNum(fallbackSpiritCost)
	end
	local avgDmg = safeNum(src and src.AverageDamage)
	local avgHit = safeNum(src and src.AverageHit)
	if avgHit <= 0 then avgHit = avgDmg end
	return {
		hitDps = m.hitDps,
		dotDps = m.dotDps,
		combinedDps = m.combinedDps,
		poisonDps = m.poisonDps,
		poisonSingleDps = safeNum(src and src.PoisonSingleDPS),
		poisonMaxStackDps = m.poisonMaxStackDps,
		poisonDuration = m.poisonDuration,
		poisonStacksMax = m.poisonStacksMax,
		poisonChance = safeNum(src and (src.PoisonChancePerHit or src.PoisonChance)),
		bleedDps = m.bleedDps,
		bleedDamage = m.bleedDamage,
		bleedDuration = m.bleedDuration,
		bleedChance = m.bleedChance,
		bleedAggravateChance = m.bleedAggravateChance,
		igniteDps = m.igniteDps,
		igniteDuration = m.igniteDuration,
		igniteChance = m.igniteChance,
		impaleDps = safeNum(src and src.ImpaleDPS),
		cullingDps = safeNum(src and src.CullingDPS),
		avgHit = avgHit,
		avgDamage = avgDmg,
		speed = safeNum(src and src.Speed),
		hitSpeed = safeNum(src and src.HitSpeed),
		critChance = safeNum(src and src.CritChance),
		critMulti = safeNum(src and src.CritMultiplier),
		hitChance = safeNum(src and src.HitChance),
		manaCost = safeNum(out and out.ManaCost),
		manaPerSec = safeNum(out and out.ManaPerSecondCost),
		lifeCost = safeNum(out and out.LifeCost),
		spiritCost = spiritCost,
		aoeRadius = safeNum(src and src.AreaOfEffectRadiusMetres),
		duration = safeNum(src and src.Duration),
		cooldown = safeNum(src and src.Cooldown),
		projectiles = safeNum(src and src.ProjectileCount),
		repeats = safeNum(src and (src.TotalHitsPerUse or src.Repeats), 1),
		isMinion = m.isMinion,
	}
end

local function serializeSkills()
	local skillsTab = build.skillsTab
	local groupsOut = {}
	local rev = build.outputRevision or 0
	local activeWs = getActiveWeaponSet()
	if skillStatsCache.rev ~= rev or skillStatsCache.ws ~= activeWs then
		skillStatsCache = { rev = rev, ws = activeWs, groups = {} }
	end

	if skillsTab and skillsTab.socketGroupList then
		local calcsTab = build.calcsTab
		local skillCalcFuncs = {}
		local skillFastOpts = { nodeAlloc = true, requirementsItems = true, requirementsGems = true, skipEHP = true }
		for gIdx, grp in ipairs(skillsTab.socketGroupList) do
			local activeSkillsOut = {}
			if grp.displaySkillList then
				for aIdx, activeSkill in ipairs(grp.displaySkillList) do
					local ae = activeSkill.activeEffect
					local ge = ae and ae.grantedEffect
					local src = ae and ae.srcInstance
					local statSetsOut = {}
					local selStatSet = 1
					if ge and ge.statSets and #ge.statSets > 1 then
						for sIdx, ss in ipairs(ge.statSets) do
							t_insert(statSetsOut, { index = sIdx, label = ss.label or ("Set " .. sIdx) })
						end
						if src and src.statSet then
							selStatSet = src.statSet[ge.id] or src.statSet.index or 1
						end
					end
					local partsOut = {}
					local selPart = (src and src.skillPart) or 1
					local curStatSet = ae and ae.statSet
					if curStatSet and curStatSet.parts and #curStatSet.parts > 1 then
						for pIdx, p in ipairs(curStatSet.parts) do
							t_insert(partsOut, { index = pIdx, name = p.name or ("Part " .. pIdx) })
						end
					elseif ge and ge.parts and #ge.parts > 1 then
						for pIdx, p in ipairs(ge.parts) do
							t_insert(partsOut, { index = pIdx, name = p.name or ("Part " .. pIdx) })
						end
					end
					t_insert(activeSkillsOut, {
						index = aIdx,
						name = (ge and ge.name) or "Skill",
						grantedEffectId = ge and ge.id or nil,
						statSets = asArray(statSetsOut),
						selectedStatSet = selStatSet,
						parts = asArray(partsOut),
						selectedPart = selPart,
					})
				end
			end

			local gemsOut = {}
			local supportsOut = {}
			local activeGemOut = nil
			local activeGemInst = nil
			local activeGemCount = nil
			local primaryMeta = nil
			for gemIdx, g in ipairs(grp.gemList or {}) do
				local gd = g.gemData
				local ge = (gd and gd.grantedEffect) or g.grantedEffect
				local isSupport = (ge and ge.support == true) or false
				local color = gemAttrColor(gd, ge)
				local gemName = (gd and gd.name) or g.nameSpec or (ge and ge.name) or "Gem"
				local gemLevel = safeNum(g.level, 1)
				local gemQuality = safeNum(g.quality, 0)
				local skillId = g.skillId or (ge and ge.id)
				local meta = describeGemMetadata(gd, ge, gemLevel, gemQuality)
				local beta = isBetaGem(gd)

				local tags = {}
				if gd and gd.tags then
					for tag, on in pairs(gd.tags) do
						if on then t_insert(tags, tag) end
					end
					t_sort(tags)
				elseif ge and ge.gemTags then
					for tag, on in pairs(ge.gemTags) do
						if on then t_insert(tags, tag) end
					end
					t_sort(tags)
				end

				t_insert(gemsOut, {
					gemIdx = gemIdx,
					gemId = g.gemId,
					skillId = skillId,
					name = gemName,
					enabled = g.enabled ~= false,
					level = gemLevel,
					quality = gemQuality,
					count = safeNum(g.count, 1),
					isSupport = isSupport,
					color = color,
					isBeta = beta,
					costMultiplier = meta.costMultiplier,
					reqLevel = meta.reqLevel,
					reqStr = meta.reqStr,
					reqDex = meta.reqDex,
					reqInt = meta.reqInt,
					tags = asArray(tags),
					description = meta.description,
					statLines = meta.statLines,
				})

				if isSupport then
					t_insert(supportsOut, {
						socketIdx = #supportsOut + 1,
						gemIdx = gemIdx,
						gemId = g.gemId,
						skillId = skillId,
						name = gemName,
						level = gemLevel,
						quality = gemQuality,
						enabled = g.enabled ~= false,
						color = color,
						isBeta = beta,
						costMultiplier = meta.costMultiplier,
						reqLevel = meta.reqLevel,
						reqStr = meta.reqStr,
						reqDex = meta.reqDex,
						reqInt = meta.reqInt,
						tags = asArray(tags),
						description = meta.description,
						statLines = meta.statLines,
					})
				elseif not activeGemOut then
					primaryMeta = meta
					activeGemInst = g
					activeGemCount = safeNum(g.count, 1)
					activeGemOut = {
						gemIdx = gemIdx,
						name = gemName,
						gemId = g.gemId,
						skillId = skillId,
						level = gemLevel,
						quality = gemQuality,
						color = color,
						isBeta = beta,
						fromItem = (g.fromItem == true) or (ge and ge.fromItem == true) or false,
						fromTree = (g.fromTree == true) or (ge and ge.fromTree == true) or false,
						spiritCost = getGrantedEffectSpiritCost(ge, gemLevel),
						costMultiplier = meta.costMultiplier,
						reqLevel = meta.reqLevel,
						reqStr = meta.reqStr,
						reqDex = meta.reqDex,
						reqInt = meta.reqInt,
						description = meta.description,
						statLines = meta.statLines,
						tags = asArray(tags),
					}
				end
			end

			local fallbackSpirit = activeGemOut and activeGemOut.spiritCost or 0
			local grpWs = (skillsTab.GetSocketGroupWeaponSet and skillsTab:GetSocketGroupWeaponSet(grp)) or activeWs
			local grpStats = skillStatsCache.groups[gIdx]
			if not grpStats then
				if gIdx == build.mainSocketGroup and calcsTab and calcsTab.mainOutput
					and (not calcsTab.mainEnv or calcsTab.mainEnv.weaponSet == grpWs) then
					local mainSkill = calcsTab.mainEnv and calcsTab.mainEnv.player and calcsTab.mainEnv.player.mainSkill
					grpStats = extractGroupSkillStats(calcsTab.mainOutput, mainSkill, fallbackSpirit)
				elseif grp.enabled ~= false and calcsTab and calcsTab.calcs then
					-- Maintain a separate fastEnv calculator per weapon set so WS1/WS2 never share requirementsItems state
					if not skillCalcFuncs[grpWs] then
						skillCalcFuncs[grpWs] = select(1, calcsTab.calcs.getMiscCalculator(build))
					end
					local calcFn = skillCalcFuncs[grpWs]
					if calcFn then
						local okOut, out = pcall(calcFn, { mainSocketGroup = gIdx, weaponSet = grpWs }, false, skillFastOpts)
						if okOut and out then
							local actSkill = grp.displaySkillList and grp.displaySkillList[grp.mainActiveSkill or 1]
							grpStats = extractGroupSkillStats(out, actSkill, fallbackSpirit)
						end
					end
				end
				if not grpStats then
					grpStats = {
						hitDps = 0, dotDps = 0, combinedDps = 0,
						poisonDps = 0, poisonSingleDps = 0, poisonMaxStackDps = 0,
						poisonDuration = 0, poisonStacksMax = 0, poisonChance = 0,
						bleedDps = 0, bleedDamage = 0, bleedDuration = 0, bleedChance = 0, bleedAggravateChance = 0,
						igniteDps = 0, igniteDuration = 0, igniteChance = 0, impaleDps = 0, cullingDps = 0,
						avgHit = 0, avgDamage = 0, speed = 0, hitSpeed = 0,
						critChance = 0, critMulti = 0, hitChance = 0,
						manaCost = 0, manaPerSec = 0, lifeCost = 0,
						spiritCost = fallbackSpirit,
						aoeRadius = 0, duration = 0, cooldown = 0, projectiles = 0, repeats = 1,
						isMinion = false,
					}
				end
				skillStatsCache.groups[gIdx] = grpStats
			end

			local isWeaponSkill = (grp.source == "Default Attack")
				or (grp.source ~= nil and grp.source:match("^Item:") ~= nil)
				or (grp.slot ~= nil)
			local isTreeSkill = (grp.source ~= nil and grp.source:match("^Tree:") ~= nil)
			local wsLabel = (skillsTab.GetSocketGroupWeaponSetLabel and skillsTab:GetSocketGroupWeaponSetLabel(grp)) or "Both"
			local weaponSetLocked = (skillsTab.IsSocketGroupWeaponSetLocked and skillsTab:IsSocketGroupWeaponSetLocked(grp)) == true

			local grpCount = 1
			if grp.source ~= nil then
				grpCount = safeNum(grp.groupCount, 1)
			else
				local selAct = grp.displaySkillList and grp.displaySkillList[grp.mainActiveSkill or 1]
				local selSrc = selAct and selAct.activeEffect and selAct.activeEffect.srcInstance
				if selSrc and selSrc.count then
					grpCount = safeNum(selSrc.count, 1)
				elseif activeGemCount then
					grpCount = activeGemCount
				end
			end

			local activeGd = activeGemInst and activeGemInst.gemData
			local activeGe = (activeGd and activeGd.grantedEffect) or (activeGemInst and activeGemInst.grantedEffect)
			local isSpirit = (safeNum(grpStats.spiritCost) > 0)
				or (fallbackSpirit > 0)
				or (activeGd and activeGd.tags and (activeGd.tags.persistent == true or activeGd.tags.meta == true))
				or (activeGe and activeGe.skillTypes and SkillType and SkillType.HasReservation and activeGe.skillTypes[SkillType.HasReservation] == true)
				or false

			t_insert(groupsOut, {
				index = gIdx,
				label = (grp.displayLabel and stripColor(grp.displayLabel)) or (grp.label ~= "" and grp.label) or (activeSkillsOut[1] and activeSkillsOut[1].name) or ("Skill Group " .. gIdx),
				enabled = grp.enabled ~= false,
				count = grpCount,
				slot = grp.slot,
				source = grp.source or nil,
				isWeaponSkill = isWeaponSkill,
				isTreeSkill = isTreeSkill,
				isSpirit = isSpirit,
				includeInFullDPS = grp.includeInFullDPS == true,
				set1 = grp.set1 ~= false,
				set2 = grp.set2 ~= false,
				weaponSetLabel = wsLabel,
				weaponSetLocked = weaponSetLocked,
				isMain = (gIdx == build.mainSocketGroup),
				mainActiveSkill = grp.mainActiveSkill or 1,
				activeGem = activeGemOut,
				supports = asArray(supportsOut),
				activeSkills = asArray(activeSkillsOut),
				gems = asArray(gemsOut),
				hitDps = grpStats.hitDps,
				dotDps = grpStats.dotDps,
				combinedDps = grpStats.combinedDps,
				poisonDps = grpStats.poisonDps,
				poisonSingleDps = grpStats.poisonSingleDps,
				poisonMaxStackDps = grpStats.poisonMaxStackDps,
				poisonDuration = grpStats.poisonDuration,
				poisonStacksMax = grpStats.poisonStacksMax,
				poisonChance = grpStats.poisonChance,
				bleedDps = grpStats.bleedDps,
				bleedDamage = grpStats.bleedDamage,
				bleedDuration = grpStats.bleedDuration,
				bleedChance = grpStats.bleedChance,
				bleedAggravateChance = grpStats.bleedAggravateChance,
				igniteDps = grpStats.igniteDps,
				igniteDuration = grpStats.igniteDuration,
				igniteChance = grpStats.igniteChance,
				impaleDps = grpStats.impaleDps,
				cullingDps = grpStats.cullingDps,
				avgHit = grpStats.avgHit,
				avgDamage = grpStats.avgDamage,
				speed = grpStats.speed,
				hitSpeed = grpStats.hitSpeed,
				critChance = grpStats.critChance,
				critMulti = grpStats.critMulti,
				hitChance = grpStats.hitChance,
				manaCost = grpStats.manaCost,
				manaPerSec = grpStats.manaPerSec,
				lifeCost = grpStats.lifeCost,
				spiritCost = grpStats.spiritCost,
				aoeRadius = grpStats.aoeRadius,
				duration = grpStats.duration,
				cooldown = grpStats.cooldown,
				projectiles = grpStats.projectiles,
				repeats = grpStats.repeats,
				costMultiplier = primaryMeta and primaryMeta.costMultiplier or nil,
				reqLevel = primaryMeta and primaryMeta.reqLevel or 1,
				reqStr = primaryMeta and primaryMeta.reqStr or 0,
				reqDex = primaryMeta and primaryMeta.reqDex or 0,
				reqInt = primaryMeta and primaryMeta.reqInt or 0,
				description = primaryMeta and primaryMeta.description or "",
				statLines = primaryMeta and primaryMeta.statLines or asArray({}),
				isMinion = grpStats.isMinion,
			})
		end
	end
	return {
		mainSocketGroup = build.mainSocketGroup or 1,
		groups = asArray(groupsOut),
	}
end

local BASE_SLOT_DEFS = {
	{ base = "Weapon 1", label = "Weapon 1", role = "offence", weapon = true },
	{ base = "Weapon 2", label = "Offhand / Quiver", role = "offence", weapon = true },
	{ base = "Helmet", label = "Helmet", role = "defence" },
	{ base = "Body Armour", label = "Body Armour", role = "defence" },
	{ base = "Gloves", label = "Gloves", role = "hybrid" },
	{ base = "Boots", label = "Boots", role = "defence" },
	{ base = "Amulet", label = "Amulet", role = "hybrid" },
	{ base = "Ring 1", label = "Ring 1", role = "hybrid" },
	{ base = "Ring 2", label = "Ring 2", role = "hybrid" },
	{ base = "Belt", label = "Belt", role = "defence" },
	{ base = "Flask 1", label = "Life Flask", role = "utility" },
	{ base = "Flask 2", label = "Mana Flask", role = "utility" },
	{ base = "Charm 1", label = "Charm 1", role = "utility" },
	{ base = "Charm 2", label = "Charm 2", role = "utility" },
	{ base = "Charm 3", label = "Charm 3", role = "utility" },
}

local function mapDisplayStatColor(statData)
	local s = tostring(statData.stat or statData.labelStat or "")
	if s == "Str" or s == "ReqStr" then return "str" end
	if s == "Dex" or s == "ReqDex" then return "dex" end
	if s == "Int" or s == "ReqInt" then return "int" end
	local c = statData.color
	if not c then return nil end
	if colorCodes then
		if c == colorCodes.LIFE then return "life"
		elseif c == colorCodes.MANA then return "mana"
		elseif c == colorCodes.ES then return "es"
		elseif c == colorCodes.SPIRIT then return "spirit"
		elseif c == colorCodes.EVASION then return "evasion"
		elseif c == colorCodes.FIRE then return "fire"
		elseif c == colorCodes.COLD then return "cold"
		elseif c == colorCodes.LIGHTNING then return "lightning"
		elseif c == colorCodes.CHAOS then return "chaos"
		elseif c == colorCodes.PHYS then return "phys"
		elseif c == colorCodes.CURRENCY then return "currency"
		elseif c == colorCodes.RAGE or c == colorCodes.WARNING or c == colorCodes.NEGATIVE or c == colorCodes.WARD then return "warn"
		end
	end
	return nil
end

local function inferDisplaySectionName(statKey)
	if not statKey then return "Other" end
	if statKey == "Str" or statKey == "ReqStr" or statKey == "Dex" or statKey == "ReqDex" or statKey == "Int" or statKey == "ReqInt" then
		return "Attributes"
	elseif statKey == "Devotion" or statKey == "Tribute" then
		return "Resources"
	elseif statKey == "TotalEHP" or statKey:match("MaximumHitTaken$") or statKey == "PvPTotalTakenHit" then
		return "EHP & Max Hits"
	elseif statKey == "MainHand" or statKey == "OffHand" then
		return "Accuracy"
	elseif statKey:match("Nightguard") then
		return "Nightguard"
	elseif statKey:match("^Spirit") then
		return "Spirit"
	elseif statKey:match("Life") then
		return "Life"
	elseif statKey:match("Mana") then
		return "Mana"
	elseif statKey:match("EnergyShield") or statKey:match("^ES") then
		return "Energy Shield"
	elseif statKey:match("Ward") or statKey == "sharedGuardAbsorb" then
		return "Ward & Guard"
	elseif statKey:match("^Rage") then
		return "Rage"
	elseif statKey:match("Degen") or statKey:match("Net.*Regen") then
		return "Net Recovery"
	elseif statKey:match("Evasion") or statKey:match("Evade") or statKey:match("Deflect") then
		return "Evasion & Deflection"
	elseif statKey:match("Armour") or statKey == "PhysicalDamageReduction" then
		return "Armour"
	elseif statKey:match("Block") or statKey:match("Dodge") or statKey:match("Suppression") then
		return "Block & Avoidance"
	elseif statKey:match("Resist") then
		return "Resistances"
	elseif statKey:match("MovementSpeed") then
		return "Movement"
	elseif statKey == "PresenceRadiusMetres" then
		return "Utility"
	elseif statKey == "FullDPS" or statKey == "FullDotDPS" or statKey == "SkillDPS" then
		return "Full DPS"
	else
		return "Offence"
	end
end

local function formatDisplayStatVal(statData, statVal)
	if type(statVal) ~= "number" then
		return tostring(statVal or "")
	end
	if statVal ~= statVal or statVal == math.huge or statVal == -math.huge then
		return "0"
	end
	local val = statVal * ((statData.pc or statData.mod) and 100 or 1) - (statData.mod and 100 or 0)
	local fmt = statData.fmt or "g"
	local ok, valStr = pcall(s_format, "%" .. fmt, val)
	if not ok then
		valStr = s_format("%.1f", val)
	end
	if formatNumSep then
		valStr = formatNumSep(valStr)
	end
	return valStr
end

local function evaluateDisplayStatList(statList, actor)
	local rows = {}
	if not statList or not actor or not actor.output then
		return asArray(rows)
	end
	local out = actor.output
	local skillFlags = actor.mainSkill and actor.mainSkill.activeEffect and actor.mainSkill.activeEffect.statSet and actor.mainSkill.activeEffect.statSet.skillFlags or {}
	local curSection = nil

	for _, statData in ipairs(statList) do
		if not statData.stat and not statData.label then
			curSection = nil
		else
			local flagOk = (not statData.flag or skillFlags[statData.flag]) and (not statData.notFlag or not skillFlags[statData.notFlag])
			if flagOk then
				if statData.stat then
					local statVal = out[statData.stat]
					if statVal and statData.childStat and type(statVal) == "table" then
						statVal = statVal[statData.childStat]
					end
					local condOk = false
					if statVal ~= nil then
						if statData.condFunc then
							local okC, resC = pcall(statData.condFunc, statVal, out)
							condOk = okC and resC and true or false
						else
							condOk = (type(statVal) == "number" and statVal ~= 0) or (type(statVal) == "table")
						end
					end
					if condOk then
						if statData.stat == "SkillDPS" and type(statVal) == "table" then
							local sorted = {}
							for _, sd in ipairs(statVal) do t_insert(sorted, sd) end
							t_sort(sorted, function(a, b) return (safeNum(a.dps) * safeNum(a.count, 1)) > (safeNum(b.dps) * safeNum(b.count, 1)) end)
							for _, sd in ipairs(sorted) do
								local cnt = safeNum(sd.count, 1)
								local lbl = (cnt ~= 1 and (s_format("%gx ", cnt)) or "") .. stripColor(sd.name or "Skill")
								if sd.trigger and sd.trigger ~= "" then
									lbl = lbl .. " (" .. stripColor(sd.trigger) .. ")"
								end
								if sd.skillPart and sd.skillPart ~= "" then
									lbl = lbl .. " [" .. stripColor(sd.skillPart) .. "]"
								end
								t_insert(rows, {
									section = "Full DPS",
									stat = "SkillDPS",
									label = lbl,
									valueText = formatDisplayStatVal({ fmt = ".1f" }, safeNum(sd.dps) * cnt),
									overCapText = nil,
									color = "currency",
									warnText = nil,
								})
							end
						elseif not statData.hideStat then
							local sectionName = curSection or inferDisplaySectionName(statData.stat)
							curSection = sectionName
							local valueText = formatDisplayStatVal(statData, statVal)
							if statData.suffix then
								local sufOk = true
								if statData.suffixCondFunc then
									local okS, rS = pcall(statData.suffixCondFunc, statVal, out)
									sufOk = okS and rS and true or false
								end
								if sufOk then
									local suf = statData.suffix
									if type(suf) == "function" then
										local okF, rF = pcall(suf, statVal, out)
										suf = okF and rF or nil
									end
									if suf and suf ~= "" then
										valueText = valueText .. " (" .. stripColor(tostring(suf)) .. ")"
									end
								end
							end
							local overCapText = nil
							if statData.overCapStat then
								local ocVal = out[statData.overCapStat]
								if type(ocVal) == "number" and ocVal > 0 then
									local ocOk = true
									if statData.overCapStatCondFunc then
										local okO, rO = pcall(statData.overCapStatCondFunc, ocVal, out)
										ocOk = okO and rO and true or false
									end
									if ocOk then
										overCapText = s_format("+%d%%", m_floor(ocVal + 0.5))
									end
								end
							end
							local warnText = nil
							if statData.warnFunc then
								local okW, rW = pcall(statData.warnFunc, statVal, out)
								if okW and type(rW) == "string" and rW ~= "" then
									warnText = stripColor(rW)
								end
							end
							local colorTok = mapDisplayStatColor(statData)
							if out[statData.stat .. "Warning"] or (warnText and statData.warnColor) or (type(statVal) == "number" and statVal < 0 and not statData.mod and not statData.chaosInoc) then
								colorTok = "warn"
							end
							t_insert(rows, {
								section = sectionName,
								stat = statData.childStat and (statData.stat .. "." .. statData.childStat) or statData.stat,
								label = stripColor(statData.label or statData.stat),
								valueText = valueText,
								overCapText = overCapText,
								color = colorTok,
								warnText = warnText,
							})
						end
					end
				elseif statData.label and statData.condFunc then
					local okC, resC = pcall(statData.condFunc, out)
					if okC and resC then
						local sectionName = curSection or inferDisplaySectionName(statData.labelStat or statData.label)
						curSection = sectionName
						local valStr = statData.val or ""
						if statData.labelStat and out[statData.labelStat] ~= nil then
							valStr = tostring(out[statData.labelStat]) .. "% (" .. valStr .. ")"
						end
						t_insert(rows, {
							section = sectionName,
							stat = statData.labelStat or statData.label,
							label = stripColor(statData.label),
							valueText = stripColor(valStr),
							overCapText = nil,
							color = mapDisplayStatColor(statData),
							warnText = nil,
						})
					end
				end
			end
		end
	end
	return asArray(rows)
end

local function buildCompareLines(baseOut, newOut, actor)
	local lines = {}
	if not baseOut or not newOut or not build then
		return asArray(lines)
	end
	local MAX_LINES = 80
	local seenStat = {}
	local function evalList(statList, bOut, nOut, targetActor, prefix)
		if not statList or not bOut or not nOut then return end
		local skillFlags = targetActor and targetActor.mainSkill and targetActor.mainSkill.activeEffect
			and targetActor.mainSkill.activeEffect.statSet and targetActor.mainSkill.activeEffect.statSet.skillFlags or {}
		for _, statData in ipairs(statList) do
			if #lines >= MAX_LINES then return end
			if statData.stat and not statData.childStat and statData.stat ~= "SkillDPS" and not statData.stat:match("^Spec:") then
				local flagOk = (not statData.flag or skillFlags[statData.flag]) and (not statData.notFlag or not skillFlags[statData.notFlag])
				if flagOk then
					local v1 = nOut[statData.stat]
					local v2 = bOut[statData.stat]
					if type(v1) == "number" or type(v2) == "number" then
						v1 = safeNum(v1, 0)
						v2 = safeNum(v2, 0)
						local diff = v1 - v2
						if statData.stat == "FullDPS" and not nOut[statData.stat] then
							diff = 0
						end
						if statData.onlyIfRatioDiffersFrom and m_abs(diff) > 0.001 then
							local r1 = safeNum(nOut[statData.onlyIfRatioDiffersFrom], 0)
							local r2 = safeNum(bOut[statData.onlyIfRatioDiffersFrom], 0)
							if v2 ~= 0 and r2 ~= 0 and m_abs((v1 / v2) - (r1 / r2)) < 0.0005 then
								diff = 0
							end
						end
						-- Deduplicate Net*Regen when identical to *RegenRecovery already emitted
						if (statData.stat == "NetLifeRegen" and seenStat["LifeRegenRecovery"] and m_abs(diff - seenStat["LifeRegenRecovery"]) < 0.05)
							or (statData.stat == "NetManaRegen" and seenStat["ManaRegenRecovery"] and m_abs(diff - seenStat["ManaRegenRecovery"]) < 0.05)
							or (statData.stat == "NetEnergyShieldRegen" and seenStat["EnergyShieldRegenRecovery"] and m_abs(diff - seenStat["EnergyShieldRegenRecovery"]) < 0.05)
							or (statData.stat == "TotalNetRegen" and (seenStat["LifeRegenRecovery"] or seenStat["ManaRegenRecovery"] or seenStat["EnergyShieldRegenRecovery"])) then
							diff = 0
						end
						if m_abs(diff) > 0.001 then
							local condOk = true
							if statData.condFunc then
								local ok1, c1 = pcall(statData.condFunc, v1, nOut)
								local ok2, c2 = pcall(statData.condFunc, v2, bOut)
								condOk = (ok1 and c1) or (ok2 and c2)
							end
							if condOk then
								local scaledDiff = diff * ((statData.pc or statData.mod) and 100 or 1)
								local rawFmt = (statData.fmt or ".1f"):gsub("^%+", "")
								local okF, valStr = pcall(s_format, "%+" .. rawFmt, scaledDiff)
								if not okF then
									valStr = s_format("%+.1f", scaledDiff)
								end
								-- Skip values that round to zero (e.g. "+0", "-0", "+0.0%", "-0.00s")
								local numOnly = valStr:gsub("[^0-9.]", "")
								if tonumber(numOnly) and tonumber(numOnly) > 0 then
									if formatNumSep then
										valStr = formatNumSep(valStr)
									end
									local pct = nil
									local pctStr = ""
									if statData.compPercent and v2 ~= 0 then
										pct = (diff / m_abs(v2)) * 100
										if m_abs(pct) >= 0.05 then
											pctStr = s_format(" (%+.1f%%)", pct)
										end
									end
									local lbl = (prefix or "") .. stripColor(statData.label or statData.stat)
									local dedupKey = (prefix or "") .. statData.stat
									if not seenStat[dedupKey] then
										seenStat[dedupKey] = diff
										local isBetter = (statData.lowerIsBetter and diff < 0) or (not statData.lowerIsBetter and diff > 0)
										t_insert(lines, {
											stat = statData.stat,
											label = lbl,
											text = valStr .. " " .. lbl .. pctStr,
											pct = pct,
											isBetter = isBetter,
											isWorse = not isBetter,
										})
									end
								end
							end
						end
					end
				end
			end
		end
	end

	local mainEnv = build.calcsTab and build.calcsTab.mainEnv
	if mainEnv and mainEnv.minion and baseOut.Minion and newOut.Minion then
		evalList(build.minionDisplayStats, baseOut.Minion, newOut.Minion, mainEnv.minion, "Minion ")
	end
	evalList(build.displayStats, baseOut, newOut, actor or (mainEnv and mainEnv.player), nil)
	-- Ensure Bleed Total Damage per Bleed & Bleed Chance/Duration appear on Bleed builds even on attack skills (notAverage)
	if (safeNum(baseOut.BleedDPS) > 0 or safeNum(newOut.BleedDPS) > 0) and #lines < MAX_LINES then
		local function emitExtraBleed(statKey, label, fmt, isPctComp)
			if seenStat[statKey] or #lines >= MAX_LINES then return end
			local v1 = safeNum(newOut[statKey], 0)
			local v2 = safeNum(baseOut[statKey], 0)
			local diff = v1 - v2
			if m_abs(diff) <= 0.005 then return end
			local okF, valStr = pcall(s_format, "%+" .. fmt, diff)
			if not okF then valStr = s_format("%+.1f", diff) end
			local numOnly = valStr:gsub("[^0-9.]", "")
			if not (tonumber(numOnly) and tonumber(numOnly) > 0) then return end
			if formatNumSep then valStr = formatNumSep(valStr) end
			local pct, pctStr = nil, ""
			if isPctComp and v2 ~= 0 then
				pct = (diff / m_abs(v2)) * 100
				if m_abs(pct) >= 0.05 then pctStr = s_format(" (%+.1f%%)", pct) end
			end
			seenStat[statKey] = diff
			t_insert(lines, {
				stat = statKey,
				label = label,
				text = valStr .. " " .. label .. pctStr,
				pct = pct,
				isBetter = diff > 0,
				isWorse = diff < 0,
			})
		end
		emitExtraBleed("BleedDPS", "Bleed DPS", ".1f", true)
		emitExtraBleed("BleedDamage", "Total Damage per Bleed", ".1f", true)
		emitExtraBleed("BleedChancePerHit", "Bleed Chance", ".1f%%", false)
		emitExtraBleed("BleedDuration", "Bleed Duration", ".2fs", true)
		emitExtraBleed("BleedAggravateChance", "Bleed Aggravate Chance", ".1f%%", false)
	end
	-- Always guarantee Life / Mana / ES Regen deltas appear cleanly in compareLines
	local function emitExtraRegen(statKey, fallbackKey, label)
		if seenStat[statKey] or #lines >= MAX_LINES then return end
		local v1 = safeNum(newOut[statKey] ~= nil and newOut[statKey] or (fallbackKey and newOut[fallbackKey]), 0)
		local v2 = safeNum(baseOut[statKey] ~= nil and baseOut[statKey] or (fallbackKey and baseOut[fallbackKey]), 0)
		local diff = v1 - v2
		if m_abs(diff) < 0.05 then return end
		local valStr = s_format("%+.1f/s", diff)
		local pct, pctStr = nil, ""
		if v2 ~= 0 then
			pct = (diff / m_abs(v2)) * 100
			if m_abs(pct) >= 0.05 then pctStr = s_format(" (%+.1f%%)", pct) end
		end
		seenStat[statKey] = diff
		t_insert(lines, {
			stat = statKey,
			label = label,
			text = valStr .. " " .. label .. pctStr,
			pct = pct,
			isBetter = diff > 0,
			isWorse = diff < 0,
		})
	end
	emitExtraRegen("LifeRegenRecovery", "LifeRegen", "Life Regen")
	emitExtraRegen("ManaRegenRecovery", nil, "Mana Regen")
	emitExtraRegen("EnergyShieldRegenRecovery", nil, "Energy Shield Regen")
	-- Emit AoE Radius delta cleanly when Area of Effect changes
	if not seenStat["AreaOfEffectRadiusMetres"] and #lines < MAX_LINES then
		local r1 = safeNum(newOut.AreaOfEffectRadiusMetres, 0)
		local r2 = safeNum(baseOut.AreaOfEffectRadiusMetres, 0)
		local dr = r1 - r2
		if m_abs(dr) >= 0.05 then
			local pct = r2 > 0 and ((dr / r2) * 100) or nil
			local pctStr = (pct and m_abs(pct) >= 0.05) and s_format(" (%+.1f%%)", pct) or ""
			t_insert(lines, {
				stat = "AreaOfEffectRadiusMetres",
				label = "AoE Radius",
				text = s_format("%+.1fm AoE Radius%s", dr, pctStr),
				pct = pct,
				isBetter = dr > 0,
				isWorse = dr < 0,
			})
		end
	end
	return asArray(lines)
end

local function serializeTreeSummary()
	local spec = build and build.spec
	local itemsTab = build and build.itemsTab
	local allocIds = {}
	local jewelsOut = {}
	local attrNodesOut = {}
	if spec and spec.allocNodes then
		for id in pairs(spec.allocNodes) do
			t_insert(allocIds, id)
		end
		t_sort(allocIds)
		for _, nid in ipairs(allocIds) do
			local node = spec.nodes and spec.nodes[nid]
			if node then
				if node.isAttribute or (node.options and next(node.options) ~= nil) then
					attrNodesOut[tostring(nid)] = {
						dn = node.dn or node.name or "",
						icon = node.icon or nil,
						sd = asArray(node.sd or {}),
					}
				end
				if node.type == "Socket" or node.containJewelSocket then
					local sockSlot = itemsTab and itemsTab.sockets and itemsTab.sockets[nid]
					local itemId = (sockSlot and sockSlot.selItemId and sockSlot.selItemId > 0) and sockSlot.selItemId
						or (spec.jewels and spec.jewels[nid]) or 0
					local it = (itemId and itemId > 0 and itemsTab and itemsTab.items) and itemsTab.items[itemId] or nil
					if it then
						local mods = {}
						for _, list in ipairs({ it.enchantModLines, it.implicitModLines, it.explicitModLines }) do
							if type(list) == "table" then
								for _, ml in ipairs(list) do
									if ml and not ml.disabled and ml.line and ml.line ~= "" then
										if not it.CheckModLineVariant or it:CheckModLineVariant(ml) then
											local valScalar = ml.displayValueScalar and (ml.valueScalar or 1) * ml.displayValueScalar or ml.valueScalar
											local rolled = stripColor(itemLib.applyRange(ml.line, ml.range or 0.5, valScalar, ml.corruptedRange))
											if rolled ~= "" then
												t_insert(mods, rolled)
											end
										end
									end
								end
							end
						end
						jewelsOut[tostring(nid)] = {
							itemId = itemId,
							name = it.name or "",
							title = it.title or it.name or "",
							rarity = it.rarity or "RARE",
							baseName = it.baseName or "",
							mods = asArray(mods),
						}
					end
				end
			end
		end
	end
	local pointsUsed, ascPointsUsed = 0, 0
	if spec and spec.CountAllocNodes then
		pointsUsed, ascPointsUsed = spec:CountAllocNodes()
	end
	return {
		treeVersion = (spec and spec.treeVersion) or "1_0",
		classId = (spec and spec.curClassId) or 0,
		className = (spec and spec.curClassName) or "",
		ascendClassId = (spec and spec.curAscendClassId) or 0,
		ascendClassName = (spec and spec.curAscendClassName) or "None",
		pointsUsed = pointsUsed or 0,
		ascPointsUsed = ascPointsUsed or 0,
		allocIds = asArray(allocIds),
		jewels = asObject(jewelsOut),
		attrNodes = asObject(attrNodesOut),
	}
end

local function buildFullState()
	local itemsTab = build.itemsTab
	local out = build.calcsTab and build.calcsTab.mainOutput or {}
	local mainEnv = build.calcsTab and build.calcsTab.mainEnv
	local mainSkill = mainEnv and mainEnv.player and mainEnv.player.mainSkill
	local skillName = (mainSkill and mainSkill.activeEffect and mainSkill.activeEffect.grantedEffect and mainSkill.activeEffect.grantedEffect.name) or "None"
	local statSetLabel = mainSkill and mainSkill.activeEffect and mainSkill.activeEffect.statSet and mainSkill.activeEffect.statSet.label
	local partName = (statSetLabel and statSetLabel ~= skillName and statSetLabel) or (mainSkill and mainSkill.skillPartName) or nil
	local m = extractMetrics(out)
	local effDps, isMinion = m.combinedDps, m.isMinion
	local offOut = (isMinion and out.Minion) or out
	local displayRows = evaluateDisplayStatList(build.displayStats, mainEnv and mainEnv.player)
	local minionRows = (mainEnv and mainEnv.minion) and evaluateDisplayStatList(build.minionDisplayStats, mainEnv.minion) or asArray({})

	local ws = (itemsTab and itemsTab.activeItemSet and itemsTab.activeItemSet.weaponSet) or 1
	local wsCount = (itemsTab and itemsTab.GetWeaponSetCount and itemsTab:GetWeaponSetCount()) or 2

	local slotMap = buildSlotMap()
	local slotOrder = {}
	local slotsOut = asObject({})

	for _, def in ipairs(BASE_SLOT_DEFS) do
		local actualSlotName = def.weapon and weaponSetSlotName(def.base, ws) or def.base
		local slotObj = itemsTab and itemsTab.slots and itemsTab.slots[actualSlotName]
		if slotObj then
			local itemId = slotObj.selItemId or 0
			local item = itemId > 0 and itemsTab.items[itemId] or nil
			t_insert(slotOrder, actualSlotName)
			slotsOut[actualSlotName] = {
				slotName = actualSlotName,
				baseSlot = def.base,
				label = def.label,
				role = def.role,
				active = slotObj.active == true,
				itemId = itemId > 0 and itemId or nil,
				item = item and serializeItem(item, slotMap) or nil,
			}
		end
	end

	-- Also include alternate weapon set slots in `slots` map for quick inspection
	if itemsTab and itemsTab.slots then
		for setIdx = 1, wsCount do
			if setIdx ~= ws then
				for _, bName in ipairs({ "Weapon 1", "Weapon 2" }) do
					local sName = weaponSetSlotName(bName, setIdx)
					local slotObj = itemsTab.slots[sName]
					if slotObj and not slotsOut[sName] then
						local itemId = slotObj.selItemId or 0
						local item = itemId > 0 and itemsTab.items[itemId] or nil
						slotsOut[sName] = {
							slotName = sName,
							baseSlot = bName,
							label = bName .. " (Set " .. setIdx .. ")",
							role = "offence",
							weaponSet = setIdx,
							itemId = itemId > 0 and itemId or nil,
							item = item and serializeItem(item, slotMap) or nil,
						}
					end
				end
			end
		end
	end

	-- Stash (all items in build)
	local stashOut = {}
	local seenStash = {}
	if itemsTab and itemsTab.itemOrderList then
		for _, id in ipairs(itemsTab.itemOrderList) do
			local it = itemsTab.items[id]
			if it then
				seenStash[id] = true
				t_insert(stashOut, serializeItem(it, slotMap))
			end
		end
	end
	if itemsTab and itemsTab.items then
		for id, it in pairs(itemsTab.items) do
			if not seenStash[id] and it then
				t_insert(stashOut, serializeItem(it, slotMap))
			end
		end
	end

	local canUndo, canRedo = getUndoRedoFlags()
	return {
		buildName = currentBuildName,
		outputRevision = studioGlobalRev,
		canUndo = canUndo,
		canRedo = canRedo,
		character = {
			className = (build.spec and build.spec.curClassName) or "",
			ascendClassName = (build.spec and build.spec.curAscendClassName) or "None",
			level = safeNum(build.characterLevel, 1),
			weaponSet = ws,
			weaponSetCount = wsCount,
			mainSocketGroup = build.mainSocketGroup or 1,
			mainSkillName = skillName,
			mainSkillPartName = partName,
			archetype = detectBuildArchetype(out, mainSkill),
		},
		stats = {
			combinedDps = effDps,
			isMinionDps = isMinion,
			minionDps = isMinion and effDps or safeNum(out.Minion and (out.Minion.CombinedDPS or out.Minion.TotalDPS)),
			hitDps = m.hitDps,
			dotDps = m.dotDps,
			totalDps = safeNum(offOut.TotalDPS),
			totalDotDps = safeNum(offOut.TotalDotDPS),
			fullDps = safeNum(out.FullDPS),
			averageDamage = safeNum(offOut.AverageDamage),
			avgHit = safeNum(offOut.AverageHit) > 0 and safeNum(offOut.AverageHit) or safeNum(offOut.AverageDamage),
			repeats = safeNum(offOut.TotalHitsPerUse or offOut.Repeats, 1),
			extraRepeats = safeNum(offOut.ExtraRepeats, 0),
			aftershockChance = safeNum(offOut.AftershockChance),
			presenceRadius = safeNum(out.PresenceRadiusMetres, 4),
			enemyDistance = safeNum((build.configTab and build.configTab.input and build.configTab.input.enemyDistance) or (build.configTab and build.configTab.placeholder and build.configTab.placeholder.enemyDistance) or 20, 20),
			enemyInPresence = (mainEnv and mainEnv.player and mainEnv.player.modDB and mainEnv.player.modDB:GetCondition("EnemyInPresence")) == true,
			enemyIsBoss = (build.configTab and build.configTab.input and build.configTab.input.enemyIsBoss) or "None",
			speed = safeNum(offOut.Speed),
			hitSpeed = safeNum(offOut.HitSpeed),
			critChance = safeNum(offOut.CritChance),
			critMultiplier = safeNum(offOut.CritMultiplier),
			critMulti = safeNum(offOut.CritMultiplier),
			hitChance = safeNum(offOut.HitChance),
			manaCost = safeNum(out.ManaCost),
			manaPerSec = safeNum(out.ManaPerSecondCost),
			aoeRadius = safeNum(offOut.AreaOfEffectRadiusMetres),
			aoe = computeAoeMetrics(offOut, m.hitDps, m.dotDps, m.avgDamage, m.bleedDamage, mainSkill),
			duration = safeNum(offOut.Duration),
			cooldown = safeNum(offOut.Cooldown),
			projectiles = safeNum(offOut.ProjectileCount),
			poisonDps = safeNum(offOut.TotalPoisonDPS or offOut.PoisonDPS),
			poisonMaxStackDps = safeNum(offOut.PoisonMaxStackDPS),
			poisonSingleDps = safeNum(offOut.PoisonSingleDPS),
			poisonStacksMax = safeNum(offOut.PoisonStacksMax),
			poisonDuration = safeNum(offOut.PoisonDuration),
			poisonStackPotential = safeNum(offOut.PoisonStackPotentialPercent),
			poisonChance = safeNum(offOut.PoisonChancePerHit or offOut.PoisonChance),
			bleedDps = safeNum(offOut.TotalBleedDPS or offOut.BleedDPS),
			bleedDamage = safeNum(offOut.BleedDamage),
			bleedDuration = safeNum(offOut.BleedDuration),
			bleedChance = safeNum(offOut.BleedChancePerHit or offOut.BleedChance),
			bleedStacksMax = safeNum(offOut.BleedStacksMax),
			bleedAggravateChance = safeNum(offOut.BleedAggravateChance),
			bleedAggravated = (build.configTab and build.configTab.input and (build.configTab.input.conditionBleedAggravated == true or build.configTab.input.conditionEnemyMoving == true)) == true,
			igniteDps = safeNum(offOut.TotalIgniteDPS or offOut.IgniteDPS),
			igniteDuration = safeNum(offOut.IgniteDuration),
			igniteChance = safeNum(offOut.IgniteChancePerHit or offOut.IgniteChance),
			impaleDps = safeNum(offOut.ImpaleDPS),
			impaleStoredDamage = safeNum(offOut.ImpaleStoredDamage),
			cullingDps = safeNum(offOut.CullingDPS),
			ehp = safeNum(out.TotalEHP),
			life = safeNum(out.Life),
			lifeIncPct = safeNum(out["Spec:LifeInc"]),
			lifeRegen = safeNum(out.LifeRegenRecovery ~= nil and out.LifeRegenRecovery or out.LifeRegen),
			lifeLeechRate = safeNum(out.LifeLeechGainRate),
			mana = safeNum(out.Mana),
			manaRegen = safeNum(out.ManaRegenRecovery),
			manaLeechRate = safeNum(out.ManaLeechGainRate),
			es = safeNum(out.EnergyShield),
			energyShield = safeNum(out.EnergyShield),
			esIncPct = safeNum(out["Spec:EnergyShieldInc"]),
			esRegen = safeNum(out.EnergyShieldRegenRecovery),
			esRecharge = safeNum(out.EnergyShieldRecharge),
			esRechargeDelay = safeNum(out.EnergyShieldRechargeDelay),
			ward = safeNum(out.Ward),
			spirit = safeNum(out.Spirit),
			spiritUnreserved = safeNum(out.SpiritUnreserved),
			armour = safeNum(out.Armour),
			armourIncPct = safeNum(out["Spec:ArmourInc"]),
			physDr = safeNum(out.PhysicalDamageReduction),
			physDR = safeNum(out.PhysicalDamageReduction),
			evasion = safeNum(out.Evasion),
			evasionIncPct = safeNum(out["Spec:EvasionInc"]),
			evadeChance = safeNum(out.EvadeChance),
			deflectionRating = safeNum(out.DeflectionRating),
			deflectChance = safeNum(out.DeflectChance),
			blockChance = safeNum(out.EffectiveBlockChance or out.BlockChance),
			spellBlockChance = safeNum(out.EffectiveSpellBlockChance or out.SpellBlockChance),
			spellSuppressionChance = safeNum(out.EffectiveSpellSuppressionChance),
			physMaxHit = safeNum(out.PhysicalMaximumHitTaken),
			fireMaxHit = safeNum(out.FireMaximumHitTaken),
			coldMaxHit = safeNum(out.ColdMaximumHitTaken),
			lightMaxHit = safeNum(out.LightningMaximumHitTaken),
			chaosMaxHit = safeNum(out.ChaosMaximumHitTaken),
			movementSpeed = (safeNum(out.EffectiveMovementSpeedMod, 1) - 1) * 100,
			skillMoveSpeed = (safeNum(out.MovementSpeedWhileUsingSkill, 1) - 1) * 100,
			fireRes = safeNum(out.FireResist),
			coldRes = safeNum(out.ColdResist),
			lightRes = safeNum(out.LightningResist),
			lightningRes = safeNum(out.LightningResist),
			chaosRes = safeNum(out.ChaosResist),
			fireResOverCap = safeNum(out.FireResistOverCap),
			coldResOverCap = safeNum(out.ColdResistOverCap),
			lightningResOverCap = safeNum(out.LightningResistOverCap),
			chaosResOverCap = safeNum(out.ChaosResistOverCap),
			str = safeNum(out.Str),
			dex = safeNum(out.Dex),
			int = safeNum(out.Int),
			reqStr = safeNum(out.ReqStr),
			reqDex = safeNum(out.ReqDex),
			reqInt = safeNum(out.ReqInt),
			displayRows = displayRows,
			minionRows = minionRows,
		},
		alerts = buildAlerts(out),
		slotOrder = asArray(slotOrder),
		slots = slotsOut,
		stash = asArray(stashOut),
		skills = serializeSkills(),
		tree = serializeTreeSummary(),
	}
end

-- =========================================================================
-- 6. BUILD FILE MANAGEMENT
-- =========================================================================

local WIN_RESERVED_NAMES = {
	CON = true, PRN = true, AUX = true, NUL = true,
	COM1 = true, COM2 = true, COM3 = true, COM4 = true, COM5 = true, COM6 = true, COM7 = true, COM8 = true, COM9 = true,
	LPT1 = true, LPT2 = true, LPT3 = true, LPT4 = true, LPT5 = true, LPT6 = true, LPT7 = true, LPT8 = true, LPT9 = true,
}

local function sanitizeBuildName(name)
	if type(name) ~= "string" then return nil end
	if name:find("[%z%c/\\]") or name:find("%.%.", 1, true) then
		return nil
	end
	local clean = name:match("^%s*(.-)%s*$") or ""
	clean = clean:gsub("%.[Xx][Mm][Ll]$", "")
	clean = clean:gsub('[:*?"<>|]', "")
	clean = clean:match("^%s*(.-)%s*$") or ""
	clean = clean:gsub("^%.+", ""):gsub("%.+$", "")
	clean = clean:match("^%s*(.-)%s*$") or ""
	if clean == "" then return nil end
	if #clean > 100 then
		clean = clean:sub(1, 100):gsub("[%s%.]+$", "")
		if clean == "" then return nil end
	end
	local upperBase = (clean:match("^([^%.]+)") or clean):upper()
	if WIN_RESERVED_NAMES[upperBase] then
		return nil
	end
	return clean
end

local function writeFileAtomic(path, content)
	local tmpPath = path .. ".tmp"
	local f, err = io.open(tmpPath, "wb")
	if not f then
		error("Could not write '" .. tmpPath .. "': " .. tostring(err))
	end
	local okWrite, writeErr = f:write(content)
	local okClose, closeErr = f:close()
	if not okWrite or not okClose then
		pcall(os.remove, tmpPath)
		error("Failed writing '" .. tmpPath .. "': " .. tostring(writeErr or closeErr))
	end
	local okRen, renErr = os.rename(tmpPath, path)
	if not okRen then
		pcall(os.remove, tmpPath)
		error("Could not commit '" .. path .. "': " .. tostring(renErr))
	end
end

local function listBuildFiles()
	local builds = {}
	local isWin = package.config:sub(1, 1) == "\\"
	local cmd = isWin and 'dir /b "Builds" 2>nul' or 'ls -1 "Builds" 2>/dev/null'
	local p = io.popen(cmd)
	if p then
		for line in p:lines() do
			line = line:gsub("\r$", "")
			if line:match("%.xml$") then
				t_insert(builds, (line:gsub("%.xml$", "")))
			end
		end
		p:close()
	end
	t_sort(builds, function(a, b) return a:lower() < b:lower() end)
	return builds
end

local function loadBuildByName(name)
	local clean = sanitizeBuildName(name)
	if not clean then
		error("Invalid build name")
	end
	local path = "Builds/" .. clean .. ".xml"
	local f, err = io.open(path, "r")
	if not f then
		error("Could not open build file '" .. path .. "': " .. tostring(err))
	end
	local xmlText = f:read("*a")
	f:close()
	if GlobalCache and GlobalCache.cachedData then
		wipeGlobalCache()
	end
	-- Avoid running unused Lua PlannerTab/SkillSlotsTab OnFrame draws during headless XML load (~2.3s saved!)
	local headlessXml = xmlText:gsub('viewMode="PLANNER"', 'viewMode="ITEMS"'):gsub('viewMode="SKILL_SLOTS"', 'viewMode="ITEMS"')
	loadBuildFromXML(headlessXml, clean)
	build.viewMode = "ITEMS"
	build.dbFileName = path
	build.buildName = clean
	currentBuildName = clean
	catalogScoreCache = { rev = -1, entries = {} }
	runesScoreCache = { rev = -1, entries = {} }
	skillStatsCache = { rev = -1, ws = -1, groups = {} }
	studioItemCalcCache = { rev = -1, byWs = {} }
	studioTreeCalcCache = { rev = -1, byWs = {} }
	stashScoreCache = { rev = -1, ws = -1, entries = {} }
	statWeightsCache = { rev = -1, ws = -1, data = nil }
	studioConditionOverrides = {}
	resetStudioCondUndoStacks()
	studioUndoLog = {}
	studioRedoLog = {}
	rebuildBuild()
	for _, k in ipairs({ "itemsTab", "spec", "skillsTab", "configTab" }) do
		local tab = getUndoTargetTab(k)
		if tab and tab.ResetUndo then
			pcall(tab.ResetUndo, tab)
		end
	end
	return buildFullState()
end

-- =========================================================================
-- 7. CATALOG RESOLUTION & SEARCH
-- =========================================================================

local function resolveCatalogItem(source, key)
	local src = (source or ""):upper()
	if src == "CRAFTED" then
		local baseSlot, idxStr = tostring(key or ""):match("^(.-)::(%d+)$")
		local tplList = baseSlot and CRAFTED_RARE_TEMPLATES[baseSlot]
		local tpl = tplList and tplList[tonumber(idxStr)]
		if not tpl then error("Crafted template not found: " .. tostring(key)) end
		local it = makeCraftedRare(tpl, baseSlot .. "::" .. idxStr)
		if not it then error("Failed to construct crafted item: " .. tostring(key)) end
		return new("Item"):Item(it:BuildRaw())
	elseif src == "UNIQUE" or src == "UNIQUES" then
		local db = main.uniqueDB
		local srcItem = db and db.list and db.list[key]
		if not srcItem and db and db.list then
			for _, it in pairs(db.list) do
				if it.title == key or it.name == key then
					srcItem = it
					break
				end
			end
		end
		if not srcItem then error("Unique item not found: " .. tostring(key)) end
		local clone = new("Item"):Item(srcItem:BuildRaw())
		clone.source = srcItem.source
		clone.isBeta = srcItem.isBeta
		return clone
	elseif src == "RARE" or src == "RARES" then
		local db = main.rareDB
		local srcItem = db and db.list and db.list[key]
		if not srcItem and db and db.list then
			for _, it in pairs(db.list) do
				if it.title == key or it.name == key then
					srcItem = it
					break
				end
			end
		end
		if not srcItem then error("Rare template not found: " .. tostring(key)) end
		return new("Item"):Item(srcItem:BuildRaw())
	elseif src == "BASE" or src == "BASES" then
		local baseList = data.itemBasesByName and data.itemBasesByName[key]
		local baseDef = baseList and baseList[1]
		if not baseDef then error("Base item not found: " .. tostring(key)) end
		local it = makeBaseItem(key, baseDef)
		if not it then error("Failed to construct base item: " .. tostring(key)) end
		return new("Item"):Item(it:BuildRaw())
	elseif src == "STASH" or src == "BUILD" then
		local it = build.itemsTab.items[tonumber(key)]
		if not it then error("Stash item not found: " .. tostring(key)) end
		return new("Item"):Item(it:BuildRaw())
	else
		error("Unknown catalog source: " .. tostring(source))
	end
end

local function buildSearchBlob(item, typeLabel, setLabel, colShort)
	local parts = {
		item.title or "",
		item.name or "",
		item.baseName or "",
		item.rarity or "",
		item.type or "",
		typeLabel or "",
		setLabel or "",
		colShort or "",
	}
	for _, list in ipairs({ item.implicitModLines, item.explicitModLines, item.enchantModLines, item.runeModLines }) do
		for _, ml in ipairs(list or {}) do
			if ml.line then t_insert(parts, stripColor(ml.line)) end
		end
	end
	return table.concat(parts, " "):lower()
end

-- =========================================================================
-- 8. ITEM MUTATION HELPER
-- =========================================================================

local function cloneExistingItem(itemId)
	local itemsTab = build.itemsTab
	local orig = itemsTab.items[tonumber(itemId)]
	if not orig then
		error("Item not found: " .. tostring(itemId))
	end
	local clone = new("Item"):Item(orig:BuildRaw())
	clone.id = orig.id
	clone.source = orig.source
	clone.isBeta = orig.isBeta
	clone:BuildModList()
	return clone, orig
end

local function commitMutatedItem(item, beforeSnap)
	local itemsTab = build.itemsTab
	itemsTab:AddItem(item, true)
	itemsTab:PopulateSlots()
	recordUndo("itemsTab")
	rebuildBuild()
	local delta = computeDeltaFromOutputs(beforeSnap, build.calcsTab.mainOutput)
	local slotMap = buildSlotMap()
	return {
		state = buildFullState(),
		delta = delta,
		item = serializeItem(itemsTab.items[item.id], slotMap),
	}
end

-- =========================================================================
-- 9. RPC METHOD HANDLERS
-- =========================================================================

local methods = {}

function methods.list_builds()
	return {
		builds = asArray(listBuildFiles()),
		currentBuild = currentBuildName,
	}
end

function methods.load_build(params)
	return loadBuildByName(params.name)
end

function methods.save_build(params)
	local clean
	if params.name ~= nil and tostring(params.name) ~= "" then
		clean = sanitizeBuildName(params.name)
		if not clean then
			error("Invalid build name")
		end
	else
		clean = sanitizeBuildName(currentBuildName) or "Unnamed"
	end
	local path = "Builds/" .. clean .. ".xml"
	if build.calcsTab then
		build.calcsTab.mainOutput = build.calcsTab.mainOutput or {}
		build.calcsTab.mainOutput.SkillDPS = build.calcsTab.mainOutput.SkillDPS or {}
		build.calcsTab.calcsOutput = build.calcsTab.calcsOutput or build.calcsTab.mainOutput
	end
	local xmlText = build:SaveDB(path)
	if not xmlText then
		error("Failed to serialize build XML")
	end
	writeFileAtomic(path, xmlText)
	build.dbFileName = path
	build.buildName = clean
	currentBuildName = clean
	build:ResetModFlags()
	return { saved = true, name = clean, path = path }
end

function methods.get_state()
	return buildFullState()
end

function methods.get_valid_runes(params)
	local itemsTab = build.itemsTab
	local itemId = tonumber(params.itemId)
	local item = itemsTab.items[itemId]
	if not item then
		error("Item not found: " .. tostring(params.itemId))
	end
	local validRunes = itemsTab:GetValidRunesForItem(item)
	local slotMap = buildSlotMap()
	local scoreSlot = params.scoreForSlot
	if (not scoreSlot or scoreSlot == "") and params.scoreLive ~= false then
		scoreSlot = slotMap[itemId]
	end
	local calcFunc, baseOut, baseMetrics, arch
	local scoreClone, targetSocketIdx
	local rev = build.outputRevision or 0
	local wsCur = getActiveWeaponSet()
	if runesScoreCache.rev ~= rev or runesScoreCache.ws ~= wsCur then
		runesScoreCache = { rev = rev, ws = wsCur, entries = {} }
	end

	local targetWs = wsCur
	if scoreSlot and scoreSlot ~= "" and itemsTab.slots[scoreSlot] then
		targetWs = resolveSlotEvalWeaponSet(itemsTab, scoreSlot, wsCur)
		calcFunc, baseOut = getStudioItemMiscCalculator(targetWs)
		if calcFunc and baseOut then
			baseMetrics = extractMetrics(baseOut)
			arch = detectBuildArchetype(baseOut, build.calcsTab.mainEnv and build.calcsTab.mainEnv.player and build.calcsTab.mainEnv.player.mainSkill)
			scoreClone = new("Item"):Item(item:BuildRaw())
			scoreClone.id = item.id
			if (scoreClone.itemSocketCount or 0) < 1 then
				scoreClone.itemSocketCount = 1
				scoreClone.sockets = { { group = 1 } }
				scoreClone.runes = { "None" }
			end
			targetSocketIdx = tonumber(params.socketIdx)
			if not targetSocketIdx or targetSocketIdx < 1 or targetSocketIdx > scoreClone.itemSocketCount then
				targetSocketIdx = 1
				for s = 1, scoreClone.itemSocketCount do
					if not scoreClone.runes[s] or scoreClone.runes[s] == "None" then
						targetSocketIdx = s
						break
					end
				end
			end
		end
	end

	local ws = getActiveWeaponSet()
	-- Precompute which equipped base slots accept each rune name (for strict drag-and-drop)
	local runeValidSlots = {}
	for _, baseSlot in ipairs(BASE_SLOT_NAMES_LIST) do
		local actSlot = (baseSlot == "Weapon 1" or baseSlot == "Weapon 2") and weaponSetSlotName(baseSlot, ws) or baseSlot
		local sl = itemsTab.slots[actSlot]
		local eqIt = sl and sl.selItemId and sl.selItemId > 0 and itemsTab.items[sl.selItemId] or nil
		if eqIt and canHaveAugmentSockets(eqIt) then
			local okV, vrList = pcall(itemsTab.GetValidRunesForItem, itemsTab, eqIt)
			if okV and type(vrList) == "table" then
				for _, vr in ipairs(vrList) do
					if vr and vr.name and vr.name ~= "None" then
						runeValidSlots[vr.name] = runeValidSlots[vr.name] or {}
						t_insert(runeValidSlots[vr.name], baseSlot)
					end
				end
			end
		end
	end

	local outRunes = {}
	for _, r in ipairs(validRunes) do
		local lines = {}
		for _, l in ipairs(r.lines or {}) do
			t_insert(lines, stripColor(l))
		end
		local entry = {
			name = r.name,
			label = stripColor(r.label or r.name),
			type = r.type or (r.name == "None" and "None" or "Rune"),
			levelReq = safeNum(r.req),
			slot = r.slot,
			limit = r.limit,
			isSocketBound = r.isSocketBound == true,
			compatibleBaseSlots = asArray(runeValidSlots[r.name] or {}),
			lines = asArray(lines),
		}
		if calcFunc and scoreClone then
			local rKey = tostring(itemId) .. "|" .. tostring(scoreSlot) .. "|" .. tostring(targetWs) .. "|" .. tostring(targetSocketIdx) .. "|" .. tostring(r.name)
			local cached = runesScoreCache.entries[rKey]
			if not cached then
				scoreClone.runes[targetSocketIdx] = r.name
				scoreClone:UpdateRunes()
				scoreClone:BuildAndParseRaw()
				local runeFastOpts = buildItemEvalFastOpts(scoreSlot, item, scoreClone)
				local ok, resOut = pcall(calcFunc, { repSlotName = scoreSlot, repItem = scoreClone, weaponSet = targetWs }, false, runeFastOpts)
				if ok and resOut then
					local d = computeDeltaFromOutputs(baseMetrics, resOut)
					d.compareLines = buildCompareLines(baseOut, resOut, build.calcsTab.mainEnv and build.calcsTab.mainEnv.player)
					cached = {
						dpsDelta = d.dps,
						dpsPct = d.dpsPct,
						hitDpsPct = d.hitDpsPct,
						dotDpsPct = d.dotDpsPct,
						bleedDpsPct = d.bleedDpsPct,
						bleedDamagePct = d.bleedDamagePct,
						ehpDelta = d.ehp,
						ehpPct = d.ehpPct,
						lifeDelta = d.life,
						armourDelta = d.armour,
						evasionDelta = d.evasion,
						esDelta = d.es,
						resDelta = d.resGain,
						score = scoreDeltaForArchetype(d, arch, baseMetrics, "overall"),
						delta = d,
					}
					runesScoreCache.entries[rKey] = cached
				end
			end
			if cached then
				entry.dpsDelta = cached.dpsDelta
				entry.dpsPct = cached.dpsPct
				entry.hitDpsPct = cached.hitDpsPct
				entry.dotDpsPct = cached.dotDpsPct
				entry.bleedDpsPct = cached.bleedDpsPct
				entry.bleedDamagePct = cached.bleedDamagePct
				entry.ehpDelta = cached.ehpDelta
				entry.ehpPct = cached.ehpPct
				entry.lifeDelta = cached.lifeDelta
				entry.armourDelta = cached.armourDelta
				entry.evasionDelta = cached.evasionDelta
				entry.esDelta = cached.esDelta
				entry.resDelta = cached.resDelta
				entry.score = cached.score
				entry.delta = cached.delta
			end
		end
		t_insert(outRunes, entry)
	end

	if calcFunc then
		t_sort(outRunes, function(a, b)
			if a.name == "None" then return false end
			if b.name == "None" then return true end
			local sa = a.score or -1e9
			local sb = b.score or -1e9
			if sa ~= sb then return sa > sb end
			return (a.name or "") < (b.name or "")
		end)
	end

	return {
		itemId = itemId,
		socketLimit = (item.base and item.base.socketLimit) or 0,
		itemSocketCount = item.itemSocketCount or 0,
		scoredForSlot = calcFunc and scoreSlot or nil,
		scoredSocketIdx = calcFunc and targetSocketIdx or nil,
		runes = asArray(outRunes),
	}
end

function methods.set_item_socket_count(params)
	local beforeSnap = snapshotOutput()
	local item = cloneExistingItem(params.itemId)
	if not canHaveAugmentSockets(item) then
		error("Item cannot have augment sockets")
	end
	local count = m_max(0, m_min(6, m_floor(tonumber(params.count) or 0)))
	item.itemSocketCount = count
	item.sockets = {}
	local newRunes = {}
	for i = 1, count do
		t_insert(item.sockets, { group = i })
		newRunes[i] = (item.runes and item.runes[i]) or "None"
	end
	item.runes = newRunes
	if count == 0 then
		item.inferredSocketCount = 0
	end
	item:UpdateRunes()
	item:BuildAndParseRaw()
	return commitMutatedItem(item, beforeSnap)
end

function methods.slot_rune(params)
	local beforeSnap = snapshotOutput()
	local item = cloneExistingItem(params.itemId)
	item.runes = item.runes or {}
	local socketIdx = m_floor(tonumber(params.socketIdx) or 1)
	if socketIdx < 1 or socketIdx > 6 then
		error("Invalid socketIdx: " .. tostring(params.socketIdx))
	end
	if socketIdx > (item.itemSocketCount or 0) then
		if canHaveAugmentSockets(item) then
			item.itemSocketCount = socketIdx
			item.sockets = {}
			for i = 1, socketIdx do
				t_insert(item.sockets, { group = i })
				item.runes[i] = item.runes[i] or "None"
			end
		else
			error("Socket index out of range")
		end
	end
	local runeName = params.runeName
	if not runeName or runeName == "" then
		runeName = "None"
	end
	if runeName ~= "None" then
		if not (data.itemMods.Runes and data.itemMods.Runes[runeName]) then
			error("Unknown rune: " .. tostring(runeName))
		end
		local validList = build.itemsTab:GetValidRunesForItem(item)
		local okRune = false
		for _, vr in ipairs(validList or {}) do
			if vr.name == runeName then okRune = true; break end
		end
		if not okRune then
			error("'" .. tostring(runeName) .. "' cannot be socketed into " .. tostring(item.title or item.baseName or "this item"))
		end
	end
	item.runes[socketIdx] = runeName
	item:UpdateRunes()
	item:BuildAndParseRaw()
	return commitMutatedItem(item, beforeSnap)
end

function methods.swap_runes(params)
	local beforeSnap = snapshotOutput()
	local item = cloneExistingItem(params.itemId)
	item.runes = item.runes or {}
	local a = m_floor(tonumber(params.socketA) or 0)
	local b = m_floor(tonumber(params.socketB) or 0)
	local maxSock = item.itemSocketCount or 0
	if a < 1 or a > maxSock or b < 1 or b > maxSock then
		error("Invalid socket indices for swap_runes")
	end
	item.runes[a], item.runes[b] = item.runes[b] or "None", item.runes[a] or "None"
	item:UpdateRunes()
	item:BuildAndParseRaw()
	return commitMutatedItem(item, beforeSnap)
end

function methods.set_mod_roll(params)
	local beforeSnap = snapshotOutput()
	local item = cloneExistingItem(params.itemId)
	local handle = params.handle
	if type(handle) ~= "table" then
		error("Missing mod roll handle")
	end
	local roll = m_max(0, m_min(1, tonumber(params.roll) or 0.5))
	if handle.kind == "rangeLine" then
		local rIdx = tonumber(handle.rangeIdx)
		local ml = item.rangeLineList and item.rangeLineList[rIdx]
		if not ml then
			error("rangeLine index not found: " .. tostring(rIdx))
		end
		ml.range = roll
		if item.runes and #item.runes > 0 then
			item:UpdateRunes()
		end
		item:BuildAndParseRaw()
	elseif handle.kind == "craftedAffix" then
		local list = (handle.affixKind == "prefixes") and item.prefixes or item.suffixes
		local aIdx = tonumber(handle.affixIdx)
		local affix = list and list[aIdx]
		if not affix or not affix.modId or affix.modId == "None" then
			error("Crafted affix not found: " .. tostring(handle.affixKind) .. "[" .. tostring(aIdx) .. "]")
		end
		local mod = item.affixes and item.affixes[affix.modId]
		if not mod then
			error("Affix definition not found: " .. tostring(affix.modId))
		end
		local _, totalRolls = itemLib.getModLineRanges(mod, affix.range or 0.5)
		if totalRolls > 1 then
			if type(affix.range) ~= "table" then
				local prev = type(affix.range) == "number" and affix.range or 0.5
				affix.range = {}
				for k = 1, totalRolls do affix.range[k] = prev end
			end
			local startIdx = tonumber(handle.rollIdx) or 1
			local count = tonumber(handle.rollCount) or 1
			for k = startIdx, m_min(totalRolls, startIdx + count - 1) do
				affix.range[k] = roll
			end
		else
			affix.range = roll
		end
		item:Craft()
	else
		error("Unknown handle kind: " .. tostring(handle.kind))
	end
	return commitMutatedItem(item, beforeSnap)
end

function methods.set_all_rolls(params)
	local beforeSnap = snapshotOutput()
	local item = cloneExistingItem(params.itemId)
	local preset = (params.preset or "mid"):lower()
	local function nextRoll()
		if preset == "min" then return 0
		elseif preset == "max" then return 1
		elseif preset == "divine" then return math.random()
		else return 0.5
		end
	end

	for _, ml in ipairs(item.rangeLineList or {}) do
		ml.range = nextRoll()
	end
	if item.crafted and item.affixes then
		for _, list in ipairs({ item.prefixes, item.suffixes }) do
			for _, affix in ipairs(list or {}) do
				if affix and affix.modId and affix.modId ~= "None" then
					local mod = item.affixes[affix.modId]
					if mod then
						local _, totalRolls = itemLib.getModLineRanges(mod, affix.range or 0.5)
						if totalRolls > 1 then
							local t = {}
							for k = 1, totalRolls do t[k] = nextRoll() end
							affix.range = t
						else
							affix.range = nextRoll()
						end
					end
				end
			end
		end
		item:Craft()
		if item.runes and #item.runes > 0 then
			item:UpdateRunes()
			item:BuildAndParseRaw()
		end
	else
		if item.runes and #item.runes > 0 then
			item:UpdateRunes()
		end
		item:BuildAndParseRaw()
	end
	return commitMutatedItem(item, beforeSnap)
end

function methods.set_item_quality(params)
	local beforeSnap = snapshotOutput()
	local item = cloneExistingItem(params.itemId)
	if not (item.base and item.base.quality ~= nil) then
		error("Item cannot have quality")
	end
	local q = m_max(0, m_min(30, m_floor(tonumber(params.quality) or 0)))
	item.quality = q
	item:BuildAndParseRaw()
	return commitMutatedItem(item, beforeSnap)
end

function methods.equip_item(params)
	local itemsTab = build.itemsTab
	local slotName = params.slotName
	local itemId = tonumber(params.itemId)
	local slot = itemsTab.slots[slotName]
	if not slot then error("Unknown slot: " .. tostring(slotName)) end
	local item = itemId ~= 0 and itemsTab.items[itemId] or nil
	if itemId ~= 0 and not item then
		error("Item not found: " .. tostring(itemId))
	end
	if item and not itemsTab:IsItemValidForSlot(item, slotName) then
		error("'" .. tostring(item.title or item.baseName or "Item") .. "' cannot be equipped in " .. tostring(slotName))
	end
	local beforeSnap = snapshotOutput()
	slot:SetSelItemId(itemId)
	itemsTab:PopulateSlots()
	recordUndo("itemsTab")
	rebuildBuild()
	return {
		state = buildFullState(),
		delta = computeDeltaFromOutputs(beforeSnap, build.calcsTab.mainOutput),
	}
end

function methods.unequip_slot(params)
	local itemsTab = build.itemsTab
	local slotName = params.slotName
	local slot = itemsTab.slots[slotName]
	if not slot then error("Unknown slot: " .. tostring(slotName)) end
	local beforeSnap = snapshotOutput()
	slot:SetSelItemId(0)
	itemsTab:PopulateSlots()
	recordUndo("itemsTab")
	rebuildBuild()
	return {
		state = buildFullState(),
		delta = computeDeltaFromOutputs(beforeSnap, build.calcsTab.mainOutput),
	}
end

function methods.swap_slots(params)
	local itemsTab = build.itemsTab
	local sA = itemsTab.slots[params.slotA]
	local sB = itemsTab.slots[params.slotB]
	if not sA or not sB then error("Unknown slot in swap_slots") end
	local idA = sA.selItemId or 0
	local idB = sB.selItemId or 0
	local itemA = idA > 0 and itemsTab.items[idA] or nil
	local itemB = idB > 0 and itemsTab.items[idB] or nil
	if itemsTab.CanSwapSlotItems then
		if not itemsTab:CanSwapSlotItems(params.slotA, params.slotB) then
			error("Cannot swap items between " .. tostring(params.slotA) .. " and " .. tostring(params.slotB))
		end
	else
		if itemA and not itemsTab:IsItemValidForSlot(itemA, params.slotB) then
			error("'" .. tostring(itemA.title or itemA.baseName) .. "' cannot go in " .. tostring(params.slotB))
		end
		if itemB and not itemsTab:IsItemValidForSlot(itemB, params.slotA) then
			error("'" .. tostring(itemB.title or itemB.baseName) .. "' cannot go in " .. tostring(params.slotA))
		end
	end
	local beforeSnap = snapshotOutput()
	sA:SetSelItemId(idB)
	sB:SetSelItemId(idA)
	itemsTab:PopulateSlots()
	recordUndo("itemsTab")
	rebuildBuild()
	return {
		state = buildFullState(),
		delta = computeDeltaFromOutputs(beforeSnap, build.calcsTab.mainOutput),
	}
end

function methods.set_weapon_set(params)
	local itemsTab = build.itemsTab
	local ws = m_floor(tonumber(params.weaponSet) or 1)
	local maxWs = itemsTab:GetWeaponSetCount()
	if ws < 1 or ws > maxWs then
		error("Invalid weaponSet: " .. tostring(ws))
	end
	local beforeSnap = snapshotOutput()
	itemsTab.activeItemSet.weaponSet = ws
	itemsTab:PopulateSlots()
	recordUndo("itemsTab")
	rebuildBuild()
	return {
		state = buildFullState(),
		delta = computeDeltaFromOutputs(beforeSnap, build.calcsTab.mainOutput),
	}
end

function methods.set_combat_config(params)
	local cfgTab = build.configTab
	if not cfgTab or not cfgTab.input then
		error("Config tab unavailable")
	end
	local beforeSnap = snapshotOutput()
	local hasCombatChange = (params.enemyDistance ~= nil) or (params.enemyIsBoss ~= nil) or (params.bleedAggravated ~= nil)
	if params.enemyDistance ~= nil then
		cfgTab.input.enemyDistance = tonumber(params.enemyDistance) or 20
		studioConditionOverrides["player:EnemyInPresence"] = nil
		studioConditionOverrides["enemy:EnemyInPresence"] = nil
	end
	if params.enemyIsBoss ~= nil then
		cfgTab.input.enemyIsBoss = tostring(params.enemyIsBoss)
	end
	if params.bleedAggravated ~= nil then
		local on = params.bleedAggravated == true
		cfgTab.input.conditionBleedAggravated = on
		cfgTab.input.conditionEnemyMoving = on
		studioConditionOverrides["enemy:BleedAggravated"] = nil
		studioConditionOverrides["player:BleedAggravated"] = nil
		studioConditionOverrides["enemy:Moving"] = nil
	end
	if params.aoePackSize ~= nil then
		studioAoeConfig.packSize = m_max(1, m_min(30, m_floor(tonumber(params.aoePackSize) or 8)))
	end
	if params.aoeOverlap ~= nil then
		studioAoeConfig.overlap = m_max(1, m_min(10, m_floor(tonumber(params.aoeOverlap) or 1)))
	end
	if hasCombatChange then
		recordUndo("configTab")
		rebuildBuild()
	end
	return {
		state = buildFullState(),
		delta = computeDeltaFromOutputs(beforeSnap, build.calcsTab.mainOutput),
	}
end

function methods.toggle_item_condition(params)
	local actor = params.actor == "enemy" and "enemy" or "player"
	local varName = tostring(params.var or "")
	local neg = params.neg == true
	local desiredActive = params.active == true
	if varName == "" then
		error("Missing condition var")
	end
	local cfgTab = build.configTab
	if not cfgTab or not cfgTab.input then
		error("Config tab unavailable")
	end
	local beforeSnap = snapshotOutput()
	local desiredRaw = desiredActive
	if neg then desiredRaw = not desiredActive end

	if varName == "EnemyInPresence" then
		-- Presence radius defaults to 4m (40 dm); 20 = inside presence, 60 = safely outside presence
		local pres = (build.calcsTab and build.calcsTab.mainOutput and build.calcsTab.mainOutput.PresenceRadiusMetres) or 4
		cfgTab.input.enemyDistance = desiredRaw and m_max(10, m_floor(pres * 5)) or m_max(60, m_floor(pres * 15 + 10))
	else
		local key = actor .. ":" .. varName
		studioConditionOverrides[key] = desiredRaw
		-- Sync with native PoB2 ConfigTab input var when matching key exists
		local nativeVar = studioCondToNativeConfigKey(actor, varName)
		cfgTab.input[nativeVar] = desiredRaw and true or nil
		if varName == "BleedAggravated" and not desiredRaw then
			cfgTab.input.conditionEnemyMoving = nil
		end
	end

	recordUndo("configTab")
	rebuildBuild()
	return {
		state = buildFullState(),
		delta = computeDeltaFromOutputs(beforeSnap, build.calcsTab.mainOutput),
	}
end

function methods.query_catalog(params)
	local itemsTab = build.itemsTab
	local slotName = params.slotName or "Weapon 1"
	local baseSlot = baseWeaponSlotName(slotName)
	local srcFilter = (params.source or "ALL"):upper()
	local typeFilter = params.typeFilter
	if typeFilter == "" then typeFilter = nil end
	local search = params.search or ""
	local showBeta = params.showBeta == true
	local scoreLive = (params.scoreLive ~= false)
	local limit = tonumber(params.limit) or 120

	local includeCrafted = (srcFilter == "ALL" or srcFilter == "ALL_GEAR" or srcFilter == "BROWSE_ALL" or srcFilter == "ALL_BASES" or srcFilter == "ALL_PLUS_BASES" or srcFilter == "RARES" or srcFilter == "RARE" or srcFilter == "CRAFTED")
	local includeUniques = (srcFilter == "ALL" or srcFilter == "ALL_GEAR" or srcFilter == "BROWSE_ALL" or srcFilter == "ALL_BASES" or srcFilter == "ALL_PLUS_BASES" or srcFilter == "UNIQUES" or srcFilter == "UNIQUE")
	local includeRareDB  = (srcFilter == "ALL" or srcFilter == "ALL_GEAR" or srcFilter == "BROWSE_ALL" or srcFilter == "ALL_BASES" or srcFilter == "ALL_PLUS_BASES" or srcFilter == "RARES" or srcFilter == "RARE")
	local includeBases   = (srcFilter == "BROWSE_ALL" or srcFilter == "BASES" or srcFilter == "BASE" or srcFilter == "ALL_BASES" or srcFilter == "ALL_PLUS_BASES")
	local includeStash   = (srcFilter == "STASH" or srcFilter == "BUILD")

	local candidates = {}
	local seen = {}

	if includeStash then
		for id, item in pairs(itemsTab.items or {}) do
			if isItemCompatibleWithSlot(itemsTab, item, slotName) then
				local beta = isBetaItem(item)
				if showBeta or not beta then
					t_insert(candidates, {
						item = item,
						catalogSource = "STASH",
						catalogKey = tostring(id),
					})
				end
			end
		end
	end

	if includeCrafted then
		for idx, tpl in ipairs(CRAFTED_RARE_TEMPLATES[baseSlot] or {}) do
			local cKey = baseSlot .. "::" .. tostring(idx)
			local it = makeCraftedRare(tpl, cKey)
			if it and isItemCompatibleWithSlot(itemsTab, it, slotName) then
				seen["CRAFTED:" .. tpl.name] = true
				t_insert(candidates, {
					item = it,
					catalogSource = "CRAFTED",
					catalogKey = cKey,
				})
			end
		end
	end

	local function addDB(db, srcName)
		if not db or not db.list then return end
		for dbKey, it in pairs(db.list) do
			if it and it.base then
				local beta = isBetaItem(it)
				if showBeta or not beta then
					local title = it.title or it.name or ""
					if title ~= "" and not seen[srcName .. ":" .. title] and isItemCompatibleWithSlot(itemsTab, it, slotName) then
						seen[srcName .. ":" .. title] = true
						t_insert(candidates, {
							item = it,
							catalogSource = srcName,
							catalogKey = dbKey,
						})
					end
				end
			end
		end
	end

	if includeUniques then addDB(main.uniqueDB, "UNIQUE") end
	if includeRareDB then addDB(main.rareDB, "RARE") end

	if includeBases and data.itemBasesByName then
		for baseName, baseList in pairs(data.itemBasesByName) do
			local baseDef = baseList and baseList[1]
			if baseDef and not baseDef.hidden and not seen["BASE:" .. baseName] then
				local it = makeBaseItem(baseName, baseDef)
				if it and isItemCompatibleWithSlot(itemsTab, it, slotName) then
					seen["BASE:" .. baseName] = true
					t_insert(candidates, {
						item = it,
						catalogSource = "BASE",
						catalogKey = baseName,
					})
				end
			end
		end
	end

	-- Classify all slot-compatible items & build type/set facet counts
	local typeCounts, typeLabels = {}, {}
	local setCounts, setLabels = {}, {}
	local filtered = {}

	for _, cand in ipairs(candidates) do
		local tk, tl, sk, sl, cs = getItemTypeInfo(cand.item)
		cand.typeKey = tk
		cand.typeLabel = tl
		cand.setKey = sk
		cand.setLabel = sl
		cand.colShort = cs

		typeCounts[tk] = (typeCounts[tk] or 0) + 1
		typeLabels[tk] = typeLabels[tk] or tl
		if sk and sl then
			setCounts[sk] = (setCounts[sk] or 0) + 1
			setLabels[sk] = setLabels[sk] or sl
		end

		local typeOk = (not typeFilter or typeFilter == "ALL" or tk == typeFilter or sk == typeFilter)
		if typeOk then
			local blob = buildSearchBlob(cand.item, tl, sl, cs)
			if matchesSearch(blob, search) then
				t_insert(filtered, cand)
			end
		end
	end

	-- Build types facet list (broad types + Set: specific sets)
	local typeEntries = {}
	for k, c in pairs(typeCounts) do
		t_insert(typeEntries, { id = k, label = typeLabels[k], count = c, isSet = false })
	end
	t_sort(typeEntries, function(a, b) return a.label:lower() < b.label:lower() end)

	local setEntries = {}
	for k, c in pairs(setCounts) do
		t_insert(setEntries, { id = k, label = "Set: " .. setLabels[k], setLabel = setLabels[k], count = c, isSet = true })
	end
	t_sort(setEntries, function(a, b) return a.setLabel:lower() < b.setLabel:lower() end)

	local typesOut = {
		{ id = "ALL", label = "All Types", count = #candidates, isSet = false },
	}
	for _, e in ipairs(typeEntries) do t_insert(typesOut, e) end
	for _, e in ipairs(setEntries) do t_insert(typesOut, e) end

	-- Always live-score with per-revision cache & archetype-aware ranking
	local mainEnv = build.calcsTab and build.calcsTab.mainEnv
	local arch = detectBuildArchetype(build.calcsTab and build.calcsTab.mainOutput, mainEnv and mainEnv.player and mainEnv.player.mainSkill)
	if scoreLive then
		local rev = build.outputRevision or 0
		local wsCur = getActiveWeaponSet()
		local targetWs = resolveSlotEvalWeaponSet(itemsTab, slotName, wsCur)
		if catalogScoreCache.rev ~= rev or catalogScoreCache.ws ~= wsCur then
			catalogScoreCache = { rev = rev, ws = wsCur, entries = {} }
		end
		local calcFunc, baseOut = getStudioItemMiscCalculator(targetWs)
		if calcFunc and baseOut then
			local baseMetrics = extractMetrics(baseOut)
			arch = detectBuildArchetype(baseOut, mainEnv and mainEnv.player and mainEnv.player.mainSkill)
			-- Prioritize Crafted/Unique/Rare items first, and cap plain white Base live-scoring to keep All+Bases fast
			local baseScored = 0
			local MAX_BASE_SCORE = 80
			local carryAugs = params.carryAugments == true
			local curEqSlot = itemsTab.slots[slotName]
			local curEqItem = curEqSlot and curEqSlot.selItemId and curEqSlot.selItemId > 0 and itemsTab.items[curEqSlot.selItemId] or nil
			local curEqType = curEqItem and curEqItem.base and curEqItem.base.type or nil
			local filterUnrelatedWeapons = (baseSlot == "Weapon 1" or baseSlot == "Weapon 2")
				and (not typeFilter or typeFilter == "ALL")
				and (search == nil or search == "")
				and curEqType ~= nil
				and #filtered > 45
			local slotHasAugs = carryAugs and curEqItem ~= nil and ((curEqItem.runes and #curEqItem.runes > 0) or (curEqItem.enchantModLines and #curEqItem.enchantModLines > 0))
			local augTag = slotHasAugs and "A1" or "A0"
			for _, cand in ipairs(filtered) do
				local skipPlainBase = (cand.catalogSource == "BASE" and #filtered > 120 and baseScored >= MAX_BASE_SCORE)
				local candType = cand.item and cand.item.base and cand.item.base.type or nil
				local skipUnrelated = filterUnrelatedWeapons and candType ~= curEqType
				if not skipPlainBase and not skipUnrelated then
					if cand.catalogSource == "BASE" then baseScored = baseScored + 1 end
					local cacheKey = slotName .. "|" .. tostring(targetWs) .. "|" .. augTag .. "|" .. cand.catalogSource .. "|" .. tostring(cand.catalogKey)
					local cached = catalogScoreCache.entries[cacheKey]
					if not cached then
						local scoreItem = cand.item
						local canCarryHere = slotHasAugs and scoreItem and (
							(baseSlot == "Amulet" and isAnointable(scoreItem))
							or (baseSlot ~= "Amulet" and canHaveAugmentSockets(scoreItem))
						)
						if canCarryHere then
							local okC, cloned = pcall(function()
								local c = new("Item"):Item(scoreItem:BuildRaw())
								itemsTab:CopyAnointsAndAugments(c, true, false, slotName)
								c:BuildModList()
								return c
							end)
							if okC and cloned and cloned.base then scoreItem = cloned end
						end
						local itemFastOpts = buildItemEvalFastOpts(slotName, curEqItem, scoreItem)
						local ok, out = pcall(calcFunc, { repSlotName = slotName, repItem = scoreItem, weaponSet = targetWs }, false, itemFastOpts)
						if ok and out then
							local d = computeDeltaFromOutputs(baseMetrics, out)
							cached = {
								dpsDelta = d.dps,
								dpsPct = d.dpsPct,
								hitDpsPct = d.hitDpsPct,
								dotDpsPct = d.dotDpsPct,
								bleedDpsPct = d.bleedDpsPct,
								bleedDamagePct = d.bleedDamagePct,
								ehpDelta = d.ehp,
								ehpPct = d.ehpPct,
								lifeDelta = d.life,
								armourDelta = d.armour,
								evasionDelta = d.evasion,
								esDelta = d.es,
								resDelta = d.resGain,
								score = scoreDeltaForArchetype(d, arch, baseMetrics, "overall"),
								delta = d,
							}
							catalogScoreCache.entries[cacheKey] = cached
						end
					end
					if cached then
						cand.dpsDelta = cached.dpsDelta
						cand.dpsPct = cached.dpsPct
						cand.hitDpsPct = cached.hitDpsPct
						cand.dotDpsPct = cached.dotDpsPct
						cand.bleedDpsPct = cached.bleedDpsPct
						cand.bleedDamagePct = cached.bleedDamagePct
						cand.ehpDelta = cached.ehpDelta
						cand.ehpPct = cached.ehpPct
						cand.lifeDelta = cached.lifeDelta
						cand.armourDelta = cached.armourDelta
						cand.evasionDelta = cached.evasionDelta
						cand.esDelta = cached.esDelta
						cand.resDelta = cached.resDelta
						cand.score = cached.score
						cand.delta = cached.delta
					end
				end
			end
		end
		t_sort(filtered, function(a, b)
			local sa = a.score or -1e9
			local sb = b.score or -1e9
			if sa ~= sb then return sa > sb end
			return (a.item.title or a.item.name or "") < (b.item.title or b.item.name or "")
		end)
	else
		t_sort(filtered, function(a, b)
			if a.catalogSource ~= b.catalogSource then
				local rank = { CRAFTED = 1, UNIQUE = 2, RARE = 3, BASE = 4, STASH = 5 }
				return (rank[a.catalogSource] or 9) < (rank[b.catalogSource] or 9)
			end
			return (a.item.title or a.item.name or "") < (b.item.title or b.item.name or "")
		end)
	end

	local total = #filtered
	local maxOut = (limit and limit > 0) and m_min(total, limit) or total
	local slotMap = buildSlotMap()
	local itemsOut = {}
	for i = 1, maxOut do
		local cand = filtered[i]
		local s = serializeItem(cand.item, slotMap)
		s.catalogSource = cand.catalogSource
		s.catalogKey = cand.catalogKey
		if cand.dpsPct ~= nil then
			s.dpsPct = cand.dpsPct
			s.hitDpsPct = cand.hitDpsPct
			s.dotDpsPct = cand.dotDpsPct
			s.bleedDpsPct = cand.bleedDpsPct
			s.bleedDamagePct = cand.bleedDamagePct
			s.ehpPct = cand.ehpPct
			s.dpsDelta = cand.dpsDelta
			s.ehpDelta = cand.ehpDelta
			s.lifeDelta = cand.lifeDelta
			s.armourDelta = cand.armourDelta
			s.evasionDelta = cand.evasionDelta
			s.esDelta = cand.esDelta
			s.resDelta = cand.resDelta
			s.score = cand.score
			s.delta = cand.delta
		end
		t_insert(itemsOut, s)
	end

	return {
		slotName = slotName,
		archetype = arch,
		total = total,
		types = asArray(typesOut),
		items = asArray(itemsOut),
	}
end

function methods.equip_catalog_item(params)
	local itemsTab = build.itemsTab
	local slotName = params.slotName
	local slot = itemsTab.slots[slotName]
	if not slot then error("Unknown slot: " .. tostring(slotName)) end

	local beforeSnap = snapshotOutput()
	local srcUpper = tostring(params.source or ""):upper()
	local newItem
	local reusingStashItem = false
	if (srcUpper == "STASH" or srcUpper == "BUILD") and not params.carryAugments then
		local existingId = tonumber(params.key)
		newItem = existingId and itemsTab.items[existingId]
		if not newItem then
			error("Stash item not found: " .. tostring(params.key))
		end
		reusingStashItem = true
	else
		newItem = resolveCatalogItem(params.source, params.key)
		newItem:BuildModList()
	end
	if not itemsTab:IsItemValidForSlot(newItem, slotName) then
		error("'" .. tostring(newItem.title or newItem.baseName or "Item") .. "' cannot be equipped in " .. tostring(slotName))
	end
	if not reusingStashItem then
		if params.carryAugments then
			pcall(function()
				itemsTab:CopyAnointsAndAugments(newItem, true, false, slotName)
			end)
		end
		itemsTab:AddItem(newItem, true)
	end
	slot:SetSelItemId(newItem.id)
	itemsTab:PopulateSlots()
	recordUndo("itemsTab")
	rebuildBuild()
	local slotMap = buildSlotMap()
	return {
		state = buildFullState(),
		delta = computeDeltaFromOutputs(beforeSnap, build.calcsTab.mainOutput),
		item = serializeItem(itemsTab.items[newItem.id], slotMap),
	}
end

function methods.add_catalog_to_stash(params)
	local itemsTab = build.itemsTab
	local newItem = resolveCatalogItem(params.source, params.key)
	newItem:BuildModList()
	itemsTab:AddItem(newItem, true)
	itemsTab:PopulateSlots()
	stashScoreCache = { rev = -1, ws = -1, entries = {} }
	recordUndo("itemsTab")
	local slotMap = buildSlotMap()
	return {
		state = buildFullState(),
		item = serializeItem(itemsTab.items[newItem.id], slotMap),
	}
end

function methods.paste_item_text(params)
	local itemsTab = build.itemsTab
	local rawText = params.rawText
	if type(rawText) ~= "string" or rawText:match("^%s*$") then
		error("Empty item text")
	end
	local beforeSnap = snapshotOutput()
	local newItem = new("Item"):Item(rawText)
	if not newItem or not newItem.base then
		error("Could not parse item text")
	end
	newItem:BuildModList()
	itemsTab:AddItem(newItem, true)
	if params.equipSlot and itemsTab.slots[params.equipSlot] and isItemCompatibleWithSlot(itemsTab, newItem, params.equipSlot) then
		itemsTab.slots[params.equipSlot]:SetSelItemId(newItem.id)
	end
	itemsTab:PopulateSlots()
	recordUndo("itemsTab")
	rebuildBuild()
	local slotMap = buildSlotMap()
	return {
		state = buildFullState(),
		delta = computeDeltaFromOutputs(beforeSnap, build.calcsTab.mainOutput),
		item = serializeItem(itemsTab.items[newItem.id], slotMap),
	}
end

function methods.delete_stash_item(params)
	local itemsTab = build.itemsTab
	local itemId = tonumber(params.itemId)
	local item = itemsTab.items[itemId]
	if not item then
		error("Item not found: " .. tostring(params.itemId))
	end
	itemsTab:DeleteItem(item)
	recordUndo("itemsTab")
	rebuildBuild()
	return {
		state = buildFullState(),
	}
end

function methods.preview_delta(params)
	local itemsTab = build.itemsTab
	local ws = getActiveWeaponSet()
	local slotName = params.slotName

	local function resolveBestSlot(item, preferred)
		if preferred and preferred ~= "AUTO" and itemsTab.slots[preferred] then
			if not item or isItemCompatibleWithSlot(itemsTab, item, preferred) then
				return preferred
			end
		end
		if item then
			if item.type == "Jewel" then
				local spec = build.spec
				if spec and spec.allocNodes and itemsTab.sockets then
					local sockIds = {}
					for nid in pairs(spec.allocNodes) do
						if itemsTab.sockets[nid] then
							t_insert(sockIds, nid)
						end
					end
					t_sort(sockIds)
					local firstCompat = nil
					for _, nid in ipairs(sockIds) do
						local sObj = itemsTab.sockets[nid]
						local sName = sObj and sObj.slotName
						if sName and itemsTab.slots[sName] and itemsTab:IsItemValidForSlot(item, sName) then
							if not firstCompat then firstCompat = sName end
							if not sObj.selItemId or sObj.selItemId == 0 then
								return sName
							end
						end
					end
					if firstCompat then return firstCompat end
				end
			end
			local prim = item.GetPrimarySlot and item:GetPrimarySlot() or nil
			if prim then
				if ws == 2 and (prim == "Weapon 1" or prim == "Weapon 2") then
					local sw = prim .. " Swap"
					if itemsTab.slots[sw] and isItemCompatibleWithSlot(itemsTab, item, sw) then
						return sw
					end
				end
				if itemsTab.slots[prim] and isItemCompatibleWithSlot(itemsTab, item, prim) then
					return prim
				end
			end
			local order = ws == 2
				and { "Weapon 1 Swap", "Weapon 2 Swap", "Helmet", "Body Armour", "Gloves", "Boots", "Amulet", "Ring 1", "Ring 2", "Belt", "Flask 1", "Flask 2", "Charm 1", "Weapon 1", "Weapon 2" }
				or  { "Weapon 1", "Weapon 2", "Helmet", "Body Armour", "Gloves", "Boots", "Amulet", "Ring 1", "Ring 2", "Belt", "Flask 1", "Flask 2", "Charm 1" }
			for _, s in ipairs(order) do
				if itemsTab.slots[s] and isItemCompatibleWithSlot(itemsTab, item, s) then
					return s
				end
			end
		end
		return (preferred and itemsTab.slots[preferred]) and preferred or "Weapon 1"
	end

	local previewItem = nil
	local replacedName = nil

	if params.runeName and params.itemId ~= nil then
		local id = tonumber(params.itemId)
		local origItem = id and itemsTab.items[id] or nil
		if not origItem then error("Item not found: " .. tostring(id)) end
		local slotMap = buildSlotMap()
		slotName = resolveBestSlot(origItem, slotName or slotMap[id])
		local origSlot = itemsTab.slots[slotName]
		if origSlot and origSlot.selItemId and origSlot.selItemId > 0 and itemsTab.items[origSlot.selItemId] then
			replacedName = itemsTab.items[origSlot.selItemId].title or itemsTab.items[origSlot.selItemId].name
		end
		local copyItem = new("Item"):Item(origItem:BuildRaw())
		copyItem.id = origItem.id
		if not copyItem.base then error("Failed to clone item for rune preview") end
		local sockIdx = math.max(1, tonumber(params.socketIdx) or 1)
		if (copyItem.itemSocketCount or 0) < sockIdx then
			copyItem.itemSocketCount = math.min(6, sockIdx)
			copyItem.sockets = {}
			for i = 1, copyItem.itemSocketCount do
				t_insert(copyItem.sockets, { group = i })
			end
		end
		copyItem.runes = copyItem.runes or {}
		for i = 1, copyItem.itemSocketCount do
			if not copyItem.runes[i] then copyItem.runes[i] = "None" end
		end
		copyItem.runes[sockIdx] = tostring(params.runeName)
		copyItem:UpdateRunes()
		copyItem:BuildAndParseRaw()
		previewItem = copyItem
	elseif params.itemId ~= nil then
		local id = tonumber(params.itemId)
		if id and id > 0 then
			previewItem = itemsTab.items[id]
			if not previewItem then error("Item not found: " .. tostring(id)) end
		end
		slotName = resolveBestSlot(previewItem, slotName)
	elseif params.rawText and type(params.rawText) == "string" and not params.rawText:match("^%s*$") then
		previewItem = new("Item"):Item(params.rawText)
		if not previewItem or not previewItem.base then
			error("Could not parse item text for preview")
		end
		slotName = resolveBestSlot(previewItem, slotName)
		if params.carryAugments then
			pcall(function() itemsTab:CopyAnointsAndAugments(previewItem, true, false, slotName) end)
		end
		previewItem:BuildModList()
	elseif params.catalogSource and params.catalogKey then
		previewItem = resolveCatalogItem(params.catalogSource, params.catalogKey)
		slotName = resolveBestSlot(previewItem, slotName)
		if params.carryAugments then
			pcall(function() itemsTab:CopyAnointsAndAugments(previewItem, true, false, slotName) end)
		end
		previewItem:BuildModList()
	else
		slotName = resolveBestSlot(nil, slotName)
	end

	if not slotName or not itemsTab.slots[slotName] then
		error("Unknown slot: " .. tostring(slotName))
	end
	local curSlotObj = itemsTab.slots[slotName]
	local curEqItem = curSlotObj and curSlotObj.selItemId and curSlotObj.selItemId > 0 and itemsTab.items[curSlotObj.selItemId] or nil
	if not replacedName and curEqItem then
		replacedName = (curEqItem.title and curEqItem.title ~= "" and curEqItem.title) or curEqItem.name
	end

	local targetWs = resolveSlotEvalWeaponSet(itemsTab, slotName, ws)
	local calcFunc, baseOut = getStudioItemMiscCalculator(targetWs)
	if not calcFunc or not baseOut then
		error("Calculator unavailable")
	end
	local beforeSnap = extractMetrics(baseOut)
	local fastOpts = buildItemEvalFastOpts(slotName, curEqItem, previewItem)
	local out = calcFunc({ repSlotName = slotName, repItem = previewItem, weaponSet = targetWs }, false, fastOpts)
	local itemOut = nil
	if not params.skipItem and previewItem then
		itemOut = serializeItem(previewItem, buildSlotMap())
	end
	local delta = computeDeltaFromOutputs(beforeSnap, out)
	delta.compareLines = buildCompareLines(baseOut, out, build.calcsTab.mainEnv and build.calcsTab.mainEnv.player)
	return {
		slotName = slotName,
		replacedName = replacedName,
		delta = delta,
		item = itemOut,
	}
end

function methods.skill_action(params)
	local skillsTab = build.skillsTab
	local action = params.action
	if not action then error("Missing skill_action.action") end

	local function getGroup(gIdx)
		local idx = tonumber(gIdx) or build.mainSocketGroup or 1
		local grp = skillsTab.socketGroupList and skillsTab.socketGroupList[idx]
		if not grp then error("Socket group not found: " .. tostring(idx)) end
		return grp, idx
	end

	if action == "set_main" then
		local beforeSnap = snapshotOutput()
		local grp, idx = getGroup(params.groupIdx)
		build.mainSocketGroup = idx
		if params.activeSkillIdx then
			grp.mainActiveSkill = tonumber(params.activeSkillIdx) or 1
		end
		recordUndo("skillsTab")
		rebuildBuild()
		return { state = buildFullState(), delta = computeDeltaFromOutputs(beforeSnap, build.calcsTab.mainOutput) }

	elseif action == "toggle_enabled" then
		local beforeSnap = snapshotOutput()
		local grp = getGroup(params.groupIdx)
		if params.gemIdx then
			local g = grp.gemList and grp.gemList[tonumber(params.gemIdx)]
			if not g then error("Gem not found") end
			if params.enabled ~= nil then
				g.enabled = params.enabled == true
			else
				g.enabled = not (g.enabled ~= false)
			end
		else
			if params.enabled ~= nil then
				grp.enabled = params.enabled == true
			else
				grp.enabled = not (grp.enabled ~= false)
			end
		end
		skillsTab:ProcessSocketGroup(grp)
		recordUndo("skillsTab")
		rebuildBuild()
		return { state = buildFullState(), delta = computeDeltaFromOutputs(beforeSnap, build.calcsTab.mainOutput) }

	elseif action == "set_part" then
		local beforeSnap = snapshotOutput()
		local grp = getGroup(params.groupIdx)
		local aIdx = tonumber(params.activeSkillIdx) or grp.mainActiveSkill or 1
		local activeSkill = grp.displaySkillList and grp.displaySkillList[aIdx]
		local ae = activeSkill and activeSkill.activeEffect
		local src = ae and ae.srcInstance
		if not src then error("Active skill instance not found") end
		if params.activeSkillIdx then
			grp.mainActiveSkill = aIdx
		end
		if params.statSetIdx then
			local ssIdx = tonumber(params.statSetIdx)
			src.statSet = src.statSet or {}
			if ae.grantedEffect and ae.grantedEffect.id then
				src.statSet[ae.grantedEffect.id] = ssIdx
			end
			src.statSet.index = ssIdx
		end
		if params.partIdx then
			src.skillPart = tonumber(params.partIdx)
		end
		recordUndo("skillsTab")
		rebuildBuild()
		return { state = buildFullState(), delta = computeDeltaFromOutputs(beforeSnap, build.calcsTab.mainOutput) }

	elseif action == "slot_support" then
		local beforeSnap = snapshotOutput()
		local grp = getGroup(params.groupIdx)
		local gemData = params.gemId and build.data.gems[params.gemId]
		if not gemData and params.gemName then
			local q = params.gemName:lower()
			for _, gd in pairs(build.data.gems or {}) do
				if gd.name and gd.name:lower() == q then
					gemData = gd
					break
				end
			end
		end
		if not gemData then error("Support gem not found: " .. tostring(params.gemId or params.gemName)) end
		local gemInst = {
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
		}
		local function resolveSupportGemIdx(groupObj, socketIdx, explicitGemIdx)
			local eg = tonumber(explicitGemIdx)
			if eg and eg >= 1 and eg <= #(groupObj.gemList or {}) then
				return eg
			end
			local sIdx = tonumber(socketIdx)
			if not sIdx or sIdx < 1 then return nil end
			local supCount = 0
			for gi, g in ipairs(groupObj.gemList or {}) do
				local ge = g.gemData and g.gemData.grantedEffect
				local isSup = (ge and ge.support) or (g.gemData and g.gemData.tags and g.gemData.tags.support)
				if isSup then
					supCount = supCount + 1
					if supCount == sIdx then
						return gi
					end
				end
			end
			return nil
		end

		local gIdx = resolveSupportGemIdx(grp, params.socketIdx, params.gemIdx)
		if gIdx and gIdx >= 1 and gIdx <= #grp.gemList then
			grp.gemList[gIdx] = gemInst
		else
			t_insert(grp.gemList, gemInst)
		end
		skillsTab:ProcessSocketGroup(grp)
		recordUndo("skillsTab")
		rebuildBuild()
		return { state = buildFullState(), delta = computeDeltaFromOutputs(beforeSnap, build.calcsTab.mainOutput) }

	elseif action == "swap_support" then
		local beforeSnap = snapshotOutput()
		local grp = getGroup(params.groupIdx)
		local function findSup(sIdx, gIdx)
			local eg = tonumber(gIdx)
			if eg and grp.gemList[eg] then return eg end
			local sn = tonumber(sIdx)
			if not sn or sn < 1 then return nil end
			local supCount = 0
			for gi, g in ipairs(grp.gemList or {}) do
				local ge = g.gemData and g.gemData.grantedEffect
				if (ge and ge.support) or (g.gemData and g.gemData.tags and g.gemData.tags.support) then
					supCount = supCount + 1
					if supCount == sn then return gi end
				end
			end
			return nil
		end
		local a = findSup(params.socketA, params.gemIdxA)
		local b = findSup(params.socketB, params.gemIdxB)
		if not a or not b or not grp.gemList[a] or not grp.gemList[b] then
			error("Invalid gem indices for swap_support")
		end
		grp.gemList[a], grp.gemList[b] = grp.gemList[b], grp.gemList[a]
		skillsTab:ProcessSocketGroup(grp)
		recordUndo("skillsTab")
		rebuildBuild()
		return { state = buildFullState(), delta = computeDeltaFromOutputs(beforeSnap, build.calcsTab.mainOutput) }

	elseif action == "remove_support" then
		local beforeSnap = snapshotOutput()
		local grp = getGroup(params.groupIdx)
		local gIdx = tonumber(params.gemIdx)
		if not gIdx and params.socketIdx then
			local sn = tonumber(params.socketIdx)
			local supCount = 0
			for gi, g in ipairs(grp.gemList or {}) do
				local ge = g.gemData and g.gemData.grantedEffect
				if (ge and ge.support) or (g.gemData and g.gemData.tags and g.gemData.tags.support) then
					supCount = supCount + 1
					if supCount == sn then gIdx = gi; break end
				end
			end
		end
		if not gIdx or not grp.gemList[gIdx] then
			error("Invalid gemIdx for remove_support")
		end
		t_remove(grp.gemList, gIdx)
		skillsTab:ProcessSocketGroup(grp)
		recordUndo("skillsTab")
		rebuildBuild()
		return { state = buildFullState(), delta = computeDeltaFromOutputs(beforeSnap, build.calcsTab.mainOutput) }

	elseif action == "adjust_gem" then
		local beforeSnap = snapshotOutput()
		local grp = getGroup(params.groupIdx)
		local gIdx = tonumber(params.gemIdx)
		local g = gIdx and grp.gemList[gIdx]
		if not g then error("Gem not found at index " .. tostring(params.gemIdx)) end
		if params.level ~= nil then g.level = m_max(1, m_min(40, m_floor(tonumber(params.level) or g.level or 1))) end
		if params.quality ~= nil then g.quality = m_max(0, m_min(30, m_floor(tonumber(params.quality) or 0))) end
		if params.count ~= nil then g.count = m_max(1, m_min(99, m_floor(tonumber(params.count) or 1))) end
		if params.enabled ~= nil then g.enabled = params.enabled == true end
		skillsTab:ProcessSocketGroup(grp)
		recordUndo("skillsTab")
		rebuildBuild()
		return { state = buildFullState(), delta = computeDeltaFromOutputs(beforeSnap, build.calcsTab.mainOutput) }

	elseif action == "toggle_full_dps" then
		local beforeSnap = snapshotOutput()
		local grp = getGroup(params.groupIdx)
		if params.enabled ~= nil then
			grp.includeInFullDPS = params.enabled == true
		else
			grp.includeInFullDPS = not (grp.includeInFullDPS == true)
		end
		recordUndo("skillsTab")
		rebuildBuild()
		return { state = buildFullState(), delta = computeDeltaFromOutputs(beforeSnap, build.calcsTab.mainOutput) }

	elseif action == "set_count" then
		local beforeSnap = snapshotOutput()
		local grp = getGroup(params.groupIdx)
		local c = m_max(1, m_min(99, m_floor(tonumber(params.count) or 1)))
		if grp.source ~= nil then
			grp.groupCount = c
		else
			local updatedAny = false
			for _, g in ipairs(grp.gemList or {}) do
				local ge = (g.gemData and g.gemData.grantedEffect) or g.grantedEffect
				local isSup = (ge and ge.support == true) or (g.gemData and g.gemData.tags and g.gemData.tags.support == true)
				if not isSup then
					g.count = c
					updatedAny = true
				end
			end
			if not updatedAny then
				grp.groupCount = c
			end
		end
		skillsTab:ProcessSocketGroup(grp)
		recordUndo("skillsTab")
		rebuildBuild()
		return { state = buildFullState(), delta = computeDeltaFromOutputs(beforeSnap, build.calcsTab.mainOutput) }

	elseif action == "cycle_weapon_set" then
		local beforeSnap = snapshotOutput()
		local grp = getGroup(params.groupIdx)
		if skillsTab.IsSocketGroupWeaponSetLocked and skillsTab:IsSocketGroupWeaponSetLocked(grp) then
			error("Weapon set is locked by item/weapon slot")
		end
		local s1 = grp.set1 ~= false
		local s2 = grp.set2 ~= false
		if s1 and s2 then
			grp.set1 = true
			grp.set2 = false
		elseif s1 and not s2 then
			grp.set1 = false
			grp.set2 = true
		else
			grp.set1 = true
			grp.set2 = true
		end
		skillsTab:ProcessSocketGroup(grp)
		recordUndo("skillsTab")
		rebuildBuild()
		return { state = buildFullState(), delta = computeDeltaFromOutputs(beforeSnap, build.calcsTab.mainOutput) }

	elseif action == "add_skill" then
		local beforeSnap = snapshotOutput()
		local gemData = params.gemId and build.data.gems[params.gemId]
		if not gemData and params.gemName then
			local q = params.gemName:lower()
			for _, gd in pairs(build.data.gems or {}) do
				if gd.name and gd.name:lower() == q then
					gemData = gd
					break
				end
			end
		end
		if not gemData then
			error("Active/Spirit gem not found: " .. tostring(params.gemId or params.gemName))
		end
		local lvl = params.level and m_max(1, m_min(40, m_floor(tonumber(params.level) or 1))) or skillsTab:ProcessGemLevel(gemData)
		local qual = params.quality and m_max(0, m_min(30, m_floor(tonumber(params.quality) or 0))) or (skillsTab.defaultGemQuality or 0)
		local gemInst = {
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
		local newGroup = {
			label = "",
			enabled = true,
			includeInFullDPS = false,
			set1 = true,
			set2 = true,
			gemList = { gemInst },
		}
		t_insert(skillsTab.socketGroupList, newGroup)
		local newIdx = #skillsTab.socketGroupList
		skillsTab:ProcessSocketGroup(newGroup)
		recordUndo("skillsTab")
		rebuildBuild()
		return {
			state = buildFullState(),
			delta = computeDeltaFromOutputs(beforeSnap, build.calcsTab.mainOutput),
			groupIdx = newIdx,
		}

	elseif action == "delete_skill" then
		local beforeSnap = snapshotOutput()
		local grp, idx = getGroup(params.groupIdx)
		if grp.source ~= nil then
			error("Cannot delete item/weapon/tree granted skill group: " .. tostring(grp.source))
		end
		t_remove(skillsTab.socketGroupList, idx)
		if build.mainSocketGroup == idx then
			build.mainSocketGroup = m_max(1, m_min(#skillsTab.socketGroupList, idx - 1))
		elseif build.mainSocketGroup > idx then
			build.mainSocketGroup = build.mainSocketGroup - 1
		end
		recordUndo("skillsTab")
		rebuildBuild()
		return { state = buildFullState(), delta = computeDeltaFromOutputs(beforeSnap, build.calcsTab.mainOutput) }

	elseif action == "list_active_gems" then
		local showBeta = params.showBeta == true
		local search = params.search or ""
		local gemsOut = {}
		for gemId, gemData in pairs(build.data.gems or {}) do
			local ge = gemData.grantedEffect
			local beta = isBetaGem(gemData)
			if ge and not ge.support and not ge.fromItem and not ge.fromTree and not gemData.uniqueTriggered
				and (showBeta or not beta) then
				local tags = {}
				for tag, on in pairs(gemData.tags or {}) do
					if on then t_insert(tags, tag) end
				end
				t_sort(tags)
				local blob = (gemData.name .. " " .. (gemData.gemType or "") .. " " .. (gemData.gemFamily or "") .. " " .. (gemData.weaponRequirements or "") .. " " .. table.concat(tags, " ")):lower()
				if matchesSearch(blob, search) then
					local reqLvl = (ge.levels and ge.levels[1] and ge.levels[1].levelRequirement) or 1
					local spiritCost = getGrantedEffectSpiritCost(ge, 1)
					local isSpirit = (spiritCost > 0)
						or (gemData.tags and (gemData.tags.persistent == true or gemData.tags.meta == true))
						or (ge.skillTypes and SkillType and SkillType.HasReservation and ge.skillTypes[SkillType.HasReservation] == true)
						or false
					t_insert(gemsOut, {
						gemId = gemId,
						grantedEffectId = gemData.grantedEffectId,
						name = gemData.name,
						color = gemAttrColor(gemData, ge),
						reqLevel = safeNum(reqLvl, 1),
						spiritCost = spiritCost,
						isSpirit = isSpirit,
						tags = asArray(tags),
						gemFamily = gemData.gemFamily or gemData.gemType or "",
						weaponRequirements = gemData.weaponRequirements or nil,
						description = stripColor(ge.description or ""),
						isBeta = beta,
					})
				end
			end
		end
		t_sort(gemsOut, function(a, b)
			return a.name:lower() < b.name:lower()
		end)
		return { gems = asArray(gemsOut) }

	elseif action == "list_supports" then
		local grp, targetIdx = getGroup(params.groupIdx)
		if grp.noSupports then
			return {
				groupIdx = targetIdx,
				total = 0,
				supports = asArray({}),
			}
		end
		local showBeta = params.showBeta == true
		local search = params.search or ""
		local limit = tonumber(params.limit) or 80

		local prevMain = build.mainSocketGroup
		local targetWs = (skillsTab.GetSocketGroupWeaponSet and skillsTab:GetSocketGroupWeaponSet(grp)) or getActiveWeaponSet()
		local supportsOut = {}

		local function addGemFamilies(set, gd, ge)
			if gd and gd.gemFamily then
				if type(gd.gemFamily) == "table" then
					for _, fam in ipairs(gd.gemFamily) do
						if fam and fam ~= "" then set[fam] = true end
					end
				elseif type(gd.gemFamily) == "string" and gd.gemFamily ~= "" then
					set[gd.gemFamily] = true
				end
			end
			if ge and ge.gemFamily then
				if type(ge.gemFamily) == "table" then
					for _, fam in ipairs(ge.gemFamily) do
						if fam and fam ~= "" then set[fam] = true end
					end
				elseif type(ge.gemFamily) == "string" and ge.gemFamily ~= "" then
					set[ge.gemFamily] = true
				end
			end
			if ge and ge.plusVersionOf and ge.plusVersionOf ~= "" then
				set["plus:" .. tostring(ge.plusVersionOf)] = true
			end
			if ge and ge.id and ge.id ~= "" then
				set["geid:" .. tostring(ge.id)] = true
			end
		end

		local function hasGemFamilyConflict(set, gd, ge)
			if gd and gd.gemFamily then
				if type(gd.gemFamily) == "table" then
					for _, fam in ipairs(gd.gemFamily) do
						if fam and fam ~= "" and set[fam] then return true end
					end
				elseif type(gd.gemFamily) == "string" and gd.gemFamily ~= "" and set[gd.gemFamily] then
					return true
				end
			end
			if ge and ge.gemFamily then
				if type(ge.gemFamily) == "table" then
					for _, fam in ipairs(ge.gemFamily) do
						if fam and fam ~= "" and set[fam] then return true end
					end
				elseif type(ge.gemFamily) == "string" and ge.gemFamily ~= "" and set[ge.gemFamily] then
					return true
				end
			end
			if ge and ge.plusVersionOf and ge.plusVersionOf ~= "" then
				if set["plus:" .. tostring(ge.plusVersionOf)] or set["geid:" .. tostring(ge.plusVersionOf)] then
					return true
				end
			end
			if ge and ge.id and ge.id ~= "" then
				if set["plus:" .. tostring(ge.id)] then
					return true
				end
			end
			return false
		end

		local okList, listErr = pcall(function()
			local mainSkill, targetPlayer, calcFunc, baseOut
			local mainEnv = build.calcsTab and build.calcsTab.mainEnv
			if targetIdx == prevMain and mainEnv and mainEnv.weaponSet == targetWs then
				targetPlayer = mainEnv.player
				mainSkill = targetPlayer and targetPlayer.mainSkill
				calcFunc, baseOut = build.calcsTab.calcs.getMiscCalculator(build)
				if build.calcsTab.mainOutput then
					baseOut = build.calcsTab.mainOutput
				end
			else
				build.mainSocketGroup = targetIdx
				local targetEnv = build.calcsTab.calcs.initEnv(build, "CALCULATOR", { mainSocketGroup = targetIdx, weaponSet = targetWs })
				if targetEnv then
					build.calcsTab.calcs.perform(targetEnv)
					targetPlayer = targetEnv.player
					mainSkill = targetPlayer and targetPlayer.mainSkill
				end
				calcFunc, baseOut = build.calcsTab.calcs.getMiscCalculator(build)
				if targetPlayer and targetPlayer.output then
					baseOut = targetPlayer.output
				end
			end

			-- Enrich equipped gems with family-exclusivity check (cannot socket two supports of same gemFamily in one skill)
			if mainSkill and calcFunc and baseOut then
				local baseMetrics = extractMetrics(baseOut, mainSkill)
				local arch = detectBuildArchetype(baseOut, mainSkill)
				local equipped = {}
				local equippedFamilies = {}
				local replaceGemIdx = tonumber(params.gemIdx)
				if not replaceGemIdx and params.socketIdx then
					local sn = tonumber(params.socketIdx)
					if sn and sn >= 1 then
						local sc = 0
						for gi, g in ipairs(grp.gemList or {}) do
							local ge = g.gemData and g.gemData.grantedEffect
							if (ge and ge.support) or (g.gemData and g.gemData.tags and g.gemData.tags.support) then
								sc = sc + 1
								if sc == sn then replaceGemIdx = gi; break end
							end
						end
					end
				end
				for gi, g in ipairs(grp.gemList or {}) do
					if g.gemId then equipped[g.gemId] = true end
					if g.nameSpec then equipped[g.nameSpec] = true end
					if gi ~= replaceGemIdx then
						local gd = g.gemData
						local ge = (gd and gd.grantedEffect) or g.grantedEffect
						addGemFamilies(equippedFamilies, gd, ge)
					end
				end
				local charLevel = build.characterLevel or 1
				local prevGemInSlot = replaceGemIdx and grp.gemList[replaceGemIdx] or nil
				local slotIdx = replaceGemIdx or (#grp.gemList + 1)
				local fastOpts = { nodeAlloc = true, requirementsItems = true, requirementsGems = true }
				local evalOverride = { mainSocketGroup = targetIdx, weaponSet = targetWs }

				local okLoop, loopErr = pcall(function()
					for gemId, gemData in pairs(build.data.gems or {}) do
						local ge = gemData.grantedEffect
						local beta = isBetaGem(gemData)
						local famConflict = hasGemFamilyConflict(equippedFamilies, gemData, ge)
						if ge and ge.support and not ge.fromItem and not ge.fromTree
							and (showBeta or not beta)
							and not famConflict
							and not equipped[gemId] and not equipped[gemData.name] then
							local reqLvl = (ge.levels and ge.levels[1] and ge.levels[1].levelRequirement) or 1
							if reqLvl <= charLevel + 20 and calcLib.canGrantedEffectSupportActiveSkill(ge, mainSkill) then
								local tags = {}
								for tag, on in pairs(gemData.tags or {}) do
									if on then t_insert(tags, tag) end
								end
								t_sort(tags)
								local blob = (gemData.name .. " " .. (ge.description or "") .. " " .. table.concat(tags, " ")):lower()
								if matchesSearch(blob, search) then
									local lvl = skillsTab:ProcessGemLevel(gemData)
									local qual = skillsTab.defaultGemQuality or 0
									grp.gemList[slotIdx] = {
										gemId = gemId,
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
									local ok, out = pcall(calcFunc, evalOverride, false, fastOpts)
									grp.gemList[slotIdx] = prevGemInSlot
									if ok and out then
										local d = computeDeltaFromOutputs(baseMetrics, out)
										d.compareLines = buildCompareLines(baseOut, out, targetPlayer)
										t_insert(supportsOut, {
											gemId = gemId,
											name = gemData.name,
											color = gemAttrColor(gemData, ge),
											level = lvl,
											quality = qual,
											isBeta = beta,
											dpsPct = d.dpsPct,
											dpsDelta = d.dps,
											hitDpsPct = d.hitDpsPct,
											dotDpsPct = d.dotDpsPct,
											bleedDpsPct = d.bleedDpsPct,
											bleedDamagePct = d.bleedDamagePct,
											poisonMaxPct = d.poisonMaxPct,
											ehpPct = d.ehpPct,
											lifePct = d.lifePct,
											armourPct = d.armourPct,
											evasionPct = d.evasionPct,
											esPct = d.esPct,
											score = scoreDeltaForArchetype(d, arch, baseMetrics, "overall"),
											delta = d,
											description = ge.description or "",
											tags = asArray(tags),
										})
									end
								end
							end
						end
					end
				end)
				grp.gemList[slotIdx] = prevGemInSlot
				if not okLoop then error(loopErr) end
			end
		end)
		build.mainSocketGroup = prevMain
		if not okList then error(listErr) end

		t_sort(supportsOut, function(a, b)
			local sa = a.score or 0
			local sb = b.score or 0
			if sa ~= sb then return sa > sb end
			return a.name < b.name
		end)

		local total = #supportsOut
		if limit and limit > 0 and total > limit then
			local trimmed = {}
			for i = 1, limit do trimmed[i] = supportsOut[i] end
			supportsOut = trimmed
		end

		-- Enrich the returned top supports with full PoB2 gem tooltip metadata (cached)
		for _, sup in ipairs(supportsOut) do
			local gd = build.data.gems[sup.gemId]
			local ge = gd and gd.grantedEffect
			if ge then
				local meta = describeGemMetadata(gd, ge, sup.level, sup.quality)
				sup.costMultiplier = meta.costMultiplier
				sup.reqLevel = meta.reqLevel
				sup.reqStr = meta.reqStr
				sup.reqDex = meta.reqDex
				sup.reqInt = meta.reqInt
				sup.statLines = meta.statLines
				if (sup.description or "") == "" then
					sup.description = meta.description
				end
			end
		end

		return {
			groupIdx = targetIdx,
			total = total,
			supports = asArray(supportsOut),
		}

	elseif action == "suggest_skills" then
		local showBeta = params.showBeta == true
		local search = params.search or ""
		local category = (params.category or "all"):lower() -- "all" | "active" | "spirit"
		local limit = tonumber(params.limit) or 30
		local ws = getActiveWeaponSet()
		local itemsTab = build.itemsTab
		local mainSlot = itemsTab and itemsTab.slots and itemsTab.slots[weaponSetSlotName("Weapon 1", ws)]
		local offSlot = itemsTab and itemsTab.slots and itemsTab.slots[weaponSetSlotName("Weapon 2", ws)]
		local mainWeapon = mainSlot and mainSlot.selItemId and mainSlot.selItemId > 0 and itemsTab.items[mainSlot.selItemId] or nil
		local offWeapon = offSlot and offSlot.selItemId and offSlot.selItemId > 0 and itemsTab.items[offSlot.selItemId] or nil

		local mainType = mainWeapon and mainWeapon.base and mainWeapon.base.type or nil
		local mainSub = mainWeapon and mainWeapon.base and mainWeapon.base.subType or nil
		local offType = offWeapon and offWeapon.base and offWeapon.base.type or nil
		local offSub = offWeapon and offWeapon.base and offWeapon.base.subType or nil
		local offBaseName = offWeapon and (offWeapon.baseName or (offWeapon.base and offWeapon.base.name)) or ""
		local offBaseLow = offBaseName:lower()

		local function isQuarterstaff(t, sub)
			return (t == "Staff" and sub == "Warstaff") or t == "Quarterstaff"
		end
		local function isMartial(t, sub)
			if not t then return false end
			return t == "Bow" or t == "Crossbow" or isQuarterstaff(t, sub) or t == "Spear"
				or t == "Talisman" or t == "Dagger" or t == "Claw" or t == "Flail"
				or t:find("Sword", 1, true) ~= nil or t:find("Mace", 1, true) ~= nil or t:find("Axe", 1, true) ~= nil
		end
		local function isMeleeMartial(t, sub)
			return isMartial(t, sub) and t ~= "Bow" and t ~= "Crossbow"
		end
		local function isWeaponCompatible(reqStr)
			if not reqStr or reqStr == "" then return true end
			for clause in reqStr:gmatch("[^,]+") do
				local c = clause:lower():match("^%s*(.-)%s*$")
				if c == "bow" and mainType == "Bow" then return true
				elseif c == "crossbow" and mainType == "Crossbow" then return true
				elseif c == "quarterstaff" and isQuarterstaff(mainType, mainSub) then return true
				elseif c == "spear" and mainType == "Spear" then return true
				elseif c == "talisman" and mainType == "Talisman" then return true
				elseif c == "dagger" and (mainType == "Dagger" or offType == "Dagger") then return true
				elseif c == "dual daggers" and mainType == "Dagger" and offType == "Dagger" then return true
				elseif c == "dagger & parrying shield" and mainType == "Dagger" and offType == "Shield" then return true
				elseif c == "one hand mace" and (mainType == "One Hand Mace" or offType == "One Hand Mace") then return true
				elseif c == "two hand mace" and mainType == "Two Hand Mace" then return true
				elseif c == "one hand axe" and (mainType == "One Hand Axe" or offType == "One Hand Axe") then return true
				elseif c == "two hand axe" and mainType == "Two Hand Axe" then return true
				elseif c == "one hand sword" and (mainType == "One Hand Sword" or offType == "One Hand Sword") then return true
				elseif c == "two hand sword" and mainType == "Two Hand Sword" then return true
				elseif c == "dual swords" and mainType == "One Hand Sword" and offType == "One Hand Sword" then return true
				elseif c == "claw" and (mainType == "Claw" or offType == "Claw") then return true
				elseif c == "flail" and (mainType == "Flail" or offType == "Flail") then return true
				elseif c == "wand" and (mainType == "Wand" or offType == "Wand") then return true
				elseif c == "staff" and (mainType == "Staff" and mainSub ~= "Warstaff") then return true
				elseif c == "sceptre" and (mainType == "Sceptre" or offType == "Sceptre") then return true
				elseif c == "focus" and offType == "Focus" then return true
				elseif c == "quiver" and offType == "Quiver" then return true
				elseif c == "buckler" and ((offType == "Shield" and offSub == "Evasion") or offBaseLow:find("buckler", 1, true) ~= nil) then return true
				elseif c == "tower shield" and (offType == "Shield" and (offSub == "Armour" or offBaseLow:find("tower shield", 1, true) ~= nil)) then return true
				elseif c == "crest shield" and (offType == "Shield" and (offSub == "Armour/Energy Shield" or offBaseLow:find("crest shield", 1, true) ~= nil)) then return true
				elseif (c == "shield" or c == "any shield" or c == "armoured shield") and offType == "Shield" then return true
				elseif c == "unarmed" and mainWeapon == nil then return true
				elseif c == "any martial weapon" and isMartial(mainType, mainSub) then return true
				elseif c == "any non-talisman martial weapon" and isMartial(mainType, mainSub) and mainType ~= "Talisman" then return true
				elseif c == "any melee martial weapon" and isMeleeMartial(mainType, mainSub) then return true
				elseif c == "any melee martial weapon or unarmed" and (mainWeapon == nil or isMeleeMartial(mainType, mainSub)) then return true
				elseif c == "any non-talisman melee martial weapon" and isMeleeMartial(mainType, mainSub) and mainType ~= "Talisman" then return true
				end
			end
			return false
		end

		local equippedNames = {}
		local equippedIds = {}
		for _, grp in ipairs(skillsTab.socketGroupList or {}) do
			for _, g in ipairs(grp.gemList or {}) do
				if g.gemId then equippedIds[g.gemId] = true end
				if g.nameSpec then equippedNames[g.nameSpec:lower()] = true end
			end
		end

		-- Collect supports from current main group so active skill comparisons are apples-to-apples
		local mainGrp = skillsTab.socketGroupList and skillsTab.socketGroupList[build.mainSocketGroup or 1]
		local mainSupports = {}
		if mainGrp then
			for _, g in ipairs(mainGrp.gemList or {}) do
				local ge = (g.gemData and g.gemData.grantedEffect) or g.grantedEffect
				if ge and ge.support and g.enabled ~= false then
					t_insert(mainSupports, g)
				end
			end
		end

		local calcFunc, baseOut = getStudioItemMiscCalculator(ws)
		local baseMetrics = extractMetrics(baseOut)
		local arch = detectBuildArchetype(baseOut, build.calcsTab.mainEnv and build.calcsTab.mainEnv.player and build.calcsTab.mainEnv.player.mainSkill)
		local charLevel = build.characterLevel or 1
		local suggestions = {}

		if calcFunc and baseOut then
			local tempIdx = #skillsTab.socketGroupList + 1
			local fastOpts = { nodeAlloc = true, requirementsItems = true, requirementsGems = true }

			for gemId, gemData in pairs(build.data.gems or {}) do
				local ge = gemData.grantedEffect
				local beta = isBetaGem(gemData)
				if ge and not ge.support and not ge.fromItem and not ge.fromTree and not gemData.uniqueTriggered
					and (showBeta or not beta)
					and not equippedIds[gemId] and not equippedNames[(gemData.name or ""):lower()] then
					local reqLvl = (ge.levels and ge.levels[1] and ge.levels[1].levelRequirement) or 1
					if reqLvl <= charLevel + 10 and isWeaponCompatible(gemData.weaponRequirements) then
						local spiritCost = getGrantedEffectSpiritCost(ge, 1)
						local isSpirit = (spiritCost > 0)
							or (gemData.tags and (gemData.tags.persistent == true or gemData.tags.meta == true))
							or (ge.skillTypes and SkillType and SkillType.HasReservation and ge.skillTypes[SkillType.HasReservation] == true)
							or false

						local catOk = (category == "all")
							or (category == "spirit" and isSpirit)
							or (category == "active" and not isSpirit)

						-- For non-spirit active skills: if player has a martial weapon (e.g. Bow), prioritize weapon-matching skills over unrelated spells unless searching or weapon is caster/none
						if catOk and not isSpirit and search == "" and isMartial(mainType, mainSub) then
							local hasWeaponReq = gemData.weaponRequirements ~= nil and gemData.weaponRequirements ~= ""
							local isUtilityActive = gemData.gemType == "Mark" or gemData.gemType == "Banner" or gemData.gemType == "Warcry"
							if not hasWeaponReq and not isUtilityActive then
								catOk = false
							end
						end

						if catOk then
							local tags = {}
							for tag, on in pairs(gemData.tags or {}) do
								if on then t_insert(tags, tag) end
							end
							t_sort(tags)
							local blob = (gemData.name .. " " .. (gemData.gemType or "") .. " " .. (gemData.gemFamily or "") .. " " .. (ge.description or "") .. " " .. table.concat(tags, " ")):lower()
							if matchesSearch(blob, search) then
								local lvl = skillsTab:ProcessGemLevel(gemData)
								local qual = skillsTab.defaultGemQuality or 0
								local gemInst = {
									gemId = gemId,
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
								local tempGroup = {
									label = "",
									enabled = true,
									includeInFullDPS = false,
									set1 = true,
									set2 = true,
									gemList = { gemInst },
								}
								if not isSpirit then
									for _, sg in ipairs(mainSupports) do
										t_insert(tempGroup.gemList, copyTable(sg, true))
									end
								end
								local ok, out = pcall(function()
									skillsTab.socketGroupList[tempIdx] = tempGroup
									skillsTab:ProcessSocketGroup(tempGroup)
									local override = isSpirit
										and { weaponSet = ws }
										or { mainSocketGroup = tempIdx, weaponSet = ws }
									return calcFunc(override, false, fastOpts)
								end)
								skillsTab.socketGroupList[tempIdx] = nil

								if ok and out then
									local d = computeDeltaFromOutputs(baseMetrics, out)
									d.compareLines = buildCompareLines(baseOut, out, build.calcsTab.mainEnv and build.calcsTab.mainEnv.player)
									local mOut = extractMetrics(out)
									local score = scoreDeltaForArchetype(d, arch, baseMetrics, "overall")
									if isSpirit then
										score = score + d.evasionPct * 0.15 + d.armourPct * 0.15 + d.esPct * 0.15
									end
									-- Keep useful spirit buffs (any positive gain or utility buff) and active skills with real DPS or buff impact
									if isSpirit or mOut.combinedDps > 0 or d.dpsPct > 0 or d.ehpPct > 0 then
										t_insert(suggestions, {
											gemId = gemId,
											grantedEffectId = gemData.grantedEffectId,
											name = gemData.name,
											color = gemAttrColor(gemData, ge),
											level = lvl,
											quality = qual,
											reqLevel = safeNum(reqLvl, 1),
											isBeta = beta,
											isSpirit = isSpirit,
											spiritCost = getGrantedEffectSpiritCost(ge, lvl),
											gemType = gemData.gemType or "",
											gemFamily = gemData.gemFamily or gemData.gemType or "",
											weaponRequirements = gemData.weaponRequirements or nil,
											description = stripColor(ge.description or ""),
											tags = asArray(tags),
											hitDps = mOut.hitDps,
											dotDps = mOut.dotDps,
											bleedDps = mOut.bleedDps,
											combinedDps = mOut.combinedDps,
											dpsPct = d.dpsPct,
											hitDpsPct = d.hitDpsPct,
											dotDpsPct = d.dotDpsPct,
											bleedDpsPct = d.bleedDpsPct,
											poisonMaxPct = d.poisonMaxPct,
											ehpPct = d.ehpPct,
											lifePct = d.lifePct,
											armourPct = d.armourPct,
											evasionPct = d.evasionPct,
											esPct = d.esPct,
											delta = d,
											score = score,
										})
									end
								end
							end
						end
					end
				end
			end
		end

		t_sort(suggestions, function(a, b)
			if a.score ~= b.score then return a.score > b.score end
			if a.combinedDps ~= b.combinedDps then return a.combinedDps > b.combinedDps end
			return a.name < b.name
		end)

		local total = #suggestions
		if limit and limit > 0 and total > limit then
			local trimmed = {}
			for i = 1, limit do trimmed[i] = suggestions[i] end
			suggestions = trimmed
		end

		for _, sug in ipairs(suggestions) do
			local gd = build.data.gems[sug.gemId]
			local ge = gd and gd.grantedEffect
			if ge then
				local meta = describeGemMetadata(gd, ge, sug.level, sug.quality)
				sug.statLines = meta.statLines
				if (sug.description or "") == "" then
					sug.description = meta.description
				end
			else
				sug.statLines = asArray({})
			end
		end

		return {
			category = category,
			weaponType = mainType or "Unarmed",
			total = total,
			skills = asArray(suggestions),
		}
	else
		error("Unknown skill_action: " .. tostring(action))
	end
end

-- =========================================================================
-- 9B. PASSIVE SKILL TREE RPC HANDLERS
-- =========================================================================

local function treeNodeTypeCode(t)
	if t == "Keystone" then return "K"
	elseif t == "Notable" then return "N"
	elseif t == "Socket" then return "J"
	elseif t == "Mastery" then return "M"
	elseif t == "ClassStart" or t == "AscendClassStart" then return "C"
	else return "S"
	end
end

local function collectAllocIds(spec)
	local ids = {}
	for id in pairs(spec.allocNodes or {}) do
		t_insert(ids, id)
	end
	t_sort(ids)
	return ids
end

local function getEffectiveNodePath(spec, node)
	if not node then return nil end
	if node.intuitiveLeapLikesAffecting and #node.intuitiveLeapLikesAffecting > 0 then
		return { node }
	end
	if spec.GetEffectiveAllocationPath then
		local ep = spec:GetEffectiveAllocationPath(node)
		if ep and #ep > 0 then return ep end
	end
	if node.path and #node.path > 0 then
		return node.path
	end
	return nil
end

local QUEST_REWARD_UNLOCKS = {
	["candlemass' essence"] = "Act 1 — Ogham Manor: Defeat Candlemass, the Living Rite (+20 Max Life)",
	["head of the winter wolf"] = "Act 1 — Clearfell: Defeat Beira of the Rotten Pack (+10% Cold Res)",
	["gembloom skull"] = "Act 1 — Freythorn: Defeat The King in the Mists (+30 Spirit)",
	["sisters of garukhan"] = "Act 2 — Spires of Deshar: Interact with the Sisters of Garukhan Shrine (+10% Lightning Res)",
	["clan relics"] = "Act 2 — Valley of the Titans: Socket Kabala & Sun Clan Relics at the Altar",
	["the flame core"] = "Act 3 — Jiquani's Machinarium: Defeat Blackjaw, the Remnant (+10% Fire Res)",
	["gemrot skull"] = "Act 3 — The Azak Bog: Defeat Ignagduk, the Bog Witch (+30 Spirit)",
	["venom draught"] = "Act 3 — The Venom Crypts: Deliver Corpsewade's Venom Phial to Servi in Ziggurat Encampment",
	["eye of hinekora"] = "Act 4 — Karui Archipelago: Complete the Act 4 island side-boss/shrine quest",
	["tattoo of ngamahu"] = "Act 4 — Karui Archipelago: Complete the Act 4 island side-boss/shrine quest",
	["tattoo of tawhoa"] = "Act 4 — Karui Archipelago: Complete the Act 4 island side-boss/shrine quest",
	["tattoo of tasalio"] = "Act 4 — Karui Archipelago: Complete the Act 4 island side-boss/shrine quest",
	["karui lesson"] = "Act 4 — Karui Archipelago: Complete the Act 4 island side-boss/shrine quest",
	["goddess of justice"] = "Act 4 — Karui Archipelago: Complete the Act 4 island side-boss/shrine quest",
	["gemcrust skull"] = "Act 5 / Cruel Campaign: Defeat the Act 5 / Cruel Spirit & Life side-bosses",
	["mysterious vial"] = "Act 5 / Cruel Campaign: Defeat the Act 5 / Cruel Spirit & Life side-bosses",
	["uhtred's boon"] = "Endgame / Expedition & Campaign Interlude Boon quest reward",
	["vorana's boon"] = "Endgame / Expedition & Campaign Interlude Boon quest reward",
	["medved's boon"] = "Endgame / Expedition & Campaign Interlude Boon quest reward",
}

local function describeNodeUnlockInfo(node, tree, spec)
	if not node then return nil end
	local curAsc = spec and spec.curAscendClassName or "None"
	local recipeArr = (node.recipe and #node.recipe > 0) and asArray(node.recipe) or nil

	-- 1. Campaign Quest Reward nodes
	if node.isQuestReward == true then
		local lowName = tostring(node.dn or node.name or ""):lower()
		local where = QUEST_REWARD_UNLOCKS[lowName]
		if not where then
			for k, v in pairs(QUEST_REWARD_UNLOCKS) do
				if lowName:find(k, 1, true) then
					where = v
					break
				end
			end
		end
		return {
			locked = not (spec and spec.allocNodes and spec.allocNodes[node.id] ~= nil),
			kind = "quest",
			title = "Campaign Quest Reward",
			where = where or "Campaign Permanent Quest Reward — unlocked by completing its Act side-quest / boss",
			recipe = recipeArr,
		}
	end

	-- 2. Hidden / Prerequisite unlockConstraint nodes (e.g. Oracle "The Unseen Path")
	if node.unlockConstraint then
		local uc = node.unlockConstraint
		local reqNodes = uc.nodes or {}
		local reqNames = {}
		local unlocked = true
		for _, reqId in ipairs(reqNodes) do
			local reqNode = (spec and spec.nodes and spec.nodes[reqId]) or (tree and tree.nodes and tree.nodes[reqId])
			t_insert(reqNames, "'" .. ((reqNode and (reqNode.dn or reqNode.name)) or ("Node " .. tostring(reqId))) .. "'")
			if not (spec and spec.allocNodes and spec.allocNodes[reqId]) then
				unlocked = false
			end
		end
		local ascReq = uc.ascendancy
		if ascReq and ascReq ~= "" and curAsc ~= ascReq then
			unlocked = false
		end
		local whereParts = {}
		if ascReq and ascReq ~= "" then
			t_insert(whereParts, tostring(ascReq) .. " Ascendancy")
		end
		if #reqNames > 0 then
			t_insert(whereParts, "allocate " .. table.concat(reqNames, " + "))
		end
		local whereText = (#whereParts > 0)
			and ("Requires " .. table.concat(whereParts, " + ") .. " to reveal & allocate")
			or "Locked hidden passive — requires specific Ascendancy or Keystone prerequisite"
		return {
			locked = not unlocked,
			kind = "constraint",
			title = unlocked and "Unlocked Hidden Passive" or "Locked Hidden Passive",
			where = whereText,
			recipe = recipeArr,
		}
	end

	-- 3. VariantRequirement / Smith of Kitava / Warband nodes
	if node.variantRequirement or node.applyToArmour then
		local visible = true
		if node.variantRequirement and spec and spec.IsNodeVariantVisible then
			local okV, resV = pcall(spec.IsNodeVariantVisible, spec, node)
			visible = okV and resV == true
		elseif node.applyToArmour then
			visible = (curAsc == "Smith of Kitava")
		end
		local whereText = node.applyToArmour
			and "Requires Smith of Kitava 'Smith's Masterwork' (Normal Body Armour)"
			or "Requires matching Ascendancy & selecting the corresponding Warband / Weapon Mastery variant"
		return {
			locked = not visible,
			kind = "variant",
			title = node.applyToArmour and "Smith's Masterwork Passive" or "Variant-Locked Passive",
			where = whereText,
			recipe = recipeArr,
		}
	end

	-- 4. Ascendancy nodes
	if node.ascendancyName and node.ascendancyName ~= "" then
		local isLocked = (curAsc ~= node.ascendancyName)
		return {
			locked = isLocked,
			kind = "ascendancy",
			title = "Ascendancy Passive (" .. tostring(node.ascendancyName) .. ")",
			where = "Ascendancy Passive (" .. tostring(node.ascendancyName) .. ") — Unlock points in Trial of the Sekhemas (Act 2 Djinn Barya: Floors 1/2/3/4) or Trial of Chaos (Act 3 Inscribed Ultimatum: 4/7/10 Rooms + Trialmaster)",
			recipe = recipeArr,
		}
	end

	-- 5. Anoint-Only vs Tree-Connected Anointable Notables
	if recipeArr then
		local hasConnections = (node.linked and #node.linked > 0) or (node.connections and #node.connections > 0) or (node.out and #node.out > 0)
		local recipeText = table.concat(node.recipe, " + ")
		if node.isBlighted or not hasConnections then
			return {
				locked = true,
				kind = "anoint_only",
				title = "Anoint-Only Notable",
				where = "Anoint-Only Notable — Instill on your Amulet using 3 Distilled Emotions (" .. recipeText .. ") dropped from Delirium Encounters, or via Megalomaniac / From Nothing / Controlled Metamorphosis Jewel",
				recipe = recipeArr,
			}
		else
			return {
				locked = false,
				kind = "anointable",
				title = "Anointable Notable",
				where = "Can also be Anointed on Amulet via Delirium Instilling: " .. recipeText,
				recipe = recipeArr,
			}
		end
	end

	return nil
end

function methods.get_tree_data(params)
	local spec = build.spec
	if not spec or not spec.tree then
		error("Passive tree unavailable")
	end
	local tree = spec.tree
	local minX, maxX = math.huge, -math.huge
	local minY, maxY = math.huge, -math.huge
	local emitted = {}
	local nodesOut = {}

	for id, node in pairs(spec.nodes or {}) do
		if node and not node.isOnlyImage and node.type ~= "OnlyImage" and not node.isProxy
			and type(node.x) == "number" and type(node.y) == "number" then
			local rx = m_floor(node.x + 0.5)
			local ry = m_floor(node.y + 0.5)
			if rx < minX then minX = rx end
			if rx > maxX then maxX = rx end
			if ry < minY then minY = ry end
			if ry > maxY then maxY = ry end
			emitted[id] = node
			local gid = (type(node.group) == "table" and node.group.id) or node.g or nil
			local unlockInfo = describeNodeUnlockInfo(node, tree, spec)
			local nodeEntry = {
				id = id,
				x = rx,
				y = ry,
				t = treeNodeTypeCode(node.type),
				dn = node.dn or "",
				asc = node.ascendancyName or nil,
				alloc = spec.allocNodes[id] ~= nil,
				start = (node.type == "ClassStart" or node.type == "AscendClassStart"),
				isAscStart = node.isAscendancyStart == true,
				attr = node.isAttribute == true,
				icon = node.icon or nil,
				group = gid,
				orbit = node.orbit or node.o or 0,
				orbitIndex = node.orbitIndex or node.oidx or 0,
				size = node.size or nil,
				sd = asArray(node.sd or {}),
			}
			if node.isQuestReward == true then
				nodeEntry.isQuest = true
			end
			if node.recipe and #node.recipe > 0 then
				nodeEntry.recipe = asArray(node.recipe)
			end
			if unlockInfo then
				if unlockInfo.locked then
					nodeEntry.locked = true
				end
				if unlockInfo.locked or unlockInfo.kind == "quest" or unlockInfo.kind == "anoint_only" or unlockInfo.kind == "constraint" or unlockInfo.kind == "variant" then
					nodeEntry.unlockHint = unlockInfo.where
				end
			end
			t_insert(nodesOut, nodeEntry)
		end
	end

	if minX == math.huge then
		minX, maxX, minY, maxY = 0, 0, 0, 0
	end

	local function findConnectionOrbit(nodeA, nodeB)
		local idB = nodeB.id
		if nodeA.connections then
			for _, conn in ipairs(nodeA.connections) do
				if conn.id == idB then
					return conn.orbit or 0
				end
			end
		end
		local idA = nodeA.id
		if nodeB.connections then
			for _, conn in ipairs(nodeB.connections) do
				if conn.id == idA then
					return -(conn.orbit or 0)
				end
			end
		end
		return 0
	end

	local seenEdge = {}
	local edgesOut = {}
	local function addEdge(id, oid, node, other)
		if not oid or oid == id or not other or node.ascendancyName ~= other.ascendancyName then
			return
		end
		local a = id < oid and id or oid
		local b = id < oid and oid or id
		local row = seenEdge[a]
		if not row then
			row = {}
			seenEdge[a] = row
		end
		if not row[b] then
			row[b] = true
			local nodeA = emitted[a]
			local nodeB = emitted[b]
			local connOrbit = findConnectionOrbit(nodeA, nodeB)
			local edgeAsc = nodeA.ascendancyName or nodeB.ascendancyName or nil
			t_insert(edgesOut, {
				a = a,
				b = b,
				orbit = connOrbit,
				asc = edgeAsc,
			})
		end
	end

	for id, node in pairs(emitted) do
		if node.linked then
			for _, other in ipairs(node.linked) do
				local oid = other and other.id
				if oid and emitted[oid] then
					addEdge(id, oid, node, other)
				end
			end
		elseif node.connections then
			for _, conn in ipairs(node.connections) do
				local oid = conn and conn.id
				local other = oid and emitted[oid]
				if other then
					addEdge(id, oid, node, other)
				end
			end
		elseif node.out then
			for _, oidStr in ipairs(node.out) do
				local oid = tonumber(oidStr)
				local other = oid and emitted[oid]
				if other then
					addEdge(id, oid, node, other)
				end
			end
		end
	end

	local groupsOut = {}
	for gid, g in pairs(tree.groups or {}) do
		if type(g) == "table" and not g.isProxy and g.background then
			t_insert(groupsOut, {
				id = gid,
				x = g.x or 0,
				y = g.y or 0,
				bg = {
					image = g.background.image,
					offsetX = g.background.offsetX or 0,
					offsetY = g.background.offsetY or 0,
					isHalfImage = g.background.isHalfImage ~= nil,
				},
			})
		end
	end

	local classesOut = {}
	for cid, cls in pairs(tree.classes or {}) do
		local ascOut = {}
		for aid, asc in pairs(cls.classes or {}) do
			local ascBg = nil
			if asc.background then
				ascBg = {
					image = asc.background.image,
					x = asc.background.x or 0,
					y = asc.background.y or 0,
					width = asc.background.width or 0,
					height = asc.background.height or 0,
				}
			end
			t_insert(ascOut, {
				id = aid,
				name = asc.name or "None",
				startNodeId = asc.startNodeId,
				background = ascBg,
			})
		end
		t_sort(ascOut, function(a, b) return a.id < b.id end)
		local clsBg = nil
		if cls.background then
			clsBg = {
				image = cls.background.image,
				x = cls.background.x or 0,
				y = cls.background.y or 0,
				width = cls.background.width or 0,
				height = cls.background.height or 0,
				bgWidth = (cls.background.bg and cls.background.bg.width) or cls.background.bgWidth or 0,
				bgHeight = (cls.background.bg and cls.background.bg.height) or cls.background.bgHeight or 0,
				activeWidth = (cls.background.active and cls.background.active.width) or cls.background.activeWidth or 0,
				activeHeight = (cls.background.active and cls.background.active.height) or cls.background.activeHeight or 0,
			}
		end
		t_insert(classesOut, {
			id = cid,
			name = cls.name or "",
			startNodeId = cls.startNodeId,
			background = clsBg,
			ascendancies = asArray(ascOut),
		})
	end
	t_sort(classesOut, function(a, b) return a.id < b.id end)

	local pointsUsed, ascPointsUsed = spec:CountAllocNodes()
	local treeSum = serializeTreeSummary()
	return {
		scaleImage = tree.scaleImage or 1,
		treeVersion = treeSum.treeVersion,
		orbitRadii = asArray(tree.orbitRadii or {}),
		bounds = { minX = minX, maxX = maxX, minY = minY, maxY = maxY },
		nodes = asArray(nodesOut),
		edges = asArray(edgesOut),
		groups = asArray(groupsOut),
		allocIds = asArray(collectAllocIds(spec)),
		jewels = treeSum.jewels,
		classId = spec.curClassId,
		className = spec.curClassName or "",
		ascendClassId = spec.curAscendClassId or 0,
		ascendClassName = spec.curAscendClassName or "None",
		pointsUsed = pointsUsed or 0,
		ascPointsUsed = ascPointsUsed or 0,
		classes = asArray(classesOut),
	}
end

function methods.get_tree_node_detail(params)
	local spec = build.spec
	local nodeId = tonumber(params.nodeId)
	local node = spec and spec.nodes and nodeId and spec.nodes[nodeId]
	if not node then
		error("Tree node not found: " .. tostring(params.nodeId))
	end
	local previewDelta = (params.previewDelta ~= false)
	local isAlloc = spec.allocNodes[nodeId] ~= nil
	local pathNodes = {}
	local pathIds = {}

	if not isAlloc then
		local ep = getEffectiveNodePath(spec, node)
		if ep then
			for _, pn in ipairs(ep) do
				t_insert(pathNodes, pn)
				t_insert(pathIds, pn.id)
			end
		end
	else
		if node.type ~= "ClassStart" and node.type ~= "AscendClassStart" then
			local deps = node.depends or { node }
			for _, dn in ipairs(deps) do
				if spec.allocNodes[dn.id] then
					t_insert(pathNodes, dn)
					t_insert(pathIds, dn.id)
				end
			end
		end
	end

	local delta = nil
	if previewDelta and #pathNodes > 0 then
		local ws = getActiveWeaponSet()
		local calcFunc, baseOut = getStudioTreeMiscCalculator()
		if calcFunc and baseOut then
			local baseSnap = extractMetrics(baseOut)
			local nodeSet = {}
			for _, n in ipairs(pathNodes) do
				nodeSet[n] = true
			end
			local override = isAlloc
				and { removeNodes = nodeSet, weaponSet = ws }
				or { addNodes = nodeSet, weaponSet = ws }
			local ok, resOut = pcall(calcFunc, override, false)
			if ok and resOut then
				delta = computeDeltaFromOutputs(baseSnap, resOut)
				delta.compareLines = buildCompareLines(baseOut, resOut, build.calcsTab.mainEnv and build.calcsTab.mainEnv.player)
			end
		end
	end

	local pathNodesOut = {}
	for _, pn in ipairs(pathNodes) do
		t_insert(pathNodesOut, {
			id = pn.id,
			dn = pn.dn or "",
			type = pn.type or "Normal",
			sd = asArray(pn.sd or {}),
		})
	end

	local unlockInfo = describeNodeUnlockInfo(node, spec.tree, spec)
	return {
		id = node.id,
		dn = node.dn or "",
		name = node.dn or "",
		type = node.type or "Normal",
		asc = node.ascendancyName or nil,
		alloc = isAlloc,
		sd = asArray(node.sd or {}),
		pathIds = asArray(pathIds),
		pathNodeIds = asArray(pathIds),
		pathNodes = asArray(pathNodesOut),
		pathCost = #pathIds,
		delta = delta,
		unlockInfo = unlockInfo,
	}
end

function methods.toggle_tree_node(params)
	local spec = build.spec
	local nodeId = tonumber(params.nodeId)
	local node = spec and spec.nodes and nodeId and spec.nodes[nodeId]
	if not node then
		error("Tree node not found: " .. tostring(params.nodeId))
	end
	local beforeSnap = snapshotOutput()
	if spec.allocNodes[nodeId] then
		if node.type == "ClassStart" or node.type == "AscendClassStart" then
			error("Cannot deallocate class or ascendancy start node")
		end
		spec:DeallocNode(node)
	else
		local ep = getEffectiveNodePath(spec, node)
		if not ep or #ep == 0 then
			error("Node is not reachable from current passive tree: " .. tostring(node.dn or nodeId))
		end
		local savedOverrides = {}
		if spec.hashOverrides then
			for _, pn in ipairs(ep) do
				if spec.hashOverrides[pn.id] then
					savedOverrides[pn.id] = spec.hashOverrides[pn.id]
				end
			end
		end
		if not node.path and node.intuitiveLeapLikesAffecting and #node.intuitiveLeapLikesAffecting > 0 then
			if node.isMultipleChoiceVariant and not (spec.hashOverrides and spec.hashOverrides[node.id]) and node.options and node.options[1] then
				spec:SwitchVariantNode(node.id, node.options[1].effectId)
			end
			node.alloc = true
			node.allocMode = (node.ascendancyName or node.type == "Keystone" or node.type == "Socket" or node.containJewelSocket) and 0 or (spec.allocMode or 0)
			spec.allocNodes[node.id] = node
			if spec.BuildAllDependsAndPaths then
				spec:BuildAllDependsAndPaths()
			end
		else
			spec:AllocNode(node)
		end
		local restoredAny = false
		for nid, ovNode in pairs(savedOverrides) do
			spec.hashOverrides[nid] = ovNode
			if spec.nodes and spec.nodes[nid] and spec.nodes[nid] ~= ovNode then
				if spec.ReplaceNode then
					spec:ReplaceNode(spec.nodes[nid], ovNode)
				else
					spec.nodes[nid] = ovNode
				end
			end
			if spec.allocNodes and spec.allocNodes[nid] then
				spec.allocNodes[nid] = spec.nodes[nid] or ovNode
			end
			restoredAny = true
		end
		if restoredAny and spec.BuildAllDependsAndPaths then
			spec:BuildAllDependsAndPaths()
		end
	end
	recordUndo("spec")
	rebuildBuild()
	local pointsUsed, ascPointsUsed = spec:CountAllocNodes()
	return {
		state = buildFullState(),
		delta = computeDeltaFromOutputs(beforeSnap, build.calcsTab.mainOutput),
		allocIds = asArray(collectAllocIds(spec)),
		pointsUsed = pointsUsed or 0,
		ascPointsUsed = ascPointsUsed or 0,
	}
end

function methods.rank_tree_nodes(params)
	local spec = build.spec
	if not spec or not spec.nodes then
		error("Passive tree unavailable")
	end
	local maxDist
	if params.maxDist == nil then
		maxDist = 8
	else
		local md = tonumber(params.maxDist)
		maxDist = (md and md > 0) and md or nil
	end
	local focus = tostring(params.focus or "combined"):lower()
	local search = params.search or ""
	local limit = tonumber(params.limit) or 35
	local perPoint = (params.perPoint ~= false)
	local curAscName = spec.curAscendClassName

	local candidates = {}
	for id, node in pairs(spec.nodes) do
		if node and not spec.allocNodes[id]
			and not node.isOnlyImage and node.type ~= "OnlyImage"
			and type(node.x) == "number" and type(node.y) == "number"
			and (node.type == "Notable" or node.type == "Keystone") then
			local ascOk = (not node.ascendancyName) or (curAscName and node.ascendancyName == curAscName)
			if ascOk then
				local ep = getEffectiveNodePath(spec, node)
				if ep and #ep > 0 and (not maxDist or #ep <= maxDist) then
					local blob = ((node.dn or "") .. " " .. table.concat(node.sd or {}, " ") .. " " .. (node.ascendancyName or "")):lower()
					if matchesSearch(blob, search) then
						t_insert(candidates, { node = node, path = ep, pathCost = #ep })
					end
				end
			end
		end
	end

	local ws = getActiveWeaponSet()
	local calcFunc, baseOut = getStudioTreeMiscCalculator()
	local mainSkill = build.calcsTab and build.calcsTab.mainEnv and build.calcsTab.mainEnv.player and build.calcsTab.mainEnv.player.mainSkill
	local arch = detectBuildArchetype(baseOut or (build.calcsTab and build.calcsTab.mainOutput), mainSkill)

	local ranked = {}
	if calcFunc and baseOut then
		local baseSnap = extractMetrics(baseOut, mainSkill)
		-- Keep nodeAlloc = false so override.addNodes is freshly evaluated every call!
		local fastOpts = { requirementsItems = true, requirementsGems = true, skills = true }
		local COMPLEX_NODE_MODS = {
			GemProperty = true,
			ExtraSkill = true,
			HollowPalm = true,
			EffectOfBonusesFromWand = true,
			EffectOfBonusesFromFocus = true,
			AdditionalRingSlot = true,
			CannotGainSpiritFromEquipment = true,
		}
		local function pathNeedsFullEval(pathNodes)
			for _, pn in ipairs(pathNodes) do
				if pn.type == "Keystone" or pn.dn == "Necromantic Talisman" then
					return true
				end
				if pn.grantedSkills and #pn.grantedSkills > 0 then
					return true
				end
				if pn.modList then
					for _, m in ipairs(pn.modList) do
						if type(m) == "table" and m.name and COMPLEX_NODE_MODS[m.name] then
							return true
						end
					end
				end
			end
			return false
		end

		for _, cand in ipairs(candidates) do
			local node = cand.node
			local pathSet = {}
			local pathIds = {}
			for _, pn in ipairs(cand.path) do
				pathSet[pn] = true
				t_insert(pathIds, pn.id)
			end
			local evalOpts = pathNeedsFullEval(cand.path) and nil or fastOpts
			local ok, resOut = pcall(calcFunc, { addNodes = pathSet, weaponSet = ws }, false, evalOpts)
			if ok and resOut then
				local d = computeDeltaFromOutputs(baseSnap, resOut)
				local cost = m_max(1, cand.pathCost)
				local rawScore = scoreDeltaForArchetype(d, arch, baseSnap, focus)
				local score = perPoint and (rawScore / cost) or rawScore

				t_insert(ranked, {
					id = node.id,
					dn = node.dn or "",
					name = node.dn or "",
					type = node.type or "Notable",
					asc = node.ascendancyName or nil,
					pathCost = cand.pathCost,
					pathIds = asArray(pathIds),
					pathNodeIds = asArray(pathIds),
					sd = asArray(node.sd or {}),
					delta = d,
					dpsPct = d.dpsPct,
					hitDpsPct = d.hitDpsPct,
					dotDpsPct = d.dotDpsPct,
					bleedDpsPct = d.bleedDpsPct,
					bleedDps = d.bleedDps,
					bleedDamagePct = d.bleedDamagePct,
					bleedChance = d.bleedChance,
					bleedDuration = d.bleedDuration,
					poisonMaxPct = d.poisonMaxPct,
					ehpPct = d.ehpPct,
					lifePct = d.lifePct,
					armourPct = d.armourPct,
					evasionPct = d.evasionPct,
					esPct = d.esPct,
					dpsPctPerPt = d.dpsPct / cost,
					hitDpsPctPerPt = d.hitDpsPct / cost,
					dotDpsPctPerPt = d.dotDpsPct / cost,
					bleedDpsPctPerPt = (d.bleedDpsPct or 0) / cost,
					ehpPctPerPt = d.ehpPct / cost,
					lifePctPerPt = d.lifePct / cost,
					armourPctPerPt = d.armourPct / cost,
					evasionPctPerPt = d.evasionPct / cost,
					esPctPerPt = d.esPct / cost,
					score = score,
				})
			end
		end
	end

	t_sort(ranked, function(a, b)
		if a.score ~= b.score then return a.score > b.score end
		if a.pathCost ~= b.pathCost then return a.pathCost < b.pathCost end
		return a.dn < b.dn
	end)

	local total = #ranked
	if limit and limit > 0 and total > limit then
		local trimmed = {}
		for i = 1, limit do trimmed[i] = ranked[i] end
		ranked = trimmed
	end

	return {
		focus = focus,
		archetype = arch,
		maxDist = maxDist or 0,
		perPoint = perPoint,
		total = total,
		nodes = asArray(ranked),
	}
end

methods.get_tree_graph = methods.get_tree_data

function methods.set_class_ascendancy(params)
	local spec = build.spec
	if not spec or not spec.tree then
		error("Passive tree unavailable")
	end
	local beforeSnap = snapshotOutput()
	if params.level ~= nil then
		local lvl = m_max(1, m_min(100, m_floor(tonumber(params.level) or build.characterLevel or 1)))
		build.characterLevel = lvl
		if build.configTab and build.configTab.UpdateLevel then
			pcall(build.configTab.UpdateLevel, build.configTab)
		end
	end
	local specChanged = false
	if params.classId ~= nil then
		local cid = tonumber(params.classId)
		if not cid or not spec.tree.classes[cid] then
			error("Invalid classId: " .. tostring(params.classId))
		end
		if cid ~= spec.curClassId then
			spec:SelectClass(cid)
			specChanged = true
		end
	end
	if params.ascendClassId ~= nil then
		local aid = tonumber(params.ascendClassId)
		if aid == nil or not (spec.curClass and spec.curClass.classes and spec.curClass.classes[aid]) then
			error("Invalid ascendClassId: " .. tostring(params.ascendClassId))
		end
		if aid ~= spec.curAscendClassId then
			spec:SelectAscendClass(aid)
			specChanged = true
		end
	end
	if specChanged then
		recordUndo("spec")
	end
	rebuildBuild()
	return {
		state = buildFullState(),
		delta = computeDeltaFromOutputs(beforeSnap, build.calcsTab.mainOutput),
	}
end

-- =========================================================================
-- 9C. BUILD & CHARACTER IMPORT RPC HANDLERS
-- =========================================================================

local function saveCurrentBuildToDisk(cleanName)
	local clean = sanitizeBuildName(cleanName)
	if not clean then
		error("Invalid build name")
	end
	local path = "Builds/" .. clean .. ".xml"
	if build.calcsTab then
		build.calcsTab.mainOutput = build.calcsTab.mainOutput or {}
		build.calcsTab.mainOutput.SkillDPS = build.calcsTab.mainOutput.SkillDPS or {}
		build.calcsTab.calcsOutput = build.calcsTab.calcsOutput or build.calcsTab.mainOutput
	end
	local xmlText = build:SaveDB(path)
	if not xmlText then
		error("Failed to serialize build XML")
	end
	writeFileAtomic(path, xmlText)
	build.dbFileName = path
	build.buildName = clean
	currentBuildName = clean
	build:ResetModFlags()
	return path
end

function methods.import_build_xml(params)
	local xmlText = params.xml
	if type(xmlText) ~= "string" or xmlText:match("^%s*$") then
		error("Empty build XML")
	end
	local cleanName = (params.name and sanitizeBuildName(params.name)) or "Imported"
	if GlobalCache and GlobalCache.cachedData then
		wipeGlobalCache()
	end
	local headlessXml = xmlText:gsub('viewMode="PLANNER"', 'viewMode="ITEMS"'):gsub('viewMode="SKILL_SLOTS"', 'viewMode="ITEMS"')
	loadBuildFromXML(headlessXml, cleanName)
	build.viewMode = "ITEMS"
	build.buildName = cleanName
	build.dbFileName = "Builds/" .. cleanName .. ".xml"
	currentBuildName = cleanName
	catalogScoreCache = { rev = -1, entries = {} }
	runesScoreCache = { rev = -1, entries = {} }
	skillStatsCache = { rev = -1, ws = -1, groups = {} }
	studioItemCalcCache = { rev = -1, byWs = {} }
	studioTreeCalcCache = { rev = -1, byWs = {} }
	stashScoreCache = { rev = -1, ws = -1, entries = {} }
	statWeightsCache = { rev = -1, ws = -1, data = nil }
	studioConditionOverrides = {}
	resetStudioCondUndoStacks()
	studioUndoLog = {}
	studioRedoLog = {}
	rebuildBuild()
	for _, k in ipairs({ "itemsTab", "spec", "skillsTab", "configTab" }) do
		local tab = getUndoTargetTab(k)
		if tab and tab.ResetUndo then
			pcall(tab.ResetUndo, tab)
		end
	end
	local savedPath = nil
	if params.save then
		savedPath = saveCurrentBuildToDisk(cleanName)
	end
	return {
		state = buildFullState(),
		name = currentBuildName,
		saved = savedPath ~= nil,
		path = savedPath,
	}
end


function methods.import_poe2_character(params)
	local charData = params.charData
	if type(charData) == "table" and type(charData.character) == "table" then
		charData = charData.character
	end
	if type(charData) ~= "table" then
		error("Missing or invalid charData table")
	end

	-- Normalize optional arrays/tables expected by ImportTab
	charData.name = charData.name or params.name or "Imported"
	charData.league = charData.league or "Standard"
	charData.level = tonumber(charData.level) or 1
	charData.jewels = charData.jewels or {}
	charData.equipment = charData.equipment or {}
	charData.skills = charData.skills or {}
	if type(charData.passives) == "table" then
		charData.passives.hashes = charData.passives.hashes or {}
		charData.passives.specialisations = charData.passives.specialisations or {}
		charData.passives.skill_overrides = charData.passives.skill_overrides or {}
		charData.passives.jewel_data = charData.passives.jewel_data or {}
		charData.passives.quest_stats = charData.passives.quest_stats or {}
	end

	if params.newBuild ~= false then
		if GlobalCache and GlobalCache.cachedData then
			wipeGlobalCache()
		end
		newBuild()
		runCallback("OnFrame")
		build.viewMode = "ITEMS"
	end

	if params.importTree ~= false and type(charData.passives) == "table" then
		local ok, err = pcall(function()
			build.importTab:ImportPassiveTreeAndJewels(charData)
		end)
		if not ok then
			error("ImportPassiveTreeAndJewels failed: " .. tostring(err))
		end
		if build.calcsTab and build.calcsTab.BuildOutput then
			pcall(build.calcsTab.BuildOutput, build.calcsTab)
		end
	end

	if params.importItems ~= false then
		local ok, err = pcall(function()
			build.importTab:ImportItemsAndSkills(charData)
		end)
		if not ok then
			error("ImportItemsAndSkills failed: " .. tostring(err))
		end
		local guessed = build.importTab.GuessMainSocketGroup and build.importTab:GuessMainSocketGroup()
		if guessed and guessed >= 1 then
			build.mainSocketGroup = guessed
		end
	end

	if tonumber(charData.level) then
		build.characterLevel = m_max(1, m_min(100, m_floor(tonumber(charData.level))))
		if build.configTab and build.configTab.UpdateLevel then
			pcall(build.configTab.UpdateLevel, build.configTab)
		end
	end

	local cleanName = sanitizeBuildName(params.name or charData.name or "Imported") or "Imported"
	build.viewMode = "ITEMS"
	build.buildName = cleanName
	build.dbFileName = "Builds/" .. cleanName .. ".xml"
	currentBuildName = cleanName
	catalogScoreCache = { rev = -1, entries = {} }
	runesScoreCache = { rev = -1, entries = {} }
	skillStatsCache = { rev = -1, ws = -1, groups = {} }
	studioItemCalcCache = { rev = -1, byWs = {} }
	studioTreeCalcCache = { rev = -1, byWs = {} }
	stashScoreCache = { rev = -1, ws = -1, entries = {} }
	statWeightsCache = { rev = -1, ws = -1, data = nil }
	studioConditionOverrides = {}
	resetStudioCondUndoStacks()
	studioUndoLog = {}
	studioRedoLog = {}
	rebuildBuild()
	for _, k in ipairs({ "itemsTab", "spec", "skillsTab", "configTab" }) do
		local tab = getUndoTargetTab(k)
		if tab and tab.ResetUndo then
			pcall(tab.ResetUndo, tab)
		end
	end

	local savedPath = nil
	if params.save then
		savedPath = saveCurrentBuildToDisk(cleanName)
	end
	return {
		state = buildFullState(),
		name = currentBuildName,
		saved = savedPath ~= nil,
		path = savedPath,
	}
end

-- =========================================================================
-- 9D. CONFIGURATION, CUSTOM MODIFIERS, BUILD EXPORT & DEBUG AUDIT RPCs
-- =========================================================================

local CONFIG_BOOL_KEYS = {
	usePowerCharges = true,
	useFrenzyCharges = true,
	useEnduranceCharges = true,
	conditionFullLife = true,
	conditionLowLife = true,
	conditionFullEnergyShield = true,
	conditionMoving = true,
	conditionStationary = true,
	conditionHitRecently = true,
	conditionCritRecently = true,
	conditionKilledRecently = true,
	conditionUsedSkillRecently = true,
	conditionLeeching = true,
	conditionEnemyIgnited = true,
	conditionEnemyShocked = true,
	conditionEnemyChilled = true,
	conditionEnemyFrozen = true,
	conditionEnemyPoisoned = true,
	conditionEnemyBleeding = true,
	conditionBleedAggravated = true,
	conditionEnemyMoving = true,
	conditionEnemyBlinded = true,
	conditionEnemyIntimidated = true,
	conditionEnemyMaimed = true,
	conditionEnemyInPresence = true,
}

local CONFIG_NUM_KEYS = {
	enemyLevel = true,
	enemyDistance = true,
	enemyFireResist = true,
	enemyColdResist = true,
	enemyLightningResist = true,
	enemyChaosResist = true,
	enemyPhysicalReduction = true,
	enemyArmour = true,
	enemyEvasion = true,
	overridePowerCharges = true,
	overrideFrenzyCharges = true,
	overrideEnduranceCharges = true,
	multiplierRage = true,
	multiplierWitheredStackCount = true,
}

local function getActiveConfigSet()
	local cfgTab = build and build.configTab
	if not cfgTab then return nil, nil end
	local set = cfgTab.configSets and cfgTab.activeConfigSetId and cfgTab.configSets[cfgTab.activeConfigSetId]
	return cfgTab, set
end

local function readCustomModsText(cfgTab, configSet)
	local parts = {}
	if configSet and configSet.customModsList then
		for _, block in ipairs(configSet.customModsList) do
			if block.enabled ~= false and type(block.text) == "string" and block.text ~= "" then
				t_insert(parts, block.text)
			end
		end
	end
	if #parts > 0 then
		return table.concat(parts, "\n")
	end
	return (cfgTab and cfgTab.input and cfgTab.input.customMods) or ""
end

local function writeCustomModsText(cfgTab, configSet, text)
	local str = tostring(text or "")
	if cfgTab and cfgTab.input then
		cfgTab.input.customMods = str
	end
	if configSet then
		configSet.customModsList = { { title = "Default", enabled = true, text = str } }
	end
end

local function parseCustomModsLineStatus(text)
	local out = {}
	if type(text) ~= "string" or text == "" then
		return asArray(out)
	end
	for rawLine in text:gmatch("([^\n]+)") do
		local stripped = stripColor(rawLine):match("^%s*(.-)%s*$")
		if stripped ~= "" and not stripped:match("^#") and not stripped:match("^//") then
			local mods, extra = modLib.parseMod(stripped)
			local ok = (mods ~= nil and extra == nil)
			t_insert(out, {
				line = stripped,
				ok = ok,
				extra = extra or nil,
			})
		end
	end
	return asArray(out)
end

function methods.get_config_options()
	local cfgTab, configSet = getActiveConfigSet()
	if not cfgTab or not cfgTab.input then
		error("Config tab unavailable")
	end
	local inp = cfgTab.input
	local ph = cfgTab.placeholder or {}
	local mainEnv = build.calcsTab and build.calcsTab.mainEnv
	local mainOut = build.calcsTab and build.calcsTab.mainOutput
	local presenceRadius = safeNum(mainOut and mainOut.PresenceRadiusMetres, 4)
	local effDist = safeNum(inp.enemyDistance or ph.enemyDistance, 20)
	local inPresence = (mainEnv and mainEnv.player and mainEnv.player.modDB and mainEnv.player.modDB:GetCondition("EnemyInPresence")) == true
	local customText = readCustomModsText(cfgTab, configSet)
	local statVal = inp.conditionStationary
	local isStationary = (statVal == true) or (type(statVal) == "number" and statVal > 0)

	local values = {
		enemyIsBoss = inp.enemyIsBoss or "None",
		enemyLevel = inp.enemyLevel,
		enemyDistance = inp.enemyDistance,
		enemyFireResist = inp.enemyFireResist,
		enemyColdResist = inp.enemyColdResist,
		enemyLightningResist = inp.enemyLightningResist,
		enemyChaosResist = inp.enemyChaosResist,
		enemyPhysicalReduction = inp.enemyPhysicalReduction,
		enemyArmour = inp.enemyArmour,
		enemyEvasion = inp.enemyEvasion,

		usePowerCharges = inp.usePowerCharges == true,
		overridePowerCharges = inp.overridePowerCharges,
		useFrenzyCharges = inp.useFrenzyCharges == true,
		overrideFrenzyCharges = inp.overrideFrenzyCharges,
		useEnduranceCharges = inp.useEnduranceCharges == true,
		overrideEnduranceCharges = inp.overrideEnduranceCharges,
		multiplierRage = inp.multiplierRage,

		conditionFullLife = inp.conditionFullLife == true,
		conditionLowLife = inp.conditionLowLife == true,
		conditionFullEnergyShield = inp.conditionFullEnergyShield == true,
		conditionMoving = inp.conditionMoving == true,
		conditionStationary = isStationary,
		conditionHitRecently = inp.conditionHitRecently == true,
		conditionCritRecently = inp.conditionCritRecently == true,
		conditionKilledRecently = inp.conditionKilledRecently == true,
		conditionUsedSkillRecently = inp.conditionUsedSkillRecently == true,
		conditionLeeching = inp.conditionLeeching == true,

		conditionEnemyIgnited = inp.conditionEnemyIgnited == true,
		conditionEnemyShocked = inp.conditionEnemyShocked == true,
		conditionEnemyChilled = inp.conditionEnemyChilled == true,
		conditionEnemyFrozen = inp.conditionEnemyFrozen == true,
		conditionEnemyPoisoned = inp.conditionEnemyPoisoned == true,
		conditionEnemyBleeding = inp.conditionEnemyBleeding == true,
		conditionBleedAggravated = inp.conditionBleedAggravated == true,
		conditionEnemyMoving = inp.conditionEnemyMoving == true,
		conditionEnemyBlinded = inp.conditionEnemyBlinded == true,
		conditionEnemyIntimidated = inp.conditionEnemyIntimidated == true,
		conditionEnemyMaimed = inp.conditionEnemyMaimed == true,
		conditionEnemyInPresence = inPresence,
		multiplierWitheredStackCount = inp.multiplierWitheredStackCount,

		customMods = customText,
	}

	local placeholders = {
		enemyLevel = ph.enemyLevel or cfgTab.enemyLevel or build.characterLevel or 82,
		enemyDistance = ph.enemyDistance or 20,
		enemyFireResist = ph.enemyFireResist or 0,
		enemyColdResist = ph.enemyColdResist or 0,
		enemyLightningResist = ph.enemyLightningResist or 0,
		enemyChaosResist = ph.enemyChaosResist or 0,
		enemyPhysicalReduction = ph.enemyPhysicalReduction or 0,
		enemyArmour = ph.enemyArmour or 0,
		enemyEvasion = ph.enemyEvasion or 0,
		presenceRadius = presenceRadius,
		effectiveDistance = effDist,
	}

	return {
		values = values,
		placeholders = placeholders,
		customModsLineStatus = parseCustomModsLineStatus(customText),
	}
end

local function applySingleConfigKey(cfgTab, configSet, k, v)
	local inp = cfgTab.input
	if k == "customMods" then
		writeCustomModsText(cfgTab, configSet, v or "")
		return
	end
	if k == "enemyIsBoss" then
		local s = tostring(v or "None")
		if s ~= "None" and s ~= "Boss" and s ~= "Pinnacle" and s ~= "Uber" then
			s = "None"
		end
		inp.enemyIsBoss = s
		return
	end
	if k == "conditionEnemyInPresence" then
		local on = (v == true)
		local pres = safeNum(build.calcsTab and build.calcsTab.mainOutput and build.calcsTab.mainOutput.PresenceRadiusMetres, 4)
		inp.enemyDistance = on and m_max(10, m_floor(pres * 5)) or m_max(60, m_floor(pres * 15 + 10))
		return
	end
	if k == "conditionStationary" then
		if v == true then
			inp.conditionStationary = 1
		elseif type(v) == "number" and v > 0 then
			inp.conditionStationary = v
		else
			inp.conditionStationary = nil
		end
		studioConditionOverrides["player:Stationary"] = nil
		return
	end
	if CONFIG_BOOL_KEYS[k] then
		local on = (v == true)
		inp[k] = on and true or nil
		-- Clear any studioConditionOverrides for this condition so ConfigTab stays authoritative
		if k == "conditionBleedAggravated" then
			studioConditionOverrides["enemy:BleedAggravated"] = nil
			studioConditionOverrides["player:BleedAggravated"] = nil
		else
			local eVar = k:match("^conditionEnemy(.+)$")
			if eVar then
				studioConditionOverrides["enemy:" .. eVar] = nil
			else
				local pVar = k:match("^condition(.+)$")
				if pVar then
					studioConditionOverrides["player:" .. pVar] = nil
				end
			end
		end
		return
	end
	if CONFIG_NUM_KEYS[k] then
		if v == nil or v == "" then
			inp[k] = nil
		else
			local num = tonumber(v)
			if num then
				if k == "enemyDistance" then
					num = m_max(0, m_min(120, num))
				elseif k == "multiplierWitheredStackCount" then
					num = m_max(0, m_min(10, m_floor(num)))
				elseif k == "enemyLevel" then
					num = m_max(1, m_min(100, m_floor(num)))
				end
				inp[k] = num
			else
				inp[k] = nil
			end
		end
		return
	end
	-- Generic fallback for any other native PoB2 ConfigTab input var
	if v == false or v == "" then
		inp[k] = nil
	else
		inp[k] = v
	end
end

function methods.set_config_option(params)
	local cfgTab, configSet = getActiveConfigSet()
	if not cfgTab or not cfgTab.input then
		error("Config tab unavailable")
	end
	local beforeSnap = snapshotOutput()
	if type(params.updates) == "table" then
		for k, v in pairs(params.updates) do
			applySingleConfigKey(cfgTab, configSet, tostring(k), v)
		end
	elseif params.key ~= nil then
		applySingleConfigKey(cfgTab, configSet, tostring(params.key), params.value)
	else
		error("Expected 'key' or 'updates' in set_config_option")
	end
	if cfgTab.UpdateLevel then
		pcall(cfgTab.UpdateLevel, cfgTab)
	end
	cfgTab:BuildModList()
	recordUndo("configTab")
	rebuildBuild()
	return {
		state = buildFullState(),
		delta = computeDeltaFromOutputs(beforeSnap, build.calcsTab.mainOutput),
		config = methods.get_config_options(),
	}
end

function methods.export_build_code()
	if build.calcsTab then
		build.calcsTab.mainOutput = build.calcsTab.mainOutput or {}
		build.calcsTab.mainOutput.SkillDPS = build.calcsTab.mainOutput.SkillDPS or {}
		build.calcsTab.calcsOutput = build.calcsTab.calcsOutput or build.calcsTab.mainOutput
	end
	local xmlText = build:SaveDB("code")
	if type(xmlText) ~= "string" or xmlText == "" then
		error("Failed to serialize build XML")
	end
	local compressed, compErr = Deflate(xmlText)
	if not compressed or #compressed == 0 then
		error("Failed to compress build XML: " .. tostring(compErr or "empty deflate output"))
	end
	local b64 = common and common.base64 and common.base64.encode(compressed)
	if not b64 or b64 == "" then
		error("Base64 encoder unavailable")
	end
	local code = b64:gsub("+", "-"):gsub("/", "_")
	return {
		name = currentBuildName,
		xml = xmlText,
		code = code,
	}
end

local function isIgnorableItemAuditLine(cleanLine)
	if not cleanLine or cleanLine == "" then return true end
	if cleanLine:match("^%-+$") then return true end
	if cleanLine == "Corrupted" or cleanLine == "Mirrored" or cleanLine == "Unmodifiable" or cleanLine == "Split" then
		return true
	end
	if cleanLine:match("^Grants Skill:") or cleanLine:match("^Allocates ") then
		return true
	end
	return false
end

function methods.debug_audit()
	local itemsTab = build.itemsTab
	local skillsTab = build.skillsTab
	local spec = build.spec
	local out = (build.calcsTab and build.calcsTab.mainOutput) or {}
	local mainEnv = build.calcsTab and build.calcsTab.mainEnv
	local mainSkill = mainEnv and mainEnv.player and mainEnv.player.mainSkill
	local ws = getActiveWeaponSet()

	local unsupportedMods = {}
	local totalUnsupported = 0
	local MAX_UNSUPPORTED = 150
	local function addUnsupported(source, category, line, reason)
		totalUnsupported = totalUnsupported + 1
		if #unsupportedMods < MAX_UNSUPPORTED then
			t_insert(unsupportedMods, {
				source = source,
				category = category,
				line = line,
				reason = reason,
			})
		end
	end

	-- 1. Scan EVERY equipped item (active weapon set + armour/jewellery/flasks/charms + active jewels)
	local equippedSlots = {}
	local equippedCount = 0
	local emptySocketSlots = {}
	local totalEmptySockets = 0
	local condOnList = {}
	local condOffList = {}
	local seenCondAudit = {}

	if itemsTab and itemsTab.slots then
		for slotName, slotObj in pairs(itemsTab.slots) do
			local isActiveSlot = true
			if slotName:match("^Flask ") or slotName:match("^Charm ") then
				isActiveSlot = (slotObj.active ~= false)
			end
			if slotObj.weaponSet and slotObj.weaponSet ~= ws then
				isActiveSlot = false
			end
			if slotObj.inactive then
				isActiveSlot = false
			end
			if slotObj.nodeId and not (spec and spec.allocNodes and spec.allocNodes[slotObj.nodeId]) then
				isActiveSlot = false
			end
			local itemId = slotObj.selItemId or 0
			local item = isActiveSlot and itemId > 0 and itemsTab.items[itemId] or nil
			if item then
				equippedCount = equippedCount + 1
				t_insert(equippedSlots, { slotName = slotName, item = item })

				-- Check empty rune / soul core sockets
				local sockLimit = m_max(item.itemSocketCount or 0, (item.base and item.base.socketLimit) or 0)
				if canHaveAugmentSockets(item) and sockLimit > 0 then
					local filled = 0
					for si = 1, (item.itemSocketCount or 0) do
						local rName = item.runes and item.runes[si]
						if rName and rName ~= "" and rName ~= "None" then
							filled = filled + 1
						end
					end
					if filled < sockLimit then
						local empty = sockLimit - filled
						totalEmptySockets = totalEmptySockets + empty
						t_insert(emptySocketSlots, s_format("%s (%d/%d)", slotName, filled, sockLimit))
					end
				end

				-- Check active vs inactive item conditions
				local conds = extractItemConditions(item)
				for _, c in ipairs(conds or {}) do
					if not seenCondAudit[c.id] then
						seenCondAudit[c.id] = true
						if c.active then
							t_insert(condOnList, c.label)
						else
							t_insert(condOffList, c.label)
						end
					end
				end

				-- Scan mod lines for unsupported / partial lines
				local srcLabel = s_format("%s: %s", slotName, item.title or item.name or item.baseName or "Item")
				local sections = {
					{ tag = "enchant", list = item.enchantModLines },
					{ tag = "rune", list = item.runeModLines },
					{ tag = "implicit", list = item.implicitModLines },
					{ tag = "explicit", list = item.explicitModLines },
				}
				for _, sec in ipairs(sections) do
					for _, ml in ipairs(sec.list or {}) do
						if ml and not ml.disabled and ml.line then
							local variantOk = (not item.CheckModLineVariant) or item:CheckModLineVariant(ml)
							if variantOk then
								local clean = stripColor(ml.line):gsub("%b{}", ""):match("^%s*(.-)%s*$")
								if not isIgnorableItemAuditLine(clean) then
									local hasMods = (ml.modList ~= nil and #ml.modList > 0)
									if ml.unsupported then
										addUnsupported(srcLabel, "item", clean, "Flagged unsupported (" .. sec.tag .. ")")
									elseif ml.extra and tostring(ml.extra):match("%S") then
										local reason = hasMods and ("Partial parse: " .. stripColor(tostring(ml.extra))) or ("Unparsed " .. sec.tag .. " modifier")
										addUnsupported(srcLabel, "item", clean, reason)
									elseif not hasMods then
										addUnsupported(srcLabel, "item", clean, "No modifiers parsed (" .. sec.tag .. ")")
									end
								end
							end
						end
					end
				end
			end
		end
	end

	-- 2. Scan EVERY allocated passive node
	local allocatedNodeCount = 0
	if spec and spec.allocNodes then
		for nid, node in pairs(spec.allocNodes) do
			if node then
				allocatedNodeCount = allocatedNodeCount + 1
				if node.unknown or node.extra or node.notSupported then
					local srcLabel = "Passive: " .. (node.dn or tostring(nid))
					for i, rawLine in ipairs(node.sd or {}) do
						local mInfo = node.mods and node.mods[i]
						if not (mInfo and (mInfo.combined or mInfo.isVariantName)) then
							local clean = stripColor(rawLine or ""):match("^%s*(.-)%s*$")
							if clean ~= "" then
								if not mInfo or not mInfo.list then
									addUnsupported(srcLabel, "passive", clean, "Unparsed passive stat")
								elseif mInfo.extra then
									addUnsupported(srcLabel, "passive", clean, "Partial parse: " .. stripColor(tostring(mInfo.extra)))
								end
							end
						end
					end
				end
			end
		end
	end

	-- 3. Scan active & support gems for missing gemData or unmapped stats
	local skillGroupCount = 0
	local zeroDpsSkills = {}
	if skillsTab and skillsTab.socketGroupList then
		skillGroupCount = #skillsTab.socketGroupList
		local serializedSkills = serializeSkills()
		for gIdx, grp in ipairs(skillsTab.socketGroupList) do
			if grp.enabled ~= false then
				local grpLabel = (grp.displayLabel and stripColor(grp.displayLabel)) or (grp.label ~= "" and grp.label) or ("Skill Group #" .. gIdx)
				for _, g in ipairs(grp.gemList or {}) do
					if g.enabled ~= false then
						local gd = g.gemData
						local ge = (gd and gd.grantedEffect) or g.grantedEffect
						if not gd and not ge and (g.nameSpec or "") ~= "" then
							addUnsupported("Skill: " .. grpLabel, "gem", g.nameSpec, "Gem data not found in PoB2 database")
						elseif ge and ge.statSets and build.data and build.data.describeStats and calcLib and calcLib.buildSkillInstanceStats then
							local fakeInst = { level = safeNum(g.level, 1), quality = safeNum(g.quality, 0), gemData = gd }
							local gemLabel = "Gem: " .. ((gd and gd.name) or g.nameSpec or ge.name or "Skill")
							for _, statSet in ipairs(ge.statSets) do
								local okSt, stats = pcall(calcLib.buildSkillInstanceStats, fakeInst, ge, statSet, false)
								if okSt and type(stats) == "table" then
									local okD, descriptions, lineMap = pcall(build.data.describeStats, stats, statSet.statDescriptionScope)
									if okD and type(descriptions) == "table" and type(lineMap) == "table" then
										for _, descLine in ipairs(descriptions) do
											local statId = lineMap[descLine]
											if statId and not (statSet.statMap and statSet.statMap[statId]) and not (build.data.skillStatMap and build.data.skillStatMap[statId]) then
												addUnsupported(gemLabel, "gem", stripColor(descLine), "Unmapped gem stat: " .. tostring(statId))
											end
										end
									end
								end
							end
						end
					end
				end

				-- Check for zero-DPS enabled attack/spell damaging skill groups
				local sGrp = serializedSkills.groups and serializedSkills.groups[gIdx]
				if sGrp and sGrp.activeGem and sGrp.combinedDps <= 0 and safeNum(sGrp.avgDamage) <= 0 then
					local tagSet = {}
					for _, t in ipairs(sGrp.activeGem.tags or {}) do tagSet[tostring(t):lower()] = true end
					local isDamagingType = (tagSet["attack"] or tagSet["spell"]) and not tagSet["aura"] and not tagSet["buff"]
						and not tagSet["curse"] and not tagSet["guard"] and not tagSet["persistent"] and not tagSet["meta"]
						and not tagSet["herald"] and not tagSet["movement"] and not tagSet["travel"] and not tagSet["warcry"]
						and not tagSet["mark"] and not tagSet["offering"]
					if isDamagingType then
						t_insert(zeroDpsSkills, sGrp.activeGem.name or grpLabel)
					end
				end
			end
		end
	end

	-- 4. Scan Custom Modifiers for unparsed lines
	local cfgTab, configSet = getActiveConfigSet()
	if cfgTab then
		local cmText = readCustomModsText(cfgTab, configSet)
		for _, entry in ipairs(parseCustomModsLineStatus(cmText)) do
			if not entry.ok then
				addUnsupported("Custom Modifiers", "config", entry.line, entry.extra and ("Partial parse: " .. tostring(entry.extra)) or "Unparsed custom modifier")
			end
		end
	end

	-- 5. Build & Calculation Findings
	local buildFindings = {}
	local function addFinding(severity, category, title, detail)
		t_insert(buildFindings, {
			severity = severity,
			category = category,
			title = title,
			detail = detail,
		})
	end

	-- Uncapped elemental / chaos resistances
	local eleGaps = {}
	if safeNum(out.FireResist) < 75 then t_insert(eleGaps, s_format("Fire %d%%", m_floor(safeNum(out.FireResist)))) end
	if safeNum(out.ColdResist) < 75 then t_insert(eleGaps, s_format("Cold %d%%", m_floor(safeNum(out.ColdResist)))) end
	if safeNum(out.LightningResist) < 75 then t_insert(eleGaps, s_format("Lightning %d%%", m_floor(safeNum(out.LightningResist)))) end
	if #eleGaps > 0 then
		addFinding("warn", "Defences", "Uncapped Elemental Resistances", "Below 75% cap: " .. table.concat(eleGaps, ", ") .. ".")
	end
	if not out.ChaosInoculation and safeNum(out.ChaosResist) < 30 then
		local sev = safeNum(out.ChaosResist) < 0 and "warn" or "info"
		addFinding(sev, "Defences", "Low Chaos Resistance", s_format("Chaos Resistance is %d%% (endgame target is 50–75%%).", m_floor(safeNum(out.ChaosResist))))
	end

	-- Attribute requirements
	local attrGaps = {}
	if safeNum(out.ReqStr) > safeNum(out.Str) then t_insert(attrGaps, s_format("STR %d/%d", m_floor(safeNum(out.Str)), m_floor(safeNum(out.ReqStr)))) end
	if safeNum(out.ReqDex) > safeNum(out.Dex) then t_insert(attrGaps, s_format("DEX %d/%d", m_floor(safeNum(out.Dex)), m_floor(safeNum(out.ReqDex)))) end
	if safeNum(out.ReqInt) > safeNum(out.Int) then t_insert(attrGaps, s_format("INT %d/%d", m_floor(safeNum(out.Int)), m_floor(safeNum(out.ReqInt)))) end
	if #attrGaps > 0 then
		addFinding("error", "Attributes", "Unmet Attribute Requirements", "Missing attributes for gear or gems: " .. table.concat(attrGaps, ", ") .. ".")
	end

	-- Spirit over-reservation or large unused pool
	local spiritTotal = m_floor(safeNum(out.Spirit))
	local spiritUnres = m_floor(safeNum(out.SpiritUnreserved))
	if spiritUnres < 0 then
		addFinding("error", "Spirit", "Spirit Over-Reserved", s_format("Short by %d Spirit (%d / %d unreserved). Add +Spirit gear or disable a persistent Spirit gem.", m_abs(spiritUnres), spiritUnres, spiritTotal))
	elseif spiritUnres >= 30 then
		addFinding("info", "Spirit", "Unused Spirit Available", s_format("%d / %d Spirit unreserved — enough to run an additional Spirit aura/buff or support.", spiritUnres, spiritTotal))
	end

	-- Zero-DPS enabled attack/spell skill groups
	if #zeroDpsSkills > 0 then
		addFinding("warn", "Skills", "Zero-DPS Enabled Skill Group(s)", "Enabled attack/spell skill(s) reporting 0 DPS (check weapon compatibility, active weapon set, or unsupported tags): " .. table.concat(zeroDpsSkills, ", ") .. ".")
	end

	-- Empty rune / soul-core sockets
	if totalEmptySockets > 0 then
		addFinding("info", "Equipment", s_format("%d Empty Rune / Soul Core Socket(s)", totalEmptySockets), "Slots with open augment sockets: " .. table.concat(emptySocketSlots, ", ") .. ".")
	end

	-- Gear conflicts (e.g., CritChanceCannotBeRerolled)
	if mainSkill and mainSkill.skillModList then
		local scfg = mainSkill.skillCfg
		if mainSkill.skillModList:Flag(scfg, "CritChanceCannotBeRerolled")
			and (mainSkill.skillModList:Flag(scfg, "InevitableCriticalHits")
			or mainSkill.skillModList:Flag(scfg, "CritChanceLucky")
			or mainSkill.skillModList:Flag(scfg, "BifurcateCrit")) then
			addFinding("error", "Gear Conflict", "Crit Reroll Blocked", "'Crit Chance cannot be Rerolled' negates Inevitable / Lucky / Bifurcate Crit.")
		end
	end

	-- Active vs Inactive item conditions
	if #condOnList > 0 or #condOffList > 0 then
		t_sort(condOnList)
		t_sort(condOffList)
		local parts = {}
		if #condOnList > 0 then t_insert(parts, "ON: " .. table.concat(condOnList, ", ")) end
		if #condOffList > 0 then t_insert(parts, "OFF: " .. table.concat(condOffList, ", ")) end
		addFinding("info", "Conditions", s_format("Item Conditions (%d ON / %d OFF)", #condOnList, #condOffList), table.concat(parts, " | "))
	end

	-- Main skill breakdown
	local m = extractMetrics(out)
	local skillName = (mainSkill and mainSkill.activeEffect and mainSkill.activeEffect.grantedEffect and mainSkill.activeEffect.grantedEffect.name) or "None"
	local statSetLabel = mainSkill and mainSkill.activeEffect and mainSkill.activeEffect.statSet and mainSkill.activeEffect.statSet.label
	local partName = (statSetLabel and statSetLabel ~= skillName and statSetLabel) or (mainSkill and mainSkill.skillPartName) or nil
	local mainSkillBreakdown = {
		name = skillName,
		partName = partName,
		weaponSet = ws,
		repeats = safeNum(out.TotalHitsPerUse or out.Repeats, 1),
		avgHit = safeNum(out.AverageHit) > 0 and safeNum(out.AverageHit) or safeNum(out.AverageDamage),
		avgDamage = safeNum(out.AverageDamage),
		hitDps = m.hitDps,
		dotDps = m.dotDps,
		combinedDps = m.combinedDps,
		poisonDps = safeNum(out.PoisonDPS),
		poisonStacks = safeNum(out.PoisonStacks),
		maxPoisonStacks = safeNum(out.PoisonStacksMax),
		poisonDuration = safeNum(out.PoisonDuration),
		hitChance = safeNum(out.HitChance),
		critChance = safeNum(out.CritChance),
		critMulti = safeNum(out.CritMultiplier),
		speed = safeNum(out.Speed),
		manaCost = safeNum(out.ManaCost),
		manaPerSec = safeNum(out.ManaPerSecondCost),
	}

	return {
		buildName = currentBuildName,
		outputRevision = build.outputRevision or 0,
		luaMemKb = m_floor(collectgarbage("count")),
		unsupportedMods = asArray(unsupportedMods),
		totalUnsupported = totalUnsupported,
		buildFindings = asArray(buildFindings),
		mainSkillBreakdown = mainSkillBreakdown,
		cacheStats = {
			catalogCached = (catalogScoreCache.rev == (build.outputRevision or 0)),
			skillGroupsCached = (skillStatsCache.rev == (build.outputRevision or 0)),
			equippedCount = equippedCount,
			allocatedNodes = allocatedNodeCount,
			skillGroupCount = skillGroupCount,
		},
	}
end

-- =========================================================================
-- 9E. UNDO/REDO, ACTIVE FLASK/CHARM, TREE ATTRIBUTE, CALCS BREAKDOWN & NOTES
-- =========================================================================

function methods.undo_redo(params)
	local action = tostring(params.action or "undo"):lower()
	local scope = params.scope and tostring(params.scope) or nil
	local beforeSnap = snapshotOutput()
	local performed = false

	local function doTabOp(tabKey)
		local tab = getUndoTargetTab(tabKey)
		if not tab then return false end
		if action == "redo" then
			if tab.redo and #tab.redo >= 1 then
				tab:Redo()
				if tabKey == "itemsTab" and tab.PopulateSlots then tab:PopulateSlots() end
				if tabKey == "configTab" or tabKey == "config" then
					if #studioCondRedoStack >= 1 then
						local nextCond = t_remove(studioCondRedoStack)
						t_insert(studioCondUndoStack, nextCond)
						studioConditionOverrides = cloneConditionOverrides(nextCond)
					else
						studioConditionOverrides = {}
					end
					if tab.BuildModList then tab:BuildModList() end
				end
				return true
			end
		else
			if tab.undo and #tab.undo >= 2 then
				tab:Undo()
				if tabKey == "itemsTab" and tab.PopulateSlots then tab:PopulateSlots() end
				if tabKey == "configTab" or tabKey == "config" then
					if #studioCondUndoStack >= 2 then
						local curCond = t_remove(studioCondUndoStack)
						t_insert(studioCondRedoStack, curCond)
						studioConditionOverrides = cloneConditionOverrides(studioCondUndoStack[#studioCondUndoStack])
					else
						studioConditionOverrides = {}
					end
					if tab.BuildModList then tab:BuildModList() end
				end
				return true
			end
		end
		return false
	end

	if scope then
		performed = doTabOp(scope)
	else
		-- Chronological studioUndoLog / studioRedoLog FIRST so undo always reverts the exact last action!
		if action == "redo" then
			while #studioRedoLog > 0 and not performed do
				local tk = t_remove(studioRedoLog)
				if doTabOp(tk) then
					t_insert(studioUndoLog, tk)
					performed = true
				end
			end
			if not performed then
				for _, tk in ipairs({ "itemsTab", "spec", "skillsTab", "configTab" }) do
					if doTabOp(tk) then performed = true; break end
				end
			end
		else
			while #studioUndoLog > 0 and not performed do
				local tk = t_remove(studioUndoLog)
				if doTabOp(tk) then
					t_insert(studioRedoLog, tk)
					performed = true
				end
			end
			if not performed then
				for _, tk in ipairs({ "itemsTab", "spec", "skillsTab", "configTab" }) do
					if doTabOp(tk) then performed = true; break end
				end
			end
		end
	end

	if performed then
		rebuildBuild()
	end
	local canUndo, canRedo = getUndoRedoFlags()
	return {
		performed = performed,
		action = action,
		state = buildFullState(),
		delta = computeDeltaFromOutputs(beforeSnap, build.calcsTab.mainOutput),
		canUndo = canUndo,
		canRedo = canRedo,
	}
end

function methods.toggle_slot_active(params)
	local itemsTab = build.itemsTab
	local slotName = tostring(params.slotName or "")
	local slotObj = itemsTab and itemsTab.slots and itemsTab.slots[slotName]
	if not slotObj then
		error("Unknown slot: " .. slotName)
	end
	local beforeSnap = snapshotOutput()
	local newActive
	if params.active ~= nil then
		newActive = params.active == true
	else
		newActive = not (slotObj.active == true)
	end
	slotObj.active = newActive
	if itemsTab.activeItemSet and itemsTab.activeItemSet[slotName] then
		itemsTab.activeItemSet[slotName].active = newActive
	end
	itemsTab:PopulateSlots()
	recordUndo("itemsTab")
	rebuildBuild()
	return {
		slotName = slotName,
		active = newActive,
		state = buildFullState(),
		delta = computeDeltaFromOutputs(beforeSnap, build.calcsTab.mainOutput),
	}
end

function methods.set_tree_attribute(params)
	local spec = build.spec
	local nodeId = tonumber(params.nodeId)
	local node = spec and spec.nodes and nodeId and spec.nodes[nodeId]
	if not node then
		error("Tree node not found: " .. tostring(params.nodeId))
	end
	if not node.isAttribute then
		error("Node is not a switchable attribute node: " .. tostring(node.dn or nodeId))
	end
	local rawAttr = params.attr
	local attrIndex = tonumber(rawAttr)
	if not attrIndex then
		local low = tostring(rawAttr or ""):lower()
		local attrName = nil
		if low == "str" or low == "strength" then attrName = "Strength"
		elseif low == "dex" or low == "dexterity" then attrName = "Dexterity"
		elseif low == "int" or low == "intelligence" then attrName = "Intelligence"
		else attrName = tostring(rawAttr or "")
		end
		if spec.GetAttributeIndexForNodeId then
			attrIndex = spec:GetAttributeIndexForNodeId(nodeId, attrName)
		end
	end
	if not attrIndex or attrIndex < 1 then
		error("Invalid attribute selection '" .. tostring(rawAttr) .. "' for node " .. tostring(nodeId))
	end
	local treeNode = spec.tree and spec.tree.nodes and spec.tree.nodes[nodeId]
	local opt = treeNode and treeNode.options and treeNode.options[attrIndex]
	if not opt then
		error("Invalid attribute index " .. tostring(attrIndex) .. " for node " .. tostring(nodeId))
	end
	if opt.unlockedBy then
		local unlocked = false
		for _, unlockNodeId in ipairs(opt.unlockedBy) do
			if spec.allocNodes and spec.allocNodes[unlockNodeId] then
				unlocked = true
				break
			end
		end
		if not unlocked then
			error("Attribute option '" .. tostring(opt.dn or attrIndex) .. "' is locked for node " .. tostring(nodeId))
		end
	end
	local prevDn = node.dn
	local prevOverride = spec.hashOverrides and spec.hashOverrides[nodeId]
	local beforeSnap = snapshotOutput()
	spec:SwitchAttributeNode(nodeId, attrIndex)
	local updated = (spec.hashOverrides and spec.hashOverrides[nodeId]) or spec.nodes[nodeId]
	local changed = (updated ~= prevOverride) or (updated and updated.dn ~= prevDn)
	if changed then
		if spec.BuildAllDependsAndPaths then
			spec:BuildAllDependsAndPaths()
		end
		recordUndo("spec")
		rebuildBuild()
		updated = (spec.hashOverrides and spec.hashOverrides[nodeId]) or spec.nodes[nodeId]
	end
	return {
		nodeId = nodeId,
		dn = updated and updated.dn or "",
		icon = updated and updated.icon or nil,
		sd = asArray(updated and updated.sd or {}),
		state = buildFullState(),
		delta = computeDeltaFromOutputs(beforeSnap, build.calcsTab.mainOutput),
	}
end

function methods.get_calcs_breakdown()
	local mainEnv = build.calcsTab and build.calcsTab.mainEnv
	local out = (build.calcsTab and build.calcsTab.mainOutput) or {}
	local player = mainEnv and mainEnv.player
	local modDB = player and player.modDB
	local mainSkill = player and player.mainSkill
	local m = extractMetrics(out)
	local isMinion = m.isMinion
	local effOut = (isMinion and out.Minion) or out

	local function safeIncMore(statNames)
		if not modDB then return 0, 100 end
		local okI, inc = pcall(modDB.Sum, modDB, "INC", nil, unpack(statNames))
		local okM, more = pcall(modDB.More, modDB, nil, unpack(statNames))
		return okI and safeNum(inc) or 0, okM and safeNum(more, 1) * 100 or 100
	end

	-- Offence damage-type rows
	local speed = safeNum(effOut.Speed)
	local hitChanceMult = safeNum(effOut.HitChance, 100) / 100
	local critChance = safeNum(effOut.CritChance)
	local critMulti = safeNum(effOut.CritMultiplier, 1)
	local critFactor = 1 + (critChance / 100) * m_max(0, critMulti - 1)
	local repeats = safeNum(effOut.TotalHitsPerUse or effOut.Repeats, 1)

	local mhOut = effOut.MainHand or out.MainHand
	local ohOut = effOut.OffHand or out.OffHand
	local damageTypes = {}
	local totalAvgHit = 0
	for _, dt in ipairs({ "Physical", "Lightning", "Cold", "Fire", "Chaos" }) do
		local mn = safeNum(effOut[dt .. "Min"])
		local mx = safeNum(effOut[dt .. "Max"])
		if mn <= 0 and mx <= 0 then
			local mhMn, mhMx = mhOut and safeNum(mhOut[dt .. "Min"]) or 0, mhOut and safeNum(mhOut[dt .. "Max"]) or 0
			local ohMn, ohMx = ohOut and safeNum(ohOut[dt .. "Min"]) or 0, ohOut and safeNum(ohOut[dt .. "Max"]) or 0
			local hasMh = (mhMn > 0 or mhMx > 0)
			local hasOh = (ohMn > 0 or ohMx > 0)
			if hasMh and hasOh then
				mn = (mhMn + ohMn) * 0.5
				mx = (mhMx + ohMx) * 0.5
			elseif hasMh then
				mn, mx = mhMn, mhMx
			elseif hasOh then
				mn, mx = ohMn, ohMx
			end
		end
		local avg = safeNum(effOut[dt .. "HitAverage"])
		if avg <= 0 then
			local mhAvg = mhOut and safeNum(mhOut[dt .. "HitAverage"]) or 0
			local ohAvg = ohOut and safeNum(ohOut[dt .. "HitAverage"]) or 0
			if mhAvg > 0 and ohAvg > 0 then
				avg = (mhAvg + ohAvg) * 0.5
			elseif mhAvg > 0 then
				avg = mhAvg
			elseif ohAvg > 0 then
				avg = ohAvg
			end
		end
		if avg <= 0 and (mn > 0 or mx > 0) then
			avg = (mn + mx) * 0.5
		end
		totalAvgHit = totalAvgHit + avg
		local dps = safeNum(effOut[dt .. "DPS"])
		if dps <= 0 then
			local mhDps = mhOut and safeNum(mhOut[dt .. "DPS"]) or 0
			local ohDps = ohOut and safeNum(ohOut[dt .. "DPS"]) or 0
			if mhDps > 0 and ohDps > 0 then
				dps = (mhDps + ohDps) * 0.5
			elseif mhDps > 0 then
				dps = mhDps
			elseif ohDps > 0 then
				dps = ohDps
			end
		end
		if dps <= 0 and avg > 0 and speed > 0 then
			dps = avg * critFactor * hitChanceMult * speed * repeats
		end
		t_insert(damageTypes, {
			type = dt,
			min = mn,
			max = mx,
			avg = avg,
			dps = dps,
		})
	end
	if totalAvgHit > 0 then
		for _, row in ipairs(damageTypes) do
			row.sharePct = (row.avg / totalAvgHit) * 100
		end
	end

	local skillFlagsOut = {}
	local rawFlags = mainSkill and mainSkill.activeEffect and mainSkill.activeEffect.statSet and mainSkill.activeEffect.statSet.skillFlags or {}
	for fl, on in pairs(rawFlags) do
		if on then t_insert(skillFlagsOut, tostring(fl)) end
	end
	t_sort(skillFlagsOut)

	local offence = {
		skillName = (mainSkill and mainSkill.activeEffect and mainSkill.activeEffect.grantedEffect and mainSkill.activeEffect.grantedEffect.name) or "None",
		isMinion = isMinion,
		damageTypes = asArray(damageTypes),
		hitDps = m.hitDps,
		dotDps = m.dotDps,
		combinedDps = m.combinedDps,
		avgHit = safeNum(effOut.AverageHit) > 0 and safeNum(effOut.AverageHit) or safeNum(effOut.AverageDamage),
		avgDamage = safeNum(effOut.AverageDamage),
		speed = speed,
		hitSpeed = safeNum(effOut.HitSpeed),
		critChance = critChance,
		critMulti = critMulti,
		hitChance = safeNum(effOut.HitChance),
		repeats = repeats,
		aoeRadius = safeNum(effOut.AreaOfEffectRadiusMetres),
		aoe = computeAoeMetrics(effOut, m.hitDps, m.dotDps, m.avgDamage, m.bleedDamage, mainSkill),
		duration = safeNum(effOut.Duration),
		cooldown = safeNum(effOut.Cooldown),
		projectiles = safeNum(effOut.ProjectileCount),
		ailments = {
			poison = {
				dps = safeNum(effOut.TotalPoisonDPS or effOut.PoisonDPS),
				singleDps = safeNum(effOut.PoisonSingleDPS),
				maxStackDps = safeNum(effOut.PoisonMaxStackDPS),
				duration = safeNum(effOut.PoisonDuration),
				stacks = (function()
					local maxSt = safeNum(effOut.PoisonStacksMax)
					local pot = safeNum(effOut.PoisonStackPotential)
					if pot > 0 and maxSt > 0 then
						return m_min(maxSt, pot * maxSt)
					end
					return safeNum(effOut.PoisonStacks)
				end)(),
				maxStacks = safeNum(effOut.PoisonStacksMax),
				chance = safeNum(effOut.PoisonChancePerHit or effOut.PoisonChance),
			},
			bleed = {
				dps = safeNum(effOut.TotalBleedDPS or effOut.BleedDPS),
				damage = safeNum(effOut.BleedDamage),
				duration = safeNum(effOut.BleedDuration),
				chance = safeNum(effOut.BleedChancePerHit or effOut.BleedChance),
				maxStacks = safeNum(effOut.BleedStacksMax),
				aggravateChance = safeNum(effOut.BleedAggravateChance),
			},
			ignite = {
				dps = safeNum(effOut.TotalIgniteDPS or effOut.IgniteDPS),
				duration = safeNum(effOut.IgniteDuration),
				chance = safeNum(effOut.IgniteChancePerHit or effOut.IgniteChance),
			},
			impale = {
				dps = safeNum(effOut.ImpaleDPS),
				storedDamage = safeNum(effOut.ImpaleStoredDamage),
				chance = safeNum(effOut.ImpaleChance),
			},
		},
		skillFlags = asArray(skillFlagsOut),
		cost = {
			mana = safeNum(out.ManaCost),
			manaPerSec = safeNum(out.ManaPerSecondCost),
			life = safeNum(out.LifeCost),
			es = safeNum(out.ESCost),
			spirit = safeNum(out.SpiritCost),
		},
	}

	local lifeInc, lifeMore = safeIncMore({ "Life" })
	local manaInc, manaMore = safeIncMore({ "Mana" })
	local esInc, esMore = safeIncMore({ "EnergyShield", "Defences" })
	local armInc, armMore = safeIncMore({ "Armour", "ArmourAndEvasion", "Defences" })
	local evaInc, evaMore = safeIncMore({ "Evasion", "ArmourAndEvasion", "Defences" })

	local defence = {
		ehp = safeNum(out.TotalEHP),
		life = { total = safeNum(out.Life), unreserved = safeNum(out.LifeUnreserved), incPct = lifeInc, morePct = lifeMore, treeIncPct = safeNum(out["Spec:LifeInc"]) },
		mana = { total = safeNum(out.Mana), unreserved = safeNum(out.ManaUnreserved), incPct = manaInc, morePct = manaMore, treeIncPct = safeNum(out["Spec:ManaInc"]) },
		es = { total = safeNum(out.EnergyShield), recharge = safeNum(out.EnergyShieldRecharge), rechargeDelay = safeNum(out.EnergyShieldRechargeDelay), incPct = esInc, morePct = esMore, treeIncPct = safeNum(out["Spec:EnergyShieldInc"]) },
		spirit = { total = safeNum(out.Spirit), unreserved = safeNum(out.SpiritUnreserved), reserved = safeNum(out.Spirit) - safeNum(out.SpiritUnreserved) },
		armour = { total = safeNum(out.Armour), physDr = safeNum(out.PhysicalDamageReduction), incPct = armInc, morePct = armMore, treeIncPct = safeNum(out["Spec:ArmourInc"]) },
		evasion = { total = safeNum(out.Evasion), evadeChance = safeNum(out.EvadeChance), incPct = evaInc, morePct = evaMore, treeIncPct = safeNum(out["Spec:EvasionInc"]) },
		deflection = { rating = safeNum(out.DeflectionRating), chance = safeNum(out.DeflectChance) },
		block = { attack = safeNum(out.EffectiveBlockChance or out.BlockChance), spell = safeNum(out.EffectiveSpellBlockChance or out.SpellBlockChance), suppression = safeNum(out.EffectiveSpellSuppressionChance) },
		resists = {
			fire = safeNum(out.FireResist), fireOverCap = safeNum(out.FireResistOverCap),
			cold = safeNum(out.ColdResist), coldOverCap = safeNum(out.ColdResistOverCap),
			lightning = safeNum(out.LightningResist), lightningOverCap = safeNum(out.LightningResistOverCap),
			chaos = safeNum(out.ChaosResist), chaosOverCap = safeNum(out.ChaosResistOverCap),
			chaosInoculation = out.ChaosInoculation == true,
		},
		maxHits = {
			phys = safeNum(out.PhysicalMaximumHitTaken),
			fire = safeNum(out.FireMaximumHitTaken),
			cold = safeNum(out.ColdMaximumHitTaken),
			lightning = safeNum(out.LightningMaximumHitTaken),
			chaos = safeNum(out.ChaosMaximumHitTaken),
		},
		regen = {
			life = safeNum(out.LifeRegenRecovery ~= nil and out.LifeRegenRecovery or out.LifeRegen),
			mana = safeNum(out.ManaRegenRecovery),
			es = safeNum(out.EnergyShieldRegenRecovery),
			netLife = safeNum(out.NetLifeRegen),
			netMana = safeNum(out.NetManaRegen),
			netEs = safeNum(out.NetEnergyShieldRegen),
		},
		leech = {
			lifeRate = safeNum(out.LifeLeechGainRate),
			manaRate = safeNum(out.ManaLeechGainRate),
			esRate = safeNum(out.EnergyShieldLeechGainRate),
		},
		movementSpeed = (safeNum(out.EffectiveMovementSpeedMod, 1) - 1) * 100,
	}

	-- Allocated Passive Tree Jewel Sockets
	local jewelSockets = {}
	local itemsTab = build.itemsTab
	local spec = build.spec
	local slotMap = buildSlotMap()
	if spec and spec.allocNodes and itemsTab and itemsTab.sockets then
		local sockIds = {}
		for nid in pairs(spec.allocNodes) do
			if itemsTab.sockets[nid] then
				t_insert(sockIds, nid)
			end
		end
		t_sort(sockIds)
		for _, nid in ipairs(sockIds) do
			local sockSlot = itemsTab.sockets[nid]
			local itemId = (sockSlot and sockSlot.selItemId) or (spec.jewels and spec.jewels[nid]) or 0
			local it = itemId > 0 and itemsTab.items[itemId] or nil
			t_insert(jewelSockets, {
				slotName = (sockSlot and sockSlot.slotName) or ("Jewel " .. nid),
				nodeId = nid,
				itemId = itemId > 0 and itemId or nil,
				item = it and serializeItem(it, slotMap) or nil,
			})
		end
	end

	return {
		offence = offence,
		defence = defence,
		jewelSockets = asArray(jewelSockets),
	}
end

function methods.get_notes()
	local notesTab = build and build.notesTab
	local edit = notesTab and notesTab.controls and notesTab.controls.edit
	return {
		text = (edit and edit.buf) or "",
	}
end

function methods.set_notes(params)
	local notesTab = build and build.notesTab
	local edit = notesTab and notesTab.controls and notesTab.controls.edit
	if not edit then
		error("Notes tab unavailable")
	end
	local txt = tostring(params.text or "")
	if edit.SetText then
		edit:SetText(txt)
	else
		edit.buf = txt
	end
	notesTab.modFlag = true
	return {
		text = edit.buf or txt,
	}
end

function methods.score_stash_items(params)
	local itemsTab = build and build.itemsTab
	local rev = studioGlobalRev
	local ws = getActiveWeaponSet()
	if not itemsTab or not itemsTab.items then
		return { rev = rev, weaponSet = ws, items = asObject({}) }
	end
	if stashScoreCache.rev == rev and stashScoreCache.ws == ws and stashScoreCache.entries then
		return { rev = rev, weaponSet = ws, items = asObject(stashScoreCache.entries) }
	end

	local calcFunc, baseOut = getStudioItemMiscCalculator(ws)
	local entries = {}
	if calcFunc and baseOut then
		local mainEnv = build.calcsTab and build.calcsTab.mainEnv
		local mainSkill = mainEnv and mainEnv.player and mainEnv.player.mainSkill
		local baseMetrics = extractMetrics(baseOut, mainSkill)
		local arch = detectBuildArchetype(baseOut, mainSkill)
		local slotMap = buildSlotMap()

		-- Precompute active equipment slots for current weapon set
		local activeSlots = {}
		for _, def in ipairs(BASE_SLOT_DEFS) do
			local actualSlotName = def.weapon and weaponSetSlotName(def.base, ws) or def.base
			if itemsTab.slots and itemsTab.slots[actualSlotName] then
				t_insert(activeSlots, actualSlotName)
			end
		end
		-- Allocated passive tree jewel sockets for scoring stash jewels
		local activeJewelSlots = {}
		local spec = build.spec
		if spec and spec.allocNodes and itemsTab.sockets then
			for nid in pairs(spec.allocNodes) do
				local sockSlot = itemsTab.sockets[nid]
				if sockSlot and sockSlot.slotName then
					t_insert(activeJewelSlots, sockSlot.slotName)
				end
			end
			t_sort(activeJewelSlots)
		end

		for id, item in pairs(itemsTab.items) do
			if item and item.base then
				local key = tostring(id)
				local equippedSlot = slotMap[id]
				local isEquippedActive = false
				if equippedSlot then
					local eqSlotObj = itemsTab.slots[equippedSlot]
					if eqSlotObj and not eqSlotObj.inactive then
						if eqSlotObj.weaponSet then
							isEquippedActive = (eqSlotObj.weaponSet == ws)
						elseif eqSlotObj.nodeId then
							isEquippedActive = (spec and spec.allocNodes and spec.allocNodes[eqSlotObj.nodeId] ~= nil) == true
						else
							isEquippedActive = true
						end
					end
				end
				if isEquippedActive then
					entries[key] = {
						slotName = equippedSlot,
						isEquipped = true,
						score = 0,
						dps = 0,
						dpsPct = 0,
						hitDpsPct = 0,
						dotDpsPct = 0,
						bleedDpsPct = 0,
						ehp = 0,
						ehpPct = 0,
						life = 0,
						resGain = 0,
					}
				else
					local candidateSlots = {}
					for _, sName in ipairs(activeSlots) do
						if isItemCompatibleWithSlot(itemsTab, item, sName) then
							t_insert(candidateSlots, sName)
						end
					end
					if #candidateSlots == 0 and item.type == "Jewel" then
						for _, sName in ipairs(activeJewelSlots) do
							if isItemCompatibleWithSlot(itemsTab, item, sName) then
								t_insert(candidateSlots, sName)
							end
						end
					end

					local bestEntry = nil
					for _, sName in ipairs(candidateSlots) do
						local curSlotObj = itemsTab.slots[sName]
						local curEqItem = curSlotObj and curSlotObj.selItemId and curSlotObj.selItemId > 0 and itemsTab.items[curSlotObj.selItemId] or nil
						local evalOpts = buildItemEvalFastOpts(sName, curEqItem, item)
						local ok, out = pcall(calcFunc, { repSlotName = sName, repItem = item, weaponSet = ws }, false, evalOpts)
						if ok and out then
							local d = computeDeltaFromOutputs(baseMetrics, out)
							local sc = scoreDeltaForArchetype(d, arch, baseMetrics, "overall")
							if not bestEntry or sc > bestEntry.score then
								bestEntry = {
									slotName = sName,
									isEquipped = false,
									score = sc,
									dps = d.dps,
									dpsPct = d.dpsPct,
									hitDpsPct = d.hitDpsPct,
									dotDpsPct = d.dotDpsPct,
									bleedDpsPct = d.bleedDpsPct,
									ehp = d.ehp,
									ehpPct = d.ehpPct,
									life = d.life,
									resGain = d.resGain,
								}
							end
						end
					end
					if bestEntry then
						entries[key] = bestEntry
					end
				end
			end
		end
	end

	stashScoreCache = { rev = rev, ws = ws, entries = entries }
	return { rev = rev, weaponSet = ws, items = asObject(entries) }
end

function methods.get_stat_weights(params)
	local rev = studioGlobalRev
	local ws = getActiveWeaponSet()
	if statWeightsCache.rev == rev and statWeightsCache.ws == ws and statWeightsCache.data then
		return { rev = rev, weights = asArray(statWeightsCache.data) }
	end

	local calcFunc, baseOut = getStudioTreeMiscCalculator()
	local weightsOut = {}
	if calcFunc and baseOut then
		local mainEnv = build.calcsTab and build.calcsTab.mainEnv
		local mainSkill = mainEnv and mainEnv.player and mainEnv.player.mainSkill
		local baseMetrics = extractMetrics(baseOut, mainSkill)
		local isMinion = baseMetrics.isMinion
		local sFlags = (mainSkill and ((mainSkill.activeEffect and mainSkill.activeEffect.statSet and mainSkill.activeEffect.statSet.skillFlags) or mainSkill.skillFlags)) or {}
		local isSpell = (not isMinion) and sFlags.spell == true
		local isAttack = (not isMinion) and (not isSpell) and sFlags.attack == true

		local dmgLabel, dmgMod
		local spdLabel, spdMod
		local critMultiMod = "+20% to Critical Damage Bonus"
		local critChanceMod = "30% increased Critical Hit Chance"
		if isMinion then
			dmgLabel, dmgMod = "+10% Minion Damage", "Minions deal 10% increased Damage"
			spdLabel, spdMod = "+10% Minion Attack/Cast Speed", "Minions have 10% increased Attack and Cast Speed"
			critMultiMod = "Minions have +20% to Critical Damage Bonus"
			critChanceMod = "Minions have 30% increased Critical Hit Chance"
		elseif isSpell then
			dmgLabel, dmgMod = "+10% Spell Damage", "10% increased Spell Damage"
			spdLabel, spdMod = "+10% Cast Speed", "10% increased Cast Speed"
		elseif isAttack then
			dmgLabel, dmgMod = "+10% Attack Damage", "10% increased Attack Damage"
			spdLabel, spdMod = "+10% Attack Speed", "10% increased Attack Speed"
		else
			dmgLabel, dmgMod = "+10% inc Damage", "10% increased Damage"
			spdLabel, spdMod = "+10% Attack Speed", "10% increased Attack Speed"
		end

		local probes = {
			{ id = "inc_damage", group = "offence", label = dmgLabel, mod = dmgMod },
			{ id = "speed", group = "offence", label = spdLabel, mod = spdMod },
			{ id = "crit_multi", group = "offence", label = "+20% Crit Damage Bonus", mod = critMultiMod },
			{ id = "crit_chance", group = "offence", label = "+30% inc Crit Chance", mod = critChanceMod },
		}
		if baseMetrics.dotDps > 0 then
			t_insert(probes, {
				id = "ailment_mag",
				group = "offence",
				label = "+15% Damaging Ailment Magnitude",
				mod = "15% increased Magnitude of Damaging Ailments you inflict",
			})
		end
		t_insert(probes, {
			id = "gem_level",
			group = "offence",
			label = "+1 to Level of all Skill Gems",
			mod = "+1 to Level of all Skill Gems",
		})

		-- Defence probes
		t_insert(probes, { id = "life", group = "defence", label = "+100 Maximum Life", mod = "+100 to maximum Life" })
		t_insert(probes, { id = "es", group = "defence", label = "+100 Maximum Energy Shield", mod = "+100 to maximum Energy Shield" })
		t_insert(probes, { id = "armour", group = "defence", label = "+500 Armour", mod = "+500 to Armour" })
		t_insert(probes, { id = "evasion", group = "defence", label = "+500 Evasion Rating", mod = "+500 to Evasion Rating" })
		if baseMetrics.fireRes < 75 or baseMetrics.coldRes < 75 or baseMetrics.lightRes < 75 then
			t_insert(probes, { id = "ele_res", group = "defence", label = "+10% to all Elemental Resistances", mod = "+10% to all Elemental Resistances" })
		end
		if not baseOut.ChaosInoculation and baseMetrics.chaosRes < 75 then
			t_insert(probes, { id = "chaos_res", group = "defence", label = "+15% Chaos Resistance", mod = "+15% to Chaos Resistance" })
		end

		for idx, p in ipairs(probes) do
			local parsedMods = modLib.parseMod(p.mod)
			if parsedMods and #parsedMods > 0 then
				local ml = new("ModList"):ModList()
				for _, m in ipairs(parsedMods) do
					ml:AddMod(m)
				end
				local probeNode = {
					id = -900000 - idx,
					dn = p.label,
					type = "StatProbe",
					allocMode = 0,
					modList = ml,
				}
				local ok, resOut = pcall(calcFunc, { addNodes = { [probeNode] = true }, weaponSet = ws }, false)
				if ok and resOut then
					local d = computeDeltaFromOutputs(baseMetrics, resOut)
					t_insert(weightsOut, {
						id = p.id,
						group = p.group,
						label = p.label,
						dpsPct = d.dpsPct,
						dpsDelta = d.dps,
						ehpPct = d.ehpPct,
						ehpDelta = d.ehp,
						lifeDelta = d.life,
					})
				end
			end
		end
	end

	statWeightsCache = { rev = rev, ws = ws, data = weightsOut }
	return { rev = rev, weights = asArray(weightsOut) }
end

-- =========================================================================
-- 10. AUTO-LOAD INITIAL BUILD & MAIN JSON-RPC LOOP
-- =========================================================================

local function initDefaultBuild()
	local f = io.open("Builds/Pathfinder.xml", "r")
	if f then
		f:close()
		local ok, err = pcall(loadBuildByName, "Pathfinder")
		if ok then return end
		logErr("Warning: failed to load Builds/Pathfinder.xml:", err)
	end
	local builds = listBuildFiles()
	if builds[1] then
		local ok, err = pcall(loadBuildByName, builds[1])
		if ok then return end
		logErr("Warning: failed to load Builds/" .. builds[1] .. ".xml:", err)
	end
	newBuild()
	currentBuildName = "Unnamed"
	rebuildBuild()
end

math.randomseed(os.time())
initDefaultBuild()

sendJSON({ ready = true, build = currentBuildName })

for line in io.stdin:lines() do
	if line and line:match("%S") then
		local req, decErr = json.decode(line)
		if not req or type(req) ~= "table" then
			sendJSON({ id = nil, ok = false, error = "JSON parse error: " .. tostring(decErr) })
		else
			local reqId = req.id
			local methodName = req.method
			local handler = methodName and methods[methodName]
			if not handler then
				sendJSON({ id = reqId, ok = false, error = "Unknown method: " .. tostring(methodName) })
			else
				local params = type(req.params) == "table" and req.params or req
				local ok, res = pcall(handler, params)
				if ok then
					sendJSON({ id = reqId, ok = true, result = res })
				else
					sendJSON({ id = reqId, ok = false, error = tostring(res) })
				end
			end
		end
	end
end
