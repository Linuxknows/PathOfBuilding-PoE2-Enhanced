#!/usr/bin/env python3
"""Plan of Exile 2 — Windows Dark OSD Progress Installer

Compiled into `Plan-of-Exile-2-Windows-x64-Setup.exe` via PyInstaller (`--onefile --windowed`).
Displays a dark obsidian-and-gold On-Screen Display (OSD) progress window while installing
Plan of Exile 2 into `%LOCALAPPDATA%\\Plan-of-Exile-2`, preserves existing Builds & Settings,
creates Desktop and Start Menu shortcuts, and provides a 1-click Launch button on completion.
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
VERSION = "v2.0.0"
EXE_NAME = "Plan-of-Exile-2.exe"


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
        self.root = tk.Tk()
        self.root.title(f"{APP_NAME} {VERSION} — Windows Installer")
        self.root.geometry("540x270")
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
        self.root.geometry(f"540x270+{(sw - 540) // 2}+{(sh - 270) // 2}")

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
            text=f"◈  Plan of Exile 2 {VERSION}",
            font=("Georgia", 13, "bold"),
            fg="#f0d08a",
            bg="#0e1017",
            anchor="w",
        ).pack(fill="x", padx=18, pady=(14, 2))

        tk.Label(
            outer,
            text=f"Installing to: {self.install_dir}",
            font=("Segoe UI", 9),
            fg="#9aa3b8",
            bg="#0e1017",
            anchor="w",
        ).pack(fill="x", padx=18, pady=(0, 12))

        row = tk.Frame(outer, bg="#0e1017")
        row.pack(fill="x", padx=18)
        self.step_var = tk.StringVar(value="Preparing installation…")
        self.pct_var = tk.StringVar(value="0%")
        tk.Label(row, textvariable=self.step_var, font=("Segoe UI", 10), fg="#e8e2d5", bg="#0e1017", anchor="w").pack(
            side="left", fill="x", expand=True
        )
        tk.Label(row, textvariable=self.pct_var, font=("Segoe UI", 10, "bold"), fg="#f0d08a", bg="#0e1017").pack(
            side="right"
        )

        self.bar = ttk.Progressbar(outer, style="PoE.Horizontal.TProgressbar", maximum=100, value=0)
        self.bar.pack(fill="x", padx=18, pady=(6, 12))

        self.status_lbl = tk.Label(
            outer,
            text="",
            font=("Segoe UI", 9, "bold"),
            fg="#5bd98b",
            bg="#0e1017",
            anchor="w",
            justify="left",
            wraplength=480,
        )
        self.status_lbl.pack(fill="x", padx=18, pady=(0, 10))

        self.btn_row = tk.Frame(outer, bg="#0e1017")
        self.btn_row.pack(fill="x", padx=18, pady=(4, 12))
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
            pady=5,
            command=self._launch_and_exit,
            state="disabled",
        )
        self.close_btn = tk.Button(
            self.btn_row,
            text="Done",
            font=("Segoe UI", 10),
            fg="#e8e2d5",
            bg="#202534",
            activebackground="#2f374d",
            activeforeground="#ffffff",
            relief="flat",
            padx=14,
            pady=5,
            command=self.root.destroy,
            state="disabled",
        )
        self.close_btn.pack(side="right", padx=(8, 0))
        self.launch_btn.pack(side="right")

    def _ui(self, fn) -> None:
        self.root.after(0, fn)

    def _set_progress(self, pct: int, text: str) -> None:
        self._ui(lambda: (self.bar.configure(value=pct), self.pct_var.set(f"{pct}%"), self.step_var.set(text)))

    def _finish(self, ok: bool, msg: str) -> None:
        def _done() -> None:
            if ok:
                self.bar.configure(value=100)
                self.pct_var.set("100%")
                self.step_var.set("Installation complete!")
                self.status_lbl.configure(fg="#5bd98b", text=f"✓  {msg}")
                self.launch_btn.configure(state="normal")
            else:
                self.status_lbl.configure(fg="#ef6a6a", text=f"✕  {msg}")
            self.close_btn.configure(state="normal")

        self._ui(_done)

    def _launch_and_exit(self) -> None:
        exe = self.install_dir / EXE_NAME
        if exe.is_file():
            subprocess.Popen([str(exe)], cwd=str(self.install_dir))
        self.root.destroy()

    def _run_install(self) -> None:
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

            self._set_progress(18, "Extracting Plan of Exile 2 & PoB2 Engine…")
            with zipfile.ZipFile(payload, "r") as zf:
                members = zf.infolist()
                total = max(1, len(members))
                for idx, member in enumerate(members, 1):
                    zf.extract(member, self.install_dir)
                    if idx % 25 == 0 or idx == total:
                        pct = 18 + int((idx / total) * 66)
                        self._set_progress(pct, f"Extracting files ({idx}/{total})…")

            self._set_progress(88, "Restoring your builds & settings…")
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

            self._set_progress(95, "Creating Desktop & Start Menu shortcuts…")
            exe_path = self.install_dir / EXE_NAME
            desktop = Path.home() / "Desktop"
            start_menu = (
                Path(os.environ.get("APPDATA", str(Path.home())))
                / "Microsoft"
                / "Windows"
                / "Start Menu"
                / "Programs"
            )
            _create_windows_shortcut(desktop / f"{APP_NAME}.lnk", exe_path, self.install_dir, APP_NAME)
            _create_windows_shortcut(start_menu / f"{APP_NAME}.lnk", exe_path, self.install_dir, APP_NAME)

            self._finish(
                True,
                f"Installed to {self.install_dir}. Desktop & Start Menu shortcuts created.",
            )
        except Exception as exc:
            self._finish(False, f"Install error: {exc}")

    def run(self) -> None:
        threading.Thread(target=self._run_install, daemon=True).start()
        self.root.mainloop()


if __name__ == "__main__":
    WindowsInstallerOSD().run()
