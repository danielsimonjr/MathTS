# ellipkm1

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/gamma-zeta/elementary-helpers.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/gamma-zeta/elementary-helpers.ts)

**Surfaces:** functions export

**Usage**

```ts
ellipkm1(p: number): number
ellipkm1(p: number | Float64Array<ArrayBufferLike>): Float64Array
ellipkm1(p: RealUfuncArg): number[]
```

**See Also:** [`boxcox1p`](../b/boxcox1p.md) · [`boxcoxTransform`](../b/boxcoxTransform.md) · [`cosdg`](../c/cosdg.md) · [`cosm1`](../c/cosm1.md) · [`cotdg`](../c/cotdg.md) · [`exp10`](exp10.md) · [`exprel`](exprel.md) · [`factorialk`](../f-g/factorialk.md)
<!-- END GENERATED -->

Complete elliptic integral of the first kind around `m = 1`: `K(1 - p)`.

## Details

- Takes the parameter `p >= 0` directly and computes `K(1 - p)`, so it is accurate for a tiny `p`, where `ellipticK(1 - p)` loses the `1 - p` argument.
- It is `PI / (2 * AGM(1, sqrt(p)))` through the arithmetic-geometric mean; `p = 0` gives `Infinity` (`K(1)`) and large `p` approaches `PI/2`.
- A negative or non-finite `p` gives `NaN`.

## Examples

### Basic Examples

```ts
ellipkm1(1); // => 1.5707963267948966
ellipkm1(1e-300); // => 346.77405831022674
```

## See Also

[`ellipticK`](../../typed/e-1/ellipticK.md) takes the parameter directly.
