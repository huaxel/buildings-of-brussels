# Photo → painting environment pilot

This tests painting, not image editing or weight training. One familiar Ackermans
photograph is independently interpreted in two actual media. It is exploratory,
not a medium-only causal benchmark or a demonstration of mature artistic personas.

- **Ink-and-wash:** existing MIT-licensed p5.brush standalone 3.0.0 bundle,
  upstream commit `d56350a647d0b098a9e79d397447a8094f6c45a4`.
  The authoritative full pin, SHA and license are in `../vendor/PROVENANCE.txt`.
- **Oils:** MIT-licensed `aliceisjustplaying/claude-paint`, unmodified commit
  `4bbbbec35c5e26c94fa85ace3100060814ff24b1`. Source and upstream LICENSE remain
  privately cached in `local/paint-brussels/medium-runtime/claude-paint/`.
  The experimental watercolour engine is **not** used.
- **Reference:** the owner's Buildings of Brussels photograph, pinned by the
  existing `pool/plan.json`. Familiar research input, not held-out evaluation.
  No third-party painting or benchmark logs are used as training material.

## Protocol

`run.mjs` uses the existing subscription-only vision client: six planned calls,
plus at most one failed-chunk repair per medium (eight total). No API-billed
connection, local LLM, diffusion model, GPU allocation or training is started.

Each medium has three additive stages: masses, structure, selective finish.
Stage one sees the photo; stages two and three see the original photo and their
own actual canvas. Accepted commands accumulate; a failed stage never becomes
part of the next canvas. The simulator replays the cumulative log from blank to
produce the equivalent current canvas before the next observation. This is not
a continuously resident easel daemon. All prompts, responses, model observations,
plans, errors, code and rasters remain in a fresh private pool directory.

The two media have separate command interfaces and instrument guidance. The same
model and stage count do not isolate the medium from prompt/API differences.
The charters are initial art directions; persistent multi-subject style development
is not established by this one-façade test.

## Execution and reproducibility

The oil binary was built using task-local Rust **1.89.0**, `cargo build --release
--locked --offline -p easel`, one build job, upstream fixed-Lua-seed CFLAGS and
unmodified Cargo.lock. Rust 1.88 failed because upstream uses the later stable
file-lock API. Registry downloads happened before compilation; compilation ran
without network or credentials in bubblewrap, capped at 3 GiB RAM and two CPUs.
The private build/fetch logs and compiler are retained in `medium-runtime/`.

Painting execution is CPU-only: software-WebGL Chromium in the existing rootless,
networkless Podman boundary for p5.brush; a networkless bubblewrap process for Lua.
Neither renderer receives the photograph bytes, host credentials or writable host
mounts. Each render has 1.5 GiB RAM, no swap allowance, two CPUs, 256 tasks and a
120-second deadline. Generated programs execute only inside those boundaries.
PNG output is bounded stdout; no renderer-created host file is opened.
This is containment, not a claim that third-party engines cannot have bugs.

Every pool snapshots the oil executable, brush bundle, browser driver, renderer
source and upstream guide with hashes. Oil replay explicitly uses engine 9,
600px sketch mode, drain and full-palette-refusal flags; no automatic varnish,
aging, cracks or image-model finish. p5.brush uses a seeded 600px canvas.
The remaining switch defaults are those of this pinned replay engine, not a claim
that every current live-easel feature was enabled.

`pool/replay.mjs <pool-ID>` checks instrument/program/photo/raster hashes and
rerenders all six stages. Exact same-machine byte replay is checked empirically;
no cross-platform pixel identity is promised. Lua downloads remain `.lua` plain
text attachments, never fabricated JavaScript. The viewer shows three real stages
per medium and defaults to the final stage. Existing automatic review receipts
are reused; a new browser outbox namespace protects older loaded clients.
Browser tests use a temporary synthetic ledger, never the owner's reviews.

```sh
# Requires the prepared private runtime, pinned photo and subscription connection:
node experiments/paint-brussels/medium/run.mjs
# Completion never activates a pool automatically.
node experiments/paint-brussels/pool/replay.mjs <pool-ID>
node experiments/paint-brussels/medium/browser-check.mjs <pool-ID>
node experiments/paint-brussels/medium/sandbox-check.mjs local/paint-brussels/pools/<pool-ID>/instrument
```

No source publication, redistribution, commitment or deployment is performed.

Independent read-only review identified silent cleanup-error handling; the driver
now verifies scope/container termination and fails visibly if cleanup is uncertain.
Its proposed coordinate change was rejected after an actual corner-tile pixel
regression proved the existing centered-brush transform maps the full logical
canvas correctly. Both infinite-loop deadline checks pass with verified cleanup.
The six saved painting stages were all replayed again after that transport change.

## Material-informed oil study

The deeper question is whether the agent chooses paint handling from observed
behavior, rather than treating the simulator as a fixed-width drawing pen.
This stays on the same façade and does not widen the subject search.

1. A deterministic three-column test changes only bristle count (24/96/192).
   Inspection did **not** support the simple prediction that more bristles would
   remove the combed appearance. These diagnostic commands/images remain in the
   new stage pool's private `study/bristles.*` files, not discarded as failures.
2. A six-recipe handling sheet tests direct stiff flat, that same brush with
   medium0.35, that same brush with turps0.5, a softer filbert, a knife plane,
   and a loaded flat (`lay=4`). Same pigments, base paths and gallery lighting.
   Filbert changes both shape and stiffness; knife changes tool and footprint.
   This is a diagnostic recipe sheet, not a claim of perfectly isolated factors.
3. `oil-study.mjs` gives the agent the photograph **and actual rendered sheet**.
   Each response must name valid recipe IDs, describe visible behavior and say
   where to use or avoid it. Those self-reports persist in a material notebook.
   The agent then completes three additive painting stages, seeing the actual
   current canvas before stages two and three. Three planned subscription calls,
   at most one failed-stage repair; no training or local GPU work.
4. `compare-study.mjs` copies the unchanged earlier oil final and the new final
   into a separate immutable paired-review pool. Taste/painting preference and
   preservation of the building's identity are explicit separate answers. A link
   reveals the actual sheet, notebook and intermediate stages. Optional revealing
   means this is not a formal blinded study.

Both routes used the same model and three successful painting calls, but their
prompts, guidance and histories differ. This compares **whole workflows** against
one historical result, not the causal effect of calibration alone. One façade and
one stochastic painting per route cannot establish general improvement. No raw
owner ratings or notes were sent to the painter. Material observations are model
self-reports, not human endorsements or a learned reward function.

### Observable success and falsification

Execution success: selected recipe IDs bind to a pinned real sheet; the sheet
and all stage programs replay to their saved hashes; the earlier painting's code
and pixels stay byte-identical; preference and fidelity answers reach the private
backend separately, with offline retry. Those are reproducible checks, not art scores.

Artistic success remains unsettled. A preference for the old painting, neither,
or new-work taste gains with poorer identity would contradict a claim of clear
improvement. More material vocabulary or fewer visible ribs is not sufficient.
The new painting still simplifies architecture. Its final self-critique notices
that the entrance should be rectangular, but the result still has an arched-looking
entrance: a correct description does not guarantee an effective correction.
No winner is selected automatically and no persona/style is adopted.

```sh
node experiments/paint-brussels/medium/oil-study.mjs <original-medium-pool-ID>
node experiments/paint-brussels/medium/compare-study.mjs <complete-study-pool-ID>
node experiments/paint-brussels/pool/replay.mjs <study-or-comparison-pool-ID>
node experiments/paint-brussels/medium/study-browser-check.mjs <comparison-pool-ID>
```

The stage pool pins sheet PNG, executable Lua and recipe/protocol JSON. Replay
actually rerenders the sheet as well as the paintings. Lua remains a download-only
plain-text attachment. Paired events retain their existing canonical v1 shape,
but use the new `brussels-oil-study-v1` browser outbox namespace so already-loaded
earlier medium clients do not consume the new treatment/pair entries. Old event keys/bytes remain unchanged.

## Targeted entrance repair: observation → bounded action

No owner judgments had reached the material comparison when this continuation
started. Neither workflow was treated as preferred. Instead, this tests a known
mismatch: the painter's own critique described the entrance as rectangular while
the final painting retained a rounded halo.

`local-repair.mjs <material-study-or-comparison-ID>` is deliberately specific to
the pinned Ackermans reference and its existing material-informed final. The agent
sees the full photo, the unchanged actual canvas and corresponding nearest-neighbor
enlarged crops. Crops are inspection views only; no finished painting is composited,
filtered or raster-edited to force a successful result.

The model returns typed **physical brush commands**, not arbitrary new Lua. The
trusted `repair-commands.mjs` compiler emits a fourth Lua chunk after the exact
original three-stage program. It permits up to160 two-endpoint strokes, bounded
finite coordinates, known pigments, flat/filbert brushes and optional rectangular
clips inside logical `(305,640,100,106)`. It forces a common clip on every stroke.
Straight lintel/jamb strokes avoid repeating the earlier multi-corner frame path;
the retained curved paint must also be painted over. Which earlier mechanism
caused the rounded appearance remains a hypothesis, not an established diagnosis.
There is no wait, reset, free code or image model in this command interface.

The original pigments remain available; one known warm facade mix may be added.
Compilation uses the original program bytes unchanged. Each attempt is a distinct
continuation from that same immutable base, not an undo on a hidden live canvas.
The budget is two subscription calls at most; this run succeeded on the first
with14 strokes. All attempts, instructions, responses and commands are preserved.

`repair-pixels.py` rejects any pixel change outside the predeclared64×68px envelope
`[181,382,245,450)`, including alpha-only changes. This envelope includes a small
margin around the physical clip for relief/antialiasing. A no-op does not pass.
Observed result: **3,274 changed pixels; zero outside changes**. The close-up looks
more rectangular, but containment does not prove a faithful entrance, better art
or general self-correction. The frame/glazing are still simplified.

`pool/replay.mjs` checks the independent parent manifest, exact original bytes,
approved compiler/verifier hashes, commands and generated Lua. It rerenders both
canvases, recomputes the pixel comparison and independently verifies that the
inspection crops derive from the real photograph and paintings. It does not
execute an arbitrary compiler snapshot on the credential-bearing host. No
cross-machine pixel determinism is claimed.

The paired-review page has an **Inspect entrance close-ups / Show whole paintings**
control. Toggling preserves an unfinished taste/fidelity answer but records no
judgment. Optional notes and completed choices save automatically as before, under
a new `brussels-oil-repair-v1` browser namespace. Earlier loaded clients ignore
these entries; earlier event shapes, keys and receipts remain intact. Typed
commands, locality evidence and executable Lua are pinned download-only artifacts.

```sh
node experiments/paint-brussels/medium/local-repair.mjs <material-pool-ID>
node experiments/paint-brussels/pool/replay.mjs <repair-pool-ID>
node experiments/paint-brussels/medium/repair-browser-check.mjs <repair-pool-ID>
```

Verification covers schema/range/code-injection rejection, append-only compilation,
no-op and one-pixel-outside failures, hidden-alpha differences, replay, actual crop
derivations, close-up/full toggle with draft preservation, separate taste/fidelity,
offline reload/retry and fresh mobile restore in an isolated synthetic ledger.
An independent AGY review was attempted but returned an actual quota-exhausted
error; no independent review completion is claimed for this change.

## Near Enough to Enter — an authored triptych experiment

The owner authorized moving beyond doorway repairs toward one developing artistic
voice. The target is three independently composed pictures worth keeping together,
not more detailed reproductions or a larger candidate pool. This uses the existing
p5.brush ink-and-wash instrument, not the oil engine: medium is held fixed while
composition, omission, edge hierarchy and the consequences of decisions are explored.

The predeclared `triptych-plan.json` selects Ackermans and Mettewie for development,
and a contrasting Euroclear photograph for notebook-level transfer. The latter
post/image was not among earlier completed painting-pool sources when selected;
its bytes were downloaded privately from the owner's existing Tumblr archive and
SHA-pinned before generation. This is purposive selection, not a random sample.
It is not claimed absent from foundation-model training or globally unknown.

`triptych.mjs` performs exactly this bounded sequence:

1. Paint the first subject in three additive stages, seeing its actual canvas
   before each continuation. Record specific decisions, expected effects,
   observed consequences and deliberate omissions—not merely brush settings.
2. Paint the second subject from blank, carrying the first work and its notebook
   as unapproved working evidence, not geometry or a reusable facade template.
3. Inspect the two actual finals in a separate notebook-only model request.
   Extract a small working approach with visible evidence and explicit tradeoffs.
   Write its policy with exclusive creation and freeze its hash.
4. Only then send the third photograph to the painter. All three transfer stages
   receive the unchanged frozen policy and the two earlier finals. The third
   work can correct its own canvas, but cannot rewrite the global policy.

This completed with ten subscription calls: nine painting calls plus one reflection,
no failed-stage repairs (twelve was the cap). The policy froze after request7;
the withheld photograph first appeared in request8. Its working name is **Near
Enough to Enter**. No raw human votes, owner notes, training or style-adoption
pointer were inputs or outputs. These are explicit working memories, not updated
model weights or proof of a mature artistic personality. No continuous generator,
GPU inference, cloud training, publication or deployment was started.

### Verification versus artistic outcome

Every request retains its user prompt, exact image file/hash bindings and response.
The completed-pool contract rejects pre-freeze transfer leakage, incorrect own-canvas
feedback, wrong development examples, duplicate stage/result bindings or a transfer
stage without the frozen policy. Replay rechecks actual prompt/image bytes, the
reflection response, freeze record, policy file, source plan and all nine executable
programs/renders. Generation is stochastic; replay verifies programs, not repeatable
model sampling. The renderer runs offline with no photograph bytes or credentials.

The three compositions differ: a low canal frontage, a vertical building and an
upward-looking office facade. They also share a very pale treatment. The frozen
notebook itself notes that inhabited warmth is not yet convincingly established,
and warns against using pale facades/blue-green vegetation as a formula. Coherence
might still be timidity or repetition. No keepers or successful generalization are
announced; the third work is a small transfer probe, not a population estimate.

### Private two-reader review

`triptych.html` puts the three finals together, with optional source-photo and
study browsing. Browsing never votes; saving requires all three loaded final
paintings and eight explicit judgments: keep/identity for each, overall coherence
and whether the series is worth showing. Unsure and not-yet remain valid answers.
Artist notebook details and executable programs are inspectable separately.

The owner and a **second reader** use distinct self-labelled v3 review events.
Their forms restore only that reader's answers; the second-reader form is not
prefilled from the owner. These are NOT authenticated accounts or a formal blinded
study: this personal trusted-network service returns both histories, and a person
can deliberately select either label. Different labels do not prove different
humans or independent judgment. Do not aggregate them as independent reviewers
without the owner's confirmation that two people actually reviewed independently.

Canonical events bind the exact three final program/render pairs and frozen
charter/policy. They reuse the existing atomic private receipt store and offline
outbox under `brussels-triptych-v1`; older loaded clients ignore that namespace.
V1 paired and v2 shortlist event bytes/keys remain unchanged. Edits append new
events, never overwrite earlier answers. Choices start no training or publication.
Browser checks use isolated temporary ledgers and synthetic labels only.

```sh
node experiments/paint-brussels/medium/triptych.mjs
node experiments/paint-brussels/pool/replay.mjs <triptych-pool-ID>
node experiments/paint-brussels/medium/triptych-browser-check.mjs <triptych-pool-ID>
```

Success would be the readers wanting to keep/show particular works, finding a
family resemblance without a repeated template, and recognising the buildings.
Neither, unrelated/templated, or a failed third work is evidence against the
ambition—not an error to conceal by regenerating a more convenient sample.
Independent AGY code review was attempted for this change, but actually failed
with a quota-exhausted error; no completed independent review is claimed.

## Mettewie editorial counterproposal

No triptych reviews had arrived when the owner asked to continue. The pale voice
was not treated as approved or rejected. This bounded step tests **editorial
selection among actual pictures**, rather than another series or a higher-detail
rendering recipe. It revisits the same known Mettewie reference and the unmodified
earlier final; no held-out or foundation-model-novel claim applies.

A small trusted instrument probe establishes that the existing p5.brush renderer
can make substantial dark washes. Applying the same dark pigment once, twice and
three times produces visibly nonlinear results; layer count is not a monotonic
value recipe. This is material evidence, not an aesthetic target or a density score.
Its program and actual PNG are pinned alongside the experiment.

`editorial.mjs` then runs three planned model requests, with at most one additional
request for a failed phase:

1. The painter sees the source, earlier final and actual instrument probe, and
   writes three independent composition/value studies with explicit identity
   anchors and costs. Each is separately rendered from blank. All alternatives
   and any failed attempts remain preserved; duplicate programs/renders cannot
   count as three studies.
2. The painter sees the photograph and all three actual studies, records strengths
   and weaknesses for every alternative, selects one and writes an additive
   development. Darkness or detail is not an automatic selection criterion.
3. It sees the source, chosen study, actual developed canvas and earlier final,
   then makes one final additive continuation. The selected initial program and
   both later chunks remain a single editable, replayable painting program.

This run completed in three calls, with no repair requests. The painter selected
study A, the close architectural composition, despite the neighboring context it
sacrificed. It gave the widening lower glass volume more weight and connected it
to the footing. The resulting picture is less faint, but faithful architecture,
painterly character and whether it is worth keeping remain human judgments.
There is no automatic style adoption, weight training or publication permission.

The completed comparison contains two final candidates only: the byte-identical
prior work and the new counterproposal. Its auxiliary studies and comparative
rationale are inspectable directly in the details panel; downloading JSON is only
an optional escape hatch, not the review workflow. Canonical v1 taste/fidelity
answers use a new `brussels-editorial-v1` browser namespace so older loaded clients
do not consume them. The earlier triptych and its self-labelled reader histories
remain separate and unchanged. Do not combine this personal paired ledger into
two claimed independent reviewers.

Replay verifies the independent parent manifest/source/policy, actual model input
image bytes and responses, all three study programs/PNGs, the exact model selection,
intermediate canvas, compiled final chain and instrument probe. Seven images are
actually rerendered: two final comparison candidates, three studies, one intermediate
and one probe. The PNGs are not composited or modified to force a successful result.
An actual independent AGY review attempt failed because its model quota was
exhausted; no completed independent review is claimed.

```sh
node experiments/paint-brussels/medium/editorial.mjs <triptych-pool-ID>
node experiments/paint-brussels/pool/replay.mjs <editorial-pool-ID>
node experiments/paint-brussels/medium/editorial-browser-check.mjs <editorial-pool-ID>
```

A separate 20-photograph pilot was already present/running in this shared worktree.
Its source files, processes, outputs and judgments were not edited, interrupted,
used as artistic inputs, or adopted by this experiment.

### Euroclear: first contrasting-subject revisit

After the owner preferred the editorial Mettewie for both taste and architectural
identity (one real paired judgment, no note), the next authorized step applied the
same routine to the triptych's very different Euroclear photograph. No general
style was adopted and the cause of the Mettewie preference remains unknown.
The vote was not included in model inputs or converted into a training label.

`editorial.mjs <triptych-ID> [source-ID]` now selects the final/source from its
validated parent rather than hardcoding Mettewie filenames. It rejects missing,
out-of-parent, path-like or overlong identifiers before creating a run. Defaults
still select Mettewie. The selected photo is labelled a known-subject revisit;
its original role remains historical metadata, and the parent itself is unchanged.
The only prompt generalization names the actual building and removes an unsupported
blanket no-owner-reviews statement. The instrument, prior working-policy bytes,
three studies, actual visual selection, additive development and call caps remain
unchanged. This is a method transfer across known subjects, not new held-out data.

The Euroclear run completed in three calls without a repair. The painter chose
study C: a close fragment relating a projecting shoulder, one roof fold and a
supporting pier. Its critique explicitly trades away the complete three-gable
rhythm. Greater visual weight may therefore cost recognisability; neither outcome
is decided by the renderer or declared a human preference. All alternatives and
reasons remain inspectable alongside the paired before/after comparison.

Verification rerenders all seven artifacts and tests the same direct-study/rationale,
offline-save, fresh-mobile and append-only review flows on both source IDs. The
original Mettewie receipt remains unchanged. No weights, broader style policy,
other personas, parallel pilot outputs or public site are altered.

## Compiled editorial set: judge the collection, not just a pair

With no Euroclear review yet, the owner authorized completing the editorial route
on Ackermans and viewing all three revised works together. Ackermans used the same
bounded routine: three actual composition/value studies, comparative visual choice,
and two additive developments. Three calls completed without repairs; the painter
selected C. The earlier photograph/painting and all other judgments remain intact.

`editorial-series.mjs` then assembles the three independent editorial runs in the
original subject order. Assembly performs **zero model calls**. The three child
runs used nine calls in total; each remains separately recorded. It copies each
selected study, actual intermediate and final program/PNG byte-for-byte, rather
than repainting, compositing or silently replacing the first triptych.

This set deliberately has its own provenance contract. All sources are labelled
known-subject revisits, the earlier subject roles are historical metadata, and
there is no new freeze-after-request or held-out transfer claim. The earlier
shared working-policy file is copied as a working approach, not described as a
newly trained or newly frozen policy. Each stage points to its exact editorial
source pool and artifact kind; all three use matching instruments and painter
model. The assembler uses fixed validated artifact paths, not arbitrary path
fields from child metadata.

The collection reuses the triptych's v3 keep/identity/coherence/worth-showing
questions, but stores new events under `brussels-editorial-series-v1`. This keeps
already-open earlier triptych clients from consuming the new collection type.
Original v1/v2/v3 event bytes and ledgers remain unchanged. The existing Mettewie
B/B judgment is not prefilled into this new series review, and no choice adopts
a global style or grants publication permission. The two reader labels remain
voluntary labels on one private service—not accounts or a formal blind study.

Replay checks the original subject set, charter and shared working approach,
assembly plan, child metadata/models/instruments, exact stage origins, the child's
comparative selection and additive prefixes. It then rerenders all nine copied
stage programs. The real-browser test exercises both the original triptych and
new collection, including the correct policy file, absence of a fresh holdout
claim, safe downloads, all final images, explicit answers, reader separation,
offline retry, append-only edits and mobile layout in a temporary synthetic ledger.
No real series judgments are fabricated by these checks.

A stronger common value range is a visual observation, not a verdict that the
collection is worth showing. Euroclear's close crop still sacrifices its full
three-gable rhythm, and some architectural details remain simplified. Coherence,
recognisability and actual desire to keep the pictures remain unsettled until
human review. An independent AGY code review attempt returned a real quota-exhausted
error; no completed independent review is claimed for the assembly changes.

### Private HTTP saving regression

A live-origin check found an existing series-page defect: on the actual private
HTTP address, `isSecureContext` was false and calling `crypto.randomUUID()` raised
`TypeError: crypto.randomUUID is not a function`. Paired-review pages already used
`crypto.getRandomValues` and were not affected. This may have prevented series
submissions; it is not evidence that a person chose not to review.

Series review IDs now use sixteen cryptographically random bytes from
`getRandomValues`, which is available on this origin. There is no Math.random
fallback, no ID rewrite and no migration of existing events or receipts. Existing
valid IDs remain valid. Fresh series pages load the fix; already-open older code
needs a refresh before a new review session.

Regression tests disable randomUUID on loopback and verify full saving/retry for
both series types. More importantly, the same complete browser flow also ran on
the **actual non-secure private IP origin**, with the real crypto APIs and an
isolated temporary ledger: three synthetic events saved, retried and restored
correctly, with no owner-ledger writes. This verifies the fix beyond a mock or
localhost's secure-context exemption.

```sh
TRIPTYCH_TEST_HOST=100.116.127.30 \
  node experiments/paint-brussels/medium/triptych-browser-check.mjs <series-pool-ID>
```

## Joint portfolio self-critique, with paintings unchanged

After the owner asked to continue and the active editorial set still had no
series reviews, the painter inspected all six source/final images together in one
notebook-only subscription call. The same painter model was required. No human
review ledger or previous selection rationale was provided. The old working
approach was available but explicitly treated as a fallible intention, not proof
that any feature survived in the new paintings. No independent critic or human
approval is implied by a successful structured response.

The response judged the set provisionally coherent, while distinguishing shared
wash/material treatment from a more useful continuity of selective architectural
attention. It chose Ackermans as weakest: the large upper wash no longer describes
the capped glass tower and stepped office block above the low brick frontage.
Inspection of the actual reference confirms that this layered skyline exists;
whether recovering it would make a better painting remains unresolved.

The proposal preserves boat/quay overlap, four-bay frontage and horizontal spatial
layers; it suggests local recovery of the tower/office silhouette and selective
arch/pier clarification. It warns against darkening all foliage, over-inking the
tower, detailing every opening, or applying the same fix to the other two works.
Its cost is less uninterrupted quiet paper and a potentially competing focus.
These are proposed choices, not generated or tested revisions. The model's
"coherent" label creates no human coherence vote and updates no working policy.

`collection-critique.mjs` uses a closed, bounded non-executable schema and a
one-request cap, preserving raw failed output without automatic retries. All six
image bytes are checked before a provider connection is opened; only a new private
critique directory is written. The script never imports a review store or writes
a pool manifest/current pointer. The Markdown report escapes model-authored
markup. Verification checks the original manifest, ordered image bindings,
working approach, request/response and report against saved hashes without any
new inference. Offline tests cover exact subject binding, rejected code/preference
fields, markup escaping, one-call failure handling, connection failure, changed
input detection and preservation of source/current/review files. Test fixtures
are synthetic protocol data, not raster-render or human-quality evidence.

The actual six-image diagnosis and report passed hash-based verification. Six
focused offline tests and the full project gate (119 JavaScript + 11 painting
Python tests) passed. An independent read-only AGY code-review attempt returned a
quota-exhausted error; no independent review completion is claimed. Dawn link
creation was attempted through all three documented commands, which were missing
on this host; the local report remains the fallback deliverable.

## Ackermans skyline counterproposal: contained, but self-rejected

After the owner's next “go on”, the painter tested the proposed Ackermans skyline
edit against the current editorial final, not against the older original triptych.
The controller explicitly supplied the original selected study's deliberate
tradeoff: its low/wide crop excluded the capped tower. The task therefore tested
whether a competing skyline accent could earn its interruption of quiet space,
not whether restoring every photographic detail must improve the painting.

One painting call appended bounded p5.brush code to the exact accepted program;
one notebook call then saw the actual before/after, reference photograph and both
unchanged companion finals. There were two calls, no repair retries (three-call
ceiling includes one permitted failed painting repair). No human votes or notes
were supplied; the earlier joint critique remained model opinion. The new output
is not policy training, held-out transfer or approval of a changed global style.

Every decoded RGBA pixel below row 250 stayed identical. The actual edit changed
6,118 pixels within the upper strip and zero outside; this includes alpha, not
just RGB. No host-side clipping/compositing or copying back the foreground was
used. Both source programs rerender exactly in the existing isolated offline
renderer; no generated JavaScript executes on the host. Replay uses the reviewed
source pixel-checker program, checks its recorded hash, and never executes a
checker supplied by an arbitrary pool snapshot.

Despite passing containment, the painter **rejected its own result**, reporting
that the cap/glazing identifies a tower but that the office roof floats as an
outline, without convincing interlocking depth. It judged that the added inventory
costs the concentrated boat–frontage relationship. This is still a fallible model
self-assessment; the paired review leaves taste and recognisability independent,
with no prefilled vote. Its Details makes the original deliberate crop, exact
containment and self-rejection explicit. The two unchanged companion programs and
PNGs are hash-bound to their original series; the earlier three-piece series,
original triptych and all existing human receipts are preserved. A comparison
pointer is not an adoption/keeper decision.

Verification for this counterproposal passed: five focused tests, two exact medium
replays, the full project gate (124 JavaScript + 11 painting Python tests), and
actual private-HTTP browser flows for both the unchanged set and the new pair.
Browser saves/retries/mobile restoration used isolated synthetic temporary
ledgers, never owner data. An independent read-only AGY code-review attempt
returned a quota-exhausted error; no completed independent review is claimed.
Dawn link creation was attempted through all three documented commands, all
missing on this host; this local provenance file remains the fallback.

## Ackermans whole-scene reframe after the rejected skyline addition

The owner's next “go on” authorized testing a whole-scene reframe rather than
adding more isolated marks to the skyline. The existing editorial controller now
accepts a compiled-series parent with its actual working-policy hash/file and an
optional rejected-skyline comparison. It verifies that the rejected edit used the
same current Ackermans baseline, photograph, parent series and model. The actual
rejected image and self-assessment are pinned; no human review ledger is read.

The painter made three independent studies from blank. The initial six-image
context was reference photograph, current final, material capability probe,
rejected skyline edit, unchanged Mettewie and unchanged Euroclear. Selection saw
the reference and three actual study renders plus the two companions; refinement
saw the reference, selected study, actual intermediate, baseline and companions.
The older three-/four-image editorial routines remain unchanged when the optional
reframe context is absent. There is no fixed upper strip or protected foreground
for the new Ackermans: full recomposition is the point of this experiment.

Three calls completed without repairs. The painter chose C again, after rejecting
A's integrated skyline for foliage that swallowed the frontage and disproportionately
explicit tower divisions, and B's larger empty field for a still-detached tower
and diminished building. C enlarges the brick premises, four arches, entrance,
annex and cropped boat; development adds a modest ACKERMANS name plaque and limited
masonry/threshold connections. This gains specificity and material presence as a
visual intention, while still sacrificing the metropolitan skyline and breadth.
The tower was NOT secretly restored or asserted mandatory. The choice is a model's
editorial judgment, not demonstrated human preference or proof of painting character.

The comparison is the current editorial Ackermans versus this new developed C,
not versus the self-rejected skyline edit. All three alternatives and their actual
comparative rationale remain visible in Details. Mettewie, Euroclear, the earlier
series, rejected local test, original triptych and human receipts remain intact.
No new three-piece set is silently assembled or promoted. The optional context
uses `brussels-reframe-v1` for browser backups; canonical paired-v1 event bytes and
automatic backend receipts are unchanged, with no transfer of old choices.

Replay checks the rejected comparison manifest/render/self-assessment and both
companion programs/PNGs against their originals, then checks all model input
bindings and actual responses, selected study, additive developments and material
probe. No artifact-supplied host code is executed. The optional context has tests
for missing/reordered visual evidence, bad companion identities and false pixel
containment. Real private-HTTP browser tests exercise study/rationale browsing,
explicit taste/fidelity, offline retry, reframe outbox restoration, mobile layout
and append-only edits using only temporary synthetic ledgers.

The actual run used three calls with six pinned images in every phase and no
repairs. Seven exact replay checks passed (three studies, intermediate, capability
probe, unchanged baseline and developed final), along with legacy editorial replay,
old/new paired private-HTTP browser flows and the full project gate (126 JavaScript
+ 11 painting Python tests). An independent read-only AGY review attempt returned
a quota-exhausted error; no completed independent review is claimed. Dawn link
creation was attempted with all three documented commands, which remain missing
on this host; the local provenance file is the fallback.

## Reassembled provisional collection after the Ackermans reframe

The owner asked to continue. Instead of generating more isolated variants without
new human feedback, this step assembled the latest Ackermans study/developments
with the already-existing Mettewie and Euroclear. There were **zero new painting
or model calls**. Every program and image was copied byte-for-byte; all three
Mettewie stages and all three Euroclear stages remain identical to the earlier
editorial collection. The new Ackermans is conditional, not silently approved.

The original assembler only accepted children directly from the original triptych.
It now also accepts edits whose direct parent is a compiled set from that same
triptych, with original subjects/order, charter, policy and model fixed. A shared
photo name alone is insufficient: each child must bind the actual variant-2 final
of its immediate parent, with parent and copied baseline program/PNG/source/policy
bytes checked. The original and edited parent kinds remain explicit. No recursion
through arbitrary paths or execution of artifact-supplied code is introduced.

Replay applies the same direct-parent check before checking the nine copied
stages. An earlier-editorial-set link is derived from the actual compiled parent
and verified against that lineage, not chosen independently by a display label.
The old set, individual pair, rejected local edit, initial triptych and all ledgers
remain intact. The link is visible above the gallery so the two collection views
can be compared. No original/edited choice is prefilled into either reader form.

The revised portfolio still deliberately omits Ackermans's capped skyline. It now
places a closer brick/arch/entrance composition against Mettewie's yellow wall/glass
cut and Euroclear's cool roof/pier fragment. Whether those material and spatial
choices constitute a worthwhile common voice remains a human judgment. No model
coherence verdict was added in this assembly step, and no policy was retrained.
The displayed child-run generation count is not the total cost of the lineage's
additional critiques and rejected trials; this assembly itself has requestBudget=0.

The updated nine-stage collection and the unchanged earlier editorial collection
both replayed exactly. The full project gate passed (128 JavaScript + 11 painting
Python tests), including direct-parent ancestry/source/policy/model/baseline
rejection cases. The actual private-HTTP browser flow passed with the real crypto
API, safe downloads, explicit answers, isolated reader forms, offline restoration,
append-only edits and mobile layout in a temporary synthetic ledger. The earlier-set
link opens a separate tab so comparison does not discard an in-progress form.
An independent read-only AGY review attempt returned a quota-exhausted error; no
completed independent review is claimed. Dawn link creation was attempted with
all three documented commands, all missing; this file remains the local fallback.

## Fourth subject: Kapelserre beyond the three-piece collection

The owner's next “go on”, with no new collection votes, prompted a contrasting
subject rather than another Ackermans iteration. Kapelserre's curved glass roof,
ornamental crown, sloping glazing and climbing hedge differ from the three current
masonry/office subjects. The photograph already appeared in an older development
pilot: it is new to this working collection, not new to the model or a formal
held-out test. The eight protected evaluation photographs were not selected or
forwarded. Both the source role and the hash-checked frozen pilot plan authorize
this as a development subject; the older pilot itself is never modified.

The existing editorial loop compares the fixed earlier quiet-masses baseline to
one new developed selection. Its baseline actually comes from revision 1, copied
unchanged to the new pool's revision-0 artifact with the origin revision recorded.
Policy lookup is separate: it uses the actual current three-work voice pool,
whose manifest, working-policy bytes, model and all three final program/PNG hashes
are verified. The core renderer hashes agree with the older baseline renderer.
No old human reviews, notes or pilot source plan enter the model prompt.

Three calls completed without repairs. Initial composition proposals saw the
photograph, baseline, capability probe and three unchanged current paintings;
selection saw the photograph, three actual study renders and three companions;
refinement saw photograph, selected study, actual intermediate, baseline and three
companions. The source-specific initial brief forbade invented access/occupation
and forcing brick-house materials onto observed glass. The reusable option now
uses source-generic guidance for future different development buildings.

The painter selected C, a close asymmetric rising shoulder/glass slope against the
hedge, after rejecting a centered pavilion for opaque wall-like arches and a
large-sky study for compressed materials. The final is **Glass Held Against the
Hedge**. It gains a more substantial spatial interval and off-center crown as a
model intention, but still has an important failure: the upper glazing can read
as opaque wall punctured by arches. The painter's last observation acknowledges
that, then adds one structural rib rather than completing all glazing cells.
No successful style transfer, human preference or painting-character improvement
is inferred from the completed program. The original three-piece collection is
unchanged and linked from the new comparison.

### Historical baseline replay: integrity is not exact regeneration

Actual replay first failed with `Medium replay changed: s-160272064354-prior`.
The old programme and original PNG still exactly match their frozen parent
revision. Two fresh renders produced different hashes; the new developed painting
repeated twice with its exact saved hash. Decoded comparison of old saved versus
two fresh renders found only 11 and 7 changed RGBA pixels, maximum channel delta 3
out of 255. This is genuine minute pixel drift, not merely different PNG encoding,
and is not evidence that the overall baseline composition changes unpredictably.

A diagnostic removed only the custom-tip random pinhole loop from an in-memory
copy; two renders still differed. That experiment does not identify the complete
cause. No original/candidate program or PNG was altered, and the diagnostic is
explicitly not a painting candidate. Investigation artifacts are private under
`medium-runtime/kapelserre-baseline-diagnostic.json` and associated rerenders.

Rather than silently changing historical pixels or claiming exact replay, the
verification report separates historical baseline programme/PNG integrity and
its observed fresh-render hash from exact new-candidate checks. This exception is
restricted to the validated older development-pilot baseline in this voice-context
profile; it never exempts the new generated painting, other editorial routines or
arbitrary prior canvases. The three studies, intermediate, material probe and new
final each replay exactly (six checks). A baseline rendering-drift cause remains
unresolved. Details states the historical reproducibility caveat explicitly.

Verification passed six exact new study/development/probe/final checks, plus the
separately labelled historical-baseline integrity/fresh-render observation. A
legacy Ackermans editorial replay remained exact with no exemption. The full
project gate passed (131 JavaScript + 11 painting Python tests); new tests cover
frozen development-only selection, origin revision, six-/seven-image ordering,
no-held-out declaration and a replay exemption that never applies to new outputs.
Actual private-HTTP paired browser tests passed using only temporary synthetic
ledgers, including the voice-context notice, historical caveat, study/rationale
browsing, offline restoration, distinct taste/fidelity and mobile append-only edits.
An independent read-only AGY review attempt returned a quota-exhausted error; no
completed independent review is claimed. Dawn linking was attempted using all
three documented commands, all missing; this provenance file is the local fallback.

## Next development contrast: Solvaystraat 33–35

On the owner's next “go on”, the backend held one real Kapelserre choice: B for
painting preference and B for recognisability, no note. Its receipt was read
directly and preserved. This is one positive case, not a general style/keeper or
coherence decision. No raw vote or note entered the next generation request.

The same existing `editorial.mjs ... --voice ...` routine then painted the cached
Solvaystraat 33–35 development subject. The source's balconies, their cast shadow,
decorated lower wall and pollarded tree offered a different identity problem from
Kapelserre's glass slope. The source was again checked against the frozen pilot's
development split; none of the eight protected evaluation images was selected.
Baseline remained the fixed earlier quiet-masses revision 1, not a human-selected
winner. The same unchanged three-piece set supplied policy and visual context.
No new workflow, model family, review schema or painting method was introduced.
Reusable UI wording now says “additional subject” rather than assigning every
extension the same fourth-subject ordinal.

Three calls completed without repairs, with the established six-/seven-/seven-image
contexts. This time the painter selected A, not C. A devotes the sheet to the long
balcony's shadow, decorated wall and overlapping pollard; B preserves the upper
roofline but omits the distinguishing ornament, while C crowds ornament and tree
into its lower edge. Development gives the central panel a surrounding decorative
register. The last visual-inspection call explicitly stops with no further marks.
Thus a completed three-call routine does not imply three distinct final images or
compulsory further detailing. The finished working title is **Beneath the Long
Balcony**.

The result retains shadow/projection and ornament as broad relationships rather
than tracing the entire facade. Its costs remain visible: the roof and upper
balconies are omitted; fine ornament becomes a faint shield/cross-like abstraction;
the tree remains much softer than the source. None of that is asserted accurate
ornamental reconstruction or a demonstrated preference improvement. All three
actual studies and the model's comparative rationale remain available in Details.

The three studies, intermediate, probe and new final passed six exact replay
checks. The fixed historical baseline's programme/PNG integrity was checked, with
a differing fresh-render hash recorded separately, not counted as exact replay.
No historical image was changed. Actual private-HTTP browser tests used temporary
synthetic ledgers to exercise automatic receipts, offline restoration, mobile,
append-only edits and the contextual/replay caveats. The full project gate passed
(131 JavaScript + 11 painting Python tests). No new control logic required another
independent code review; prior workflow review attempts remain uncompleted after
actual quota failures. No new artist verdict is substituted for a human choice.

## Next development contrast: Hotel Haerens

The owner's next “go on” arrived before any Solvay choice had reached the backend.
That comparison remained intact. The same existing routine was then applied to
Hotel Haerens, whose rounded stone corner, curved belts, projecting glazing and
bare branches pose a different spatial problem. Source s-154176306769 was verified
against the unchanged frozen development split; protected evaluation photographs
were not selected. The fixed baseline is the older quiet-masses revision 1, not a
human-selected winner. The same three-piece voice context remains unchanged.

Three calls completed without repairs, using the established six-/seven-/seven-image
contexts. The painter chose C, titled **Under the Terrace Slab**: an asymmetric
corner/terrace/tree relationship. It rejected A's enlarged, nearly symmetrical
window stack as diagrammatic, and B's wider silhouette because empty sky outweighed
its thinly resolved building. C gives the recessed terrace a return and overhead
edge; the final call adds only a small localized interior shadow. It does not
apply global darkening or trace every window. The crop loses much of the leftward
wing, streetlamp and footing; pale stone and a light tree remain simplifications,
not accurate material reconstruction or evidence of human approval.

The three studies, intermediate, material probe and developed final passed six
exact replay checks. The historical baseline programme/PNG bytes match the fixed
parent revision; a differing fresh-render hash is recorded separately, not as exact
replay. No pixel-drift magnitude is asserted for this source. The new case uses the
same paired review, visible studies/rationale, independent taste/fidelity choices,
context link and historical-baseline notice. Browser tests ran on the actual
private HTTP origin with isolated synthetic temporary ledgers, never owner data.
No new code path or workflow was added; prior incomplete independent workflow
reviews are not represented as completed reviews of this run.

## Outcome-focused private return edit — no more generation

An explicit request to continue toward the original outcome prompted a review of
what was complete. Rendering, preserved source/canvas lineage, automatic review
receipts, a provisional model-edited collection and additional subject tests were
already working. What had not been done was an owner-evidence-led edit for sharing.
The workshop's goal is work the owner wants to show, not ever more candidates or
one model-selected style for every building.

The next single step therefore prepared a private return draft from three existing
comparative choices: Mettewie B, Kapelserre B and Solvay A. It deliberately includes
the older Solvay version the owner preferred, not the model's newer fragment.
Haerens was still unrated and was not promoted into the edit. Comparative preference
is not a keeper vote, proof of collection coherence or permission to publish;
those limits are explicit in the preview, archive README and private audit.

The draft pairs each painting with its existing source photograph and supplies
short factual captions and credits. No new AI call, re-render, crop, upscale,
policy change, vote or active-pool change occurred. Native 600px painting PNGs and
1080px source JPEGs are byte-identical copies of their originals. In particular,
the older Solvay image is the exact saved raster the owner saw, avoiding its known
fresh-render drift. The three source JPEGs were also checked: their EXIF maps are
empty. Captions do not add unverified architect/date claims or pretend to speak in
the owner's first-person artistic voice. Generated interpretations are labelled.

The download ZIP contains only named image/caption/credit/README files. Source
programme code, receipts, notes, prompts, pool metadata, the private preview and
private audit are excluded. The preview is separately served through three exact
allowlisted static routes on the existing private service; there is no new public
site build/deployment, new review form, or permission to publish. A changed later
source choice makes verification stale and requires a new editorial decision;
existing drafts are never overwritten automatically.

Seven focused tests cover exact native copies, ZIP privacy, explicit single-choice
requirements, changed source bytes, refusal to overwrite, stale preference
detection, path rejection and escaping. A real private-HTTP browser check verified
three photo/painting pairs, actual native resolutions, the downloaded archive hash,
mobile layout, no review/API requests and inaccessible private-audit routes. The
full project gate passed (138 JavaScript + 11 painting Python tests). An independent
read-only code-review attempt returned an actual quota-exhausted error and was
collected; no completed independent code review or independent artistic judgment
is claimed. The remaining outcome decision is the owner's final editorial choice
and any explicit future publication approval—not another autonomous candidate run.

The owner then explicitly chose “Use these three as the private return selection”
in the interactive approval prompt. That confirms Mettewie B, Kapelserre B and
Solvay A together for private curation only. Caption voice and publication remain
unapproved. An append-only private decision record binds the exact selected images;
the pre-approval HTML/audit were preserved in a private history directory. The
preview status was updated to reflect the decision, with its new hash recorded.
The native images and draft download archive were not changed. Decision/audit/history
routes were checked inaccessible, and the approved private preview and existing
export verification passed. No source review events were manufactured from this
separate editorial decision, and no publishing action followed.

## Painter loop harness (2026-11-13)

`medium/loop.mjs` extracted the repeatable part of every painter pipeline: pinned
setup, verified acceptance, and offline re-verification. No model call was spent
creating it. Evidence gathered, and what it does not claim:

- The PNG decoder was checked against real painter output, not only synthetic
  fixtures: an actual p5.brush stage renders as 600×600 RGBA (`colour=6`) and an
  actual claude-paint stage as 600×600 RGB (`colour=2`), both 8-bit non-interlaced.
- It was then cross-checked against an independent implementation (Pillow/NumPy)
  on all six stages of `pool-1794436998226-de99c410`. Contrast and changed-pixel
  fraction agreed to nine and ten decimals respectively, and the first pixel was
  byte-identical, for both colour formats. That cross-check is what exposed the
  first metric design: a capped distinct-colour count saturates at 4,097 on every
  real painting, so it could not discriminate; it was replaced by an exact mean
  absolute luminance deviation. Real paintings measure contrast 31–39, a flat
  canvas measures 0, and the floor is 1.
- The advance invariant was measured on the two complete real three-stage chains on
  disk (`pool-1794436998226-de99c410`): ink-and-wash stage 1→2 30.0%, 2→3 7.1%;
  oils 1→2 58.1%, 2→3 16.9%. The 1% default floor is set from that range, so it
  rejects a stalled painter while accepting a genuine late-stage accent. Those
  percentages describe pixels this harness can measure; they are not a claim about
  painting quality.
- One real end-to-end render ran through the harness: a previously accepted
  ink-and-wash stage-1 chunk (4,615 bytes, from `pool-1794436998226-de99c410`) was
  replayed as the producer's chunk and painted by the actual sandboxed renderer
  inside the loop's own pinned instrument directory. It verified, and a second
  `--verify` pass with no model call agreed (final render
  `774e94a5fa423f8ba926907ca998834392c3e7617b775d66fa06feb6159ea8d4`). This
  confirms the render and verification seam only; it is not a new painting and it
  does not re-test the subscription model SDK call, which the existing
  `medium/run.mjs` path already exercises.
- The model seam is now exercised for real. `--run` drove two ink-and-wash stages
  through `pool/model-client.mjs` (openai-codex `gpt-6.1-sol`) in
  `loops/loop-1794586667923-8586ab59`: **3 requests, 2 accepted stages, 1 rejected
  attempt**, verified afterwards by `--verify` with no model call. The rejected
  attempt failed on `ReferenceError: randomSeed is not defined`; the repair attempt
  was accepted and the second stage passed on its first try (2.25% of the canvas
  changed). The render, prompt, response and the full failure log are all preserved.
- Those real failures were worth more than the run: the harness caught **two false
  statements in the painter prompt**. `medium/run.mjs` claimed `pencil` was an
  available brush (the engine's brushes are pen, rotring, 2B, HB, 2H, cpencil,
  pastel, crayon, charcoal, spray, marker) and did not forbid bare p5 statement
  calls. Both cost real attempts, so both were corrected, and a short working
  example — verified by rendering it locally first, no model call — was added to
  the guide. Earlier pools are unaffected: replay checks the prompt bytes saved
  with each pool, not the current prompt source.
- The canvas mapping was verified by probe rather than assumed: a filled polygon
  over logical `0..1000` covers the whole 600px frame, and boxes at logical
  `0..200` and `800..1000` land at pixels `0..120` and `480..600`. The prompt's
  "logical 0..1000" claim is therefore true, and the same probe rules out a
  coordinate bug in the run above.
- That run also exposed a reporting gap rather than a defect: it painted only
  **33.2% of the sheet**, leaving bare paper elsewhere, and verification had
  nothing to say about it. `coverage` (fraction of pixels differing from the modal
  paper colour) is now recorded per stage and in the final report. It is
  deliberately **not** enforced — composition belongs to the painter and the owner,
  not to the verifier. The painting itself is pale and sits off-centre; it is
  evidence that the loop runs end to end, not a claim that it painted well.
- Because `coverage` was added after that run's first write, its attempt metrics
  were recomputed from the saved renders and its derived `report.json` regenerated;
  the painting bytes, prompts and responses were not touched.
- Reporting the measurement was **not** enough. Feeding "33.2% of the sheet carries
  paint, 66.8% is untouched paper" into stage 2 raised the painter's activity (2.25%
  → 7.91% of the canvas changed) but left coverage at 33%, because it repainted
  inside its existing area. Three consecutive runs all stopped dead on the same
  vertical edge at pixel 360–362.
- The cause was found by replaying the painter's own accepted stage and reading its
  code: it began `const S=0.6;` and multiplied every coordinate, having resolved the
  brief's "600px square painting with logical coordinates x,y=0..1000" as "convert
  to a 600 range". The renderer already maps 0..1000 onto the sheet (verified by
  probe: a `0..1000` polygon fills the frame; a box at `0..200` lands on pixels
  `0..120`), so the painter was shrinking its whole composition into the upper-left
  60% of both axes — exactly the observed edge.
- The brief now states the mapping explicitly and forbids rescaling. The change is
  visible in measurement, not testimony: the next two-stage run
  (`loops/loop-1794588850242-f3488ec7`, 3 requests) covers **83.5%** of the sheet
  after stage 1, and its second stage changes **20.9%** of the canvas. The earlier
  three runs measured 33.2%, 33.4% and 34.9%. The painting is now a full-sheet
  ink-and-wash interpretation of the warehouse rather than a fragment in one corner.
- Two limits on that number. `coverage` treats the most frequent colour as paper, so
  when a large wash becomes dominant the reference shifts and coverage can *fall*
  between stages (83.5% → 79.9% here) while the painting gains paint; it is a coarse
  indicator, not a mask. And this remains one subject and one medium: it shows the
  loop can diagnose and correct its own painter, not that the paintings are good.

Eleven offline tests cover acceptance, fifteen tampering modes, blank and stalled
canvases, repair with preserved failures, resume without repeat spending, budget
exhaustion, prompt determinism, spec rejection and the CLI.

Threat model, stated plainly: verification is **tamper-evident against drift, not
a signature**. It recomputes every hash, prompt, program and pixel statistic from
bytes, so an edited artifact, a silently deleted failed attempt (attempt numbers
must stay contiguous `1..N`), a swapped instrument file or a rewritten report is
rejected. Someone who rewrites an artifact *and* recomputes every dependent pin
consistently can still produce a directory that verifies; the report is derived
data, not an authority. Detecting that would need a separate key or an external
witness, which this harness deliberately does not claim to provide. The harness adds no
training, no image model, no network during rendering and no automatic publication.

## Prompt ownership (2026-11-13, later)

`medium/prompts.mjs` now owns the brief, the ink guide, the oil medium text and the
stage directives; `medium/run.mjs` imports them instead of holding three copies, and
`loopSpec()` builds a loop spec from them. The extraction was checked, not assumed:
each exported string was compared byte-for-byte against the literal still in
`run.mjs` before the duplicates were removed (`common` 1,571 bytes, `ink` 2,231
bytes, `oil` 811 bytes, all three stage directives), so the prompts the proven pools
used are unchanged.

The point is not tidiness: every prompt fact that cost a real attempt is now pinned by
a test. `PAINT_COMMON` must keep the explicit 0..1000 mapping and the ban on rescaling
(the `const S=0.6` bug, three runs confined to 60% of both axes), `INK_GUIDE` must keep
the `b.`-prefix rule and the real brush list (`cpencil`, not `pencil`), and the stage
directives must stay three. A future edit that drops one of these fails the suite
instead of quietly costing subscription calls.

`--list` prints every loop under the data root with its last-stage coverage and final
contrast, which is what makes iterations comparable without reopening each report;
`--plan`/`--setup`/`--run` accept a preset name as well as a spec file, so setting up a
run no longer needs text copied out of `run.mjs` by hand.

## Oils through the loop, and three defects it exposed (2026-11-13, later)

The oils medium had never been driven through the loop. Trying it found three real
defects in the harness before it found anything about painting:

1. **The pinned engine lost its executable bit.** `setupLoop` wrote every instrument
   with the default mode, so `bwrap` mounted `easel` unexecutable and every render
   died with `/easel: Permission denied`. Instruments now carry `{bytes, mode}` and
   the CLI preserves the real file mode (`easel` 0755, data files 0644); a test
   asserts both and rejects an out-of-range mode.
2. **The oils preset silently dropped the 61 KB easel engine guide** that the proven
   oil runs sent. `loopSpec` now refuses to build an oils spec without it, and the
   CLI reads the local guide by default.
3. **A long engine guide came before the instruction.** The original prompt order put
   the guide second, so a 61 KB reference preceded the brief and the painter answered
   in the wrong language twice: once in JavaScript (`ctx.fillStyle`, `ctx.beginPath`)
   and once in LÖVE Lua (`love.graphics`). The task now comes first. Rather than
   invalidate the four loops already on disk, prompt shapes are versioned in
   `medium/prompt-templates.mjs` (v1 no measurement, v2 coverage, v3 measured extent,
   v4 task-first); verification rebuilds the prompt from whichever shape the loop
   recorded, and a loop that pins a version can only match that one. All four
   completed loops verify again, and the failed ones still report "no accepted
   attempt" rather than passing.

The oils render path itself is proven without spending a call: a real accepted oil
chunk (4,367 bytes of Lua from `ackermans-oils-0`) was replayed through the loop's own
pinned `easel` binary and verified offline, reproducing the recorded painting byte for
byte (`0a73ac277d12b4e0452429f99c857978f8212b5b112b8c75a11db2f1ebbd28ba`) with contrast
30.996.

What remains open is not the harness: **six subscription requests on the oils medium
produced no accepted stage**, because the painter kept writing JavaScript or LÖVE Lua
instead of the engine's own commands. Every attempt, its prompt, response and error is
preserved under `loops/loop-17946165*/` and `loops/loop-1794616799856-a1a9dc1b`. Ink
and wash is the medium that currently works end to end; the oil prompt needs another
iteration, and each trial costs calls, so that decision belongs to the owner.

## The bug that mattered: the medium guide was never in the prompt (2026-11-14)

Every compliance failure this harness recorded had one cause, and verification could
not see it because verification rebuilt the prompt the same broken way.

`setupLoop` pins the guide by writing `guide.txt` and recording `guideSha256` in
`loop.json`. Both prompt builders passed the **manifest** object to `buildPrompt`,
which read `loop.guide` — a field the manifest does not contain. Because the parts
were joined with `Array.join`, an `undefined` entry became an empty string instead of
the text `undefined`, so the prompt silently lost its medium section and nothing
looked wrong: the prompt hash matched, the recomputation matched, and the painter was
asked to paint with p5.brush or the easel engine while being told nothing about either
API. That explains, in one stroke, the model inventing an unavailable `pencil` brush,
calling bare p5 globals, writing JavaScript for a Lua medium and reaching for
`love.graphics`: it had no API documentation in front of it at all.

Evidence, from the artifacts rather than from memory: the stored stage-1 prompt of
`loops/loop-1794588850242-f3488ec7` is 2,048 bytes and contains the brief and stage
directive with an empty gap where the guide belongs; the string `p5.brush 3.0.0`
appears zero times in every prompt written before this fix.

The fix and its guard:

- `runLoop` and `verifyLoop` read `guide.txt` and pass the text, not the hash.
- Prompt template **v6** refuses to build a prompt without guide text, so this cannot
  regress silently. `buildPrompt` throws `a prompt built without the guide is refused`
  and the suite asserts it.
- Historical loops keep verifying: v1–v5 are still in code, and matching also tries the
  guide-less shape those runs actually received, so old prompts remain reproducible
  history rather than being rewritten.

Measured effect on the same photograph and two stages each (2 requests per run):

| run | medium | coverage after stage 1 | stage 2 change | contrast |
|---|---|---|---|---|
| `loop-1794666974717-17a98312` | ink and wash | 81.2% | 10.0% | 51.4 → 52.0 |
| `loop-1794666812885-385883af` | oils | 93.5% | 77.1% | 40.7 → 35.7 |

Before the fix the ink runs sat at 33–35% coverage and the oil medium never produced
an accepted stage in six requests. Both paintings now fill the sheet and read as the
warehouse: ink shows the capped glass tower, the tree mass, four arched openings and
the canal; oils shows the tower, the heavy foliage, the brick frontage with its arches
and the quay. These are still competent-looking first attempts, not finished
paintings, and two runs per medium is not a quality study.

The general lesson is worth keeping: a verifier that recomputes a prompt from the same
inputs as the producer will happily confirm a prompt that is missing its most
important part. Template v6's hard requirement is the specific defence; a cheaper
generic one is the byte count — a 2 KB prompt for a 61 KB engine cannot be right.
