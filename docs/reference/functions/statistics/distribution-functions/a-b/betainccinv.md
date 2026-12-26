# betainccinv

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/cdflib-inverses.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/cdflib-inverses.ts)

**Surfaces:** functions export

**Usage**

```ts
betainccinv(a: number, b: number, y: number): number
betainccinv(a: number | Float64Array<ArrayBufferLike>, b: number | Float64Array<ArrayBufferLike>, y: number | Float64Array<ArrayBufferLike>): Float64Array
betainccinv(a: RealUfuncArg, b: RealUfuncArg, y: RealUfuncArg): number[]
```

**See Also:** [`bdtrc`](bdtrc.md) · [`bdtri`](bdtri.md) · [`bdtrik`](bdtrik.md) · [`bdtrin`](bdtrin.md) · [`btdtria`](btdtria.md) · [`btdtrib`](btdtrib.md) · [`chdtriv`](../c-e/chdtriv.md) · [`chndtridf`](../c-e/chndtridf.md)
<!-- END GENERATED -->

Inverse of the regularized complemented incomplete beta: solves `I_x(a, b) = 1 − y` (`scipy.special.betainccinv` parity).

## Details

- Pass the upper-tail probability `y` directly to preserve small tails. For positive shapes the endpoints `y = 0` and `y = 1` give 1 and 0 respectively. An invalid probability or shape gives NaN.

## Examples

### Basic Examples

```ts
betainccinv(2, 3, 0.3124999999999992); // => 0.5
```

## See Also

[`betaincinv`](betaincinv.md).
