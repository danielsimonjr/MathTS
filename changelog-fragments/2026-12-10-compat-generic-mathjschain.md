### Changed

- compat: `MathJsChain<TValue>` is generic like mathjs 15.3.0; `done()` returns `TValue`, and `MathJsChain` with no argument stays the open `Chain`. The strict mathjs `testTypes.ts` fixture drops from 187 to 178 diagnostics (Refs #2484, Refs #1855).
- `MathJsChain<T>` now keeps `T` through `format` and number-preserving methods (`add`, `sqrt`, `round`, ...).
