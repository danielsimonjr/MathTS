# #2682 slice 17 challenge (PR #2734)

Refs #2682, Refs #1855

Scope: `git diff origin/main...HEAD` (4 files, type-only import rewrite in `functions/src/factories/{index,evaluate}.ts`, baseline -2 lines, fragment).

Checks run:

- Forbidden patterns / closing keywords in diff, title, body, commits: none.
- `dist/factories/{index,evaluate}.d.ts` keep `../../types/...` specifiers; from `dist/factories/` they resolve to `functions/types/`, which is in package `files`. Same pattern `typed/public-type-exports.ts` already ships.
- `node tools/test/functions-layers.mjs`: factoriesImportsTyped 7, layerImportsComposite 16, rest 0 (matches state).
- PR CI: all pass (2 skipping: bun.lock regen, oracle — conditional jobs).
- No runtime change, so no mathjs 15.3.0 behaviour probe can diverge; no failing test applicable.

Findings:

- F1 (low, doc/checker gap) `functions/ARCHITECTURE.md` and `tools/test/functions-layers.mjs:5-14`: neither declares `functions/types/*.d.ts` as a layer or allowed dependency. The checker reads `dependency-graph.json` over `src/` only, so imports of `../../types/` from any layer are invisible to enforce mode. Acceptable for type-only declaration files, but PR 14 docs should state it explicitly.
  - **Fixed** (reviewer pass): `functions/ARCHITECTURE.md` Boundary rules now state that `functions/types/*.d.ts` is an allowed type-only dependency of every layer and that the checker does not see it; `tools/test/functions-layers.mjs` header says the same.

Remaining on #2682 (unchanged): 7 factoriesImportsTyped + 16 layerImportsComposite edges, then enforce mode + docs (PR 14).
