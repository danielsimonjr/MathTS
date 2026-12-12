# Challenge: #2682 slice 24 (PR #2753, native moments)

Refs #2682, Refs #1855. Audited `git diff origin/main...484be80ce`.

## Checks

- Body diff of `moment`/`skewness`/`kurtosis`/`rankdata`/`centralMoment`/`momentInput` vs removed composite code: verbatim (only `export` added to `centralMoment`).
- No remaining importer of these names from `composite/descriptive-stats.ts` (rg).
- Forbidden patterns / closing keywords in diff, commit and PR body: none.
- Bundle budget, tolerances, tests: untouched. Export lock unchanged (5712). CI: 11 success, 2 skipped.
- None of the four names exists in mathjs 15.3.0, so compat parity is not affected.

## Findings

- F1 (low, process): `functions/src/native/stats/moments.ts` is created by copy+delete in the same commit as the import edits, against the issue rule "moves first, edits never in the same commit (git mv, then import rewrite)". Blame history of the moved code is lost. No behaviour impact.
- F2 (nit): `functions/src/composite/descriptive-stats.ts:740` comment line now exceeds the surrounding wrap width (prettier accepted it).

No behavioural gap found; no failing test added.
