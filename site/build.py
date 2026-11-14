"""Build a public, photo-only site from the owner's local Instagram export.

Only referenced post photographs and cleaned captions leave the archive. Stories,
export metadata, camera/GPS metadata, videos and private workshop files never do.
"""

import argparse
from concurrent.futures import ThreadPoolExecutor
import hashlib
import html
import json
from pathlib import Path
import re
import shutil
import unicodedata

from PIL import Image, ImageOps

HERE = Path(__file__).resolve().parent
# Exact photographs, including individual carousel frames, in the owner's order.
SELECTED_PHOTOS = [
    "6d451a3eb060cf4109ce",  # C — Regentschapsstraat 43
    "a4bcc004a4c5d08a07fe",  # F — Mon rêve, facade detail
    "46c6e9bd4e1ba426cf40",  # B — Woluwe town hall
    "e496e83bc84bf36b851a",  # AA — CGER/ASLK headquarters
    "79bfe9754b06ea616817",  # AB — Alexandre Bertrandlaan 51
    "54d041c5b979f5ffa9aa",  # S — Former provisional church
    "e89bc5b623e1516ecd9e",  # I — Stadionstraat 11
    "b46d771e32fa5047ba26",  # N — Old Cinema Rio
    "3f2ca332f9b255c1ce29",  # J — Zuidertoren
    "c49e8c4f8043fe6c7ef5",  # H — The Sun Clock building
]


def caption_text(value):
    # Meta exports sometimes encode UTF-8 bytes as Latin-1 characters.
    try:
        value = value.encode("latin1").decode("utf8")
    except (UnicodeError, ValueError):
        pass
    value = unicodedata.normalize("NFC", value).split("#", 1)[0]
    lines = [line.strip(" .\t\r") for line in value.splitlines()]
    return "\n".join(line for line in lines if line)


def load_photos(archive):
    posts = json.loads((archive / "posts_1.json").read_text())
    photos = []
    seen = set()
    for index, post in enumerate(posts):
        for media in post.get("media", []):
            relative = Path(media["uri"])
            if relative.parts[:2] != ("media", "posts") or ".." in relative.parts:
                raise ValueError("Expected a post photograph inside media/posts")
            source = (archive / relative).resolve()
            if not source.is_relative_to((archive / "media/posts").resolve()):
                raise ValueError("Photograph escapes the post archive")
            if source.suffix.lower() not in {".jpg", ".jpeg", ".png", ".webp"}:
                continue
            digest = hashlib.sha256(source.read_bytes()).hexdigest()
            if digest in seen:
                continue
            seen.add(digest)
            caption = caption_text(post.get("title") or media.get("title", ""))
            title = caption.splitlines()[0] if caption else "Brussels, a closer look"
            title = re.sub(r"^(?:January|February|March|April|May|June|July|August|September|October|November|December) \d{1,2}(?:st|nd|rd|th)?[.,]?\s*", "", title)
            title = re.split(r", |\s+-\s*Arch\.", title, maxsplit=1)[0]
            photos.append({"id": digest[:20], "source": source,
                           "title": title, "caption": caption,
                           "post": index, "selected": digest[:20] in SELECTED_PHOTOS})
    if not photos:
        raise ValueError("No post photographs found")
    # A deliberate opening selection; remaining photographs retain export order.
    photos.sort(key=lambda p: (SELECTED_PHOTOS.index(p["id"])
                              if p["selected"] else len(SELECTED_PHOTOS), p["post"]))
    return photos


def prepare_photo(photo, destination):
    with Image.open(photo["source"]) as source:
        image = ImageOps.exif_transpose(source).convert("RGB")
    # A fresh pixel-only image strips EXIF, GPS, comments and source export data.
    clean = Image.new("RGB", image.size)
    clean.paste(image)
    photo["variants"] = {}
    for width in (480, 960, 1600):
        rendered = clean.copy()
        rendered.thumbnail((width, width), Image.Resampling.LANCZOS)
        rendered.save(destination / f'{photo["id"]}-{width}.webp',
                      format="WEBP", quality=86, method=4)
        photo["variants"][rendered.width] = width
    photo["width"], photo["height"] = clean.size
    return photo


def card(photo, index):
    escape = html.escape
    pid = photo["id"]
    title = escape(photo["title"])
    caption = escape(photo["caption"], quote=True)
    loading = 'fetchpriority="high"' if index == 0 else ('loading="lazy"' if index >= 3 else '')
    srcset = ", ".join(f"/images/{pid}-{variant}.webp {width}w"
                       for width, variant in photo["variants"].items())
    return f'''<li class="photo" data-id="{pid}" data-selected="{str(photo['selected']).lower()}">
      <figure>
        <a class="photo-link" href="/images/{pid}-1600.webp" data-caption="{caption}" aria-label="View photograph: {title}">
          <img src="/images/{pid}-960.webp" srcset="{srcset}"
            sizes="(max-width: 620px) calc(100vw - 36px), (max-width: 980px) 46vw, 30vw"
            width="{photo['width']}" height="{photo['height']}" alt="{title}" {loading} decoding="async">
          <span class="view-photo" aria-hidden="true">View photograph ↗</span>
        </a>
        <figcaption><span class="photo-number">{index + 1:03d}</span><span>{title}</span></figcaption>
      </figure>
    </li>'''


def build(archive, output):
    archive = archive.expanduser().resolve()
    if output.is_symlink():
        raise ValueError("Build output must not be a symlink")
    output = output.resolve()
    if output == archive or output.is_relative_to(archive) or archive.is_relative_to(output):
        raise ValueError("Build output must be separate from the original archive")
    if output.exists() and any(output.iterdir()) and not (output / ".buildings-of-brussels-build").exists():
        raise ValueError("Refusing to replace a directory not created by this builder")
    allowed = {".buildings-of-brussels-build", "index.html", "404.html",
               "style.css", "gallery.js", "_headers", "favicon.svg"}
    # Validate the entire existing output BEFORE writing or removing anything.
    # In particular, images must never point back into the original datastore.
    for existing in output.rglob("*"):
        relative = existing.relative_to(output)
        if existing.is_symlink():
            raise ValueError("Unexpected symlink in the public build")
        if relative.as_posix() == "images" and existing.is_dir():
            continue
        if existing.is_file() and (relative.as_posix() in allowed or (
                relative.parent == Path("images") and
                re.fullmatch(r"[0-9a-f]{20}-(480|960|1600)\.webp", relative.name))):
            continue
        raise ValueError("Unexpected file or directory in the public build; inspect before publishing")
    photos = load_photos(archive)
    output.mkdir(parents=True, exist_ok=True)
    (output / ".buildings-of-brussels-build").touch()
    images = output / "images"
    images.mkdir(exist_ok=True)
    with ThreadPoolExecutor(max_workers=6) as workers:
        photos = list(workers.map(lambda p: prepare_photo(p, images), photos))
    expected = {f'{p["id"]}-{width}.webp' for p in photos for width in (480, 960, 1600)}
    for stale in images.iterdir():
        if stale.name not in expected and stale.is_file():
            stale.unlink()
    template = (HERE / "index.html").read_text()
    replacements = {"@@PHOTOS@@": "\n".join(card(p, i) for i, p in enumerate(photos)),
                    "@@COUNT@@": str(len(photos)),
                    "@@SELECTED@@": str(sum(p["selected"] for p in photos)),
                    "@@COVER@@": photos[0]["id"]}
    for marker, value in replacements.items():
        template = template.replace(marker, value)
    (output / "index.html").write_text(template)
    for name in ("style.css", "gallery.js", "_headers", "favicon.svg"):
        shutil.copyfile(HERE / name, output / name)
    (output / "404.html").write_text('''<!doctype html><html lang="en"><meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1">
      <title>Not found — Buildings of Brussels</title><link rel="stylesheet" href="/style.css">
      <main class="not-found"><p>Buildings of Brussels</p><h1>A wrong turn.</h1>
      <p>This page is not here. There is plenty more to look at.</p><a href="/">Back to the photographs ↗</a></main></html>''')
    manifest = allowed | {"images"} | {f"images/{name}" for name in expected}
    if any(p.is_symlink() or p.relative_to(output).as_posix() not in manifest
           for p in output.rglob("*")):
        raise ValueError("Unexpected output outside the public file manifest")
    size = sum(p.stat().st_size for p in output.rglob("*") if p.is_file())
    print(f"Built {len(photos)} photographs ({replacements['@@SELECTED@@']} selected), {size / 1024 / 1024:.1f} MiB → {output}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--archive", type=Path, default=Path.home() / "datastore/three-ages")
    parser.add_argument("--output", type=Path, default=HERE / "dist")
    args = parser.parse_args()
    build(args.archive, args.output)
