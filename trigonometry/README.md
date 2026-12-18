# @danielsimonjr/mathts-trigonometry

Standalone trigonometry for [MathTS](https://github.com/danielsimonjr/mathts).

This package owns the typed operations and their factory creators. It uses core
for scalar types and dispatch, and matrix for dense and sparse collections.
The root entry exposes the same function objects as the full MathTS library.
The `./internal` entry supplies factory creators to the library.

## Install

```sh
npm install @danielsimonjr/mathts-trigonometry
```

## Example

```ts node
import { sin, cos, asin } from '@danielsimonjr/mathts-trigonometry';

sin(Math.PI / 2); // 1
cos(0); // 1
asin(1); // π/2
```

## What it exports

`sin`, `cos`, `tan`, `csc`, `sec`, `cot`, `asin`, `acos`, `atan`, `atan2`, `acsc`, `asec`, `acot`, `asinh`, `acosh`, `atanh`, `toRadians`, `toDegrees`, `hypot` (plus the `typedTrigonometry` bundle).

## License

MIT (c) Daniel Simon Jr.
