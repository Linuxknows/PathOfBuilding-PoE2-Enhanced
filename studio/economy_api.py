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

import json
import re
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
from typing import Any

USER_AGENT = "PlanOfExile2/2.0 (https://github.com/Linuxknows/Plan-of-Exile-2)"
POE_NINJA_BASE = "https://poe.ninja/poe2/api"
POE_TRADE2_BASE = "https://www.pathofexile.com/api/trade2"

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


def _trade_item_to_pob_raw(item: dict[str, Any]) -> str:
    """Convert a live Trade2 API item JSON object into standard PoE 2 Ctrl+C / PoB2 raw text."""
    frame = int(item.get("frameType", 2) or 2)
    rarity_map = {0: "Normal", 1: "Magic", 2: "Rare", 3: "Unique", 4: "Gem", 5: "Currency"}
    rarity = rarity_map.get(frame, "Rare")
    name = str(item.get("name") or "").strip()
    base = str(item.get("baseType") or item.get("typeLine") or "").strip()

    lines = [f"Rarity: {rarity}"]
    if name:
        lines.append(name)
    if base:
        lines.append(base)
    lines.append("--------")

    # Properties (Quality, Armour, Evasion, ES, Physical/Elemental Damage, APS, Crit)
    props = item.get("properties") or []
    prop_lines: list[str] = []
    for p in props:
        pname = _clean_trade_mod(p.get("name", ""))
        vals = p.get("values") or []
        if not pname:
            continue
        if vals:
            val_strs = [str(v[0]) for v in vals if isinstance(v, (list, tuple)) and v]
            if val_strs:
                prop_lines.append(f"{pname}: {', '.join(val_strs)}")
        else:
            prop_lines.append(pname)
    if prop_lines:
        lines.extend(prop_lines)
        lines.append("--------")

    ilvl = item.get("ilvl")
    if ilvl:
        lines.append(f"Item Level: {ilvl}")
        lines.append("--------")

    sockets = item.get("sockets") or []
    if sockets:
        lines.append("Sockets: " + " ".join("S" for _ in sockets))
        lines.append("--------")

    for key in ("enchantMods", "runeMods", "implicitMods"):
        mods = [_clean_trade_mod(m) for m in (item.get(key) or []) if _clean_trade_mod(m)]
        if mods:
            suffix = " (enchant)" if key == "enchantMods" else (" (rune)" if key == "runeMods" else " (implicit)")
            for m in mods:
                lines.append(m if m.endswith(")") else f"{m}{suffix}")
            lines.append("--------")

    for key in ("fracturedMods", "explicitMods", "desecratedMods", "craftedMods"):
        mods = [_clean_trade_mod(m) for m in (item.get(key) or []) if _clean_trade_mod(m)]
        if mods:
            for m in mods:
                lines.append(m)

    if item.get("corrupted"):
        lines.append("--------")
        lines.append("Corrupted")

    return "\n".join(lines)


class EconomyTradeClient:
    """Thread-safe live PoE 2 Economy (poe.ninja) + Trade2 API client with smart caching."""

    def __init__(self) -> None:
        self._lock = threading.Lock()
        self._leagues_cache: tuple[float, list[dict[str, Any]]] | None = None
        self._overview_cache: dict[tuple[str, str], tuple[float, dict[str, Any]]] = {}
        self._trade_cache: dict[str, tuple[float, dict[str, Any]]] = {}
        self._last_trade_req = 0.0

    def _http_json(self, url: str, payload: dict[str, Any] | None = None, timeout: float = 12.0) -> Any:
        headers = {
            "User-Agent": USER_AGENT,
            "Accept": "application/json",
        }
        data: bytes | None = None
        if payload is not None:
            headers["Content-Type"] = "application/json"
            data = json.dumps(payload).encode("utf-8")
        req = urllib.request.Request(url, data=data, headers=headers)
        try:
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                raw = resp.read().decode("utf-8", errors="replace")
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
        try:
            idx = self._http_json(f"{POE_NINJA_BASE}/data/index-state")
            for lg in idx.get("economyLeagues", []):
                name = str(lg.get("name") or "").strip()
                if name:
                    leagues.append({
                        "id": name,
                        "name": str(lg.get("displayName") or name),
                        "hardcore": bool(lg.get("hardcore", False)),
                        "indexed": bool(lg.get("indexed", True)),
                    })
        except Exception:
            # Fallback to official Trade2 leagues
            t2 = self._http_json(f"{POE_TRADE2_BASE}/data/leagues")
            for lg in t2.get("result", []):
                lid = str(lg.get("id") or "").strip()
                if lid and "SSF" not in lid:
                    leagues.append({
                        "id": lid,
                        "name": str(lg.get("text") or lid),
                        "hardcore": "HC" in lid or "Hardcore" in lid,
                        "indexed": True,
                    })

        if not leagues:
            leagues = [{"id": "Standard", "name": "Standard", "hardcore": False, "indexed": True}]

        with self._lock:
            self._leagues_cache = (now, leagues)
        return leagues

    def get_economy_overview(self, league: str = "", category: str = "Currency", force: bool = False) -> dict[str, Any]:
        leagues = self.get_leagues()
        if not league:
            league = leagues[0]["id"]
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
        ex_per_div = float(rates.get("exalted") or 0.0)
        chaos_per_div = float(rates.get("chaos") or 0.0)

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
            div_val = float(ln.get("primaryValue") or 0.0)
            ex_val = round(div_val * ex_per_div, 2) if ex_per_div > 0 else 0.0
            chaos_val = round(div_val * chaos_per_div, 2) if chaos_per_div > 0 else 0.0
            spark = ln.get("sparkline") or {}
            spark_data = [float(x) for x in (spark.get("data") or []) if x is not None]
            total_change = float(spark.get("totalChange") or 0.0)
            rows.append({
                "id": iid,
                "name": str(meta.get("name") or iid.replace("-", " ").title()),
                "category": str(meta.get("category") or category),
                "image": str(meta.get("image") or ""),
                "detailsId": str(meta.get("detailsId") or iid),
                "divineValue": round(div_val, 4),
                "exaltedValue": ex_val,
                "chaosValue": chaos_val,
                "volume": round(float(ln.get("volumePrimaryValue") or 0.0), 1),
                "maxVolumeCurrency": str(ln.get("maxVolumeCurrency") or ""),
                "maxVolumeRate": float(ln.get("maxVolumeRate") or 0.0),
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
            self._overview_cache[cache_key] = (now, result)
        return result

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
    ) -> dict[str, Any]:
        leagues = self.get_leagues()
        if not league:
            league = leagues[0]["id"]

        query_text = (query_text or "").strip()
        base_type = (base_type or "").strip()
        limit = max(1, min(10, int(limit or 10)))

        cache_sig = json.dumps(
            [league, query_text, base_type, min_price, max_price, currency, online_only, sort_by, limit],
            separators=(",", ":"),
        )
        now = time.time()
        with self._lock:
            cached = self._trade_cache.get(cache_sig)
            if cached and (now - cached[0]) < 45.0:
                return cached[1]

        # Gentle client-side pacing (<= 1 search per 0.8s) to respect GGG Trade2 API rate limits
        with self._lock:
            wait = 0.8 - (time.time() - self._last_trade_req)
            if wait > 0:
                time.sleep(wait)
            self._last_trade_req = time.time()

        q_obj: dict[str, Any] = {
            "status": {"option": "available" if online_only else "any"},
            "stats": [{"type": "and", "filters": []}],
        }
        if query_text:
            # Official Trade2 supports `term` for fuzzy search across both Unique names & base types!
            q_obj["term"] = query_text
        if base_type:
            q_obj["type"] = base_type

        trade_filters: dict[str, Any] = {}
        price_filter: dict[str, Any] = {}
        if min_price is not None and min_price > 0:
            price_filter["min"] = float(min_price)
        if max_price is not None and max_price > 0:
            price_filter["max"] = float(max_price)
        if currency and currency != "any":
            price_filter["option"] = currency
        if price_filter:
            trade_filters["price"] = price_filter
        if trade_filters:
            q_obj["filters"] = {"trade_filters": {"filters": trade_filters}}

        sort_map = {
            "price": {"price": "asc"},
            "price_desc": {"price": "desc"},
            "newest": {"indexed": "desc"},
        }
        body = {
            "query": q_obj,
            "sort": sort_map.get(sort_by, {"price": "asc"}),
        }

        search_url = f"{POE_TRADE2_BASE}/search/poe2/{urllib.parse.quote(league)}"
        search_res = self._http_json(search_url, payload=body, timeout=14.0)
        qid = str(search_res.get("id") or "")
        total = int(search_res.get("total") or 0)
        ids = (search_res.get("result") or [])[:limit]
        trade_web_url = f"https://www.pathofexile.com/trade2/search/poe2/{urllib.parse.quote(league)}/{qid}" if qid else ""

        listings: list[dict[str, Any]] = []
        if ids and qid:
            fetch_url = f"{POE_TRADE2_BASE}/fetch/{','.join(ids)}?query={urllib.parse.quote(qid)}&realm=poe2"
            fetched = self._http_json(fetch_url, timeout=14.0)
            for entry in fetched.get("result") or []:
                listing = entry.get("listing") or {}
                item = entry.get("item") or {}
                price = listing.get("price") or {}
                acct = listing.get("account") or {}
                online = acct.get("online") or {}
                frame = int(item.get("frameType", 2) or 2)
                rarity_map = {0: "NORMAL", 1: "MAGIC", 2: "RARE", 3: "UNIQUE", 4: "GEM", 5: "CURRENCY"}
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

                listings.append({
                    "id": str(entry.get("id") or ""),
                    "name": str(item.get("name") or item.get("typeLine") or ""),
                    "baseType": str(item.get("baseType") or item.get("typeLine") or ""),
                    "rarity": rarity_map.get(frame, "RARE"),
                    "ilvl": int(item.get("ilvl") or 0),
                    "reqLevel": req_lvl,
                    "reqStr": req_str,
                    "reqDex": req_dex,
                    "reqInt": req_int,
                    "corrupted": bool(item.get("corrupted", False)),
                    "icon": str(item.get("icon") or ""),
                    "sockets": len(item.get("sockets") or []),
                    "implicitMods": [_clean_trade_mod(m) for m in (item.get("implicitMods") or []) if _clean_trade_mod(m)],
                    "runeMods": [_clean_trade_mod(m) for m in (item.get("runeMods") or []) if _clean_trade_mod(m)],
                    "enchantMods": [_clean_trade_mod(m) for m in (item.get("enchantMods") or []) if _clean_trade_mod(m)],
                    "explicitMods": [_clean_trade_mod(m) for m in (item.get("explicitMods") or []) if _clean_trade_mod(m)],
                    "priceAmount": price.get("amount"),
                    "priceCurrency": str(price.get("currency") or ""),
                    "priceType": str(price.get("type") or ""),
                    "account": str(acct.get("name") or ""),
                    "lastChar": str(acct.get("lastCharacterName") or ""),
                    "onlineStatus": str(online.get("status") or ("online" if online else "offline")),
                    "indexed": str(listing.get("indexed") or ""),
                    "whisper": str(listing.get("whisper") or ""),
                    "rawText": _trade_item_to_pob_raw(item),
                })

        out = {
            "league": league,
            "queryId": qid,
            "total": total,
            "tradeUrl": trade_web_url,
            "listings": listings,
            "fetchedAt": int(time.time()),
        }
        with self._lock:
            self._trade_cache[cache_sig] = (time.time(), out)
        return out

    def quick_price_lookup(self, name: str, base_type: str = "", league: str = "") -> dict[str, Any] | None:
        """Fast price estimate for in-game Ctrl+C HUD: checks cached poe.ninja exchange first."""
        needle = (name or base_type or "").strip().lower()
        if not needle:
            return None
        try:
            ov = self.get_economy_overview(league=league, category="Currency")
            for it in ov.get("items", []):
                if it["name"].lower() == needle:
                    return {
                        "source": "poe.ninja",
                        "league": ov["league"],
                        "exaltedValue": it["exaltedValue"],
                        "divineValue": it["divineValue"],
                        "chaosValue": it["chaosValue"],
                        "totalChange": it["totalChange"],
                    }
        except Exception:
            pass
        return None
