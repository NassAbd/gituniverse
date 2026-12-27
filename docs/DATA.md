# Public profiles and local history

[GitHub transport](../src/github.ts) and [profile storage](../src/profiles.ts) share a small validated metadata model. A demonstration snapshot is a separate local JSON file. The profile cache contains only results from real searches and refreshes.

## Bundled demos

The four curated snapshots cover an empty account, a small account, the owner’s portfolio and a dense system. Keeping the original IDs makes the gallery and historical visual comparisons reproducible. Opening a demo reads a static file. A submitted live search reads GitHub and can show newer or more complete information.

| Snapshot fields | Consumers |
| --- | --- |
| Account ID, login, public repository count | Seed the star, identify and navigate the demo, validate the fixture count, label the view and exports. |
| Repository ID, language, size, stars, forks, archived flag | Generate, color, size and rank planets. The inspector displays language, counts and status. |
| Name, canonical URL, fork flag, creation and push dates | Label and sort the view, navigate to the project, distinguish forks and show dates. Exported labels and statistics use the selected subset. |
| Description | Inspector text only. All 104 nonempty descriptions from third-party accounts were removed. The 17 remaining descriptions belong to non-fork projects on the owner's account. |

The snapshot test checks that third-party and fork descriptions are empty. The fixture refresh script applies the same rule before writing. Review owner text on every refresh. Synthetic records exercise long descriptions in browser tests. Live responses may include descriptions and metadata-update dates. Neither is required to reproduce the artwork.

## Requests

- Search accepts a username, an @handle or a single GitHub profile URL. It trims surrounding whitespace, strips the optional URL or @ prefix and checks for a conventional personal GitHub handle of at most 39 letters, digits and internal single hyphens. The client always constructs the API path itself. It sends no credentials or referrer.
- A fresh lookup calls [Get a user](https://docs.github.com/en/rest/users/users#get-a-user). A zero-repo account needs no list request. Otherwise the app loads [owned public repositories](https://docs.github.com/en/rest/repos/repos#list-repositories-for-a-user) in the API's default name order, 100 per page. It follows [next-page links](https://docs.github.com/en/rest/using-the-rest-api/using-pagination-in-the-rest-api) only on the GitHub API origin and the expected owner path. A three-page ceiling bounds a lookup at four requests. Sorting affects the loaded subset only.
- Each page must validate before adding any of it to the result. The app allows missing language, description and dates. It rejects duplicate IDs, malformed counters, nonpublic visibility and links outside the expected GitHub repository. An interrupted later page keeps the already validated records with a warning. A more complete saved result takes precedence over an interrupted refresh. Timestamps record retrieval time in Unix milliseconds.
- Each GET has a 20-second timeout. Identical concurrent searches share the in-flight task. Superseding a search cancels the previous request and prevents late responses from entering history. The app never automatically retries requests.

The static host serves the application and its demo files. A live lookup sends the requested handle to GitHub from the visitor’s browser. The application stores history on that browser and includes no analytics SDK. Hosting and API providers handle their own request logs.

## Storage

The versioned `gituniverse:profiles:v1` localStorage record stores up to 20 entries ordered by most recent use. Cache lookups ignore case. A record contains the normalized profile, public repository metadata, retrieval time and partial-result flags. Refreshing a saved account bypasses the 24-hour default freshness period. Explicit history selection stays local even after expiry. Opening an expired account through search or a shared link attempts a refresh and can fall back to a dated saved copy with a warning.

Corrupt entries are skipped on load. If the origin exceeds its storage quota, the newest fitting entries persist. When storage is unavailable, the open tab can still reuse results in memory. Clearing history removes only the application key and cancels pending requests. Browser tabs do not synchronize their in-memory copies. The cache contains no rendered artwork, query URLs or account credentials.

## Rate limits

GitHub [documents a primary anonymous limit](https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api) of 60 requests per hour per originating IP. This allowance can be shared across users, tabs and browsers. Local caching reduces repeated calls without reserving quota. The app [requests pages serially](https://docs.github.com/en/rest/using-the-rest-api/best-practices-for-using-the-rest-api). It records available limit, remaining, reset and retry headers from the responses themselves.

A remaining quota of zero pauses new requests until the reset time. HTTP 403 and 429 trigger a conservative pause, even when a refusal may have another cause. The app waits at least as long as any supplied Retry-After delay and applicable reset. With neither usable hint the local pause lasts one minute. This guard lasts in the active app instance. The user can continue viewing cached accounts and demonstrations.

## Repeatable checks

Run `node --test tests/github.test.ts tests/profiles.test.ts` without network access. The suite uses fixture records, a fake clock, simulated storage and mocked HTTP responses. The primary and secondary rate-limit checks deliberately avoid consuming live quota. For the historical live CORS and pagination probes, see [Run 01 evidence](TECHNICAL_RESEARCH.md#public-github-data).

## Sort preference and older records

Run 02.1 adds optional `pushed_at` to the normalized model. Demos include creation and push timestamps joined from the public owned-repository list by numeric ID. Earlier saved profiles still load and gain push dates on refresh. Changing order sorts only loaded records and costs zero requests. The separate `gituniverse:sort` preference holds a validated criterion. An explicit valid URL criterion takes precedence.
