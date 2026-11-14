# Buildings of Brussels — workshop

**A place to make and share work about the Brussels architecture I love: photographs,
paintings and experiments in other visual media.**

This continues [Buildings of Brussels](https://buildingsofbrussels.tumblr.com/),
the photographic project behind an Instagram account that built an audience and
has been dormant for a while. Returning to that account is a natural next step;
it does not depend on finishing a platform or settling on one new medium.

The repository is the workshop, not the public venue. It holds experiments and
tools that help make, select and prepare work to share. Photography remains a
medium in its own right, not just input for generated paintings. Painting offers
another way to express an affection for the city, not a replacement for the
original eye or a requirement for every post.

## Creative focus

- **Brussels architecture is the subject.** Ordinary corners, monumental buildings,
  materials, details and changing light all belong here.
- **The owner is the photographer and editor.** Models and painter notebooks are
  instruments for exploration, not the project's identity or final taste authority.
- **Context adds something when there is something to say.** An address, architect,
  date or observation can deepen a post; not every image needs to teach a lesson.
  Documented facts, personal observations and generated interpretations stay distinct.
- **Making and sharing are the point.** A useful experiment helps produce work worth
  showing. More candidates, model scores or procedural complexity are not ends in themselves.

## Next: a return collection

The next milestone is a small collection the owner is excited to share, not a
finished website, a trained model or a commitment to a posting schedule.

1. **Select a handful of photographs.** Revisit the existing archive and leave room
   for new photographs. Choose buildings and details because they are worth showing,
   not because they make convenient model benchmarks.
2. **Develop a few interpretations alongside them.** Keep the photographs as possible
   finished work. For paintings, explore the current feedback about missing texture,
   shadow and depth while retaining what makes each building particular. No single
   treatment has to work for the whole city.
3. **Edit for sharing.** Choose photographs, paintings or paired presentations;
   prepare crops, exports, short captions and any needed credits. Publication stays
   an explicit owner decision, separate from generating or selecting an image.
4. **Let the work suggest another medium.** The public photo site provides another
   venue alongside Instagram. A print series or zine can follow when the work suggests it.

Success here means having work the owner wants to put into the world and a workshop
that makes continuing enjoyable. There is no compulsory six-building series,
architectural syllabus or audience-growth target.

## Public photo site

Live: **[Buildings of Brussels](https://buildings-of-brussels.juanbenjumea.me)**.

[`site/`](site/README.md) is the separate Cloudflare showcase: a selected collection,
the full searchable photographic archive and a full-size viewer with original
captions. It is built from the owner's Instagram export in the `framearch`
datastore, not from the private painting/review server.

Only the generated static site is published. Source originals stay in the datastore;
stories, raw export metadata, review receipts and experimental painting pools are
not included. See the [site notes](site/README.md) for building, previewing and
deploying. The site is a venue for the work, not a replacement for the workshop.

## Painting workshop

[`experiments/paint-brussels/`](experiments/paint-brussels/README.md) contains the
painting studies, persistent painter notebooks, private comparison studio and
technical run history. These support making and editing; the review interface is
not intended to become the public-facing project.

From the repository root, open the private studio with existing prepared local assets:

```sh
node experiments/paint-brussels/serve.mjs
```

Open <http://127.0.0.1:8765/explore.html> for the active shortlist studio.
`HOST` and `PORT` configure the bind address and port. Photographs, generated pools
and review receipts live in ignored `local/`; a fresh clone does not contain them.
See the [painting workshop notes](experiments/paint-brussels/README.md) for preparation,
rendering dependencies and earlier studies. Starting the server does not generate paintings.

This is a personal service, not a public portfolio host. Keep it on loopback or a
trusted private network; its review API is not public multi-user authentication.
Original photographs, editable code renders and any image-model finishes remain
separate artifacts. A shortlist choice is not automatic style adoption, permission
to publish or a model-training instruction.

## Preserved research: Three Ages

This repository began as **Three Ages of a Brussels Building**, an evidence-led
prototype comparing documentary dates, visible facades and structural imagery.
That work remains available, but its annotation and training milestones no longer
define the purpose of the repository or gate the creative workshop. Existing paths
and data are retained; no migration or retraining is needed for this refocus.

- [`prototypes/three-ages/`](prototypes/three-ages/) — evidence explorer, source data,
  review worksheets and generators, including a 34-building Grand Place snapshot
  and six curated pilot cases
- [`ocaml/`](ocaml/) — experimental OCaml/Bonsai evidence-review slice
- [`docs/research-focus.md`](docs/research-focus.md) — preserved research questions,
  results and safeguards; not the workshop roadmap
- [`prototypes/three-ages/training/README.md`](prototypes/three-ages/training/README.md)
  — ML data and evaluation workflow
- [`docs/three-ages-annotation-spec.md`](docs/three-ages-annotation-spec.md),
  [`docs/three-ages-source-access.md`](docs/three-ages-source-access.md) and
  [`docs/prototype-review.md`](docs/prototype-review.md) — evidence contracts,
  source access and assessment
- [`scripts/monument-corpus-pipeline.sh`](scripts/monument-corpus-pipeline.sh) —
  architectural-inventory pipeline

Architectural research can supply useful context or suggest connections when it
serves the work. Classification, chronology and structural-change learning remain
separate research activities, not prerequisites for making or sharing photographs.

### Research setup and repository checks

Requirements: Python 3.10+, Node.js 22+, opam and an OCaml 5.2 toolchain.
These are the combined research-toolchain requirements, not prerequisites for
opening an already-prepared painting studio.

```bash
python3 -m pip install -r prototypes/requirements.txt
opam switch create . 5.2.1 --yes
eval "$(opam env --switch=.)"
opam install ./ocaml/three_ages.opam --deps-only --yes
npm ci --prefix ocaml
scripts/validate-prototypes.sh
scripts/validate-bonsai.sh
```

If the project-local opam switch already exists, skip `opam switch create` and
run the remaining commands.

The prototype gate regenerates structural crops and exports, validates source and review provenance, tests preservation/refusal/reset behavior in isolated copies, compiles Python, exercises the browser UI, strictly parses JSON and checks artifact permissions. The Bonsai gate builds the JavaScript bundle and tests draft contracts, review decoding, case-switch isolation and download attribution. CI runs the prototype gate with `--check-clean` on Python 3.10 and 3.13 and runs the Bonsai gate on OCaml 5.2 and Node.js 22.

The optional synthetic ML contract gate is `scripts/validate-ml.sh` in an
environment with PyTorch, NumPy and scikit-learn. It needs no corpus, model
weights or GPU and also runs in CI. See the ML workflow above for actual data
and feature-generation prerequisites.

### Run the research explorer locally

```bash
cd prototypes
python3 -m http.server 8000 --bind 127.0.0.1
```

Open <http://localhost:8000/three-ages/>.

For remote review over Tailscale, start the server on the Tailscale interface:

```bash
bash scripts/serve-tailscale.sh
```

It prints the Tailscale URLs for the explorer and review workbench. It selects an available ephemeral port by default; set `PORT=8080` or `TAILSCALE_IP=100.x.y.z` when needed. This does not configure `tailscale serve`; it binds the local server only to the selected Tailscale address.

See [`prototypes/README.md`](prototypes/README.md) for refresh, export and review commands.

### Research evidence boundary

This is a source-grounded evidence prototype, not a completed building chronology. Register years remain explicitly typed proxies until reviewed; source imagery is not itself an annotation; aligned crops are review aids rather than structural-change findings.

## Licensing

The owner's photographic archive is distinct from third-party inventory imagery.
Private experiments do not publish either collection. Check the source, credits and
any derivative-use conditions for the particular work before sharing it; do not
infer that a publicly accessible image is freely reusable.

Painting-source notes are in the [workshop README](experiments/paint-brussels/README.md#source-and-rights).
Research-source terms are recorded in
[`prototypes/three-ages/data/source-inventory.json`](prototypes/three-ages/data/source-inventory.json)
and displayed in the evidence interface. No repository-wide software, documentation
or artwork licence has been declared; one asset's terms do not apply to everything here.
