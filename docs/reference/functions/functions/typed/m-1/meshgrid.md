# meshgrid

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-creation/grids.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-creation/grids.ts)

**Surfaces:** functions export

**Usage**

```ts
meshgrid(...args: readonly (ArrayCreationInput | MeshgridOptions)[]): NestedValues<number>[]
```

**See Also:** [`fromfunction`](../f-2/fromfunction.md) · [`indices`](../i-1/indices.md) · [`ndgrid`](../n-1/ndgrid.md)
<!-- END GENERATED -->

Coordinate grids from 1-D coordinate vectors (`numpy.meshgrid`).

## Details

- `...coords` — One 1-D coordinate vector per axis.
- `options` — `{ indexing: 'xy' | 'ij', sparse }`: `'xy'` (default) swaps the first two axes for Cartesian order; `sparse: true` returns 1-axis-spread grids.

## Examples

### Basic Examples

```ts
meshgrid([1, 2], [3, 4]); // => [[[1, 2], [1, 2]], [[3, 3], [4, 4]]]
```

## See Also

[[`ndgrid`](../n-1/ndgrid.md)](../n-1/ndgrid.md) always uses matrix `'ij'` order, [[`fromfunction`](../f-2/fromfunction.md)](../f-2/fromfunction.md) builds grids from a function.
