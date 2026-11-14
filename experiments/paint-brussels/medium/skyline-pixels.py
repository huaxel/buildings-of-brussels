"""Check decoded RGBA locality only. Never clips, composites or modifies paintings."""
import json
import sys
from PIL import Image

ENVELOPE = (0, 0, 600, 250)

def compare(before, after):
    if before.size != (600, 600) or after.size != (600, 600):
        raise ValueError('Expected 600px paintings')
    a, b = before.convert('RGBA'), after.convert('RGBA')
    changed = outside = maximum = 0
    for i, (pa, pb) in enumerate(zip(a.getdata(), b.getdata())):
        delta = max(abs(x-y) for x, y in zip(pa, pb))
        if delta:
            changed += 1
            if i // 600 >= ENVELOPE[3]:
                outside += 1
                maximum = max(maximum, delta)
    return dict(changedPixels=changed, outsideChangedPixels=outside,
                maxOutsideChannelDelta=maximum, pixelEnvelope=list(ENVELOPE),
                passed=changed >= 20 and outside == 0)

if __name__ == '__main__':
    print(json.dumps(compare(Image.open(sys.argv[1]), Image.open(sys.argv[2]))))
