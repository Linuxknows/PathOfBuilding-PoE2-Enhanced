-- Standalone LuaJIT busted-compatible test runner for PathOfBuilding-PoE2
-- Supports running from src/ (preferred) or repo root:
--   cd src && LUA_PATH="../runtime/lua/?.lua;../runtime/lua/?/init.lua;./?.lua" luajit ../spec/run_headless_specs.lua [filter...] </dev/null

local function ensureSrcWorkingDir()
	local f = io.open("HeadlessWrapper.lua", "r")
	if f then
		f:close()
		return
	end
	local fSrc = io.open("src/HeadlessWrapper.lua", "r")
	if fSrc then
		fSrc:close()
		local ok, ffi = pcall(require, "ffi")
		if ok then
			ffi.cdef[[ int chdir(const char *path); ]]
			if ffi.C.chdir("src") == 0 then
				package.path = "../runtime/lua/?.lua;../runtime/lua/?/init.lua;./?.lua;" .. package.path
				return
			end
		end
	end
	io.stderr:write("Error: Please run from the src/ directory with HeadlessWrapper.lua available.\n")
	os.exit(2)
end

ensureSrcWorkingDir()

-- Ensure ../runtime/lua is in package.path
if not package.path:find("../runtime/lua/?.lua", 1, true) then
	package.path = "../runtime/lua/?.lua;../runtime/lua/?/init.lua;./?.lua;" .. package.path
end

-- Preload lua-utf8 shim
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
local orig_loadfile = loadfile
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

-- Minimal busted-compatible assertion & spy/stub framework
local function deepEqual(a, b, seen)
	if a == b then return true end
	if type(a) ~= type(b) or type(a) ~= "table" then return false end
	seen = seen or {}
	if seen[a] and seen[a][b] then return true end
	seen[a] = seen[a] or {}
	seen[a][b] = true
	for k, v in pairs(a) do
		if not deepEqual(v, b[k], seen) then return false end
	end
	for k in pairs(b) do
		if a[k] == nil then return false end
	end
	return true
end

local function fmtVal(v)
	if type(v) == "string" then
		return string.format("%q", v)
	end
	return tostring(v)
end

local activeSpies = {}
local function makeSpy(tbl, key, replacement)
	local orig = tbl[key]
	local rec = {
		calls = {},
		revert = function()
			tbl[key] = orig
		end,
	}
	tbl[key] = function(...)
		table.insert(rec.calls, { n = select("#", ...), ... })
		if replacement then
			return replacement(...)
		end
		if orig then
			return orig(...)
		end
	end
	table.insert(activeSpies, rec)
	return rec
end

spy = {
	on = function(tbl, key)
		return makeSpy(tbl, key, nil)
	end,
	new = function(fn)
		local rec = { calls = {}, revert = function() end }
		setmetatable(rec, {
			__call = function(_, ...)
				table.insert(rec.calls, { n = select("#", ...), ... })
				if fn then
					return fn(...)
				end
			end,
		})
		return rec
	end,
}

stub = {
	new = function(tbl, key, fn)
		if type(tbl) == "table" and type(key) == "string" then
			return makeSpy(tbl, key, fn or function() end)
		end
		return spy.new(tbl)
	end,
}
setmetatable(stub, {
	__call = function(_, tbl, key, fn)
		return stub.new(tbl, key, fn)
	end,
})

local function buildAssert()
	local a = {}
	local function fail(msg)
		error(msg or "assertion failed", 3)
	end
	local function eq(exp, act, msg)
		if exp ~= act then
			fail(msg or ("Expected " .. fmtVal(exp) .. ", got " .. fmtVal(act)))
		end
	end
	local function neq(exp, act, msg)
		if exp == act then
			fail(msg or ("Did not expect " .. fmtVal(exp)))
		end
	end
	local function same(exp, act, msg)
		if not deepEqual(exp, act) then
			fail(msg or ("Tables are not deep-equal (expected " .. fmtVal(exp) .. ", got " .. fmtVal(act) .. ")"))
		end
	end
	local function notSame(exp, act, msg)
		if deepEqual(exp, act) then
			fail(msg or "Expected tables not to be deep-equal")
		end
	end
	local function near(exp, act, tol, msg)
		tol = tol or 1e-6
		if type(exp) ~= "number" or type(act) ~= "number" or act ~= act or math.abs(exp - act) > tol then
			fail(msg or ("Expected " .. tostring(exp) .. " +/- " .. tostring(tol) .. ", got " .. tostring(act)))
		end
	end

	a.equal = eq
	a.equals = eq
	a.not_equal = neq
	a.not_equals = neq
	a.same = same
	a.is_same = same
	a.near = near
	a.is_near = near
	a.fail = function(msg)
		fail(msg or "assert.fail")
	end
	a.True = function(v, msg)
		if v ~= true then fail(msg or ("Expected true, got " .. fmtVal(v))) end
	end
	a.is_true = a.True
	a.False = function(v, msg)
		if v ~= false then fail(msg or ("Expected false, got " .. fmtVal(v))) end
	end
	a.is_false = a.False
	a.truthy = function(v, msg)
		if not v then fail(msg or ("Expected truthy, got " .. fmtVal(v))) end
	end
	a.is_truthy = a.truthy
	a.falsy = function(v, msg)
		if v then fail(msg or ("Expected falsy, got " .. fmtVal(v))) end
	end
	a.is_falsy = a.falsy
	a.is_nil = function(v, msg)
		if v ~= nil then fail(msg or ("Expected nil, got " .. fmtVal(v))) end
	end
	a.is_not_nil = function(v, msg)
		if v == nil then fail(msg or "Expected non-nil value") end
	end
	a.is_not_true = function(v, msg)
		if v == true then fail(msg or "Expected not true") end
	end
	a.is_not_false = function(v, msg)
		if v == false then fail(msg or "Expected not false") end
	end
	a.is_not_equal = neq
	a.is_string = function(v, msg)
		if type(v) ~= "string" then fail(msg or ("Expected string, got " .. type(v))) end
	end
	a.is_table = function(v, msg)
		if type(v) ~= "table" then fail(msg or ("Expected table, got " .. type(v))) end
	end
	a.is_function = function(v, msg)
		if type(v) ~= "function" then fail(msg or ("Expected function, got " .. type(v))) end
	end
	a.is_number = function(v, msg)
		if type(v) ~= "number" then fail(msg or ("Expected number, got " .. type(v))) end
	end
	a.matches = function(pat, s, msg)
		if type(s) ~= "string" or not s:match(pat) then
			fail(msg or ("Expected " .. fmtVal(s) .. " to match pattern " .. fmtVal(pat)))
		end
	end
	a.not_matches = function(pat, s, msg)
		if type(s) == "string" and s:match(pat) then
			fail(msg or ("Did not expect " .. fmtVal(s) .. " to match pattern " .. fmtVal(pat)))
		end
	end
	a.has_error = function(fn, expectedMsg)
		local ok, err = pcall(fn)
		if ok then
			fail("Expected error, but none was raised")
		end
		if expectedMsg and not tostring(err):find(expectedMsg, 1, true) then
			fail("Expected error containing " .. fmtVal(expectedMsg) .. ", got " .. fmtVal(err))
		end
	end
	a.has_no = {
		errors = function(fn)
			local ok, err = pcall(fn)
			if not ok then
				fail("Expected no error, got: " .. tostring(err))
			end
		end,
	}
	a.are = {
		equal = eq,
		equals = eq,
		near = near,
		same = same,
		not_false = function(v, msg)
			if v == false then fail(msg or "Expected not false") end
		end,
	}
	a.are_not = {
		equal = neq,
		equals = neq,
		same = notSame,
	}
	a.is = {
		same = same,
		not_false = function(v, msg)
			if v == false then fail(msg or "Expected not false") end
		end,
	}
	a.is_not = {
		same = notSame,
		truthy = function(v, msg)
			if v then fail(msg or ("Expected not truthy, got " .. fmtVal(v))) end
		end,
	}
	a.spy = function(s)
		return {
			was_called = function(n)
				if n and #s.calls ~= n then
					fail("Expected spy to be called " .. n .. " times, got " .. #s.calls)
				elseif not n and #s.calls == 0 then
					fail("Expected spy to be called")
				end
			end,
			was_not_called = function()
				if #s.calls > 0 then
					fail("Expected spy not to be called, got " .. #s.calls)
				end
			end,
			was_called_with = function(...)
				local exp = { n = select("#", ...), ... }
				for _, call in ipairs(s.calls) do
					local match = (call.n >= exp.n)
					if match then
						for i = 1, exp.n do
							if call[i] ~= exp[i] then
								match = false
								break
							end
						end
					end
					if match then return end
				end
				fail("Expected spy to be called with matching arguments")
			end,
		}
	end
	return a
end

assert = setmetatable(buildAssert(), {
	__call = function(_, cond, msg)
		if not cond then
			error(msg or "assertion failed", 2)
		end
		return cond
	end,
})

local rootSuites = {}
local currentSuite = { children = rootSuites, tests = {}, setups = {}, teardowns = {}, before_eaches = {}, after_eaches = {} }
local currentFinallies = nil

function finally(fn)
	if type(fn) == "function" and currentFinallies then
		table.insert(currentFinallies, fn)
	end
end

function describe(name, fn)
	local s = {
		name = name,
		parent = currentSuite,
		children = {},
		tests = {},
		setups = {},
		teardowns = {},
		before_eaches = {},
		after_eaches = {},
	}
	table.insert(currentSuite.children, s)
	local prev = currentSuite
	currentSuite = s
	local ok, err = pcall(fn)
	currentSuite = prev
	if not ok then
		table.insert(s.tests, { name = "[describe body]", fn = function() error(err) end })
	end
end
context = describe

function it(name, fn)
	if type(fn) ~= "function" then
		table.insert(currentSuite.tests, { name = name, pending = true })
	else
		table.insert(currentSuite.tests, { name = name, fn = fn })
	end
end

function pending(name)
	table.insert(currentSuite.tests, { name = name, pending = true })
end

function setup(fn) table.insert(currentSuite.setups, fn) end
function teardown(fn) table.insert(currentSuite.teardowns, fn) end
function before_each(fn) table.insert(currentSuite.before_eaches, fn) end
function after_each(fn) table.insert(currentSuite.after_eaches, fn) end

local function collectHooks(s, field)
	local chain = {}
	local cur = s
	while cur do
		table.insert(chain, 1, cur[field])
		cur = cur.parent
	end
	return chain
end

-- Parse CLI args
local filters = {}
local listOnly = false
for _, a in ipairs(arg or {}) do
	if a == "--list" then
		listOnly = true
	elseif not a:match("^%-%-") then
		table.insert(filters, a)
	end
end

local function discoverSpecFiles()
	local all = {}
	local p = io.popen('ls -1 ../spec/System/*_spec.lua | sort')
	if p then
		for line in p:lines() do
			table.insert(all, line)
		end
		p:close()
	end
	if #filters == 0 then
		return all
	end
	local selected = {}
	for _, f in ipairs(all) do
		local matched = false
		for _, flt in ipairs(filters) do
			if f == flt or f:find(flt, 1, true) then
				matched = true
				break
			end
		end
		if matched then
			table.insert(selected, f)
		end
	end
	return selected
end

local specFiles = discoverSpecFiles()
if listOnly then
	for _, f in ipairs(specFiles) do
		print(f)
	end
	os.exit(0)
end

if #specFiles == 0 then
	io.stderr:write("No matching spec files found.\n")
	os.exit(1)
end

-- Load HeadlessWrapper once
dofile("HeadlessWrapper.lua")

local totalPassed, totalFailed, totalPending = 0, 0, 0
local allFailures = {}

for _, file in ipairs(specFiles) do
	local t0 = os.clock()
	rootSuites = {}
	currentSuite = { children = rootSuites, tests = {}, setups = {}, teardowns = {}, before_eaches = {}, after_eaches = {} }
	local passed, failed, pend = 0, 0, 0
	local failures = {}

	local function runSuite(s, prefix)
		local full = (prefix == "") and s.name or (prefix .. " > " .. s.name)
		for _, fn in ipairs(s.setups) do
			local ok, err = pcall(fn)
			if not ok then
				failed = failed + 1
				table.insert(failures, full .. " [setup] => " .. tostring(err))
			end
		end
		local beChain = collectHooks(s, "before_eaches")
		local aeChain = collectHooks(s, "after_eaches")
		for _, t in ipairs(s.tests) do
			if t.pending then
				pend = pend + 1
			else
				local finallies = {}
				currentFinallies = finallies
				local ok, err = pcall(function()
					for _, hooks in ipairs(beChain) do
						for _, fn in ipairs(hooks) do fn() end
					end
					t.fn()
				end)
				currentFinallies = nil
				for i = #finallies, 1, -1 do
					local fok, ferr = pcall(finallies[i])
					if not fok and ok then
						ok = false
						err = ferr
					end
				end
				for i = #aeChain, 1, -1 do
					for _, fn in ipairs(aeChain[i]) do pcall(fn) end
				end
				for _, sp in ipairs(activeSpies) do pcall(sp.revert) end
				activeSpies = {}
				if ok then
					passed = passed + 1
				else
					failed = failed + 1
					table.insert(failures, full .. " :: " .. t.name .. " => " .. tostring(err))
				end
			end
		end
		for _, child in ipairs(s.children) do
			runSuite(child, full)
		end
		for _, fn in ipairs(s.teardowns) do
			pcall(fn)
		end
	end

	local ok, err = pcall(dofile, file)
	if not ok then
		failed = failed + 1
		table.insert(failures, file .. " [load error] => " .. tostring(err))
	else
		for _, s in ipairs(rootSuites) do
			runSuite(s, "")
		end
	end

	local dt = os.clock() - t0
	totalPassed = totalPassed + passed
	totalFailed = totalFailed + failed
	totalPending = totalPending + pend
	local shortName = file:match("([^/]+)$") or file
	print(string.format("[%-34s] pass=%3d  fail=%3d  pending=%2d  (%.2fs)", shortName, passed, failed, pend, dt))
	for _, fl in ipairs(failures) do
		print("  FAIL: " .. fl)
		table.insert(allFailures, shortName .. " | " .. fl)
	end
	io.stdout:flush()
end

print(string.format("\nTOTAL: files=%d  passed=%d  failed=%d  pending=%d", #specFiles, totalPassed, totalFailed, totalPending))
os.exit(totalFailed == 0 and 0 or 1)
