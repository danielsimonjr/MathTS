# boxcox1p

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/gamma-zeta/elementary-helpers.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/gamma-zeta/elementary-helpers.ts)

**Surfaces:** functions export

**Usage**

```ts
boxcox1p(x: number, lmbda: number): number
boxcox1p(x: number | Float64Array<ArrayBufferLike>, lmbda: number | Float64Array<ArrayBufferLike>): Float64Array
boxcox1p(x: RealUfuncArg, lmbda: RealUfuncArg): number[]
```

**See Also:** [`boxcoxTransform`](boxcoxTransform.md) · [`cosdg`](../c/cosdg.md) · [`cosm1`](../c/cosm1.md) · [`cotdg`](../c/cotdg.md) · [`ellipkm1`](../e/ellipkm1.md) · [`exp10`](../e/exp10.md) · [`exprel`](../e/exprel.md) · [`factorialk`](../f-g/factorialk.md)
<!-- END GENERATED -->

Elementwise Box-Cox transform of `1 + x`, accurate for `x` near 0.

## Details

- Computed as the Box-Cox transform of `ln(1 + x)`, so the transform of `1 + x` is accurate where `boxcoxTransform(1 + x, lmbda)` loses the `1` in the addition. The inverse transform is [`invBoxcox1p`](../i-1/invBoxcox1p.md).
- `lmbda = 0` returns `ln(1 + x)`; `x <= -1` gives `NaN`.

## Examples

### Basic Examples

```ts
boxcox1p(1e-12, 0.5); // => 9.9999999999975e-13
boxcox1p(1, 0); // => 0.6931471805599453
```

## See Also

[`boxcoxTransform`](boxcoxTransform.md), [`invBoxcox1p`](../i-1/invBoxcox1p.md).
