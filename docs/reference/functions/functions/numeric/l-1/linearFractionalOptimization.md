# linearFractionalOptimization

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/mathprog/transformed-programs.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/mathprog/transformed-programs.ts)

**Surfaces:** functions export

**Usage**

```ts
linearFractionalOptimization(objective: FractionalObjective, inequality?: { a: ProgramMatrix; b: ProgramVector }, equality?: AffineEquality): LinearFractionalResult
```

**Aliases:** `LinearFractionalOptimization`

**See Also:** [`geometricOptimization`](../g-h/geometricOptimization.md)
<!-- END GENERATED -->

Minimize a ratio of affine functions over a polyhedron (Wolfram `LinearFractionalOptimization`).

## Details

- `linearFractionalOptimization({ alpha, beta, gamma, delta }, inequality?, equality?)` minimizes `(alpha . x + beta) / (gamma . x + delta)` under `a . x + b >= 0` and `aeq . x + beq = 0`, by the Charnes-Cooper substitution into one linear program.
- A denominator that changes sign over the feasible set throws a `RangeError`; the result `{ x, fun, success, status }` carries the minimizer and the ratio value.

## Examples

### Basic Examples

Minimize `(x + 1) / (x + 2)` for `0 <= x <= 3`, which bottoms at `x = 0`:

```ts
linearFractionalOptimization(
  { alpha: [1], beta: 1, gamma: [1], delta: 2 },
  { a: [[1], [-1]], b: [0, 3] }
);
// => { x: [0], fun: 0.5, success: true, status: 'optimal' }
```

## See Also

[`geometricOptimization`](../g-h/geometricOptimization.md) posynomializes instead, and [`conicOptimization`](../c-1/conicOptimization.md) carries the cone stack behind both.
