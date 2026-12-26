# multivariateTaylor

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-core/series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-core/series.ts)

**Surfaces:** functions export

**Usage**

```ts
multivariateTaylor(expr: string, vars: string[], x0: f64[], n: number = 1): string
```

**See Also:** [`series`](../s-1/series-2.md) · [`seriesCoefficient`](../s-1/seriesCoefficient-2.md) · [`taylor`](../t-z/taylor.md)
<!-- END GENERATED -->

The multivariate Taylor polynomial.

## Details

- `multivariateTaylor(expr, vars, point?, order?)` expands the expression at the point (default 0) to the total degree `order`; the coefficients are numeric.

## Examples

### Basic Examples

```ts
multivariateTaylor('x*y', ['x', 'y'], [1, 1], 1); // => '1 + 1*(x - 1) + 1*(y - 1)'
```

## See Also

[`taylor`](../t-z/taylor.md), [`series`](../s-1/series-2.md), [`AsymptoticDSolveValue`](../a-1/AsymptoticDSolveValue.md)
