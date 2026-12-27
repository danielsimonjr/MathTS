# riccatiJn

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/bessel/lambda-riccati-wright.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/bessel/lambda-riccati-wright.ts)

**Surfaces:** functions export

**Usage**

```ts
riccatiJn(n: number, x: number): ValueDerivativeSequence
```

**See Also:** [`lmbda`](../l/lmbda.md) · [`logWrightBessel`](../l/logWrightBessel.md) · [`riccatiYn`](riccatiYn.md)
<!-- END GENERATED -->

Riccati-Bessel functions of the first kind `x j_k(x)` and their derivatives for `k = 0..n`.

## Details

- This is `scipy.special.riccati_jn(n, x)`: returns `[values, derivatives]`, each of length `n + 1`.
- `x = 0` gives all values `0` and a derivative `1` at order 0; a non-finite `x` gives all `NaN`. `x < 0` carries the parity: `x j_k(x)` is odd for even `k` and vice versa.
- Upward recurrence runs while `k < x`; above the turning point the next ratio comes from its continued fraction (Miller's algorithm), so the values stay stable at large `n`.

## Examples

### Basic Examples

```ts
riccatiJn(1, 1)[0][0]; // => 0.8414709848078965
riccatiJn(1, 1)[1][0]; // => 0.5403023058681398
```

### Scope

```ts
riccatiJn(1, 1)[0].length; // => 2
```

## See Also

[`riccatiYn`](riccatiYn.md).
