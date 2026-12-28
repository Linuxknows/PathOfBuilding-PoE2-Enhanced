"""
Path of Exile 2 Build Studio — Official TreeData DDS-to-WebP Atlas Packer

Extracts and caches official Path of Exile 2 passive skill tree artwork from
`src/TreeData/1_0/*.dds.zst` (DX10 BC1 / BC7 Texture2DArray files) into fast
WebP sprite atlases under `studio/tree_cache/` so the HTML5 Canvas Passive Tree
renders 1:1 with the original PoE 2 / PoB2 passive tree at 60 FPS.
"""

from __future__ import annotations

import io
import json
import math
import os
import shutil
import struct
import subprocess
import threading
from pathlib import Path
from typing import Any

from PIL import Image

try:
    import zstandard as _zstd_mod
except Exception:
    _zstd_mod = None


def _decompress_zst_file(src: Path) -> bytes:
    """Cross-platform .zst decompressor: uses Python `zstandard` when installed, else `zstd` CLI."""
    if _zstd_mod is not None:
        with src.open("rb") as f:
            dctx = _zstd_mod.ZstdDecompressor()
            with dctx.stream_reader(f) as reader:
                return reader.read()
    zstd_bin = shutil.which("zstd") or shutil.which("zstd.exe") or "zstd"
    kwargs: dict[str, Any] = {"timeout": 30}
    if os.name == "nt":
        kwargs["creationflags"] = getattr(subprocess, "CREATE_NO_WINDOW", 0x08000000)
    return subprocess.check_output([zstd_bin, "-dc", str(src)], **kwargs)


def _atomic_save_webp(img: Image.Image, dest: Path, quality: int = 84, method: int = 4) -> None:
    tmp = dest.parent / f".{dest.name}.{os.getpid()}.{threading.get_ident()}.tmp"
    try:
        img.save(tmp, format="WEBP", quality=quality, method=method)
        os.replace(tmp, dest)
    except Exception:
        try:
            tmp.unlink(missing_ok=True)
        except OSError:
            pass
        raise


def _atomic_write_text(dest: Path, text: str) -> None:
    tmp = dest.parent / f".{dest.name}.{os.getpid()}.{threading.get_ident()}.tmp"
    try:
        tmp.write_text(text, encoding="utf-8")
        os.replace(tmp, dest)
    except Exception:
        try:
            tmp.unlink(missing_ok=True)
        except OSError:
            pass
        raise


def _extract_dds_slice(raw: bytes, slice_idx_1based: int, crop_box: tuple[int, int, int, int] | None = None) -> Image.Image:
    """Extract a single 1-based slice from a DX10 DDS Texture2DArray using Pillow."""
    if raw[:4] != b"DDS ":
        raise ValueError("Invalid DDS header")
    h, w = struct.unpack_from("<2I", raw, 12)
    mips = struct.unpack_from("<I", raw, 28)[0] or 1
    fourcc = raw[84:88]
    if fourcc == b"DX10":
        dxgi_fmt, _res_dim, _misc, arr_size, _misc2 = struct.unpack_from("<5I", raw, 128)
        hdr_size = 148
    else:
        dxgi_fmt = 0
        arr_size = 1
        hdr_size = 128

    # Bytes per 4x4 block (BC1=8, BC3/BC7=16, RGBA=0 -> 4 bytes/pixel)
    if dxgi_fmt in (70, 71, 72) or fourcc == b"DXT1":
        bpb = 8
    elif dxgi_fmt in (76, 77, 78, 97, 98, 99) or fourcc in (b"DXT5", b"DXT3"):
        bpb = 16
    else:
        bpb = 0

    def mip_size(mw: int, mh: int) -> int:
        if bpb:
            return max(1, (mw + 3) // 4) * max(1, (mh + 3) // 4) * bpb
        return mw * mh * 4

    slice_bytes = sum(mip_size(max(1, w >> m), max(1, h >> m)) for m in range(mips))
    m0_bytes = mip_size(w, h)
    idx0 = max(0, min(arr_size - 1, int(slice_idx_1based) - 1))
    off = hdr_size + idx0 * slice_bytes

    hdr = bytearray(raw[:hdr_size])
    struct.pack_into("<I", hdr, 28, 1)  # mipMapCount = 1
    if hdr_size == 148:
        struct.pack_into("<I", hdr, 140, 1)  # arraySize = 1

    img = Image.open(io.BytesIO(bytes(hdr) + raw[off : off + m0_bytes])).convert("RGBA")
    if crop_box is not None:
        x0, y0, cw, ch = crop_box
        x1 = min(img.width, x0 + cw)
        y1 = min(img.height, y0 + ch)
        if x1 > x0 and y1 > y0 and (x0 != 0 or y0 != 0 or x1 != img.width or y1 != img.height):
            img = img.crop((x0, y0, x1, y1))
    return img


def _parse_coord_entry(val: Any) -> tuple[int, tuple[int, int, int, int] | None]:
    """Parse tree.json ddsCoords value: either int (1-based slice) or [x, y, w, h, slice]."""
    if isinstance(val, list) and len(val) >= 5:
        return int(val[4]), (int(val[0]), int(val[1]), int(val[2]), int(val[3]))
    return int(val), None


class TreeAssetManager:
    """Manages disk-cached WebP sprite atlases and class/ascendancy backgrounds."""

    VERSION = 1

    def __init__(self, tree_data_dir: Path, cache_dir: Path) -> None:
        self.tree_data_dir = Path(tree_data_dir)
        self.cache_dir = Path(cache_dir)
        self.bg_cache_dir = self.cache_dir / "bg"
        self.manifest_path = self.cache_dir / "manifest.json"
        self._lock = threading.RLock()
        self._manifest: dict[str, Any] | None = None
        self._dds_coords: dict[str, dict[str, Any]] | None = None
        self._raw_cache: dict[str, bytes] = {}

    def _load_dds_coords(self) -> dict[str, dict[str, Any]]:
        if self._dds_coords is not None:
            return self._dds_coords
        with self._lock:
            if self._dds_coords is None:
                tree_json = self.tree_data_dir / "tree.json"
                with tree_json.open("r", encoding="utf-8") as f:
                    td = json.load(f)
                self._dds_coords = td.get("ddsCoords") or {}
            return self._dds_coords

    def _decompress_dds(self, fname: str) -> bytes:
        if fname in self._raw_cache:
            return self._raw_cache[fname]
        src = self.tree_data_dir / fname
        if not src.is_file():
            raise FileNotFoundError(f"Tree DDS asset not found: {src}")
        raw = _decompress_zst_file(src)
        # Only keep medium/small files cached transiently during build
        if len(raw) < 12_000_000:
            self._raw_cache[fname] = raw
        return raw

    def get_manifest(self) -> dict[str, Any]:
        """Return manifest dict, building WebP atlases once on first access."""
        if self._manifest is not None:
            return self._manifest
        with self._lock:
            if self._manifest is not None:
                return self._manifest
            if self.manifest_path.is_file():
                try:
                    data = json.loads(self.manifest_path.read_text(encoding="utf-8"))
                    atlases = data.get("atlases")
                    if (
                        data.get("version") == self.VERSION
                        and isinstance(atlases, list)
                        and bool(atlases)
                        and all(isinstance(f, str) and (self.cache_dir / f).is_file() for f in atlases)
                    ):
                        self._manifest = data
                        return data
                except Exception:
                    pass
            self._manifest = self._build_all_atlases()
            return self._manifest

    def _pack_uniform_icons(
        self,
        dds_files: list[str],
        prefix: str,
        cell_size: int = 80,
        cols: int = 24,
    ) -> tuple[list[str], dict[str, list[Any]]]:
        """Pack all skill icons from `dds_files` into compact WebP grid atlas(es)."""
        coords_map = self._load_dds_coords()
        items: list[tuple[str, str, int, tuple[int, int, int, int] | None]] = []
        seen: set[str] = set()
        for fname in dds_files:
            entries = coords_map.get(fname)
            if not entries:
                continue
            for key, val in entries.items():
                norm_key = key.lower()
                if norm_key in seen:
                    continue
                seen.add(norm_key)
                sl, box = _parse_coord_entry(val)
                items.append((key, fname, sl, box))

        if not items:
            return [], {}

        rows = math.ceil(len(items) / cols)
        sheet_w = cols * cell_size
        sheet_h = rows * cell_size
        sheet = Image.new("RGBA", (sheet_w, sheet_h), (0, 0, 0, 0))
        atlas_name = f"{prefix}.webp"

        # Group by file so we decompress each .dds.zst only once
        by_file: dict[str, list[tuple[int, str, int, tuple[int, int, int, int] | None]]] = {}
        for idx, (key, fname, sl, box) in enumerate(items):
            by_file.setdefault(fname, []).append((idx, key, sl, box))

        mapping: dict[str, list[Any]] = {}
        for fname, group in by_file.items():
            try:
                raw = self._decompress_dds(fname)
            except Exception:
                continue
            for idx, key, sl, box in group:
                try:
                    im = _extract_dds_slice(raw, sl, box)
                    if im.size != (cell_size, cell_size):
                        im = im.resize((cell_size, cell_size), Image.Resampling.LANCZOS)
                    gx = (idx % cols) * cell_size
                    gy = (idx // cols) * cell_size
                    sheet.paste(im, (gx, gy))
                    # Store lowercase key for case-insensitive lookup: [atlasName, x, y, w, h]
                    mapping[key.lower()] = [atlas_name, gx, gy, cell_size, cell_size]
                except Exception:
                    continue

        _atomic_save_webp(sheet, self.cache_dir / atlas_name, quality=82, method=4)
        return [atlas_name], mapping

    def _pack_frames_and_groups(self) -> tuple[list[str], dict[str, list[Any]]]:
        """Pack node frames, ascendancy frames, jewel frames, and group backgrounds."""
        coords_map = self._load_dds_coords()
        frame_files = [
            "group-background_100_100_BC7.dds.zst",
            "group-background_112_112_BC7.dds.zst",
            "group-background_160_164_BC7.dds.zst",
            "group-background_168_172_BC7.dds.zst",
            "group-background_216_216_BC7.dds.zst",
            "group-background_228_232_BC7.dds.zst",
            "group-background_368_368_BC7.dds.zst",
            "group-background_476_476_BC7.dds.zst",
            "group-background_536_536_BC7.dds.zst",
            "group-background_748_392_BC7.dds.zst",
            "jewel-sockets_160_164_BC7.dds.zst",
        ]

        extracted: list[tuple[str, Image.Image, int, int]] = []
        seen: set[str] = set()
        for fname in frame_files:
            entries = coords_map.get(fname)
            if not entries:
                continue
            try:
                raw = self._decompress_dds(fname)
            except Exception:
                continue
            for key, val in entries.items():
                if key in seen:
                    continue
                seen.add(key)
                sl, box = _parse_coord_entry(val)
                try:
                    im = _extract_dds_slice(raw, sl, box)
                    orig_w, orig_h = im.size
                    # Scale very large group backgrounds gently to keep atlas compact & fast
                    max_dim = 320
                    if orig_w > max_dim or orig_h > max_dim:
                        scale = max_dim / max(orig_w, orig_h)
                        im = im.resize(
                            (max(1, int(round(orig_w * scale))), max(1, int(round(orig_h * scale)))),
                            Image.Resampling.LANCZOS,
                        )
                    extracted.append((key, im, orig_w, orig_h))
                except Exception:
                    continue

        # Sort tallest-first for clean shelf packing
        extracted.sort(key=lambda t: (-t[1].height, -t[1].width))
        sheet_w = 2048
        pad = 2
        cx, cy, row_h = pad, pad, 0
        placements: list[tuple[str, Image.Image, int, int, int, int]] = []
        for key, im, ow, oh in extracted:
            w, h = im.size
            if cx + w + pad > sheet_w:
                cx = pad
                cy += row_h + pad
                row_h = 0
            placements.append((key, im, cx, cy, ow, oh))
            cx += w + pad
            if h > row_h:
                row_h = h

        sheet_h = max(64, cy + row_h + pad)
        sheet = Image.new("RGBA", (sheet_w, sheet_h), (0, 0, 0, 0))
        atlas_name = "frames.webp"
        mapping: dict[str, list[Any]] = {}
        for key, im, x, y, ow, oh in placements:
            sheet.paste(im, (x, y))
            # [atlasName, x, y, w, h, origW, origH]
            entry = [atlas_name, x, y, im.width, im.height, ow, oh]
            mapping[key] = entry
            mapping[key.lower()] = entry

        _atomic_save_webp(sheet, self.cache_dir / atlas_name, quality=86, method=4)
        return [atlas_name], mapping

    def _build_all_atlases(self) -> dict[str, Any]:
        self.cache_dir.mkdir(parents=True, exist_ok=True)
        self.bg_cache_dir.mkdir(parents=True, exist_ok=True)
        self._raw_cache.clear()
        try:
            active_atlases, active_icons = self._pack_uniform_icons(
                [
                    "skills_128_128_BC1.dds.zst",
                    "skills_64_64_BC1.dds.zst",
                    "skills_168_168_BC7.dds.zst",
                    "skills_172_172_BC1.dds.zst",
                    "skills_176_176_BC1.dds.zst",
                    "legion_128_128_BC1.dds.zst",
                    "legion_64_64_BC1.dds.zst",
                ],
                prefix="skills_active",
                cell_size=72,
                cols=28,
            )
            disabled_atlases, disabled_icons = self._pack_uniform_icons(
                [
                    "skills-disabled_128_128_BC1.dds.zst",
                    "skills-disabled_64_64_BC1.dds.zst",
                    "skills-disabled_168_168_BC7.dds.zst",
                    "skills-disabled_172_172_BC1.dds.zst",
                    "skills-disabled_176_176_BC1.dds.zst",
                ],
                prefix="skills_disabled",
                cell_size=72,
                cols=28,
            )
            frame_atlases, frames = self._pack_frames_and_groups()
        finally:
            self._raw_cache.clear()

        coords_map = self._load_dds_coords()
        bg_keys: list[str] = []
        for fn in ("ascendancy-background_4008_4008_BC7.dds.zst", "ascendancy-background_1500_1500_BC7.dds.zst"):
            bg_keys.extend(sorted((coords_map.get(fn) or {}).keys()))

        manifest = {
            "version": self.VERSION,
            "atlases": active_atlases + disabled_atlases + frame_atlases,
            "activeIcons": active_icons,
            "disabledIcons": disabled_icons,
            "frames": frames,
            "backgrounds": bg_keys,
        }
        _atomic_write_text(self.manifest_path, json.dumps(manifest, separators=(",", ":")))
        return manifest

    def get_atlas_path(self, filename: str) -> Path | None:
        self.get_manifest()
        safe = Path(filename).name
        if not safe.endswith(".webp"):
            return None
        p = self.cache_dir / safe
        return p if p.is_file() else None

    def get_background_path(self, key: str) -> Path | None:
        """On-demand extract and disk-cache a Class/Ascendancy or BGTree background as WebP."""
        if not key:
            return None
        safe_name = "".join(c if c.isalnum() or c in ("-", "_", " ") else "_" for c in key).strip()
        if not safe_name:
            return None
        self.bg_cache_dir.mkdir(parents=True, exist_ok=True)
        out_path = self.bg_cache_dir / f"{safe_name}.webp"
        if out_path.is_file():
            return out_path

        coords_map = self._load_dds_coords()
        target_file = None
        target_val = None
        for fn in ("ascendancy-background_4008_4008_BC7.dds.zst", "ascendancy-background_1500_1500_BC7.dds.zst"):
            entries = coords_map.get(fn) or {}
            if key in entries:
                target_file = fn
                target_val = entries[key]
                break
            # Case-insensitive fallback
            low = key.lower()
            for k, v in entries.items():
                if k.lower() == low:
                    target_file = fn
                    target_val = v
                    break
            if target_file:
                break

        if not target_file or target_val is None:
            return None

        with self._lock:
            if out_path.is_file():
                return out_path
            raw = _decompress_zst_file(self.tree_data_dir / target_file)
            sl, box = _parse_coord_entry(target_val)
            im = _extract_dds_slice(raw, sl, box)
            max_dim = 1024 if "4008" in target_file else 768
            if im.width > max_dim or im.height > max_dim:
                scale = max_dim / max(im.width, im.height)
                im = im.resize(
                    (max(1, int(round(im.width * scale))), max(1, int(round(im.height * scale)))),
                    Image.Resampling.LANCZOS,
                )
            _atomic_save_webp(im, out_path, quality=84, method=4)
            return out_path


if __name__ == "__main__":
    import time

    t0 = time.perf_counter()
    base = Path(__file__).resolve().parent.parent
    mgr = TreeAssetManager(base / "src" / "TreeData" / "1_0", base / "studio" / "tree_cache")
    mf = mgr.get_manifest()
    dt = (time.perf_counter() - t0) * 1000
    print(f"Built atlases in {dt:.0f} ms:")
    print(f"  activeIcons={len(mf['activeIcons'])}, disabledIcons={len(mf['disabledIcons'])}, frames={len(mf['frames'])}, backgrounds={len(mf['backgrounds'])}")
    for fn in mf["atlases"]:
        p = mgr.cache_dir / fn
        print(f"  {fn}: {p.stat().st_size / 1024:.1f} KB")
    # Also pre-warm BGTree + BGTreeActive + ClassesRanger + ClassesPathfinder
    for bk in ("BGTree", "BGTreeActive", "ClassesRanger", "ClassesPathfinder"):
        bp = mgr.get_background_path(bk)
        if bp:
            print(f"  bg/{bk}: {bp.stat().st_size / 1024:.1f} KB")
