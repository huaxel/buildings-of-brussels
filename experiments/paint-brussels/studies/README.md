# Painting series — Buildings of Brussels

The recorded state of the painting workshop: one directory per building, each
holding the complete painting program, the finished painting, and its provenance
record. This is the working series, not the public photo site.

## What is and is not here

Each `paint.js` is a complete, self-contained program for the offline ink-wash
medium (the shared instrument header is included). It renders without the source
photograph.

Source photographs are **not** committed. They come from the owner's Instagram
archive, which has no bulk image-reuse terms, so the repository's rule that
`local/` stays untracked applies to them. The source of each painting is
identified by catalogue id and SHA-256 in `record.json`; the working copy lives
under `local/paint-brussels/`.

The paintings themselves are the owner's own work and are recorded here.

## The series

| Directory | Building | Catalogue id | Date | What this pass established |
|---|---|---|---|---|
| `solvaystraat-2026-11-14` | E. Solvaystraat 33–35, Matonge | `159457169894` | 2026-11-14 | Gentle depth: pigment-loading the stone, asymmetric masses replacing repeated scalloped marks. |
| `haerens-2026-11-15` | Hôtel Haerens, Brugmanlaan × Looflaan | `154176306769` | 2026-11-15 | Articulated elevation: coursed masonry, slim reveals and glazing grids, dentilled cornice, panelled parapet, modelled dome, tree and lamp. |
| `villa-marie-mirande-2026-11-15` | Villa Marie-Mirande, de Selliers de Moranvillelaan 11 | `153315200754` | 2026-11-15 | A different idiom: turned oriel with timber roof, glazed-brick coursing, sgraffito figures, plaster relief and a shell tympanum. |

All three are development subjects from the pilot. None is approved, and none is
training data (`approved` and `training` are false in every record).

## Rendering

`record.json` gives the medium, program hash, render hash and instrument hashes.
Render with the shared medium:

```js
import {renderMedium} from '../medium/render.mjs';
const png = await renderMedium('ink-wash', program, {size: 1200});
```

`size` defaults to 600. The 1200 renders here were produced with it; the
compositions are identical to their 600 px proofs apart from the renderer's
sub-pixel jitter.

Two caveats worth knowing:

- `haerens` and `villa-marie-mirande` record their 1200 px painting.
  `solvaystraat` records a 600 px masked composite: its `paint.js` renders the raw
  study, and the committed `render.png` is that raw render masked together with
  `masonry-03`. Both hashes are in its `record.json`.
- The renderer is nearly, not exactly, deterministic: the same program re-rendered
  differs on a few hundred pixels by at most a few levels because of brush texture
  randomness. Hashes identify the recorded artifact, not a byte-identical rerun.
