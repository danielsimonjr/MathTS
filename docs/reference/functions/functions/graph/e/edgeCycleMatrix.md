# edgeCycleMatrix

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/cycles-polynomials.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/cycles-polynomials.ts)

**Surfaces:** functions export

**Usage**

```ts
edgeCycleMatrix(input: GraphInput): number[][]
```

**See Also:** [`findFundamentalCycles`](../f-1/findFundamentalCycles.md) · [`flowPolynomial`](../f-2/flowPolynomial.md) · [`tuttePolynomial`](../t-u/tuttePolynomial.md)
<!-- END GENERATED -->

Edge-cycle matrix: one row per fundamental cycle and one column per edge.

## Details

- The rows follow the order of [`findFundamentalCycles`](../f-1/findFundamentalCycles.md) and the columns the stored edge order.
- An entry is `1` when the cycle uses the edge, and `-1` when a directed cycle uses it against its direction.
- The rows form a basis of the cycle space, so the incidence matrix times the transposed matrix is zero, or zero modulo two for an undirected graph.
- A forest returns an empty matrix.

## Examples

### Basic Examples

```ts
edgeCycleMatrix(cycleGraph(3)); // => [[1,1,1]]
```

## See Also

[`findFundamentalCycles`](../f-1/findFundamentalCycles.md), [`cycleBasis`](../c/cycleBasis.md), [`incidenceMatrix`](../i-1/incidenceMatrix.md).
