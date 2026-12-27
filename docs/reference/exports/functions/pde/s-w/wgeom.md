# wgeom

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-geometry/geometry-file.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-geometry/geometry-file.ts)

**Surfaces:** functions export

**Usage**

```ts
wgeom(dl: number[][] | PDEGeometry, name = 'geom2d'): string
```

<!-- END GENERATED -->

Serializes a 2-D geometry as MATLAB geometry M-file source text.

## Details

- `wgeom(dl, name?)` returns the source text of a geometry function `function [x,y]=name(bs,s)` whose embedded `dl=[...]` matrix drives `initmesh`-style meshing; the header comment records the edge count.
- `dl` may be a decomposed geometry matrix or a 2-D `PDEGeometry`; a 3-D geometry throws, a name that is not a valid MATLAB function name throws `TypeError`, and the matrix is padded to the full 12 rows.
- The function is returned as text because the package also runs without a file system: write it to `<name>.m` in the caller.

## Examples

### Basic Examples

```ts
const dl = decsg([1, 0, 0, 1], 'C1', ['C1']).dl;
const src = wgeom(dl);
src.split('\n')[0]; // => 'function [x,y]=geom2d(bs,s)'
```

## See Also

[`decsg`](../a-d/decsg.md) and [`geometryFromEdges`](../g-l/geometryFromEdges.md).
