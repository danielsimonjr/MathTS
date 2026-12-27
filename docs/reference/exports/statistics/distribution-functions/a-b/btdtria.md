# btdtria

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/cdflib-inverses.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/cdflib-inverses.ts)

**Surfaces:** functions export

**Usage**

```ts
btdtria(p: number, b: number, x: number): number
btdtria(p: number | Float64Array<ArrayBufferLike>, b: number | Float64Array<ArrayBufferLike>, x: number | Float64Array<ArrayBufferLike>): Float64Array
btdtria(p: RealUfuncArg, b: RealUfuncArg, x: RealUfuncArg): number[]
```

**See Also:** [`bdtrc`](bdtrc.md) · [`bdtri`](bdtri.md) · [`bdtrik`](bdtrik.md) · [`bdtrin`](bdtrin.md) · [`betainccinv`](betainccinv.md) · [`btdtrib`](btdtrib.md) · [`chdtriv`](../c-e/chdtriv.md) · [`chndtridf`](../c-e/chndtridf.md)
<!-- END GENERATED -->

Inverse of the incomplete beta with respect to the first shape parameter: solves `I_x(a, b) = p` for `a` (`scipy.special.btdtria` parity).

## Details

- Solves over positive parameters by bracketed root finding; an equation without a solution returns NaN.

## Examples

### Basic Examples

```ts
btdtria(0.5, 3, 0.5); // => 3
```

## See Also

[`btdtrib`](btdtrib.md) solves for the second shape instead.
