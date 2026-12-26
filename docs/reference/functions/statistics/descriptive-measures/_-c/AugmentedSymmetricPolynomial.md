# AugmentedSymmetricPolynomial

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/descriptive-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/descriptive-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
AugmentedSymmetricPolynomial(partition: readonly number[], data: NumericSequence): number
```

**See Also:** [`BiweightLocation`](BiweightLocation.md) · [`BiweightMidvariance`](BiweightMidvariance.md) · [`Counts`](Counts.md) · [`Cumulant`](Cumulant.md) · [`MinMax`](../m-o/MinMax.md) · [`RootMeanSquare`](../p-r/RootMeanSquare.md) · [`bayes_mvs`](bayes_mvs.md) · [`bounds`](bounds.md)
<!-- END GENERATED -->

Augmented symmetric polynomial of a data vector (`AugmentedSymmetricPolynomial[r, list]` parity): the sum over distinct index tuples of `x₁^p₁ · ... · xₖ^pₖ` for the exponent partition `r`.

## Details

- Returns 0 when the partition length exceeds the data length.
- Evaluated exactly over the power sums by Möbius inversion over set partitions; partition entries are non-negative integers.
- The partition length must be at most 10.

## Examples

### Basic Examples

```ts
AugmentedSymmetricPolynomial([1, 1], [1, 2, 3]); // => 22
AugmentedSymmetricPolynomial([2], [1, 2, 3]); // => 14
```

### Properties and Relations

`AugmentedSymmetricPolynomial([1, 1], x)` equals `(Σx)² − Σx²`.

## See Also

[`PowerSymmetricPolynomial`](../p-r/PowerSymmetricPolynomial.md) evaluates the plain power sums.
