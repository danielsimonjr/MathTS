# chdtriv

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/cdflib-inverses.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/cdflib-inverses.ts)

**Surfaces:** functions export

**Usage**

```ts
chdtriv(p: number, x: number): number
chdtriv(p: number | Float64Array<ArrayBufferLike>, x: number | Float64Array<ArrayBufferLike>): Float64Array
chdtriv(p: RealUfuncArg, x: RealUfuncArg): number[]
```

**See Also:** [`bdtrc`](../a-b/bdtrc.md) · [`bdtri`](../a-b/bdtri.md) · [`bdtrik`](../a-b/bdtrik.md) · [`bdtrin`](../a-b/bdtrin.md) · [`betainccinv`](../a-b/betainccinv.md) · [`btdtria`](../a-b/btdtria.md) · [`btdtrib`](../a-b/btdtrib.md) · [`chndtridf`](chndtridf.md)
<!-- END GENERATED -->

Finds the degrees of freedom `v` for which the chi-square CDF at `x` is `p`, solving `P(v/2, x/2) = p`.

## Details

- The first argument is the lower-tail probability at fixed `x`. Increasing the degrees of freedom moves probability to the right. For positive `x`, probabilities 0 and 1 give Infinity and 0 respectively.

## Examples

### Basic Examples

```ts
chdtriv(0.9167354833364509, 3); // => 1
```

### Properties and Relations

The lower-tail probability at 3 for one degree of freedom recovers the same degrees of freedom when inverted.

```ts
const p = chiSquaredCDF(3, 1);
chdtriv(p, 3); // => 1
```

## See Also

[`chdtri`](chdtri.md) takes the degrees of freedom and an upper-tail probability to find the threshold.
