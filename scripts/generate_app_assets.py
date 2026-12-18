"""Generate 秒到修 brand icons, splash screens and PWA assets without external downloads."""

from __future__ import annotations

import math
import os
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont


ROOT = Path(__file__).resolve().parent.parent
ASSETS = ROOT / "assets"

# X-inspired blue brand: electric blue tile + white bolt.
INK = (255, 255, 255, 255)
LIME_TOP = (77, 184, 255)
LIME_BOTTOM = (29, 155, 240)
PAPER = (247, 249, 251)


def lerp(a: tuple[int, int, int], b: tuple[int, int, int], t: float) -> tuple[int, int, int]:
    return tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3))


def gradient_rgb(size: int, top: tuple[int, int, int], bottom: tuple[int, int, int], diagonal: bool = True) -> Image.Image:
    y, x = np.mgrid[0:size, 0:size]
    t = (x + y) / (2 * (size - 1)) if diagonal else y / (size - 1)
    top_arr = np.array(top, dtype=np.float32)
    bottom_arr = np.array(bottom, dtype=np.float32)
    arr = top_arr[None, None, :] * (1 - t[..., None]) + bottom_arr[None, None, :] * t[..., None]
    return Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), "RGB")


def bolt_points(size: int, scale_height: float, center_x: float | None = None, center_y: float | None = None) -> list[tuple[float, float]]:
    # Same lightning polygon as BrandMark in src/ui.tsx (viewBox 0 0 48 48).
    raw = [(27, 6), (12, 27), (22, 27), (21, 42), (37, 19), (27, 19)]
    xs = [p[0] for p in raw]
    ys = [p[1] for p in raw]
    scale = scale_height / (max(ys) - min(ys))
    width = (max(xs) - min(xs)) * scale
    cx = size / 2 if center_x is None else center_x
    cy = size / 2 if center_y is None else center_y
    ox = cx - width / 2 - min(xs) * scale
    oy = cy - scale_height / 2 - min(ys) * scale
    return [(x * scale + ox, y * scale + oy) for x, y in raw]


def make_icon(size: int = 1024) -> Image.Image:
    hi = 2048
    canvas = gradient_rgb(hi, LIME_TOP, LIME_BOTTOM).convert("RGBA")
    overlay = Image.new("RGBA", (hi, hi), (0, 0, 0, 0))
    draw = ImageDraw.Draw(overlay)

    # Soft decorative rings, echoing the “service circle” motif of the app hero.
    for radius, alpha, width in [(790, 34, 7), (610, 24, 5), (430, 18, 4)]:
        box = (hi / 2 + 250 - radius, hi / 2 - 270 - radius, hi / 2 + 250 + radius, hi / 2 - 270 + radius)
        draw.ellipse(box, outline=(255, 255, 255, alpha), width=width)
    for cx, cy, r, alpha in [(278, 1600, 34, 34), (1665, 1470, 23, 30), (1310, 320, 16, 28)]:
        draw.ellipse((cx - r, cy - r, cx + r, cy + r), fill=(255, 255, 255, alpha))

    pts = bolt_points(hi, 1400)
    # soft shadow under the bolt
    shadow = Image.new("RGBA", (hi, hi), (0, 0, 0, 0))
    ImageDraw.Draw(shadow).polygon([(x + 26, y + 40) for x, y in pts], fill=(9, 30, 53, 70))
    shadow = shadow.filter(ImageFilter.GaussianBlur(42))
    canvas.alpha_composite(shadow)
    canvas.alpha_composite(overlay)

    draw = ImageDraw.Draw(canvas)
    draw.polygon(pts, fill=INK)
    # a small highlight shard to make the mark feel crafted, not clip-art
    highlight = [(37, 19), (28, 34), (29.5, 24)]
    hp = bolt_points(hi, 1400)
    # draw a subtle lighter facet across the right part
    facet = [hp[4], (hp[4][0] - 6, hp[4][1] + 22), (hp[0][0] + 6, hp[0][1] + 14), hp[0]]
    del facet, highlight

    return canvas.resize((size, size), Image.Resampling.LANCZOS)


def rounded_mask(size: int, radius: int) -> Image.Image:
    mask = Image.new("L", (size, size), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, size - 1, size - 1), radius=radius, fill=255)
    return mask


def draw_centered(draw: ImageDraw.ImageDraw, text: str, font: ImageFont.FreeTypeFont, y: int, fill: tuple[int, int, int, int] | tuple[int, int, int], canvas_width: int = 2732) -> None:
    box = draw.textbbox((0, 0), text, font=font)
    x = (canvas_width - (box[2] - box[0])) / 2
    draw.text((x, y), text, font=font, fill=fill)


def make_splash(size: int = 2732) -> Image.Image:
    canvas = gradient_rgb(size, (248, 250, 252), (235, 242, 249), diagonal=False).convert("RGBA")

    # Large, low-contrast brand shapes behind the central lock-up.
    deco = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    dd = ImageDraw.Draw(deco)
    dd.ellipse((-520, -650, 1350, 1220), fill=(29, 155, 240, 46))
    dd.ellipse((1860, 1940, 3160, 3240), fill=(15, 20, 25, 16))
    for gx in range(160, size, 92):
        for gy in range(180, size, 92):
            if (gx < 980 and gy < 900) or (gx > 2050 and gy > 2040):
                dd.ellipse((gx, gy, gx + 4, gy + 4), fill=(15, 20, 25, 22))
    canvas.alpha_composite(deco)

    icon = make_icon(1024)
    icon_size = 490
    icon_small = icon.resize((icon_size, icon_size), Image.Resampling.LANCZOS)
    mask = rounded_mask(icon_size, 132)

    shadow = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    sx, sy = (size - icon_size) // 2, 1018
    ImageDraw.Draw(shadow).rounded_rectangle((sx + 8, sy + 38, sx + icon_size + 8, sy + icon_size + 38), radius=132, fill=(9, 30, 53, 72))
    shadow = shadow.filter(ImageFilter.GaussianBlur(40))
    canvas.alpha_composite(shadow)
    canvas.paste(icon_small, (sx, sy), mask)

    draw = ImageDraw.Draw(canvas)
    font_brand = ImageFont.truetype(r"C:\Windows\Fonts\msyhbd.ttc", 208)
    font_tag = ImageFont.truetype(r"C:\Windows\Fonts\msyh.ttc", 76)
    font_small = ImageFont.truetype(r"C:\Windows\Fonts\msyh.ttc", 44)
    draw_centered(draw, "秒到修", font_brand, 1588, (15, 20, 25, 255), size)
    # electric-blue underline swash under 先报价
    draw.rounded_rectangle((1130, 1834, 1602, 1866), radius=16, fill=(29, 155, 240, 255))
    draw_centered(draw, "先报价，再动手", font_tag, 1880, (47, 59, 68, 255), size)
    draw_centered(draw, "两轮电动车急救维修平台", font_small, 2054, (83, 100, 113, 255), size)
    draw_centered(draw, "AI 预诊  ·  附近认证师傅  ·  先确认再维修", font_small, 2140, (139, 152, 165, 255), size)
    return canvas.resize((size, size), Image.Resampling.LANCZOS).convert("RGB")


def main() -> None:
    for directory in [
        ASSETS / "ios",
        ASSETS / "android",
        ASSETS / "pwa",
        ASSETS / "harmonyos",
        ROOT / "public" / "icons",
    ]:
        directory.mkdir(parents=True, exist_ok=True)

    master = make_icon(1024)
    icon_rgb = master.convert("RGB")
    icon_rgb.save(ASSETS / "ios" / "AppIcon-1024.png", optimize=True)
    icon_rgb.save(ASSETS / "harmonyos" / "app_icon.png", optimize=True)
    icon_rgb.save(ASSETS / "pwa" / "icon-1024.png", optimize=True)

    for size, name in [(512, "icon-512.png"), (192, "icon-192.png"), (180, "apple-touch-icon.png")]:
        master.resize((size, size), Image.Resampling.LANCZOS).convert("RGB").save(ASSETS / "pwa" / name, optimize=True)
    # maskable icons need all content inside the central safe zone; ours is a full-bleed background with a centered bolt
    master.resize((512, 512), Image.Resampling.LANCZOS).convert("RGB").save(ASSETS / "pwa" / "icon-maskable-512.png", optimize=True)

    # Android adaptive icon: electric-blue background + transparent foreground with white bolt in the safe zone.
    android_bg = gradient_rgb(432, LIME_TOP, LIME_BOTTOM).convert("RGBA")
    bg_draw = ImageDraw.Draw(android_bg)
    bg_draw.ellipse((-90, -100, 260, 250), outline=(255, 255, 255, 38), width=2)
    bg_draw.ellipse((250, 250, 500, 500), outline=(15, 20, 25, 28), width=2)
    android_bg.convert("RGB").save(ASSETS / "android" / "ic_launcher_background.png", optimize=True)

    fg = Image.new("RGBA", (432, 432), (0, 0, 0, 0))
    ImageDraw.Draw(fg).polygon(bolt_points(432, 248), fill=INK)
    fg.save(ASSETS / "android" / "ic_launcher_foreground.png", optimize=True)
    master.resize((512, 512), Image.Resampling.LANCZOS).convert("RGB").save(ASSETS / "android" / "ic_launcher.png", optimize=True)

    splash = make_splash()
    splash.save(ASSETS / "ios" / "splash-2732.png", optimize=True)
    splash.resize((512, 512), Image.Resampling.LANCZOS).save(ASSETS / "harmonyos" / "startIcon.png", optimize=True)

    # PWA / web assets copied into public so Vite carries them into every packaged shell.
    public_icons = ROOT / "public" / "icons"
    for name in ["icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"]:
        data = (ASSETS / "pwa" / name).read_bytes()
        (public_icons / name).write_bytes(data)
    (ROOT / "public" / "icons" / "icon-1024.png").write_bytes((ASSETS / "pwa" / "icon-1024.png").read_bytes())
    (ROOT / "public" / "splash-2732.png").write_bytes((ASSETS / "ios" / "splash-2732.png").read_bytes())
    print("Generated brand assets under assets/, public/icons/ and public/splash-2732.png")


if __name__ == "__main__":
    main()
