const CODES = {
    core: `import io, os, json, random, shutil, zipfile, subprocess
from PIL import Image
import minecraft_launcher_lib as mclib

DIR = os.path.join(os.getenv("APPDATA"), ".BloxMinecraftLauncher")
CFG = os.path.join(DIR, "config.json")

POTATO_BLOCKS = {
    "dirt": (134, 96, 67), "grass_block_top": (124, 189, 107),
    "grass_block_side": (118, 135, 82), "stone": (125, 125, 125),
    "cobblestone": (105, 105, 105), "sand": (219, 211, 160),
    "gravel": (136, 126, 126), "oak_planks": (162, 130, 78),
    "oak_log": (109, 85, 50), "oak_leaves": (72, 138, 48),
    "bedrock": (55, 55, 55), "coal_ore": (95, 95, 95),
    "iron_ore": (145, 130, 120), "diamond_ore": (115, 165, 170),
    "water_still": (50, 90, 210), "lava_still": (225, 95, 25)
}

class LauncherCore:
    def __init__(self):
        os.makedirs(DIR, exist_ok=True)
        self.cfg = json.load(open(CFG, encoding="utf-8")) if os.path.exists(CFG) else {}
        defaults = {
            "user": "Player", "ram": 3072, "w": "1280", "h": "720",
            "jvm": "-XX:+UseG1GC", "fps": True, "potato": False,
            "fullscreen": False, "max_fps": 260, "fov": 90,
            "sens": 0.5, "close_on_run": False, "skin": "", "custom": {}
        }
        for k, v in defaults.items():
            self.cfg.setdefault(k, v)
        self.max_p = 100

    def save(self):
        json.dump(self.cfg, open(CFG, "w", encoding="utf-8"), ensure_ascii=False, indent=2)

    def _make_tex(self, rgb, size=4, jitter=12):
        img = Image.new("RGBA", (size, size))
        px = [tuple(max(0, min(255, c + random.randint(-jitter, jitter))) for c in rgb) + (255,) for _ in range(size * size)]
        img.putdata(px)
        buf = io.BytesIO()
        img.save(buf, format="PNG")
        return buf.getvalue()

    def build_potato_pack(self):
        rp_dir = os.path.join(DIR, "resourcepacks")
        os.makedirs(rp_dir, exist_ok=True)
        mcmeta = json.dumps({"pack": {"pack_format": 15, "supported_formats": {"min_inclusive": 1, "max_inclusive": 99}, "description": "Blox Potato 4x4"}})
        with zipfile.ZipFile(os.path.join(rp_dir, "BloxPotatoPack.zip"), "w") as z:
            z.writestr("pack.mcmeta", mcmeta)
            for name, rgb in POTATO_BLOCKS.items():
                data = self._make_tex(rgb)
                z.writestr(f"assets/minecraft/textures/block/{name}.png", data)
                z.writestr(f"assets/minecraft/textures/blocks/{name}.png", data)

    def apply_optimizations(self):
        opt_path = os.path.join(DIR, "options.txt")
        opts = {}
        if os.path.exists(opt_path):
            for l in open(opt_path, encoding="utf-8", errors="ignore"):
                if ":" in l:
                    k, v = l.rstrip("\\r\\n").split(":", 1)
                    opts[k] = v
        opts["fullscreen"] = "true" if self.cfg.get("fullscreen") else "false"
        opts["maxFps"] = str(int(self.cfg.get("max_fps", 260)))
        opts["fov"] = str(round((self.cfg.get("fov", 90) - 70) / 40.0, 2))
        opts["mouseSensitivity"] = str(round(self.cfg.get("sens", 0.5), 2))
        if self.cfg.get("fps"): opts["showFps"] = "true"
        if self.cfg.get("potato"):
            opts.update({"renderDistance": "4", "graphicsMode": "0", "ao": "0", "particles": "2", "renderClouds": "false", "enableVsync": "false", "mipmapLevels": "0", "entityShadows": "false", "resourcePacks": '["vanilla","file/BloxPotatoPack.zip"]'})
            self.build_potato_pack()
        elif opts.get("resourcePacks") == '["vanilla","file/BloxPotatoPack.zip"]':
            opts["resourcePacks"] = '["vanilla"]'
        with open(opt_path, "w", encoding="utf-8") as f:
            for k, v in opts.items(): f.write(f"{k}:{v}\\n")

    def launch(self, vid, on_stat, on_prog):
        self.apply_optimizations()
        cb = {"setStatus": on_stat, "setProgress": lambda v: on_prog(v / max(self.max_p, 1)), "setMax": lambda m: setattr(self, "max_p", m)}
        mclib.install.install_minecraft_version(vid, DIR, callback=cb)
        ram = int(self.cfg["ram"])
        opts = {"username": self.cfg["user"], "uuid": "", "token": "", "jvmArguments": [f"-Xmx{ram}M", f"-Xms{min(1024, ram)}M"] + self.cfg["jvm"].split(), "customResolution": True, "resolutionWidth": self.cfg["w"], "resolutionHeight": self.cfg["h"]}
        subprocess.Popen(mclib.command.get_minecraft_command(vid, DIR, opts), cwd=DIR)`,

    launcher: `import os, sys, ctypes
from PIL import Image, ImageEnhance, ImageFont
import customtkinter as ctk
from core import LauncherCore, DIR
import tabs

ctk.set_appearance_mode("Dark")
ctk.set_default_color_theme("green")

def res_path(rel):
    base = getattr(sys, "_MEIPASS", os.path.dirname(os.path.abspath(__file__)))
    return os.path.join(base, rel)

class BloxUI(ctk.CTk):
    def __init__(self):
        super().__init__()
        self.core = LauncherCore()
        self.mc_fam = self.load_mc_font()
        self.title("BloxMinecraftLauncher")
        self.geometry("920x550")
        self.resizable(False, False)
        self.busy = False
        self.build_ui()
        tabs.refresh_vers(self)

if __name__ == "__main__":
    BloxUI().mainloop()`,

    tabs: `import os, threading
from tkinter import filedialog, messagebox
import customtkinter as ctk

# Вкладки Установки, Скины и Настройки FPS
# Скачивание версий через официальный API minecraft_launcher_lib
# Никаких сетевых отправок данных или телеметрии`
};
