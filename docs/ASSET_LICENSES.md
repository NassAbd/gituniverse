# Asset provenance and reuse

## Planetary maps

Checked on 2026-12-27. The four JPEGs in `public/maps/` are renamed copies of the linked source files. Their combined size is 1,209,087 bytes. The browser wraps and lights the maps as fictional planets. Screenshots and exports are illustrations. Source credits apply to the underlying maps, with no endorsement of GitUniverse.

| File | Dimensions | Publisher, source and credit |
| --- | --- | --- |
| [earth.jpg](../public/maps/earth.jpg) | 2048 × 1024 | NASA’s Scientific Visualization Studio, Greg Shirah (NASA/GSFC). [Equirectangular Projected Earth for LARGEST, SVS 3615](https://science.nasa.gov/svs/equirectangular-projected-earth-for-largest-3/) · [source JPEG](https://assets.science.nasa.gov/content/dam/science/cds/svs/a000000/a003600/a003615/flat_earth03.jpg). Blue Marble data by Reto Stöckli (NASA/GSFC), cloud composite by the Climate Prediction Center. Clouds and ocean color are baked in. |
| [jupiter.jpg](../public/maps/jupiter.jpg) | 1024 × 512 | NASA’s Scientific Visualization Studio, [Hubble Maps Jupiter, SVS 12021](https://science.nasa.gov/svs/hubble-maps-jupiter-in-4k-ultra-hd/) · [first global map, 2015a](https://assets.science.nasa.gov/content/dam/science/cds/svs/a010000/a012000/a012021/Hubble_Jupiter_color_global_map_2015a_print.jpg). [Hubble OPAL credit](https://science.nasa.gov/asset/hubble/jupiter-global-map-from-hubble-opal-data-rotation-1/) goes to NASA, ESA, A. Simon (GSFC), M. Wong (UC Berkeley) and G. Orton (JPL-Caltech). Black polar strips are gaps in coverage. |
| [moon.jpg](../public/maps/moon.jpg) | 2048 × 1024 | NASA’s Scientific Visualization Studio, Ernie Wright. [CGI Moon Kit, SVS 4720](https://science.nasa.gov/svs/cgi-moon-kit/) · [2025 LRO color map](https://assets.science.nasa.gov/content/dam/science/cds/svs/a000000/a004700/a004720/lroc_color_2k.jpg). LROC wide-angle camera mosaic with LOLA data near the poles. |
| [mars.jpg](../public/maps/mars.jpg) | 1024 × 512 | U.S. Geological Survey, Astrogeology Science Center. Originator NASA Ames. [Mars Viking Colorized Global Mosaic 232m](https://astrogeology.usgs.gov/search/map/mars_viking_colorized_global_mosaic_232m) · [MDIM 2.1 sample JPEG](https://astrogeology.usgs.gov/ckan/dataset/7131d503-cdc9-45a5-8f83-5126c0fd397e/resource/6afad901-1caa-48a7-8b62-3911da0004c2/download/mars_viking_mdim21_clrmosaic_global_1024.jpg). The distributed sample has lower resolution than the survey data. |

### Conditions for reuse

- **Earth, Jupiter and Moon.** The [NASA Images and Media Usage Guidelines](https://www.nasa.gov/nasa-brand-center/images-and-media/) cover texture maps, computer simulations and personal web pages. NASA describes its content as generally outside US copyright and permits informational and educational use. Acknowledge NASA, keep the specific credits above and avoid implying sponsorship. None of the three download entries displayed a third-party copyright restriction when checked. The guidelines do not convey rights to separately protected works, logos or likenesses. Review the applicable advertising and merchandise rules before commercial reuse. Treat this as permission for the cited material under NASA’s guidelines, without making a worldwide public-domain claim.
- **Mars.** The USGS product record lists public-domain access and no use constraints. [USGS requests acknowledgment](https://www.usgs.gov/information-policies-and-instructions/copyrights-and-credits). Retain “U.S. Geological Survey” with the source citation.
- **Sharing.** For a compact caption use “Surface maps adapted from NASA / ESA / USGS” and include a link to this credit list where possible. Retain the source list alongside redistributed map files.

## Interface assets and code

These are the only third-party packages used in the client. The build copies the following notices to `dist/licenses/`. Keep that directory with any redistributed build.

| Material | Origin and version | Conditions |
| --- | --- | --- |
| Inter Latin variable WOFF2 | [Inter Project](https://github.com/rsms/inter) via [Fontsource](https://fontsource.org/fonts/inter), `@fontsource-variable/inter` 6.0.1 | [SIL OFL 1.1 and copyright](../public/licenses/inter.txt) |
| Space Grotesk Latin variable WOFF2 | [Space Grotesk Project](https://github.com/floriankarsten/space-grotesk) via [Fontsource](https://fontsource.org/fonts/space-grotesk), `@fontsource-variable/space-grotesk` 6.0.1 | [SIL OFL 1.1 and copyright](../public/licenses/space-grotesk.txt) |
| Interface line icons and SVG creation helper | [Lucide](https://lucide.dev/license), `lucide` 1.96.0 | ISC for Lucide and MIT for the Feather-derived subset. Preserve both copyright, permission and warranty notices in [the complete license](../public/licenses/lucide.txt). |
| Seeded noise and stars | Thomas Ettinger’s Mulberry32 algorithm, see [bryc’s JS implementation and public-domain dedication](https://github.com/bryc/code/blob/master/jshash/PRNGs.md) | Used only for repeatable artwork. No third-party generator runtime, code from the referenced planet engines, or prebuilt planet sprites. |

The WOFF2s are unmodified package files. The [OFL](https://openfontlicense.org/open-font-license-official-text/) permits bundling and embedding, including commercial use. Keep the fonts under OFL with copyright and license, never sell a font on its own, respect any reserved names for modifications, and avoid using author names for promotion without permission. A rendered image does not inherit the font license.

The orbit mark, pixel tab glyph, identicons, palettes, noise fields, stellar surfaces, moons and rings were constructed for GitUniverse. Pixel art, Atlas and Illustrated do not sample the scientific maps. Run 02 introduces no new third-party artwork or runtime packages. Its realism renderer projects, shades and recolors the same four maps. The About dialog credits the sources, links the bundled notices and identifies GitUniverse as independent of GitHub. Realism PNGs with planets retain the map acknowledgment even when the signature is disabled. Screenshots and exports in [the review folder](run-02) come from local browser builds. Original owner-authored application code is licensed under the [MIT license](../LICENSE).

## Public metadata

The [four fixtures](TECHNICAL_RESEARCH.md#public-github-data) are reduced responses from GitHub REST. Each project retains its canonical GitHub link. The deployed static site distributes all four JSON files as labeled demos. Anyone who can access the site can read those files. Live data is requested directly from GitHub and cached locally. No avatars, README files, private records, project code or GitHub logo files were imported.

The curated snapshots retain 141 public repository records. The only description text retained is from 17 non-fork projects on the owner's account. Historical commits and earlier deployments still contain the former snapshots. Treat GitHub metadata and user-authored text separately from the project code. [Snapshot field inventory](DATA.md#bundled-demos) · [GitHub user-generated content terms](https://docs.github.com/en/site-policy/github-terms/github-terms-of-service#d-user-generated-content) · [API terms](https://docs.github.com/en/site-policy/github-terms/github-terms-of-service#h-api-terms)

## Project code and gallery

The [MIT license](../LICENSE) applies to original owner-authored application code. The scientific maps, fonts, icons, third-party algorithms and GitHub metadata retain the separate conditions described above. The [four-style gallery](gallery/README.md) shows the deployed application. Its Realism image incorporates the credited maps. Share Realism exports with their embedded acknowledgment and accompany redistribution with the source credits above. The static social preview is a JPEG of the [Illustrated social export](run-02/exports/gituniverse-nassabd-illustrated-social.png). It uses the project’s procedural rendering and the owner’s public repository labels.
