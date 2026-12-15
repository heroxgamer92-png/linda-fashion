#!/usr/bin/env python3
"""Make responsive WebP copies of the product photos (CS-13). Developer-only; needs Pillow.

For every master  assets/img/products/<model>/<colour>/<view>.jpg  it writes, next to it,
<view>-480.webp, <view>-768.webp and (only when the master is at least that wide) <view>-1080.webp.
Masters are opened read-only and never rewritten; their SHA-256 is checked before and after.
Existing derivatives are kept unless --force. Prints bytes before/after.

    python3 tools/make_derivatives.py [--force]
"""
import hashlib
import pathlib
import sys

from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / "assets" / "img" / "products"
WIDTHS = (480, 768, 1080)
QUALITY = 78


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def masters():
    for p in sorted(SRC.rglob("*.jpg")):
        yield p


def main(force=False):
    before = {p: sha(p) for p in masters()}
    made = skipped = 0
    master_bytes = deriv_bytes = 0
    for master in before:
        master_bytes += master.stat().st_size
        with Image.open(master) as im:
            im = im.convert("RGB")
            w, h = im.size
            for target in WIDTHS:
                if target > w:
                    continue
                out = master.with_name(f"{master.stem}-{target}.webp")
                if out.exists() and not force:
                    skipped += 1
                else:
                    size = (target, round(h * target / w))
                    im.resize(size, Image.LANCZOS).save(out, "WEBP", quality=QUALITY, method=6)
                    made += 1
                if target == 768:
                    deriv_bytes += out.stat().st_size
    after = {p: sha(p) for p in before}
    changed = [str(p.relative_to(ROOT)) for p in before if before[p] != after[p]]
    if changed:
        print("ERROR: masters changed:", changed)
        return 1
    print(f"masters: {len(before)} unchanged (sha256 checked); derivatives made {made}, kept {skipped}")
    print(f"bytes, all masters: {master_bytes:,}; the same photos as 768 px WebP: {deriv_bytes:,} "
          f"({100 - round(100 * deriv_bytes / master_bytes)}% less)")
    return 0


if __name__ == "__main__":
    sys.exit(main(force="--force" in sys.argv))
