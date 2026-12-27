# gdtrib

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/cdflib-inverses.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/cdflib-inverses.ts)

**Surfaces:** functions export

**Usage**

```ts
gdtrib(a: number, p: number, x: number): number
gdtrib(a: number | Float64Array<ArrayBufferLike>, p: number | Float64Array<ArrayBufferLike>, x: number | Float64Array<ArrayBufferLike>): Float64Array
gdtrib(a: RealUfuncArg, p: RealUfuncArg, x: RealUfuncArg): number[]
```

**See Also:** [`bdtrc`](../a-b/bdtrc.md) · [`bdtri`](../a-b/bdtri.md) · [`bdtrik`](../a-b/bdtrik.md) · [`bdtrin`](../a-b/bdtrin.md) · [`betainccinv`](../a-b/betainccinv.md) · [`btdtria`](../a-b/btdtria.md) · [`btdtrib`](../a-b/btdtrib.md) · [`chdtriv`](../c-e/chdtriv.md)
<!-- END GENERATED -->

Inverse of the gamma CDF with respect to the shape: solves `P(b, a·x) = p` for `b` (`scipy.special.gdtrib` parity).

## Details

- For fixed rate `a` and observation `x`, increasing the shape moves mass to the right and decreases the CDF. The second argument is the target lower-tail probability.

## Examples

### Basic Examples

```ts
gdtrib(1, 0.5939941502901617, 2); // => 2
```

## See Also

[`gdtria`](gdtria.md).
