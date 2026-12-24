# jointCategoricalDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/extended-families/sample-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/extended-families/sample-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
jointCategoricalDist<T>(axes: readonly (readonly T[])[], weights?: NestedWeights): JointCategoricalDistribution<T>
```

**See Also:** [`categoricalDist`](../c-d/categoricalDist.md) · [`dataDist`](../c-d/dataDist.md) · [`histogramDist`](histogramDist.md)
<!-- END GENERATED -->

Joint distribution of several categorical variables.

## Details

- `axes` lists the distinct labels of each axis; `weights` is a nested array of non-negative weights.
- `marginal(axis)` returns the law of one axis; `conditional(axis, given)` conditions on the other axes.

## Examples

### Basic Examples

```ts
const d = jointCategoricalDist(
  [
    ['a', 'b'],
    ['x', 'y'],
  ],
  [
    [1, 2],
    [3, 4],
  ]
);
d.pmf(['b', 'x']); // => 0.3
d.marginal(0).pmf('b'); // => 0.7
```

## See Also

[`categoricalDist`](../c-d/categoricalDist.md), [`multinomialDist`](../m/multinomialDist.md), [`dirichletDist`](../c-d/dirichletDist.md), and [`multivariateHypergeometricDist`](../m/multivariateHypergeometricDist.md).
