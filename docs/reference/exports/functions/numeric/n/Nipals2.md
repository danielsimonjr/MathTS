# Nipals2

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/regression-fits/nipals.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/regression-fits/nipals.ts)

**Surfaces:** functions export

**Usage**

```ts
Nipals2(nipals: NipalsResult, numAddPC: number, options: Omit<NipalsOptions, 'scale'> = {}): NipalsResult
```

**See Also:** [`Nipals`](Nipals.md) · [`PCAeigenvals`](../p/PCAeigenvals.md) · [`PCAvariance`](../p/PCAvariance.md) · [`loadings`](../l-1/loadings.md) · [`scores`](../s-1/scores.md)
<!-- END GENERATED -->

Additional NIPALS components from an earlier result (Mathcad `Nipals2`).

## Details

- `Nipals2(nipals, numAddPC, options?)` deflates the earlier `Nipals` result and extracts that many further components, returning a combined result; the earlier object goes unchanged.
- `options.maxiter` and `options.Acc` bound each component's inner loop.

## Examples

### Basic Examples

One more component lifts the second loading into place:

```ts
Nipals2(
  Nipals(
    [
      [2, 0],
      [0, 2],
      [-2, 0],
      [0, -2],
    ],
    1
  ),
  1
).loadings; // => [[1, 0], [0, 1]]
```

## See Also

[`Nipals`](Nipals.md) builds the first components this extends.
