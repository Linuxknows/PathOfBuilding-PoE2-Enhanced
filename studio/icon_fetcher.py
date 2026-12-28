#!/usr/bin/env python3
"""Disk-cached Path of Exile 2 item, rune & soul core artwork fetcher from poe2db.tw."""
from __future__ import annotations

import http.client
import json
import os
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
SAFE_SLUG_RE = re.compile(r"^[A-Za-z0-9_]{1,120}$")

MAX_HTML_BYTES = 2 * 1024 * 1024  # 2 MiB
MAX_IMAGE_BYTES = 5 * 1024 * 1024  # 5 MiB
MAX_SLUG_LEN = 120
MAX_MISS_CACHE = 2048
STRIPE_LOCK_COUNT = 64
ALLOWED_IMAGE_HOSTS = frozenset({"cdn.poe2db.tw", "poe2db.tw", "web.poecdn.com"})


def _is_allowed_image_url(img_url: str | None) -> bool:
    if not img_url or len(img_url) > 2048:
        return False
    if any(ord(c) < 32 or ord(c) == 127 or c.isspace() for c in img_url):
        return False
    parsed = urllib.parse.urlsplit(img_url)
    if parsed.scheme.lower() != "https":
        return False
    if parsed.username is not None or parsed.password is not None:
        return False
    host = (parsed.hostname or "").lower()
    return host in ALLOWED_IMAGE_HOSTS


class _SafeIconRedirectHandler(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):  # type: ignore[override]
        resolved = urllib.parse.urljoin(req.full_url, newurl)
        if not _is_allowed_image_url(resolved):
            raise urllib.error.URLError(f"Blocked redirect to disallowed host: {resolved}")
        return super().redirect_request(req, fp, code, msg, headers, resolved)


_SAFE_ICON_OPENER = urllib.request.build_opener(_SafeIconRedirectHandler())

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
    return s.strip("_")[:MAX_SLUG_LEN]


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
        self._stripe_locks: tuple[threading.Lock, ...] = tuple(
            threading.Lock() for _ in range(STRIPE_LOCK_COUNT)
        )
        self._miss_cache: dict[str, None] = {}
        self._load_index()

    def _load_index(self) -> None:
        if self._index_path.is_file():
            try:
                data = json.loads(self._index_path.read_text(encoding="utf-8"))
                if isinstance(data, dict):
                    misses = data.get("misses", [])
                    if isinstance(misses, list):
                        for sl in misses[:MAX_MISS_CACHE]:
                            if isinstance(sl, str) and SAFE_SLUG_RE.match(sl):
                                self._miss_cache[sl] = None
            except Exception:
                pass

    def _save_index(self) -> None:
        tmp = self.cache_dir / f"._index.{os.getpid()}.{threading.get_ident()}.tmp"
        try:
            payload = {"misses": sorted(self._miss_cache.keys())}
            tmp.write_text(json.dumps(payload, indent=1), encoding="utf-8")
            tmp.replace(self._index_path)
        except OSError:
            try:
                tmp.unlink(missing_ok=True)
            except OSError:
                pass

    def _record_miss(self, slug: str) -> None:
        with self._meta_lock:
            self._miss_cache[slug] = None
            while len(self._miss_cache) > MAX_MISS_CACHE:
                oldest = next(iter(self._miss_cache))
                self._miss_cache.pop(oldest, None)
            self._save_index()

    def _get_slug_lock(self, slug: str) -> threading.Lock:
        return self._stripe_locks[hash(slug) % STRIPE_LOCK_COUNT]

    def _find_cached(self, slug: str) -> Optional[Path]:
        if not SAFE_SLUG_RE.match(slug):
            return None
        for ext in (".webp", ".png", ".jpg"):
            p = self.cache_dir / f"{slug}{ext}"
            if p.is_file() and p.stat().st_size > 100:
                return p
        return None

    def _fetch_slug(self, slug: str) -> Optional[Path]:
        if not slug or len(slug) > MAX_SLUG_LEN or not SAFE_SLUG_RE.match(slug):
            return None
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

            page_url = f"https://poe2db.tw/us/{urllib.parse.quote(slug, safe='')}"
            try:
                req = urllib.request.Request(page_url, headers={"User-Agent": "Mozilla/5.0"})
                with _SAFE_ICON_OPENER.open(req, timeout=8) as resp:
                    html_bytes = resp.read(MAX_HTML_BYTES)
                html_text = html_bytes.decode("utf-8", "ignore")
                m = OG_IMAGE_RE.search(html_text)
                img_url = m.group(1) if m else None
                if not img_url or "2DItems" not in img_url or not _is_allowed_image_url(img_url):
                    img_url = None
                    m2 = CDN_ART_RE.search(html_text)
                    if m2 and _is_allowed_image_url(m2.group(0)):
                        img_url = m2.group(0)
                if not img_url or not _is_allowed_image_url(img_url):
                    self._record_miss(slug)
                    return None

                img_req = urllib.request.Request(img_url, headers={"User-Agent": "Mozilla/5.0"})
                with _SAFE_ICON_OPENER.open(img_req, timeout=10) as img_resp:
                    raw = img_resp.read(MAX_IMAGE_BYTES + 1)
                if len(raw) < 100 or len(raw) > MAX_IMAGE_BYTES:
                    return None

                ext = ".webp"
                lower_url = urllib.parse.urlsplit(img_url).path.lower()
                if lower_url.endswith(".png"):
                    ext = ".png"
                elif lower_url.endswith((".jpg", ".jpeg")):
                    ext = ".jpg"

                dest = self.cache_dir / f"{slug}{ext}"
                tmp = self.cache_dir / f".{slug}{ext}.{os.getpid()}.{threading.get_ident()}.tmp"
                try:
                    tmp.write_bytes(raw)
                    tmp.replace(dest)
                except OSError:
                    try:
                        tmp.unlink(missing_ok=True)
                    except OSError:
                        pass
                    return None
                return dest
            except urllib.error.HTTPError as exc:
                if exc.code in (404, 410):
                    self._record_miss(slug)
                return None
            except (urllib.error.URLError, http.client.HTTPException, TimeoutError, OSError):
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
