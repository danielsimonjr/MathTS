# root

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/root-finding/fsolve.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/root-finding/fsolve.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
root(F: FsolveField, x0: number | readonly number[], opts?: FsolveOptions & { fullOutput?: false; }): number[]
root(F: FsolveField, x0: UnitInstance | readonly UnitInstance[] | readonly NumericOrUnit[], opts?: FsolveOptions & { fullOutput?: false; }): NumericOrUnit[]
root(F: FsolveField, x0: number | readonly number[] | VectorMatrix, opts: FsolveOptions & { fullOutput: true; }): OptimizeResult
root(F: FsolveField, x0: VectorMatrix, opts?: FsolveOptions & { fullOutput?: false; }): ReturnType<typeof vectorResult>
```

**See Also:** [`fsolve`](../f-2/fsolve.md)
<!-- END GENERATED -->

General root-finder dispatcher over numbers, unit vectors and matrices.

## Details

- `root(F, x0, opts?)` solves `F(x) = 0` for a scalar or vector residual map, accepting plain numbers, homogeneous and per-coordinate unit vectors and boxed/native matrix states, always returning the solution vector; the tolerances and iteration budget ride on `opts`.
- Under the hood the damped-Newton engine of `fsolve` runs, with the unit adapters converting end to end.

## Examples

### Basic Examples

A scalar root and a vector system:

```ts
root(Math.sin, 3); // => [3.141592653589793]
root((x) => [x[0] * x[0] - 2, x[1] - 1], [1, 1]); // => [1.414213562375, 1]
```

## See Also

[`fsolve`](../f-2/fsolve.md) is the typed form, [`rootScalar`](rootScalar.md) dispatches the scalar methods, and [`halley`](../g-h/halley.md)/[`newton`](../n/newton.md) iterate directly.
