# semidefiniteOptimization

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/mathprog/cone-programming.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/mathprog/cone-programming.ts)

**Surfaces:** functions export

**Usage**

```ts
semidefiniteOptimization(c: ProgramVector, matrices: readonly ProgramMatrix[], equality?: AffineEquality, opts: ConicSolverOptions = {}): ConicOptimizationResult
```

**Aliases:** `SemidefiniteOptimization`

**See Also:** [`coneprog`](../c-1/coneprog.md) · [`conicOptimization`](../c-1/conicOptimization.md) · [`secondOrderConeOptimization`](secondOrderConeOptimization.md) · [`secondordercone`](secondordercone.md)
<!-- END GENERATED -->

Linear objective over a semidefinite cone (Wolfram `SemidefiniteOptimization`).

## Details

- `semidefiniteOptimization(c, matrices, equality?, opts?)` minimizes `c . x` under the linear matrix inequality `a0 + x1 a1 + ... + xk ak >= 0` — one symmetric matrix per coefficient — plus the optional equality `aeq . x + beq = 0`.
- The result carries the minimizer, the objective `fun`, the matrix slack `slack[0]` and its dual `dual[0]`; the interior-point solver walks the cone directly.

## Examples

### Basic Examples

The largest eigenvalue of `[[2, 1], [1, 2]]` as `min t` under `t I - M >= 0`:

```ts
semidefiniteOptimization(
  [1],
  [
    [
      [-2, -1],
      [-1, -2],
    ],
    [
      [1, 0],
      [0, 1],
    ],
  ]
).fun; // => 2.9999999999999973
```

## See Also

[`conicOptimization`](../c-1/conicOptimization.md) names the cones in Wolfram style, and [`secondOrderConeOptimization`](secondOrderConeOptimization.md) carries the quadratic-cone front end.
