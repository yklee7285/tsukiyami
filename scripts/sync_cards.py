#!/usr/bin/env python3
"""Copy finished cards into the site.

Usage: python3 scripts/sync_cards.py SOURCE

SOURCE holds cards.json and cards/<id>.jpg. This writes data/cards.json,
cards/<id>.jpg and a small cards/thumbs/<id>.jpg for lists. Needs Pillow.
"""
import json
import re
import sys
from pathlib import Path

from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent.parent
ID = re.compile(r"(major-(0\d|1\d|2[01])|(wands|cups|swords|pentacles)-(0[1-9]|1[0-4]))$")

source = Path(sys.argv[1])
cards = json.loads((source / "cards.json").read_text(encoding="utf-8"))
ids = [c["id"] for c in cards]
bad = [i for i in ids if not ID.match(i)]
if bad or len(set(ids)) != len(ids):
    sys.exit(f"Unknown or repeated card ids: {bad or ids}")

(ROOT / "cards/thumbs").mkdir(parents=True, exist_ok=True)
pictures = 0
for card in cards:
    src = source / "cards" / f"{card['id']}.jpg"
    card.pop("image", None)
    if not src.exists():  # keep a picture that an earlier run brought in
        if (ROOT / "cards" / src.name).exists():
            card["image"] = True
            pictures += 1
        continue
    im = ImageOps.exif_transpose(Image.open(src)).convert("RGB")
    im.thumbnail((500, 1000), Image.LANCZOS)
    im.save(ROOT / "cards" / src.name, quality=84, optimize=True, progressive=True)
    im.thumbnail((240, 480), Image.LANCZOS)
    im.save(ROOT / "cards/thumbs" / src.name, quality=80, optimize=True, progressive=True)
    card["image"] = True
    pictures += 1

(ROOT / "data").mkdir(exist_ok=True)
(ROOT / "data/cards.json").write_text(json.dumps(cards, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
print(f"{len(cards)} cards, {pictures} pictures")
