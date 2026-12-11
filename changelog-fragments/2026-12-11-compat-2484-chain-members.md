### Changed

- compat: `MathJsChain<T>` and typed `chain()` results type every instance method from the first instance overload that accepts the held value and the call arguments, so `chain(12).bigint()`, `chain('12').number()`, `chain(12).unit()`, `chain(matrix).lup()` and similar calls keep their result type through `done()` (strict mathjs 15.3.0 fixture: 172 -> 133 diagnostics) (Refs #2484, Refs #1855).
- compat: `abs` of a Fraction or BigNumber, `round` of a BigNumber, `multiply` of two matrices, `typeOf`, `matrix(number[][])` and `chain(matrix)` keep their result types; `sqrt` of a BigNumber is `BigNumber | Complex` (strict fixture 133 -> 126) (Refs #2484, Refs #1855).
