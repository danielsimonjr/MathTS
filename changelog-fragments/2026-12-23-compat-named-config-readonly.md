### Fixed

- **Named compatibility `config` inside expressions:** `evaluate`, `compile`, and `parser` on the shared default instance now refuse `config({...})` with the MathJS read-only message, so a later caller keeps the same settings. `create(all)` instances still accept `config` updates from an expression.
