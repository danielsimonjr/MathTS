# indices

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-creation/grids.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-creation/grids.ts)

**Surfaces:** functions export

**Usage**

```ts
indices(dimensions: readonly number[] | Float64Array | Int32Array, options?: IndicesOptions): NestedValues<number>[]
```

**See Also:** [`fromfunction`](../f-2/fromfunction.md) · [`meshgrid`](../m-1/meshgrid.md) · [`ndgrid`](../n-1/ndgrid.md)
<!-- END GENERATED -->

Index arrays of a grid (`numpy.indices`).

## Details

- `dimensions` — Shape of the grid.
- `options` — `{ sparse }`: `sparse: true` returns one spread array per axis instead of one full grid per axis.

## Examples

### Basic Examples

```ts
indices([2, 3]); // => [[[0, 0, 0], [1, 1, 1]], [[0, 1, 2], [0, 1, 2]]]
```

## See Also

[[`meshgrid`](../m-1/meshgrid.md)](../m-1/meshgrid.md) builds grids from coordinate values.
