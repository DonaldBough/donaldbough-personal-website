"""Generate tube centerlines from the existing Yellowtail wordmark. Requires Pillow and NumPy."""
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
font = ImageFont.truetype(str(ROOT / "assets/fonts/Yellowtail-Regular.ttf"), 180)
text = "Donaldbough.com"
bounds = font.getbbox(text)
image = Image.new("L", (bounds[2] - bounds[0] + 24, bounds[3] - bounds[1] + 24))
ImageDraw.Draw(image).text((12 - bounds[0], 12 - bounds[1]), text, font=font, fill=255)
ink = np.asarray(image) > 96

# Zhang–Suen thinning preserves the loops and junctions of connected handwriting.
while True:
    changed = False
    for phase in range(2):
        p = [np.roll(np.roll(ink, dy, 0), dx, 1) for dy, dx in
             [(1, 0), (1, -1), (0, -1), (-1, -1), (-1, 0), (-1, 1), (0, 1), (1, 1)]]
        neighbors = sum(v.astype(np.uint8) for v in p)
        transitions = sum((~p[i] & p[(i + 1) % 8]).astype(np.uint8) for i in range(8))
        if phase == 0:
            clear = ~(p[0] & p[2] & p[4]) & ~(p[2] & p[4] & p[6])
        else:
            clear = ~(p[0] & p[2] & p[6]) & ~(p[0] & p[4] & p[6])
        remove = ink & (neighbors >= 2) & (neighbors <= 6) & (transitions == 1) & clear
        changed |= bool(remove.any())
        ink[remove] = False
    if not changed:
        break

pixels = set(zip(*np.where(ink)))

def adjacent(pixel):
    y, x = pixel
    result = []
    for dy in [-1, 0, 1]:
        for dx in [-1, 0, 1]:
            if not (dy or dx) or (y + dy, x + dx) not in pixels:
                continue
            # Avoid triangular edges around a right-angle turn in the raster.
            if dy and dx and ((y + dy, x) in pixels or (y, x + dx) in pixels):
                continue
            result.append((y + dy, x + dx))
    return result

graph = {pixel: adjacent(pixel) for pixel in pixels}
visited = set()
paths = []
starts = sorted(pixels, key=lambda p: len(graph[p]) == 2)
for start in starts:
    for neighbor in graph[start]:
        edge = tuple(sorted((start, neighbor)))
        if edge in visited:
            continue
        visited.add(edge)
        path = [start, neighbor]
        previous, current = start, neighbor
        while len(graph[current]) == 2:
            following = next(point for point in graph[current] if point != previous)
            edge = tuple(sorted((current, following)))
            if edge in visited:
                break
            visited.add(edge)
            path.append(following)
            previous, current = current, following
        if len(path) >= 4:
            sampled = path[::3]
            if sampled[-1] != path[-1]:
                sampled.append(path[-1])
            paths.append([[round((x - image.width / 2) / image.width, 6),
                           round((image.height / 2 - y) / image.width, 6)] for y, x in sampled])

destination = ROOT / "assets/neon-sign.json"
destination.write_text(json.dumps({"text": text, "font": "Yellowtail", "paths": paths}, separators=(",", ":")) + "\n")
print(f"Wrote {len(paths)} curved strokes to {destination}")
