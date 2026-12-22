---
'@danielsimonjr/mathts-functions': patch
---

Remove the unused `bignumber.js` runtime dependency from `@danielsimonjr/mathts-functions` by switching the remaining type-only `BigNumber` imports in `pinv` and `sqrtm` to `@danielsimonjr/mathts-core` (DR-5, #1804).
