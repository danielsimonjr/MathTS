# fareySequence

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/diophantine.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/diophantine.ts)

**Surfaces:** functions export

**Usage**

```ts
fareySequence(n: number): Array<[number, number]>
```

**See Also:** [`egyptianFraction`](../c-e/egyptianFraction.md) · [`frobeniusNumber`](frobeniusNumber.md) · [`linearDiophantine`](../i-l/linearDiophantine.md) · [`pellSolve`](../p-q/pellSolve.md) · [`sumOfTwoSquares`](../r-t/sumOfTwoSquares.md) · [`zeckendorf`](../v-z/zeckendorf.md)
<!-- END GENERATED -->

List the Farey sequence of a given order as reduced numerator-denominator pairs.

## Details

- `fareySequence(n)` returns every reduced fraction in `[0, 1]` with denominator at most `n` as `[numerator, denominator]`, in ascending order.
- The first pair is `[0, 1]` and the last is `[1, 1]`; the count is about `0.304 n^2`.
- An allocation guard rejects orders where `3n^2` exceeds the limit, so `n` must be a positive safe integer no greater than 5773.

## Examples

### Basic Examples

```ts
fareySequence(3); // => [[0, 1], [1, 3], [1, 2], [2, 3], [1, 1]]
fareySequence(4); // => [[0, 1], [1, 4], [1, 3], [1, 2], [2, 3], [3, 4], [1, 1]]
```

### Properties and Relations

```ts
fareySequence(1); // => [[0, 1], [1, 1]]
fareySequence(5).length; // => 11
```

## See Also

[`rat`](../r-t/rat.md) and [`rationalApproximation`](../r-t/rationalApproximation.md) for single rational approximations, and [`eulerPhi`](../../typed/e-1/eulerPhi.md) for the count of reduced fractions with a fixed denominator.
