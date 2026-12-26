# gdtrc

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/cdflib-inverses.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/cdflib-inverses.ts)

**Surfaces:** functions export

**Usage**

```ts
gdtrc(a: number, b: number, x: number): number
gdtrc(a: number | Float64Array<ArrayBufferLike>, b: number | Float64Array<ArrayBufferLike>, x: number | Float64Array<ArrayBufferLike>): Float64Array
gdtrc(a: RealUfuncArg, b: RealUfuncArg, x: RealUfuncArg): number[]
```

**See Also:** [`bdtrc`](../a-b/bdtrc.md) · [`bdtri`](../a-b/bdtri.md) · [`bdtrik`](../a-b/bdtrik.md) · [`bdtrin`](../a-b/bdtrin.md) · [`betainccinv`](../a-b/betainccinv.md) · [`btdtria`](../a-b/btdtria.md) · [`btdtrib`](../a-b/btdtrib.md) · [`chdtriv`](../c-e/chdtriv.md)
<!-- END GENERATED -->

Complemented gamma CDF: `Q(b, a·x) = 1 − gdtr(a, b, x)` (`scipy.special.gdtrc` parity).

## Details

- The gamma law has rate `a`, shape `b` and mean `b / a`. Direct upper-tail evaluation keeps digits where subtracting the lower tail from 1 would round to zero.

## Examples

### Basic Examples

```ts
gdtrc(1, 2, 2); // => 0.40600584970983833
```

## See Also

[`gdtr`](gdtr.md).
