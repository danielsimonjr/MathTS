# Challenge: #2682 slice 16 (PR #2730, CAS polynomial leaves into `typed/`)

Refs #2682, Refs #1855

Audit of `git diff origin/main...HEAD` (commits 20e2a51fe move-only, 8e85a5a74 import rewrite).

- Move commit is pure renames (5 files, 0 insertions/deletions); edits are in the second commit.
- No forbidden casts/ignores/`.skip(`; no closing keywords in title, body or commits.
- `realRoots`/`sturm*`/`descartesSignChanges`/`isolateRealRoots` moved from the `cas/` barrel to the `typed/` barrel; both are re-exported by `functions/src/index.ts`, so the public surface is unchanged (export lock OK per coder; built dist probe returns the same values as before).
- No bundle-budget, wall-clock, tolerance or test-expectation changes. No compat-visible change (these are not mathjs functions).

## Findings

- F1 (nit, `functions/src/typed/index.ts`): the comment calls `real-roots.ts` "a leaf of `algebra.ts`", but `real-roots.ts` imports `polyval` from `algebra.ts` and `algebra.ts` does not import it. Wording only; no failing test is possible. **Fixed** (reviewer): comment now says it builds on `polyval` from `algebra.ts`.

No behavioural gaps found; no failing tests added.
