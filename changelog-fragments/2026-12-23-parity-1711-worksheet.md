### Added

- **Mathcad worksheets (#1711):** `worksheet()` in functions and `createWorksheet` in expression run a text of regions with `:=` and global definitions, range variables, programs and loops with local variables, `try … on error`, `ORIGIN`, `TOL` and `CTOL`, the operators `∑ ∏ ∫ ∂ lim f'(x) →`, `include` and a trace from an error back to its origin. `parse(text, { worksheet: true })` reads the notation; the default grammar does not change.
- **Expression definitions without `unsafe` (#1711):** the option `{ definitions: true }` lets `evaluate`, `compileExpression` and `parser` take assignments and function definitions and keeps every other check.
- **Numbers, text and tables (#1711):** `derivativeNumeric`, `definiteIntegral`, `symbolicEvaluate`, `formatDMS`, `formatFeetInches`, `formatClockTime` and their parsers, `readCsv`, `writeCsv`, `readPrn`, `writePrn`, `unitTable`, the units `barrel`, `carat` and `micron`, and the `format` options `complex: 'polar'`, `imaginaryUnit: 'j'` and `fraction: 'mixed'`.

### Fixed

- **Unit names in expressions (#1711):** `evaluate('1 slug')`, `1 bbl`, `1 barrel`, `1 carat`, `1 micron` and `1 coulomb` give the unit, not the scipy constant of the same name. compat no longer reads `slug`, `barrel`, `carat`, `micron`, `mach` and the other scipy constants, as in mathjs 15.3.0.
- **`limit` at infinity (#1711):** limits such as `log(x)`, `(1 + 1/x)^x` and `sin(x)/x` at `±Infinity` are exact or `NaN` for an oscillation; before, one sample at 1e8 gave the value.
- **`compileExpression` options (#1711):** `definitions`, `safe` and `policy` are read when `unsafe` is absent.
- **Units with the name of a function (#1711):** `evaluate('5 min')`, `1 degree`, `1 cwt`, `1 sec`, `60 km/min` and `1 h to min` threw, because the name gave the function. As an operand of `*`, `/`, `^` or `to`, the name is now the unit. `min(2, 3)` stays the function, a variable with the name wins, and compat stays equal to mathjs.
- **Logarithmic levels in expressions (#1711):** `evaluate('2 dBm')` was 4.01 dBm and `2 dB` was 2.52, because the number multiplied the power. A number times `dB`, `dBm`, `dBW` or `Np` is now that level.
- **Error text (#1711):** `add` of a quantity and a number says that one of them has no unit; before, it said "Too few arguments".
