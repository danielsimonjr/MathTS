### Changed

- **Inline event emitter and remove `tiny-emitter` dependency (#1804, DR-3):** replaced the `tiny-emitter` runtime dependency in `@danielsimonjr/mathts-functions` (`functions/src/factories/emitter.ts`) with a closure-backed `Map` emitter preserving `tiny-emitter@2.1.0` registration, snapshot-during-emit, `once`/`off` identity, and strict `this` semantics while keeping listener storage private.
