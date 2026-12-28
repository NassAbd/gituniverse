# GitUniverse

Your GitHub profile is the star. Your repositories are the planets.

[Explore the live demo](https://gituniverse-profile.vercel.app) · [View all four styles](docs/gallery/README.md) · [Architecture](docs/ARCHITECTURE.md)

![Eight repository planets orbit NassAbd in the Realism view. Their labels identify the GitHub projects.](docs/gallery/realism.jpg)

Enter a public GitHub username to explore its repositories as a solar system, or start with one of four bundled demos. Select a planet to inspect its project, share the view with a link, or turn the system into a banner, profile card or wallpaper.

No sign-up or token is required. Public GitHub data is processed in your browser, where you can reopen or clear saved profiles. The app includes no tracking scripts.

## Reading a universe

Repository size sets a planet’s radius on a logarithmic scale. Forks give it up to two moons, and its numeric GitHub ID seeds details such as ring geometry and terrain. Switch between Realism, Pixel art, Atlas and Illustrated to see four interpretations of the same worlds.

Sort by latest push, stars, age, size, forks or name to choose which planets appear. The searchable repository list reaches every loaded project, including those outside the visible subset. The inspector supports keyboard navigation, and playback starts paused when the browser requests reduced motion.

## How it works

- **Stable planet identities.** A plain TypeScript model holds each planet’s traits before Canvas draws it. Renaming a repository or changing its rank preserves its terrain. [Planet DNA](docs/DNA.md)
- **Bounded GitHub reads.** The browser requests up to three pages of 100 public repositories, then sorts locally. A dated local cache lets a visitor reopen a profile when GitHub’s shared anonymous quota runs out. On larger accounts, rankings cover only the retrieved pages. [Data and caching](docs/DATA.md)
- **A shared Canvas 2D scene.** All four styles use the same orbital geometry. The viewer caches the sky and lit planet sprites so animation can spend most frames positioning bodies and labels. [Rendering architecture](docs/ARCHITECTURE.md)
- **Exports composed for their destination.** Export Studio lays out the selected worlds again at the requested dimensions. A narrow banner leaves room for a profile photo, while a phone wallpaper reserves space near the clock. The full-resolution preview supplies the downloadable PNG. [Export formats](docs/EXPORTS.md)

## Launch

Use Node.js 24.14.0, pinned in [.node-version](.node-version). From the repository root, run

```sh
npm ci
npm run dev
```

Open the address Vite prints. The demos work with bundled data. To preview the static site locally, run `npm run build` followed by `npm run preview`.

## Verification

```sh
npm run typecheck
npm run lint
npm test
npm run build
```

GitHub Actions runs these checks on pull requests to `main` and pushes to `main`. With Google Chrome installed, run the browser checks against that build. They exercise desktop and mobile interactions with simulated API responses and download PNGs in every style and format.

```sh
npm run test:browser
npm run test:polish
npm run test:exports
```

## Credits and license

Realism adapts surface maps from NASA, ESA and USGS imagery. The interface uses Inter, Space Grotesk and Lucide. Original owner-authored application code is available under the [MIT license](LICENSE). Third-party assets and GitHub metadata have their own credits and reuse terms. [Asset sources and notices](docs/ASSET_LICENSES.md)
