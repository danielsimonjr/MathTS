# intlinprog

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/mathprog/milp.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/mathprog/milp.ts)

**Surfaces:** functions export

**Usage**

```ts
intlinprog(f: ProgramVector, intcon: readonly number[] | IntegerConstraint, opts: IntlinprogOptions = {}): IntlinprogResult
```

**See Also:** [`milp`](../m/milp.md)
<!-- END GENERATED -->

Mixed-integer linear programming (MATLAB `intlinprog`).

## Details

- `intlinprog(f, intcon, opts)` minimizes `f^T x` subject to `A x <= b`, `Aeq x = beq` and `lb <= x <= ub`, with the variables at the zero-based `intcon` indices constrained to integers.
- The result `{ x, exitflag, ... }` carries the MATLAB exit flag (`1` solved, negative flags for infeasible, unbounded and limit stops); a variable without bounds is free.
- `intcon` may also be an `integerConstraint` carrying semicontinuous and semi-integer variables.

## Examples

### Basic Examples

A knapsack-style problem with one integer variable:

```ts
intlinprog([8, 1], [1], {
  A: [
    [-1, -2],
    [-4, -1],
    [2, 1],
  ],
  b: [14, -33, 20],
}).x; // => [6.5, 7]
```

## See Also

[`milp`](../m/milp.md) is the Wolfram-named form, and `intcon`'s [`integerConstraint`](integerConstraint.md) carries the semicontinuous variables.
