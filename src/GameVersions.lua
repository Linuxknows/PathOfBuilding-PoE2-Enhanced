---@diagnostic disable: lowercase-global
-- Game versions
---Default target version for unknown builds and builds created before 3.0.0.
legacyTargetVersion = "0_0"
---Default target for new builds and target to convert legacy builds to.
liveTargetVersion = "0_1"

-- Skill tree versions
---Added for convenient indexing of skill tree versions.
---@type string[]
treeVersionList = { "0_1", "0_2", "0_3", "0_4", "0_5", "1_0" }
--- Always points to the latest skill tree version.
latestTreeVersion = treeVersionList[#treeVersionList]
---Tree version where multiple skill trees per build were introduced to PoBC.
defaultTreeVersion = treeVersionList[1]
---Display, comparison and export data for all supported skill tree versions.
---@type table<string, {display: string, num: number, isBeta: boolean}>
treeVersions = {
	["0_1"] = {
		display = "0.1 (Beta)",
		num = 0.1,
		isBeta = true,
	},
	["0_2"] = {
		display = "0.2 (Beta)",
		num = 0.2,
		isBeta = true,
	},
	["0_3"] = {
		display = "0.3 (Beta)",
		num = 0.3,
		isBeta = true,
	},
	["0_4"] = {
		display = "0.4 (Beta)",
		num = 0.4,
		isBeta = true,
	},
	["0_5"] = {
		display = "0.5 (Beta)",
		num = 0.5,
		isBeta = true,
	},
	["1_0"] = {
		display = "1.0",
		num = 1.0,
		isBeta = false,
	},
}
