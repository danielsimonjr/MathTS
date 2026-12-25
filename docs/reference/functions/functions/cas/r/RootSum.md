# RootSum

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/polynomial-algebra/root-sum.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/polynomial-algebra/root-sum.ts)

**Surfaces:** functions export

**Usage**

```ts
RootSum(poly: string | number, variable: string, summand: string | number): RootSumResult
```

**See Also:** [`SolveAlways`](../s-1/SolveAlways.md)
<!-- END GENERATED -->

A sum over the roots of a polynomial.

## Details

- `RootSum(poly, variable, summand)` sums the summand over all roots of the polynomial, repeated by multiplicity, and returns a record with `exact` (the exact value, or `null`), `value` (the numeric value, or `null` when the sum holds parameters) and the text through `String(result)`.
- A rational function of the root gives an exact value without the roots (the trace of a matrix); another summand, such as `exp(x)`, gives a numeric value.
- Throws a RangeError when the summand has a pole at a root.

## Examples

### Basic Examples

```ts
RootSum('x^3 - x + 1', 'x', '1/(x + 2)').exact; // => '11/5'
RootSum('x^2 - 2', 'x', 'exp(x)').value; // => 4.356367113217141
```

## See Also

[`Roots`](Roots.md), [`Resultant`](Resultant.md), [`RootReduce`](RootReduce.md).
