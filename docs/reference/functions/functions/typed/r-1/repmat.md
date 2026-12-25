# repmat

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-creation/matrices.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-creation/matrices.ts)

**Surfaces:** functions export

**Usage**

```ts
repmat(a: ArrayCreationInput, ...reps: readonly (number | readonly number[])[]): NestedValues<unknown>
```

**See Also:** [`block`](../b-2/block.md) · [`diagMatrix`](../d-1/diagMatrix.md) · [`diagflat`](../d-1/diagflat.md) · [`repelem`](repelem.md) · [`tri`](../t-1/tri.md)
<!-- END GENERATED -->

Tile an array across dimensions (MATLAB [`repmat`](repmat.md)).

## Details

- `a` — Scalar, nested array, TypedArray, or matrix.
- `reps` — `repmat(a, n)` tiles `n × n`; `repmat(a, m, n, ...)` and `repmat(a, [m, n, ...])` tile per axis.
- A zero repeat count produces an empty tiled-shape array.

## Examples

### Basic Examples

```ts
repmat([1, 2], 2); // => [[1, 2, 1, 2], [1, 2, 1, 2]]
```

## See Also

[[`repelem`](repelem.md)](repelem.md) repeats per element, [[`tile`](../t-1/tile.md)](../t-1/tile.md) is the NumPy-style name.
