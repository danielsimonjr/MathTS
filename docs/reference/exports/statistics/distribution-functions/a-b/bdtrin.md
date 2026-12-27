# bdtrin

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/cdflib-inverses.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/cdflib-inverses.ts)

**Surfaces:** functions export

**Usage**

```ts
bdtrin(k: number, y: number, p: number): number
bdtrin(k: number | Float64Array<ArrayBufferLike>, y: number | Float64Array<ArrayBufferLike>, p: number | Float64Array<ArrayBufferLike>): Float64Array
bdtrin(k: RealUfuncArg, y: RealUfuncArg, p: RealUfuncArg): number[]
```

**See Also:** [`bdtrc`](bdtrc.md) · [`bdtri`](bdtri.md) · [`bdtrik`](bdtrik.md) · [`betainccinv`](betainccinv.md) · [`btdtria`](btdtria.md) · [`btdtrib`](btdtrib.md) · [`chdtriv`](../c-e/chdtriv.md) · [`chndtridf`](../c-e/chndtridf.md)
<!-- END GENERATED -->

Inverse of the binomial CDF with respect to a continuous trial count `n` (`scipy.special.bdtrin` parity).

## Details

- Solves `I_{1−p}(n − k, k + 1) = y` for `n` given `k`, `y`, and success probability `p`.
- An equation without a solution returns NaN.

## Examples

### Basic Examples

```ts
bdtrin(2, 0.5, 0.5); // => 5
```

## See Also

[`bdtrik`](bdtrik.md) solves for the event count instead.
