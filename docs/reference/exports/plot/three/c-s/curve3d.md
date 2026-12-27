# curve3d

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-plot`](https://www.npmjs.com/package/@danielsimonjr/mathts-plot)

**Source:** [`plot/src/three/points3d.ts`](https://github.com/danielsimonjr/MathTS/blob/main/plot/src/three/points3d.ts)

**Surfaces:** package root

**Usage**

```ts
curve3d(space: { X: unknown; Y: unknown; Z: unknown; }, opts?: P3Opts): string
curve3d(x: unknown, y: unknown, z: unknown, opts?: P3Opts): string
```

**See Also:** [`scatter3d`](scatter3d.md)
<!-- END GENERATED -->

Parametric 3-D curve, projected to SVG (default) or TikZ.

## Details

- `curve3d(x, y, z, opts?)` draws a line through `(x, y, z)` coordinate arrays. The coordinate arrays accept number arrays, `Float64Array` and 1-D `Matrix` inputs. Only complete triples up to the length of the shortest array are plotted.
- `curve3d(space, opts?)` takes the `{ X, Y, Z }` object of [`createSpace`](../../../functions/numeric/c-1/createSpace.md) directly.
- The camera has azimuth 45 degrees and elevation 25 degrees by default; the options `azim` and `elev` set it. Each coordinate axis is normalized into `[-1, 1]` before projection.
- Segments draw far-to-near (painter's order) with edge opacity 0.4 to 1.0, so the near part of the curve stays on top. The output is SVG text (default) or TikZ (`format: 'tikz'`).

## Examples

### Basic Examples

```ts
const svg = curve3d([0, 1], [0, 1], [0, 1]);
(svg.match(/<line /g) || []).length; // => 1
```

### Scope

Pass the sampled coordinates from `createSpace` directly.

```ts
const s = createSpace((t) => [t, t * t, 2 * t], { t0: 0, t1: 1, tGrid: 3 });
curve3d(s).includes('<line x1'); // => true
```

### Possible Issues

With only two heights, three horizontal coordinates give two complete points and one segment.

```ts
const svg = curve3d([0, 1, 2], [0, 1, 4], [0, 2]);
(svg.match(/<line /g) || []).length; // => 1
```

## See Also

[`scatter3d`](scatter3d.md) plots the vertices as points, [`surface`](surface.md) renders the 2-parameter surface form, and [`createSpace`](../../../functions/numeric/c-1/createSpace.md) produces the `{ X, Y, Z }` curve input.
