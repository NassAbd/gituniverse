# Public release checklist

The production baseline is `06409f1`, the merge of PR #2. The release candidate adds curated fixtures, static social metadata and CI. The owner controls the merge and the visibility change.

| Item | Status | Evidence or action |
| --- | --- | --- |
| 1. Bundled data | Passed | All four snapshots and 141 planets remain. The build excludes all 104 nonempty third-party descriptions. The 17 retained owner descriptions were reviewed. Local text recognition on 53 documentation images found no matching third-party description passages. [Field inventory](DATA.md#bundled-demos) |
| 2. History and author privacy | Pending owner decision | Earlier commits still expose the previous fixtures and one personal Git address, including on `main`. Future local commits use the owner’s GitHub noreply identity. Resolve the history gate below. |
| 3. Source license | Pending owner decision | Approve the holder, year and original-code scope in the [proposed MIT patch](proposals/original-source.patch), or explicitly choose to publish without a reuse grant. If adopting it, apply the patch and update the README and credits before release. [MIT terms](https://opensource.org/license/mit) |
| 4. Third-party attribution | Passed | Four map files matched the publisher downloads. All three font/icon notices matched the installed packages and the copies in `dist/licenses/`. Realism retains its map credit when the signature is off. Preserve per-asset conditions when redistributing artwork. [Asset inventory](ASSET_LICENSES.md) |
| 5. Production functionality | Passed | On the existing production build, signed-out Chrome loaded all four styles, reopened a copied link, downloaded a 1200 × 630 PNG and reused saved history. Live search made two successful anonymous CORS reads. No console, page or request errors were observed. |
| 6. Production domain | Passed | [HTTPS production](https://gituniverse-nine.vercel.app) served all 17 files from a clean build of `main` byte for byte. Vercel reported Vite, Node 24.x, Hobby and preview SSO. An existing preview redirected a signed-out request to Vercel sign-in. |
| 7. README and documentation | Passed | The Realism hero matched a fresh production capture. The four gallery views share a snapshot, viewport and time. Local document links resolve. [Architecture](ARCHITECTURE.md) · [Gallery](gallery/README.md) |
| 8. CI and tests | Passed | Clean install, TypeScript, lint, 45 unit tests, build, desktop and emulated mobile interactions, and 32 repeatable style–format PNG pairs passed locally. Require a green [CI workflow](../.github/workflows/check.yml) on the final PR revision before merging. |
| 9. Repository visibility | Pending owner decision | GitHub reported Private. Only the owner should change it after the gates below are satisfied. |
| 10. Final public-access verification | Not verified | After the approved merge, check the deployed release commit, both cleaned JSON files and the social image while signed out. After the visibility change, open the repository, README images and any adopted license in a fresh signed-out session. |

## Publication gates

1. **Resolve historical redistribution and privacy.** Keep the repository private until the owner clears distribution of the earlier text and accepts the historical address, or approves remediation. A normal cleanup commit leaves earlier objects accessible. If removal is required, inventory affected branches, tags, PR refs, clones and older deployments. Back up privately and prepare a filtered mirror for review. Verify both contents and commit identities before authorizing any replacement of remote history. Coordinate affected clones and GitHub Support for retained PR or cached data where applicable. Review older Vercel deployments separately. [GitHub remediation guide](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/removing-sensitive-data-from-a-repository)
2. **Record the license choice**, review CI and approve the release PR. After the merge, confirm the production alias serves the merged commit. Open the canonical URL and a shared URL, inspect the curated demos and fetch the Open Graph image directly.
3. **Authorize public visibility** only after these checks. Verify anonymous repository access and the rendered README immediately afterward.

The pattern scan of 113 reachable historical text blobs and 12 commits at baseline found no common credential, private-key, private-host or home-path matches. There were no tags or tracked environment files, dependency directories or build output. The public repository names, IDs, canonical links and synthetic test records were classified as safe to publish. Third-party fixture text required cleanup in the current tree. Historical redistribution, commit identity and the source license require owner decisions. No critical credential exposure was identified by this scan.

Optional follow-up includes testing on physical phones and checking the card in a social network’s preview inspector after deployment. Local browser emulation and image decoding cover layout and file validity. Social networks control their own crops and caches.
