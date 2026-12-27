# From a repository to a planet

GitUniverse runs in the browser. The interactive scene and the PNG composer share a planet model and drawing code. Each chooses its own framing.

| Stage | Responsibility |
| --- | --- |
| [GitHub transport](../src/github.ts) and [profile storage](../src/profiles.ts) | Validate public API pages and normalize metadata. The profile store handles cancellation, partial pages, freshness and local history. Bundled demos enter through the same metadata model and stay out of live history. |
| [System generation](../src/system.ts) | Map each numeric repository ID to a seeded family and decorative traits, apply metadata such as language and size, then order the planets. The model has no DOM, clock or Canvas dependency. |
| [Orbital layout](../src/layout.ts) | Turn ordered planets and available space into tracks, phases and radii. Compute each position from the frame and elapsed time so a different style can draw the same orbit. |
| [Viewer](../src/viewer.ts) and [scene](../src/scene.ts) | Keep track of selection, animation and the visible subset. Draw the sky and orbit tracks to a cached background. Reuse planet sprites until their lighting angle changes enough to redraw them. |
| [Export Studio](../src/studio.ts) and [artwork layout](../src/artwork.ts) | Copy the viewer settings on opening. Reserve space for headings, credits and likely platform overlays, then place planets at the requested size and draw a still frame. Encode the preview canvas as PNG. |

## Where the limits matter

A share link describes a view. A demo link resolves against a bundled snapshot, while a live link may resolve against newer metadata. A PNG preserves the exact composition the visitor reviewed. [Share parameters](../src/links.ts) · [Data lifecycle](DATA.md) · [Export composition](EXPORTS.md)

Interactive rendering caps its canvas backing resolution and omits labels that cannot fit. A searchable list remains available in crowded systems. Export uses the full pixel dimensions of the preset, so one 4K RGBA buffer alone takes about 32 MiB. The recorded frame timings used desktop hardware, including emulated phone viewports. [Measurements and method](RUN_02.md#performance)

## Design records

The original lab compared four visual directions on identical fixtures. The product review records the transition to live profiles and destination-specific exports, and the interaction review includes measured inspector bounds and mobile screenshots.

[Technical experiments](TECHNICAL_RESEARCH.md) · [Art references](ARTISTIC_RESEARCH.md) · [Style comparison](COMPARISON.md) · [Product review](RUN_02.md) · [Interaction review](run-02-1/README.md)
