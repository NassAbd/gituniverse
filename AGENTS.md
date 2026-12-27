# GitUniverse engineering guide

## Product boundary

- Keep the experience free, public, responsive, shareable and fully static. All rendering, GitHub reads and export must work in the browser. No backend, database, authentication, token, API key, paid service, product LLM or recurring cost.
- Use only public GitHub data. Keep requests anonymous, load only needed fields, use serial pagination and respect rate-limit and retry headers. Never embed secrets in code, fixtures, logs or the client bundle.
- The owner is the star and each public repository is a planet. Keep zero-repo, fork, archived and missing-language cases first-class. Make subsets explicit and preserve a route to inspect every repo.
- Prefer a memorable, readable result achievable in one or two evenings. Prioritize image quality, interaction and export over feature count. The owner chooses the final art and renderer. Run 01 is a laboratory, not that decision.
- Keep experiments local. Do not deploy or publish without an explicit request.

## Working method

1. Inspect the repo, Node version and available tools. Use the pinned Node 24 release, project-local npm packages and the lockfile. No global installs. Prefer rtk for supported read-heavy commands when installed. If future work needs Python, use uv, ty and Ruff.
2. Define a typed contract and behavior tests first. Reproduce bugs before fixing them. Use strict TypeScript and narrow unknown input at runtime. Handle loading, empty and failed states separately. Avoid coupling the GitHub model to DOM, Canvas or GPU APIs.
3. Keep changes small. Seed generation from stable numeric identities and isolate mutable metrics. Compare renderers with identical inputs, layout, time and viewport. Use checked-in fixtures for ordinary development and testing. Refresh them intentionally and review the diff.
4. Run relevant project checks in order with `npm run typecheck`, `npm run lint`, `npm test`, then `npm run build`. For visual changes inspect desktop and narrow views. Run `npm run lab:check` after building when Chrome is available. Preserve origin-clean export, keyboard access and reduced motion.
5. Prefer original or clearly reusable assets and open-source components. Record the source, rights, required notices and changes in `docs/ASSET_LICENSES.md`. Ship license notices with distributed files. Never infer that a code license also covers an asset.
6. Report important choices, evidence, untested assumptions, failures and verification concisely. Ask before changing public contracts unexpectedly or taking destructive or irreversible actions. Fix failing checks at the source.
