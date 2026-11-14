import importlib.util
from pathlib import Path
import unittest
from PIL import Image

spec = importlib.util.spec_from_file_location('repair_pixels', Path(__file__).parent/'medium/repair-pixels.py')
pixels = importlib.util.module_from_spec(spec)
spec.loader.exec_module(pixels)


class RepairPixelsTests(unittest.TestCase):
    def test_no_change_is_not_a_repair(self):
        a = Image.new('RGB', (600, 600), 'white')
        self.assertFalse(pixels.compare(a, a)['passed'])

    def test_inside_changes_pass_but_one_outside_pixel_fails(self):
        a = Image.new('RGB', (600, 600), 'white')
        b = a.copy()
        for x in range(190, 220):
            b.putpixel((x, 400), (0, 0, 0))
        self.assertTrue(pixels.compare(a, b)['passed'])
        b.putpixel((180, 400), (254, 255, 255))
        result = pixels.compare(a, b)
        self.assertFalse(result['passed'])
        self.assertEqual(result['outsideChangedPixels'], 1)
        self.assertEqual(result['maxOutsideChannelDelta'], 1)

    def test_alpha_changes_cannot_hide_outside_region(self):
        a = Image.new('RGBA', (600, 600), (255, 255, 255, 255))
        b = a.copy()
        b.putpixel((0, 0), (255, 255, 255, 254))
        self.assertEqual(pixels.compare(a, b)['outsideChangedPixels'], 1)

    def test_dimensions_are_checked(self):
        with self.assertRaises(ValueError):
            pixels.compare(Image.new('RGB', (20, 20)), Image.new('RGB', (600, 600)))
