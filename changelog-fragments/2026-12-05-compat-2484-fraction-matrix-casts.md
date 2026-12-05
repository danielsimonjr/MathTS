### Changed

- Replace `fraction`, `matrix`, and `sparse` type assertions in `compat/src/shims.ts`, `compat/src/mathjs-compat-fraction.ts`, and `compat/src/compat-matrix-factory.ts` with overload-typed factories, `Reflect.apply`, and widened `unknown[]` sparse input sanitization (#2484).
