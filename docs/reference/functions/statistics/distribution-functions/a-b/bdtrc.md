# bdtrc

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/cdflib-inverses.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/cdflib-inverses.ts)

**Surfaces:** functions export

**Usage**

```ts
bdtrc(k: number, n: number, p: number): number
bdtrc(k: number | Float64Array<ArrayBufferLike>, n: number | Float64Array<ArrayBufferLike>, p: number | Float64Array<ArrayBufferLike>): Float64Array
bdtrc(k: RealUfuncArg, n: RealUfuncArg, p: RealUfuncArg): number[]
```

**See Also:** [`bdtri`](bdtri.md) · [`bdtrik`](bdtrik.md) · [`bdtrin`](bdtrin.md) · [`betainccinv`](betainccinv.md) · [`btdtria`](btdtria.md) · [`btdtrib`](btdtrib.md) · [`chdtriv`](../c-e/chdtriv.md) · [`chndtridf`](../c-e/chndtridf.md)
<!-- END GENERATED -->

Binomial tail probability `P(X > k)` for `n` trials at success probability `p` (`scipy.special.bdtrc` parity).

## Details

- The complement of [`bdtr`](bdtr.md), computed in the tail for precision.
- Bad arguments follow the shared cdflib NaN contract.

## Examples

### Basic Examples

```ts
bdtrc(2, 5, 0.5); // => 0.5
```

## See Also

[`bdtr`](bdtr.md).
