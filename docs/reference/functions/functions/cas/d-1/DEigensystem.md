# DEigensystem

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/differential-equations/symbolic-eigen.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/differential-equations/symbolic-eigen.ts)

**Surfaces:** functions export

**Usage**

```ts
DEigensystem(operator: string | readonly string[], unknown: string, region: ParameterRange | readonly ParameterRange[], count: number, options: EigensystemOptions = {}): SymbolicEigensystem
```

**See Also:** [`DEigenvalues`](DEigenvalues.md)
<!-- END GENERATED -->

Closed-form eigenvalues and eigenfunctions of a linear differential operator.

## Details

- `DEigensystem(operator, unknown, region, count, options?)` returns `{ eigenvalues, eigenfunctions }`, smallest absolute eigenvalue first.
- `operator` is the operator applied to `u` (such as `-u''(x)` or `-u''(x) + x^2*u(x)`), or `[operator, ...conditions]`; conditions are homogeneous (`'u(0) = 0'`, `"u'(1) = 0"`, `'u(0, y) = 0'`, or `'u = 0'` for the whole boundary). An end without a condition has a zero derivative; at a singular or infinite end the function stays bounded.
- It handles constant coefficients on an interval with Dirichlet, Neumann, mixed, equal Robin or periodic conditions; the harmonic oscillator on the line and the half line; polynomial eigenfunction families (Legendre, Chebyshev, Jacobi, Hermite, Laguerre); and sums of such operators in several variables on a box.
- `options.normalize` divides each eigenfunction by its norm; symbols count as positive.
- Throws a RangeError when the spectrum has no closed form here.

## Examples

### Basic Examples

```ts
DEigensystem(["-u''(x)", 'u = 0'], 'u(x)', ['x', 0, 'L'], 2); // => { eigenvalues: ['pi^2 / L^2', '4 * pi^2 / L^2'], eigenfunctions: ['sin(pi * x / L)', 'sin(2 * pi * x / L)'] }
```

## See Also

[`DEigenvalues`](DEigenvalues.md), [`NDEigensystem`](../n-o/NDEigensystem.md), [`NDEigenvalues`](../n-o/NDEigenvalues.md).
