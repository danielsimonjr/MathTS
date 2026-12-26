# sierpinskiCurve

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/space-filling.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/space-filling.ts)

**Surfaces:** functions export

**Usage**

```ts
sierpinskiCurve(n: number): [number, number][]
```

**See Also:** [`mengerMesh`](../m-n/mengerMesh.md) · [`peanoCurve`](../o-p/peanoCurve.md) · [`sierpinskiMesh`](sierpinskiMesh.md)
<!-- END GENERATED -->

`n`-th closed Sierpinski curve vertices (Mathematica `SierpinskiCurve` parity).

## Details

- The closed curve touches every side of the unit square; the last vertex joins the first (vertices are not repeated).
- Order `n` produces `4^(n + 1)` points and spans the whole unit square.

## Examples

### Basic Examples

```ts
sierpinskiCurve(1).length; // => 16
```

## See Also

[`sierpinskiMesh`](sierpinskiMesh.md), [`kochCurve`](../i-l/kochCurve.md), and [`hilbertCurve`](../g-h/hilbertCurve.md).
