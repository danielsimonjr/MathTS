---
'@danielsimonjr/mathts-statistics': minor
'@danielsimonjr/mathts-functions': patch
---

Merge `@danielsimonjr/mathts-statistics-kernels` into `@danielsimonjr/mathts-statistics`. The native statistics kernels now live in `statistics/src/` and are exported from the new `@danielsimonjr/mathts-statistics/kernels` subpath, which `@danielsimonjr/mathts-functions` and the statistics facade import. `@danielsimonjr/mathts-statistics` depends on `@danielsimonjr/mathts-functions` as a peer dependency. The `@danielsimonjr/mathts-statistics-kernels` package is removed from the workspace.
