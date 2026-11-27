# Buildings of Brussels — public photo site

Live: **https://buildings-of-brussels.juanbenjumea.me**.
The original `https://buildings-of-brussels.juakke.workers.dev` address also works.

A static photography showcase, separate from the private painting/review studio.
It opens with an editable selection, offers the full searchable photo archive,
and shows full-size images with their original captions in a keyboard-accessible
viewer. Photographs also remain browsable with JavaScript disabled.

## Source and publication boundary

The source is the owner's Instagram export on `framearch`:
`~/datastore/three-ages/posts_1.json` with photographs in `media/posts/`.
The archive contains 357 distinct photographs. The owner-curated opening collection
contains ten, in this agreed order:

1. C — Regentschapsstraat 43
2. F — Mon rêve, facade detail
3. B — Sint-Lambrechts-Woluwe's town hall
4. AA — CGER/ASLK headquarters
5. AB — Alexandre Bertrandlaan 51
6. S — Former provisional church
7. I — Stadionstraat 11
8. N — Old Cinema Rio
9. J — Zuidertoren
10. H — The Sun Clock building

`SELECTED_PHOTOS` in `build.py` sets the exact photographs and their opening order,
using the first 20 characters of each original file's SHA-256 hash. Selection is
photo-specific: choosing the Mon rêve detail does not include its carousel siblings.
All remaining photographs stay available in the full searchable archive.

The builder reads source files without modifying them. It publishes only
re-encoded WebP photographs and cleaned plain-text captions, never stories,
videos, raw export JSON, camera/GPS metadata, private reviews or generated-painting
pools. Common export text-encoding damage and hashtag/separator clutter are
removed; the underlying architectural claims remain the original archive captions,
not newly researched or model-verified facts. Short display titles are derived
from those captions; the full cleaned caption remains in the viewer.

Only `site/dist/` is deployed. It is ignored by Git and rebuilt from the datastore;
do not deploy the repository root or use the private review server as a public host.
No analytics, third-party fonts, image hotlinks, backend or model calls are needed.

## Build and preview

Requirements: Python 3.10+ and Pillow. From the repository root:

```sh
python3 site/build.py
# Or: python3 site/build.py --archive /path/to/instagram-export
npx wrangler@4.160.1 dev --config site/wrangler.jsonc --local --port 48748
```

Open `http://127.0.0.1:48748`. To review from another trusted machine, explicitly
choose a private bind address with Wrangler's `--ip` option.

## Verify

```sh
# Requires Pillow (prototypes/requirements.txt) on the python3 you invoke.
python3 -m unittest discover -s site -p 'test_*.py'
# Uses the workshop's existing Playwright dev dependency and installed Chromium:
node site/check-browser.mjs http://127.0.0.1:48748
# Optional: requires matching WebKit browser and host libraries:
node site/check-browser.mjs http://127.0.0.1:48748 --webkit
bash scripts/validate-prototypes.sh
```

The browser check exercises selection/archive switching, whole-archive search,
empty/error states, modal navigation and native focus return, touch layout,
same-origin-only assets and no-JavaScript browsing. Captures go to ignored
`.amp/in/artifacts/`. Chromium mobile emulation is not a physical-device test.

## Cloudflare deployment

The new static-assets Worker is named `buildings-of-brussels`. Deployment uses
the owner's authenticated Cloudflare account; no credentials belong in the repo.
After inspecting the build and explicitly deciding to publish:

```sh
npx wrangler@4.160.1 deploy --config site/wrangler.jsonc --dry-run
npx wrangler@4.160.1 deploy --config site/wrangler.jsonc
```

The custom domain `buildings-of-brussels.juanbenjumea.me` is declared in
`wrangler.jsonc`. Cloudflare manages its DNS and HTTPS certificate; the root domain
and other subdomains are unchanged. `workers_dev: true` retains the original URL.
To apply routing-only configuration changes without redeploying the photographs,
run `npx wrangler@4.160.1 triggers deploy --config site/wrangler.jsonc` from the
repository root, after explicitly deciding to publish those changes.
The public site is independent of Git pushes and does not upload the datastore
itself. Rebuild and deploy intentionally when adding or changing photographs.
