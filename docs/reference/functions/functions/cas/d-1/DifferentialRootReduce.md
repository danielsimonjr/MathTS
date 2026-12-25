# DifferentialRootReduce

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/differential-equations/differential-root.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/differential-equations/differential-root.ts)

**Surfaces:** functions export

**Usage**

```ts
DifferentialRootReduce(expr: string, variable: string): DifferentialRootForm
```

<!-- END GENERATED -->

The linear ODE with polynomial coefficients behind an expression.

## Details

- `DifferentialRootReduce(expr, x)` returns a record with `equation` (the ODE of least order that the closure rules give), `coefficients`, `initial` (values at the first of the points 0, 1, 1/2, 2, 3 where the equation is regular), and `order`.
- The expression can use sums, products and whole powers of rational functions, powers and roots of them, `exp`, `sin`, `cos`, `sinh`, `cosh`, logarithms, inverse functions, error functions and the other integrals of such functions, Bessel and Airy functions of rational arguments; roots are allowed as arguments of functions with an equation of order 2 in even powers.
- Throws a RangeError when the expression is not of this class, such as `tan(x)`.

## Examples

### Basic Examples

```ts
DifferentialRootReduce('exp(2*x)', 'x').equation; // => 'diff(y(x), x, 1) - 2 * y(x) == 0'
DifferentialRootReduce('x*exp(x)', 'x').coefficients; // => ['-x - 1', 'x']
DifferentialRootReduce('x*exp(x)', 'x').initial; // => ['y(1) == e']
```

## See Also

[`DifferenceRootReduce`](DifferenceRootReduce.md), [`D`](D.md), [`DSolve`](DSolve.md).
