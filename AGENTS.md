# GitUniverse engineering guide

## Product boundary

- Keep the experience free, responsive, shareable and fully static. All rendering, GitHub reads and export must work in the browser. No backend, database service, authentication, token, API key, tracking, paid service, product LLM or recurring cost.
- Use only public GitHub data. Keep requests anonymous, load only needed fields, use serial pagination and respect rate-limit and retry headers. Never embed secrets in code, fixtures, logs or the client bundle.
- The owner is the star and each public repository is a planet. Keep zero-repo, fork, archived and missing-language cases first-class. Make subsets explicit and preserve a route to inspect every repo.
- Keep Realism, Pixel art, Atlas and Illustrated as four interpretations of the same universe. Preserve the shared Canvas 2D layout, stable Planet DNA and style-independent repository selection. Keep the rendering stack small and document any technical need to change it.
- Keep demonstration snapshots separate from saved public profiles. Only submitted searches, live links and manual refreshes may request GitHub data. Keep stale and partial results explicit. Style, slider, export and history interactions stay local.
- Compose each export at its own target size. Keep preview guides and controls outside the artwork, and mandatory credits independent of branding. Avoid rendering expansive buffers per animation frame.
- The live site is [GitUniverse on Vercel](https://gituniverse-nine.vercel.app). The GitHub integration builds production from `main`. Start changes on a branch from current `main`, verify locally and open a pull request. Merging into `main` can release the change. Leave the merge and any manual production deployment to the owner unless explicitly authorized.
- Keep the source repository private until the owner approves public visibility. Preserve existing domain and deployment protection settings. Git credentials belong only in the developer's repository management tools.

## Working method

1. Inspect the repo, Node version and available tools. Use the pinned Node 24 release, project-local npm packages and the lockfile. No global installs. Prefer rtk for supported read-heavy commands when installed. If future work needs Python, use uv, ty and Ruff.
2. Define a typed contract and behavior tests first. Reproduce bugs before fixing them. Use strict TypeScript and narrow unknown input at runtime. Handle loading, empty and failed states separately. Avoid coupling the GitHub model to DOM, Canvas or GPU APIs.
3. Keep changes small. Seed generation from stable numeric identities and isolate mutable metrics. Compare renderers with identical inputs, layout, time and viewport. Use checked-in fixtures for ordinary development and testing. Refresh them intentionally and review the diff.
4. Run relevant project checks in order with `npm run typecheck`, `npm run lint`, `npm test`, then `npm run build`. Inspect desktop and narrow views. After building, use `npm run test:browser`, `npm run test:polish` and `npm run test:exports` with local Chrome. Prefer mocked failures over using live quota. Preserve origin-clean export, keyboard access and reduced motion.
5. Prefer original or clearly reusable assets and open-source components. Record the source, rights, required notices and changes in `docs/ASSET_LICENSES.md`. Ship license notices with distributed files. Never infer that a code license also covers an asset.
6. Report important choices, evidence, untested assumptions, failures and verification concisely. Ask before changing public contracts unexpectedly or taking destructive or irreversible actions. Fix failing checks at the source.
