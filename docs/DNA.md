# Planet DNA

The numeric repository ID identifies a world. [`makeSystem`](../src/system.ts) derives a plain TypeScript record once per repository, without a clock, canvas, neighboring planets or a style setting. [Layout](../src/layout.ts) can move and rescale it. [The four renderers](../src/planets.ts) interpret the same family, axis, ring geometry, palette variation and surface parameters. A change of style never chooses a new world.

## What repeated in Run 01

The [original mapping](TECHNICAL_RESEARCH.md#from-metadata-to-a-scene) hashed `git:<id>` with 32-bit FNV-1a, then used `(seed % 251) % 8` to choose a family. HTML changed terrestrial worlds to oceanic. Each family had a single color ramp. All gas giants and frost worlds had rings, each family with one fixed tilt. Every ring had the same dimensions. Terrain noise, longitude and some axial tilts varied, but lunar craters and storms occupied fixed positions. The view of a gas giant covered a particularly narrow range of longitudes.

The eight families also shared four [maps](ASSET_LICENSES.md). Earth supplied terra and ocean, Mars supplied dunes and copper, Jupiter supplied gas, frost and amethyst, and the Moon supplied lunar rock. A different longitude often left the same blue ring silhouette, gray rock or orange disc at overview size. The procedural views had the same problem when using a fixed palette and feature placement.

## Data mappings

| GitHub field | Visible effect |
|---|---|
| Account ID | Seeds the star and sky independently of the login. |
| Repository ID | Keeps the Run 01 family rule and anchors the decorative parameters below. The full ID distinguishes records when sorting. The 32-bit seed can repeat, so distinct IDs can share decorative traits. |
| Primary language | Retains the HTML exception. A language hash nudges color by up to 12° in the color renderers. No language means zero nudge. A subtle tint leaves room for variation among projects in the same language. Atlas uses a limited set of printing inks. |
| Reported repository size | `min(1, log10(1 + size) / 6)` controls relative disc radius, with a minimum visible size and a cap. This measures neither lines of code nor effort. |
| Stars | Determines the sample and orbital order when Most starred is selected. A new star can move a world while leaving its rings and terrain intact. |
| Creation and push dates | Latest push determines the default order. Creation dates support newest and oldest first. Unknown dates come last, with numeric repository ID breaking ties. |
| Received forks | Zero, one or two moons, capped at two. Exact counts remain available in inspection. |
| Archived and fork flags | Archived worlds have muted colors or a subdued atlas ink. Inspection identifies a fork of another repository separately from its own fork count. |

These are illustrative mappings. Public statistics carry no judgment of developer ability. Radius, moon count, status, language and order can change with the underlying data. Renames, API order, display count and theme changes leave the seeded traits intact.

## Decorative variation

Each trait uses a named hash of the repository seed. Adding a trait leaves the existing ones unchanged. The names matter with FNV-1a. Early trial keys differing only in a final character placed storms along nearly the same diagonal. Separate longitude and latitude labels removed that pattern, and a regression test checks for clustering.

- Five mineral palettes per family plus a small individual hue shift keep highlights neutral. Lunar rock gets a separate mineral wash. Terrain varies in offset, scale and orientation.
- Gas bands vary in spacing and flow. Storm centers and radii vary in procedural views. Frost worlds have polar markings. Terra and ocean differ in land coverage, dunes have broken ridges, copper has incandescent fissures and procedural lunar worlds have three to seven impact basins.
- Rings are independent of popularity. The thresholds favor gas and frost worlds (about 48%) and allow rings on any other family (about 16%). Tilt, opening, width, division and outer radius vary. The outer edge lies between 1.7 and 2.14 planet radii. Moons have seeded phase, orbital slope, speed, distance and size.
- Realism retains projected photographic relief and directional shading, with meridian shifts, band distortion, false color, cloud cover and variable atmospheric light. Its crater and storm details come from the source maps. Pixel art draws low-resolution sprites with seven-color ramps and ordered dithering. Atlas varies curved hatching, crosshatching and spot ink. Illustration simplifies noise into sweeping shapes and stepped light. Shared traits do not imply identical coastlines.

There is no rerolling based on surrounding worlds. Generating traits takes linear work before sorting and needs no search across pairs. Adding a repository can change which planets are visible and where they orbit without repainting the others.

## Diversity checks

[`node --test tests/system.test.ts`](../tests/system.test.ts) checks stability and counts coarse combinations of family, mineral palette, ring presence, `round(4 × tilt)` and `floor(3 × terrain scale)`. IDs, exact coordinates, size and names are excluded. For the Run 01 comparison the palette, ring flag and scale were fixed within a family, leaving family and rounded tilt. These counts describe the available design variation. They cannot establish that two small discs look distinct to a viewer.

| Input | Worlds | Run 01 combinations | Run 02 combinations | Run 02 with rings |
|---|---:|---:|---:|---:|
| octocat fixture | 8 | 7 | 8 | 1 |
| NassAbd fixture | 26 | 16 | 26 | 8 |
| First 50 defunkt fixture rows | 50 | 18 | 47 | 12 |
| Full defunkt fixture | 107 | 25 | 100 | 27 |
| Synthetic Python repositories | 300 | 30 | 255 | 70 |

The synthetic set copies the first NassAbd record with identical statistics, one language and consecutive IDs starting at 8,000,000,000. The test requires at least 80% distinct coarse combinations in each sample. The original eight-world NassAbd view still spans all eight families, with rings on `space-daily-tech` and `career_dreamer`.

### Rendered surfaces

An offline Chrome experiment rendered every planet at 48 px diameter, with the same light angle (−2.62 radians) and no labels, moons or background. For each pair in each style, the experiment averaged absolute RGB channel differences within the central 32 × 32 px crop. The smallest measured differences on a 0–255 scale were all positive.

| Worlds | Realism | Pixel art | Atlas | Illustration |
|---|---:|---:|---:|---:|
| NassAbd, 26 | 11.95 | 27.30 | 36.06 | 29.93 |
| defunkt, 107 | 7.42 | 20.37 | 29.70 | 18.57 |
| Synthetic, 300 | 6.27 | 14.83 | 21.74 | 12.20 |

No two crops matched exactly in those samples. This one-off pixel check is sensitive to small shifts in hatching and texture. It cannot rank styles by quality or rule out similar silhouettes, especially at smaller display sizes.

| Overview | Run 01 | Run 02 |
|---|---|---|
| Realism | [Before](run-02/screens/before-realism.jpg) | [After](run-02/screens/after-realism.jpg) |
| Pixel art | [Before](run-02/screens/before-pixel.jpg) | [After](run-02/screens/after-pixel.jpg) |
