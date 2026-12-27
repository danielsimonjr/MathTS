# boxcoxTransform

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/gamma-zeta/elementary-helpers.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/gamma-zeta/elementary-helpers.ts)

**Surfaces:** functions export

**Usage**

```ts
boxcoxTransform(x: number, lmbda: number): number
boxcoxTransform(x: number | Float64Array<ArrayBufferLike>, lmbda: number | Float64Array<ArrayBufferLike>): Float64Array
boxcoxTransform(x: RealUfuncArg, lmbda: RealUfuncArg): number[]
```

**See Also:** [`boxcox1p`](boxcox1p.md) · [`cosdg`](../c/cosdg.md) · [`cosm1`](../c/cosm1.md) · [`cotdg`](../c/cotdg.md) · [`ellipkm1`](../e/ellipkm1.md) · [`exp10`](../e/exp10.md) · [`exprel`](../e/exprel.md) · [`factorialk`](../f-g/factorialk.md)
<!-- END GENERATED -->

Elementwise Box-Cox transform `(x^lmbda - 1) / lmbda`, or `ln(x)` at `lmbda = 0`.

## Details

- Computed through the logarithm as `(exp(lmbda * ln(x)) - 1) / lmbda`, so it is stable in both tails: a large `lmbda * log(x)` is folded into an exponential-minus-correction form that stays finite.
- `lmbda = 0` returns `ln(x)`, the limit of the transform; the transition has a width of `1e-19`.
- `x < 0` gives `NaN`. Accepts numbers, number arrays and `Float64Array` for both arguments.

## Examples

### Basic Examples

```ts
boxcoxTransform(2, 0.5); // => 0.8284271247461901
boxcoxTransform(Math.E, 0); // => 1
```

### Possible Issues

```ts
boxcoxTransform(-1, 0.5); // => NaN
```

## See Also

[`boxcox1p`](boxcox1p.md).
