# csgdel

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-geometry/csg.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-geometry/csg.ts)

**Surfaces:** functions export

**Usage**

```ts
csgdel(dl: number[][], bt?: number[][], bl?: number[]): PDEDecsgResult
```

**See Also:** [`decsg`](decsg.md)
<!-- END GENERATED -->

Deletes border segments of a decomposed geometry matrix (MATLAB `csgdel`).

## Details

- `csgdel(dl, bt?, bl?)` merges the subdomains separated by the deleted border segments; `bl` names the 1-based border segment IDs to delete and defaults to every interior border.
- Returns the updated `{ dl, bt }` with merged subdomain IDs; `dl` must have at least 7 rows (MATLAB's decomposed geometry convention) and `bt` is carried through unchanged in layout.
- [`decsg`](decsg.md) produces the matrix this function consumes.

## Examples

### Basic Examples

```ts
const g = decsg([1, 0, 0, 1], 'C1', ['C1']);
const d = csgdel(g.dl);
d.dl.length; // => 10
```

## See Also

[`decsg`](decsg.md) produces the input, and [`wgeom`](../s-w/wgeom.md) serializes the result.
