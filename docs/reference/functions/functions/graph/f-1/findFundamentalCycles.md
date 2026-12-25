# findFundamentalCycles

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/cycles-polynomials.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/cycles-polynomials.ts)

**Surfaces:** functions export

**Usage**

```ts
findFundamentalCycles(input: GraphInput): EdgePair[][]
```

**See Also:** [`edgeCycleMatrix`](../e/edgeCycleMatrix.md) · [`flowPolynomial`](../f-2/flowPolynomial.md) · [`tuttePolynomial`](../t-u/tuttePolynomial.md)
<!-- END GENERATED -->

Fundamental cycles of a graph, as lists of edges.

## Details

- There is one cycle per edge outside a spanning forest, so `m - n + c` cycles for `m` edges, `n` vertices and `c` components.
- Each cycle is a list of `[from, to]` pairs in walking direction; a loop gives `[[v, v]]`.
- The cycles form a basis of the cycle space, and a directed graph is read as undirected.
- [`cycleBasis`](../c/cycleBasis.md) gives the same cycles as vertex lists.

## Examples

### Basic Examples

```ts
findFundamentalCycles(cycleGraph(3)); // => [[[1,2],[2,0],[0,1]]]
```

## See Also

[`cycleBasis`](../c/cycleBasis.md), [`edgeCycleMatrix`](../e/edgeCycleMatrix.md), [`allCycles`](../a-b/allCycles.md).
