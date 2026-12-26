# fdtridfd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/cdflib-inverses.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/cdflib-inverses.ts)

**Surfaces:** functions export

**Usage**

```ts
fdtridfd(dfn: number, p: number, x: number): number
fdtridfd(dfn: number | Float64Array<ArrayBufferLike>, p: number | Float64Array<ArrayBufferLike>, x: number | Float64Array<ArrayBufferLike>): Float64Array
fdtridfd(dfn: RealUfuncArg, p: RealUfuncArg, x: RealUfuncArg): number[]
```

**See Also:** [`bdtrc`](../a-b/bdtrc.md) · [`bdtri`](../a-b/bdtri.md) · [`bdtrik`](../a-b/bdtrik.md) · [`bdtrin`](../a-b/bdtrin.md) · [`betainccinv`](../a-b/betainccinv.md) · [`btdtria`](../a-b/btdtria.md) · [`btdtrib`](../a-b/btdtrib.md) · [`chdtriv`](../c-e/chdtriv.md)
<!-- END GENERATED -->

Inverse of the F CDF with respect to the second degrees of freedom: solves `CDF(x; dfn, dfd) = p` for `dfd` (`scipy.special.fdtridfd` parity).

## Details

- The numerator degrees of freedom and observed ratio `x` stay fixed. The F CDF need not be monotone in the denominator degrees of freedom, so a solution need not be unique.

## Examples

### Basic Examples

```ts
fdtridfd(3, 0.95, 3.708264819046852); // => 10
```

## See Also

[`fQuantile`](fQuantile.md) inverts in the evaluation point.
