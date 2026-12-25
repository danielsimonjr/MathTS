# choose

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-ops/reductions-selection.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-ops/reductions-selection.ts)

**Surfaces:** functions export

**Usage**

```ts
choose(a: ArrayOpsInput, choices: readonly ArrayOpsInput[] | ArrayOpsInput, options?: ArrayChooseOptions): NestedValues<unknown>
```

**See Also:** [`findSubscripts`](../f-1/findSubscripts.md) · [`nonzero`](../n-1/nonzero.md) · [`select`](../s-1/select.md) · [`where`](../w-z/where.md)
<!-- END GENERATED -->

Build an array from a set of choice arrays indexed element-wise (`numpy.choose`).

## Details

- `a` — Index array.
- `choices` — Choice arrays; all operands broadcast to a common shape.
- `options` — `{ mode: 'raise' | 'wrap' | 'clip' }` handles out-of-bounds indices.

## Examples

### Basic Examples

```ts
choose(
  [0, 1, 2],
  [
    [10, 10, 10],
    [20, 20, 20],
    [30, 30, 30],
  ]
); // => [10, 20, 30]
```

## See Also

[[`where`](../w-z/where.md)](../w-z/where.md) selects by condition instead of index.
