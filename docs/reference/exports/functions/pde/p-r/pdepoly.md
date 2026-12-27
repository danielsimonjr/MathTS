# pdepoly

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-geometry/csg-shapes.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-geometry/csg-shapes.ts)

**Surfaces:** functions export

**Usage**

```ts
pdepoly(x: readonly number[], y: readonly number[], label = 'P1'): PDEShape
```

**See Also:** [`pdearcl`](pdearcl.md) · [`pdecirc`](pdecirc.md) · [`pdeellip`](pdeellip.md) · [`pderect`](pderect.md)
<!-- END GENERATED -->

Wolfram-style polygon shape for `decsg` (MATLAB `pdepoly(x, y, label)`).

## Details

- Returns a `PDEShape` record with `gd` column type `2` `[2, n, x1..xn, y1..yn]` and the `label` (default `'P1'`); the polygon may be closed implicitly by repeating the first vertex.
- The vertex lists `x` and `y` must have equal length.

## Examples

### Basic Examples

```ts
const s = pdepoly([0, 1, 1, 0], [0, 0, 1, 0]);
s.label; // => 'P1'
s.gd[0]; // => 2
s.gd[1]; // => 4
```

## See Also

[`pderect`](pderect.md), [`pdecirc`](pdecirc.md), and [`decsg`](../a-d/decsg.md).
