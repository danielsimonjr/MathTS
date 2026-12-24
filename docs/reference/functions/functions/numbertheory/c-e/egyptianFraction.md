# egyptianFraction

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/diophantine.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/diophantine.ts)

**Surfaces:** functions export

**Usage**

```ts
egyptianFraction(p: number, q: number): number[]
```

**See Also:** [`fareySequence`](../f-h/fareySequence.md) · [`frobeniusNumber`](../f-h/frobeniusNumber.md) · [`linearDiophantine`](../i-l/linearDiophantine.md) · [`pellSolve`](../p-q/pellSolve.md) · [`sumOfTwoSquares`](../r-t/sumOfTwoSquares.md) · [`zeckendorf`](../v-z/zeckendorf.md)
<!-- END GENERATED -->

Decompose a positive rational into unit fractions with the greedy algorithm.

## Details

- `egyptianFraction(p, q)` returns the denominators of the greedy expansion of `p/q`, including `floor(p/q)` copies of 1 when the fraction is at least 1.
- Each step takes the smallest denominator `d` with `1/d <= remainder` and reduces the new remainder exactly with bigint arithmetic.
- `p` and `q` must be positive safe integers; the result can repeat a denominator when the whole-number part is nonzero.

## Examples

### Basic Examples

```ts
egyptianFraction(4, 5); // => [2, 4, 20]
egyptianFraction(4, 13); // => [4, 18, 468]
```

### Scope

```ts
egyptianFraction(7, 3); // => [1, 1, 3]
```

## See Also

[`rat`](../r-t/rat.md) and [`rationalApproximation`](../r-t/rationalApproximation.md) for rational representations, and [`continuedFraction`](continuedFraction.md) for another exact expansion of a rational.
