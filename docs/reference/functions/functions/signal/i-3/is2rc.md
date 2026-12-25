# is2rc

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/linear-prediction/reflection-conversions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/linear-prediction/reflection-conversions.ts)

**Surfaces:** functions export

**Usage**

```ts
is2rc(g: SignalInput): number[]
```

**See Also:** [`ac2poly`](../a/ac2poly.md) · [`ac2rc`](../a/ac2rc.md) · [`lar2rc`](../l/lar2rc.md) · [`lsf2poly`](../l/lsf2poly.md) · [`poly2ac`](../p-1/poly2ac.md) · [`poly2lsf`](../p-1/poly2lsf.md) · [`poly2rc`](../p-1/poly2rc.md) · [`rc2ac`](../r-1/rc2ac.md)
<!-- END GENERATED -->

Reflection coefficients of inverse sine parameters.

## Details

- `is2rc(g)` maps each inverse sine parameter to `sin(π g / 2)`.
- Every parameter must lie within `[-1, 1]`, or the call throws a `RangeError`.

## Examples

### Basic Examples

```ts
is2rc(rc2is([0.5])); // => [0.5]
```

## See Also

[`rc2is`](../r-1/rc2is.md) is the forward map and [`rc2lar`](../r-1/rc2lar.md) is the log-area-ratio parameter set of the same coefficients.
