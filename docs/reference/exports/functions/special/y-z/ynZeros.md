# ynZeros

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/bessel/bessel-y-derivatives-zeros.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/bessel/bessel-y-derivatives-zeros.ts)

**Surfaces:** functions export

**Usage**

```ts
ynZeros(n: number, nt: number): number[]
```

**See Also:** [`SphericalHankelH1`](../s-1/SphericalHankelH1.md) · [`SphericalHankelH2`](../s-1/SphericalHankelH2.md) · [`wrightBessel`](../w/wrightBessel.md) · [`y0Zeros`](y0Zeros.md) · [`y1Zeros`](y1Zeros.md) · [`y1pZeros`](y1pZeros.md) · [`ynpZeros`](ynpZeros.md) · [`yvp`](yvp.md)
<!-- END GENERATED -->

The first `nt` positive zeros of `Y_n(x)`, in ascending order.

## Details

- This is `scipy.special.yn_zeros(n, nt)` as an array. The order `n` must be a non-negative integer; `BesselYZero` gives a single zero, also for a real order.
- The zeros come from Newton refinement of an asymptotic start, one per call of the underlying zero routine.

## Examples

### Basic Examples

```ts
ynZeros(3, 2)[0]; // => 4.527024661149644
ynZeros(3, 2)[1]; // => 8.09755376286049
```

## See Also

[`BesselYZero`](../b/BesselYZero.md), [`ynpZeros`](ynpZeros.md).
