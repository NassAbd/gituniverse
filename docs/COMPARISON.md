# Run 01 · Choosing an MVP direction

> **Owner decision for Run 02.** All four styles are in the [MVP](RUN_02.md). The scores and single-style recommendation below record the earlier experiment.

**Recommendation** · Try premium pixel art with Canvas 2D for a two-evening MVP. The strongest single still is realism. Pixel art wins the full brief because it gives small worlds a distinct silhouette, a consistent color language and room for seeded variation without downloading, recoloring or crediting a texture library. The recommendation is provisional.

## Compare the same eight repositories

NassAbd, eight of 26, time zero, no selection, both overlays enabled, 1440 × 900 viewport. Open each image for full size. The lab starts on realism to follow the research order.

| A · [Realism](screenshots/realism.png) | B · [Pixel art](screenshots/pixel.png) |
| --- | --- |
| ![Lit scientific maps and a turbulent star](screenshots/realism.png) | ![Dithered star and small palette-based sprites](screenshots/pixel.png) |
| C · [Astronomical atlas](screenshots/atlas.png) | D · [Illustrated](screenshots/illustrated.png) |
| ![Engraved discs on a paper chart](screenshots/atlas.png) | ![Stepped light and shapes](screenshots/illustrated.png) |

Also compare [portrait realism](screenshots/mobile-realism.png) with [portrait pixel art](screenshots/mobile-pixel.png). Check [the inspector](screenshots/inspect.png), [an empty system](screenshots/empty.png) and [107 repositories](screenshots/dense.png). These are full-window captures. In-app PNGs omit the interface.

## Weighted judgment

Each score is out of 10. Multiply each by its percentage weight, sum and divide by 10 for a total out of 100. These are engineering and visual judgments informed by the [measurements](TECHNICAL_RESEARCH.md), with no audience study. C and D had lighter prototypes, so their scores carry more uncertainty.

| Criterion | Weight | A · Realism | B · Pixel art | C · Atlas | D · Illustrated |
| --- | ---: | ---: | ---: | ---: | ---: |
| Visual quality | 30% | **9** | 8 | 7 | 7 |
| Originality and identity | 20% | 7 | **9** | **9** | 7 |
| Procedural customization | 15% | 7 | **9** | 6 | 8 |
| Feasibility in two evenings | 15% | 7 | **9** | 8 | 7 |
| Shareability | 10% | **9** | **9** | 8 | 8 |
| Performance and mobile compatibility | 5% | 7 | **9** | 8 | 8 |
| Licensing and maintenance | 5% | 7 | **9** | **9** | **9** |
| **Weighted total** | **100%** | **78** | **87** | **76.5** | **74** |

## What informed the scores

| Direction | Visible evidence | Recommended renderer and limiting factor |
| --- | --- | --- |
| **A** | The lit cloud edge on Docflow, crater detail on global-exam and shadowed ring on space-daily-tech give the most depth. The last two giants still share Jupiter's underlying structure. Exaggerated color and repeated Earth coastlines can betray the trick. | Keep the cached Canvas 2D sphere projection for this camera. Choose Three.js with WebGL2 if continuous axial rotation, moving cloud shadows or a close camera are essential. That option needs a renderer and fallback budget beyond this run. |
| **B** | The crater group, warm bands and tilted ice rings survive the phone crop. Seven-color ramps and a shared shadow color family keep different materials related. Fractional scaling can make individual pixels uneven. Dither can overwhelm a tiny moon. | Use Canvas 2D with cached sprites, nearest-neighbor enlargement and full-resolution text. Tune logical sprite sizes and integer scaling before adding animation layers. No engine needed at the observed counts. |
| **C** | The ink sun and radial grid make an effective printed plate. Thin hatch lines merge on small discs and many names compete with the engraving. This treatment sacrifices color as an identity cue. | Try SVG paths, clipped hatch patterns and a manually designed margin index. Use Canvas for raster export or dense hatching. Test fonts and line weights at thumbnail scale. |
| **D** | Color separation reads well, but the sketch shares obvious shapes with B. Smooth outlines alone do little to suggest a hand-painted world. A set of original motifs and motion loops would improve its identity. | Use clipped Canvas 2D layers with seeded Bézier contours. Reserve SVG for reusable vector designs. The main cost is authoring and directing enough distinct shapes. |

**Decision boundary.** Pick A if the portfolio story centers on photographic surface detail and lighting, especially for a large still. Pick B if the goal is a recognizable generator whose output remains readable at feed size. The 107-body experiment makes another limit clear. Rendering all bodies is feasible, but finding a particular repo among them takes more work. For a live MVP, preserve all planets, label a limited sample and provide a compact way to select by name.

## Remaining work after the owner chooses

Estimates assume one developer reuses this data reader, geometry, controls and chosen renderer. They include no deployment, social platform integrations or backend.

| Pixel MVP task | Focused time |
| --- | ---: |
| Connect a single public-login form to the reader, handle request cancellation, partial pages, quota and error UI | 1.5–2 h |
| Replace lab controls with a small responsive system view, keyboard/touch picking and dense-profile selection | 1.5–2 h |
| Tune sprite families and scale, remove unused modes and research fixtures from the public build | 1–1.5 h |
| Add a static share URL carrying login and generator version, refine the PNG framing | 1–1.5 h |
| Test on a real phone and a second engine, check reduced motion, accessibility and offline failures | 1–2 h |
| **Total** | **6–9 h** |

A cached realism MVP would likely take **8–12 h** including image-credit review, texture variation and mobile memory checks. Continuous WebGL relighting and atmospheric work could take **14–24 h** in total. Atlas and illustrated alternatives are roughly **8–12 h** and **10–16 h** respectively because typography and shape design still need work. These are estimates for scope selection. A stable share URL can recreate the rules and account, while a downloaded PNG preserves the precise data snapshot and framing.

The research ends here. No final direction, live product or public deployment has been selected.
