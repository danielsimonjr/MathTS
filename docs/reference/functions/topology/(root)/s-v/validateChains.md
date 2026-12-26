# validateChains

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-topology`](https://github.com/danielsimonjr/MathTS/blob/main/topology/README.md)

**Source:** [`topology/src/homology.ts`](https://github.com/danielsimonjr/MathTS/blob/main/topology/src/homology.ts)

**Surfaces:** package root

**Usage**

```ts
validateChains(chains: FiniteChains, coefficients?: Coefficients): void
```

**See Also:** [`chainCohomology`](../a-r/chainCohomology.md) · [`chainHomology`](../a-r/chainHomology.md) · [`simplicialChains`](simplicialChains.md) · [`simplicialHomology`](simplicialHomology.md)
<!-- END GENERATED -->

Check that consecutive boundary maps compose to zero in the selected coefficient ring. Invalid inputs throw.

## Details

Each matrix must have one row per generator in the previous degree. The first has no rows. Entries are bigints. With prime coefficients the test checks compositions modulo the prime, so a chain valid over a field can fail over the integers.

## Examples

### Basic Examples

```ts
validateChains([
  { columns: 1, matrix: [] },
  { columns: 1, matrix: [[2n]] },
]) === undefined; // => true
```
