# mengerMesh

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/space-filling.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/space-filling.ts)

**Surfaces:** functions export

**Usage**

```ts
mengerMesh(n: number, d?: number): DiscreteMeshRegionObject
```

**See Also:** [`peanoCurve`](../o-p/peanoCurve.md) · [`sierpinskiCurve`](../s/sierpinskiCurve.md) · [`sierpinskiMesh`](../s/sierpinskiMesh.md)
<!-- END GENERATED -->

`n`-th Menger sponge (3-D) or Sierpinski carpet (2-D) mesh (Mathematica `MengerMesh` parity).

## Details

- `d = 2` gives `8^n` squares of side `3^-n` (area `(8 / 9)^n`); `d = 3` gives `20^n` cubes of side `3^-n`.
- Neighbouring cells share vertices; cells are emitted in deterministic order.
- Iteration bounds: `n` up to `5` in 2-D and `3` in 3-D.

## Examples

### Basic Examples

```ts
mengerMesh(2, 2).kind; // => "mesh"
meshCellCount(mengerMesh(2, 2)); // => [96, 168, 64]
```

### Scope

```ts
meshCellCount(mengerMesh(1, 3)); // => [64, 144, 96, 20]
```

## See Also

[`sierpinskiMesh`](../s/sierpinskiMesh.md), [`cantorMesh`](../c/cantorMesh.md), and [`arrayMesh`](../a-b/arrayMesh.md).
