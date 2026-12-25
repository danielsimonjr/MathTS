# nonzero

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-ops/reductions-selection.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-ops/reductions-selection.ts)

**Surfaces:** functions export

**Usage**

```ts
nonzero(a: ArrayOpsInput): number[][]
```

**See Also:** [`choose`](../c-2/choose.md) · [`findSubscripts`](../f-1/findSubscripts.md) · [`select`](../s-1/select.md) · [`where`](../w-z/where.md)
<!-- END GENERATED -->

Per-axis indices of the truthy elements (`numpy.nonzero`).

## Details

- `a` — Array input; a 0-D scalar throws `RangeError`.
- Returns one 1-D index array per axis, in row-major traversal order.

## Examples

### Basic Examples

```ts
nonzero([0, 1, 0, 2]); // => [[1, 3]]
```

## See Also

[[`where`](../w-z/where.md)](../w-z/where.md) combines indices with values, [`findSubscripts`](../f-1/findSubscripts.md) is the MATLAB-shaped form.
