# optimalDOE

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/experimental-design/optimal-designs.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/experimental-design/optimal-designs.ts)

**Surfaces:** functions export

**Usage**

```ts
optimalDOE(numFactors: number, numRuns: number, opts?: OptimalDOEOptions): OptimalDOEResult
```

**See Also:** [`candexch`](../a-e/candexch.md) · [`candgen`](../a-e/candgen.md) · [`cordexch`](../a-e/cordexch.md) · [`daugment`](../a-e/daugment.md) · [`dcovary`](../a-e/dcovary.md) · [`rowexch`](../r-w/rowexch.md)
<!-- END GENERATED -->

Optimal design object under the 'D', 'A', 'I' or 'G' criterion.

## Details

- `optimalDOE(numFactors, numRuns, opts?)` maximizes `det(X^T X)` under 'D', minimizes the average parameter variance under 'A', and minimizes the average ('I') or maximum ('G') prediction variance over the candidate space.
- The `model`, the algorithm (`tries`, `maxIter`), `bounds`, `levels` and `seed` shape the search.

## Examples

### Basic Examples

```ts
optimalDOE(2, 4, { model: 'linear' }).design.length; // => 4
```

## See Also

[`candexch`](../a-e/candexch.md) is the D-only row form; [`cordexch`](../a-e/cordexch.md) the D-only coordinate form.
