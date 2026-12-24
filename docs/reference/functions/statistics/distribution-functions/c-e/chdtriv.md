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

Inverse of the chi-squared survival function with respect to the degrees of freedom: solves `Q(v/2, x/2) = p` for `v` (`chdtriv` parity).

## Details

- Bracketed root finding over positive `v`; no solution gives NaN.

## Examples

### Basic Examples

```ts
chdtriv(0.9167354833364509, 3); // => 1
```

## See Also

[`chdtri`](chdtri.md).
