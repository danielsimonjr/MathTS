# frobeniusNumber

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/diophantine.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/diophantine.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
frobeniusNumber(input: readonly number[] | VectorMatrix): number
```

**See Also:** [`egyptianFraction`](../c-e/egyptianFraction.md) · [`fareySequence`](fareySequence.md) · [`linearDiophantine`](../i-l/linearDiophantine.md) · [`pellSolve`](../p-q/pellSolve.md) · [`sumOfTwoSquares`](../r-t/sumOfTwoSquares.md) · [`zeckendorf`](../v-z/zeckendorf.md)
<!-- END GENERATED -->

Find the largest integer that cannot be made from unlimited coins of the given denominations.

## Details

- `frobeniusNumber(coins)` returns the largest integer not representable as a non-negative integer combination of the coin values.
- The coins must be positive integers with overall gcd 1, otherwise a `RangeError` is thrown; a coin of 1 gives -1.
- The input can be an array or a vector matrix and is dispatched through the typed function `coinNumber`.

## Examples

### Basic Examples

```ts
frobeniusNumber([3, 5]); // => 7
frobeniusNumber([6, 9, 20]); // => 43
```

### Properties and Relations

```ts
frobeniusNumber([2, 3]); // => 1
frobeniusNumber([1, 5]); // => -1
```

### Applications

With boxes of 6, 9 and 20 items, check the largest impossible order and the next size.

```ts
const sizes = [6, 9, 20];
const gap = frobeniusNumber(sizes);
FrobeniusSolve(sizes, gap); // => []
FrobeniusSolve(sizes, gap + 1); // => [[1, 2, 1], [4, 0, 1]]
```

## See Also

[`FrobeniusSolve`](FrobeniusSolve.md) for listing the representations of a target and [`linearDiophantine`](../i-l/linearDiophantine.md) for the two-coin equation.
