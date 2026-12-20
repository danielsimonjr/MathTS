# @danielsimonjr/mathts-trigonometry API Reference

Typed trigonometric functions for MathTS.

trigonometry depends on core and matrix. Its root entry exports the typed trigonometric functions, angle conversion, hypot, and the typedTrigonometry dispatch object. The functions package imports those bindings and uses the factory creators from ./internal. The hyperbolic sinh, cosh and tanh live in arithmetic.

- **Package:** `@danielsimonjr/mathts-trigonometry` 0.2.4
- **Directory:** `trigonometry/`
- **Dependencies:** `mathts-core`, `mathts-matrix`
- **Entry points:** `.`, `./internal`, `./package.json`

## Installation

```bash
npm install @danielsimonjr/mathts-trigonometry
```

## Exports

20 exported names, read from the built entry of this package.

### function (19)

`acos`, `acosh`, `acot`, `acsc`, `asec`, `asin`, `asinh`, `atan`, `atan2`, `atanh`, `cos`, `cot`, `csc`, `hypot`, `sec`, `sin`, `tan`, `toDegrees`, `toRadians`

### object (1)

`typedTrigonometry`

## Exports of `./internal`

47 exported names, read from the built entry of this package.

### function (46)

`acos`, `acosh`, `acot`, `acsc`, `asec`, `asin`, `asinh`, `atan`, `atan2`, `atanh`, `cos`, `cot`, `createAcos`, `createAcosh`, `createAcot`, `createAcoth`, `createAcsc`, `createAcsch`, `createAsec`, `createAsech`, `createAsin`, `createAsinh`, `createAtan`, `createAtan2`, `createAtanh`, `createCos`, `createCosh`, `createCot`, `createCoth`, `createCsc`, `createCsch`, `createSec`, `createSech`, `createSin`, `createSinh`, `createTan`, `createTanh`, `createTrigUnit`, `csc`, `factoryAtan2`, `hypot`, `sec`, `sin`, `tan`, `toDegrees`, `toRadians`

### object (1)

`typedTrigonometry`

## See also

- [trigonometry/README.md](../../trigonometry/README.md) — package README
- [API index](./README.md)
