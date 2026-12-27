# pellSolve

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/diophantine.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/diophantine.ts)

**Surfaces:** functions export

**Usage**

```ts
pellSolve(d: number): { x: bigint; y: bigint } | null
```

**See Also:** [`egyptianFraction`](../c-e/egyptianFraction.md) · [`fareySequence`](../f-h/fareySequence.md) · [`frobeniusNumber`](../f-h/frobeniusNumber.md) · [`linearDiophantine`](../i-l/linearDiophantine.md) · [`sumOfTwoSquares`](../r-t/sumOfTwoSquares.md) · [`zeckendorf`](../v-z/zeckendorf.md)
<!-- END GENERATED -->

Find the fundamental integer solution of Pell's equation x^2 - d y^2 = 1.

## Details

- `pellSolve(d)` returns `{ x, y }` as bigints for the fundamental (smallest positive) solution of `x^2 - d y^2 = 1`.
- It uses the continued fraction of `sqrt(d)` and stops at the end of the first period with the correct parity.
- A non-positive or perfect-square `d` returns `null`; more than 100,000 continued-fraction steps throws `RangeError`.

## Examples

### Basic Examples

```ts
pellSolve(2); // => {"x":3n,"y":2n}
pellSolve(3); // => {"x":2n,"y":1n}
```

### Scope

```ts
pellSolve(61); // => {"x":1766319049n,"y":226153980n}
pellSolve(4); // => null
```

### Properties and Relations

```ts
pellSolve(2).x ** 2n - 2n * pellSolve(2).y ** 2n; // => 1n
```

## See Also

[`continuedFraction`](../c-e/continuedFraction.md) for the expansion that drives the algorithm and [`linearDiophantine`](../i-l/linearDiophantine.md) for the linear analogue.
