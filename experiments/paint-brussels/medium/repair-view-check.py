"""Independently verify inspection images against original photo and oil canvases."""
import sys
from pathlib import Path
from PIL import Image

photo, before, after, directory = map(Path, sys.argv[1:5])
for image, box, name, size in [
    (photo, (350, 700, 500, 900), 'reference-crop.png', (300, 400)),
    (before, (174, 372, 255, 456), 'canvas-crop.png', (324, 336)),
    (after, (174, 372, 255, 456), 'after-crop.png', (324, 336)),
]:
    expected = Image.open(image).crop(box).resize(size, Image.Resampling.NEAREST).convert('RGBA')
    actual = Image.open(directory/name).convert('RGBA')
    if actual.size != expected.size or actual.tobytes() != expected.tobytes():
        raise ValueError('Inspection crop differs from source: ' + name)
print('Inspection views match actual source/canvas pixels')
