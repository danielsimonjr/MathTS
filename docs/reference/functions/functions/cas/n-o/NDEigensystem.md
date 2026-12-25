# NDEigensystem

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/differential-equations/numeric-eigen.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/differential-equations/numeric-eigen.ts)

**Surfaces:** functions export

**Usage**

```ts
NDEigensystem(operator: string | readonly string[], unknown: string, region: ParameterRange | readonly ParameterRange[], count: number, options: NDEigenOptions = {}): NumericEigensystem
```

**See Also:** [`NDEigenvalues`](NDEigenvalues.md)
<!-- END GENERATED -->

The first eigenvalues and eigenfunctions of a differential operator, numerically.

## Details

- `NDEigensystem(operator, unknown, region, count, options?)` returns `{ eigenvalues, eigenfunctions }` as numeric objects, smallest eigenvalue first; the eigenfunctions are callable interpolating functions.
- The operator, unknown, region and conditions follow the form of `DEigensystem`: the operator applied to `u`, with homogeneous conditions; bounds and conditions must hold finite numbers.
- Throws a RangeError when the bounds or a condition holds a symbol without a value.

## Examples

### Basic Examples

```ts
NDEigensystem(["-u''(x)", 'u = 0'], 'u(x)', ['x', 0, 1], 2).eigenvalues; // => [9.869604401089193, 39.47841760435738]
```

## See Also

[`DEigensystem`](../d-1/DEigensystem.md), [`NDEigenvalues`](NDEigenvalues.md), [`NDSolveValue`](NDSolveValue.md).
