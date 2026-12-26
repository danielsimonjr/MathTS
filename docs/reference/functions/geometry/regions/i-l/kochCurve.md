# kochCurve

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/fractals-curves.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/fractals-curves.ts)

**Surfaces:** functions export

**Usage**

```ts
kochCurve(n: number): [number, number][]
```

**See Also:** [`cantorMesh`](../c/cantorMesh.md) · [`findCurvePath`](../d-f/findCurvePath.md) · [`hilbertCurve`](../g-h/hilbertCurve.md)
<!-- END GENERATED -->

`n`-th iteration planar Koch curve (Mathematica `KochCurve` parity).

## Details

- Starts from `[0, 0]` to `[1, 0]`; each iteration splits every segment in thirds, replacing the middle third with the equilateral outward spike.
- Order `n` produces `4^n + 1` vertices with total arc length exactly `(4 / 3)^n`.
- `n` is bounded (valid integer range `[0, 8]`).

## Examples

### Basic Examples

```ts
kochCurve(1).length; // => 5
kochCurve(0).length; // => 2
```

### Properties and Relations

```ts
kochCurve(2).length - kochCurve(1).length; // => 12
```

## See Also

[`hilbertCurve`](../g-h/hilbertCurve.md), [`sierpinskiCurve`](../s/sierpinskiCurve.md), and [`findCurvePath`](../d-f/findCurvePath.md).
