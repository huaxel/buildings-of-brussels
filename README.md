# Buildings of Brussels

**A photographic project about Brussels architecture, and a workshop for making new work from it.**

Buildings of Brussels began as a [photo archive](https://buildingsofbrussels.tumblr.com/) and Instagram project. It looks at the city through ordinary corners as much as landmarks: how a window turns, how brick catches the light, what a building still says about its old use. The [public site](https://buildings-of-brussels.juanbenjumea.me) is a place to see the work. This repository is where it is made and edited.

## Creative focus

- **Make photographic work that stands on its own.** Revisit the archive, go back to buildings when there's a reason to look again, and edit photographs into small sequences when putting them together changes how we see each frame.
- **Use painting to notice something the photograph alone didn't reveal.** A new interpretation earns its place if it changes what we notice or works as a picture in its own right. A photograph need not have a painted companion.
- **Share deliberately.** Choose the work, then prepare only the captions and credits it needs. Distinguish what was seen, what is documented, and what was made. The photographer is the editor; a model output or a comparison vote is not a decision to publish.

Success is a body of work the photographer wants to show and a practice worth continuing. A larger archive, more generated candidates, a posting schedule, and a trained model are not success criteria.

## What we're making now

The next experiment, ***The Turn***, is to sequence three existing photographs. Can the cuts feel like one turn across three different addresses, rather than three illustrations of a corner? Try it without captions before adding text or making new images.

## Repository at a glance

| Part | Role |
| --- | --- |
| [`site/`](site/README.md) | Public static photography showcase and searchable archive. Builds from the photographer's export, independently of the workshop. |
| [`experiments/paint-brussels/`](experiments/paint-brussels/README.md) | Private tools for making, revising and comparing paintings, and preparing editorial drafts. |
| `local/` | Git-ignored working data: source copies, drafts, render pools, review receipts and research caches. Not part of a fresh clone or the public deployment. |
| [`prototypes/three-ages/`](prototypes/README.md), [`ocaml/`](ocaml/README.md) | Preserved evidence and modelling research, not a dependency of the creative project or its public site. |

See [Architecture](docs/architecture.md) for data flow, publication boundaries and verification. See [Three Ages research focus](docs/research-focus.md) for the original research questions, results and limits.

### Open the private studio

With prepared local assets, run `node experiments/paint-brussels/serve.mjs` and open <http://127.0.0.1:8765/explore.html>. This serves existing work; it does not generate paintings. The studio is for loopback or a trusted private network, not a public portfolio host.

## Licensing

The photographer's archive and third-party inventory imagery are different collections. Check the specific source, credits and derivative-use terms before sharing; public access does not imply reuse rights. See the [painting source notes](experiments/paint-brussels/README.md#source-and-rights) and the [research source inventory](prototypes/three-ages/data/source-inventory.json). No repository-wide software, documentation or artwork licence has been declared.
