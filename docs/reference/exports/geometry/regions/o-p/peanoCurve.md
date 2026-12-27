# peanoCurve

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/space-filling.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/space-filling.ts)

**Surfaces:** functions export

**Usage**

```ts
peanoCurve(n: number, d?: number): number[][]
```

**See Also:** [`mengerMesh`](../m-n/mengerMesh.md) · [`sierpinskiCurve`](../s/sierpinskiCurve.md) · [`sierpinskiMesh`](../s/sierpinskiMesh.md)
<!-- END GENERATED -->

`n`-th Peano curve points (Mathematica `PeanoCurve` parity).

## Details

- A space-filling path visiting every point of a `3^n`-per-axis grid inside `[0, 1]^d`, from one corner to the opposite one.
- Consecutive vertices are exactly `1 / (3^n - 1)` apart; `d` is `2` (default) or `3`.
- Order bounds: `n` up to `5` in 2-D, `3` in 3-D.

## Examples

### Basic Examples

```ts
peanoCurve(1).length; // => 9
```

## See Also

[`hilbertCurve`](../g-h/hilbertCurve.md), [`sierpinskiCurve`](../s/sierpinskiCurve.md), and [`mengerMesh`](../m-n/mengerMesh.md).
