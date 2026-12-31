# Phyllotaxis

*A field guide to the mathematics by which living things grow.*

An interactive, single-page visual essay. Every picture on it is drawn live on a
`<canvas>` from the formulas it describes — nothing is a static image. Drag a
dial and watch a sunflower re-grow; trace the spirals your eye insists on
seeing; grow a fractal plant from a handful of rewriting rules.

Built as a small love letter to the numbers hidden in plants.

---

## What's inside

Seven observations, each with a live specimen you can manipulate:

**01 · The golden angle.** Seed *n* of a sunflower head sits at angle *n·α* and
radius *c·√n* (Vogel's model). Slide α away from the golden angle ≈ 137.508° and
the perfect packing collapses into spokes and clumps; bring it back and the
spirals snap into place. Real sunflowers hold this angle to about 0.001°.

**02 · Counting the spirals.** Two families of curves cross every sunflower
head, and their counts are neighbouring Fibonacci numbers. Pick two Fibonacci
numbers and the page traces both families over the seeds so you can watch them
cross — and see why the counts must be Fibonacci.

**03 · The way of the branch.** A Lindenmayer system: an axiom plus rewriting
rules, applied in parallel, read by a turtle that moves, turns, and remembers.
Four grammars (tree, shrub, algae, Koch fractal), with controls for iterations,
branch angle and a little controlled wildness — or write your own grammar and
watch the string rewrite itself, generation by generation.

**04 · Spots & stripes.** The Gray–Scott reaction–diffusion model — two
chemicals diffusing and reacting, drawing the spots, stripes and labyrinths
Turing described in 1952. Presets for spots, stripes, waves, holes and coral,
plus live feed/kill sliders. It runs continuously, so the pattern is always
becoming.

**05 · Seeds in the round.** The golden angle wrapped onto a sphere — the
fibonacci lattice behind sunflower domes, pinecones and pineapples. A drag-to-
rotate 3D specimen with a seed-count slider.

**06 · Crystals & lightning.** Diffusion-limited aggregation (Witten & Sander,
1981): random walkers that stick where they touch, growing branching fractals
live — the geometry of lightning, corrosion and mineral dendrites.

**07 · Shells & spirals.** The logarithmic spiral — the curve that is its own
scaled copy — with Raup's whorl expansion rate *W* on a dial, and a construction
plate of circles, one per turn. Two corrections included: the golden spiral is
one very special logarithmic spiral (*W* = φ⁴ ≈ 6.85 per turn) that no measured
shell grows at — the nautilus runs ≈×3 — and Raup's four constants assume
growth that never changes character, which no living shell does.

**The finale · the garden.** The last plot is yours: click the soil and a unique
plant grows — a branching stem crowned with a phyllotaxis bloom. Two dials work
the same head: bloom angle α re-packs the florets (Observation 01's lesson, one
scale down), and seed count n sharpens or coarsens the grain while the rim stays
put — seed i lands at radius c·√(i/n). The bed is seeded, named, plantable as
many times as you like, and saveable as a PNG.

An **appendix timeline** traces the idea from Bonnet (1754) through *The
Algorithmic Beauty of Plants* (1990) to Okabe's 2016 review of the
divergence-angle riddle, and a fixed **sound** toggle turns on a small
generative score — a synthesised pad, pentatonic plucks and a feedback delay —
with the specimens playing as you touch them. A sticky field-guide index tracks
your place with a reading-progress line and chapter highlighting, and the page
prints as a clean herbarium sheet.

Every specimen has a small **save** button in its corner that downloads the
current frame as a PNG — take a grown plant or a pattern home with you.

## Run it

No build step, no dependencies — plain HTML, CSS and JavaScript.

```sh
# option A: just open it
open index.html

# option B: serve it (nicer for fonts & caching)
python3 -m http.server 8000
# → http://localhost:8000
```

Fonts (Fraunces & IBM Plex Mono) load from Google Fonts; offline it falls back
to Georgia / system monospace and everything still works.

## Files

```
index.html          the whole page & its content
css/style.css       the design system (paper, ink, luminous "scope" windows)
js/phyllotaxis.js   Vogel's sunflower model + spiral tracing
js/lsystem.js       L-system rewriting + turtle renderer
js/turing.js        Gray–Scott reaction–diffusion engine
js/sphere.js        fibonacci lattice on a sphere, drag-to-rotate
js/dla.js           diffusion-limited aggregation, growing fractals
js/shells.js        logarithmic coil + whorl-expansion plate (Raup 1966)
js/garden.js        the finale — plant-your-own procedural garden
js/audio.js         Web Audio generative score (opt-in)
js/main.js          wiring: controls, index, sound, save, reveal
screenshots/        regression captures from the optimisation passes (dual viewport)
```

## Notes

- **No frameworks.** Canvas 2D only; each specimen is a few hundred lines.
- **Accessible.** Semantic landmarks, labelled controls, `aria-label` on every
  canvas, visible focus, and full `prefers-reduced-motion` support (growth and
  rotation animations are disabled; content is never hidden without JS).
- **Responsive** from phone to desktop.

## Sources

- Chasnov, J. — *The Fibonacci Numbers in a Sunflower* (LibreTexts)
- Prusinkiewicz, Lindenmayer, Hammel & Hanan — *The Algorithmic Beauty of Plants* (1990), ch. 4: Phyllotaxis (Vogel's model)
- Vogel, H. (1979) — *A better way to construct the sunflower head* (Mathematical Biosciences 44:179–189)
- Okabe, T. (2015) — *Extraordinary accuracy in floret position of Helianthus annuus* (golden angle held to ~0.001°)
- Okabe, T. (2015) — *Biophysical optimality of the golden angle in phyllotaxis* (137.5° across species)
- Okabe, T. (2016) — *The riddle of phyllotaxis: exquisite control of divergence angle* (Acta Soc. Bot. Pol. 85:3527)
- Kuhlemeier, C. (2017) — *Phyllotaxis* (Current Biology primer)
- Lindenmayer, A. (1968) — *Mathematical models for cellular interaction in development*, Parts I & II
- Prusinkiewicz — *L-systems: from the Theory to Visual Models of Plants*
- Turing, A. (1952) — *The Chemical Basis of Morphogenesis*; Pearson, J. (1993) — *Complex Patterns in a Simple System*; Karl Sims — *Reaction–Diffusion Tutorial* (Gray–Scott presets)
- Raup, D. M. (1966) — *Geometric analysis of shell coiling: general problems* (Journal of Paleontology 40:1178–1190)
- Swan, A. R. H. (2015) — *Heterochrony in helicoid spiral cones* (Palaeontologia Electronica 18.1.2T)
- Falbo, C. (2005) — *The Golden Ratio—A Contrary Viewpoint* (College Mathematics Journal 36:123–134); Sharp, J. (2002) — *Spirals and the Golden Section* (Nexus Network Journal 4:59–82)

*Grown, not built.*
