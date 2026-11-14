# Brussels painting study 001 — Looking, again

A first executable interpretation of **Democratiestraat 29**, from the owner's
*Buildings of Brussels* photograph. Geometry is agent-authored from visual
inspection, not extracted by CV. No model was trained. No architectural period
or fidelity result is asserted.

The question for this study: **can a deliberately simplified painting retain
what makes this ordinary corner building particular?** This artifact supplies
something to critique; it does not establish an answer or generalization.

## Review: choose, then carry on

The review is now an artwork-first, viewport-sized session rather than a long
form. Desktop shows both paintings; phones have a horizontally swipeable,
scroll-snapped card rail. **Swiping only browses; it never records a judgment.**
Two explicit taps complete a review: first which painting to keep, then which
better retains the building's character. There are no inferred/default fidelity
answers. Both/neither, similar/unsure, pass, optional notes, full-size inspection
and editing earlier choices remain available.

Keyboard: `1`/`2` choose A/B in either step; `T`/`N` mean both/neither in taste;
`S`/`U` mean similar/unsure in fidelity. Hold Space for the original photograph;
arrows browse without voting. Shortcuts are suppressed in note inputs and dialogs.
Phone buttons stay in reach, artwork fits short viewports, and reduced-motion
preferences are respected. The previous giant introductory block and export-first
workflow are gone. Details, program downloads and optional backups live behind `?`.

### Automatic saving

Completed choices go to the same private server automatically. The existing
per-event browser keys remain as an offline outbox; old browser-only choices are
backfilled against their original pool metadata without changing IDs or fields.
A second device on this personal server restores progress from server history.
The provided 22-choice original export can be imported idempotently:

```sh
node experiments/paint-brussels/pool/import-reviews.mjs path/to/preferences.jsonl
```

The real ledger is ignored by Git at `local/paint-brussels/reviews/<pool-ID>/`.
One private JSON receipt per event stores the unchanged vote, server receipt time
and canonical SHA-256. These are validated append-only events, not generated
labels or model scores. Edits create new events; repeated/conflicting answers are
retained for later interpretation, not silently adjudicated.

The server checks every source/program/render/revision binding, writes and fsyncs
an exclusive temporary file, publishes it with an exclusive hard link, then
fsyncs the directory before acknowledging. Retrying the same ID/content is safe;
reusing an ID with different content returns a conflict without overwriting.
Payloads are bounded to 16 KiB, each pool to 5,000 events / 16 MiB, and queued
storage operations to 32. Reads reject corrupt/non-regular/symlinked files rather
than resetting the ledger. Temporary files are not exposed as completed receipts.

The UI says **Saved to server only after a matching receipt**, queues interrupted
delivery with backoff, renews expired sessions, and retries exact event IDs after
lost responses. If browser backup is refused, it warns to keep the tab open until
server acknowledgment. Malformed or conflicting saved entries are preserved and
quarantined. Optional JSONL/recovery downloads remain escape hatches, not the
normal workflow. This is an outbox for an already-loaded page, not a service-worker
promise of cold-start offline access. Drafts before the second tap are not complete
judgments and have not yet been sent.

`GET /api/review/session` bootstraps the same-origin session; protected
`GET /api/review/events?pool=<ID>` restores receipts and `POST /api/review/events`
accepts a single bounded JSON vote. Host validation, exact Origin checks,
Fetch-Metadata checks, non-simple JSON/token headers, no CORS, no-store responses
and a per-process CSRF token fence cross-site pages and DNS-rebinding bootstrap.
**This token is CSRF protection, not an account login.** The service is single-owner
and relies on its loopback/private Tailscale network: other authorized network
peers are trusted. Do not publicly expose it or combine different reviewers as
one person. Two devices do not constitute independent human reviewers. No choices
are automatically forwarded to model APIs, and no training starts from a vote.

Backend tests exercise atomic/idempotent delivery, concurrent edits, quotas,
corrupt/symlinked files, origin/host/token/body rejection and restart persistence.
Sync tests cover lost acknowledgment, offline retry, old-pool backfill, restored
server history, refused browser writes and conflicts. Real-browser checks use an
**isolated temporary ledger**, never the human store; their saved events are
explicitly synthetic. A fresh independent read-only review found no important
issues in the new saving code.

## Current round: colour-led economy on eight more buildings

[Open round three](http://127.0.0.1:8765/taste.html?pool=pool-1794410963145-26abf5be).
Your first transfer review reached the backend as ten append-only events covering
eight comparisons. Using the latest answer per pair, the existing brief won four,
four were ties, and the extra-guided brief won none. In the town-hall pair, taste
favoured the existing brief while fidelity favoured the guided image: accuracy
and artistic preference should still remain separate. This small sample does not
prove a general effect, but gives no reason to intensify the same prescriptions.

Round three retains the unchanged luminous-print baseline and compares it against
a colour-led, more economical print direction: larger warm/cool relationships,
expressive material and selective structural accents, rather than more hatching
or brick counts everywhere. This is a new exploratory art-direction comparison,
not evidence that the owner has endorsed that alternative or that a policy learned.

The eight newly selected source posts cover Congres station, Lambin's house,
the Ropsy Chaudron market, Saint Job's church, Hotel Haerens, VUB student housing,
the former Banque Lambert headquarters, and Institut Anneessens-Funck. They were
selected for contrast before generation, excluding every previously painted post.
Two candidates per source give **16 paintings and eight counterbalanced pairs**;
each has one own-render revision opportunity, bounded to 32 painting-model calls.
All attempts and any runtime failures remain in the immutable pool history.
Fifteen final images are successful visual-feedback revisions. One school-facade
candidate exceeded the call budget on its initial attempt and reached a valid
image through text-based code repair instead; that difference is retained in
provenance, not hidden or scored as bad art. All 16 active images were replay-checked.

`pool/round-three-plan.json` pins photographs, conditions, the prior feedback
snapshot SHA, eight distinct human pairs and ten source events. The exact snapshot
is preserved privately under `local/paint-brussels/preferences/`; historical edits
are not counted as independent votes. Preparation accepts the selected plan:

```sh
python3 experiments/paint-brussels/prepare-transfer.py --plan experiments/paint-brussels/pool/round-three-plan.json
node experiments/paint-brussels/pool/generate.mjs --plan experiments/paint-brussels/pool/round-three-plan.json
```

These commands do not overwrite an earlier pool or train a model. Older round
links, judgments and backend receipts remain available; automatic saving is the
same workflow in all rounds. Source-post/image-byte disjointness and the unchanged
baseline are checked in the offline unit suite.

## Earlier transfer: preference guidance on eight new subjects

The owner's public Tumblr feed indexes **182 photo posts with 182 distinct full-image
URLs**. All four metadata pages are cached privately in
`local/paint-brussels/archive/`; this does not mean all 182 full photographs were
downloaded. Eight new source photographs were selected for architectural contrast
before any candidate generation: a glasshouse, balconies/ornament, a brick facade
with neighbours, a tower/corner town hall, a house with trees, a curved ceramic bay,
a glazed high-rise and a dense material screen. All eight exclude the four previously
painted source posts. They are new to this experiment, not verified absent from the
foundation model's pretraining, and not a random sample of the portfolio.

Open <http://127.0.0.1:8765/taste.html?pool=pool-1794404292208-9057af08>:
**16 paintings, eight same-source pairs**, with condition positions counterbalanced
four/four. Each source gets one fresh program using the existing luminous-print
brief and one using that same brief plus provisional guidance from the first
22 human judgments. Both retain the earlier colour-immersion guidance; the new arm
adds coherent linework, selective material/joinery detail, neighbouring geometry
and specific vegetation. The hypothesis is not that more marks are always better.
No winner/condition labels are shown in the review surface. Conditions remain
inspectable in the local provenance; this is not a formal blinded clinical trial.

Both arms use the same model, instrument, code limits and one own-render revision
opportunity. The run used **32 model requests**, with no automatic replacements or
hand-edited painting programs. Fourteen final images are successful visual-feedback
revisions. For the museum material-screen pair, both revised programs exceeded the
12,000-call budget: both successful initial images are retained instead. These are
execution failures, not bad-art labels. All successful attempts were replay-checked;
the two conditions use the same active revision stage within each source pair.

This is **prompt conditioning, not training**. One stochastic candidate per arm per
subject and eight manually selected subjects cannot establish a general effect.
The next evidence is the owner's blind relative judgments, including neither and
unsure; no beauty score, reward model or policy update is inferred automatically.
Original 22 human records remain privately preserved under
`local/paint-brussels/preferences/pool-1794398580935-6b370c8d/`, with their exact
SHA-256 in `pool/transfer-plan.json`. Synthetic browser-test exports are separate.

```sh
python3 experiments/paint-brussels/prepare-transfer.py
# Calls the configured subscription model: 16 candidates × 2 attempts = 32 requests.
node experiments/paint-brussels/pool/generate.mjs --plan experiments/paint-brussels/pool/transfer-plan.json
```

A fresh run gets a new pool ID; completed pools are not overwritten. The plan is
data-only and bounded to 18 candidates / 36 requests. `pool/task-plan.mjs` validates
source identity, pinned bytes, approved source hosts and task counts. Finite-domain
tests cover supported subject/brief cardinalities and counterbalancing. Pairing
version 2 balances positions by source; absent/version 1 preserves every original
A/B binding. Explicit `/pool/<ID>.json`, `/pool-data/<ID>/…` and `?pool=<ID>` links
keep earlier rounds available when the current pointer changes. Existing human
records were revalidated unchanged after this addition. An independent read-only
review found no important issues in the transfer changes.

## First model-authored painting pool

Open <http://127.0.0.1:8765/taste.html?pool=pool-1794398580935-6b370c8d> on the same preview server. The first
private pool contains **18 distinct programs and images: six per photograph**.
These are complete model-authored `paint(p)` programs, not seeds or palettes of
the earlier hand-authored facade schema. Their visual languages still have a
strong family resemblance; this is an exploratory pool, not established taste
coverage or a held-out evaluation.

The generator made 36 bounded subscription-model requests, one initial attempt
and one revision opportunity per candidate. **Five candidates actually received
their previous render as visual feedback.** Container startup failures prevented
that for the others, whose second responses received text/infrastructure feedback.
A separate recovery run rerendered unchanged programs without additional model
requests. Original failures, prompts, responses, programs and revisions remain
intact; infrastructure failures are not aesthetic judgments.

The recovered first pool is `pool-1794398580935-6b370c8d`, derived from
`pool-1794397205953-0d9f9576`. Its 36 program attempts were each replayed twice;
all 18 active candidates have distinct program and render fingerprints. Saved
artifacts live under ignored `local/paint-brussels/pools/`, not in Git.

### Compare and preserve your judgments

The first pool interleaves 45 distinct **same-photograph** pairs; the transfer
round has eight paired comparisons. Candidate names and
briefs are hidden. Taste (which would you keep?) and architectural fidelity are
separate explicit choices, with no default answers. You can choose neither,
abstain on fidelity, skip, leave a detail note, or stop at any point. Current
images must finish loading before a vote is enabled. Full-size inspection and
plain-text program downloads are available; candidate JavaScript is never
executed in the preview.

Each decision remains an immutable event under its own random ID, bound to the
exact pool, photograph, program, render and revision hashes. It is now delivered
automatically to the private server, with an append-only browser backup and retry
queue. Edits retain history. If both network and browser backup fail, keep the tab
open until the server acknowledges or use the optional backup download. Once the
saving indicator confirms delivery, no manual export is needed to change devices.
No choice automatically starts training.

### Execution boundary and checks

`pool/model-client.mjs` uses a configured vision-capable Pi subscription through
its installed SDK, in fresh contexts without tools. It refuses API-billed
connections. Only the painting brief, relevant photograph, and that candidate's
own feedback are sent; generation does not inherit an agent's filesystem tools.

Generated JavaScript runs only in rootless Podman: no network, read-only root
and host mounts, no proxy forwarding, bounded scratch tmpfs, dropped capabilities,
and no host credentials or reference pixels mounted. A task-owned delegated
systemd user scope avoids privileged transient-scope creation. Effective limits
are checked inside: 1.5 GiB memory, two CPUs and 256 processes. The driver enforces
a 35-second deadline and 64 KiB code budget. PNG output is bounded stdout data,
not a writable host directory; the host never opens renderer-created files,
symlinks or FIFOs. API-call, opaque-image and output-size checks are eligibility
gates, **not beauty scores**. Arbitrary JS can bypass API conventions; this is
not yet an adversarial RL reward environment or proof against dependency exploits.

Independent read-only review found writable-output disk exhaustion and FIFO-open
risks. Both were removed by switching to bounded stdout and read-only input
mounts. Renderer, browser and kernel dependencies remain part of the trust boundary.

```sh
npm test --prefix experiments/paint-brussels
npm run check:pool-sandbox --prefix experiments/paint-brussels
npm run check:pool-replay --prefix experiments/paint-brussels
npm run check:pool-ui --prefix experiments/paint-brussels
```

Unit tests run offline without model calls and are included in the project gate.
The sandbox check uses real containers and tests replay, active resource limits,
call/code budgets and deadline cleanup. Replay checks saved image/program/source
hashes against the current hardened transport using the saved paint API. Historical
container-runner snapshots remain preserved; transport changes do not silently
change the painting instrument. Browser checks cover actual images, separate
judgments, keyboard/touch interaction, automatic receipts, new-device resume,
concurrent edits, offline reload/retry, slow images, corrupt storage, quota refusal,
zoom and short-phone layout. Browser-generated test events are explicitly
synthetic and **must not be treated as human preference data**.

This runtime currently depends on Linux cgroup v2, a working systemd user manager,
Podman, the locally cached renderer image pinned in `pool/render-program.mjs`,
Playwright dependencies and cached high-resolution references pinned by
`pool/plan.json`. It is a working local prototype, not a portable image-builder
or training service. Serving the existing pool needs no model credentials.

The model-calling entry point is `node experiments/paint-brussels/pool/generate.mjs`.
For the default first-pool plan, `--limit 1` makes a two-request warm-up; `--resume <pool-ID> --limit 18` continues
completed-candidate checkpoints, bounded to 36 total requests. For another plan,
pass the same `--plan` when resuming; its candidate count and two-attempt budget
are derived from that validated plan. Completed pools
are immutable. Mid-candidate crash recovery is not automatic: inspect retained
records rather than blindly resume. `pool/recover-renders.mjs <completed-pool-ID>`
creates a separate derived pool from unchanged programs, with no model calls.
None of these commands trains a policy or assigns an automatic quality score.

## Open the original studio

From the repository root:

```sh
python3 experiments/paint-brussels/prepare.py
node experiments/paint-brussels/serve.mjs
```

Open <http://127.0.0.1:8765/>. No npm install is needed to view the study.
`PORT` changes the port; `HOST` changes the bind address (loopback by default).
The server exposes only allowlisted study/pool assets and the bounded review API,
not the rest of the repository. Binding to another interface makes photographs,
paintings and this personal review service reachable there; keep it private.

Compare photograph and painting, reveal the three passes, change palette or
seed, save the PNG, or download the executable scene module. A URL records
palette, pass and seed. Named marks mean one polygon wash or drawn line, not
individual bristle contacts. The JavaScript module still needs the companion
renderer; it is not a standalone painting file.

## Four visual directions

Open <http://127.0.0.1:8765/directions.html> for a contact sheet of the **same
building geometry** rendered four ways:

1. **The graphic city** — flat color planes, sharp silhouettes, no texture.
2. **Built in paint** — opaque directional marks and broken color.
3. **Measured light** — architectural linework, hatching, selective color.
4. **City in fragments** — an invented print/collage treatment with cut edges,
   missing ink, halftone and registration shifts.

These use authored Canvas 2D mark-making, not the p5.brush watercolor engine,
physical paint simulation, or an image model. Both palette and rendering change:
this is an art-direction comparison, not a controlled medium-only experiment.
Click an image to inspect it beside the original; save individual PNGs or the
whole contact sheet. Seed changes affect textured treatments; the flat graphic
version deliberately has no random variation. The original watercolor page and
its outputs remain available.

## Fifth study — An architectural print (03 + 04 → 05)

The gallery features a hybrid of **Measured light** and **City in fragments**.
After feedback that the first hybrid lacked the color immersion of 1 and 4,
the main study now uses a saturated ochre sky, vermilion brick, cool blue-green
shadow and lit cream bands. Precise lines remain over the printed color planes.
Texture and registration shifts apply to color, not to architectural geometry.
This is an authored recipe, not a blend of finished images or a learned style.

The first, quieter hybrid remains under **The quieter version — kept for
comparison**. It is rendered from its original palette and ink allocations with
the active seed; at seed 29 it reproduces the previous PNG byte-for-byte in the
tested browser. Its sky is still unprinted. In code, use
`renderTreatment(canvas, 'hybrid', {seed: 29, colour: 'restrained'})`; the default
`colour: 'full'` renders the richer revision. Both versions have PNG downloads.

Open <http://127.0.0.1:8765/directions.html#hybrid-feature>. The original four stay
below it, with their algorithms unchanged. Download the hybrid separately, or
save the new **3 / 5 / 4 comparison**; the original four-panel contact sheet remains
available as a separate export.

## First transfer batch — one painter, three new subjects

Open <http://127.0.0.1:8765/batch.html>. The industrial Ackermans frontage,
Louis Mettewielaan apartment building and Veeweide projecting bays all use the
same saturated hybrid instrument. Each photograph has a JSON interpretation
rather than its own drawing program: 17–19 elements compile to 53–63 marks.
No per-building branch or palette was added to the painter.

```sh
python3 experiments/paint-brussels/prepare-batch.py
npm run validate:batch --prefix experiments/paint-brussels
npm run render:batch --prefix experiments/paint-brussels
```

`batch-catalog.json` pins the three source URLs, SHA-256 values and filenames.
Photographs and batch renders remain in `local/paint-brussels/batch/`, ignored by
Git. `prepare-batch.py` preserves an existing reference whose bytes differ.
The preview serves only catalog-approved scene/photo paths; only the batch page
permits same-origin JSON reads through CSP. No external requests run in the page.

`scenes/*.json` are **agent-authored from visual inspection**, not outputs of an
unattended extractor. The pilot is deliberately small and selected for contrast;
it is not a held-out quality evaluation. The visible trees, curved bays and arches
expose limitations: foliage is schematic, curves are flattened, and some openings
are simplified. Per-scene omission notes are displayed beside each painting.
Foreground scene masses mask earlier architectural lines, including overlapping
silhouettes; they do not reconstruct hidden architecture.

### The next image-to-scene handoff

`scene-request.txt` specifies a constrained model task: polygons, facade grids
and lines in 500×500 source coordinates, semantic paint roles, explicit omissions,
no scripts or renderer changes. `scene-format.mjs` validates types, bounds, simple
polygons, convex facade quads, ordered window intervals and resource limits:
32,768 UTF-8 bytes, 80 elements and 1,200 compiled marks. Scene IDs must match an
approved catalog source before candidates can be used by the batch page/CLI.

A model can write a **new candidate file** and receive deterministic feedback:

```sh
node experiments/paint-brussels/batch-cli.mjs validate /path/to/candidate.json
```

This command is read-only. Invalid geometry is rejected before painting. The
instrument accepts compiled scenes only in the full-color hybrid treatment.
Catalogs and contact sheets support 1–24 pilot subjects without clipping exports;
this is not yet a city-scale scheduler. The exported collection contains paintings,
not the original photographs.

**Status:** this constrained image-to-scene handoff remains unconnected. The
new code-painting pilot above deliberately takes a different route: complete
model-authored programs rather than schema edits. No model API calls, paid
compute, uploads or training were launched for this original hand-authored batch.
Its separate independent review has not been run.

## Make a decision, not a benchmark score

Look for the turning corner, cream bands, window rhythm and central pilaster.
Where does simplification help? Where does it erase character? Is the invented
palette interesting, or just decorative? Compare the last pass with the middle
one: extra detail is not automatically an improvement.

The same geometry drives the watercolor palettes, the four starting points and
the hybrid.
That explores visual languages, not whether a learned painter can interpret a
second building. First identify treatments worth pursuing; then try different
buildings and preserve rejected outputs as well as favorites before considering
preference training or RL.

## Files and verification

- `scene.mjs`: source provenance, palettes, perspective helpers, named decisions.
- `studio.mjs`: local p5.brush painting passes and PNG capture.
- `directions.html`, `directions.css`, `hybrid.css`, `directions.mjs`: featured
  hybrid, original four-up comparison, full-size inspection, reference, seed
  controls and separate original/hybrid contact-sheet exports.
- `treatments.mjs`: five Canvas 2D mark-making systems over the same scene.
  `hybridPlate` explicitly allocates printed color without changing line geometry.
- `treatments.test.mjs`: palette coverage, seed validation and deterministic randomness.
- `directions-render.mjs`: actual browser pixels, replay after changing seeds,
  PNG exports, both contact sheets, saturated sky in the richer study, retained
  restrained rendering and its unprinted sky, dialog controls and mobile fitting.
- `serve.mjs`: allowlisted preview server; no rendering service or arbitrary-code API.
- `prepare.py`, `prepare-batch.py`: byte-verified reference acquisition into ignored `local/`.
- `batch.html`, `batch.css`, `batch.mjs`: source/painting collection and export.
- `batch-catalog.json`, `scenes/*.json`: approved sources and data-only interpretations.
- `scene-format.mjs`, `batch-cli.mjs`: bounded validation, compilation and candidate checks.
- `scene-format.test.mjs`: malformed-input tests, 100 generated facade-grid cases,
  opening-count/bounds/non-mutation checks and all supported export layouts.
- `batch-render.mjs`: browser evidence, pinned references, replay, exports, mobile,
  missing-image fallback, invalid-scene refusal and foreground-occlusion tests.
- `sheet-layout.mjs`, `test_prepare.py`, `scene-request.txt`: export layout,
  offline cache-safety tests and the next model handoff.
- `vendor/`: unmodified MIT-licensed p5.brush 3.0.0 standalone renderer,
  with upstream commit, SHA-256 and license. No CDN requests at runtime.
- `scene.test.mjs`: geometry, options, pass ordering, vendor integrity and server tests.
- `render.mjs`: real Chromium rendering, same-seed repaint equality, palette/pass
  controls, reference loading, PNG export and mobile overflow checks.

```sh
npm ci --prefix experiments/paint-brussels --ignore-scripts
npm test --prefix experiments/paint-brussels
# Once, if Chromium is not already installed:
(cd experiments/paint-brussels && npx playwright install chromium)
npm run render --prefix experiments/paint-brussels
```

`CHROMIUM_PATH` can select an existing Chromium binary. Render evidence goes to
`local/paint-brussels/`: `painting.png`, `masses.png`, `rhythm.png`, `dusk.png`,
`replay.png`, desktop/mobile studio screenshots, and `render-checks.json`.
The direction renders live separately under `local/paint-brussels/directions/`:
`graphic.png`, `opaque.png`, `drawing.png`, `print.png`, `hybrid.png`,
`hybrid-restrained.png`,
`contact-sheet.png` (the original four), `hybrid-comparison.png` (3 / 5 / 4),
desktop/mobile screenshots and `render-checks.json`. To check only the new gallery,
run `npm run render:directions --prefix experiments/paint-brussels`.

Seed equality is checked within one browser/renderer environment; cross-GPU or
cross-version pixel equality is not promised. The render check opens and closes
its own temporary loopback server and browser. The baseline uses software WebGL;
the direction and batch galleries need only Canvas 2D. Batch evidence lives in
`local/paint-brussels/batch/renders/`: one PNG per scene, `contact-sheet.png`,
desktop/mobile screenshots and `render-checks.json`.

## Local Qwen + deterministic structure/operator branch

This is a **controlled colour/material search**, not yet open-ended painting-program
invention or six convincing physical media. It keeps the free-program pilot intact.
The operator library supplies six procedural material approximations; local Qwen
proposes their bounded RGB matrices, offsets, ink palettes, contour and texture
settings as JSON. A trusted compiler owns geometry and mark-making. Generated
operator JSON is never executed as host-side code.

```text
Existing model-authored interpretation → capture rich ordered paths once → cache
Source photograph → deterministic 16-colour median-cut palette → local Qwen context
Local Qwen → six declarative operators → three fixed control settings each
Cached structure × operator × controls → isolated deterministic renderer
Three photograph shortlists → consider a model comparison only after human choice
```

`pool/structure-plan.json` freezes three original baseline programs selected before
operator generation: Mettewie, the former Solvay HQ, and Congres station. Captures
have 2,015 / 1,478 / 3,174 instrument calls, including non-geometric state/random
calls. They retain curves, individual openings, clipping and layer order; they are
**cached model interpretations, not verified CV geometry or semantic building
models**. Exact identity replay reproduces all three original PNGs. This prevents
new coordinate hallucinations between operator variants, not mistakes in the
original interpretation. Fixed paths also do not guarantee perceptual legibility:
colour compression can hide architectural detail.

The corrected sweep is `pool-1794416963314-842d8080` (`source-alpha-preserved-v1`):
54 parameter attempts, **51 usable images**, three blank-output failures (the most
aggressive silkscreen setting), no exact duplicate variants. All 51 usable images
matched a second render and the separate final replay. Six accepted operators took
eight local generation requests, including two overlong-description repairs. Warm
requests took 3.08–5.22 seconds end-to-end; server-reported decoding was about
86–106 tokens/second on these compact outputs, not a benchmark of long programs.
A separate connectivity smoke test and read-only code review are not included in
those eight operator requests. No new photograph/geometry calls went to a remote
model. No training or automatic forwarding of human judgments occurred.

An earlier, inactive sweep (`pool-1794414739602-54d11baf`) is retained unchanged.
An audit found source RGBA alpha was being dropped during colour conversion; the
corrected compiler preserves transparent fills and translucent source ink, with a
regression test. Do not merge the two sweeps as independent human comparisons.
A local read-only model review was attempted but was truncated and produced clear
false positives; it is limited evidence, not an independent approval. Invariant,
pixel-replay, sandbox and real-browser checks are the primary verification.

### Run and review

These commands require the private source pools and the existing pinned renderer
container/dependencies. They do not download models or install executable packages.
The local endpoint is `http://127.0.0.1:8000/v1/chat/completions`, using
`Qwen3.6-35B-A3B-MTP`. Its availability was verified by actual inference.

```sh
npm run freeze:structure --prefix experiments/paint-brussels
npm run generate:operators --prefix experiments/paint-brussels
npm run render:structure --prefix experiments/paint-brussels
# Use the pool ID printed by the render command:
npm run check:structure-ui --prefix experiments/paint-brussels -- <pool-ID>
npm run check:pool-replay --prefix experiments/paint-brussels -- <pool-ID>
```

The default private cache is `local/paint-brussels/structure-search/`. Existing
captures and accepted operators are verified/reused, not overwritten. For a new
source plan use a **fresh** `PAINT_STRUCTURE_CACHE` consistently for all three
preparation/generation/render commands, and pass the plan path to
`pool/freeze-structure.mjs`. Generation is sequential, bounded to twelve local
requests and three attempts per family. Reservations retain interrupted requests
rather than silently spending them again. The sweep creates a new immutable pool;
it deliberately does **not** activate `pools/current.json` before UI verification.
Raw local responses, failed attempts, operators, controls and compiled programs
remain available for audit. Source scene JSON and program downloads are byte-pinned;
replay supplies the exact scene dependency, not merely the painter entry point.

`explore.html?pool=<pool-ID>` presents six approaches per photograph, with variant
arrows/touch swipes, full-size inspection, up to two explicit keepers, neither/pass,
notes, and automatic server receipt. That is three source shortlists rather than
hundreds of forced pairs. Changing a selected card's variation clears that pick;
it never silently votes for the new image. Keyboard 1–6 selects an already viewed
approach; an unseen approach first scrolls into view without selecting it.

Shortlists use separate **v2** events: all available exact candidate references,
explicit selections, decision and cumulative exposure for that source. Exposure
means a decoded variant was at least half-visible in the gallery viewport or was
opened in the inspector; it is not gaze tracking. Below-fold decoding alone does
not count. Saved exposure is inherited when editing, while every changed judgment
is appended. Unviewed alternatives must not be treated as rejected. Neither/pass
never invent architectural-fidelity labels. Original v1 taste/fidelity event bytes,
keys and receipts remain unchanged. The same private trusted-network, single-owner
backend/outbox handles retries and cross-device restoration; this is not public
multi-user authentication.

`structure.test.mjs` checks all six families across five bounded control settings,
non-mutation and coordinate/order invariants, alpha preservation, malformed input,
legacy canonical bytes, exact shortlist binding and durable offline recovery.
`pool/explore-browser.mjs` uses an **isolated temporary ledger**, not owner data,
and covers desktop/short-phone layout, actual touch swipes, below-fold exposure,
explicit voting, cross-device/concurrent edits, offline reload, quota/corruption,
and slow-image gating. Its exported events under
`local/paint-brussels/structure-search/browser-checks/` are synthetic, never training
feedback. The normal project gate is `bash scripts/validate-prototypes.sh`.

## Persistent artist personas and proposed style evolution

The owner described the operator batch as not great, and reported that his wife,
who paints, found it nice but lacking **painting character**. That is not treated
as a request for more grain. Three fictional artist voices now have persistent
notebooks: `colourist`, `material-painter`, and `architectural-observer`.

Each separates its stable voice from versioned working rules, one stated
experiment, evidence, reusable program code, failed attempts and explicit style
decisions. This is context/file memory, **not trained weights or real people**.
A proposed style is not an adopted style. New hypotheses append versions and
preserve their parent fingerprint; they cannot silently change the artist's
charter. Successful procedures can be reused instead of reinvented each prompt.
Failed procedures and their per-source errors are remembered too. Writes are
non-overwriting and serialized per artist. A `retain` decision additionally
requires explicit owner approval; shortlist selections alone never promote it.

The first persona trial used three structural inputs and two seeds per voice,
with at most two local program requests per persona (six total). All first
programs failed interface checks. Revised programs produced 16 replayable images
from 18 intended cases; the material painter exceeded the drawing-call budget on
both Congres seeds. Two procedures worked across all three sources. The inactive
pool `pool-1794420952760-e677c138` retains their 12 new images plus six unchanged
earlier keepers; the third persona's partial results/failures remain in its
notebook and private run cache. An earlier, abandoned two-program trial is also
retained and is not counted as persona evolution.

**Artistic success is not claimed.** Visual inspection still found the outputs
too illustrative and insufficiently distinct. The active review pointer was NOT
switched to this trial. Persona names and storage alone did not supply the missing
painting character. At that point concrete visual references were suggested. The owner instead
explicitly asked for organic development without supplying references; the
subsequent photographic studio below follows that direction. No persona style
has been retained, no owner feedback on this trial was fabricated, and no training
or automatic background evolution was started.

The model now receives one generic instrument: normal drawing operations plus
`p.entries`, `p.state`, `p.shape`, `p.clipped`, and `p.rgba`. This removes ambiguous
legacy CSS/RGBA arrays and manual SVG parsing. Its generated code is syntax-parsed
without running it on the host, then executed/replayed only in the existing
isolated renderer. Inputs are shared cached interpretations, not guaranteed
unchanged output geometry. Medium/role wording remains a hypothesis, not proof.

```sh
# Initial persona proposals + explicit keeper snapshot (does not activate a pool):
node experiments/paint-brussels/pool/program-search.mjs init personas
node experiments/paint-brussels/pool/program-search.mjs preview 0
# Only when a bounded repair/critique is needed and saved feedback exists:
node experiments/paint-brussels/pool/program-search.mjs preview 1
node experiments/paint-brussels/pool/program-search.mjs seal

# Inspect a notebook, including failures:
node experiments/paint-brussels/pool/persona-style.mjs show colourist
# Propose a specific change after actual owner feedback (not automatic adoption):
node experiments/paint-brussels/pool/persona-style.mjs propose colourist \
  --owner-comment 'Explicit owner feedback goes here' \
  --hypothesis 'One visual experiment to test' --rule 'A revised working rule'
# --pool <reviewed-persona-pool-ID> instead uses byte-verified real receipts,
# latest distinct sources, actual exposure, and the exact persona/style proposal.
# Old references and unviewed alternatives are not rejection evidence.
```

`persona-style.mjs decide <persona> --decision retain --owner-approved ...` is
reserved for an actual explicit owner instruction; do not infer that authorization
from local files, a model's claims, or a shortlist. Owner-comment input is an
explicit local operator assertion, not service-verified feedback. Raw receipts
remain private. Distilled, explicitly requested feedback may inform local persona
proposals; no cloud forwarding is added. Notebooks live under ignored
`local/paint-brussels/personas/`; run evidence under `program-search/`. Stage labels
distinguish code repair from a new artistic style version. The lifecycle tests use
synthetic data in temporary directories, never the owner ledger.

## Organic development without reference homework

The owner explicitly chose **“you can just develop them organically.”** Personas
now work through observation, painting, actual visual self-critique and a specific
next experiment, rather than requiring outside paintings or treating every change
as an owner-approved favourite.

The major methodological change is **fresh photographic interpretation**. The
existing subscription-backed vision painter (`openai-codex` / `gpt-6.1-sol` in this
run) sees the photo and a byte-pinned earlier working painting, writes an independent
program, then sees its actual render and revises. It is not restricted to repainting
the cached vector mark graph. Earlier images may depict another building; they
are explicitly marked as style memory, not geometry to copy. This changes both
model and representation from the local text-only coding path, so it is exploration,
**not a fair model benchmark**. Raw owner receipts/notes are not forwarded.

Two bounded rounds completed, six vision requests each (three voices × initial
painting + visual revision), on one familiar photograph. Working styles v1 and v2
are linked to the same stable artist charters. The second experiment used closer
composition, broader masses, less mechanically complete geometry and more selective
edges. All twelve initial/revised paintings rendered and replayed successfully.
The three voices still share considerable visual vocabulary and often read as
faceted illustration; these are developing studies, not proof of three mature
painters or physical pigment simulation.

- Round v1: `pool-1794422704890-3ac184b0`.
- Round v2: `pool-1794423105027-fecf5253`.
- Browseable history: `pool-1794423447220-17048279`, six images, three named cards,
  arrows/touch swipes between v1/v2, visible notebook hypotheses, optional keepers.
- A working-example checkpoint is selected by **assistant visual inspection**,
  explicitly `ownerApproved:false`. It never writes the owner's retained-style
  pointer. Older styles can be retained with an explicit `--style-version` decision.
- No infinite generation daemon was started. The twelve-request development burst
  has finished; later experiments must build on saved visual observations instead
  of resetting the persona's initial rules.

```sh
# Agent supplies its next observations/rules after looking at actual results:
node experiments/paint-brussels/pool/organic-personas.mjs init 0 <experiments.json>
# Use the private cache path printed by init:
node experiments/paint-brussels/pool/generate.mjs \
  --plan <cache>/plan.json --history <cache>/history.json \
  --brief experiments/paint-brussels/pool/persona-painting-brief.txt \
  --revision-goal experiments/paint-brussels/pool/persona-revision-goal.txt \
  --activate false
node experiments/paint-brussels/pool/organic-personas.mjs record <completed-pool-ID>
node experiments/paint-brussels/pool/organic-personas.mjs working <completed-pool-ID>
```

`generate.mjs` preserves legacy defaults, but the organic controller explicitly
uses `--activate false`: completion never implies an approved direction. Brief,
revision-goal and history fingerprints bind resume. The source/earlier-work image
bytes are checked; all successful programs replay in the same isolated renderer.
Photographic shortlist candidates use `free-program-v1` and do not falsely declare
a frozen-scene dependency. Their exact program/image/source bytes still bind v2
feedback. No phantom geometry download is exposed for a photo-only pool. New photo-persona outbox entries use `brussels-persona-photo-v2:` so already-open older clients ignore unsupported future pools; newer clients still restore legacy keys without changing their canonical event bytes.

`organic-gallery.mjs` copies immutable snapshots into the version-history viewer.
`organic-browser.mjs` verifies named voices, notebook hypotheses, both working
versions, browse/zoom without voting, explicit version selection, cross-device
restoration, append-only edits, offline reload/retry and actual phone touch swipes.
It also verifies no vote can automatically mutate persona memory or retain a style.
All browser writes go to an isolated temporary ledger; files under
`local/paint-brussels/organic-personas/browser-checks/` are synthetic, never owner
feedback or training data. The actual source pools, earlier failed trials and
owner judgments remain unchanged.

## Image-edit complement pilot

The owner asked to test image editing for missing material character and depth.
The predeclared comparison uses the same three transfer subjects and keeps the
selected edge-led code paintings unchanged:

1. **Code only:** original JS program and exact source render.
2. **Code → Qwen:** finish that composition with the original photo available as
   a second reference for light/material/architectural grounding.
3. **Photo → Qwen:** paint directly from the original photograph.

The two edited routes share the material/light brief, paired per-subject seed,
768px output size, model revision and eight-step Lightning LoRA. They differ in
inputs and composition opportunities, so this is a practical pipeline comparison,
not a controlled causal benchmark. NF4 quantization and eight-step distillation
are quality limitations. More surface variation does not establish better painting
or faithful shadows; the original remains a valid choice.

`image-edit-colab.py` runs on a fresh owner-approved Colab L4 (six final edits,
45-minute original-session watchdog, existing units only, no credit purchases).
Only three photographs, three code rasters and the experiment code/metadata are
uploaded. No Drive mount, private review notes, model training or style adoption.
The worker pins model/LoRA/dependencies, records hardware and scheduler config,
checks input/output hashes and writes a success sentinel only after all six edits.
The host independently downloads/verifies results before assembly and stops the VM.

**Observed limitation:** the corrected run still shows excessive all-over stippling/grain and, in places, changed lighting. These are not claimed improvements or a validated default finish. The low-bit, eight-step setup and prompt remain possible contributors; this pilot cannot establish that image editing in general is unsuitable.

**Required conformance:** Qwen-Image-Edit-2511 needs actual `zero_cond_t` support.
Diffusers0.36.0 silently ignored this model setting. That initial execution was
invalidated and its outputs preserved separately, not counted as aesthetic evidence.
The corrected worker pins0.37.0 and refuses inference unless the transformer's
implemented flag is true; an offline regression tests the guard.

`pool/image-edit-gallery.mjs` preserves the three original programs/pixels and
assembles six **raster derivatives** with separate recipe hashes and input pins.
Raster candidates have no fabricated program/operator hash. `/recipe.json` is a
pinned download; `/program.js` does not exist for them. Canonical old review bytes
and keys remain unchanged; recipe-based events use `brussels-image-edit-v2` so
already-open older clients cannot consume unsupported future records. The normal
private backend receives confirmed choices, with isolated TEMP-only browser tests.

`pool/replay.mjs` distinguishes **three actual JS replays** from **six cached-raster,
recipe and input-integrity checks**. It never invokes image inference or claims
that JavaScript replays the finished rasters. Editing a source program would require
a new separately labelled image-model finish. No model-output determinism across
hardware is promised.

**Local safety incident:** the AMD8060S Vulkan device was detected and the pinned
native runtime started, but its first smoke run triggered global OOM alongside the
resident35B language model despite a systemd memory scope and GPU budget. No image
was produced. The affected user manager, desktop shell and embedding service were
restored with owner approval. Local GPU retries are quarantined: the script now
requires explicit exclusive-local confirmation and at least32GiB available; even
that is not a guarantee that Vulkan allocations are safely contained. Do not unload
other users' models, retry alongside the same memory load, or treat this as evidence
that AMD is unsupported. The approved remote run leaves local inference alone.

## Focused material-painter iteration

The six-subject owner review selected only material-painter v2 on five subjects;
Haerens received neither, with no reason supplied. The next authorized experiment
focuses on that artist, rather than discarding the other notebooks or automatically
retaining a style. Agent inspection identified fine parallel stroke veils across
Haerens' facade; **this is a hypothesis to investigate, not the owner's explanation**.

`pool/material-focus-plan.json` predeclares Haerens and two previously selected
subjects (Lambin and VUB), plus two execution treatments: **form-led loaded paint**
and **lost-and-found edges**. Both belong to **one proposed material-painter v3
policy and the same persistent charter**. They are not new personas or two claimed
successive improvements. Six paintings × initial/visual revision = **12 maximum
native vision requests**. Raw human notes are not forwarded to the painter.

```sh
node experiments/paint-brussels/pool/material-focus.mjs prepare
# Use the printed cache path with generate.mjs, as for the larger sample;
# pass --activate false, the frozen plan/history/brief/revision-goal files.
node experiments/paint-brussels/pool/organic-personas.mjs record <generated-pool-ID>
node experiments/paint-brussels/pool/material-focus.mjs assemble <generated-pool-ID>
node experiments/paint-brussels/pool/material-focus-browser.mjs <comparison-ID>
node experiments/paint-brussels/pool/replay.mjs <comparison-ID>
```

Assembly adds **three byte-identical earlier-v2 references**, including the unselected
Haerens, beside the six new paintings. All nine programs/pixels retain verified
origin links; references do not imply owner endorsement. Generation and assembly
do not activate a gallery. Existing receipts, earlier datasets, working checkpoints,
retained pointers and the other two personas are preserved. Only material-painter's
proposal advances to v3; neither a trial nor a shortlist automatically retains it.

Treatment IDs are distinct from artist identity. The plan requires distinct displayed
treatments and identical proposal/version/charter for repeated artist IDs; candidate
treatment metadata must match its displayed style ID. The existing canonical event
format is unchanged. Completion labels distinguish the treatments rather than
reporting the same artist/version twice. The browser check uses an isolated TEMP
ledger (synthetic, never owner or training data), tests both new treatments and an
earlier reference, browsing without votes, offline recovery, append-only edits,
phone layout, unchanged origins and no automatic pointer adoption.

### Frozen-v3 transfer to three additional subjects

After the owner selected form-led on all three focused subjects (co-selecting the
old Lambin v2 and VUB edge-led alternatives), the next authorized round tests
**Congres station, Saint Job's church and Ropsy Chaudron market**. These are new to
the v3 treatments, not globally unseen photographs: all had earlier v2 trials.
`pool/material-transfer-plan.json` fixes the subjects and visual-memory choices
before generation.

```sh
node experiments/paint-brussels/pool/material-transfer.mjs
# Generate from the printed frozen cache, --activate false, as above.
# Then record, assemble, run material-focus-browser.mjs and replay.mjs.
```

The same proposed v3 rules, charter, treatment directions and version hashes are
held fixed. Each treatment carries one verified, actually selected example across
all new targets: Haerens form-led, and VUB edge-led. Co-selection on VUB does not
rank edge-led over form-led. The painter is explicitly told these examples show
DIFFERENT buildings: retain painting decisions, not geometry or literal palette.
No raw human notes are forwarded. No global proposal, working or retained pointer
is changed, and no new style version or weight training is created.

There are six new paintings / maximum12 native vision requests, plus three
byte-identical v2 references. `baselinePoolId` identifies the older six-subject v2
portfolio separately from `parentPoolId`, which links to the immediately preceding
three-subject v3 comparison. Thus the useful Lambin-v2 and VUB-edge alternatives
remain accessible unchanged, rather than being overwritten by this transfer.
Source selection rejects reused IDs, posts and photo bytes from the preceding v3
comparison. The private cache pins selected-memory origins/receipt hashes, source
bytes, direction text and every artist pointer for verification.

## Larger six-building persona sample

On the owner's request for a bigger sample, `persona-sample-plan.json` preselects
six additional subjects relative to the one-photo studio: Lambin's house, Congres
station, Saint Job's church, Hotel Haerens, Ropsy Chaudron market and VUB student
housing. Each gets all three personas: **18 final paintings**, with an initial
program and one visual revision per painting (maximum **36** existing-subscription
vision requests). These are not claimed globally unseen or statistically held out;
Congres appeared in earlier structural prototypes. This specifically tests the
current working-v2 voices on additional subjects.

`persona-sample.mjs` verifies source bytes, disjointness from the current studio,
unique posts/photos, persona proposal hashes and working-example pixels. It freezes
the same three style policies and image memories for every target. It does not
promote a style version or replace a working checkpoint. The model is explicitly
told to inherit painting decisions, not the earlier building's geometry, yellow
facade or literal palette. Raw owner feedback is snapshotted privately, not included
in model prompts. All code/render revisions and failures remain auditable.

```sh
node experiments/paint-brussels/pool/persona-sample.mjs
# Use the printed cache path:
node experiments/paint-brussels/pool/generate.mjs \
  --plan <cache>/plan.json --history <cache>/history.json \
  --brief <cache>/painting-brief.txt --revision-goal <cache>/revision-goal.txt \
  --activate false
node experiments/paint-brussels/pool/organic-personas.mjs record <completed-pool-ID>
node experiments/paint-brussels/pool/persona-sample-browser.mjs <completed-pool-ID>
```

The viewer now has **Next/Back browsing without voting**. Draft picks/notes survive
moving between subjects in that tab; they reach the backend only on explicit
confirmation, neither or pass. A swipe on a single-version card cannot silently
clear a pick. The fixed-v2 sample uses one image per artist/subject; the previous
v1/v2 studio remains unchanged and accessible through history.

`persona-sample.test.mjs` checks ordered/disjoint source selection, duplicate/missing
refusal and the 18-candidate/36-request ceiling. `persona-sample-browser.mjs` checks
all six subjects, three named artists per source, explicit source-bound saving,
new-device resume, offline reload/retry, append-only edits, completion, all six
short-phone layouts and no style-memory changes. Its ledger is TEMP-only and its
exports under `sample-browser-checks/` are synthetic, never human/training data.

## Source and rights

Photograph: [Buildings of Brussels — Democratiestraat 29](https://www.tumblr.com/buildingsofbrussels/162278233614/democratiestraat-29-veeweide-aurora-district).
The user identifies this as their photographic project; no public reuse license
was verified. Reference bytes and generated images remain in ignored `local/`.
Revisit source and derivative redistribution rights before publication. This
study does not publicly publish the corpus. The model-authored pilot sends
reference photographs and feedback renders to the configured vision provider;
browser preference choices are automatically delivered to this private server,
not directly to model APIs. The repository has no blanket
license for new code or artworks; the vendor's MIT license applies to its files.

## Actual painting-medium loop

`medium/run.mjs` compares genuine **p5.brush ink-and-wash** against the actual
**claude-paint oil simulator**, from the same Ackermans photograph. Each has three
additive stages; after each accepted render the vision agent sees its actual
canvas and the original photograph before continuing. This is not Qwen image
editing, a Canvas-2D imitation of oils, reinforcement learning or a claim that
texture alone improves painting.

The budget is six subscription requests plus at most two failed-chunk repairs.
Rendering is offline and CPU-only, bounded to 1.5 GiB per render. No local GPU
inference or Colab job starts. Each fresh immutable pool preserves the stages,
commands, observations, failures and pinned instruments. Completion does not
automatically replace the current gallery or retain a persona/style.

The existing shortlist viewer provides arrows through the three stages, final
stage by default, plain-text JavaScript/Lua downloads and automatic private
review receipts. `medium/browser-check.mjs <pool-ID>` uses a temporary synthetic
ledger; `pool/replay.mjs <pool-ID>` actually rerenders both media. See
[`medium/PROVENANCE.md`](medium/PROVENANCE.md) for exact pins, build details,
execution boundaries and the exploratory comparison's limitations.

### One harness for verifiable painter loops

Each earlier pipeline re-implemented its own setup and acceptance inline. `medium/loop.mjs`
makes the repeatable part explicit: **set up one run, accept only verified attempts,
re-verify it later without spending a call.** The model and the renderer are injected,
so the entire loop is exercised offline by the test suite.

A loop directory is self-contained and hash-pinned: the photograph, the painter
toolchain (`brush.js`/`brush-container.mjs` for ink, `easel` for oils), the prompt
guide, the brief, the stage directives and the request budget. Verification then
checks, from bytes alone:

- the photograph, guide and toolchain match their pins, and nothing unpinned sits alongside them;
- every attempt's prompt is the exact prompt the recorded loop state produces, so prompt drift is detectable;
- the program is the additive cumulative program and starts with the previous stage's bytes, so a "no clearing" rule is enforced rather than requested;
- the render is a real 600×600 PNG whose decoded pixels are non-flat (exact mean absolute luminance deviation, no saturation on real paintings), the recorded contrast and changed-pixel figures match, and every stage after the first changes at least `minChangedFraction` of the canvas;
- the visual-feedback chain (`previousRenderSha256`) is intact, rejected attempts keep their error but no painting, and the request budget was not exceeded.

```sh
# Offline first: see every loop and its measured outcome, then print the prompts a preset would send.
node experiments/paint-brussels/medium/loop.mjs --list
node experiments/paint-brussels/medium/loop.mjs --plan   ink-wash --stages 2
# The presets carry the prompt corrections that real runs forced, so no text is copied by hand.
node experiments/paint-brussels/medium/loop.mjs --setup  ink-wash --photo photo.jpg
# Only these two spend subscription calls.
node experiments/paint-brussels/medium/loop.mjs --run    ink-wash --photo photo.jpg
node experiments/paint-brussels/medium/loop.mjs --resume local/paint-brussels/loops/<loop-ID>
# Re-check a finished or paused loop with no model calls at all.
node experiments/paint-brussels/medium/loop.mjs --verify local/paint-brussels/loops/<loop-ID>
```

Until 2026-11-14 the medium guide was **never in the prompt**: the builders read `loop.guide`
from a manifest that only stored its hash, and `Array.join` turned the missing value into an
empty string, so every painter worked without API documentation and verification confirmed the
resulting prompt faithfully. Prompt template v6 now refuses to build without guide text; the
prompts of the runs before it are still reproducible so their verification stays honest. After
the fix, one two-stage run per medium covers 81.2% (ink) and 93.5% (oils) of the sheet, where
the earlier ink runs stalled at 33–35% and oils never produced an accepted stage.

`medium/prompts.mjs` owns the proven brief, medium guides and stage directives, and `loopSpec()`
builds a spec from them; `medium/run.mjs` imports the same text, so a prompt fix reaches both and
cannot drift. Prompt *shapes* are versioned in `medium/prompt-templates.mjs`, so a later change
cannot quietly orphan the prompts stored in earlier loops: verification rebuilds the prompt from
the shape each loop recorded. The oils preset also requires the easel engine guide, and the task
is placed before that 61 KB reference — putting it after cost two attempts, answered in
JavaScript and then in LÖVE Lua. Each correction below is now asserted by a test, because each one cost a real attempt.

A spec file is still accepted, and the closed schema rejects anything that could hide unverified work:

```json
{"subject":{"id":"ackermans"},
 "medium":"ink-wash",
 "stages":3,
 "brief":"Paint the actual Ets. Ackermans warehouse in the supplied photograph, not an invented Brussels facade.",
 "guide":"The medium is standalone p5.brush 3.0.0. Global b is the engine. Return ONLY JSON {observation,plan,code}.",
 "directives":["Broad masses and structural silhouette.","Distinctive facade rhythm and depth.","Only the corrections that matter; leave secondary areas unresolved."],
 "minChangedFraction":0.01,
 "requestsBudget":4,
 "painter":{"id":"quiet-ink","voice":"Selective architectural ink with breathing paper."}}
```

A loop is resumable: accepted paint is re-read from disk and paid stages are never
repeated. Two stages have been driven end to end through the real subscription
model (3 requests: one rejected attempt on an invalid call, one accepted repair),
then re-verified offline. The report also records **coverage** — how much of the
sheet carries paint — and that measurement earned its place: three runs confined
their whole composition to the upper-left 60% of both axes, the replay of the
painter's own stage showed it multiplying every coordinate by 0.6, and correcting
that one ambiguous sentence in the brief moved coverage from ~34% to 83.5% on the
next run. The loop can therefore diagnose a painter from its own artifacts, not
just accept or reject it. A stage that renders blank or barely moves the canvas is rejected and
repaired once inside the budget, then the loop stops rather than accumulating
"finished" stages that never painted.

Measured against the two real three-stage medium chains on disk, consecutive
stages changed 7.1%, 16.9%, 30.0% and 58.1% of the canvas, so the default 1% floor
catches a stalled painter without rejecting a genuine late-stage accent; those
same paintings measure contrast 31–39 against a floor of 1. A real sandboxed
render of a previously accepted chunk was replayed through this harness and
re-verified offline. Eleven offline tests cover acceptance, tampering, stall,
blank canvases, repair, resume, budget, prompt determinism and the CLI. This is plumbing for
iteration, **not** a new painting, a quality claim or evidence that iteration
converges on better pictures.

### Material apprenticeship, not a larger batch

`medium/oil-study.mjs <original-medium-pool-ID>` adds a bounded material trial
before repainting the same façade. A bristle-count-only test did not support the
simple more-bristles remedy. A six-recipe actual oil sheet lets the painter inspect
fluid/lean/stiff paint, softer filberts, a knife and loaded paint, then choose how
to use them. Visible observations and choices persist alongside all three stages.

`medium/compare-study.mjs <study-pool-ID>` preserves the earlier final byte-for-byte
and creates a two-final comparison using the paired review page. Painting preference
and building identity are answered separately and saved automatically. The sheet,
notebook and all new stages remain inspectable through its details link. This is
a practical whole-method comparison, **not** an isolated causal experiment or an
announced aesthetic improvement. Material changes can still lose architecture.
The full pins, protocol and falsification conditions are in `medium/PROVENANCE.md`.

### Local correction with a pixel-containment gate

`medium/local-repair.mjs <material-pool-ID>` addresses the remaining rounded-looking
entrance without repainting the building. The agent sees actual full images and
entrance crops, then issues bounded typed physical brush strokes. A trusted
compiler clips them into a fourth Lua chunk after the byte-identical original
program. This run used one subscription call and14 strokes:3,274 pixels changed,
none outside the declared64×68px entrance envelope. No image-model finish or crop
compositing is used. This is a local repair demonstration, not a style preference
or a general claim of reliable self-correction.

The paired review can toggle full paintings/entrance close-ups without recording
votes or losing an unfinished answer. Commands, original/new Lua, pixel evidence
and crop derivations are preserved. `medium/repair-browser-check.mjs <pool-ID>`
checks the real workflow against a temporary synthetic ledger; `pool/replay.mjs`
rerenders and independently verifies containment. Details: `medium/PROVENANCE.md`.

### One voice, three compositions

`medium/triptych.mjs` develops an ink-and-wash approach through Ackermans and
Mettewie, reflects on both actual paintings, freezes its notebook, then interprets
a third photograph withheld from that development. The first trio is **Near
Enough to Enter**: nine cumulative painting stages and ten subscription calls,
not three style presets or newly trained weights. The pale treatment and the
intended sense of inhabitation remain artistic questions, not declared successes.

`triptych.html?pool=<ID>` shows the three finals together. Optional original/study
browsing does not vote. Eight explicit answers separate keepers, building identity,
coherence and whether the series is worth showing. Owner/second-reader forms and
receipts stay separate; labels are self-declared, not accounts or proof of two
independent humans. Automatic backend saving and offline retries remain standard.
No choice grants publication permission or starts training.

`pool/replay.mjs` verifies the freeze boundary, actual model image contexts and all
nine program renders; `medium/triptych-browser-check.mjs <ID>` exercises the real
UI and separate-reader/offline flows against a temporary synthetic ledger. Exact
protocol and limitations: `medium/PROVENANCE.md`.

## Twenty-photo gentle-architecture pilot

`medium/pilot.mjs` reuses **this site's existing paired review**, not a new gallery.
The frozen plan selects 20 distinct buildings: 12 previously painted development
subjects and eight evaluation buildings not previously painted in the inspected
workshop records. This is building-level withholding, not a random benchmark or
a claim that the foundation model has never seen them.

Each photograph gets two treatments within the gentler F direction: **quiet
masses** and **selective detail**. Both must retain the particular architecture;
the F image supplies handling, not its geometry or palette. Each treatment gets
an initial painting and one actual-render visual revision or execution repair:
40 intended final candidates, 20 pairs, at most 80 subscription-backed requests,
two jobs at a time. Rendering stays CPU-only, offline and resource-contained.
Failed revisions remain recorded; a failed revision does not discard a usable
initial painting. Completion is not an assertion of artistic quality.

```sh
# Uses the pinned local workshop JPEGs and owner archive; no photo downloads.
# BRUSSELS_PHOTO_ARCHIVE can override the archive media/posts directory.
node experiments/paint-brussels/medium/pilot.mjs prepare
# Set the existing subscription model environment as for other medium studies.
# Optional final argument 2 smoke-tests the first pair; omit it to finish/resume.
node experiments/paint-brussels/medium/pilot.mjs run <printed-pool-ID> 2
node experiments/paint-brussels/medium/pilot.mjs run <printed-pool-ID>
# Open /taste.html?pool=<printed-pool-ID> on the existing private server.
# After human review, export into a NEW directory, never over an earlier export:
node experiments/paint-brussels/medium/pilot.mjs export <printed-pool-ID> <new-directory>
```

Preparation freezes the plan, photographs, F reference, instrument and brief.
Resume verifies those bytes and the model identity; interrupted reserved requests
are not silently billed again. A run never replaces `pools/current.json`, earlier
paintings or human receipts. Evaluation originals are corresponding owner-export
JPEGs matched to catalog posts, **not claimed byte-identical to Tumblr JPEGs**.

Use the normal two answers: **which painting you prefer**, then **which better
retains the building's character**. Add a note for the most important concrete
failure: changed silhouette/openings, lost ornament, harsh glazing, noisy masonry,
or something else you actually see. Both/neither, similar/unsure and pass remain
valid; there is no need to manufacture a winner. Saving, original-photo inspection,
earlier-choice edits and cross-device recovery use the existing review workflow.

Exports preserve append-only human decisions separately from model self-critique,
both revisions and execution failures. `development.jsonl` contains only reviewed
development buildings; `evaluation.jsonl` marks every row `trainingEligible:false`.
No notes or evaluation judgments feed generation, no weights are trained and no
publication is triggered. Review the transfer results before deciding whether
to expand to 100–200 photographs or invest in model training.

`pilot.test.mjs` exercises split validation, bounded/resumable generation, failed
revision retention, existing review receipts, independent taste/fidelity answers,
append-only edits, export separation and refusal of changed policy/source bytes.

First completed pilot: `pool-1794512591613-92038c9f` — 40 usable paintings and
20 reviewable pairs from 80 requests. Eight attempts failed: four initial failures
were repaired, and four failed revisions retained their usable initial paintings.
[Review on the existing private site](http://100.116.127.30:48747/taste.html?pool=pool-1794512591613-92038c9f).
All 20 pairs loaded in the short-phone browser check. Synthetic test votes used an
isolated temporary ledger; no owner feedback or current-round pointer was changed.
The pilot also exposed a paired-medium backup scanner mismatch; its version-1
choices now restore without being quarantined, alongside existing version-2 picks.

### Editorial choice before finishing

`medium/editorial.mjs <triptych-pool-ID>` revisits the known Mettewie photograph,
not a new held-out subject. The painter makes three independent composition/value
studies, inspects their actual renders, critiques every alternative, selects one,
and develops it twice. This run used three subscription calls (four was the cap).
The earlier triptych final is copied unchanged into a separate paired comparison;
the triptych itself is not replaced or silently edited.

The paired page's details show all three studies and the painter's visible reasons
for choosing/rejecting them. Preference and building identity stay separate, with
automatic receipts and offline retries. The painter's selection is not owner
approval or proof that more pigment makes better art. This comparison uses the
ordinary personal paired-review flow, not the triptych's two-reader form.

`pool/replay.mjs` verifies the parent, actual image contexts, comparative selection,
three studies, intermediate development, final program and instrument probe.
`medium/editorial-browser-check.mjs <pool-ID>` checks the real UI against a temporary
synthetic ledger. Unrelated pilot work in the shared tree is left untouched.

#### Contrasting-subject revisit

The owner's first editorial review preferred the new Mettewie painting for both
preference and building identity. That is one judgment on one building—not global
style approval or evidence for a particular cause of improvement.

The same routine can now select any bounded source ID from the original triptych:

```sh
node experiments/paint-brussels/medium/editorial.mjs <triptych-pool-ID> s-152390667214
```

This Euroclear revisit uses the same three-study / visual-selection / two-development
sequence and retains the old final unchanged. Its source role is explicitly
`known-subject-revisit`, preserving the earlier role as `priorRole`; the original
triptych's withholding does not make a second painting of that photo held-out.
No human judgments or raw notes enter the painter's prompts.

#### The editorial set, viewed together

After completing the same three-study process on Ackermans, the three editorial
finals can be assembled without new inference:

```sh
node experiments/paint-brussels/medium/editorial-series.mjs \
  <original-triptych-ID> <Ackermans-editorial-ID> <Mettewie-editorial-ID> <Euroclear-editorial-ID>
```

The triptych viewer presents these as an **Editorial set**, with their selected
study, intermediate development and final available through the arrows. Programs
and pixels are copied unchanged, with exact links to each source run. This is a
collection of three known-subject revisits—not a new frozen/held-out trial. The
original triptych stays available through its own link.

Series judgments are new, explicit v3 reviews; the existing individual Mettewie
preference is not converted into a keeper or coherence answer. Owner/second-reader
forms remain separate self-labels, not authenticated accounts or proof of two
independent people. Backend receipts and offline recovery remain automatic.

#### Collection-level diagnosis before another repaint

`medium/collection-critique.mjs <editorial-series-pool-ID>` makes one notebook-only
subscription call with all three actual final paintings and all three photographs
visible together. It includes the earlier working approach as an intention, not
as evidence of success; it does not read human reviews or earlier selection
rationales. It requests a comparative assessment, one weakest piece and a bounded
revision proposal with preservation rules, costs and a visible success test.

Inputs and response are saved under ignored `local/paint-brussels/collection-critiques/`.
The report is **model self-critique, not independent human preference**. No program,
pixel, policy, review, keeper status or current-pool pointer is changed. There is
one request at most and no automatic repair/repaint. A malformed response remains
saved with a failed audit instead of being silently retried.

```sh
node experiments/paint-brussels/medium/collection-critique.mjs --verify <critique-ID>
```

Verification makes no model call: it checks the six pinned source/final images,
parent manifest, approach, prompt, response and exact report derivation.

#### A contained skyline counterproposal — not an adopted improvement

`medium/skyline-revision.mjs <editorial-series-ID> <verified-critique-ID>` tests an
additive edit to Ackermans only. The current crop deliberately omitted the tower;
restoring it is a competing composition, not a proven correction. The painter
sees the photograph, current final and two unchanged companion paintings, then
inspects the actual resulting edit in a second notebook-only call. The cap is
three calls, allowing one failed painting repair; no automatic style/keeper update.

Decoded RGBA pixels outside the top 250 rows must be exactly identical. The image
is never clipped, patched or composited to force containment. Both paintings and
all raw request/response artifacts remain available. `pool/replay.mjs` verifies
inputs, original programme prefix, unchanged companions, pixel locality and exact
rerenders. The host runs the reviewed source pixel checker, not arbitrary checker
code from an artifact directory.

The first test changed 6,118 upper-strip pixels, zero elsewhere, with two calls and
no repairs. The painter's visual self-assessment **rejected** it: more identifiable
skyline inventory did not establish convincing depth and cost the quieter crop.
The paired review exposes that opinion in Details, but does not convert it into a
human vote. The original three-piece set is unchanged and linked from the page.

#### Whole-scene reframe after a rejected contained edit

```sh
node experiments/paint-brussels/medium/editorial.mjs \
  <compiled-editorial-series-ID> ackermans <rejected-skyline-comparison-ID>
```

The optional final argument enables one bounded Ackermans reframe using the
existing three-study → visual selection → two additive development routine.
Its baseline is the current editorial final. The first call sees the actual
rejected skyline edit and both unchanged companion finals; the companions stay
visible during selection and refinement. The rejected assessment is model
opinion, never human feedback. Policy-file lookup follows the actual parent
series kind rather than inventing a new freeze.

This is a fresh composition from blank: **no pixel-containment claim** applies to
Ackermans. Its source, baseline, rejected edit/assessment and companion hashes are
replay-checked. Three calls are planned, with the existing single extra-request
allowance (four total); no training or automatic series/keeper adoption. Reviews
remain ordinary taste/fidelity pairs, isolated in `brussels-reframe-v1` so older
open editorial clients do not consume a context shape they cannot validate.

#### Returning an edited work to the provisional collection

The collection assembler accepts an editorial run whose direct parent is either
the original triptych or an earlier compiled set from that exact triptych. It
checks the actual direct-parent final and baseline bytes, not just a shared source
name. Original photograph set/order, charter, working approach and painter model
must agree; a new parent does not create a fresh held-out trial.

The latest Ackermans reframe can therefore be viewed with the existing Mettewie
and Euroclear, with **zero new painting/model calls** and byte-identical copied
stages. The generated page links to the unchanged earlier editorial set. It is a
provisional counterproposal collection, not a keeper/adoption decision, and old
votes are never transferred. Its generation count covers the three selected child
runs, not the complete cost of earlier discarded/rejected experiments.

#### Fourth subject with the current three-work voice as context

```sh
node experiments/paint-brussels/medium/editorial.mjs \
  <completed-development-pilot-ID> <development-source-ID> --voice <compiled-series-ID>
```

This reuses the editorial routine and paired review, not a new review system. The
fixed older `quiet-masses` candidate is the baseline, including its actual saved
revision; the current three-piece set supplies the working-policy file and three
unchanged visual examples. The new subject must be absent from that set and must
be a **development** subject in both source metadata and the hash-checked frozen
pilot source plan. Protected evaluation subjects are rejected before generation.
This is new to the current collection, NOT a held-out/foundation-novelty claim.

Auditions receive six images; selection and refinement receive seven, including
all three unchanged voice examples. The canonical paired-v1 format remains intact;
`brussels-voice-extension-v1` isolates browser backups from older editorial clients
that cannot validate these contexts. No old choices or training updates transfer.

Historical pilot baselines are pinned programme/image artifacts, not assumed exact
fresh regenerations. Replay checks their original bytes and records a fresh-render
hash separately; only the newly authored studies/developments/probe are counted
as exact replay checks. New generated candidates are never exempted from exact
replay. The Kapelserre baseline exhibited tiny decoded pixel drift (7–11 pixels,
maximum channel delta 3/255 in two comparisons); its saved original is unchanged.

## Private return edit: from comparisons to an actual draft

The workshop can now prepare a small read-only editorial draft using the exact
versions comparatively preferred for Mettewie, Kapelserre and Solvay. This is not
a keeper decision or publication permission, and the owner has not judged the
three together. Haerens remains outside this edit while unrated.

```sh
node experiments/paint-brussels/return-edit.mjs
node experiments/paint-brussels/return-edit.mjs --verify
```

Preparation requires current explicit single-painting choices in the real ledgers
and refuses to overwrite an existing draft. It copies native 600px PNGs and source
JPEGs unchanged—no re-render, crop or invented upscaled detail. Generated captions
are factual editorial drafts with source credits, not an invented first-person
artist statement or new architectural history.

The existing private server exposes `/return-edit.html`, `/return-edit.css` and a
native-asset download at `/return-edit.zip`. It exposes no draft audit, raw review
notes, prompts or programme files through those routes. The archive is an explicit
allowlist of image, caption, credit and README files; the private preview/audit are
not included. Nothing is sent to Instagram or the public photo site.

Output is ignored under `local/paint-brussels/return-edit/`. Verification binds
latest per-pair choices, source/programme/render hashes, every copied file and
exact ZIP members. A later change of preference makes this snapshot stale, rather
than silently rewriting it. Final collection selection, caption voice and any
publication still require the owner's editorial decision.
