from __future__ import annotations

from collections import deque
from pathlib import Path
from typing import Iterable

from PIL import Image, ImageChops, ImageDraw, ImageEnhance, ImageFilter, ImageOps


ROOT = Path(__file__).resolve().parents[1]
PRESET_DIR = ROOT / "src" / "assets" / "pet-presets"

STAGES = ("egg", "child", "adult")
STATES = ("normal", "happy", "sick", "evolving")
SIZE = 512


PRESETS = [
    {
        "id": "soft-cloud-fox",
        "source": PRESET_DIR / "soft-cloud-fox.png",
        "colors": ((128, 197, 232), (255, 226, 136), (255, 156, 184)),
    },
    {
        "id": "neon-dragon-cat",
        "source": PRESET_DIR / "neon-dragon-cat.png",
        "colors": ((111, 112, 238), (63, 218, 203), (255, 136, 102)),
    },
    {
        "id": "guardian-lion",
        "source": PRESET_DIR / "guardian-lion.png",
        "colors": ((236, 177, 75), (255, 225, 137), (169, 92, 55)),
    },
    {
        "id": "techno-bunny",
        "source": PRESET_DIR / "techno-bunny.png",
        "colors": ((89, 179, 255), (155, 236, 215), (255, 180, 98)),
    },
    {
        "id": "sprout-deer",
        "source": PRESET_DIR / "sprout-deer.png",
        "colors": ((101, 184, 121), (255, 214, 120), (238, 146, 100)),
    },
    {
        "id": "mischief-moon-monster",
        "source": PRESET_DIR / "sources" / "mischief-moon-monster-source.png",
        "colors": ((255, 119, 101), (255, 202, 72), (139, 218, 187)),
    },
]


def is_key_magenta(pixel: tuple[int, int, int, int]) -> bool:
    r, g, b, a = pixel
    return a > 8 and r > 205 and b > 190 and g < 145 and abs(r - b) < 85


def clean_subject(path: Path) -> Image.Image:
    image = Image.open(path).convert("RGBA")
    width, height = image.size
    pixels = image.load()
    background = set()
    seen = set()
    queue: deque[tuple[int, int]] = deque()

    def candidate(x: int, y: int) -> bool:
        r, g, b, a = pixels[x, y]
        return a < 18 or is_key_magenta((r, g, b, a))

    for x in range(width):
        for y in (0, height - 1):
            if candidate(x, y):
                queue.append((x, y))
                seen.add((x, y))
    for y in range(height):
        for x in (0, width - 1):
            if (x, y) not in seen and candidate(x, y):
                queue.append((x, y))
                seen.add((x, y))

    while queue:
        x, y = queue.popleft()
        background.add((x, y))
        for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if 0 <= nx < width and 0 <= ny < height and (nx, ny) not in seen and candidate(nx, ny):
                seen.add((nx, ny))
                queue.append((nx, ny))

    data = image.load()
    for x, y in background:
        data[x, y] = (255, 255, 255, 0)

    # Despill only the remaining semi-transparent edge pixels so colored fur stays intact.
    for y in range(height):
        for x in range(width):
            r, g, b, a = data[x, y]
            if a and r > 190 and b > 170 and g < 160 and a < 235:
                data[x, y] = (r, max(g, 150), min(b, 190), max(0, a - 26))

    alpha = image.getchannel("A")
    bbox = alpha.getbbox()
    if not bbox:
        return image
    image = image.crop(bbox)
    padded = Image.new("RGBA", (image.width + 48, image.height + 48), (255, 255, 255, 0))
    padded.alpha_composite(image, (24, 24))
    return padded


def fit(image: Image.Image, max_width: int, max_height: int) -> Image.Image:
    scale = min(max_width / image.width, max_height / image.height)
    size = (max(1, round(image.width * scale)), max(1, round(image.height * scale)))
    return image.resize(size, Image.Resampling.LANCZOS)


def canvas() -> Image.Image:
    return Image.new("RGBA", (SIZE, SIZE), (255, 255, 255, 0))


def center_paste(base: Image.Image, subject: Image.Image, y: int) -> None:
    x = (SIZE - subject.width) // 2
    base.alpha_composite(subject, (x, y))


def draw_shadow(draw: ImageDraw.ImageDraw, y: int, width: int, opacity: int = 28) -> None:
    draw.ellipse(
        ((SIZE - width) // 2, y, (SIZE + width) // 2, y + 34),
        fill=(38, 51, 60, opacity),
    )


def star_points(cx: int, cy: int, radius: int) -> list[tuple[float, float]]:
    points = []
    for i in range(10):
        angle = -90 + i * 36
        length = radius if i % 2 == 0 else radius * 0.42
        from math import cos, radians, sin

        points.append((cx + cos(radians(angle)) * length, cy + sin(radians(angle)) * length))
    return points


def add_sparkles(image: Image.Image, colors: tuple[tuple[int, int, int], ...], count: int = 8) -> None:
    draw = ImageDraw.Draw(image)
    spots = ((84, 124), (414, 112), (86, 338), (428, 344), (164, 72), (348, 410), (108, 250), (404, 244))
    for i, (x, y) in enumerate(spots[:count]):
        color = colors[i % len(colors)]
        draw.polygon(star_points(x, y, 16 if i % 3 else 21), fill=(*color, 205))
        draw.ellipse((x - 3, y - 3, x + 3, y + 3), fill=(255, 255, 255, 210))


def make_stage(subject: Image.Image, stage: str, colors: tuple[tuple[int, int, int], ...]) -> Image.Image:
    primary, secondary, accent = colors
    image = canvas()
    draw = ImageDraw.Draw(image)

    if stage == "adult":
        draw_shadow(draw, 440, 292, 26)
        sized = fit(subject, 404, 408)
        center_paste(image, sized, 46 + (396 - sized.height) // 2)
        return image

    if stage == "child":
        draw_shadow(draw, 428, 244, 22)
        sized = fit(subject, 330, 338)
        center_paste(image, sized, 86 + (326 - sized.height) // 2)
        draw.ellipse((174, 354, 338, 444), outline=(*secondary, 150), width=8)
        draw.ellipse((210, 374, 302, 430), fill=(*primary, 24))
        return image

    # Egg stage: the class pet is still hidden in a decorated shell, with a small preview peeking out.
    draw_shadow(draw, 430, 230, 20)
    shell = Image.new("RGBA", (SIZE, SIZE), (255, 255, 255, 0))
    shell_draw = ImageDraw.Draw(shell)
    shell_draw.ellipse((116, 74, 396, 436), fill=(*secondary, 230), outline=(*primary, 220), width=8)
    shell_draw.ellipse((154, 110, 236, 232), fill=(255, 255, 255, 70))
    shell_draw.arc((135, 88, 378, 430), 206, 338, fill=(*accent, 120), width=12)
    for i, y in enumerate((160, 228, 294, 354)):
        shell_draw.ellipse((150 + (i % 2) * 22, y, 178 + (i % 2) * 22, y + 28), fill=(*primary, 90))
        shell_draw.ellipse((330 - (i % 2) * 20, y + 18, 354 - (i % 2) * 20, y + 42), fill=(*accent, 86))
    image.alpha_composite(shell)

    peek = fit(subject, 190, 172)
    center_paste(image, peek, 112)
    crack = [(132, 244), (174, 220), (212, 248), (256, 222), (302, 250), (344, 224), (388, 246)]
    draw.line(crack, fill=(255, 255, 255, 215), width=12, joint="curve")
    draw.line(crack, fill=(*primary, 190), width=4, joint="curve")
    lower = Image.new("RGBA", (SIZE, SIZE), (255, 255, 255, 0))
    lower_draw = ImageDraw.Draw(lower)
    lower_draw.ellipse((116, 74, 396, 436), fill=(*secondary, 245), outline=(*primary, 210), width=8)
    lower_mask = Image.new("L", (SIZE, SIZE), 0)
    lower_mask_draw = ImageDraw.Draw(lower_mask)
    lower_mask_draw.rectangle((0, 244, SIZE, SIZE), fill=255)
    egg_mask = Image.new("L", (SIZE, SIZE), 0)
    ImageDraw.Draw(egg_mask).ellipse((116, 74, 396, 436), fill=255)
    lower.putalpha(ImageChops.multiply(lower.getchannel("A"), ImageChops.multiply(lower_mask, egg_mask)))
    image.alpha_composite(lower, (0, 0))
    draw.line(crack, fill=(255, 255, 255, 230), width=10, joint="curve")
    draw.line(crack, fill=(*primary, 210), width=4, joint="curve")
    return image


def apply_state(stage_image: Image.Image, state: str, colors: tuple[tuple[int, int, int], ...]) -> Image.Image:
    primary, secondary, accent = colors
    image = stage_image.copy()

    if state == "normal":
        return image

    if state == "happy":
        glow = Image.new("RGBA", (SIZE, SIZE), (255, 255, 255, 0))
        glow_draw = ImageDraw.Draw(glow)
        glow_draw.ellipse((76, 58, 436, 452), fill=(*secondary, 46))
        glow = glow.filter(ImageFilter.GaussianBlur(18))
        glow.alpha_composite(ImageEnhance.Color(image).enhance(1.13))
        image = glow
        add_sparkles(image, colors, 8)
        draw = ImageDraw.Draw(image)
        draw.arc((154, 94, 358, 306), 202, 338, fill=(*accent, 170), width=8)
        return image

    if state == "sick":
        alpha = image.getchannel("A")
        gray = ImageOps.grayscale(image.convert("RGB"))
        blue = ImageOps.colorize(gray, black=(76, 92, 110), white=(214, 232, 238)).convert("RGBA")
        blue.putalpha(alpha)
        wash_alpha = alpha.point(lambda value: min(32, value))
        wash = Image.new("RGBA", (SIZE, SIZE), (130, 180, 205, 0))
        wash.putalpha(wash_alpha)
        blue.alpha_composite(wash)
        draw = ImageDraw.Draw(blue)
        draw.rounded_rectangle((180, 96, 310, 130), radius=16, fill=(255, 244, 220, 230), outline=(171, 145, 107, 180), width=4)
        draw.line((212, 98, 278, 128), fill=(215, 153, 138, 160), width=4)
        draw.ellipse((352, 182, 378, 224), fill=(83, 170, 218, 190))
        draw.ellipse((368, 208, 388, 244), fill=(83, 170, 218, 140))
        return blue

    if state == "evolving":
        bg = Image.new("RGBA", (SIZE, SIZE), (255, 255, 255, 0))
        draw = ImageDraw.Draw(bg)
        for offset, color in ((0, primary), (20, secondary), (40, accent)):
            draw.ellipse((72 - offset, 58 - offset, 440 + offset, 452 + offset), outline=(*color, 90), width=7)
        bg = bg.filter(ImageFilter.GaussianBlur(1.2))
        bright = ImageEnhance.Brightness(image).enhance(1.09)
        bg.alpha_composite(bright)
        add_sparkles(bg, (secondary, accent, primary), 8)
        draw = ImageDraw.Draw(bg)
        draw.arc((104, 70, 408, 442), 20, 158, fill=(255, 255, 255, 172), width=7)
        draw.arc((116, 86, 396, 426), 202, 338, fill=(*secondary, 190), width=7)
        return bg

    return image


def save_variants() -> None:
    for preset in PRESETS:
        preset_id = preset["id"]
        source = preset["source"]
        if not source.exists():
            raise FileNotFoundError(f"Missing source for {preset_id}: {source}")
        colors = preset["colors"]
        subject = clean_subject(source)
        output_dir = PRESET_DIR / preset_id
        output_dir.mkdir(parents=True, exist_ok=True)

        generated: dict[str, Image.Image] = {}
        for stage in STAGES:
            stage_image = make_stage(subject, stage, colors)
            for state in STATES:
                variant = apply_state(stage_image, state, colors)
                target = output_dir / f"{stage}-{state}.png"
                variant.save(target, optimize=True)
                generated[f"{stage}-{state}"] = variant

        fallback = PRESET_DIR / f"{preset_id}.png"
        if preset_id == "mischief-moon-monster":
            generated["adult-normal"].save(fallback, optimize=True)


if __name__ == "__main__":
    save_variants()
