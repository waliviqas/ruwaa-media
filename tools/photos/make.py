"""Turns Asaad's albums into the site's photos and writes ivory/js/photo-list.js.

Usage: python3 -I tools/photos/make.py <folder holding the unzipped albums>
Each album is a folder named as below. Its files start with Asaad's order number
("3-DSC00254.jpg"), and the site keeps that order. A section fed by two albums
takes their photos in turns.
"""
import pathlib
import re
import shutil
import subprocess
import sys

REPO = pathlib.Path(__file__).resolve().parents[2]
SITE = REPO / "ivory"
SECTIONS = {"weddings": ["Weddings"], "events": ["Events"], "sports": ["Sports"], "photoshoots": ["Photoshoots"], "grads": ["Grads"]}
SMALL, FULL = 1000, 1600


def album(folder):
    files = [p for p in folder.iterdir() if p.suffix.lower() in {".jpg", ".jpeg"}]
    return sorted(files, key=lambda p: int(re.match(r"\d+", p.name).group()))


src = pathlib.Path(sys.argv[1])
shutil.rmtree(SITE / "images" / "photos", ignore_errors=True)
jobs, names = [], {}
for cat, albums in SECTIONS.items():
    lists = [album(src / a) for a in albums]
    files = [f for i in range(max(map(len, lists))) for l in lists if i < len(l) for f in [l[i]]]
    (SITE / "images" / "photos" / cat).mkdir(parents=True)
    names[cat] = []
    for i, f in enumerate(files, 1):
        name = f"images/photos/{cat}/{i:02d}"
        jobs += [(f, SITE / f"{name}.jpg", SMALL), (f, SITE / f"{name}-full.jpg", FULL)]
        names[cat].append((name, f.name))

run = subprocess.run(
    ["swift", str(REPO / "tools" / "photos" / "resize.swift")],
    input="".join(f"{a}\t{b}\t{side}\n" for a, b, side in jobs),
    capture_output=True, text=True, check=True)
sizes = iter([tuple(map(int, line.split())) for line in run.stdout.splitlines() if line.strip()])

lines = ["// Made by tools/photos/make.py from Asaad's albums, in his order.", "window.RUWAA_GALLERY.photos = {"]
for cat, entries in names.items():
    lines.append(f"  {cat}: [")
    for name, origin in entries:
        w, h = next(sizes)
        next(sizes)
        lines.append(f'    {{ src: "{name}.jpg", full: "{name}-full.jpg", ratio: {w / h:.4f} }}, // {origin}')
    lines.append("  ],")
lines.append("};")
(SITE / "js" / "photo-list.js").write_text("\n".join(lines) + "\n")
print({cat: len(n) for cat, n in names.items()})
