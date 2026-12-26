# chndtrinc

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/cdflib-inverses.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/cdflib-inverses.ts)

**Surfaces:** functions export

**Usage**

```ts
chndtrinc(x: number, df: number, p: number): number
chndtrinc(x: number | Float64Array<ArrayBufferLike>, df: number | Float64Array<ArrayBufferLike>, p: number | Float64Array<ArrayBufferLike>): Float64Array
chndtrinc(x: RealUfuncArg, df: RealUfuncArg, p: RealUfuncArg): number[]
```

**See Also:** [`bdtrc`](../a-b/bdtrc.md) · [`bdtri`](../a-b/bdtri.md) · [`bdtrik`](../a-b/bdtrik.md) · [`bdtrin`](../a-b/bdtrin.md) · [`betainccinv`](../a-b/betainccinv.md) · [`btdtria`](../a-b/btdtria.md) · [`btdtrib`](../a-b/btdtrib.md) · [`chdtriv`](chdtriv.md)
<!-- END GENERATED -->

Inverse of the noncentral chi-squared CDF with respect to the noncentrality parameter: solves `CDF(x; df, nc) = p` for `nc` (`scipy.special.chndtrinc` parity).

## Details

- Keep the threshold `x` and degrees of freedom `df` fixed. Increasing the noncentrality reduces the probability below the threshold. A probability above the central CDF has no nonnegative solution and gives NaN.

## Examples

### Basic Examples

```ts
chndtrinc(3, 2, 0.5); // => 1.901189744344764
```

## See Also

[`chndtridf`](chndtridf.md).
