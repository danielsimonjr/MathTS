# unstack

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-manipulation/splitting.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-manipulation/splitting.ts)

**Surfaces:** functions export

**Usage**

```ts
unstack(x: ArrayManipulationInput, axis = 0): ArrayManipulationOutput[]
```

**See Also:** [`arraySplit`](../a-2/arraySplit.md) · [`dsplit`](../d-1/dsplit.md) · [`hsplit`](../h-3/hsplit.md) · [`splitArray`](../s-2/splitArray.md) · [`vsplit`](vsplit.md)
<!-- END GENERATED -->

Split an array into sub-arrays along an axis, removing that axis (inverse of [`stack`](../s-2/stack.md)).

## Details

- `a` — Array input.
- `axis` — Working axis (default 0).

## Examples

### Basic Examples

```ts
unstack([
  [1, 2],
  [3, 4],
]); // => [[1, 2], [3, 4]]
```

## See Also

[[`stack`](../s-2/stack.md)](../s-2/stack.md) re-joins along a new axis, [`splitArray`](../s-2/splitArray.md) slices by index lists.
