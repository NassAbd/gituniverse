# Run 02.1 · Menus, repository order and inspection

## Menus

The profile selector already used a custom disclosure. Sort and format opened native select menus. All three now use the same anchored, scrollable top-layer popover. Sort and format expose listbox options. The profile menu exposes radio items for profiles and ordinary actions for refresh and clear. The existing style buttons, repository catalog, About and export switches retain their original semantics.

Use arrows, Home, End or type the beginning of an option to move focus. Enter or Space activates the focused option. Escape restores focus to the trigger. Tab and outside clicks dismiss the panel. Menus open toward available space and respect the viewport edges.

[Profile](profile.jpg) · [Sorting](sorting.jpg) · [Export format](format.jpg)

## Sorting

The Run 02 viewer disabled both date options on all four demos because their fixtures lacked dates. It also replaced the chosen sort with Most starred. Live data used the metadata update timestamp. Run 02.1 reads the latest push from the same public repository response. A one-time metadata lookup matched creation and push timestamps to all 141 bundled repositories by ID. The original snapshots' other fields were preserved.

| Display order | Data |
| --- | --- |
| Recently updated | Latest non-null push first |
| Most starred | Most stargazers first, retaining the existing forks, seed and ID tie-break |
| Newest first / Oldest first | Creation timestamp descending / ascending |
| Largest first | Reported repository size descending |
| Most forked | Received fork count descending |
| Alphabetical | Case-insensitive repository name ascending |

All other ties use ascending numeric repository ID. Missing dates sort last. Old saved profiles gain push dates on manual or expired-cache refresh. A valid shared URL order wins, followed by the last manually selected preference, then Recently updated. The slider and Studio use the newly ordered subset. An inspected repository keeps its selection if it still belongs to that subset. Sorting uses zero network requests.

## Inspector measurements

The panel stays on the right on desktop. Its footer has fixed grid tracks and its description and dates scroll together. Long names occupy up to two lines with the full name available in the heading and title. Portrait phones use a bottom sheet above the toolbar. When the selected planet intersects the inspector, the foreground moves just enough to expose it. The star field stays in place. Reduced motion applies the offset immediately. On very small screens other planets can leave the visible area during this adjustment.

At 1440 × 900 the original Next button moved between x = 274.27 and 1348.73 and y = 586.72 and 625.09 over eight planets. The revised card measured 306 × 440 CSS pixels. Previous stayed at (1293.73, 639.09) and Next at (1343.73, 639.09). Both were 44 × 44. Clicking the same Next coordinates advanced through all eight. Separate checks used a 93-character name, an empty description and a scrollable 1,200-character description.

[Original inspector](before-inspector.jpg) · [Description](description.jpg) · [Empty description](empty-description.jpg) · [Planet across the universe](opposite-side.jpg) · [Previously obscured planet](camera.jpg) · [Mobile inspector](mobile.jpg)

## Verification

Run the standard typecheck, lint, test and build scripts, then `npm run test:browser`, `npm run test:polish` and `npm run test:exports`. Add `-- --capture` to the polish script to refresh these screenshots. Mobile evidence uses Chrome emulation. The 32 PNG checks cover every style and format at exact dimensions and compare bytes after recomposition.
