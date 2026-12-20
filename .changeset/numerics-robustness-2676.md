---
'@danielsimonjr/mathts-functions': patch
---

Fix `nelderMead`/`minimize` stopping early on 1-D problems (#2672) and `loess` returning `NaN` when all neighbours are at the maximum distance, add an optional `padlen` to `filtfilt` and `decimate` for short signals, and route every `welchPSD` option combination through `welchPSDDispatch` (#2673, #2676).
