# GitUniverse · Run 01

A local visual laboratory for turning public GitHub repositories into planets. The account is the star. Four views use the same fixtures, ordering, sizes, orbital paths and clock. The product direction is open.

| [Realism](docs/screenshots/realism.png) | [Pixel art](docs/screenshots/pixel.png) |
| --- | --- |
| ![NassAbd with planets lit from scientific maps](docs/screenshots/realism.png) | ![The identical eight repos as original pixel sprites](docs/screenshots/pixel.png) |

[Atlas](docs/screenshots/atlas.png) · [Illustrated](docs/screenshots/illustrated.png) · [Phone framing](docs/screenshots/mobile-pixel.png) · [Inspector](docs/screenshots/inspect.png) · [Weighted comparison](docs/COMPARISON.md)

## Launch

Use Node 24.14.0 as pinned in `.node-version`. If switching versions with fnm, run `fnm use`. From the project directory run

```sh
npm ci
npm run dev
```

Open [the local lab](http://127.0.0.1:5173/) or the URL Vite prints if that port is in use. The dependencies are already installed in the original workspace. There, just run `npm run dev`. Use a local HTTP server so the JSON and maps are same-origin. For a production build run `npm run build` then `npm run preview`. Only static files go into `dist/`.

The lab uses no credentials, backend or external runtime assets. It reads snapshots from disk through the local server. Selecting a profile never calls GitHub. The inspector's external link opens the original public repository.

## Make a fair comparison

1. Start with [a paused reference frame](http://127.0.0.1:5173/?still) or press the circular reset arrow. Reset returns to time zero, clears selection and pauses. The default sample shows eight of NassAbd's 26 repos, ranked by stars, then forks, then seeded ID.
2. Switch between Realism, Pixel art, Atlas and Illustrated. The profile, selection, count and clock carry across. For a direct start use `?still&style=pixel`. The other style keys are `realism`, `atlas` and `illustrated`.
3. Tap a planet or its name. Use the inspector arrows or the keyboard's left and right arrows to step through the displayed repos, including unlabeled ones. Escape closes the inspector. Use the Orbits and Labels controls to isolate the art.
4. Drag **Planets** from zero to the full snapshot. The profile menu also offers octocat (8), ghost (0) and defunkt (107). Changing profiles resets the count and time. A crowded view limits labels, with the selected planet taking priority.
5. Play or pause with the lower-left button in the toolbar or Space while the canvas has focus. Reduced-motion preferences start paused. The FPS readout is a short animation-frame sample.
6. **Export PNG** saves the current canvas with the account and applicable image credit. It excludes the controls and inspector. Keep the same viewport and device scale for comparable outputs. The screenshots in this repository include the interface.

## Reproduce the checks

```sh
npm run typecheck
npm run lint
npm test
npm run build
npm run lab:check
```

The last command needs **Google Chrome** installed locally. Playwright starts an isolated headless session and a loopback preview of the existing build. It checks interaction, local failure recovery, mobile layout and actual PNG downloads. Use `npm run lab:check -- --capture` to replace the reference screenshots. Run `node scripts/bench.ts` for the short timing experiment. Both use local assets only.

Two separate opt-in probes use the public network. `node scripts/cors.ts` uses Chrome to make two anonymous GitHub GETs. `npm run fixtures` refreshes the four JSON files, currently nine GETs, and prints pagination and rate headers. Review any changes in profile counts, names or rendering tests before accepting a new snapshot.

## Research record

- [Technical findings and measurements](docs/TECHNICAL_RESEARCH.md)
- [Art references, open-source implementations and techniques](docs/ARTISTIC_RESEARCH.md)
- [Asset credits, licenses and restrictions](docs/ASSET_LICENSES.md)
- [Scores, trade-offs and proposed MVP effort](docs/COMPARISON.md)

Run 01 stops at experiments. Live account entry, share URLs, deployment and a final art choice are outside this run.
