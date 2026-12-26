# barycentric_interpolate

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/splines-and-interpolation/rational-and-barycentric.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/splines-and-interpolation/rational-and-barycentric.ts)

**Surfaces:** functions export

**Usage**

```ts
barycentric_interpolate(xi: SplineVectorInput, yi: SplineVectorInput, x: number, options?: BarycentricOptions): number
barycentric_interpolate(xi: SplineVectorInput, yi: SplineVectorInput, x: SplineVectorInput, options?: BarycentricOptions): number[]
barycentric_interpolate(xi: SplineVectorInput, yi: SplineVectorInput, x: number | SplineVectorInput, options: BarycentricOptions = {}): number | number[]
```

**See Also:** [`padecoef`](../p/padecoef.md)
<!-- END GENERATED -->

Barycentric Lagrange polynomial interpolation.

## Details

- `barycentric_interpolate(xi, yi, x)` evaluates the degree-`n` Lagrange interpolant through the points `(xi[i], yi[i])` in barycentric form, which stays stable even for Chebyshev-like node counts where the Lagrange sum would over- or underflow.
- `x` may be one number (a number result) or an array (an array result).
- `options.der` (default `0`) selects the derivative order at `x` instead of the value.
- Repeated nodes in `xi` throw; the nodes must be distinct.

## Examples

### Basic Examples

Interpolate `f(x) = x^2` through its integer values and evaluate at `0.5`:

```ts
barycentric_interpolate([0, 1, 2, 3], [0, 1, 4, 9], 0.5); // => 0.25
```

### Properties and Relations

The interpolant passes through the data nodes:

```ts
barycentric_interpolate([0, 1, 2, 3], [0, 1, 4, 9], 2); // => 4
```

Derivatives read with `der`:

```ts
barycentric_interpolate([0, 1, 2, 3], [0, 1, 4, 9], 0.5, { der: 1 }); // => 1
```

## See Also

[`Thiele`](../t-w/Thiele.md) interpolates with continued fractions instead, and [`linterp`](../l-1/linterp.md) is the piecewise-linear shortcut.
