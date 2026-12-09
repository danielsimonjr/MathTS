### Added

- **compat public type names (Refs #1855, Refs #2484):** the 23 type names mathjs 15.3.0 exports and compat omitted (`MathJsStatic`, `MathJsChain`, `FormatOptions`, `ParseOptions`, `SimplifyOptions`, and the unit, fraction, factory, and node constructor types) are now importable from `@danielsimonjr/mathts-compat`. Each name aliases an existing native type. `MathJsInstance` stays an interface. `MathJsStatic` is that interface.
