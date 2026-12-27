# chndtrix

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/cdflib-inverses.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/cdflib-inverses.ts)

**Surfaces:** functions export

**Usage**

```ts
chndtrix(p: number, df: number, nc: number): number
chndtrix(p: number | Float64Array<ArrayBufferLike>, df: number | Float64Array<ArrayBufferLike>, nc: number | Float64Array<ArrayBufferLike>): Float64Array
chndtrix(p: RealUfuncArg, df: RealUfuncArg, nc: RealUfuncArg): number[]
```

**See Also:** [`bdtrc`](../a-b/bdtrc.md) · [`bdtri`](../a-b/bdtri.md) · [`bdtrik`](../a-b/bdtrik.md) · [`bdtrin`](../a-b/bdtrin.md) · [`betainccinv`](../a-b/betainccinv.md) · [`btdtria`](../a-b/btdtria.md) · [`btdtrib`](../a-b/btdtrib.md) · [`chdtriv`](chdtriv.md)
<!-- END GENERATED -->

Inverse of the noncentral chi-squared CDF with respect to the evaluation point: solves `CDF(x; df, nc) = p` for `x` (`scipy.special.chndtrix` parity).

## Details

- The first argument is the lower-tail probability. The degrees of freedom must be positive and the noncentrality nonnegative. At zero noncentrality this is an ordinary chi-square quantile.

## Examples

### Basic Examples

```ts
chndtrix(0.5, 2, 1); // => 2.177038550303903
```

## See Also

[`chndtridf`](chndtridf.md).
