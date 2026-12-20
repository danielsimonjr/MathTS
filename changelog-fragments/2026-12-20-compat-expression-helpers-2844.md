### Changed

- Delegated the compat expression scope view and the parser-function check to `@danielsimonjr/mathts-expression`, which now exposes `expressionView` and `isExpressionFunction` on a new `./internal` entry point, and removed the identical copies from `compat/src/expression` (#2844).
