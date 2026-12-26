#!/usr/bin/env python3
"""Disk-cached Path of Exile 2 item, rune & soul core artwork fetcher from poe2db.tw."""
from __future__ import annotations

import json
import re
import threading
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path
from typing import Optional

OG_IMAGE_RE = re.compile(
    r"""<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']""",
    re.IGNORECASE,
)
CDN_ART_RE = re.compile(r"https://cdn\.poe2db\.tw/image/Art/2DItems/[^\"'\s<>]+", re.IGNORECASE)

SLOT_FALLBACKS = {
    "Weapon 1": "icon_weapon.png",
    "Weapon 1 Swap": "icon_weapon_swap.png",
    "Weapon 2": "icon_weapon_2.png",
    "Weapon 2 Swap": "icon_weapon_2_swap.png",
    "Helmet": "icon_helmet.png",
    "Body Armour": "icon_body_armour.png",
    "Gloves": "icon_gloves.png",
    "Boots": "icon_boots.png",
    "Amulet": "icon_amulet.png",
    "Ring 1": "icon_ring_left.png",
    "Ring 2": "icon_ring_right.png",
    "Belt": "icon_belt.png",
    "Flask 1": "icon_flask.png",
    "Flask 2": "icon_flask.png",
    "Charm 1": "icon_jewel.png",
    "Charm 2": "icon_jewel.png",
    "Charm 3": "icon_jewel.png",
}


def to_poe2db_slug(name: str) -> str:
    s = (name or "").strip()
    if not s:
        return ""
    s = s.replace("'", "").replace("\u2019", "")
    s = re.sub(r"[^A-Za-z0-9]+", "_", s)
    return s.strip("_")


def candidate_slugs(name: str, base: str, rarity: str) -> list[str]:
    out: list[str] = []
    seen: set[str] = set()

    def add(raw: str) -> None:
        if not raw:
            return
        for variant in (
            raw,
            re.sub(r"^(Runeforged|Superior|Exceptional|Advanced|Expert)\s+", "", raw, flags=re.IGNORECASE),
        ):
            sl = to_poe2db_slug(variant)
            if sl and sl not in seen:
                seen.add(sl)
                out.append(sl)

    r = (rarity or "").upper()
    if r in ("UNIQUE", "RELIC", "RUNE", "SOULCORE", "IDOL") or not base:
        add(name)
        add(base)
    else:
        add(base)
        add(name)
    return out


class IconFetcher:
    def __init__(self, cache_dir: Path, assets_dir: Path) -> None:
        self.cache_dir = cache_dir
        self.assets_dir = assets_dir
        self.cache_dir.mkdir(parents=True, exist_ok=True)
        self._index_path = self.cache_dir / "_index.json"
        self._meta_lock = threading.Lock()
        self._slug_locks: dict[str, threading.Lock] = {}
        self._miss_cache: set[str] = set()
        self._load_index()

    def _load_index(self) -> None:
        if self._index_path.is_file():
            try:
                data = json.loads(self._index_path.read_text(encoding="utf-8"))
                if isinstance(data, dict):
                    self._miss_cache = set(data.get("misses", []))
            except Exception:
                pass

    def _save_index(self) -> None:
        try:
            payload = {"misses": sorted(self._miss_cache)}
            self._index_path.write_text(json.dumps(payload, indent=1), encoding="utf-8")
        except OSError:
            pass

    def _get_slug_lock(self, slug: str) -> threading.Lock:
        with self._meta_lock:
            lk = self._slug_locks.get(slug)
            if lk is None:
                lk = threading.Lock()
                self._slug_locks[slug] = lk
            return lk

    def _find_cached(self, slug: str) -> Optional[Path]:
        for ext in (".webp", ".png", ".jpg"):
            p = self.cache_dir / f"{slug}{ext}"
            if p.is_file() and p.stat().st_size > 100:
                return p
        return None

    def _fetch_slug(self, slug: str) -> Optional[Path]:
        cached = self._find_cached(slug)
        if cached is not None:
            return cached
        with self._meta_lock:
            if slug in self._miss_cache:
                return None

        lk = self._get_slug_lock(slug)
        with lk:
            cached = self._find_cached(slug)
            if cached is not None:
                return cached
            with self._meta_lock:
                if slug in self._miss_cache:
                    return None

            page_url = f"https://poe2db.tw/us/{urllib.parse.quote(slug)}"
            try:
                req = urllib.request.Request(page_url, headers={"User-Agent": "Mozilla/5.0"})
                with urllib.request.urlopen(req, timeout=8) as resp:
                    html = resp.read().decode("utf-8", "ignore")
                m = OG_IMAGE_RE.search(html)
                img_url = m.group(1) if m else None
                if not img_url or "2DItems" not in img_url:
                    m2 = CDN_ART_RE.search(html)
                    if m2:
                        img_url = m2.group(0)
                if not img_url:
                    with self._meta_lock:
                        self._miss_cache.add(slug)
                        self._save_index()
                    return None

                img_req = urllib.request.Request(img_url, headers={"User-Agent": "Mozilla/5.0"})
                with urllib.request.urlopen(img_req, timeout=10) as img_resp:
                    raw = img_resp.read()
                if len(raw) < 100:
                    return None

                ext = ".webp"
                lower_url = img_url.lower()
                if ".png" in lower_url:
                    ext = ".png"
                elif ".jpg" in lower_url or ".jpeg" in lower_url:
                    ext = ".jpg"

                dest = self.cache_dir / f"{slug}{ext}"
                tmp = self.cache_dir / f".{slug}{ext}.tmp"
                tmp.write_bytes(raw)
                tmp.replace(dest)
                return dest
            except (urllib.error.URLError, urllib.error.HTTPError, TimeoutError, OSError):
                return None

    def resolve_icon(self, name: str, base: str, rarity: str, slot: str = "") -> Optional[Path]:
        for slug in candidate_slugs(name, base, rarity):
            found = self._fetch_slug(slug)
            if found is not None:
                return found

        # Fallback to official slot silhouette icon
        fb = SLOT_FALLBACKS.get(slot, "icon_weapon.png")
        p = self.assets_dir / fb
        return p if p.is_file() else None
