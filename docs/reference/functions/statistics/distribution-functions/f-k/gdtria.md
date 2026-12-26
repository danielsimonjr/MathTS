# gdtria

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/cdflib-inverses.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/cdflib-inverses.ts)

**Surfaces:** functions export

**Usage**

```ts
gdtria(p: number, b: number, x: number): number
gdtria(p: number | Float64Array<ArrayBufferLike>, b: number | Float64Array<ArrayBufferLike>, x: number | Float64Array<ArrayBufferLike>): Float64Array
gdtria(p: RealUfuncArg, b: RealUfuncArg, x: RealUfuncArg): number[]
```

**See Also:** [`bdtrc`](../a-b/bdtrc.md) · [`bdtri`](../a-b/bdtri.md) · [`bdtrik`](../a-b/bdtrik.md) · [`bdtrin`](../a-b/bdtrin.md) · [`betainccinv`](../a-b/betainccinv.md) · [`btdtria`](../a-b/btdtria.md) · [`btdtrib`](../a-b/btdtrib.md) · [`chdtriv`](../c-e/chdtriv.md)
<!-- END GENERATED -->

Inverse of the gamma CDF with respect to the rate: solves `P(b, a·x) = p` for `a` (`scipy.special.gdtria` parity).

## Details

- With shape `b` and observation `x` fixed, the result is a rate. Take its reciprocal when passing the answer to an API that expects the gamma scale.

## Examples

### Basic Examples

```ts
gdtria(0.5939941502901617, 2, 2); // => 1
```

## See Also

[`gdtrib`](gdtrib.md) solves for the shape.
