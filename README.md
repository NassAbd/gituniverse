# GitUniverse

Your GitHub account is the star. Each public repository you own becomes a planet. Explore the same system in four styles, share a link or export a banner, profile card or wallpaper.

| [Realism](docs/run-02/screens/realism.jpg) | [Pixel art](docs/run-02/screens/pixel.jpg) |
| --- | --- |
| ![NassAbd with projected scientific maps](docs/run-02/screens/realism.jpg) | ![The same eight repositories as procedural sprites](docs/run-02/screens/pixel.jpg) |
| [Atlas](docs/run-02/screens/atlas.jpg) | [Illustrated](docs/run-02/screens/illustrated.jpg) |
| ![An engraved astronomical chart](docs/run-02/screens/atlas.jpg) | ![A painted interpretation of the same orbits](docs/run-02/screens/illustrated.jpg) |

[UI polish and inspector measurements](docs/run-02-1/README.md) · [Run 02 report and visual evidence](docs/RUN_02.md) · [Planet DNA](docs/DNA.md) · [Export Studio](docs/EXPORTS.md) · [Asset credits](docs/ASSET_LICENSES.md)

## Launch

Use Node 24.14.0 from `.node-version`. If you need to switch and use fnm, run `fnm use`. From the project root run

```sh
npm ci
npm run dev
```

Open [GitUniverse locally](http://127.0.0.1:5173/) or the address Vite prints. The original workspace already has the dependencies. There, just run `npm run dev`. For a production preview run `npm run build` then `npm run preview`. The output in `dist/` is fully static. Serve it over HTTP so fixtures, fonts and surface maps share the page's origin.

No accounts, keys, backend, third-party tracking or remote art services are needed. The GitHub repository is private. There is no public deployment. The optional About link is hidden unless a future public build sets `VITE_PUBLIC_SOURCE_URL` to an HTTPS GitHub repository URL. Vite client settings are public. Keep credentials out of them.

## Explore

1. The default **Demo** is eight of NassAbd's 26 repositories. Try a [paused reference view](http://127.0.0.1:5173/?demo=nassabd&count=26&still=1), [octocat in pixel art](http://127.0.0.1:5173/?demo=few&style=pixel), [defunkt's 107 planets](http://127.0.0.1:5173/?demo=many&style=atlas&count=107) or [a star alone](http://127.0.0.1:5173/?demo=zero&style=illustrated). Demos use bundled files and spend no API quota.
2. Enter a GitHub username or profile URL and press Enter. **Live** identifies a fresh response. Submit the same username again to see **Saved**. Open the profile menu to reopen a saved profile, inspect the retrieval time, refresh from GitHub or clear local history. A **Stale** badge flags an expired saved copy.
3. Switch styles while inspecting a planet. Click or tap its disc or label, use the left and right arrow keys, or open **Repositories** and filter by name. Choosing a repository outside the visible subset expands the slider. Escape closes the inspector or current dialog. Space toggles playback when the view has focus. Reduced motion starts paused.
4. Adjust the visible count from zero to every retrieved repository. Recently updated uses the latest push. You can also sort by stars, creation date in either direction, repository size, forks or name. A shared sort takes precedence over your saved preference. Unknown dates sort last. Use the profile menu to refresh a legacy saved profile that lacks push dates. **Orbits**, **Labels** and fullscreen where supported control the view.
5. Choose **Copy link** and open the result in another tab. The URL stores username, style, count, sort, orbit and label preferences, and paused state. Demo URLs also include their demo key. A [live link](http://127.0.0.1:5173/?user=NassAbd&style=pixel&count=26&sort=stars&orbits=1&labels=0) uses fresh local data or requests the current public profile. New or modified repositories may change the result. Selection and elapsed animation time stay local. Loopback URLs only work where a local copy is running.
6. Choose **Export**. Pick a format and adjust the style, count, username, statistics, labels, orbits and signature independently of the live view. Disable username and statistics for a quieter wallpaper. Statistics reflect the selected subset. **Download PNG** saves a fixed composition. Guides stay in the preview. For a profile README, save the PNG beside the README, use **Copy Markdown** and paste it into that file.

The [data policy](docs/DATA.md) covers the 300-repository retrieval ceiling, warnings on partial pages, storage fallback and GitHub's shared-IP quota. Use **Refresh from GitHub** to bypass the default 24-hour freshness period. The last 20 successful profiles are kept on this browser when space permits. You can still use the displayed universe after clearing the history.

## Verification

```sh
npm run typecheck
npm run lint
npm test
npm run build
npm run test:browser
npm run test:polish
npm run test:exports
npm run bench
```

The browser, polish, export and benchmark commands use local Google Chrome and the existing production build. Playwright starts and closes an isolated loopback preview. GitHub responses are simulated for normal tests. The browser check includes emulated touch and a range of viewport sizes. The export check compares two fresh PNG downloads for each style and preset. The benchmark records 60 animation intervals per case. Add `-- --quick` to the benchmark for a short desktop pixel-art run. The old `npm run lab:check` name remains available as an alias for the browser checks.

- Firefox and WebKit checks use `npm run test:browser -- --firefox` and `npm run test:browser -- --webkit`. Supply a compatible Playwright browser via `BROWSER_PATH`, or install the matching browsers locally with `PLAYWRIGHT_BROWSERS_PATH="$PWD/.cache/pw" npx --no-install playwright install firefox webkit` and set the same variable for the checks.
- Add `-- --capture` to the Chrome browser or export command to refresh Run 02 evidence under `docs/run-02/`. The Run 01 comparisons remain fixed. The 4K matrix runs in temporary storage.
- **Opt-in network checks** include `npm run test:browser -- --live` for the real NassAbd search and cache path, and `node scripts/cors.ts` for the original two-request CORS probe. Each currently needs two anonymous requests. The live test assumes NassAbd still fits one page. Add `--capture` after `--live` to refresh its screenshot.
- `npm run fixtures` intentionally replaces the four local snapshots through GitHub. Review metadata, demo counts, tests and visual references before accepting any changes.

## Research history

The original lab is preserved in commit `61d6b97` and the [Run 01 screenshots](docs/screenshots). The [technical findings](docs/TECHNICAL_RESEARCH.md), [art references](docs/ARTISTIC_RESEARCH.md) and [weighted comparison](docs/COMPARISON.md) record the original experiments. The owner selected all four styles for Run 02.
