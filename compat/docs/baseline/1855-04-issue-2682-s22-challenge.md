# Challenge: #2682 slice 22 (PR #2746, decimate moved into composite)

Refs #2682, Refs #1855

Scope audited: `git diff origin/main...b9808bde0` (7 files, pure move of `decimate`
from the spectral peaks module (now `signal/spectral-peaks.ts`) to `composite/signal-filter-extra.ts`).

Checks:

- Body is byte-identical to the removed one (same order 4, cutoff `min(0.8/q, 0.99)`,
  same error text); exports re-pointed in `composite/index.ts` and
  `typed/expression-eval-barrel.ts`; `native/index.ts` drops it; no other importer.
- Built `functions/dist`: `decimate(x40, 3)` length 14, `q = 1` copy, `q` in
  {0, 1.5, -1} throws `decimate: q must be a positive integer`; short input still
  throws the pre-existing `filtfilt` padlen error.
- mathjs 15.3.0 has no `decimate`; compat parity surface unchanged
  (`export-lock.json` entry unchanged; no generated-name diff).
- Hard rules: no forbidden casts/skips, no closing keywords, no budget or
  tolerance edits; baseline 17 -> 16 matches the removed edge.

Findings: none (F0). No failing test added: there is no behaviour difference to pin.
Remaining on #2682 is as listed in the state file (16 baseline violations, then PR 14).

## Reviewer (pass 3)

No findings to fix (F0 confirmed). Re-checked the diff for forbidden patterns and
closing keywords (none), merged `origin/main`, re-ran build, layer check, targeted
tests, typecheck and prepush on the merged head.
