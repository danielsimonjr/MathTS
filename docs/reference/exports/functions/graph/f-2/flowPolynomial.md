# flowPolynomial

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/cycles-polynomials.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/cycles-polynomials.ts)

**Surfaces:** functions export

**Usage**

```ts
flowPolynomial(input: GraphInput, options?: GraphPolynomialOptions): number[]
flowPolynomial(input: GraphInput, k: number, options?: GraphPolynomialOptions): number
flowPolynomial(input: GraphInput, k?: number | GraphPolynomialOptions, options?: GraphPolynomialOptions): number[] | number
```

**See Also:** [`edgeCycleMatrix`](../e/edgeCycleMatrix.md) · [`findFundamentalCycles`](../f-1/findFundamentalCycles.md) · [`tuttePolynomial`](../t-u/tuttePolynomial.md)
<!-- END GENERATED -->

Flow polynomial: the number of nowhere-zero flows modulo `k`.

## Details

- Without `k` the call returns the coefficients in ascending powers, and with `k` the value at that integer.
- The value at `k` counts the assignments of `1 .. k - 1` to the edges, in a fixed orientation, for which inflow equals outflow modulo `k` at every vertex.
- It equals `(-1)^(m - n + c) T(0, 1 - k)` for the Tutte polynomial `T`, is zero for a graph with a bridge, and is `1` for a graph without edges.
- Direction and weights are ignored; `options.maxStates` bounds the computation.

## Examples

### Basic Examples

```ts
flowPolynomial(cycleGraph(5)); // => [-1,1]
flowPolynomial(cycleGraph(5), 3); // => 2
```

## See Also

[`tuttePolynomial`](../t-u/tuttePolynomial.md), [`chromaticPolynomial`](../c/chromaticPolynomial.md), [`findFundamentalCycles`](../f-1/findFundamentalCycles.md).
