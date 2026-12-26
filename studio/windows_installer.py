#!/usr/bin/env python3
"""Plan of Exile 2 — Windows Dark OSD Progress Installer

Compiled into `Plan-of-Exile-2-v2.0.0-Windows.exe` via PyInstaller (`--onefile --windowed`).
Displays a dark obsidian-and-gold On-Screen Display (OSD) setup window that:
  - Installs Plan of Exile 2 (standalone 1:1 PoE 2 planner) into `%LOCALAPPDATA%\\Plan-of-Exile-2`
  - Offers an OPTIONAL (not mandatory) checkbox to also install Classic Path of Building (PoE2)
    Enhanced (original PoB2 desktop window with Gear Planner & Skill Slots)
  - Preserves existing Builds, Settings.xml & artwork caches when upgrading
  - Creates Desktop & Start Menu shortcuts with the Plan of Exile 2 icon
"""
from __future__ import annotations

import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import threading
import tkinter as tk
from tkinter import ttk
import zipfile

APP_NAME = "Plan of Exile 2"
CLASSIC_NAME = "Path of Building (PoE2) Enhanced"
VERSION = "v2.0.0"
EXE_NAME = "Plan-of-Exile-2.exe"
CLASSIC_EXE_NAME = "Path of Building-PoE2.exe"


def _find_payload_zip() -> Path | None:
    candidates = []
    if getattr(sys, "_MEIPASS", None):
        candidates.append(Path(sys._MEIPASS) / "payload.zip")
    exe_dir = Path(sys.executable).resolve().parent
    candidates.append(exe_dir / "payload.zip")
    candidates.append(Path(__file__).resolve().parent / "payload.zip")
    for c in candidates:
        if c.is_file():
            return c
    return None


def _create_windows_shortcut(shortcut_path: Path, target_exe: Path, work_dir: Path, desc: str) -> None:
    """Create a .lnk shortcut on Windows using PowerShell WScript.Shell (zero extra deps)."""
    if os.name != "nt":
        return
    shortcut_path.parent.mkdir(parents=True, exist_ok=True)
    ps_script = (
        "$ws = New-Object -ComObject WScript.Shell; "
        f"$s = $ws.CreateShortcut('{str(shortcut_path).replace(chr(39), chr(39)*2)}'); "
        f"$s.TargetPath = '{str(target_exe).replace(chr(39), chr(39)*2)}'; "
        f"$s.WorkingDirectory = '{str(work_dir).replace(chr(39), chr(39)*2)}'; "
        f"$s.IconLocation = '{str(target_exe).replace(chr(39), chr(39)*2)},0'; "
        f"$s.Description = '{desc.replace(chr(39), chr(39)*2)}'; "
        "$s.Save()"
    )
    subprocess.run(
        ["powershell", "-NoProfile", "-ExecutionPolicy", "Bypass", "-Command", ps_script],
        check=False,
        creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0x08000000),
    )


class WindowsInstallerOSD:
    def __init__(self) -> None:
        self.install_dir = Path(os.environ.get("LOCALAPPDATA", str(Path.home()))) / "Plan-of-Exile-2"
        self.installing = False
        self.root = tk.Tk()
        self.root.title(f"{APP_NAME} {VERSION} — Windows Installer")
        self.root.geometry("560x355")
        self.root.resizable(False, False)
        self.root.configure(bg="#0e1017")
        for _ico_cand in (
            Path(getattr(sys, "_MEIPASS", "")) / "icon.ico",
            Path(__file__).resolve().parent / "icon.ico",
        ):
            if _ico_cand.is_file():
                try:
                    self.root.iconbitmap(default=str(_ico_cand))
                except Exception:
                    pass
                break

        # Center on screen
        self.root.update_idletasks()
        sw = self.root.winfo_screenwidth()
        sh = self.root.winfo_screenheight()
        self.root.geometry(f"560x355+{(sw - 560) // 2}+{(sh - 355) // 2}")

        style = ttk.Style()
        try:
            style.theme_use("clam")
        except Exception:
            pass
        style.configure(
            "PoE.Horizontal.TProgressbar",
            troughcolor="#1a1f2e",
            background="#d6ad58",
            bordercolor="#3c4359",
            lightcolor="#f0d08a",
            darkcolor="#9c722c",
            thickness=16,
        )

        outer = tk.Frame(self.root, bg="#0e1017", highlightbackground="#8c6d3b", highlightthickness=1)
        outer.pack(fill="both", expand=True, padx=10, pady=10)

        tk.Label(
            outer,
            text=f"Plan of Exile 2  ({VERSION})",
            font=("Georgia", 14, "bold"),
            fg="#f0d08a",
            bg="#0e1017",
            anchor="w",
        ).pack(fill="x", padx=18, pady=(14, 2))

        tk.Label(
            outer,
            text=f"Install location: {self.install_dir}",
            font=("Segoe UI", 9),
            fg="#9aa3b8",
            bg="#0e1017",
            anchor="w",
        ).pack(fill="x", padx=18, pady=(0, 10))

        # Component options card (Plan of Exile 2 + optional Classic PoB2 Enhanced)
        opts_box = tk.Frame(outer, bg="#141824", highlightbackground="#2d3347", highlightthickness=1)
        opts_box.pack(fill="x", padx=18, pady=(0, 12))

        tk.Label(
            opts_box,
            text="✓  Plan of Exile 2 — Standalone 1:1 PoE 2 Planner (Required)",
            font=("Segoe UI", 9, "bold"),
            fg="#e8e2d5",
            bg="#141824",
            anchor="w",
        ).pack(fill="x", padx=12, pady=(8, 4))

        self.install_classic_var = tk.BooleanVar(value=False)
        self.classic_chk = tk.Checkbutton(
            opts_box,
            text="Also install Classic Path of Building (PoE2) Enhanced  (Optional)",
            variable=self.install_classic_var,
            font=("Segoe UI", 9),
            fg="#d6b271",
            bg="#141824",
            activebackground="#141824",
            activeforeground="#f0d08a",
            selectcolor="#0e1017",
            anchor="w",
            cursor="hand2",
        )
        self.classic_chk.pack(fill="x", padx=10, pady=(0, 2))

        tk.Label(
            opts_box,
            text="     Adds the classic PoB2 window with Gear Planner & Skill Slots tabs.",
            font=("Segoe UI", 8),
            fg="#8c94a8",
            bg="#141824",
            anchor="w",
        ).pack(fill="x", padx=12, pady=(0, 8))

        # Live OSD progress bar
        row = tk.Frame(outer, bg="#0e1017")
        row.pack(fill="x", padx=18)
        self.step_var = tk.StringVar(value="Ready to install Plan of Exile 2.")
        self.pct_var = tk.StringVar(value="0%")
        tk.Label(row, textvariable=self.step_var, font=("Segoe UI", 10), fg="#e8e2d5", bg="#0e1017", anchor="w").pack(
            side="left", fill="x", expand=True
        )
        tk.Label(row, textvariable=self.pct_var, font=("Segoe UI", 10, "bold"), fg="#f0d08a", bg="#0e1017").pack(
            side="right"
        )

        self.bar = ttk.Progressbar(outer, style="PoE.Horizontal.TProgressbar", maximum=100, value=0)
        self.bar.pack(fill="x", padx=18, pady=(6, 10))

        self.status_lbl = tk.Label(
            outer,
            text="",
            font=("Segoe UI", 9, "bold"),
            fg="#5bd98b",
            bg="#0e1017",
            anchor="w",
            justify="left",
            wraplength=500,
        )
        self.status_lbl.pack(fill="x", padx=18, pady=(0, 8))

        self.btn_row = tk.Frame(outer, bg="#0e1017")
        self.btn_row.pack(fill="x", padx=18, pady=(2, 12))

        self.install_btn = tk.Button(
            self.btn_row,
            text="Install Plan of Exile 2",
            font=("Segoe UI", 10, "bold"),
            fg="#f6dfaa",
            bg="#5a421b",
            activebackground="#7a5a26",
            activeforeground="#fff3d1",
            relief="flat",
            padx=16,
            pady=6,
            command=self._start_install,
        )
        self.launch_btn = tk.Button(
            self.btn_row,
            text="Launch Plan of Exile 2",
            font=("Segoe UI", 10, "bold"),
            fg="#f6dfaa",
            bg="#4a3616",
            activebackground="#6b4f21",
            activeforeground="#fff3d1",
            relief="flat",
            padx=14,
            pady=6,
            command=self._launch_and_exit,
        )
        self.close_btn = tk.Button(
            self.btn_row,
            text="Cancel",
            font=("Segoe UI", 10),
            fg="#e8e2d5",
            bg="#202534",
            activebackground="#2f374d",
            activeforeground="#ffffff",
            relief="flat",
            padx=14,
            pady=6,
            command=self.root.destroy,
        )
        self.close_btn.pack(side="right", padx=(8, 0))
        self.install_btn.pack(side="right")

    def _ui(self, fn) -> None:
        self.root.after(0, fn)

    def _set_progress(self, pct: int, text: str) -> None:
        self._ui(lambda: (self.bar.configure(value=pct), self.pct_var.set(f"{pct}%"), self.step_var.set(text)))

    def _start_install(self) -> None:
        if self.installing:
            return
        self.installing = True
        want_classic = bool(self.install_classic_var.get())
        self.classic_chk.configure(state="disabled")
        self.install_btn.configure(state="disabled", text="Installing…")
        self.close_btn.configure(state="disabled")
        threading.Thread(target=self._run_install, args=(want_classic,), daemon=True).start()

    def _finish(self, ok: bool, msg: str) -> None:
        def _done() -> None:
            self.install_btn.pack_forget()
            self.close_btn.configure(text="Done", state="normal")
            if ok:
                self.bar.configure(value=100)
                self.pct_var.set("100%")
                self.step_var.set("Installation complete!")
                self.status_lbl.configure(fg="#5bd98b", text=f"✓  {msg}")
                self.launch_btn.pack(side="right")
            else:
                self.status_lbl.configure(fg="#ef6a6a", text=f"✕  {msg}")

        self._ui(_done)

    def _launch_and_exit(self) -> None:
        exe = self.install_dir / EXE_NAME
        if exe.is_file():
            subprocess.Popen([str(exe)], cwd=str(self.install_dir))
        self.root.destroy()

    def _run_install(self, want_classic: bool) -> None:
        preserve_dir: Path | None = None
        try:
            payload = _find_payload_zip()
            if payload is None:
                self._finish(False, "Installer payload.zip not found. Please re-download from GitHub Releases.")
                return

            self._set_progress(8, "Preserving existing builds, settings & caches…")
            self.install_dir.mkdir(parents=True, exist_ok=True)
            builds_src = self.install_dir / "src" / "Builds"
            settings_src = self.install_dir / "src" / "Settings.xml"
            icon_cache = self.install_dir / "studio" / "icon_cache"
            tree_cache = self.install_dir / "studio" / "tree_cache"
            if any(p.exists() for p in (builds_src, settings_src, icon_cache, tree_cache)):
                preserve_dir = Path(tempfile.mkdtemp(prefix="pob2_keep_"))
                if builds_src.is_dir():
                    shutil.copytree(builds_src, preserve_dir / "Builds", dirs_exist_ok=True)
                if settings_src.is_file():
                    shutil.copy2(settings_src, preserve_dir / "Settings.xml")
                if icon_cache.is_dir():
                    shutil.copytree(icon_cache, preserve_dir / "icon_cache", dirs_exist_ok=True)
                if tree_cache.is_dir():
                    shutil.copytree(tree_cache, preserve_dir / "tree_cache", dirs_exist_ok=True)

            self._set_progress(16, "Extracting Plan of Exile 2 & PoB2 Engine…")
            with zipfile.ZipFile(payload, "r") as zf:
                members = zf.infolist()
                total = max(1, len(members))
                for idx, member in enumerate(members, 1):
                    zf.extract(member, self.install_dir)
                    if idx % 25 == 0 or idx == total:
                        pct = 16 + int((idx / total) * 66)
                        self._set_progress(pct, f"Extracting files ({idx}/{total})…")

            self._set_progress(85, "Restoring your builds & settings…")
            (self.install_dir / "src" / "Builds").mkdir(parents=True, exist_ok=True)
            if preserve_dir is not None:
                if (preserve_dir / "Builds").is_dir():
                    shutil.copytree(preserve_dir / "Builds", self.install_dir / "src" / "Builds", dirs_exist_ok=True)
                if (preserve_dir / "Settings.xml").is_file():
                    shutil.copy2(preserve_dir / "Settings.xml", self.install_dir / "src" / "Settings.xml")
                if (preserve_dir / "icon_cache").is_dir():
                    shutil.copytree(
                        preserve_dir / "icon_cache", self.install_dir / "studio" / "icon_cache", dirs_exist_ok=True
                    )
                if (preserve_dir / "tree_cache").is_dir():
                    shutil.copytree(
                        preserve_dir / "tree_cache", self.install_dir / "studio" / "tree_cache", dirs_exist_ok=True
                    )
                shutil.rmtree(preserve_dir, ignore_errors=True)

            desktop = Path.home() / "Desktop"
            start_menu = (
                Path(os.environ.get("APPDATA", str(Path.home())))
                / "Microsoft"
                / "Windows"
                / "Start Menu"
                / "Programs"
            )

            self._set_progress(92, "Creating Plan of Exile 2 shortcuts…")
            exe_path = self.install_dir / EXE_NAME
            _create_windows_shortcut(desktop / f"{APP_NAME}.lnk", exe_path, self.install_dir, APP_NAME)
            _create_windows_shortcut(start_menu / f"{APP_NAME}.lnk", exe_path, self.install_dir, APP_NAME)

            classic_installed = False
            if want_classic:
                self._set_progress(96, "Setting up optional Classic Path of Building (PoE2) Enhanced…")
                rt_dir = self.install_dir / "runtime"
                classic_src = rt_dir / "Path{space}of{space}Building-PoE2.exe"
                classic_dst = rt_dir / CLASSIC_EXE_NAME
                if classic_src.is_file():
                    shutil.copy2(classic_src, classic_dst)
                # Ensure classic PoB2 runtime finds src/ when launched from runtime/ or root
                if classic_dst.is_file():
                    # Also copy classic exe & needed DLLs into install_dir/classic-pob2? Better: launch from install_dir!
                    classic_root_exe = self.install_dir / CLASSIC_EXE_NAME
                    shutil.copy2(classic_dst, classic_root_exe)
                    for dll in rt_dir.glob("*.dll"):
                        dst_dll = self.install_dir / dll.name
                        if not dst_dll.exists():
                            shutil.copy2(dll, dst_dll)
                    _create_windows_shortcut(
                        desktop / f"{CLASSIC_NAME}.lnk", classic_root_exe, self.install_dir, CLASSIC_NAME
                    )
                    _create_windows_shortcut(
                        start_menu / f"{CLASSIC_NAME}.lnk", classic_root_exe, self.install_dir, CLASSIC_NAME
                    )
                    classic_installed = True

            summary = f"Installed Plan of Exile 2 to {self.install_dir}."
            if classic_installed:
                summary += " Classic Path of Building (PoE2) Enhanced shortcuts also added."
            self._finish(True, summary)
        except Exception as exc:
            self._finish(False, f"Installation failed: {exc}")

    def run(self) -> None:
        self.root.mainloop()


if __name__ == "__main__":
    WindowsInstallerOSD().run()
