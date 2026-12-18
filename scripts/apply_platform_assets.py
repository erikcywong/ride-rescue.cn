"""Apply generated 秒到修 icons/splash to iOS, Android and HarmonyOS resource folders."""

from __future__ import annotations

import shutil
from pathlib import Path

from PIL import Image, ImageOps


ROOT = Path(__file__).resolve().parent.parent
ASSETS = ROOT / "assets"


def resize(src: Path, dst: Path, size: tuple[int, int], fit: bool = False) -> None:
    dst.parent.mkdir(parents=True, exist_ok=True)
    with Image.open(src) as im:
        im.load()
        if fit:
            out = ImageOps.fit(im.convert("RGB"), size, method=Image.Resampling.LANCZOS)
        else:
            out = im.resize(size, Image.Resampling.LANCZOS)
        if dst.suffix.lower() in {".jpg", ".jpeg"}:
            out.convert("RGB").save(dst, quality=92, optimize=True)
        else:
            out.save(dst, optimize=True)


def apply_ios() -> None:
    app = ROOT / "ios" / "App" / "App"
    shutil.copyfile(ASSETS / "ios" / "AppIcon-1024.png", app / "Assets.xcassets" / "AppIcon.appiconset" / "AppIcon-512@2x.png")
    splash_dir = app / "Assets.xcassets" / "Splash.imageset"
    for name in ["splash-2732x2732.png", "splash-2732x2732-1.png", "splash-2732x2732-2.png"]:
        shutil.copyfile(ASSETS / "ios" / "splash-2732.png", splash_dir / name)


def apply_android() -> None:
    res = ROOT / "android" / "app" / "src" / "main" / "res"
    densities = {"mdpi": 1.0, "hdpi": 1.5, "xhdpi": 2.0, "xxhdpi": 3.0, "xxxhdpi": 4.0}
    icon = ASSETS / "android" / "ic_launcher.png"
    fg = ASSETS / "android" / "ic_launcher_foreground.png"
    for density, factor in densities.items():
        folder = res / f"mipmap-{density}"
        icon_size = round(48 * factor)
        resize(icon, folder / "ic_launcher.png", (icon_size, icon_size))
        # round legacy icon: full-bleed brand mark inside a circular transparent mask
        with Image.open(icon).convert("RGBA") as im:
            round_im = im.resize((icon_size, icon_size), Image.Resampling.LANCZOS)
            mask = Image.new("L", (icon_size, icon_size), 0)
            from PIL import ImageDraw
            ImageDraw.Draw(mask).ellipse((0, 0, icon_size - 1, icon_size - 1), fill=255)
            round_im.putalpha(mask)
            round_im.save(folder / "ic_launcher_round.png", optimize=True)
        fg_size = round(108 * factor)
        resize(fg, folder / "ic_launcher_foreground.png", (fg_size, fg_size))

    # Replace legacy splash drawables at their existing pixel dimensions so every orientation works.
    splash = ASSETS / "ios" / "splash-2732.png"
    for path in res.glob("drawable*/splash.png"):
        with Image.open(path) as old:
            size = old.size
        resize(splash, path, size, fit=True)

    # Adaptive icon background color
    bg_file = res / "values" / "ic_launcher_background.xml"
    bg_file.write_text(
        '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#1D9BF0</color>\n</resources>\n',
        encoding="utf-8",
    )


def apply_harmony() -> None:
    app_scope = ROOT / "harmony" / "AppScope" / "resources" / "base" / "media"
    entry = ROOT / "harmony" / "entry" / "src" / "main" / "resources" / "base" / "media"
    for folder in [app_scope, entry]:
        folder.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(ASSETS / "android" / "ic_launcher_background.png", folder / "background.png")
        shutil.copyfile(ASSETS / "android" / "ic_launcher_foreground.png", folder / "foreground.png")
        # A plain app icon is kept as a convenience fallback; configs use layered_image.
        shutil.copyfile(ASSETS / "harmonyos" / "app_icon.png", folder / "app_icon.png")
    shutil.copyfile(ASSETS / "harmonyos" / "startIcon.png", entry / "startIcon.png")
    # Drop any stale unused media that could become ambiguous to resource resolution.
    for stale in ["startIcon.svg", "background.svg", "foreground.svg"]:
        for folder in [app_scope, entry]:
            p = folder / stale
            if p.exists():
                p.unlink()


def main() -> None:
    apply_ios()
    if (ROOT / "android").exists():
        apply_android()
    if (ROOT / "harmony").exists():
        apply_harmony()
    print("Applied platform icons/splash to iOS, Android and HarmonyOS.")


if __name__ == "__main__":
    main()
