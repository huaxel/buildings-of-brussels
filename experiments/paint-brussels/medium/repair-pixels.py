"""Derived inspection views and exact locality checks; never modifies painting pixels."""
import json
import sys
from pathlib import Path
from PIL import Image, ImageChops

ENVELOPE = (181, 382, 245, 450)
PHOTO_CROP = (350, 700, 500, 900)
PAINT_CROP = (174, 372, 255, 456)


def compare(before, after):
    if before.size != (600, 600) or after.size != (600, 600):
        raise ValueError('Expected two 600px oil canvases')
    if before.mode != after.mode:
        raise ValueError('Painting pixel modes differ')
    # Compare RGBA as well as RGB: a hidden alpha change must not pass.
    a, b = before.convert('RGBA'), after.convert('RGBA')
    changed = outside = max_outside = 0
    left, top, right, bottom = ENVELOPE
    for y in range(600):
        for x in range(600):
            delta = max(abs(v-w) for v, w in zip(a.getpixel((x, y)), b.getpixel((x, y))))
            if delta:
                changed += 1
                if not (left <= x < right and top <= y < bottom):
                    outside += 1
                    max_outside = max(max_outside, delta)
    rgb = ImageChops.difference(a.convert('RGB'), b.convert('RGB'))
    return {'changedPixels': changed, 'outsideChangedPixels': outside,
            'maxOutsideChannelDelta': max_outside, 'pixelEnvelope': list(ENVELOPE),
            'changedRgbBox': rgb.getbbox(), 'passed': changed >= 20 and outside == 0}


def main():
    mode = sys.argv[1]
    if mode == 'views':
        photo, paint, directory = map(Path, sys.argv[2:5])
        directory.mkdir(parents=True, exist_ok=True)
        for image, box, name, size in [(photo, PHOTO_CROP, 'reference-crop.png', (300, 400)),
                                       (paint, PAINT_CROP, 'canvas-crop.png', (324, 336))]:
            Image.open(image).crop(box).resize(size, Image.Resampling.NEAREST).save(directory/name)
        print(json.dumps({'photoCrop': PHOTO_CROP, 'paintCrop': PAINT_CROP,
                          'operation': 'crop and nearest-neighbour inspection enlargement ONLY'}))
    elif mode == 'compare':
        print(json.dumps(compare(Image.open(sys.argv[2]), Image.open(sys.argv[3]))))
    else:
        raise ValueError('Expected views or compare')


if __name__ == '__main__':
    main()
