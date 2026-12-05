### Changed

- Remove all remaining `as X` / `as unknown as` type assertions in `compat/src/shims.ts` (complex, trig/inverse-trig, unary fraction predicates, complex projections, matrix helpers, `identity`/`zeros`/`ones`, `size`, and `isDecimalJsInstance`) using overload-typed wrappers, `withTypedSurface`, `Reflect.apply`, and runtime type guards (#2484).
