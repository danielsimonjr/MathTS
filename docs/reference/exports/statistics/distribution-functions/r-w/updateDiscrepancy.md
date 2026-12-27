# updateDiscrepancy

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/qmc-discrepancy.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/qmc-discrepancy.ts)

**Surfaces:** functions export

**Usage**

```ts
updateDiscrepancy(xNew: readonly number[], sample: readonly (readonly number[])[], initialDisc: number): number
```

**See Also:** [`discrepancy`](../c-e/discrepancy.md) · [`geometricDiscrepancy`](../f-k/geometricDiscrepancy.md) · [`scale`](scale.md)
<!-- END GENERATED -->

Incremental centered-discrepancy update after adding a point (`scipy.stats.qmc.update_discrepancy` parity).

## Details

- Takes the new point, the previous point set, and the `iterative` discrepancy of that set from [`discrepancy`](../c-e/discrepancy.md).

## Examples

### Basic Examples

```ts
const init = discrepancy(
  [
    [0.1, 0.2],
    [0.6, 0.8],
  ],
  { iterative: true }
);
init; // => 0.1620611111111111
updateDiscrepancy(
  [0.4, 0.5],
  [
    [0.1, 0.2],
    [0.6, 0.8],
  ],
  init
); // => 0.05428333333333313
```

## See Also

[`discrepancy`](../c-e/discrepancy.md).
