# ac2rc

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/linear-prediction/reflection-conversions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/linear-prediction/reflection-conversions.ts)

**Surfaces:** functions export

**Usage**

```ts
ac2rc(r: SignalInput): ReflectionResult
```

**See Also:** [`ac2poly`](ac2poly.md) · [`is2rc`](../i-3/is2rc.md) · [`lar2rc`](../l/lar2rc.md) · [`lsf2poly`](../l/lsf2poly.md) · [`poly2ac`](../p-1/poly2ac.md) · [`poly2lsf`](../p-1/poly2lsf.md) · [`poly2rc`](../p-1/poly2rc.md) · [`rc2ac`](../r-1/rc2ac.md)
<!-- END GENERATED -->

Reflection coefficients of an autocorrelation sequence.

## Details

- `ac2rc(r)` runs the Schur recursion on the autocorrelation `r` at the lags `0 … p`.
- The result is `{ k, r0 }`: the reflection coefficients and the zero-lag autocorrelation (the signal power).

## Examples

### Basic Examples

```ts
ac2rc([1, 0.5]).k; // => [-0.5]
```

## See Also

[`ac2poly`](ac2poly.md) gives the prediction polynomial instead, and [`rc2ac`](../r-1/rc2ac.md) reads the autocorrelation back from the reflection coefficients.
