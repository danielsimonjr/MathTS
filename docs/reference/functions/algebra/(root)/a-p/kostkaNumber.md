# kostkaNumber

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-algebra`](https://github.com/danielsimonjr/MathTS/blob/main/algebra/README.md)

**Source:** [`algebra/src/tableaux.ts`](https://github.com/danielsimonjr/MathTS/blob/main/algebra/src/tableaux.ts)

**Surfaces:** package root

**Usage**

```ts
kostkaNumber(shape: readonly number[], weight: readonly number[]): bigint
```

**See Also:** [`hookLengths`](hookLengths.md) · [`inverseRsk`](inverseRsk.md) · [`littlewoodRichardson`](littlewoodRichardson.md) · [`rsk`](../q-t/rsk.md) · [`schurPolynomial`](../q-t/schurPolynomial.md) · [`semistandardTableaux`](../q-t/semistandardTableaux.md) · [`standardTableauCount`](../q-t/standardTableauCount.md) · [`standardTableaux`](../q-t/standardTableaux.md)
<!-- END GENERATED -->

Count semistandard tableaux with prescribed letter multiplicities.

## Details

The entry `weight[i]` counts copies of the letter `i + 1`. Each multiplicity must be a nonnegative integer. If the total weight differs from the size of the shape, the result is zero. The search supports up to 32 cells, 32 letters and 100,000 visited states.

## Examples

### Basic Examples

```ts
kostkaNumber([2, 1], [1, 1, 1]); // => 2n
kostkaNumber([2, 1], [2, 1]); // => 1n
kostkaNumber([2, 1], [1, 1]); // => 0n
```

### Properties and Relations

The weight `[2, 1]` gives the coefficient of `x^2*y` in [`schurPolynomial`](../q-t/schurPolynomial.md) for shape `[2, 1]` and variables `x` and `y`.
