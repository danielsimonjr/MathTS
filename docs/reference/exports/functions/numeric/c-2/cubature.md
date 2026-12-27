# cubature

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/quadrature/cubature.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/quadrature/cubature.ts)

**Surfaces:** functions export

**Usage**

```ts
cubature(f: (x: number[]) => number, a: readonly number[], b: readonly number[], opts?: CubatureOptions & { vectorized?: false }): CubatureResult<number>
cubature(f: (x: number[]) => number | NDNumericInput, a: readonly number[], b: readonly number[], opts?: CubatureOptions & { vectorized?: false }): CubatureResult<NDNumericArray>
cubature(f: (xs: number[][]) => readonly (number | NDNumericInput)[], a: readonly number[], b: readonly number[], opts: CubatureOptions & { vectorized: true }): CubatureResult<NDNumericArray>
cubature(f: | ((x: number[]) => number | NDNumericInput) | ((xs: number[][]) => readonly (number | NDNumericInput)[]), a: readonly number[], b: readonly number[], opts: CubatureOptions = {}): CubatureResult<NDNumericArray>
```

<!-- END GENERATED -->

Adaptive multidimensional cubature over a hypercube (SciPy `cubature`).

## Details

- `cubature(f, a, b)` integrates the point-valued or array-valued integrand `f` over the box `[a[0], b[0]] x ... x [a[d-1], b[d-1]]`, adaptively subdividing with a Genz-Malik rule; `a` and `b` bound at least one finite or infinite dimension.
- The result `{ value, error, converged, status, subdivisions, neval }` reports the estimate, its error bound and the subdivision count; `opts.rule`, `opts.rtol`, `opts.atol`, `opts.maxSubdivisions` and the singular `opts.points` tune the run, and `opts.vectorized: true` batches integrand calls.
- Empty or mismatched bounds, non-finite limit entries and unsupported rule dimensions throw.

## Examples

### Basic Examples

Integrate `cos(x) + cos(y)` over the unit square, whose exact value is `2 sin(1) ~ 1.68294`:

```ts
cubature((x) => Math.cos(x[0]) + Math.cos(x[1]), [0, 0], [1, 1]).value; // => 1.6829419696157917
```

The full result carries the convergence status:

```ts
cubature((x) => Math.cos(x[0]) + Math.cos(x[1]), [0, 0], [1, 1]).converged; // => true
```

## See Also

[`dblquad`](../d/dblquad.md) integrates one inner and one outer variable, [`tplquad`](../t-w/tplquad.md) extends to three, and [`quadgk`](../q/quadgk.md) is the 1-D adaptive rule.
