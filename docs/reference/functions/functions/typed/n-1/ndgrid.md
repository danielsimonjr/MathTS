# ndgrid

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-creation/grids.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-creation/grids.ts)

**Surfaces:** functions export

**Usage**

```ts
ndgrid(...arrays: readonly ArrayCreationInput[]): NestedValues<number>[]
```

**See Also:** [`fromfunction`](../f-2/fromfunction.md) · [`indices`](../i-1/indices.md) · [`meshgrid`](../m-1/meshgrid.md)
<!-- END GENERATED -->

N-D rectangular coordinate grids in matrix (`'ij'`) indexing order (MATLAB [`ndgrid`](ndgrid.md)).

## Details

- `...coords` — One 1-D coordinate vector per axis.
- Equivalent to `meshgrid(...arrays, { indexing: 'ij' })`.

## Examples

### Basic Examples

```ts
ndgrid([1, 2], [10, 20]); // => [[[1, 1], [2, 2]], [[10, 20], [10, 20]]]
```

## See Also

[[`meshgrid`](../m-1/meshgrid.md)](../m-1/meshgrid.md) supports the Cartesian `'xy'` order.
