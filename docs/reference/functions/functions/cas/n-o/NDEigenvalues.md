# NDEigenvalues

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/differential-equations/numeric-eigen.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/differential-equations/numeric-eigen.ts)

**Surfaces:** functions export

**Usage**

```ts
NDEigenvalues(operator: string | readonly string[], unknown: string, region: ParameterRange | readonly ParameterRange[], count: number, options: NDEigenOptions = {}): number[]
```

**See Also:** [`NDEigensystem`](NDEigensystem.md)
<!-- END GENERATED -->

The first eigenvalues of a differential operator, numerically.

## Details

- `NDEigenvalues(operator, unknown, region, count, options?)` returns the first `count` eigenvalues as numbers, smallest first; the operator, unknown, region and conditions follow the form of `DEigensystem`, with finite numbers.
- Throws a RangeError when the bounds or a condition holds a symbol without a value.

## Examples

### Basic Examples

```ts
NDEigenvalues("-u''(x) + x^2*u(x)", 'u(x)', ['x', -5, 5], 2); // => [0.9999999998398436, 2.999999992290182]
```

## See Also

[`NDEigensystem`](NDEigensystem.md), [`DEigensystem`](../d-1/DEigensystem.md), [`NDSolveValue`](NDSolveValue.md).
