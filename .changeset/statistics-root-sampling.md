---
'@danielsimonjr/mathts-statistics': minor
'@danielsimonjr/mathts-functions': patch
---

Import native statistics kernels from `@danielsimonjr/mathts-statistics` by dropping the former `/kernels` suffix. The root also exports `RankedMin` and `RankedMax`. Sampling factories now live in statistics, with configuration and optional acceleration supplied by functions.
