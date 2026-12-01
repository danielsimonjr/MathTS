### Added

- **Function-valued parameters (#1879):** a parameter of an expression function can be called and shadows a scope or math function of the same name, the innermost definition first (`twice(func, x) = func(func(x))`; `twice(square, 2)` is 16; `nd(f, x)` calls its argument, not a scope `f`). A call of a parameter refuses a host function, a class constructor and a denylisted function (`evaluate`, `parse`, `import`, ...), because host code may pass any value.
- **Radix literals (#1879):** `0b1.1`, `0o1.4`, `0x1.8` (1.5) and the word-size suffix `0xffi8` (-1, two's complement) evaluate under every `config.number`, exactly (Fraction 3/2, BigNumber, bigint for an integer literal). `number`, `fraction` and `bignumber` read the same text through one reader (core `readRadixLiteral`), so `number("0b11111111i8")` is -1 and `format(x, { notation, wordSize })` reads back.

### Changed

- **Breaking: expression method calls are default-deny (#1874).** A method whose name starts with `_` is not callable on any receiver (`M._fit`, `M._setSubset`). On a matrix, Unit, Complex, Fraction, BigNumber, ResultSet, Array, typed array and Tensor only the methods listed in `docs/expressions/security.md` are callable; matrix mutators (`set`, `resize`, `reshape`, `subset`, `swapRows`) and storage views (`valueOf`, `toNative`) are refused. An Array mutator (`a.push(x)`, `a.sort()`) is refused by the `evaluate` validator unless `{ unsafe: true }`, like assignment.
- **Breaking: `partitionSelect` leaves its argument unchanged (#1879):** it reordered an Array (and the storage of a matrix) in place, as mathjs does, so an expression reordered the caller's scope variable. `sort` still sorts an Array in place; that change waits for the compat refactor (#1868).

### Fixed

- **A malformed radix literal is a `ParseError` with its position (#1879):** `0x1p3`, `0xffn`, `0x1ffi8` evaluated to NaN.
- **`kolmogorovSmirnov2Test` of a nested array never returned (#1874):** the samples are checked to be lists of numbers, and the merge walk is bounded.
