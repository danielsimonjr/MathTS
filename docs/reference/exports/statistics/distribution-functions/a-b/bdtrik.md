# bdtrik

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/cdflib-inverses.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/cdflib-inverses.ts)

**Surfaces:** functions export

**Usage**

```ts
bdtrik(y: number, n: number, p: number): number
bdtrik(y: number | Float64Array<ArrayBufferLike>, n: number | Float64Array<ArrayBufferLike>, p: number | Float64Array<ArrayBufferLike>): Float64Array
bdtrik(y: RealUfuncArg, n: RealUfuncArg, p: RealUfuncArg): number[]
```

**See Also:** [`bdtrc`](bdtrc.md) · [`bdtri`](bdtri.md) · [`bdtrin`](bdtrin.md) · [`betainccinv`](betainccinv.md) · [`btdtria`](btdtria.md) · [`btdtrib`](btdtrib.md) · [`chdtriv`](../c-e/chdtriv.md) · [`chndtridf`](../c-e/chndtridf.md)
<!-- END GENERATED -->

Inverse of the binomial CDF with respect to a continuous `k`: solves the tail identity `I_{1−p}(n − k, k + 1) = y` (`scipy.special.bdtrik` parity).

## Details

- Solves for `k` from the probability `y`, trials `n`, and success probability `p`.
- An equation without a solution returns NaN.

## Examples

### Basic Examples

```ts
bdtrik(0.5, 5, 0.5); // => 2
```

## See Also

[`bdtr`](bdtr.md) and [`bdtrin`](bdtrin.md) solves for the trial count instead.
