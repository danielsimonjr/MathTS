# createSpace

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/elementwise-and-fitting/mesh-space.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/elementwise-and-fitting/mesh-space.ts)

**Surfaces:** functions export

**Usage**

```ts
createSpace(f: SpaceCurveFunction | SpaceCurveFunctionTuple, options?: CreateSpaceOptions): SpaceResult
createSpace(f: SpaceCurveFunction | SpaceCurveFunctionTuple, t0: NumericOrUnit, t1: NumericOrUnit, tGrid?: number): SpaceResult
createSpace(f: MeshFunction | MeshFunctionTuple, options: CreateMeshOptions & { s0: NumericOrUnit; s1: NumericOrUnit }): MeshResult
createSpace(f: MeshFunction | MeshFunctionTuple, s0: NumericOrUnit, s1: NumericOrUnit, t0: NumericOrUnit, t1: NumericOrUnit, sGrid?: number, tGrid?: number): MeshResult
createSpace(f: SpaceCurveFunction | SpaceCurveFunctionTuple | MeshFunction | MeshFunctionTuple, optionsOrT0?: CreateSpaceOptions | CreateMeshOptions | NumericOrUnit, t1OrS1?: NumericOrUnit, tGridOrT0?: number | NumericOrUnit, t1Arg?: NumericOrUnit,...
```

**See Also:** [`createMesh`](createMesh.md)
<!-- END GENERATED -->

`{ X, Y, Z }` coordinates for a parametric 3-D space curve (Mathcad `CreateSpace`).

## Details

- `createSpace(f, options?)` samples `f(t) = [x(t), y(t), z(t)]` (or the tuple `[fx, fy, fz]`) on `tGrid` points over `t ∈ [t0, t1]` (defaults: `[-5, 5]`, 20 points) and returns `{ X, Y, Z }` vectors of length `tGrid`, accepted directly by [`curve3d`](../../../plot/three/c-s/curve3d.md) and [`scatter3d`](../../../plot/three/c-s/scatter3d.md).
- The positional form `createSpace(f, t0, t1, tGrid?)` is the bound-by-position variant. When two parameter bounds `(s0, s1, t0, t1, sGrid?, tGrid?)` or options with `s0` / `s1` are passed, the call delegates to [`createMesh`](createMesh.md) and returns `MeshResult` matrices instead of curve vectors.
- Bounds and callback outputs accept `Unit` values of a compatible base; the result then carries `xUnit` / `yUnit` / `zUnit` unit labels. The option `map` applies a 3-D coordinate map (for example `sph2xyz` or `cyl2xyz`) to every sample.
- Bounds must be finite and ordered (`t1 > t0`), and `tGrid` must be an integer `>= 2`. The call throws a `TypeError` for invalid types or mismatched `Unit`s, and a `RangeError` otherwise.
- The package root of `@danielsimonjr/mathts-plot` re-exports `createSpace` as a public builder.

## Examples

### Basic Examples

```ts
const s = createSpace((t) => [t, t * t, 2 * t], { t0: 0, t1: 1, tGrid: 3 });
s.X; // => [0, 0.5, 1]
s.Y; // => [0, 0.25, 1]
s.Z; // => [0, 1, 2]
```

### Curve Input

```ts
const s = createSpace((t) => [t, t * t, 2 * t], { t0: 0, t1: 1, tGrid: 3 });
s.X.length; // => 3
s.Z[2]; // => 2
```

## See Also

[`createMesh`](createMesh.md) is the 2-parameter surface form, and [`curve3d`](../../../plot/three/c-s/curve3d.md) renders the returned curve.
