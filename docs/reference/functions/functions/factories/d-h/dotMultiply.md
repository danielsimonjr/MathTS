# dotMultiply

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-05.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-05.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
dotMultiply(name: string, signatures: { [x: string]: (...args: never[]) => unknown; } | TypedFunction, ...moreSignatures: Array<{ [x: string]: (...args: never[]) => unknown; } | import("@daniel...
dotMultiply(...args: unknown[]): unknown
```

**See Also:** [`dotDivide`](dotDivide.md)
<!-- END GENERATED -->

Element-wise (Hadamard) product of two collections of the same shape.

## Details

- `dotMultiply(A, B)` multiplies entry by entry, and a scalar broadcasts against an array or matrix.
- This is distinct from matrix multiplication: a matrix operand gives the product of each position, not the row-column contraction.

## Examples

### Basic Examples

```ts
dotMultiply([1, 2, 3], [2, 1, 3]); // => [2,2,9]
dotMultiply(
  matrix([
    [1, 2],
    [3, 4],
  ]),
  2
).toArray(); // => [[2,4],[6,8]]
```

## See Also

[`dotDivide`](dotDivide.md) is the quotient twin, and the matrix product belongs to the [`multiply`](../../../arithmetic/arith-dispatch/m-s/multiply.md) of the typed dispatch layer.
