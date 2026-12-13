# @danielsimonjr/mathts-arithmetic

Standalone arithmetic functions for [MathTS](https://github.com/danielsimonjr/mathts).

This package owns the typed operations and their factory implementations.
The root and the functions package share all 46 bindings by reference.
The internal entry supplies factory creators and the common scope to the host.
Standalone imports support exact reductions, units and matrix operations.

## Install

```sh
npm install @danielsimonjr/mathts-arithmetic
```

## Example

```ts node
import { add, multiply, sqrt } from '@danielsimonjr/mathts-arithmetic';
import { Complex } from '@danielsimonjr/mathts-numbers';

add(1, 2); // 3
multiply(new Complex(1, 2), new Complex(3, 4)); // -5 + 10i
sqrt(9); // 3
```

## What it exports

Core arithmetic: `add`, `subtract`, `multiply`, `divide`, `unaryMinus`, `unaryPlus`, `abs`,
`sign`, `pow`, `sqrt`, `square`, `cube`, `cbrt`, `nthRoot`, `exp`, `log`, `log10`, `log2`,
`log1p`, `expm1`, `round`, `floor`, `ceil`, `fix`, `mod`, `gcd`, `lcm`, `xgcd`, `norm`,
`equal`, `smaller`, `larger`, `smallerEq`, `largerEq`, `compare`, `min`, `max`, `sinh`, `cosh`, `tanh`, `sum`, `mean`, `variance`,
`std`, `dot` and `typedArithmetic`.

## License

MIT (c) Daniel Simon Jr.
