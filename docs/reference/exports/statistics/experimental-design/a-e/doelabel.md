# doelabel

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/experimental-design/doe-utilities.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/experimental-design/doe-utilities.ts)

**Surfaces:** functions export

**Usage**

```ts
doelabel(design: readonly (readonly number[])[], factorNames?: readonly string[], opts?: DoeLabelOptions): DoeLabelResult
```

**See Also:** [`Residual`](../r-w/Residual.md) · [`addReplicates`](addReplicates.md) · [`addruns`](addruns.md) · [`coefci`](coefci.md) · [`effects`](effects.md) · [`effectsgraph`](effectsgraph.md) · [`randomize`](../r-w/randomize.md) · [`randomizeRunOrder`](../r-w/randomizeRunOrder.md)
<!-- END GENERATED -->

Attach factor names, run labels and natural units to a design (the Mathcad form).

## Details

- `doelabel(design, factorNames?, opts?)` names the columns (defaults 'A', 'B', ...) and labels the runs (prefix + index); `{ bounds }` decodes the coded columns to natural units.

## Examples

### Basic Examples

```ts
const l = doelabel(
  [
    [1, -1],
    [-1, 1],
  ],
  ['T', 'C'],
  {
    bounds: [
      [100, 200],
      [0, 1],
    ],
  }
);
Object.keys(l).join(' '); // => 'factorNames runLabels codedDesign naturalDesign rows'
```

## See Also

[`fullFactorialDOE`](../f-q/fullFactorialDOE.md) labels a fresh design instead of a given one.
