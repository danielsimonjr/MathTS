# VectorAround

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/vector-around.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/vector-around.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
VectorAround(values: readonly (number | UnitInstance)[], uncertainty: VectorAroundUncertainty): VectorAroundValue
VectorAround(values: readonly AroundValue[]): VectorAroundValue
```

<!-- END GENERATED -->

Construct a vector of possibly correlated uncertain values (Wolfram `VectorAround` parity).

## Details

- `VectorAround([x1, x2], [d1, d2])` gives independent values with standard uncertainties; a `n x n` covariance matrix or a `[uncertainties, correlation]` pair carries correlation.
- `VectorAround([a1, a2])` over `Around` values with symmetric uncertainties derives the uncertainties from them.
- The result is frozen and carries `value`, `uncertainty`, `covariance`, `correlation`, `unit`, `toArray()`, and the text form `{1 ± 0.1, 2 ± 0.2}`.
- Values may be `Unit`s of different dimensions; covariance entries then count the product of each pair's units.
- Non-finite or negative uncertainties, an asymmetric correlation matrix, a non-unit diagonal, or a non-positive-semidefinite matrix throw `RangeError`; an empty vector throws.

## Examples

### Basic Examples

```ts
VectorAround([1, 2], [0.1, 0.2]).uncertainty; // => [0.1, 0.2]
```

### Scope

```ts
VectorAround(
  [1, 2],
  [
    [0.04, 0.01],
    [0.01, 0.09],
  ]
).correlation[1][0]; // => 0.16666666666666669
VectorAround([Around(1, 0.1), Around(2, 0.2)]).uncertainty; // => [0.1, 0.2]
```

### Properties and Relations

```ts
AroundReplace((x, y) => x + y, VectorAround([1, 2], [0.1, 0.2])).uncertainty; // => 0.22360679775284875
```

## See Also

[`Around`](../a-f/Around.md), [`AroundReplace`](../a-f/AroundReplace.md), and [`isVectorAround`](../g-m/isVectorAround.md).
