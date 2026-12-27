# ynpZeros

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/bessel/bessel-y-derivatives-zeros.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/bessel/bessel-y-derivatives-zeros.ts)

**Surfaces:** functions export

**Usage**

```ts
ynpZeros(n: number, nt: number): number[]
```

**See Also:** [`SphericalHankelH1`](../s-1/SphericalHankelH1.md) · [`SphericalHankelH2`](../s-1/SphericalHankelH2.md) · [`wrightBessel`](../w/wrightBessel.md) · [`y0Zeros`](y0Zeros.md) · [`y1Zeros`](y1Zeros.md) · [`y1pZeros`](y1pZeros.md) · [`ynZeros`](ynZeros.md) · [`yvp`](yvp.md)
<!-- END GENERATED -->

The first `nt` positive zeros of the derivative `Y_n'(x)`, in ascending order.

## Details

- This is `scipy.special.ynp_zeros(n, nt)` as an array. For `n = 0` the derivative is `-Y_1`, so the first zero equals the first zero of `Y_1`.
- The zeros interlace the zeros of `Y_n`; the bisection-plus-Newton solver keeps each root inside its interlacing bracket.

## Examples

### Basic Examples

```ts
ynpZeros(0, 1)[0]; // => 2.1971413260310166
```

## See Also

[`ynZeros`](ynZeros.md), [`yvp`](yvp.md).
