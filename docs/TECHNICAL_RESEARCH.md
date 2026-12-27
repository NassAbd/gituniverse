# GitUniverse technical research · Run 01

> **Run 02 update.** This is the original experiment log, including historical commands, mappings and timing. The [current report](RUN_02.md) covers the integrated browser app. See [anonymous requests and local storage](DATA.md), [Planet DNA](DNA.md), [adaptive export](EXPORTS.md) and [current measurements](run-02/performance.json). Use the [current commands](../README.md#verification) for the MVP.

## Public GitHub data

**Observed on 27 December 2026 UTC.** Four profiles and 141 repositories fit into 48,384 bytes of uncompressed JSON after projection. This was the size of the original captures. The [curated demo fields](DATA.md#bundled-demos) have since changed. The live REST responses include substantially more fields. Every list count agreed with the corresponding profile's `public_repos`. These are snapshots and will drift.

| Public profile | Fixture | Repos | List pages | Null language | Archived | Forks |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| [NassAbd](https://api.github.com/users/NassAbd) | [nassabd.json](../public/fixtures/nassabd.json) | 26 | 1 | 1 | 3 | 0 |
| [octocat](https://api.github.com/users/octocat) | [few.json](../public/fixtures/few.json) | 8 | 1 | 5 | 0 | 2 |
| [ghost](https://api.github.com/users/ghost) | [zero.json](../public/fixtures/zero.json) | 0 | 1 | 0 | 0 | 0 |
| [defunkt](https://api.github.com/users/defunkt) | [many.json](../public/fixtures/many.json) | 107 | 2 | 18 | 0 | 29 |

- **Live HTTP probe.** An anonymous GET for NassAbd with `Origin: http://localhost:5173` returned HTTP 200, `Access-Control-Allow-Origin: *`, and exposed `Link`, `Retry-After`, `ETag` and quota headers. The core limit was 60, with 59 remaining on this response. This checks response headers. A browser must also accept the response. GitHub [documents cross-origin REST access](https://docs.github.com/en/rest/using-the-rest-api/using-cors-and-jsonp-to-make-cross-origin-requests).
- **Live data capture.** From 08:09:50 to 08:09:53 UTC the Node reader made nine serial GETs with credentials omitted, four profile requests and five list requests, all HTTP 200. Quota remaining went from 54 on the first of those responses to 46 on the last. The [first defunkt list](https://api.github.com/users/defunkt/repos?type=owner&per_page=100) linked to [page two](https://api.github.com/user/2/repos?type=owner&per_page=100&page=2) using the numeric user ID. That response offered only previous and first links. The reader follows GitHub's [next link](https://docs.github.com/en/rest/using-the-rest-api/using-pagination-in-the-rest-api), rejects cycles and foreign origins, and checks for duplicate repository IDs. No per-repo calls were needed.
- **Live negative case.** A separate request for `/users/gitt-universe-missing-profile-96552` returned 404 and consumed quota. The valid `ghost` repository list returned HTTP 200 and an empty array. An inaccessible profile and an empty universe need distinct UI states.
- **Observed skew.** Twenty-four of NassAbd's 26 repositories had no stars. Two had stars, `global-exam` with three and `space-daily-tech` with one. Raw `size` ranged from 17 to 1,099,698. Stars alone collapse nearly all radius variation, while an unbounded linear size scale would drown out small projects. Missing language, archive status and being a fork are independent properties. Keep those repositories and map unknown languages explicitly.

### Contract and repeatability

[The data module](../src/github.ts) defines a renderer-independent `Fixture` with a user ID, canonical login, public repository count and a list of typed repositories. It retains IDs, names, descriptions, primary languages, star and fork counts, fork and archive flags, sizes and GitHub URLs. It validates untrusted JSON at runtime, checks owner URLs, and omits unrelated profile fields such as contact details and avatars. Treat descriptions as plain text. The [user API](https://docs.github.com/en/rest/users/users#get-a-user-using-their-id) describes the account ID as durable across login changes. Repository IDs are the working identity for this experiment. No rename, transfer or delete-and-recreate was performed to test ID continuity.

Run `node --test tests/github.test.ts` offline to exercise recorded snapshots and simulated responses. Run `npm run fixtures` only for an intentional refresh. [The capture script](../scripts/fixtures.ts) prints URL, status, date, quota and page links, and replaces each JSON file after validating that profile's complete response. Changes between pages can cause omissions or duplicates. Investigate discrepancies before accepting a new snapshot. A profile and its pages are separate requests without transactional guarantees.

### Documented limits and proposed MVP behavior

GitHub allows anonymous public [profile reads](https://docs.github.com/en/rest/users/users#get-a-user) and [repository lists](https://docs.github.com/en/rest/repos/repos#list-repositories-for-a-user). The experiment requests `type=owner&per_page=100`, the maximum page size, using the default full-name ordering. It sends a simple GET with `Accept: application/vnd.github+json`, leaving the [API version](https://docs.github.com/en/rest/about-the-rest-api/api-versions) at GitHub's default. Recheck the schema when the default changes.

- **Budget.** GitHub documents [60 anonymous requests per hour per originating IP](https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api). For this probe, budget `1 + max(1, ceil(repos / 100))` GETs per fresh profile, including the empty-list check. That gives a theoretical ceiling of 30 small or 20 two-page profiles per hour before shared-IP traffic, secondary limits, failures or other calls. Do not rely on free anonymous 304s. GitHub's [conditional request exemption](https://docs.github.com/en/rest/using-the-rest-api/best-practices-for-using-the-rest-api#use-conditional-requests) requires authorization.
- **Failure handling.** Tests simulate 403, 429, 502, bad pagination and invalid payloads. We deliberately did not exhaust a shared quota. The reader stops on failed responses, reports 404 as absent or inaccessible, and reports a retry delay or quota reset when supplied. For throttling, respect `Retry-After`, otherwise check for zero remaining and wait for `X-RateLimit-Reset` in epoch seconds. For a secondary limit without either hint, [wait at least a minute](https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api#exceeding-the-rate-limit) and increase the delay on repeated failures. Other 403s may be access refusals. Do not automatically retry them.
- **Proposed, unmeasured.** Fetch only on submission or first opening a shared link, reuse recent results in memory and avoid polling. Show loading, offline, timeout, malformed response and partial-list states explicitly. For accounts beyond the measured 107 repos, budget additional pages before loading them and indicate incomplete coverage. A static link can encode login and generator version. Reopening it against live GitHub will reflect data changes. Use a PNG to preserve an exact moment.

## Browser experiment

**Verified with headless Google Chrome 159.0.8154.113 on macOS arm64.** [The opt-in probe](../scripts/cors.ts) loaded a document on the local Vite origin, then issued two simple browser GETs with credentials omitted. No token, extension, server relay or CORS override was involved.

| Browser request | JS-visible result |
| --- | --- |
| [Profile](https://api.github.com/users/NassAbd) | HTTP 200, response type `cors`, login `NassAbd`, 59 remaining |
| [Five repos](https://api.github.com/users/NassAbd/repos?type=owner&per_page=5) | HTTP 200, type `cors`, five records, 58 remaining. JS could read `Link` pointing to numeric owner 147047984, next page 2 and last page 6. |

The browser could not read the HTTP `Date` header. The Node and browser quota observations come from separate probes. They cannot establish a reset or a guaranteed starting allowance. The five-item page was a deliberate test. The complete capture used 100 per page.

## From metadata to a scene

[System](../src/system.ts) uses plain TypeScript with no rendering imports. [Layout](../src/layout.ts) adds the camera and clock. [Scene](../src/scene.ts) handles pictures and hit testing. All four views take the same records, count, layout and time. The identicon is generated locally. A URL or avatar request is unnecessary for drawing.

| Input | Rule in Run 01 | Consequence |
| --- | --- | --- |
| User ID | 32-bit FNV-1a over `user:<id>`, seeded Mulberry32 and noise fields | Stable sky, stellar pattern and identicon independent of display name |
| Repo ID | FNV-1a over `git:<id>` | A repeatable family, surface detail, tilt, map offset and small phase variation. The full ID remains the identity because hashes can collide. |
| Language | Eight families chosen by seed. An HTML world in the terrestrial family becomes oceanic. Missing language displays as Unspecified. | A limited experiment in language mapping. Many Python repos can still look different. |
| Size | Mass parameter `min(1, log10(1 + size) / 6)`. Radius before viewport and density scaling is `15 + 31 × mass` pixels. | A capped visual proxy. Large data files can bias it. It conveys neither effort nor quality. |
| Stars and fork count | Descending stars, then descending fork count, then ascending seed and numeric ID | Ranking determines the sample and orbital slot. Live popularity changes can move a planet. Fork count also supplies at most two moons. |
| Family, status | Gas and frost worlds receive rings. Archive and fork flags appear in inspection. | No filtering. A fork is distinct from a project receiving forks. |

The initial eight angular slots are composed by hand with small seeded offsets. Additional positions use the golden angle. A bounded search adjusts a starting angle if a disc would collide. The camera tilts the ellipses and swaps the long axis in portrait. Speed drops with orbital radius. These are illustrative paths with no mutual gravity. The asteroid belt is decorative. Count changes can rescale and reposition the sample.

**Tests and limits.** Reversing API order and renaming an account or project preserve stable attributes in [unit tests](../tests/system.test.ts). At time zero, [geometry tests](../tests/layout.test.ts) separate the star and planet discs for 8, 26 and 107 bodies at three reference sizes. Before the adjustment one pair overlapped at 26 and another at 107. A separate 0–497 s sweep every seven seconds checks disc bounds across portrait, landscape and desktop. It does not assert perpetual separation or ring clearance. Planets can cross, and small bodies are hard to tap in dense views. Labels try four positions and the overview considers only the first 18 candidates, nine on narrow screens, plus the active planet. Arrows retain access to every displayed repository.

## Rendering and export

**Experimental choice.** A shared Canvas 2D compositor isolates appearance from layout and interaction. It caches the latest sky, then a layer with orbit tracks, plus one lit sprite per visible planet. The moving bodies and labels are redrawn on animation frames. The backing buffer is limited to 2× and four million pixels per layer. The four JPEGs total 1.21 MB, but just the four decoded RGBA arrays consume 20 MiB. Additional canvases and browser copies count separately. A direct load of `?style=pixel` skips the maps. Once realism has been visited they remain cached until reload.

- [Realism](../src/planets.ts) projects sphere normals into equirectangular maps, avoids Jupiter's missing polar strips and applies false color, directional diffuse shading, limb light, a heuristic ring shadow and a narrow atmospheric tint. The light points toward the star with a fixed positive view-axis contribution. A sprite updates when its light direction differs by over 0.095 radians. The inspector uses a fixed studio light. Color operations are approximate display-space math. No height displacement, multiple scattering, continuous axial spin or physical depth simulation is claimed.
- Pixel art quantizes separate noise-based surfaces into seven-color ramps, applies ordered 4 × 4 dithering and scales small sprites with smoothing disabled. Rings have front and back sections. Moons pass behind the disc. Sky and stellar detail stay fixed as the bodies move.
- Atlas uses screened hatching, a radial grid and paper noise. Illustrated uses smoother, larger masks with stepped light. Both are sketches of potential treatments. Neither has a separately designed final motion system.

**Verified.** [Browser checks](../scripts/check.ts) loaded the local build, switched styles without losing selection, clicked a planet, stepped by keyboard, exercised count and visibility controls, checked the empty profile, recovered from an aborted fixture request, resized to 390 × 844 and ran and reset animation. The test recorded no external page requests. The simulated failure initially left a stale username on recovery. The loader now presents the successful profile again and ignores obsolete responses.

The export path copies the visible canvas, adds a profile signature and applicable map credit, then uses [PNG encoding with toBlob](https://developer.mozilla.org/en-US/docs/Web/API/HTMLCanvasElement/toBlob). Four downloaded files passed signature and 1440 × 820 dimension checks. Same-origin map files avoid [cross-origin canvas taint](https://developer.mozilla.org/en-US/docs/Web/HTML/How_to/CORS_enabled_image). API CORS alone would tell us nothing about a third-party image host. A static host must serve the fonts, JSON and JPEGs with the app.

**Alternative route tested.** In an attached WebGL2 canvas with `preserveDrawingBuffer: false`, an immediate copy after a solid red clear returned RGBA `[255,0,0,255]`. The same copy two animation frames later returned `[0,0,0,0]`. For a shader-based MVP, render and copy in the same operation or use a dedicated render target. See [Three.js screenshot guidance](https://threejs.org/manual/en/taking-screenshots.html). This probe verified readback timing. It did not benchmark a Three.js renderer.

**Repeatability failure and fix.** The same paused realism view occasionally exported a slightly different file after a style round trip. Decoding the images located 32–35 changed pixels out of 1,180,800, with channel differences up to seven levels. Locations coincided with tiny background stars. Requesting a readback-optimized context did not resolve it. Replacing subpixel circle paths with fixed pixel footprints and variable opacity did. In five subsequent independent Chrome runs the original and repeated PNG buffers were byte-identical within each run for both A and B. The [browser test](../scripts/check.ts) keeps exact comparisons and reports pixel differences if they recur. This result is scoped to the same viewport, fixture, frame, fonts and browser environment. It gives no cross-platform byte guarantee.

## Timing experiment

**Final local sample, 27 December 2026.** Run `npm run build` then `node scripts/bench.ts`. Chrome 159 ran headless on an Apple Silicon Mac with unthrottled loopback HTTP. Each row uses a new browser context. Phone dimensions test responsive behavior on this Mac. They say little about phone CPU, touch ergonomics, memory pressure or battery life.

| Viewport and scale | Direction | First draw (ms) | Warm 8 → 26 (ms) | Warm 8 → 107 (ms) | PNG encode (ms) | FPS at 8 / 26 / 107 |
| --- | --- | ---: | ---: | ---: | ---: | --- |
| 1440 × 900 @1× | Realism | 279 | 28 | 35 | 38 | 60 / 60 / 60 |
| 1440 × 900 @1× | Pixel | 73 | 2 | 6 | 16 | 60 / 60 / 60 |
| 1440 × 900 @1× | Atlas | 113 | 26 | 31 | 24 | 60 / 60 / 60 |
| 1440 × 900 @1× | Illustrated | 169 | 27 | 28 | 33 | 60 / 60 / 60 |
| 390 × 844 @2× | Realism | 140 | 16 | 31 | 22 | 60 / 60 / 60 |
| 390 × 844 @2× | Pixel | 47 | 4 | 7 | 14 | 60 / 60 / 60 |
| 390 × 844 @2× | Atlas | 159 | 15 | 31 | 19 | 60 / 60 / 60 |
| 390 × 844 @2× | Illustrated | 87 | 11 | 28 | 23 | 60 / 60 / 60 |

- First draw is elapsed time from navigation to the first ready signal, including fixture, font and any texture loads. The 8 → 26 number is the median of three synchronous slider updates on NassAbd. The 8 → 107 number is one update after loading defunkt. Updates measure JS and draw submission. They exclude presentation latency.
- Encode measures one direct canvas `toBlob` call with eight bodies. The download checks separately exercised the actual export button. At 1440 × 820, PNG downloads were 1,884,812 bytes for realism, 743,224 for pixel art, 1,580,942 for atlas and 1,760,898 for illustrated.
- Each FPS sample covers 60 requestAnimationFrame intervals after the change. The 95th percentile was 16.7–16.8 ms in this run. This short display-limited test cannot measure sustained GPU throughput or exclude long stalls. One earlier dense narrow-view realism sample averaged 56 FPS.
- Before caching the sky and star, one desktop 8 → 26 change took 110 ms in realism and 32 ms in pixel art. Caching the expensive fields removed repeated work. Generation time varied between runs. The large gap between the two primary directions was more informative than their equal warm frame rates.

**Still open.** Physical iOS and Android devices, Safari and Firefox, sustained animation, shared-IP quota contention, deleted or renamed accounts, accounts with thousands of repos, real-host transfer times, screen-reader usability and a complete live-link flow need further testing. A mobile GPU advantage for Three.js is unproven. See [the comparison](COMPARISON.md) for what these results justify building next.
