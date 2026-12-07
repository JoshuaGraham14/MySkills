#!/usr/bin/env python3
"""sheet.py out.jpg a.jpg b.jpg ... [--cols N]: a contact sheet of frames, small enough to look at.

Mid-motion frames side by side show a transition better than end states do. Keep sheets under
about 1400px wide at quality 60: every image you read is resent on every later call.
"""
import sys
from PIL import Image

args = sys.argv[1:]
cols = 2
if "--cols" in args:
    i = args.index("--cols"); cols = int(args[i + 1]); del args[i:i + 2]
out, files = args[0], args[1:]
ims = [Image.open(f).convert("RGB") for f in files]
w = 1400 // cols
cells = [im.resize((w, int(w * im.height / im.width))) for im in ims]
h = max(c.height for c in cells)
rows = (len(cells) + cols - 1) // cols
sheet = Image.new("RGB", (w * cols, h * rows))
for i, c in enumerate(cells):
    sheet.paste(c, ((i % cols) * w, (i // cols) * h))
sheet.save(out, quality=60)
print(out, sheet.size)
