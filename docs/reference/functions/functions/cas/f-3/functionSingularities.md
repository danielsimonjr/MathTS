# functionSingularities

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-core/singularities.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-core/singularities.ts)

**Surfaces:** functions export

**Usage**

```ts
functionSingularities(expr: string, varName = 'x', options?: FunctionSingularitiesOptions): FunctionSingularitiesResult
```

<!-- END GENERATED -->

The real singularities of an expression.

## Details

- `functionSingularities(expr, x?, options?)` reports the poles, branch points and logarithmic singularities in one variable: `{ variable, conditions, points, singularities }`.
- It supports rational functions, negative and fractional powers, the radian and degree trigonometric functions (`tan`, `sec`, `cot`, `csc`, `tand`, ...), hyperbolic poles, logarithms, square roots, inverse trig and hyperbolic branch points, and `gamma`.
- `options.domain: [min, max]` filters the points and enumerates the periodic ones.

## Examples

### Basic Examples

```ts
functionSingularities('1/(x^2 - 1)', 'x').points.length; // => 2
functionSingularities('tan(x)', 'x', { domain: [0, 10] }).points.length; // => 3
```

## See Also

[`functionDiscontinuities`](../f-2/functionDiscontinuities.md), [`functionPoles`](functionPoles.md), [`discontPoints`](../d-2/discontPoints.md).
