# scatter3d

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-plot`](https://www.npmjs.com/package/@danielsimonjr/mathts-plot)

**Source:** [`plot/src/three/points3d.ts`](https://github.com/danielsimonjr/MathTS/blob/main/plot/src/three/points3d.ts)

**Surfaces:** package root

**Usage**

```ts
scatter3d(space: { X: unknown; Y: unknown; Z: unknown; }, opts?: P3Opts): string
scatter3d(x: unknown, y: unknown, z: unknown, opts?: P3Opts): string
```

**See Also:** [`curve3d`](curve3d.md)
<!-- END GENERATED -->

3-D scatter of `(x, y, z)` point triples, projected to SVG (default) or TikZ.

## Details

- `scatter3d(x, y, z, opts?)` draws one 3-pixel point per coordinate triple. The coordinate arrays accept number arrays, `Float64Array` and 1-D `Matrix` inputs; series shorter than the longest get truncated to the shortest count.
- `scatter3d(space, opts?)` takes the `{ X, Y, Z }` object of [`createSpace`](../../../functions/numeric/c-1/createSpace.md) directly.
- The camera has azimuth 45 degrees and elevation 25 degrees by default; the options `azim` and `elev` set it. Each coordinate axis is normalized into `[-1, 1]` before projection.
- Points draw far-to-near (painter's order) with edge opacity 0.4 to 1.0, so the near points stay on top. The output is SVG text (default) or TikZ (`format: 'tikz'`).

## Examples

### Basic Examples

```ts
const svg = scatter3d([0, 1], [1, 0], [0, 2]);
(svg.match(/<circle/g) || []).length; // => 2
```

### Space Input

```ts
const s = createSpace((t) => [t, t * t, 2 * t], { t0: 0, t1: 1, tGrid: 3 });
scatter3d(s).startsWith('<svg'); // => true
```

## See Also

[`curve3d`](curve3d.md) connects the points with a line, and [`createSpace`](../../../functions/numeric/c-1/createSpace.md) produces the `{ X, Y, Z }` curve input.
