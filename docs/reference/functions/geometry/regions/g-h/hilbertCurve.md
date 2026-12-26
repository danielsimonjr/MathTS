# hilbertCurve

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/fractals-curves.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/fractals-curves.ts)

**Surfaces:** functions export

**Usage**

```ts
hilbertCurve(n: number, d?: number): number[][]
```

**See Also:** [`cantorMesh`](../c/cantorMesh.md) · [`findCurvePath`](../d-f/findCurvePath.md) · [`kochCurve`](../i-l/kochCurve.md)
<!-- END GENERATED -->

`n`-th order Hilbert curve points (Mathematica `HilbertCurve` parity).

## Details

- Maps Hilbert indices through the exact Gray-code decoder, so every consecutive pair of the `2^(d * n)` points differs by exactly one unit along one axis.
- Points lie on the integer grid `[0, 2^n - 1]^d` for curve order `n`, dimension `d` (default `2`).
- The curve visits every grid point exactly once.

## Examples

### Basic Examples

```ts
hilbertCurve(1); // => [[0, 0], [0, 1], [1, 1], [1, 0]]
```

## See Also

[`peanoCurve`](../o-p/peanoCurve.md), [`kochCurve`](../i-l/kochCurve.md), and [`findCurvePath`](../d-f/findCurvePath.md).
