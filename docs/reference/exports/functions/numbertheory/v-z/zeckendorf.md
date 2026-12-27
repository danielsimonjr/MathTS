# zeckendorf

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/diophantine.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/diophantine.ts)

**Surfaces:** functions export

**Usage**

```ts
zeckendorf(n: number): number[]
```

**See Also:** [`egyptianFraction`](../c-e/egyptianFraction.md) · [`fareySequence`](../f-h/fareySequence.md) · [`frobeniusNumber`](../f-h/frobeniusNumber.md) · [`linearDiophantine`](../i-l/linearDiophantine.md) · [`pellSolve`](../p-q/pellSolve.md) · [`sumOfTwoSquares`](../r-t/sumOfTwoSquares.md)
<!-- END GENERATED -->

Write a non-negative integer as a sum of distinct, non-consecutive Fibonacci numbers.

## Details

- `zeckendorf(n)` returns the Zeckendorf representation as descending Fibonacci parts, using the greedy algorithm.
- No two returned parts are consecutive Fibonacci numbers, and the parts are distinct by construction.
- `zeckendorf(0)` is the empty list; negative or fractional arguments throw `RangeError`.

## Examples

### Basic Examples

```ts
zeckendorf(100); // => [89, 8, 3]
zeckendorf(0); // => []
```

### Properties and Relations

```ts
zeckendorf(12); // => [8, 3, 1]
zeckendorf(1); // => [1]
```

## See Also

[`Fibonorial`](../f-h/Fibonorial.md) for a product over Fibonacci numbers and [`continuedFraction`](../c-e/continuedFraction.md) for another number representation.
