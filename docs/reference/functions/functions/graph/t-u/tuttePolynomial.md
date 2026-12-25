# tuttePolynomial

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/cycles-polynomials.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/cycles-polynomials.ts)

**Surfaces:** functions export

**Usage**

```ts
tuttePolynomial(input: GraphInput, options?: GraphPolynomialOptions): number[][]
tuttePolynomial(input: GraphInput, x: number, y: number, options?: GraphPolynomialOptions): number
tuttePolynomial(input: GraphInput, x?: number | GraphPolynomialOptions, y?: number, options?: GraphPolynomialOptions): number[][] | number
```

**See Also:** [`edgeCycleMatrix`](../e/edgeCycleMatrix.md) · [`findFundamentalCycles`](../f-1/findFundamentalCycles.md) · [`flowPolynomial`](../f-2/flowPolynomial.md)
<!-- END GENERATED -->

Tutte polynomial `T(x, y)` of a graph.

## Details

- Without `x` and `y` the call returns the coefficient matrix `t`, where `t[i][j]` is the coefficient of `x^i y^j`; both values must be given together to evaluate.
- For a connected graph `T(1, 1)` counts the spanning trees and `T(2, 1)` the forests, and `T(2, 2)` is always `2^m`.
- Direction and weights are ignored, and loops and parallel edges count.
- The computation is exact; long narrow graphs are easy, and a dense graph above about twelve vertices can exceed `options.maxStates` and throw `RangeError`.

## Examples

### Basic Examples

```ts
tuttePolynomial(cycleGraph(3)); // => [[0,1],[1,0],[1,0]]
tuttePolynomial(cycleGraph(3), 1, 1); // => 3
tuttePolynomial(pathGraph(3), 2, 2); // => 4
```

## See Also

[`flowPolynomial`](../f-2/flowPolynomial.md), [`chromaticPolynomial`](../c/chromaticPolynomial.md), [`cycleBasis`](../c/cycleBasis.md).
