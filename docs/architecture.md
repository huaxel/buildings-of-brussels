# Buildings of Brussels: architecture

The repository supports an editorial practice, not one integrated application. **The public site and private workshop can each work without the other.** Three Ages research is retained with its own evidence, tooling and checks.

```text
Photographer's archive export → site/build.py → site/dist/ → Cloudflare
                                                          (explicit deploy)

Selected source photographs → painting tools → private render pools
                                                       ↓
                                    private review studio → review receipts
                                                       ↓
                                     editor's selections, captions and credits
                                                       ↓
                                                private draft

Historical records and imagery → Three Ages evidence and review → research exports
```

The editor decides what, if anything, leaves the workshop. There is no automatic path from a review or private draft to the public site or a training job.

## Public site: a static view of the photographic archive

- **Input:** The photographer's Instagram export, stored outside the checkout. [`site/build.py`](../site/build.py) accepts an explicit `--archive` path. The current default, `~/datastore/three-ages`, is a data location, not a requirement on the repository name.
- **Build:** Python and Pillow read the export without changing it. A curated list of photo IDs controls the opening selection. The build writes the full photographic archive as re-encoded WebP and cleaned original captions, with static pages and assets, to `site/dist/`. Original exports, stories, videos and camera/GPS metadata are not part of that output. Original captions are not newly verified architectural claims.
- **Serve:** [`site/wrangler.jsonc`](../site/wrangler.jsonc) deploys only `site/dist/` to the `buildings-of-brussels` Cloudflare Worker. The public site does not need a database, model API or live studio. Git pushes do not publish photographs. See [build, preview and deployment](../site/README.md).

## Private workshop: make, compare, edit

- **Make:** [`experiments/paint-brussels/`](../experiments/paint-brussels/) contains the Node.js tools, renderer integrations and studies. Source photographs, editable painting programs and rendered interpretations are distinct artifacts. Prepared pools and other working data live under ignored `local/paint-brussels/`. Selecting photographs or making a sequence from the archive does not require using these tools.
- **Compare:** [`serve.mjs`](../experiments/paint-brussels/serve.mjs) serves prepared work and receives review events. A swipe browses; an explicit choice records a review. The browser queues unsent events; the server writes append-only receipts, preserving changes of mind. The service defaults to loopback and assumes trusted peers when bound to a private network; its review token is not user authentication.
- **Edit:** Selections can become local drafts with photos, interpretations, captions and credits. Keep private audit data and review receipts out of share drafts. Check rights and get an explicit publication decision for the particular edit before releasing it. The photo site's current builder does not ingest private workshop exports.

## Preserved research: Three Ages of a Brussels Building

[`prototypes/three-ages/`](../prototypes/README.md) contains the evidence explorer, curated snapshots, provenance contracts and review/export tools. [`ocaml/`](../ocaml/README.md) contains the experimental Bonsai reviewer. The [research focus](research-focus.md) and [training workflow](../prototypes/three-ages/training/README.md) distinguish documentary dates, visible facades and material/structural evidence. Aligned image crops support review; they do not establish change by themselves. Optional training code is a research instrument, not a production dependency or a creative milestone.

To browse the existing research snapshot locally, run `cd prototypes && python3 -m http.server 8000 --bind 127.0.0.1` from the repo root, then open <http://localhost:8000/three-ages/>. See the [prototype guide](../prototypes/README.md) for data refresh and review, or [`scripts/serve-tailscale.sh`](../scripts/serve-tailscale.sh) to explicitly bind a research preview on a trusted network.

## Verify the part you changed

| Part | Check from the repository root |
| --- | --- |
| Public site | `python3 -m unittest discover -s site -p 'test_*.py'`; [browser checks](../site/README.md#verify) against a locally served build |
| Private workshop | `npm test --prefix experiments/paint-brussels`; the workshop readme covers rendering and review checks |
| Prototype and shared checks | `python3 -m pip install -r prototypes/requirements.txt`, then `scripts/validate-prototypes.sh` (also exercises the workshop); CI uses `--check-clean` on clean checkouts |
| Bonsai research slice | [Set up OCaml 5.2, opam and the Node test runtime](../ocaml/README.md), then run `scripts/validate-bonsai.sh` |
| ML research contracts | `scripts/validate-ml.sh` with PyTorch, NumPy and scikit-learn; uses synthetic data, no GPU or model weights |

The Python checks need Pillow from `prototypes/requirements.txt`. The workshop tests spawn `python3` themselves, so run the commands with a Pillow-bearing interpreter first on `PATH`; otherwise `import PIL` fails inside otherwise-unrelated tests such as the skyline pixel check.

A passing build, renderer replay or review test verifies a technical contract. It does not establish artistic quality, historical accuracy or permission to publish.
