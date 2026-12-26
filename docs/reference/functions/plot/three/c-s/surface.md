# surface

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-plot`](https://www.npmjs.com/package/@danielsimonjr/mathts-plot)

**Source:** [`plot/src/three/surface.ts`](https://github.com/danielsimonjr/MathTS/blob/main/plot/src/three/surface.ts)

**Surfaces:** package root

**Usage**

```ts
surface(z: unknown, opts?: Omit<PlotOptions, 'kind'> & { azim?: number; elev?: number; kind?: 'wireframe' | 'filled'; }): string
```

<!-- END GENERATED -->

3-D surface over a 2-D grid, projected to SVG (default) or TikZ.

## Details

- `surface(z, opts?)` renders a grid `z[row][col]` as filled quads (`kind: 'filled'`, the default): the quads sort back-to-front by mean depth (painter's algorithm) and take the viridis color of the mean grid height, with the theme grid color for the edges.
- `kind: 'wireframe'` draws a polyline per grid row and per grid column instead of the quads.
- `surface(mesh, opts?)` takes the `{ X, Y, Z }` mesh of [`createMesh`](../../../functions/numeric/c-1/createMesh.md) directly: `X` and `Y` must both be grids of the same `rows × cols` shape as `Z`, and a shape mismatch renders the empty-data chart, which prints `no data`.
- The camera has azimuth 45 degrees and elevation 25 degrees by default; the options `azim` and `elev` set it. The quads sort back-to-front with a depth tolerance of `1e-9` (the constant `DEPTH_EPS`): ties keep the face order, so the drawing order never rests on the last bit of a float.
- A grid with fewer than 2 rows or 2 columns renders the empty-data chart, which prints `no data`.
- The output is SVG text (default) or TikZ (`format: 'tikz'`).

## Examples

### Basic Examples

```ts
const svg = surface([
  [0, 1, 2],
  [1, 2, 3],
  [2, 3, 4],
]);
(svg.match(/<polygon/g) || []).length; // => 4
```

### Options

A two-by-two grid draws two row lines and two column lines in wireframe mode.

```ts
const svg = surface(
  [
    [0, 1],
    [1, 2],
  ],
  { kind: 'wireframe' }
);
(svg.match(/<polyline/g) || []).length; // => 4
```

### Possible Issues

A single row cannot span a surface patch. The rendered chart reports the missing grid dimension as empty data.

```ts
surface([[1, 2, 3]]).includes('no data'); // => true
```

## See Also

[`contour`](../../charts/b-u/contour.md) and [`heatmap`](../../charts/b-u/heatmap.md) render the same grid form in two dimensions, and [`createMesh`](../../../functions/numeric/c-1/createMesh.md) produces the `{ X, Y, Z }` mesh input.
