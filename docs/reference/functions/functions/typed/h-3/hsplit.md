# hsplit

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-manipulation/splitting.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-manipulation/splitting.ts)

**Surfaces:** functions export

**Usage**

```ts
hsplit(ary: ArrayManipulationInput, indicesOrSections: number | readonly number[] | NumericTypedArray): ArrayManipulationOutput[]
```

**See Also:** [`arraySplit`](../a-2/arraySplit.md) · [`dsplit`](../d-1/dsplit.md) · [`splitArray`](../s-2/splitArray.md) · [`unstack`](../u-v/unstack.md) · [`vsplit`](../u-v/vsplit.md)
<!-- END GENERATED -->

Split horizontally, column-wise (`numpy.hsplit`).

## Details

- `ary` — 1-D input splits along axis 0; rank-2+ input splits along axis 1.

## Examples

### Basic Examples

```ts
hsplit([[1, 2, 3, 4]], 2); // => [[[1, 2]], [[3, 4]]]
```

## See Also

[[`vsplit`](../u-v/vsplit.md)](../u-v/vsplit.md) splits rows, [[`dsplit`](../d-1/dsplit.md)](../d-1/dsplit.md) splits depth.
