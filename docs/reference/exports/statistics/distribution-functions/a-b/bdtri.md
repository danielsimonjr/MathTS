# bdtri

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/cdflib-inverses.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/cdflib-inverses.ts)

**Surfaces:** functions export

**Usage**

```ts
bdtri(k: number, n: number, y: number): number
bdtri(k: number | Float64Array<ArrayBufferLike>, n: number | Float64Array<ArrayBufferLike>, y: number | Float64Array<ArrayBufferLike>): Float64Array
bdtri(k: RealUfuncArg, n: RealUfuncArg, y: RealUfuncArg): number[]
```

**See Also:** [`bdtrc`](bdtrc.md) · [`bdtrik`](bdtrik.md) · [`bdtrin`](bdtrin.md) · [`betainccinv`](betainccinv.md) · [`btdtria`](btdtria.md) · [`btdtrib`](btdtrib.md) · [`chdtriv`](../c-e/chdtriv.md) · [`chndtridf`](../c-e/chndtridf.md)
<!-- END GENERATED -->

Inverse of the binomial CDF with respect to the success probability: solves `bdtr(k, n, p) = y` for `p` (`scipy.special.bdtri` parity).

## Details

- Follows the shared cdflib NaN contract: a probability outside `[0, 1]` or a bad parameter gives NaN.

## Examples

### Basic Examples

```ts
bdtri(2, 5, 0.5); // => 0.5
```

## See Also

[`bdtr`](bdtr.md).
