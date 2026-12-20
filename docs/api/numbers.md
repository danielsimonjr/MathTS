# @danielsimonjr/mathts-numbers API Reference

Numeric types and BigNumber kernels for MathTS.

numbers depends on core. Its root entry re-exports the core numeric types Complex, Fraction and BigNumber with their guards and constants. It is not only a re-export: the ./internal entry owns decimalPower, nativeRationalPower and decimalTrig, the decimal power and trigonometric kernels built on core/src/decimal/. @danielsimonjr/mathts-compat calls those kernels through @danielsimonjr/mathts-numbers/internal and does not depend on decimal.js at runtime.

- **Package:** `@danielsimonjr/mathts-numbers` 0.2.2
- **Directory:** `numbers/`
- **Dependencies:** `mathts-core`
- **Entry points:** `.`, `./internal`, `./package.json`

## Installation

```bash
npm install @danielsimonjr/mathts-numbers
```

## Exports

25 exported names, read from the built entry of this package.

### class (3)

`BigNumber`, `Complex`, `Fraction`

### function (4)

`bignumber`, `isBigNumber`, `isComplex`, `isFraction`

### object (18)

`BIGNUMBER_E`, `BIGNUMBER_LN10`, `BIGNUMBER_LN2`, `BIGNUMBER_NEG_ONE`, `BIGNUMBER_ONE`, `BIGNUMBER_PI`, `BIGNUMBER_TEN`, `BIGNUMBER_ZERO`, `COMPLEX_NEG_ONE`, `COMPLEX_ONE`, `COMPLEX_ZERO`, `FRACTION_HALF`, `FRACTION_NEG_ONE`, `FRACTION_ONE`, `FRACTION_QUARTER`, `FRACTION_THIRD`, `FRACTION_ZERO`, `I`

## Exports of `./internal`

3 exported names, read from the built entry of this package.

### function (3)

`decimalPower`, `decimalTrig`, `nativeRationalPower`

## See also

- [numbers/README.md](../../numbers/README.md) — package README
- [API index](./README.md)
