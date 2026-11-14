import hashlib
import json
from pathlib import Path
import re
import tempfile
import unittest
from unittest.mock import patch

from PIL import Image

from build import build


class PublicBuildTests(unittest.TestCase):
    def test_opening_selects_individual_carousel_photos_in_editorial_order(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            archive = root / "archive"
            posts = archive / "media/posts"
            posts.mkdir(parents=True)
            media = []
            ids = []
            for color, title in (("red", "Red facade"), ("green", "Green doorway"),
                                 ("blue", "Blue detail")):
                source = posts / f"{color}.jpg"
                Image.new("RGB", (120, 180), color).save(source)
                ids.append(hashlib.sha256(source.read_bytes()).hexdigest()[:20])
                media.append({"uri": f"media/posts/{color}.jpg", "title": title})
            (archive / "posts_1.json").write_text(json.dumps([{"media": media}]))
            destination = root / "public"
            with patch("build.SELECTED_PHOTOS", [ids[2], ids[0]]):
                build(archive, destination)
            rendered = (destination / "index.html").read_text()
            selected_titles = re.findall(
                r'<li[^>]+data-selected="true">.*?<img[^>]+alt="([^"]+)"',
                rendered, re.DOTALL)
            self.assertEqual(selected_titles, ["Blue detail", "Red facade"])
            self.assertEqual(rendered.count('class="photo"'), 3)
            self.assertEqual(rendered.count('data-selected="false"'), 1)
            self.assertIn("Green doorway", rendered)

    def test_only_post_pixels_and_clean_escaped_captions_are_published(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            archive = root / "archive"
            posts = archive / "media/posts"
            posts.mkdir(parents=True)
            image = Image.new("RGB", (300, 600), "#aa3344")
            exif = Image.Exif()
            exif[270] = "PRIVATE_CAMERA_COMMENT"
            image.save(posts / "one.jpg", exif=exif)
            (archive / "media/stories").mkdir()
            image.save(archive / "media/stories/private-story.jpg")
            export = [{"title": "Façade & <script>alert(1)</script>\n.\n#oldtag",
                       "private": "PRIVATE_EXPORT_VALUE",
                       "media": [{"uri": "media/posts/one.jpg"},
                                 {"uri": "media/posts/one.jpg"}]}]
            (archive / "posts_1.json").write_text(json.dumps(export))
            destination = root / "public"
            original = (posts / "one.jpg").read_bytes()
            build(archive, destination)
            rendered = (destination / "index.html").read_text()
            self.assertEqual(rendered.count('class="photo"'), 1)
            self.assertIn("Façade &amp; &lt;script&gt;", rendered)
            self.assertNotIn("oldtag", rendered)
            self.assertNotIn("PRIVATE_", rendered)
            self.assertNotIn(str(archive), rendered)
            self.assertIn("300w", rendered)  # Do not claim 1600px for a 300px original.
            self.assertNotIn("1600w", rendered)
            images = list((destination / "images").iterdir())
            self.assertEqual(len(images), 3)
            for file in images:
                with Image.open(file) as public:
                    self.assertFalse(public.getexif())
                    self.assertNotIn("exif", public.info)
                    self.assertEqual(public.size, (240, 480) if "-480" in file.name else (300, 600))
            self.assertEqual((posts / "one.jpg").read_bytes(), original)
            with self.assertRaisesRegex(ValueError, "separate"):
                build(archive, archive / "output")
            (destination / "private.json").write_text("DO NOT PUBLISH")
            with self.assertRaisesRegex(ValueError, "Unexpected file"):
                build(archive, destination)
            (destination / "private.json").unlink()
            nested = destination / "images/unexpected"
            nested.mkdir()
            (nested / "private-export.json").write_text("DO NOT PUBLISH")
            with self.assertRaisesRegex(ValueError, "Unexpected file or directory"):
                build(archive, destination)
            malicious = root / "symlinked-build"
            malicious.mkdir()
            (malicious / ".buildings-of-brussels-build").touch()
            (malicious / "images").symlink_to(posts, target_is_directory=True)
            with self.assertRaisesRegex(ValueError, "symlink"):
                build(archive, malicious)
            self.assertEqual((posts / "one.jpg").read_bytes(), original)


if __name__ == "__main__":
    unittest.main()
