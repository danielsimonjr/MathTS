# CoefficientArrays

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-polynomial/poly-extract.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-polynomial/poly-extract.ts)

**Surfaces:** functions export

**Usage**

```ts
CoefficientArrays(polys: string | readonly string[], vars: readonly string[]): CoefficientTensor[]
```

**See Also:** [`Coefficient`](Coefficient.md) · [`CoefficientList`](CoefficientList.md) · [`Collect`](Collect.md) · [`Decompose`](../d-1/Decompose.md) · [`Discriminant`](../d-1/Discriminant.md) · [`Exponent`](../e/Exponent.md) · [`PolynomialGCD`](../p-q/PolynomialGCD.md) · [`Resultant`](../r/Resultant.md)
<!-- END GENERATED -->

The coefficient tensors of a polynomial or of a system.

## Details

- `CoefficientArrays(polys, vars)` returns `[c0, c1, ..., cD]`, one tensor per total degree; each `ck` contracts with the `k`-th powers of `vars` to give the degree-`k` part.
- For one polynomial `c0` is the constant, `c1` the length-`m` vector, `c2` the square upper-triangular tensor of the variables `m`; for a system of `r` polynomials each tensor gains a leading dimension `r` (for a linear system, `b` and `A`).
- The total degree must be at most 6.
- Symbols that are not in `vars` go into the coefficients.

## Examples

### Basic Examples

```ts
CoefficientArrays('2*x + 3*y + 1', ['x', 'y']); // => ['1', ['2', '3']]
CoefficientArrays(['x + y + 1', 'x - y'], ['x', 'y']); // => [['1', '0'], [['1', '1'], ['1', '-1']]]
```

## See Also

[`CoefficientList`](CoefficientList.md), [`Coefficient`](Coefficient.md), [`equationsToMatrix`](../e/equationsToMatrix.md).
