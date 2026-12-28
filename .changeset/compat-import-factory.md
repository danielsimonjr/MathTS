---
'@danielsimonjr/mathts-compat': patch
---

Pass the compatibility instance's typed dispatcher and loader directly to `importFactory`. TypeScript now checks both arguments without the previous `as never` casts (#3171).
