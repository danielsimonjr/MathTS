# createMesh

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/elementwise-and-fitting/mesh-space.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/elementwise-and-fitting/mesh-space.ts)

**Surfaces:** functions export

**Usage**

```ts
createMesh(f: MeshFunction | MeshFunctionTuple, options?: CreateMeshOptions): MeshResult
createMesh(f: MeshFunction | MeshFunctionTuple, s0: NumericOrUnit, s1: NumericOrUnit, t0?: NumericOrUnit, t1?: NumericOrUnit, sGrid?: number, tGrid?: number): MeshResult
createMesh(f: MeshFunction | MeshFunctionTuple, optionsOrS0?: CreateMeshOptions | NumericOrUnit, s1Arg?: NumericOrUnit, t0Arg?: NumericOrUnit, t1Arg?: NumericOrUnit, sGridArg?: number, tGridArg?: number): MeshResult
```

**See Also:** [`createSpace`](createSpace.md)
<!-- END GENERATED -->

`{ X, Y, Z }` coordinate matrices for a 3-D surface (Mathcad `CreateMesh`).

## Details

- `createMesh(f, options?)` evaluates `f` on a `sGrid × tGrid` parameter grid (defaults: `s ∈ [-5, 5]`, `t ∈ [-5, 5]`, both grids 20 points). Row `i` spans the first parameter and column `j` the second, matching `numpy.meshgrid(s, t, indexing='ij')`. The positional form `createMesh(f, s0, s1, t0?, t1?, sGrid?, tGrid?)` is the bound-by-position variant.
- `f` is an explicit surface `(x, y) => z`, a parametric surface `(u, v) => [x, y, z]`, or the tuple `[fx, fy, fz]`. Bounds and grid sizes must be finite and ordered (`s1 > s0`, `t1 > t0`), and the grid counts must be integers `>= 2`.
- Bounds and callback outputs accept `Unit` values of a compatible base; the result then carries `xUnit` / `yUnit` / `zUnit` unit labels.
- The option `map` applies a 3-D coordinate map (for example `sph2xyz` or `cyl2xyz`) to every vertex.
- The result is accepted directly by [`surface`](../../../plot/three/c-s/surface.md) of `@danielsimonjr/mathts-plot`, and the package root of `@danielsimonjr/mathts-plot` re-exports `createMesh` as a public builder.
- The call throws a `TypeError` for invalid types or mismatched `Unit`s, and a `RangeError` for non-finite, inverted or degenerate bounds and grid sizes below 2.

## Examples

### Basic Examples

```ts
const m = createMesh((x, y) => x + y, { s0: 0, s1: 2, t0: 0, t1: 1, sGrid: 3, tGrid: 2 });
m.X; // => [[0, 0], [1, 1], [2, 2]]
m.Z; // => [[0, 1], [1, 2], [2, 3]]
```

### Options

```ts
const m = createMesh((x, y) => x + y, { s0: 0, s1: 2, t0: 0, t1: 1, sGrid: 3, tGrid: 2 });
m.X.length; // => 3
m.Y.length; // => 3
```

## See Also

[`createSpace`](createSpace.md) is the 1-parameter curve form, and [`surface`](../../../plot/three/c-s/surface.md) renders the returned mesh.
