# dotPow

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-06.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-06.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
dotPow(name: string, signatures: { [x: string]: (...args: never[]) => unknown; } | TypedFunction, ...moreSignatures: Array<{ [x: string]: (...args: never[]) => unknown; } | import("@daniel...
dotPow(...args: unknown[]): unknown
```

**See Also:** [`distance`](distance.md) · [`partitionSelect`](../m-r/partitionSelect.md) · [`qr`](../m-r/qr.md) · [`range`](../m-r/range.md)
<!-- END GENERATED -->

Element-wise power of two collections.

## Details

- `dotPow(A, B)` raises each entry to the power of the entry at the same position; a scalar on either side broadcasts against the other operand.
- The dispatch covers the numeric types, so complex bases compute through the complex power.

## Examples

### Basic Examples

```ts
dotPow([1, 2, 3], 2); // => [1,4,9]
dotPow(2, [1, 2, 3]); // => [2,4,8]
```

## See Also

[`pow`](../../../arithmetic/arith-dispatch/m-s/pow.md) is the scalar power of the dispatch layer, and [`distance`](distance.md) squares coordinate differences before summing them.
