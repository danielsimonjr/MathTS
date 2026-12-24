# decsg

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-geometry/csg.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-geometry/csg.ts)

**Surfaces:** functions export

**Usage**

```ts
decsg(gd: number[][] | number[], sf?: string, ns?: string[] | number[][]): PDEDecsgResult
```

**See Also:** [`csgdel`](csgdel.md)
<!-- END GENERATED -->

2-D Constructive Solid Geometry decomposition (MATLAB `decsg`).

## Details

- `decsg(gd, sf?, ns?)` parses the shape columns of the geometry description matrix `gd`, splits every boundary curve at the pairwise intersections of all primitives, and returns `{ dl, bt }` — the decomposed geometry matrix `dl` (MATLAB's `dl` convention, one column per edge segment) and the boolean table `bt` (`nPrimitives × nSubdomains`).
- `sf` is the set formula over the named solids (`'R1+C1'`, `'R1-C1'`, ...); omitted, it is the sum of all names. `ns` supplies the names row (one name per `gd` column); a formula name without a matching `ns` entry throws `decsg: unknown solid name`.
- Supported column types: `[1, xc, yc, R]` circle, `[2, n, x.., y..]` polygon, `[3, 4, ..corners..]` rectangle, `[4, xc, yc, a, b, rot]` ellipse — built by [`pdecirc`](../p-r/pdecirc.md), [`pdepoly`](../p-r/pdepoly.md), [`pderect`](../p-r/pderect.md) and [`pdeellip`](../p-r/pdeellip.md).
- `gd` may be a single flat column or a matrix (column per shape).

## Examples

### Basic Examples

```ts
const g = decsg([3, 4, 0, 1, 1, 0, 0, 1, 1, 0.5], 'R1', ['R1']);
g.dl.length; // => 7
g.bt.length; // => 1
```

### Scope

```ts
const g = decsg([1, 0, 0, 1], 'C1', ['C1']);
geometryArea(fegeometry(g.dl)); // => 3.141592653589793
const cut = decsg([1, 0, 0, 1], 'C1', ['C1']);
csgdel(cut.dl).dl.length; // => 10
```

## See Also

[`pdecirc`](../p-r/pdecirc.md), [`pderect`](../p-r/pderect.md), [`csgdel`](csgdel.md), and [`wgeom`](../s-w/wgeom.md).
