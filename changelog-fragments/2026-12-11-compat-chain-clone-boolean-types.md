### Fixed

- `@danielsimonjr/mathts-compat`: `chain(x).clone()` keeps the held type (`MathJsChain<BigNumber>` for a BigNumber chain), and `boolean(array)` is typed `boolean[]` (the array overload was declared after the catch-all scalar one and could never be selected). Declarations only (Refs #2484, Refs #1855).
