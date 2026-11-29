---
'@danielsimonjr/mathts-core': minor
'@danielsimonjr/mathts-functions': minor
---

Native mathjs 15.3.0 parity (#1818–#1824). `functions` exports the mathjs matrix-subscript class as `MatrixIndex` (#1818), and its public `config()` translates the deprecated `epsilon` key to `relTol` / `absTol` (#1819). The 63 `create*` names of `functions` (`createAbs` … `createXgcd`) are now lazy mathjs-shaped factories instead of aliases of the constructed `factory_*` functions: `createAbs(scope)` returns the function, so a direct `createAbs(-2)` must become `abs(-2)` or `factory_abs(-2)` (#1821). `core` exports `factory` (#1820) and `PartitionedMap` / `ObjectWrappingMap` (#1822) from the package root. `docs/migration-guide.md` records what stays on compat (#1823) and the intentional native differences (#1824).
