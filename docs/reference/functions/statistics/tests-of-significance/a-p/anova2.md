# anova2

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/tests-of-significance/two-way-anova.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/tests-of-significance/two-way-anova.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
anova2(data: f64[][][]): Anova2Result
```

<!-- END GENERATED -->

Balanced two-way ANOVA with replication (MATLAB `anova2`).

## Details

- `anova2(data)` takes `data[i][j]` as the replicates of level `i` of factor A crossed with level `j` of factor B (all cells of equal size, at least 2 levels and 2 replicates).
- The result carries `factorA`, `factorB` and `interaction`, each with `F`, `pValue` and the degrees of freedom.

## Examples

### Basic Examples

```ts
const r = anova2([
  [
    [1, 2],
    [3, 4],
    [5, 7],
  ],
  [
    [2, 3],
    [4, 5],
    [6, 8],
  ],
]);
r.factorB.F; // => 20.333333333333332
r.interaction.F; // => 2.3665827156630354e-30
```

## See Also

{anova@tests-of-significance} is the one-way and model form; {friedmanTest@tests-of-significance} is the rank alternative.
