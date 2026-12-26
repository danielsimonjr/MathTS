# linearDiophantine

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/diophantine.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/diophantine.ts)

**Surfaces:** functions export

**Usage**

```ts
linearDiophantine(a: number, b: number, c: number): { x: number; y: number; stepX: number; stepY: number } | null
```

**See Also:** [`egyptianFraction`](../c-e/egyptianFraction.md) · [`fareySequence`](../f-h/fareySequence.md) · [`frobeniusNumber`](../f-h/frobeniusNumber.md) · [`pellSolve`](../p-q/pellSolve.md) · [`sumOfTwoSquares`](../r-t/sumOfTwoSquares.md) · [`zeckendorf`](../v-z/zeckendorf.md)
<!-- END GENERATED -->

Solve a linear Diophantine equation in two unknowns and describe the full integer solution family.

## Details

- `linearDiophantine(a, b, c)` solves `a x + b y = c` over the integers and returns one solution `{ x, y, stepX, stepY }`.
- The general solution is `x = x + stepX · t`, `y = y + stepY · t` for any integer `t`.
- It returns `null` when the gcd of `a` and `b` does not divide `c`; `a = b = 0` with `c = 0` throws because every pair solves the equation.

## Examples

### Basic Examples

```ts
linearDiophantine(0, 5, 10); // => {"x":0,"y":2,"stepX":1,"stepY":0}
linearDiophantine(4, 6, 3); // => null
```

### Properties and Relations

```ts
linearDiophantine(4, 6, 8); // => {"x":-4,"y":4,"stepX":3,"stepY":-2}
linearDiophantine(3, 5, 1); // => {"x":2,"y":-1,"stepX":5,"stepY":-3}
```

## See Also

[`gcdExtended`](../f-h/gcdExtended.md) for the underlying Bézout coefficients, [`FrobeniusSolve`](../f-h/FrobeniusSolve.md) for non-negative solutions, and [`pellSolve`](../p-q/pellSolve.md) for a quadratic Diophantine equation.
