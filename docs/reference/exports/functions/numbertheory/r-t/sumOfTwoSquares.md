# sumOfTwoSquares

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/diophantine.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/diophantine.ts)

**Surfaces:** functions export

**Usage**

```ts
sumOfTwoSquares(n: number): Array<[number, number]>
```

**See Also:** [`egyptianFraction`](../c-e/egyptianFraction.md) · [`fareySequence`](../f-h/fareySequence.md) · [`frobeniusNumber`](../f-h/frobeniusNumber.md) · [`linearDiophantine`](../i-l/linearDiophantine.md) · [`pellSolve`](../p-q/pellSolve.md) · [`zeckendorf`](../v-z/zeckendorf.md)
<!-- END GENERATED -->

List every representation of a non-negative integer as a sum of two squares.

## Details

- `sumOfTwoSquares(n)` returns all pairs `[a, b]` with `0 <= a <= b` and `a^2 + b^2 = n`, ordered by `a`.
- The search runs over `a` and checks the remaining value with an integer square root, so no floating-point equality decides a representation.
- `n` must be a non-negative safe integer; an empty list means that no representation exists.

## Examples

### Basic Examples

```ts
sumOfTwoSquares(25); // => [[0, 5], [3, 4]]
sumOfTwoSquares(3); // => []
```

### Properties and Relations

```ts
sumOfTwoSquares(50); // => [[1, 7], [5, 5]]
sumOfTwoSquares(0); // => [[0, 0]]
```

## See Also

[`isPrimePower`](../i-l/isPrimePower.md) and [`factorInteger`](../f-h/factorInteger.md) for multiplicative information about representations, and [`squaresR`](squaresR.md), when present, for the number of ordered representations.
