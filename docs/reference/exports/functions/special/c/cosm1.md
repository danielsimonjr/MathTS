# cosm1

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/gamma-zeta/elementary-helpers.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/gamma-zeta/elementary-helpers.ts)

**Surfaces:** functions export

**Usage**

```ts
cosm1(x: number): number
cosm1(x: number | Float64Array<ArrayBufferLike>): Float64Array
cosm1(x: RealUfuncArg): number[]
```

**See Also:** [`boxcox1p`](../b/boxcox1p.md) · [`boxcoxTransform`](../b/boxcoxTransform.md) · [`cosdg`](cosdg.md) · [`cotdg`](cotdg.md) · [`ellipkm1`](../e/ellipkm1.md) · [`exp10`](../e/exp10.md) · [`exprel`](../e/exprel.md) · [`factorialk`](../f-g/factorialk.md)
<!-- END GENERATED -->

Computes `cos(x) - 1` without cancellation near zero.

## Details

- The result is computed as `-2 sin^2(x/2)`, the `scipy.special.cosm1` form, so the value near `x = 0` is exact where `Math.cos(x) - 1` rounds to `0`.
- The argument can be a number, a number array or a `Float64Array`; a number is broadcast over a vector.

## Examples

### Basic Examples

```ts
cosm1(1e-9); // => -5e-19
Math.cos(1e-9) - 1; // => 0
cosm1(Math.PI); // => -2
```

## See Also

[`cotdg`](cotdg.md), [`exprel`](../e/exprel.md).
