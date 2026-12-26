# phypergeom

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/mathcad-hypergeometric.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/mathcad-hypergeometric.ts)

**Surfaces:** functions export

**Usage**

```ts
phypergeom(m: number, a: number, b: number, n: number): number
phypergeom(m: readonly number[], a: number, b: number, n: number): number[]
```

**See Also:** [`dhypergeom`](../c-e/dhypergeom.md) · [`qhypergeom`](qhypergeom.md) · [`rhypergeom`](../r-w/rhypergeom.md)
<!-- END GENERATED -->

Hypergeometric cumulative probability of at most `m` successes in a sample of `n` from `a` successes and `b` failures (`phypergeom` parity).

## Details

- Draw `n` items without replacement from a population of size `a + b`. A vector of cutoffs `m` gives one cumulative probability per cutoff for the same population.

## Examples

### Basic Examples

```ts
phypergeom(1, 5, 3, 4); // => 0.07142857142857142
```

## See Also

[`dhypergeom`](../c-e/dhypergeom.md).
