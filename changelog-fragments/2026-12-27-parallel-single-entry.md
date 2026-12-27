### Changed

- **Breaking change for `mathts-parallel/worker` users.** The parallel package now exposes all pools and helpers at `@danielsimonjr/mathts-parallel`. Node and browser workers ship as internal scripts. Remove `/worker?url` imports and let the pool load its worker automatically, or use the root export `resolveDefaultWorkerScript()`.
