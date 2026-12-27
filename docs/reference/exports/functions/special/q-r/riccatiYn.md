# riccatiYn

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/bessel/lambda-riccati-wright.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/bessel/lambda-riccati-wright.ts)

**Surfaces:** functions export

**Usage**

```ts
riccatiYn(n: number, x: number): ValueDerivativeSequence
```

**See Also:** [`lmbda`](../l/lmbda.md) · [`logWrightBessel`](../l/logWrightBessel.md) · [`riccatiJn`](riccatiJn.md)
<!-- END GENERATED -->

Riccati-Bessel functions of the second kind `x y_k(x)` and their derivatives for `k = 0..n`.

## Details

- This is `scipy.special.riccati_yn(n, x)`: returns `[values, derivatives]`, each of length `n + 1`.
- At `x = 0` order 0 gives `-1` with derivative `0` and every order `k >= 1` is `-Infinity` with derivative `Infinity`. A non-finite `x` gives all `NaN`.
- Upward recurrence from `x y_0 = -cos(x)`; `x < 0` carries the parity: the value flips for odd `k`, the derivative for even.

## Examples

### Basic Examples

```ts
riccatiYn(1, 1)[0][0]; // => -0.5403023058681398
riccatiYn(1, 1)[0][1]; // => -1.3817732906760363
riccatiYn(1, 1)[1][0]; // => 0.8414709848078965
```

## See Also

[`riccatiJn`](riccatiJn.md).
