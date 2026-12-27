# coxianDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/extended-families/passage-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/extended-families/passage-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
coxianDist(alphas: ArrayLike<number>, rates: ArrayLike<number>): Distribution
```

**See Also:** [`firstPassageTimeDist`](../e-f/firstPassageTimeDist.md)
<!-- END GENERATED -->

Coxian distribution: the time through exponential phases with continuation probabilities.

## Details

- `alphas` has `m - 1` probabilities in `[0, 1]` and `rates` has `m` positive rates.
- From phase `i` the process goes on to phase `i + 1` with probability `alphas[i]` and ends with `1 - alphas[i]`.

## Examples

### Basic Examples

```ts
coxianDist([0.5], [1, 2]).mean; // => 1.25
coxianDist([0.5], [1, 2]).variance; // => 1.1875
```

## See Also

[`erlangDist`](../e-f/erlangDist.md), [`hypoexponentialDist`](../h-j/hypoexponentialDist.md), [`hyperexponentialDist`](../h-j/hyperexponentialDist.md), and `phaseTypeDist`.
