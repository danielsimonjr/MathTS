# distance

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-06.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-06.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
distance(name: string, signatures: { [x: string]: (...args: never[]) => unknown; } | TypedFunction, ...moreSignatures: Array<{ [x: string]: (...args: never[]) => unknown; } | import("@daniel...
distance(...args: unknown[]): unknown
```

**See Also:** [`dotPow`](dotPow.md) · [`partitionSelect`](../m-r/partitionSelect.md) · [`qr`](../m-r/qr.md) · [`range`](../m-r/range.md)
<!-- END GENERATED -->

Euclidean distance between two points, or of a set of points against one.

## Details

- `distance(p, q)` measures the Euclidean distance of two vectors of the same length (2 or 3 entries); the 3-vector case returns `sqrt(dx² + dy² + dz²)`.
- `distance(points)` with an array or matrix of two rows measures that pair: `distance([[0, 0], [3, 4]])` is `5`. The result is a one-entry array carrying the distance.
- The vectors must be arrays or matrices of numbers; a scalar pair (`distance(1, 4)`) throws a typed-dispatch error.

## Examples

### Basic Examples

```ts
distance([0, 0], [3, 4]); // => 5
distance([0, 0, 0], [1, 1, 1]); // => 1.7320508075688772
distance([
  [0, 0],
  [3, 4],
]); // => [5]
```

## See Also

[`dotPow`](dotPow.md) squares the coordinate differences this function sums, and [`range`](../m-r/range.md) builds the axes a distance grid reads.
