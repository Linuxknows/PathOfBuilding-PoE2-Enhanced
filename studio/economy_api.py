"""Live Path of Exile 2 Economy & Official Trade Market API client for Plan of Exile 2.

Data sources (100% public, zero auth required):
  1. poe.ninja PoE 2 Economy API (`https://poe.ninja/poe2/api/...`)
     - Live league list, Divine/Exalted/Chaos exchange rates, 7-day sparkline trends,
       volume & prices across 12 live PoE 2 economy categories.
  2. Official Path of Exile 2 Trade API (`https://www.pathofexile.com/api/trade2/...`)
     - Live item listings with seller prices, item rolls/mods, whisper text, and
       PoB2-compatible raw item text generation so any live listing can be compared
       against the active build in real time.
"""
from __future__ import annotations

import concurrent.futures
import json
import math
import re
import statistics
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
from typing import Any

USER_AGENT = "PlanOfExile2/2.0 (https://github.com/Linuxknows/Plan-of-Exile-2)"
POE_NINJA_BASE = "https://poe.ninja/poe2/api"
POE_TRADE2_BASE = "https://www.pathofexile.com/api/trade2"
MAX_API_RESPONSE_BYTES = 5 * 1024 * 1024  # 5 MiB
MAX_CACHE_ENTRIES = 128
TRADE_METADATA_TTL_SECONDS = 6 * 3600.0  # 6 hours
TRADE_METADATA_FALLBACK_TTL_SECONDS = 60.0

_SAFE_STAT_ID_RE = re.compile(r"^[A-Za-z0-9_.:-]+$")
_VALID_TRADE_STATUSES = frozenset({"available", "securable", "onlineleague", "online", "any"})
_STAT_GROUP_ORDER = (
    "pseudo",
    "explicit",
    "implicit",
    "fractured",
    "enchant",
    "rune",
    "augment",
    "crafted",
    "desecrated",
    "skill",
)
_SORT_MAP: dict[str, dict[str, str]] = {
    "price": {"price": "asc"},
    "price_desc": {"price": "desc"},
    "newest": {"indexed": "desc"},
    "ilvl": {"ilvl": "desc"},
    "dps": {"dps": "desc"},
    "pdps": {"pdps": "desc"},
    "edps": {"edps": "desc"},
    "ar": {"ar": "desc"},
    "ev": {"ev": "desc"},
    "es": {"es": "desc"},
    "block": {"block": "desc"},
    "spirit": {"spirit": "desc"},
    "rune_sockets": {"rune_sockets": "desc"},
}

_FALLBACK_TRADE_METADATA: dict[str, Any] = {
    "categories": [
        {"id": "", "text": "Any"},
        {"id": "weapon", "text": "Any Weapon"},
        {"id": "weapon.onemelee", "text": "Any One-Handed Melee Weapon"},
        {"id": "weapon.twomelee", "text": "Any Two-Handed Melee Weapon"},
        {"id": "weapon.claw", "text": "Claw"},
        {"id": "weapon.dagger", "text": "Dagger"},
        {"id": "weapon.onesword", "text": "One-Handed Sword"},
        {"id": "weapon.oneaxe", "text": "One-Handed Axe"},
        {"id": "weapon.onemace", "text": "One-Handed Mace"},
        {"id": "weapon.spear", "text": "Spear"},
        {"id": "weapon.flail", "text": "Flail"},
        {"id": "weapon.twosword", "text": "Two-Handed Sword"},
        {"id": "weapon.twoaxe", "text": "Two-Handed Axe"},
        {"id": "weapon.twomace", "text": "Two-Handed Mace"},
        {"id": "weapon.warstaff", "text": "Quarterstaff"},
        {"id": "weapon.bow", "text": "Bow"},
        {"id": "weapon.crossbow", "text": "Crossbow"},
        {"id": "weapon.caster", "text": "Any Caster Weapon"},
        {"id": "weapon.wand", "text": "Wand"},
        {"id": "weapon.sceptre", "text": "Sceptre"},
        {"id": "weapon.staff", "text": "Staff"},
        {"id": "armour", "text": "Any Armour"},
        {"id": "armour.helmet", "text": "Helmet"},
        {"id": "armour.chest", "text": "Body Armour"},
        {"id": "armour.gloves", "text": "Gloves"},
        {"id": "armour.boots", "text": "Boots"},
        {"id": "armour.quiver", "text": "Quiver"},
        {"id": "armour.shield", "text": "Shield"},
        {"id": "armour.focus", "text": "Focus"},
        {"id": "armour.buckler", "text": "Buckler"},
        {"id": "accessory", "text": "Any Accessory"},
        {"id": "accessory.amulet", "text": "Amulet"},
        {"id": "accessory.belt", "text": "Belt"},
        {"id": "accessory.ring", "text": "Ring"},
        {"id": "gem", "text": "Any Gem"},
        {"id": "jewel", "text": "Any Jewel"},
        {"id": "flask", "text": "Any Flask"},
        {"id": "flask.life", "text": "Life Flask"},
        {"id": "flask.mana", "text": "Mana Flask"},
        {"id": "flask.charm", "text": "Charm"},
        {"id": "map.waystone", "text": "Waystone"},
        {"id": "map.tablet", "text": "Tablet"},
        {"id": "currency", "text": "Currency"},
    ],
    "rarities": [
        {"id": "", "text": "Any"},
        {"id": "normal", "text": "Normal"},
        {"id": "magic", "text": "Magic"},
        {"id": "rare", "text": "Rare"},
        {"id": "unique", "text": "Unique"},
        {"id": "uniquefoil", "text": "Unique (Foil)"},
        {"id": "nonunique", "text": "Any Non-Unique"},
    ],
    "statuses": [
        {"id": "available", "text": "Instant Buyout and In Person"},
        {"id": "securable", "text": "Instant Buyout"},
        {"id": "onlineleague", "text": "In Person (Online in League)"},
        {"id": "online", "text": "In Person (Online)"},
        {"id": "any", "text": "Any"},
    ],
    "currencies": [
        {"id": "", "text": "Exalted Orb Equivalent"},
        {"id": "exalted_divine", "text": "Exalted or Divine Orbs"},
        {"id": "exalted", "text": "Exalted Orb"},
        {"id": "divine", "text": "Divine Orb"},
        {"id": "chaos", "text": "Chaos Orb"},
        {"id": "alch", "text": "Orb of Alchemy"},
        {"id": "regal", "text": "Regal Orb"},
        {"id": "vaal", "text": "Vaal Orb"},
        {"id": "annul", "text": "Orb of Annulment"},
        {"id": "mirror", "text": "Mirror of Kalandra"},
    ],
    "indexedOptions": [
        {"id": "", "text": "Any Time"},
        {"id": "1hour", "text": "Up to an Hour Ago"},
        {"id": "3hours", "text": "Up to 3 Hours Ago"},
        {"id": "12hours", "text": "Up to 12 Hours Ago"},
        {"id": "1day", "text": "Up to a Day Ago"},
        {"id": "3days", "text": "Up to 3 Days Ago"},
        {"id": "1week", "text": "Up to a Week Ago"},
        {"id": "2weeks", "text": "Up to 2 Weeks Ago"},
        {"id": "1month", "text": "Up to 1 Month Ago"},
        {"id": "2months", "text": "Up to 2 Months Ago"},
    ],
    "stats": [
        {"id": "pseudo.pseudo_total_life", "text": "+# total maximum Life", "type": "pseudo"},
        {"id": "pseudo.pseudo_total_elemental_resistance", "text": "+#% total Elemental Resistance", "type": "pseudo"},
        {"id": "pseudo.pseudo_total_fire_resistance", "text": "+#% total to Fire Resistance", "type": "pseudo"},
        {"id": "pseudo.pseudo_total_cold_resistance", "text": "+#% total to Cold Resistance", "type": "pseudo"},
        {"id": "pseudo.pseudo_total_lightning_resistance", "text": "+#% total to Lightning Resistance", "type": "pseudo"},
        {"id": "pseudo.pseudo_total_chaos_resistance", "text": "+#% total to Chaos Resistance", "type": "pseudo"},
        {"id": "pseudo.pseudo_total_strength", "text": "+# total to Strength", "type": "pseudo"},
        {"id": "pseudo.pseudo_total_dexterity", "text": "+# total to Dexterity", "type": "pseudo"},
        {"id": "pseudo.pseudo_total_intelligence", "text": "+# total to Intelligence", "type": "pseudo"},
        {"id": "explicit.stat_3299347043", "text": "# to maximum Life", "type": "explicit"},
        {"id": "explicit.stat_1050105434", "text": "# to maximum Mana", "type": "explicit"},
    ],
}


def _safe_float(val: Any, default: float = 0.0) -> float:
    if isinstance(val, bool):
        return default
    try:
        f = float(val)
    except (TypeError, ValueError):
        return default
    return f if math.isfinite(f) else default


def _parse_optional_number(val: Any, field_name: str, *, allow_negative: bool = False) -> float | int | None:
    if val is None or (isinstance(val, str) and not val.strip()):
        return None
    if isinstance(val, bool):
        raise ValueError(f"{field_name} must be a finite number.")
    try:
        f = float(val)
    except (TypeError, ValueError) as exc:
        raise ValueError(f"{field_name} must be a finite number.") from exc
    if not math.isfinite(f):
        raise ValueError(f"{field_name} must be a finite number.")
    if not allow_negative and f < 0:
        raise ValueError(f"{field_name} must be a non-negative finite number.")
    if f.is_integer() and abs(f) < 1e15:
        return int(f)
    return f


def _parse_optional_price(val: Any, field_name: str) -> float | int | None:
    return _parse_optional_number(val, field_name, allow_negative=False)


def _parse_optional_bool_option(val: Any, field_name: str) -> str | None:
    if isinstance(val, dict):
        val = val.get("option")
    if val is None:
        return None
    if isinstance(val, bool):
        return "true" if val else "false"
    s = str(val).strip().lower()
    if s in ("", "any", "none", "null"):
        return None
    if s in ("true", "yes", "1"):
        return "true"
    if s in ("false", "no", "0"):
        return "false"
    raise ValueError(f"{field_name} must be 'true', 'false', or empty.")


def _parse_option_str(val: Any) -> str:
    if isinstance(val, dict):
        val = val.get("option")
    if val is None:
        return ""
    s = str(val).strip()
    if s.lower() in ("any", "none", "null"):
        return ""
    return s


def _extract_group_dict(filters: dict[str, Any], *group_names: str) -> dict[str, Any]:
    merged: dict[str, Any] = {}
    for gname in group_names:
        raw = filters.get(gname)
        if isinstance(raw, dict):
            inner = raw.get("filters")
            if isinstance(inner, dict):
                merged.update(inner)
            else:
                merged.update(raw)
    return merged


def _extract_min_max_field(
    group_dict: dict[str, Any],
    flat_dict: dict[str, Any],
    field_id: str,
    aliases: tuple[str, ...] = (),
    *,
    allow_negative: bool = False,
) -> dict[str, float | int] | None:
    keys = (field_id, *aliases)
    raw_min: Any = None
    raw_max: Any = None
    for src in (group_dict, flat_dict):
        if not src:
            continue
        for k in keys:
            spec = src.get(k)
            if isinstance(spec, dict):
                if raw_min is None and "min" in spec:
                    raw_min = spec.get("min")
                if raw_max is None and "max" in spec:
                    raw_max = spec.get("max")
            if raw_min is None:
                for mk in (f"{k}Min", f"{k}_min", f"min_{k}", f"min{k[:1].upper()}{k[1:]}"):
                    if mk in src and src.get(mk) not in (None, ""):
                        raw_min = src.get(mk)
                        break
            if raw_max is None:
                for xk in (f"{k}Max", f"{k}_max", f"max_{k}", f"max{k[:1].upper()}{k[1:]}"):
                    if xk in src and src.get(xk) not in (None, ""):
                        raw_max = src.get(xk)
                        break
    min_val = _parse_optional_number(raw_min, f"{field_id}.min", allow_negative=allow_negative)
    max_val = _parse_optional_number(raw_max, f"{field_id}.max", allow_negative=allow_negative)
    out: dict[str, float | int] = {}
    if min_val is not None:
        out["min"] = min_val
    if max_val is not None:
        out["max"] = max_val
    return out or None


_FRAME_RARITY_MAP: dict[int, tuple[str, str]] = {
    0: ("NORMAL", "Normal"),
    1: ("MAGIC", "Magic"),
    2: ("RARE", "Rare"),
    3: ("UNIQUE", "Unique"),
    4: ("GEM", "Gem"),
    5: ("CURRENCY", "Currency"),
    9: ("RELIC", "Relic"),
}

_NAME_RARITY_MAP: dict[str, tuple[str, str]] = {
    "normal": ("NORMAL", "Normal"),
    "magic": ("MAGIC", "Magic"),
    "rare": ("RARE", "Rare"),
    "unique": ("UNIQUE", "Unique"),
    "relic": ("RELIC", "Relic"),
    "unique (foil)": ("RELIC", "Relic"),
    "uniquefoil": ("RELIC", "Relic"),
    "foil": ("RELIC", "Relic"),
    "gem": ("GEM", "Gem"),
    "currency": ("CURRENCY", "Currency"),
}


def _resolve_item_rarity(item: dict[str, Any]) -> tuple[str, str]:
    """Return `(UPPER_RARITY, TitleRarity)` handling frameType 0 (Normal) and 9 (Relic/Foil)."""
    raw_frame = item.get("frameType")
    raw_rarity = str(item.get("rarity") or "").strip().lower()
    if raw_frame is not None and not isinstance(raw_frame, bool):
        try:
            frame = int(raw_frame)
        except (TypeError, ValueError):
            frame = 2
        if frame == 9 or (
            frame == 3 and ("foil" in raw_rarity or "relic" in raw_rarity or bool(item.get("isRelic")))
        ):
            return ("RELIC", "Relic")
        if frame in _FRAME_RARITY_MAP:
            return _FRAME_RARITY_MAP[frame]
    if raw_rarity:
        if raw_rarity in _NAME_RARITY_MAP:
            return _NAME_RARITY_MAP[raw_rarity]
        if "foil" in raw_rarity or "relic" in raw_rarity:
            return ("RELIC", "Relic")
    return ("RARE", "Rare")


def _parse_item_properties(props: list[dict[str, Any]]) -> tuple[dict[str, float], dict[str, float]]:
    """Parse item properties into normalized numeric dicts (properties, defense_fallbacks)."""
    parsed: dict[str, float] = {
        "quality": 0.0,
        "aps": 0.0,
        "crit": 0.0,
        "block": 0.0,
        "spirit": 0.0,
    }
    defenses: dict[str, float] = {"ar": 0.0, "ev": 0.0, "es": 0.0}
    for prop in props or []:
        if not isinstance(prop, dict):
            continue
        pname = _clean_trade_mod(prop.get("name", "")).rstrip(":").strip().lower()
        vals = prop.get("values") or []
        if not pname or not vals or not isinstance(vals[0], (list, tuple)) or not vals[0]:
            continue
        m = re.search(r"[-+]?\d+(?:\.\d+)?", str(vals[0][0]))
        if not m:
            continue
        num = round(_safe_float(m.group(0), 0.0), 2)
        if "quality" in pname:
            parsed["quality"] = num
        elif "attacks per second" in pname:
            parsed["aps"] = num
        elif "critical" in pname and "chance" in pname:
            parsed["crit"] = num
        elif "block" in pname:
            parsed["block"] = num
        elif "spirit" in pname:
            parsed["spirit"] = num
        elif pname == "armour" or pname.startswith("armour"):
            defenses["ar"] = num
        elif "evasion" in pname:
            defenses["ev"] = num
        elif "energy shield" in pname:
            defenses["es"] = num
    return parsed, defenses


def _parse_trade_listing(entry: dict[str, Any]) -> dict[str, Any]:
    """Convert a single official Trade2 fetch result entry into a rich Studio listing dict."""
    listing = entry.get("listing") or {}
    item = entry.get("item") or {}
    price = listing.get("price") or {}
    acct = listing.get("account") or {}
    online = acct.get("online") or {}
    upper_rarity, _title_rarity = _resolve_item_rarity(item)

    req_lvl, req_str, req_dex, req_int = 0, 0, 0, 0
    for rq in item.get("requirements") or []:
        rname = _clean_trade_mod(rq.get("name", "")).lower()
        rvals = rq.get("values") or []
        rv = 0
        if rvals and isinstance(rvals[0], (list, tuple)) and rvals[0]:
            mnum = re.search(r"\d+", str(rvals[0][0]))
            if mnum:
                rv = int(mnum.group(0))
        if "level" in rname:
            req_lvl = rv
        elif "str" in rname:
            req_str = rv
        elif "dex" in rname:
            req_dex = rv
        elif "int" in rname:
            req_int = rv

    raw_price_amount = price.get("amount")
    safe_price_amount: float | int | None = None
    if isinstance(raw_price_amount, bool):
        safe_price_amount = None
    elif isinstance(raw_price_amount, int):
        safe_price_amount = raw_price_amount
    elif isinstance(raw_price_amount, float):
        safe_price_amount = raw_price_amount if math.isfinite(raw_price_amount) else None
    elif raw_price_amount is not None:
        pf = _safe_float(raw_price_amount, float("nan"))
        safe_price_amount = pf if math.isfinite(pf) else None

    raw_fee = listing.get("fee")
    safe_fee: int | None = None
    if isinstance(raw_fee, int) and not isinstance(raw_fee, bool):
        safe_fee = raw_fee
    elif raw_fee is not None and not isinstance(raw_fee, bool):
        ff = _safe_float(raw_fee, float("nan"))
        if math.isfinite(ff):
            safe_fee = int(round(ff))

    props_parsed, defense_fallbacks = _parse_item_properties(item.get("properties") or [])
    ext_raw = item.get("extended") if isinstance(item.get("extended"), dict) else {}
    extended = {
        "dps": round(_safe_float(ext_raw.get("dps"), 0.0), 2),
        "pdps": round(_safe_float(ext_raw.get("pdps"), 0.0), 2),
        "edps": round(_safe_float(ext_raw.get("edps"), 0.0), 2),
        "ar": round(_safe_float(ext_raw.get("ar"), defense_fallbacks["ar"]), 2),
        "ev": round(_safe_float(ext_raw.get("ev"), defense_fallbacks["ev"]), 2),
        "es": round(_safe_float(ext_raw.get("es"), defense_fallbacks["es"]), 2),
    }

    def _clean_mods(key: str) -> list[str]:
        out: list[str] = []
        for m in item.get(key) or []:
            cm = _clean_trade_mod(m)
            if cm:
                out.append(cm)
        return out

    return {
        "id": str(entry.get("id") or ""),
        "name": str(item.get("name") or item.get("typeLine") or ""),
        "baseType": str(item.get("baseType") or item.get("typeLine") or ""),
        "rarity": upper_rarity,
        "ilvl": int(item.get("ilvl") or 0),
        "reqLevel": req_lvl,
        "reqStr": req_str,
        "reqDex": req_dex,
        "reqInt": req_int,
        "corrupted": bool(item.get("corrupted", False)),
        "fractured": bool(item.get("fractured", False)),
        "mirrored": bool(item.get("duplicated", False) or item.get("mirrored", False)),
        "identified": bool(item.get("identified", True)),
        "icon": str(item.get("icon") or ""),
        "sockets": len(item.get("sockets") or []),
        "extended": extended,
        "properties": props_parsed,
        "enchantMods": _clean_mods("enchantMods"),
        "runeMods": _clean_mods("runeMods"),
        "implicitMods": _clean_mods("implicitMods"),
        "fracturedMods": _clean_mods("fracturedMods"),
        "explicitMods": _clean_mods("explicitMods"),
        "craftedMods": _clean_mods("craftedMods"),
        "desecratedMods": _clean_mods("desecratedMods"),
        "priceAmount": safe_price_amount,
        "priceCurrency": str(price.get("currency") or ""),
        "priceType": str(price.get("type") or ""),
        "fee": safe_fee,
        "isInstantBuyout": bool(listing.get("method") == "psapi" or safe_fee is not None),
        "account": str(acct.get("name") or ""),
        "lastChar": str(acct.get("lastCharacterName") or ""),
        "onlineStatus": str(online.get("status") or ("online" if online else "offline")),
        "indexed": str(listing.get("indexed") or ""),
        "whisper": str(listing.get("whisper") or ""),
        "rawText": _trade_item_to_pob_raw(item),
    }


def _put_bounded(cache: dict[Any, tuple[float, Any]], key: Any, value: tuple[float, Any], max_size: int = MAX_CACHE_ENTRIES) -> None:
    cache[key] = value
    while len(cache) > max_size:
        oldest_key = min(cache.items(), key=lambda kv: kv[1][0])[0]
        cache.pop(oldest_key, None)

ECONOMY_CATEGORIES: list[dict[str, str]] = [
    {"id": "Currency", "label": "Currency"},
    {"id": "Runes", "label": "Runes"},
    {"id": "SoulCores", "label": "Soul Cores"},
    {"id": "Delirium", "label": "Distilled Emotions"},
    {"id": "Ritual", "label": "Omens (Ritual)"},
    {"id": "Essences", "label": "Essences"},
    {"id": "Breach", "label": "Breach"},
    {"id": "Fragments", "label": "Fragments & Keys"},
    {"id": "UncutGems", "label": "Uncut Gems"},
    {"id": "LineageSupportGems", "label": "Lineage Supports"},
    {"id": "Idols", "label": "Idols & Tablets"},
    {"id": "Expedition", "label": "Expedition"},
]

_MARKUP_BRACKET_RE = re.compile(r"\[([^\]|]+)\|([^\]]+)\]")
_MARKUP_SIMPLE_RE = re.compile(r"\[([^\]]+)\]")


def _clean_trade_mod(mod: Any) -> str:
    """Normalize official PoE 2 Trade2 mod strings / objects into clean PoB2-friendly text."""
    if isinstance(mod, dict):
        text = str(mod.get("description") or mod.get("text") or "")
    else:
        text = str(mod or "")
    text = _MARKUP_BRACKET_RE.sub(r"\2", text)
    text = _MARKUP_SIMPLE_RE.sub(r"\1", text)
    return text.strip()


def _format_trade_mod_entry(mod: Any) -> str:
    """Clean a Trade2 mod string or dict while preserving explicit `flags` tags."""
    text = _clean_trade_mod(mod)
    if not text:
        return ""
    if isinstance(mod, dict) and isinstance(mod.get("flags"), dict):
        prefix = "".join(
            f"{{{fname}}}"
            for fname, enabled in mod["flags"].items()
            if enabled and isinstance(fname, str) and fname.isalpha() and f"{{{fname}}}" not in text
        )
        if prefix:
            return f"{prefix}{text}"
    return text


def _trade_item_to_pob_raw(item: dict[str, Any]) -> str:
    """Convert a live Trade2 API item JSON object into PoB2 raw item text (matching TradeQueryRequests.lua)."""
    _upper_rarity, rarity = _resolve_item_rarity(item)
    name = str(item.get("name") or "").strip()
    type_line = str(item.get("typeLine") or item.get("baseType") or "").strip()

    lines = [f"Rarity: {rarity}"]
    if name:
        lines.append(name)
    if type_line:
        lines.append(type_line)

    # Properties (Quality, Armour, Evasion, ES, Physical/Elemental Damage, APS, Crit, Spirit, Charm Slots, etc.)
    for p in item.get("properties") or []:
        if not isinstance(p, dict):
            continue
        raw_pname = _clean_trade_mod(p.get("name", ""))
        if not raw_pname:
            continue
        vals = p.get("values") or []
        val_strs = [str(v[0]) for v in vals if isinstance(v, (list, tuple)) and v]
        display_mode = p.get("displayMode")
        if display_mode == 3 or "{0}" in raw_pname:
            formatted = raw_pname
            for idx, vstr in enumerate(val_strs):
                formatted = formatted.replace(f"{{{idx}}}", vstr)
            formatted = formatted.strip()
            if formatted:
                lines.append(formatted)
        elif val_strs:
            pname = raw_pname.rstrip(":").strip()
            if pname:
                lines.append(f"{pname}: {', '.join(val_strs)}")
        else:
            pname = raw_pname.rstrip(":").strip()
            if pname:
                lines.append(pname)

    ilvl = item.get("ilvl")
    if ilvl:
        lines.append(f"Item Level: {ilvl}")

    sockets = item.get("sockets") or []
    if sockets:
        lines.append("Sockets: " + " ".join("S" for _ in sockets))

    for rq in item.get("requirements") or []:
        if not isinstance(rq, dict):
            continue
        rname = _clean_trade_mod(rq.get("name", "")).rstrip(":").strip().lower()
        if "level" in rname:
            rvals = rq.get("values") or []
            if rvals and isinstance(rvals[0], (list, tuple)) and rvals[0]:
                mnum = re.search(r"\d+", str(rvals[0][0]))
                if mnum:
                    lines.append(f"LevelReq: {mnum.group(0)}")
                    break

    def _collect_mods(key: str) -> list[str]:
        out: list[str] = []
        for m in item.get(key) or []:
            cm = _format_trade_mod_entry(m)
            if cm:
                out.append(cm)
        return out

    enchant_mods = _collect_mods("enchantMods")
    rune_mods = _collect_mods("runeMods")
    implicit_mods = _collect_mods("implicitMods")
    fractured_mods = _collect_mods("fracturedMods")
    explicit_mods = _collect_mods("explicitMods")
    desecrated_mods = _collect_mods("desecratedMods")
    crafted_mods = _collect_mods("craftedMods")

    lines.append(f"Implicits: {len(enchant_mods) + len(rune_mods) + len(implicit_mods)}")

    for m in enchant_mods:
        if "{enchant}" in m or m.endswith(" (enchant)"):
            lines.append(m)
        else:
            lines.append(f"{{enchant}}{m}")

    for m in rune_mods:
        has_enchant = "{enchant}" in m or m.endswith(" (enchant)")
        has_rune = "{rune}" in m or m.endswith(" (rune)")
        prefix = ("" if has_enchant else "{enchant}") + ("" if has_rune else "{rune}")
        lines.append(f"{prefix}{m}")

    for m in implicit_mods:
        if "{implicit}" in m or m.endswith(" (implicit)"):
            lines.append(m)
        else:
            lines.append(f"{m} (implicit)")

    for m in fractured_mods:
        if "{fractured}" in m or m.endswith(" (fractured)"):
            lines.append(m)
        else:
            lines.append(f"{{fractured}}{m}")

    for m in explicit_mods:
        lines.append(m)

    for m in desecrated_mods:
        if "{desecrated}" in m or m.endswith(" (desecrated)"):
            lines.append(m)
        else:
            lines.append(f"{{desecrated}}{m}")

    for m in crafted_mods:
        if "{crafted}" in m or m.endswith(" (crafted)"):
            lines.append(m)
        else:
            lines.append(f"{{crafted}}{m}")

    if item.get("mirrored") or item.get("duplicated"):
        lines.append("Mirrored")
    if item.get("doubleCorrupted"):
        lines.append("Twice Corrupted")
    elif item.get("corrupted"):
        lines.append("Corrupted")
    if item.get("sanctified"):
        lines.append("Sanctified")

    return "\n".join(lines)


class EconomyTradeClient:
    """Thread-safe live PoE 2 Economy (poe.ninja) + Trade2 API client with smart caching."""

    def __init__(self) -> None:
        self._lock = threading.Lock()
        self._trade_rate_lock = threading.Lock()
        self._leagues_cache: tuple[float, list[dict[str, Any]]] | None = None
        self._overview_cache: dict[tuple[str, str], tuple[float, dict[str, Any]]] = {}
        self._bundle_cache: dict[str, tuple[float, dict[str, Any]]] = {}
        self._item_price_cache: dict[str, tuple[float, dict[str, Any]]] = {}
        self._trade_cache: dict[str, tuple[float, dict[str, Any]]] = {}
        self._trade_metadata_cache: tuple[float, bool, dict[str, Any]] | None = None
        self._last_trade_req = 0.0

    def _http_json(self, url: str, payload: dict[str, Any] | None = None, timeout: float = 12.0) -> Any:
        headers = {
            "User-Agent": USER_AGENT,
            "Accept": "application/json",
        }
        data: bytes | None = None
        if payload is not None:
            headers["Content-Type"] = "application/json"
            data = json.dumps(payload, allow_nan=False).encode("utf-8")
        req = urllib.request.Request(url, data=data, headers=headers)
        try:
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                raw_bytes = resp.read(MAX_API_RESPONSE_BYTES + 1)
                if len(raw_bytes) > MAX_API_RESPONSE_BYTES:
                    raise RuntimeError(
                        f"Response from {urllib.parse.urlsplit(url).netloc} exceeded 5 MiB size limit."
                    )
                raw = raw_bytes.decode("utf-8", errors="replace")
                return json.loads(raw)
        except urllib.error.HTTPError as exc:
            err_body = ""
            try:
                err_body = exc.read(400).decode("utf-8", errors="replace")
            except Exception:
                pass
            if exc.code == 429:
                raise RuntimeError("Rate-limited by Path of Exile Trade API — wait a few seconds and retry.") from exc
            raise RuntimeError(f"HTTP {exc.code} from {urllib.parse.urlsplit(url).netloc}: {err_body[:180]}") from exc
        except urllib.error.URLError as exc:
            raise RuntimeError(f"Network error contacting {urllib.parse.urlsplit(url).netloc}: {exc.reason}") from exc

    def get_leagues(self, force: bool = False) -> list[dict[str, Any]]:
        now = time.time()
        with self._lock:
            if not force and self._leagues_cache and (now - self._leagues_cache[0]) < 300.0:
                return self._leagues_cache[1]

        leagues: list[dict[str, Any]] = []
        seen_ids: set[str] = set()
        try:
            idx = self._http_json(f"{POE_NINJA_BASE}/data/index-state")
            for lg in idx.get("economyLeagues", []):
                name = str(lg.get("name") or "").strip()
                if name and name not in seen_ids:
                    seen_ids.add(name)
                    leagues.append({
                        "id": name,
                        "name": str(lg.get("displayName") or name),
                        "hardcore": bool(lg.get("hardcore", False)),
                        "indexed": bool(lg.get("indexed", True)),
                    })
        except Exception:
            pass

        if not leagues:
            # Fallback to official Trade2 leagues
            try:
                t2 = self._http_json(f"{POE_TRADE2_BASE}/data/leagues")
                for lg in t2.get("result", []):
                    if str(lg.get("realm") or "").strip().lower() != "poe2":
                        continue
                    lid = str(lg.get("id") or "").strip()
                    if lid and "SSF" not in lid and lid not in seen_ids:
                        seen_ids.add(lid)
                        leagues.append({
                            "id": lid,
                            "name": str(lg.get("text") or lid),
                            "hardcore": "HC" in lid or "Hardcore" in lid,
                            "indexed": True,
                        })
            except Exception:
                pass

        if not leagues:
            leagues = [{"id": "Standard", "name": "Standard", "hardcore": False, "indexed": True}]

        with self._lock:
            self._leagues_cache = (now, leagues)
        return leagues

    def get_economy_overview(self, league: str = "", category: str = "Currency", force: bool = False) -> dict[str, Any]:
        leagues = self.get_leagues()
        if not league:
            league = leagues[0]["id"] if leagues else "Standard"
        if not category:
            category = "Currency"

        cache_key = (league, category)
        now = time.time()
        with self._lock:
            cached = self._overview_cache.get(cache_key)
            if not force and cached and (now - cached[0]) < 120.0:
                return cached[1]

        url = (
            f"{POE_NINJA_BASE}/economy/exchange/current/overview"
            f"?league={urllib.parse.quote(league)}&type={urllib.parse.quote(category)}"
        )
        raw = self._http_json(url)
        core = raw.get("core") or {}
        rates = core.get("rates") or {}
        ex_per_div = _safe_float(rates.get("exalted"), 0.0)
        chaos_per_div = _safe_float(rates.get("chaos"), 0.0)

        # Build lookup map from both core.items and top-level items
        item_meta: dict[str, dict[str, Any]] = {}
        for src_list in (core.get("items") or [], raw.get("items") or []):
            for it in src_list:
                iid = str(it.get("id") or "")
                if iid:
                    item_meta[iid] = it

        rows: list[dict[str, Any]] = []
        # Include Divine Orb explicitly when viewing Currency since primaryValue is denominated in Divine
        seen_ids: set[str] = set()
        for ln in raw.get("lines") or []:
            iid = str(ln.get("id") or "")
            if not iid:
                continue
            seen_ids.add(iid)
            meta = item_meta.get(iid) or {}
            div_val = _safe_float(ln.get("primaryValue"), 0.0)
            ex_val = round(div_val * ex_per_div, 2) if ex_per_div > 0 else 0.0
            chaos_val = round(div_val * chaos_per_div, 2) if chaos_per_div > 0 else 0.0
            spark = ln.get("sparkline") or {}
            spark_data = [_safe_float(x, 0.0) for x in (spark.get("data") or []) if x is not None]
            total_change = _safe_float(spark.get("totalChange"), 0.0)
            rows.append({
                "id": iid,
                "name": str(meta.get("name") or iid.replace("-", " ").title()),
                "category": str(meta.get("category") or category),
                "image": str(meta.get("image") or ""),
                "detailsId": str(meta.get("detailsId") or iid),
                "divineValue": round(div_val, 4),
                "exaltedValue": ex_val,
                "chaosValue": chaos_val,
                "volume": round(_safe_float(ln.get("volumePrimaryValue"), 0.0), 1),
                "maxVolumeCurrency": str(ln.get("maxVolumeCurrency") or ""),
                "maxVolumeRate": _safe_float(ln.get("maxVolumeRate"), 0.0),
                "totalChange": round(total_change, 2),
                "sparkline": spark_data,
            })

        if category == "Currency" and "divine" not in seen_ids and ex_per_div > 0:
            dmeta = item_meta.get("divine") or {}
            rows.append({
                "id": "divine",
                "name": str(dmeta.get("name") or "Divine Orb"),
                "category": "Currency",
                "image": str(dmeta.get("image") or ""),
                "detailsId": "divine-orb",
                "divineValue": 1.0,
                "exaltedValue": round(ex_per_div, 2),
                "chaosValue": round(chaos_per_div, 2),
                "volume": 99999.0,
                "maxVolumeCurrency": "exalted",
                "maxVolumeRate": round(ex_per_div, 2),
                "totalChange": 0.0,
                "sparkline": [0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0],
            })

        rows.sort(key=lambda r: (r["divineValue"], r["volume"]), reverse=True)

        # Build hero ticker summary for top benchmark currencies
        by_id = {r["id"]: r for r in rows}
        hero: list[dict[str, Any]] = []
        if category == "Currency":
            for hid in ("mirror", "divine", "perfect-jewellers-orb", "annul", "chaos", "chance", "exalted"):
                if hid in by_id:
                    hero.append(by_id[hid])

        result = {
            "league": league,
            "leagues": leagues,
            "category": category,
            "categories": ECONOMY_CATEGORIES,
            "updatedAt": int(now),
            "rates": {
                "exaltedPerDivine": round(ex_per_div, 2),
                "chaosPerDivine": round(chaos_per_div, 2),
                "exaltedPerChaos": round(ex_per_div / chaos_per_div, 2) if chaos_per_div > 0 else 0.0,
            },
            "hero": hero,
            "items": rows,
        }

        with self._lock:
            _put_bounded(self._overview_cache, cache_key, (now, result))
        return result

    def get_trade_metadata(self, force: bool = False) -> dict[str, Any]:
        """Fetch and cache official PoE 2 Trade2 filters and stats metadata for 6 hours."""
        now = time.time()
        stale_live: dict[str, Any] | None = None
        with self._lock:
            cached = self._trade_metadata_cache
            if cached is not None:
                ts, is_fallback, data = cached
                ttl = TRADE_METADATA_FALLBACK_TTL_SECONDS if is_fallback else TRADE_METADATA_TTL_SECONDS
                if not force and (now - ts) < ttl:
                    return data
                if not is_fallback:
                    stale_live = data

        def _extract_options(filter_groups: dict[str, dict[str, Any]], group_id: str, filter_id: str) -> list[dict[str, str]]:
            f_obj = (filter_groups.get(group_id) or {}).get(filter_id) or {}
            raw_opts = (f_obj.get("option") or {}).get("options") or []
            out: list[dict[str, str]] = []
            for opt in raw_opts:
                if not isinstance(opt, dict):
                    continue
                oid = opt.get("id")
                out.append({
                    "id": "" if oid is None else str(oid),
                    "text": str(opt.get("text") or ""),
                })
            return out

        try:
            filters_res = self._http_json(f"{POE_TRADE2_BASE}/data/filters", timeout=15.0)
            stats_res = self._http_json(f"{POE_TRADE2_BASE}/data/stats", timeout=15.0)

            filter_groups: dict[str, dict[str, Any]] = {}
            for grp in filters_res.get("result") or []:
                if not isinstance(grp, dict):
                    continue
                gid = str(grp.get("id") or "")
                if not gid:
                    continue
                fmap: dict[str, Any] = {}
                for f in grp.get("filters") or []:
                    if isinstance(f, dict) and f.get("id"):
                        fmap[str(f["id"])] = f
                filter_groups[gid] = fmap

            categories = _extract_options(filter_groups, "type_filters", "category")
            rarities = _extract_options(filter_groups, "type_filters", "rarity")
            statuses = _extract_options(filter_groups, "status_filters", "status")
            currencies = _extract_options(filter_groups, "trade_filters", "price")
            indexed_options = _extract_options(filter_groups, "trade_filters", "indexed")

            stat_groups_by_key: dict[str, list[dict[str, Any]]] = {}
            for grp in stats_res.get("result") or []:
                if not isinstance(grp, dict):
                    continue
                gid = str(grp.get("id") or "").strip().lower()
                glabel = str(grp.get("label") or "").strip().lower()
                entries = grp.get("entries") or []
                key = gid if gid in _STAT_GROUP_ORDER else (glabel if glabel in _STAT_GROUP_ORDER else "")
                if key and isinstance(entries, list):
                    stat_groups_by_key.setdefault(key, []).extend(entries)

            stats: list[dict[str, str]] = []
            seen_stat_ids: set[str] = set()
            for gkey in _STAT_GROUP_ORDER:
                for entry in stat_groups_by_key.get(gkey) or []:
                    if not isinstance(entry, dict):
                        continue
                    sid = str(entry.get("id") or "").strip()
                    stext = str(entry.get("text") or "").strip()
                    if not sid or not stext or sid in seen_stat_ids:
                        continue
                    seen_stat_ids.add(sid)
                    stype = str(entry.get("type") or gkey).strip().lower()
                    stats.append({
                        "id": sid,
                        "text": stext,
                        "type": stype,
                    })

            meta = {
                "categories": categories or list(_FALLBACK_TRADE_METADATA["categories"]),
                "rarities": rarities or list(_FALLBACK_TRADE_METADATA["rarities"]),
                "statuses": statuses or list(_FALLBACK_TRADE_METADATA["statuses"]),
                "currencies": currencies or list(_FALLBACK_TRADE_METADATA["currencies"]),
                "indexedOptions": indexed_options or list(_FALLBACK_TRADE_METADATA["indexedOptions"]),
                "stats": stats or list(_FALLBACK_TRADE_METADATA["stats"]),
                "updatedAt": int(now),
                "fallback": False,
            }
            with self._lock:
                self._trade_metadata_cache = (now, False, meta)
            return meta
        except Exception:
            if stale_live is not None:
                return stale_live
            fallback_meta = {
                "categories": [dict(x) for x in _FALLBACK_TRADE_METADATA["categories"]],
                "rarities": [dict(x) for x in _FALLBACK_TRADE_METADATA["rarities"]],
                "statuses": [dict(x) for x in _FALLBACK_TRADE_METADATA["statuses"]],
                "currencies": [dict(x) for x in _FALLBACK_TRADE_METADATA["currencies"]],
                "indexedOptions": [dict(x) for x in _FALLBACK_TRADE_METADATA["indexedOptions"]],
                "stats": [dict(x) for x in _FALLBACK_TRADE_METADATA["stats"]],
                "updatedAt": int(now),
                "fallback": True,
            }
            with self._lock:
                self._trade_metadata_cache = (now, True, fallback_meta)
            return fallback_meta

    def fetch_trade_listings(
        self,
        league: str,
        qid: str,
        ids: list[str],
        *,
        _skip_pace: bool = False,
    ) -> list[dict[str, Any]]:
        """Fetch up to 10 live Trade2 item listings by query ID and listing IDs."""
        del league  # Reserved for caller parity; Trade2 fetch endpoint is keyed by qid + realm=poe2
        clean_qid = str(qid or "").strip()
        if not clean_qid:
            raise ValueError("qid must be a non-empty string.")
        if not isinstance(ids, list):
            raise ValueError("ids must be a list of listing ID strings.")
        if len(ids) > 10:
            raise ValueError("At most 10 listing IDs may be fetched per request.")
        clean_ids: list[str] = []
        for raw_id in ids:
            if not isinstance(raw_id, str) or not raw_id.strip():
                raise ValueError("Every listing ID in ids must be a non-empty string.")
            clean_ids.append(raw_id.strip())
        if not clean_ids:
            return []

        if not _skip_pace:
            with self._trade_rate_lock:
                wait = 0.6 - (time.time() - self._last_trade_req)
                if wait > 0:
                    time.sleep(wait)
                self._last_trade_req = time.time()

        quoted_ids = ",".join(urllib.parse.quote(i, safe="") for i in clean_ids)
        quoted_qid = urllib.parse.quote(clean_qid, safe="")
        fetch_url = f"{POE_TRADE2_BASE}/fetch/{quoted_ids}?query={quoted_qid}&realm=poe2"
        fetched = self._http_json(fetch_url, timeout=14.0)
        return [
            _parse_trade_listing(entry)
            for entry in (fetched.get("result") or [])
            if isinstance(entry, dict)
        ]

    def search_trade2(
        self,
        league: str = "",
        query_text: str = "",
        base_type: str = "",
        min_price: float | None = None,
        max_price: float | None = None,
        currency: str = "",
        online_only: bool = True,
        sort_by: str = "price",
        limit: int = 10,
        status: str = "",
        category: str = "",
        rarity: str = "",
        filters: dict[str, Any] | None = None,
        stat_filters: list[dict[str, Any]] | None = None,
        stat_group_type: str = "and",
        stat_group_min: int | None = None,
    ) -> dict[str, Any]:
        leagues = self.get_leagues()
        if not league:
            league = leagues[0]["id"] if leagues else "Standard"

        if filters is not None and not isinstance(filters, dict):
            raise ValueError("filters must be a JSON object.")
        flt = filters or {}

        query_text = (query_text or "").strip()
        base_type = (base_type or "").strip()

        if isinstance(limit, bool):
            raise ValueError("limit must be an integer between 1 and 10.")
        limit_num = _parse_optional_number(limit, "limit", allow_negative=False)
        limit_int = max(1, min(10, int(limit_num if limit_num is not None else 10)))

        # Resolve status ("available" | "securable" | "onlineleague" | "online" | "any")
        status_grp = _extract_group_dict(flt, "status_filters", "statusFilters")
        raw_status = status or status_grp.get("status") or flt.get("status")
        if isinstance(raw_status, dict):
            raw_status = raw_status.get("option")
        status_str = str(raw_status or "").strip().lower()
        if not status_str:
            status_str = "available" if online_only else "any"
        if status_str not in _VALID_TRADE_STATUSES:
            raise ValueError(f"Invalid trade status: {status_str!r}")

        # Group views (supports both nested PoE 2 groups and flat keys inside `filters`)
        type_grp = _extract_group_dict(flt, "type_filters", "typeFilters")
        equip_grp = _extract_group_dict(flt, "equipment_filters", "equipmentFilters")
        req_grp = _extract_group_dict(flt, "req_filters", "reqFilters")
        misc_grp = _extract_group_dict(flt, "misc_filters", "miscFilters")
        trade_grp = _extract_group_dict(flt, "trade_filters", "tradeFilters")

        q_filters: dict[str, Any] = {}

        # 1. type_filters
        type_out: dict[str, Any] = {}
        cat_val = _parse_option_str(category) or _parse_option_str(type_grp.get("category")) or _parse_option_str(flt.get("category"))
        if cat_val:
            type_out["category"] = {"option": cat_val}
        rar_val = _parse_option_str(rarity) or _parse_option_str(type_grp.get("rarity")) or _parse_option_str(flt.get("rarity"))
        if rar_val:
            type_out["rarity"] = {"option": rar_val}
        for fid in ("ilvl", "quality"):
            mm = _extract_min_max_field(type_grp, flt, fid)
            if mm:
                type_out[fid] = mm
        if type_out:
            q_filters["type_filters"] = {"filters": type_out}

        # 2. equipment_filters
        equip_out: dict[str, Any] = {}
        equip_specs: tuple[tuple[str, tuple[str, ...]], ...] = (
            ("damage", ()),
            ("aps", ()),
            ("crit", ()),
            ("dps", ()),
            ("pdps", ()),
            ("edps", ()),
            ("ar", ("armour",)),
            ("ev", ("evasion",)),
            ("es", ("energyShield", "energy_shield")),
            ("block", ()),
            ("spirit", ()),
            ("rune_sockets", ("runeSockets",)),
        )
        for fid, aliases in equip_specs:
            mm = _extract_min_max_field(equip_grp, flt, fid, aliases)
            if mm:
                equip_out[fid] = mm
        if equip_out:
            q_filters["equipment_filters"] = {"filters": equip_out}

        # 3. req_filters
        req_out: dict[str, Any] = {}
        req_specs: tuple[tuple[str, tuple[str, ...]], ...] = (
            ("lvl", ("reqLevel", "reqLvl", "level")),
            ("str", ("reqStr",)),
            ("dex", ("reqDex",)),
            ("int", ("reqInt",)),
        )
        for fid, aliases in req_specs:
            mm = _extract_min_max_field(req_grp, flt, fid, aliases)
            if mm:
                req_out[fid] = mm
        if req_out:
            q_filters["req_filters"] = {"filters": req_out}

        # 4. misc_filters
        misc_out: dict[str, Any] = {}
        misc_bool_specs: tuple[tuple[str, tuple[str, ...]], ...] = (
            ("corrupted", ()),
            ("fractured_item", ("fractured", "fracturedItem")),
            ("mirrored", ()),
            ("identified", ()),
        )
        for fid, aliases in misc_bool_specs:
            raw_b: Any = None
            for src in (misc_grp, flt):
                if not src:
                    continue
                for k in (fid, *aliases):
                    if k in src and src.get(k) not in (None, ""):
                        raw_b = src.get(k)
                        break
                if raw_b is not None:
                    break
            opt_b = _parse_optional_bool_option(raw_b, fid)
            if opt_b is not None:
                misc_out[fid] = {"option": opt_b}

        misc_num_specs: tuple[tuple[str, tuple[str, ...]], ...] = (
            ("gem_level", ("gemLevel",)),
            ("gem_sockets", ("gemSockets",)),
        )
        for fid, aliases in misc_num_specs:
            mm = _extract_min_max_field(misc_grp, flt, fid, aliases)
            if mm:
                misc_out[fid] = mm
        if misc_out:
            q_filters["misc_filters"] = {"filters": misc_out}

        # 5. trade_filters
        trade_out: dict[str, Any] = {}
        price_raw = trade_grp.get("price") if isinstance(trade_grp.get("price"), dict) else {}
        if not price_raw and isinstance(flt.get("price"), dict):
            price_raw = flt.get("price") or {}

        raw_min_p = min_price if min_price not in (None, "") else (
            price_raw.get("min") if price_raw.get("min") not in (None, "") else flt.get("minPrice")
        )
        raw_max_p = max_price if max_price not in (None, "") else (
            price_raw.get("max") if price_raw.get("max") not in (None, "") else flt.get("maxPrice")
        )
        min_price_val = _parse_optional_price(raw_min_p, "minPrice")
        max_price_val = _parse_optional_price(raw_max_p, "maxPrice")
        curr_val = (
            _parse_option_str(currency)
            or _parse_option_str(price_raw.get("option"))
            or _parse_option_str(flt.get("currency"))
        )

        price_filter: dict[str, Any] = {}
        if min_price_val is not None and min_price_val > 0:
            price_filter["min"] = min_price_val
        if max_price_val is not None and max_price_val > 0:
            price_filter["max"] = max_price_val
        if curr_val:
            price_filter["option"] = curr_val
        if price_filter:
            trade_out["price"] = price_filter

        indexed_val = _parse_option_str(trade_grp.get("indexed")) or _parse_option_str(flt.get("indexed"))
        if indexed_val:
            trade_out["indexed"] = {"option": indexed_val}

        raw_collapse = trade_grp.get("collapse") if "collapse" in trade_grp else flt.get("collapse")
        collapse_opt = _parse_optional_bool_option(raw_collapse, "collapse")
        if collapse_opt is not None:
            trade_out["collapse"] = {"option": collapse_opt}

        raw_acct = trade_grp.get("account") if "account" in trade_grp else flt.get("account")
        if isinstance(raw_acct, dict):
            raw_acct = raw_acct.get("input")
        acct_str = str(raw_acct or "").strip()
        if acct_str:
            trade_out["account"] = {"input": acct_str}

        if trade_out:
            q_filters["trade_filters"] = {"filters": trade_out}

        # 6. stats group ("and" or "count")
        raw_stats = stat_filters
        if raw_stats is None:
            raw_stats = flt.get("statFilters") if "statFilters" in flt else flt.get("stat_filters")
        if raw_stats is not None and not isinstance(raw_stats, list):
            raise ValueError("statFilters must be a list of stat filter objects.")

        built_stats: list[dict[str, Any]] = []
        for idx, sf in enumerate(raw_stats or []):
            if not isinstance(sf, dict):
                raise ValueError(f"statFilters[{idx}] must be an object.")
            if bool(sf.get("disabled", False)):
                continue
            sid = str(sf.get("id") or "").strip()
            if not sid:
                continue
            if not _SAFE_STAT_ID_RE.match(sid):
                raise ValueError(f"Invalid stat filter id: {sid!r}")
            s_min = _parse_optional_number(sf.get("min"), f"statFilters[{idx}].min", allow_negative=True)
            s_max = _parse_optional_number(sf.get("max"), f"statFilters[{idx}].max", allow_negative=True)
            val_obj: dict[str, Any] = {}
            if s_min is not None:
                val_obj["min"] = s_min
            if s_max is not None:
                val_obj["max"] = s_max
            built_stats.append({"id": sid, "value": val_obj, "disabled": False})

        grp_type = str(
            stat_group_type or flt.get("statGroupType") or flt.get("stat_group_type") or "and"
        ).strip().lower()
        if grp_type not in ("and", "count"):
            raise ValueError(f"Invalid statGroupType: {grp_type!r} (expected 'and' or 'count').")

        stat_group: dict[str, Any]
        if grp_type == "count" and built_stats:
            raw_gmin = stat_group_min
            if raw_gmin is None:
                raw_gmin = flt.get("statGroupMin") if "statGroupMin" in flt else flt.get("stat_group_min")
            gmin_num = _parse_optional_number(raw_gmin, "statGroupMin", allow_negative=False)
            gmin_int = max(1, int(gmin_num)) if gmin_num is not None else 1
            stat_group = {"type": "count", "value": {"min": gmin_int}, "filters": built_stats}
        else:
            stat_group = {"type": "and", "filters": built_stats}

        # 7. Sort clause
        sort_key = str(sort_by or "price").strip()
        if sort_key.startswith("stat:"):
            sort_stat_id = sort_key[5:].strip()
            if not sort_stat_id or not _SAFE_STAT_ID_RE.match(sort_stat_id):
                raise ValueError(f"Invalid stat sort identifier: {sort_key!r}")
            sort_obj = {f"stat.{sort_stat_id}": "desc"}
        else:
            sort_obj = _SORT_MAP.get(sort_key, {"price": "asc"})

        q_obj: dict[str, Any] = {
            "status": {"option": status_str},
            "stats": [stat_group],
        }
        if query_text:
            # Official Trade2 supports `term` for fuzzy search across both Unique names & base types!
            q_obj["term"] = query_text
        if base_type:
            q_obj["type"] = base_type
        if q_filters:
            q_obj["filters"] = q_filters

        body = {
            "query": q_obj,
            "sort": sort_obj,
        }

        cache_sig = json.dumps(
            {"league": league, "body": body, "limit": limit_int},
            sort_keys=True,
            separators=(",", ":"),
            allow_nan=False,
        )
        now = time.time()
        with self._lock:
            cached = self._trade_cache.get(cache_sig)
            if cached and (now - cached[0]) < 45.0:
                return cached[1]

        # Gentle client-side pacing (<= 1 search per 0.8s) on its own lock so overview/cache reads never stall
        with self._trade_rate_lock:
            wait = 0.8 - (time.time() - self._last_trade_req)
            if wait > 0:
                time.sleep(wait)
            self._last_trade_req = time.time()

        quoted_league = urllib.parse.quote(league, safe="")
        search_url = f"{POE_TRADE2_BASE}/search/poe2/{quoted_league}"
        search_res = self._http_json(search_url, payload=body, timeout=14.0)
        qid = str(search_res.get("id") or "")
        total = int(search_res.get("total") or 0)
        all_ids = [str(i) for i in (search_res.get("result") or []) if i]
        result_ids = all_ids[:40]
        initial_ids = result_ids[:limit_int]
        quoted_qid = urllib.parse.quote(qid, safe="")
        trade_web_url = (
            f"https://www.pathofexile.com/trade2/search/poe2/{quoted_league}/{quoted_qid}"
            if qid
            else ""
        )

        listings = (
            self.fetch_trade_listings(league=league, qid=qid, ids=initial_ids, _skip_pace=True)
            if initial_ids and qid
            else []
        )

        out = {
            "league": league,
            "qid": qid,
            "queryId": qid,
            "total": total,
            "resultIds": result_ids,
            "tradeUrl": trade_web_url,
            "listings": listings,
            "fetchedAt": int(time.time()),
        }
        with self._lock:
            _put_bounded(self._trade_cache, cache_sig, (time.time(), out))
        return out

    def _price_to_exalted(self, amount: float | None, currency: str, rates: dict[str, Any], by_id: dict[str, dict[str, Any]] | None = None) -> float | None:
        if amount is None or not math.isfinite(amount) or amount <= 0:
            return None
        cur = str(currency or "").strip().lower()
        ex_per_div = _safe_float((rates or {}).get("exaltedPerDivine"), 300.0) or 300.0
        ex_per_chaos = _safe_float((rates or {}).get("exaltedPerChaos"), 15.0) or 15.0
        if cur in ("exalted", "ex", "exa", "exalted orb"):
            return amount
        if cur in ("divine", "div", "divine orb"):
            return amount * ex_per_div
        if cur in ("chaos", "c", "chaos orb"):
            return amount * ex_per_chaos
        if by_id and cur in by_id:
            ev = _safe_float(by_id[cur].get("exaltedValue"), 0.0)
            if ev > 0:
                return amount * ev
        # Sensible fallbacks for common minor currencies
        fallback_mult = {
            "alch": 0.25,
            "alchemy": 0.25,
            "regal": 0.15,
            "vaal": 0.6,
            "annul": ex_per_div * 0.4,
            "chance": 0.8,
            "mirror": ex_per_div * 2500.0,
            "aug": 0.02,
            "transmute": 0.01,
            "wisdom": 0.005,
        }
        if cur in fallback_mult:
            return amount * fallback_mult[cur]
        return None

    def get_price_bundle(self, league: str = "", force: bool = False) -> dict[str, Any]:
        """Fetch & cache bulk live poe.ninja prices for Currency, UncutGems, Lineage, Runes, SoulCores, and Delirium."""
        leagues = self.get_leagues()
        if not league:
            league = leagues[0]["id"] if leagues else "Standard"
        now = time.time()
        with self._lock:
            cached = self._bundle_cache.get(league)
            if not force and cached and (now - cached[0]) < 600.0:
                return cached[1]

        cats = ("Currency", "UncutGems", "LineageSupportGems", "Runes", "SoulCores", "Delirium", "Idols")
        results: dict[str, dict[str, Any]] = {}

        def _fetch_cat(cat: str) -> tuple[str, dict[str, Any] | None]:
            try:
                return cat, self.get_economy_overview(league=league, category=cat, force=force)
            except Exception:
                return cat, None

        with concurrent.futures.ThreadPoolExecutor(max_workers=len(cats)) as ex:
            for cat, ov in ex.map(_fetch_cat, cats):
                if ov:
                    results[cat] = ov

        rates: dict[str, Any] = {}
        if "Currency" in results:
            rates = dict(results["Currency"].get("rates") or {})
        else:
            for ov in results.values():
                if ov.get("rates"):
                    rates = dict(ov["rates"])
                    break

        items_by_name: dict[str, dict[str, Any]] = {}
        by_id: dict[str, dict[str, Any]] = {}
        for cat in cats:
            ov = results.get(cat)
            if not ov:
                continue
            for it in ov.get("items") or []:
                nm = str(it.get("name") or "").strip()
                iid = str(it.get("id") or "").strip()
                entry = {
                    "id": iid,
                    "name": nm,
                    "category": cat,
                    "exaltedValue": round(_safe_float(it.get("exaltedValue"), 0.0), 2),
                    "divineValue": round(_safe_float(it.get("divineValue"), 0.0), 4),
                    "chaosValue": round(_safe_float(it.get("chaosValue"), 0.0), 2),
                    "totalChange": round(_safe_float(it.get("totalChange"), 0.0), 2),
                }
                if iid and iid not in by_id:
                    by_id[iid] = entry
                if nm:
                    low = nm.lower()
                    if low not in items_by_name:
                        items_by_name[low] = entry
                    if cat == "LineageSupportGems" and not low.endswith(" support"):
                        items_by_name[f"{low} support"] = entry

        out = {
            "league": league,
            "rates": rates,
            "updatedAt": int(time.time()),
            "count": len(items_by_name),
            "items": items_by_name,
            "byId": by_id,
        }
        with self._lock:
            _put_bounded(self._bundle_cache, league, (time.time(), out))
        return out

    def get_item_avg_price(
        self,
        name: str = "",
        base_type: str = "",
        rarity: str = "",
        league: str = "",
        category: str = "",
        allow_trade: bool = True,
    ) -> dict[str, Any]:
        """Return live average market price for a Unique, Rune, Soul Core, Lineage Gem, or Currency."""
        clean_name = str(name or "").strip()
        clean_base = str(base_type or "").strip()
        clean_rarity = str(rarity or "").strip().upper()

        bundle = self.get_price_bundle(league=league)
        eff_league = bundle["league"]
        rates = bundle.get("rates") or {}
        ex_per_div = _safe_float(rates.get("exaltedPerDivine"), 300.0) or 300.0
        items_map = bundle.get("items") or {}
        by_id = bundle.get("byId") or {}

        # 1. Exact live poe.ninja match (Runes, Soul Cores, Lineage Gems, Currency, Uncut Gems, Delirium)
        for cand in (clean_name.lower(), clean_base.lower()):
            if cand and cand in items_map:
                hit = items_map[cand]
                return {
                    "found": True,
                    "source": "poe.ninja",
                    "league": eff_league,
                    "name": hit["name"],
                    "avgEx": hit["exaltedValue"],
                    "medianEx": hit["exaltedValue"],
                    "minEx": hit["exaltedValue"],
                    "avgDiv": hit["divineValue"],
                    "medianDiv": hit["divineValue"],
                    "totalChange": hit.get("totalChange", 0.0),
                    "sampleCount": 0,
                    "totalListings": 0,
                }

        # 2. Live PoE 2 Trade2 trimmed average for Uniques / Relics
        if not allow_trade or not clean_name:
            return {
                "found": False,
                "source": "none",
                "league": eff_league,
                "name": clean_name or clean_base,
            }

        is_unique = clean_rarity in ("UNIQUE", "RELIC", "")
        cache_key = f"{eff_league}|{clean_rarity}|{clean_name.lower()}|{clean_base.lower()}|{category.lower()}"
        now = time.time()
        with self._lock:
            cached = self._item_price_cache.get(cache_key)
            if cached:
                ttl = 1800.0 if cached[1].get("found") else 300.0
                if (now - cached[0]) < ttl:
                    return cached[1]

        try:
            search_res = self.search_trade2(
                league=eff_league,
                query_text=clean_name,
                rarity="unique" if is_unique else "",
                category=category,
                status="available",
                sort_by="price",
                limit=10,
            )
        except Exception as exc:
            return {
                "found": False,
                "source": "error",
                "league": eff_league,
                "name": clean_name,
                "error": str(exc),
            }

        listings = search_res.get("listings") or []
        prices_ex: list[float] = []
        for lst in listings:
            # Verify item name roughly matches the requested unique when rarity is unique
            lname = str(lst.get("name") or "").strip().lower()
            lbase = str(lst.get("baseType") or "").strip().lower()
            if is_unique and clean_name.lower() not in lname and clean_name.lower() not in lbase:
                continue
            p_ex = self._price_to_exalted(
                _safe_float(lst.get("priceAmount"), 0.0) or None,
                str(lst.get("priceCurrency") or ""),
                rates,
                by_id,
            )
            if p_ex is not None and p_ex > 0:
                prices_ex.append(p_ex)

        if not prices_ex:
            out_miss = {
                "found": False,
                "source": "trade2_empty",
                "league": eff_league,
                "name": clean_name,
                "totalListings": int(search_res.get("total") or 0),
                "tradeUrl": search_res.get("tradeUrl") or "",
            }
            with self._lock:
                _put_bounded(self._item_price_cache, cache_key, (time.time(), out_miss))
            return out_miss

        prices_ex.sort()
        # Trim the single lowest potential price-fixer and highest outlier when >= 5 samples exist
        trimmed = prices_ex[1:-1] if len(prices_ex) >= 5 else (prices_ex[1:] if len(prices_ex) >= 3 else prices_ex)
        avg_ex = round(sum(trimmed) / len(trimmed), 2)
        med_ex = round(float(statistics.median(trimmed)), 2)
        min_ex = round(prices_ex[0], 2)
        out = {
            "found": True,
            "source": "trade2_live",
            "league": eff_league,
            "name": clean_name,
            "avgEx": avg_ex,
            "medianEx": med_ex,
            "minEx": min_ex,
            "avgDiv": round(avg_ex / ex_per_div, 3) if ex_per_div > 0 else 0.0,
            "medianDiv": round(med_ex / ex_per_div, 3) if ex_per_div > 0 else 0.0,
            "exaltedPerDivine": round(ex_per_div, 2),
            "sampleCount": len(prices_ex),
            "totalListings": int(search_res.get("total") or len(prices_ex)),
            "tradeUrl": search_res.get("tradeUrl") or "",
        }
        with self._lock:
            _put_bounded(self._item_price_cache, cache_key, (time.time(), out))
        return out

    def quick_price_lookup(self, name: str, base_type: str = "", league: str = "") -> dict[str, Any] | None:
        """Fast price estimate: checks cached poe.ninja price bundle first."""
        res = self.get_item_avg_price(name=name, base_type=base_type, league=league, allow_trade=False)
        if res.get("found"):
            return {
                "source": res["source"],
                "league": res["league"],
                "exaltedValue": res["avgEx"],
                "divineValue": res["avgDiv"],
                "totalChange": res.get("totalChange", 0.0),
            }
        return None
