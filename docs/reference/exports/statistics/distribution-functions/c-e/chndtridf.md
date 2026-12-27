# chndtridf

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/cdflib-inverses.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/cdflib-inverses.ts)

**Surfaces:** functions export

**Usage**

```ts
chndtridf(x: number, p: number, nc: number): number
chndtridf(x: number | Float64Array<ArrayBufferLike>, p: number | Float64Array<ArrayBufferLike>, nc: number | Float64Array<ArrayBufferLike>): Float64Array
chndtridf(x: RealUfuncArg, p: RealUfuncArg, nc: RealUfuncArg): number[]
```

**See Also:** [`bdtrc`](../a-b/bdtrc.md) · [`bdtri`](../a-b/bdtri.md) · [`bdtrik`](../a-b/bdtrik.md) · [`bdtrin`](../a-b/bdtrin.md) · [`betainccinv`](../a-b/betainccinv.md) · [`btdtria`](../a-b/btdtria.md) · [`btdtrib`](../a-b/btdtrib.md) · [`chdtriv`](chdtriv.md)
<!-- END GENERATED -->

Inverse of the noncentral chi-squared CDF with respect to the degrees of freedom: solves `CDF(x; df, nc) = p` for `df` (`scipy.special.chndtridf` parity).

## Details

- Arguments in the scipy order `(x, p, nc)`.
- A probability outside `[0, 1]` or an equation without a solution returns NaN.

## Examples

### Basic Examples

```ts
chndtridf(3, 0.5, 1); // => 2.7929068786762716
```

## See Also

[`chndtrix`](chndtrix.md) solves for the evaluation point, [`chndtrinc`](chndtrinc.md) for the noncentrality.
