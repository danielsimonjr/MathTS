# fromfunction

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-creation/grids.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-creation/grids.ts)

**Surfaces:** functions export

**Usage**

```ts
fromfunction<T>(fn: (...coords: number[]) => T, shape: number | readonly number[]): NestedValues<T>
```

**See Also:** [`indices`](../i-1/indices.md) · [`meshgrid`](../m-1/meshgrid.md) · [`ndgrid`](../n-1/ndgrid.md)
<!-- END GENERATED -->

Build an array by evaluating a function at every coordinate index (`numpy.fromfunction`).

## Details

- `fn` — Function of one number per axis: `fn(i_0, i_1, ...)`.
- `shape` — Shape of the grid.

## Examples

### Basic Examples

```ts
fromfunction((i, j) => i + 10 * j, [2, 2]); // => [[0, 10], [1, 11]]
```

## See Also

[[`indices`](../i-1/indices.md)](../i-1/indices.md) gives the raw index arrays, [[`ndgrid`](../n-1/ndgrid.md)](../n-1/ndgrid.md) spreads coordinate vectors.
