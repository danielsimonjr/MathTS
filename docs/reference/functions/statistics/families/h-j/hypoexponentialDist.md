# hypoexponentialDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/parametric-families/phase-type.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/parametric-families/phase-type.ts)

**Surfaces:** functions export

**Usage**

```ts
hypoexponentialDist(rates: ArrayLike<number>): Distribution
```

<!-- END GENERATED -->

Hypoexponential (generalized Erlang) distribution: the sum of independent exponential waiting times.

## Details

- `rates` are the positive rates of the stages (1 to 200).
- Equal rates give the Erlang law.

## Examples

### Basic Examples

```ts
hypoexponentialDist([1, 2]).mean; // => 1.5
hypoexponentialDist([1, 2]).variance; // => 1.25
```

## See Also

[`erlangDist`](../e-f/erlangDist.md), [`exponentialDist`](../e-f/exponentialDist.md), [`hyperexponentialDist`](../h-j/hyperexponentialDist.md), and [`coxianDist`](../c-d/coxianDist.md).
