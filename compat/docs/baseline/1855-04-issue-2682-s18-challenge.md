# Challenge: item 04 (#2682) slice 18 — factories read fractionPart from shared/

Refs #2682, Refs #1855

Diff audited: `git diff origin/main...626c5e5bc` (5 files). Body of `fractionPart` moved verbatim
from `functions/src/typed/fraction-parts.ts` to `functions/src/shared/fraction-part.ts`;
only import paths changed. No forbidden casts/ignores/skips, no budget or tolerance edits,
no changed expected values, Refs-only references.

Checks:

- `node tools/test/functions-layers.mjs`: factoriesImportsTyped 6, sharedImportsLayer 0
  (the new shared file imports only `shared/sparse-adapter`, core and `arithmetic/fraction-num`).
- No remaining importer of `fractionPart` from `typed/`; compat reaches it through
  `factory_compatBridge.fractionPart` (still exported by `factories/index.ts`).
- Probes, pinned mathjs 15.3.0 vs compat dist, `num`/`den`: bignumber('0.25'), fraction(-3,4),
  true, [fraction(1,3)], matrix([bignumber(0.5)]) — all identical.

Findings: none (F0). Remaining on #2682: plan steps up to PR 14 (6 factoriesImportsTyped,
16 layerImportsComposite, then --enforce).
