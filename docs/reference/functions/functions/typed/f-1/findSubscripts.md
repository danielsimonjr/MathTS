# findSubscripts

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-ops/reductions-selection.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-ops/reductions-selection.ts)

**Surfaces:** functions export

**Usage**

```ts
findSubscripts(x: ArrayOpsInput, k?: number | ArrayFindOptions, direction?: ArrayFindDirection | ArrayFindOptions, options?: ArrayFindOptions): ArrayFindSubscriptsResult
```

**See Also:** [`choose`](../c-2/choose.md) · [`nonzero`](../n-1/nonzero.md) · [`select`](../s-1/select.md) · [`where`](../w-z/where.md)
<!-- END GENERATED -->

Coordinates, linear indices, and values of non-zero elements (MATLAB multi-output `find`).

## Details

- `X` — Array to search.
- `k`, `direction`, `options` — Optional count, `'first'`/`'last'` direction, and `{ oneBased, order }`.

## Examples

### Basic Examples

```ts
findSubscripts([0, 5, 0, 7]); // => { coords: [[1, 3]], rows: [0, 0], cols: [1, 3], indices: [1, 3], values: [5, 7] }
```

## See Also

[[`nonzero`](../n-1/nonzero.md)](../n-1/nonzero.md) returns only the coordinates.
