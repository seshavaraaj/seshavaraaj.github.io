"""Writes WebP copies of the project screenshots, next to each original.

    data/Images/x/shot.png  ->  data/Images/x/shot.webp        (full size, at most 1920 wide)
                            ->  data/Images/x/shot.thumb.webp  (240 wide, for gallery thumbnails)

The site loads these (js/core/paths.js imagePath); data/*.json keeps naming the
originals. tools/check-data.mjs fails if a copy is missing, so run this after
adding or replacing an image:

    python tools/images/build.py

Needs Pillow (pip install Pillow). Only rewrites copies older than their original.
"""
from pathlib import Path
import sys

from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
IMAGES = ROOT / 'data' / 'Images'
SOURCES = {'.png', '.jpg', '.jpeg'}
VARIANTS = {
    # suffix: (max width, quality)
    '.webp': (1920, 82),
    '.thumb.webp': (240, 75),
}


def variant_path(source: Path, suffix: str) -> Path:
    return source.with_name(source.stem + suffix)


def write_variant(source: Path, target: Path, max_width: int, quality: int) -> None:
    with Image.open(source) as image:
        image = image.convert('RGBA' if image.mode in ('RGBA', 'LA', 'P') else 'RGB')
        if image.width > max_width:
            height = round(image.height * max_width / image.width)
            image = image.resize((max_width, height), Image.LANCZOS)
        image.save(target, 'WEBP', quality=quality, method=6)


def main() -> int:
    written = 0
    before = after = 0
    for source in sorted(p for p in IMAGES.rglob('*') if p.suffix.lower() in SOURCES):
        before += source.stat().st_size
        for suffix, (max_width, quality) in VARIANTS.items():
            target = variant_path(source, suffix)
            if not target.exists() or target.stat().st_mtime < source.stat().st_mtime:
                write_variant(source, target, max_width, quality)
                written += 1
            if suffix == '.webp':
                after += target.stat().st_size
    print(f'{written} files written. Originals {before / 1e6:.1f} MB, full-size WebP {after / 1e6:.1f} MB.')
    return 0


if __name__ == '__main__':
    sys.exit(main())
