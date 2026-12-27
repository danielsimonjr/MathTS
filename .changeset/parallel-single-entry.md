---
'@danielsimonjr/mathts-parallel': minor
---

**Breaking change.** Import pools and helpers from `@danielsimonjr/mathts-parallel`. The pool loads its bundled worker automatically. Remove imports of `@danielsimonjr/mathts-parallel/worker` (including Vite's `/worker?url`) and omit `workerScript` or call `await resolveDefaultWorkerScript()` from the root package.
