# btdtrib

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/cdflib-inverses.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/cdflib-inverses.ts)

**Surfaces:** functions export

**Usage**

```ts
btdtrib(a: number, p: number, x: number): number
btdtrib(a: number | Float64Array<ArrayBufferLike>, p: number | Float64Array<ArrayBufferLike>, x: number | Float64Array<ArrayBufferLike>): Float64Array
btdtrib(a: RealUfuncArg, p: RealUfuncArg, x: RealUfuncArg): number[]
```

**See Also:** [`bdtrc`](bdtrc.md) · [`bdtri`](bdtri.md) · [`bdtrik`](bdtrik.md) · [`bdtrin`](bdtrin.md) · [`betainccinv`](betainccinv.md) · [`btdtria`](btdtria.md) · [`chdtriv`](../c-e/chdtriv.md) · [`chndtridf`](../c-e/chndtridf.md)
<!-- END GENERATED -->

Inverse of the incomplete beta with respect to the second shape parameter: solves `I_x(a, b) = p` for `b` (`btdtrib` parity).

## Details

- Hold the first shape `a` and the evaluation point `x` fixed. The search varies the positive second shape `b` until the cumulative probability reaches `p`. An unsolvable equation gives NaN.

## Examples

### Basic Examples

```ts
btdtrib(2, 0.5, 0.5); // => 2
```

## See Also

[`btdtria`](btdtria.md).
