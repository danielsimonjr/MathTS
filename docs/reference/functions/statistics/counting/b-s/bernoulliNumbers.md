# bernoulliNumbers

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/counting/counts.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/counting/counts.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
bernoulliNumbers(n: number): number[]
```

**See Also:** [`bernoulli`](bernoulli.md) · [`combinations`](combinations.md) · [`combinationsWithRep`](combinationsWithRep.md) · [`multinomial`](multinomial.md) · [`permutations`](permutations.md)
<!-- END GENERATED -->

The array of Bernoulli numbers `[B_0, B_1, ..., B_n]`.

## Details

- `B_0 = 1`, `B_1 = -1/2`, and every odd `B_n` with `n > 1` is `0`, matching SciPy's `bernoulli(n)`.
- The negative `n` and the non-integer `n` throw a `RangeError`.
- For an even `n` above 258 the magnitude overflows a double: entries past that point are `Infinity` or `-Infinity`.
- The single-index form is [`bernoulli`](bernoulli.md), which also takes `bigint`, `Fraction` and `BigNumber` indices and gives the exact rational.
- The array holds doubles; exact rational values are a `bernoulli` call away.

## Examples

### Basic Examples

```ts
bernoulliNumbers(4); // => [1, -0.5, 0.166666666667, 0, -0.0333333333333]
bernoulliNumbers(1); // => [1, -0.5]
```

## See Also

[`bernoulli`](bernoulli.md) returns one Bernoulli number, in exact rational forms.
