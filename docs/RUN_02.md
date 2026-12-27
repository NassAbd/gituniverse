# GitUniverse · Run 02 review

27 December 2026 · [How to run](../README.md#launch) · [Data](DATA.md) · [Planet DNA](DNA.md) · [Exports](EXPORTS.md) · [Credits](ASSET_LICENSES.md)

This historical review records the MVP before the [interaction updates](run-02-1/README.md) and production deployment. The owner kept all four styles. The MVP extended the original TypeScript, Vite and Canvas 2D project on `run-02-mvp` without adding dependencies. The original lab is preserved at `61d6b97`.

## What changed

- [GitHub](../src/github.ts) normalizes input, builds anonymous public API requests and validates every page. [Profiles](../src/profiles.ts) manages cancellation, a single active lookup, shared concurrent reads, warnings and versioned storage. A profile requires one GET plus up to three owned-repository pages of 100. All loaded repos remain selectable. The first 300 in API order may exclude popular projects on much larger accounts.
- The [history menu](../src/main.ts) separates the four local demos from up to 20 recently used profiles with a 24-hour default freshness period. Saved and stale copies remain accessible during a [shared-IP rate limit](DATA.md#rate-limits). The client reads available reset and retry headers, pauses requests and avoids retry loops. A failed search leaves the previous view intact. Storage failures can reduce persistence.
- [Planet DNA](../src/system.ts) anchors each surface, orientation, ring and moon configuration to the numeric repository ID. Language modulates color, size controls radius logarithmically, received forks give up to two moons, archives are muted and a fork is identified in inspection. At this stage stars determined the default subset. The current viewer defaults to latest push and also supports creation-date ordering. These statistics do not measure skill.
- [Layout](../src/layout.ts) handles orbital geometry. The [scene](../src/scene.ts) caches lit sprites and uses fewer, fainter tracks as density increases. Collision checks reserve space for controls and prioritize the selected or hovered label. [The viewer](../src/viewer.ts) preserves profile, time, order, count and selection across styles. A searchable repository list reaches crowded and hidden worlds without zoom or pan.
- [Copy link](../src/links.ts) serializes a validated handle, optional demo key, style, count, sort, paths, labels and paused preference. Live links resolve from the reader's cache or GitHub. Data can change. Demos refer to the bundled snapshot. Paused views begin at time zero. An exported PNG records the fixed artwork.
- [Export Studio](../src/studio.ts) starts with independent settings copied from the viewer. [Composition](../src/artwork.ts) allocates target-size regions for the identity, planets, footer and likely overlays, then tries up to 20 angles per planet. One full-resolution preview canvas supplies the PNG. Guides are HTML outside it. Realism credits persist without branding. The 4K buffer alone uses about 32 MiB. Closing the studio releases the canvas and cached background.

## Visual review

The comparisons use the same local NassAbd snapshot, paused at time zero at 1440 × 900. The four views show eight planets. The before and after pairs show all 26.

| View | Evidence |
| --- | --- |
| Four styles | [Realism](run-02/screens/realism.jpg) · [Pixel art](run-02/screens/pixel.jpg) · [Atlas](run-02/screens/atlas.jpg) · [Illustrated](run-02/screens/illustrated.jpg) |
| Realism at 26 | [Run 01](run-02/screens/before-realism.jpg) · [Run 02](run-02/screens/after-realism.jpg) |
| Pixel art at 26 | [Run 01](run-02/screens/before-pixel.jpg) · [Run 02](run-02/screens/after-pixel.jpg) |
| Density | [Three octocat repositories](run-02/screens/small.jpg) · [50 synthetic Python projects](run-02/screens/single-language.jpg) · [107 defunkt repositories](run-02/screens/dense.jpg) |
| Interaction | [Actual NassAbd search](run-02/screens/live.jpg) · [History with mocked results](run-02/screens/history.jpg) · [Inspector](run-02/screens/inspector.jpg) · [About](run-02/screens/about.jpg) |
| Responsive views | [Laptop](run-02/screens/view-1280.jpg) · [Tablet](run-02/screens/view-820.jpg) · [390 wide](run-02/screens/view-390.jpg) · [320 wide](run-02/screens/view-320.jpg) · [Landscape](run-02/screens/view-844.jpg) · [Short landscape](run-02/screens/view-568.jpg) |
| Studio | [Desktop](run-02/screens/studio.jpg) · [Overlay guides](run-02/screens/studio-guides.jpg) · [Phone](run-02/screens/studio-mobile.jpg) |

The blue rings that repeated at the far left and lower left in Run 01 now vary in color, slope and presence. Coarse trait combinations increased from 16 to 26 for NassAbd and from 25 to 100 for defunkt. The [diversity checks](DNA.md#diversity-checks) also cover 300 identical-language records. Similar silhouettes remain possible. At 107 planets the view works best as an overview. Use the list or inspector to read individual projects. The history and Python examples feed simulated responses into the search path, so their Live badges refer to a mocked fetch.

The initial phone review caught a missing label icon, obscured labels and truncated search hints. The revised frame leaves room above the toolbar, the label pass excludes visible controls and the hint adapts to input width. A nested scroll area hid the end of the About text. The dialog now scrolls as one unit. Search tests also caught the need to invalidate an open repository list when a replacement profile arrives.

## Downloaded artwork

Each linked PNG came from the production build's download action. The [format notes](EXPORTS.md) explain official recommendations and estimated overlay areas. The banner examples keep the lower left free, the portrait leaves room for a clock and the square uses a centered heading. In compact layouts the renderer can omit labels to preserve the caption and avoid clipping.

| Preset | Pixels | Sample |
| --- | ---: | --- |
| LinkedIn | 1584 × 396 | [Realism](run-02/exports/gituniverse-nassabd-realism-linkedin.png) |
| X | 1500 × 500 | [Pixel art](run-02/exports/gituniverse-nassabd-pixel-x.png) |
| Social | 1200 × 630 | [Illustrated](run-02/exports/gituniverse-nassabd-illustrated-social.png) |
| Square | 1080 × 1080 | [Atlas](run-02/exports/gituniverse-nassabd-atlas-square.png) |
| Full HD | 1920 × 1080 | [Realism](run-02/exports/gituniverse-nassabd-realism-hd.png) |
| 4K | 3840 × 2160 | Verified in all four styles. Regenerate in Studio to avoid storing duplicate wallpapers. |
| Mobile | 1080 × 1920 | [Pixel art](run-02/exports/gituniverse-nassabd-pixel-mobile.png) |
| Profile README | 1280 × 640 | [Illustrated](run-02/exports/gituniverse-nassabd-illustrated-readme.png) |

## Performance

[Raw measurements](run-02/performance.json) · [Benchmark](../scripts/bench.ts). Headless Chrome 159 on the same desktop, 1440 × 900 at 1× and 390 × 844 at 2×. Each range spans the four styles. Each row for a style and viewport used a fresh browser context. First draw includes local page load, demo or mocked data, fonts, any textures and scene generation. Redraw measures the median of three synchronous slider changes back to the requested count. Network latency to GitHub is excluded.

| Planets | Source | First draw desktop, ms | First draw narrow, ms | Redraw across both, ms |
| ---: | --- | ---: | ---: | ---: |
| 0 | ghost | 56–203 | 52–181 | — |
| 8 | NassAbd | 68–201 | 56–129 | 2–21 |
| 26 | NassAbd | 70–195 | 58–131 | 2–23 |
| 50 | defunkt subset | 65–196 | 68–172 | 3–19 |
| 107 | defunkt | 69–189 | 56–120 | 5–23 |
| 300 | Synthetic TypeScript, three pages | 132–317 | 110–168 | 14–50 |

Each of 48 cases recorded 60 consecutive animation intervals. The 95th percentile was 16.7–16.8 ms and none exceeded 33 ms. This measures callback cadence over short samples on desktop hardware. It does not measure sustained GPU load, battery life or physical phones. Rebuilding 300 bodies took up to 50 ms, so dragging the slider can hitch even with smooth playback.

At 26 and 300 planets, the social preview took 129–193 ms including the debounce. PNG encoding took a further 15–36 ms. In a separate eight-planet [download check](../scripts/exports.ts), the second 4K pass took 328 ms for Pixel art, 595 ms for Atlas, 834 ms for Illustrated and 842 ms for Realism from style selection through reading the download. Actual timings vary with hardware and browser load.

## Verification and release review

- Strict type checking, ESLint, all 42 Node tests and the production build passed. Existing data and layout tests remain. [Browser checks](../scripts/check.ts) replace obsolete lab controls and viewport export assertions with the current interactions and the dedicated PNG suite.
- A real Chrome search read NassAbd and 26 public repositories in two anonymous requests. A style change and case-insensitive repeat issued zero additional calls. No intentional quota exhaustion. Pagination failures, 403/429 limits, stale results and storage failures were simulated.
- Chrome 159, Firefox 162.0.1 and WebKit 27.2 passed interaction checks with mocked GitHub responses. The initial Firefox 159 runtime timed out with the installed Playwright client. The matching project-local Firefox runtime passed. Chrome checked clipboard round trips, emulated taps, catalog expansion and a portrait preview. Viewport tests used desktop engines. Fullscreen was exercised where available.
- Chrome downloaded all 32 style and size pairs twice. Every pair matched byte for byte within the same session and had the requested dimensions. Tests checked settings, unchanged main view, preview-only guides, Markdown and zero external requests. Font rasterization and encoders may differ across platforms.
- Before release, test real phone memory, touch, downloads, keyboard and screen-reader navigation. Check destination crop previews on the intended platforms. No test uploaded an image. Review the [asset and demo rights](ASSET_LICENSES.md), choose a source license and decide whether to publish. The private source link remains disabled.
