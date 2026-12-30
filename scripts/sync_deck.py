#!/usr/bin/env python3
"""Copy the pictures of an extra deck into the site.

Usage: python3 scripts/sync_deck.py SOURCE NAME

SOURCE holds <card id>.jpg for all 78 cards. This writes cards/NAME/<id>.jpg
and a small cards/NAME/thumbs/<id>.jpg. NAME must also be listed in LOOKS in
js/deck.js. Needs Pillow.
"""
import re
import sys
from pathlib import Path

from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent.parent
source, name = Path(sys.argv[1]), sys.argv[2]
if not re.fullmatch(r"[a-z]+", name) or name == "thumbs":
    sys.exit("The deck name must be lowercase letters, and not 'thumbs'.")
ids = [f"major-{n:02}" for n in range(22)] + [f"{s}-{n:02}" for s in ("wands", "cups", "swords", "pentacles") for n in range(1, 15)]
missing = [i for i in ids if not (source / f"{i}.jpg").exists()]
if missing:
    sys.exit(f"Missing pictures: {missing}")

out = ROOT / "cards" / name
(out / "thumbs").mkdir(parents=True, exist_ok=True)
for i in ids:
    im = ImageOps.exif_transpose(Image.open(source / f"{i}.jpg")).convert("RGB")
    im.thumbnail((500, 1000), Image.LANCZOS)
    im.save(out / f"{i}.jpg", quality=84, optimize=True, progressive=True)
    im.thumbnail((240, 480), Image.LANCZOS)
    im.save(out / "thumbs" / f"{i}.jpg", quality=80, optimize=True, progressive=True)
print(f"{len(ids)} pictures in cards/{name}")
