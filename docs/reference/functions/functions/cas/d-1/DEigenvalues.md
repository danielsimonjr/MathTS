# DEigenvalues

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/differential-equations/symbolic-eigen.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/differential-equations/symbolic-eigen.ts)

**Surfaces:** functions export

**Usage**

```ts
DEigenvalues(operator: string | readonly string[], unknown: string, region: ParameterRange | readonly ParameterRange[], count: number): string[]
```

**See Also:** [`DEigensystem`](DEigensystem.md)
<!-- END GENERATED -->

Closed-form eigenvalues of a linear differential operator.

## Details

- `DEigenvalues(operator, unknown, region, count)` returns the first `count` eigenvalues, smallest absolute value first; the operator, unknown and region follow the form of [`DEigensystem`](../d-1/DEigensystem.md).
- Throws a RangeError when the spectrum has no closed form here.

## Examples

### Basic Examples

```ts
DEigenvalues("-u''(x) + x^2*u(x)", 'u(x)', ['x', '-Infinity', 'Infinity'], 3); // => ['1', '3', '5']
```

## See Also

[`DEigensystem`](DEigensystem.md), [`NDEigenvalues`](../n-o/NDEigenvalues.md), [`NDEigensystem`](../n-o/NDEigensystem.md).
