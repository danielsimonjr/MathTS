# lar2rc

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/linear-prediction/reflection-conversions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/linear-prediction/reflection-conversions.ts)

**Surfaces:** functions export

**Usage**

```ts
lar2rc(g: SignalInput): number[]
```

**See Also:** [`ac2poly`](../a/ac2poly.md) · [`ac2rc`](../a/ac2rc.md) · [`is2rc`](../i-3/is2rc.md) · [`lsf2poly`](lsf2poly.md) · [`poly2ac`](../p-1/poly2ac.md) · [`poly2lsf`](../p-1/poly2lsf.md) · [`poly2rc`](../p-1/poly2rc.md) · [`rc2ac`](../r-1/rc2ac.md)
<!-- END GENERATED -->

Reflection coefficients of log-area ratios.

## Details

- `lar2rc(g)` maps each log-area ratio to `tanh(g / 2)`.
- There is no range restriction: the log-area ratios cover the whole plane of stable coefficients in one piece.

## Examples

### Basic Examples

```ts
lar2rc(rc2lar([0.5])); // => [0.5]
```

## See Also

[`rc2lar`](../r-1/rc2lar.md) is the forward map, and [`is2rc`](../i-3/is2rc.md) is the inverse-sine parameter set.
