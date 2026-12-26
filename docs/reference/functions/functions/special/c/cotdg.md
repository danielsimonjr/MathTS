# cotdg

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/gamma-zeta/elementary-helpers.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/gamma-zeta/elementary-helpers.ts)

**Surfaces:** functions export

**Usage**

```ts
cotdg(x: number): number
cotdg(x: number | Float64Array<ArrayBufferLike>): Float64Array
cotdg(x: RealUfuncArg): number[]
```

**See Also:** [`boxcox1p`](../b/boxcox1p.md) · [`boxcoxTransform`](../b/boxcoxTransform.md) · [`cosdg`](cosdg.md) · [`cosm1`](cosm1.md) · [`ellipkm1`](../e/ellipkm1.md) · [`exp10`](../e/exp10.md) · [`exprel`](../e/exprel.md) · [`factorialk`](../f-g/factorialk.md)
<!-- END GENERATED -->

Cotangent of an angle in degrees.

## Details

- Exact at the reference angles: `cotdg(45)` is `1`, `cotdg(90)` is `0`, `cotdg(135)` is `-1`; every multiple of 180 gives `+Infinity` (SciPy convention; the sign does not depend on the side).
- The `cotd` function of the trigonometry package differs only at the poles, where it follows MATLAB and the sign of the infinity depends on the multiple of 180; the two agree away from the poles.
- Accepts numbers, number arrays and `Float64Array`.

## Examples

### Basic Examples

```ts
cotdg(45); // => 1
cotdg(90); // => 0
cotdg(180); // => Infinity
cotdg(135); // => -1
```

## See Also

[`cosdg`](cosdg.md).
