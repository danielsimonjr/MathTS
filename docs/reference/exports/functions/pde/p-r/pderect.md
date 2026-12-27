# pderect

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-geometry/csg-shapes.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-geometry/csg-shapes.ts)

**Surfaces:** functions export

**Usage**

```ts
pderect(xy: readonly number[], label = 'R1'): PDEShape
```

**See Also:** [`pdearcl`](pdearcl.md) · [`pdecirc`](pdecirc.md) · [`pdeellip`](pdeellip.md) · [`pdepoly`](pdepoly.md)
<!-- END GENERATED -->

Wolfram-style rectangle shape for `decsg` (MATLAB `pderect([xmin xmax ymin ymax])`).

## Details

- Returns a `PDEShape` record with `gd` column type `3` laid out as `[3, 4, x1, x2, x2, x1, y1, y1, y2, y2]` (the four corners) and the `label` (default `'R1'`).
- The argument is `[xmin, xmax, ymin, ymax]`; a degenerate rectangle (equal `xmin`/`xmax` or equal `ymin`/`ymax`) throws `RangeError: the rectangle has no area`.

## Examples

### Basic Examples

```ts
const s = pderect([0, 1, 0, 1]);
s.label; // => 'R1'
s.gd[0]; // => 3
```

### Possible Issues

```ts
let rejected = false;
try {
  pderect([0, 0, 1, 1]);
} catch (e) {
  rejected = e instanceof RangeError;
}
rejected; // => true
```

## See Also

[`pdecirc`](pdecirc.md), [`pdepoly`](pdepoly.md), and [`decsg`](../a-d/decsg.md).
