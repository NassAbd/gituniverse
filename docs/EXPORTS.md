# Export Studio

The PNG is a time-zero view of the selected repositories. The live animation can move on without changing the saved frame. A share link may draw a different view if GitHub data has changed.

The production URL and all shared query strings use the same static Open Graph and X card image. To share artwork for one particular username, download its PNG from Export Studio.

## Formats and placement

Reviewed against platform guidance on 27 December 2026. **Preview guides are estimates** except for the documented potential X crop. Account settings, viewport, upload adjustments and platform changes can affect placement. Check the destination preview before publishing.

| Format | Output pixels | Composition and source |
| --- | ---: | --- |
| LinkedIn personal banner | 1584 × 396 | [LinkedIn Help](https://www.linkedin.com/help/linkedin/answer/a568217) recommends this size and accepts PNG under 8 MB. The profile photo sits in front. We leave the lower-left area clear, start the title at 23% of the width and position the system to the right. |
| X profile header | 1500 × 500 | [X Help](https://help.x.com/en/managing-your-account/common-issues-when-uploading-profile-photo) recommends these dimensions and warns of a possible 60-pixel crop at each horizontal edge. Keep critical content between y = 60 and y = 440. We also allow for a profile photo on the left. |
| Social sharing card | 1200 × 630 | A wide general-purpose artwork preset with optional left-aligned text. [LinkedIn's sharing guidance](https://www.linkedin.com/help/linkedin/answer/a521928) gives a minimum of 1200 × 627. Its [preview guidance](https://www.linkedin.com/help/linkedin/answer/a525301) describes a 1.91:1 frame. Allow for a small crop when reusing the 630-pixel height. An exported file is separate from the metadata a platform reads from a shared URL. |
| Square artwork | 1080 × 1080 | A product preset for a square canvas with a centered title above the planets. |
| Desktop wallpaper, Full HD | 1920 × 1080 | The system fills the width. Optional identity goes in the upper left. |
| Desktop wallpaper, 4K | 3840 × 2160 | The same 16:9 composition is rendered at double the logical resolution on each axis. |
| Mobile wallpaper | 1080 × 1920 | The upright composition leaves room for the clock and controls. [Apple documents adjustable clocks, widgets and shortcuts](https://support.apple.com/guide/iphone/iph4d0e6c351/ios). We reserve 22% at the top and 9% at the bottom. Phone aspect ratios and lock screens differ. |
| GitHub Profile README | 1280 × 640 | A product preset with space for an optional identity next to the artwork. [GitHub documents image paths relative to a README](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-readmes#relative-links-and-image-paths-in-markdown-files). |

For both banners, the suggested profile-photo area spans the leftmost 21% below 42% of the image height. This is a conservative layout choice, with no universal pixel guarantee. Guides stay outside the canvas. The downloaded PNG has no guide boxes.

## Using the GitHub artwork

1. Download the README preset and copy its Markdown.
2. Place the PNG next to the root `README.md` in your [profile repository](https://docs.github.com/en/account-and-profile/how-tos/profile-customization/managing-your-profile-readme).
3. Paste the snippet into that README, check the exact filename and preview the result. If the file is in an images directory, change the relative path accordingly.

For example, the relative path for a sample export could be

```md
![NassAbd’s public repositories as a solar system](./gituniverse-nassabd-pixel-readme.png)
```

You manage these files yourself. No upload, GitHub sign-in or image hosting service is part of Export Studio.

## How composition works

[The composer](../src/artwork.ts) accepts the same sorted universe as the interactive scene plus the export settings. It calculates a content region, an optional identity region, a footer and exclusion zones in target pixels. Removing both username and statistics gives more space to the system on cards, banners and vertical formats. Statistics count the displayed repositories and sum their stargazer counts. Someone who starred two of those projects contributes twice. The count is descriptive.

The renderer reuses the live camera layout in a normalized region, then scales its orbital radii, star and planet sizes for the exact target. Sparse views spread the inner orbits. A bounded search tests up to 20 candidate angles on each orbit against the regions, rings, moons and previously placed bodies. Dense systems can still contain near neighbors. The label pass respects the same exclusion regions and omits low-priority labels when space runs out. Repository associations and planet DNA are unchanged. Long handles scale down or wrap without dropping characters.

A separate canvas is drawn at the specified pixel dimensions, independent of screen density. Pixel sprites use nearest-neighbor sampling. Text is laid out at output resolution. The optional GitUniverse signature has no effect on the [surface-map acknowledgment](ASSET_LICENSES.md), which remains whenever realism uses maps. Export takes no GitHub requests. A 3840 × 2160 RGBA buffer alone takes about 31.6 MiB, before intermediate layers, decoded maps and the encoded file. If memory is tight, choose Full HD.

## Validation

[Automated geometry checks](../tests/artwork.test.ts) exercise all eight formats, optional captions, guide and footer clearance, the count limits and a synthetic set with maximal planet sizes and moons. The tests include sparse counts, eight, 26, 50, 107 and 300. During Run 02, an isolated headless Chrome check also rendered all four styles at every target size using the local NassAbd snapshot with eight planets. It compared two PNG encodings per combination. All 32 pairs had the expected dimensions and each pair matched byte for byte. This evidence is scoped to the same browser session and rendering settings. No images were uploaded to external platforms for verification.
