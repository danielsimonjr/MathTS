# luSolve

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/triangular/lu.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/triangular/lu.ts)

**Surfaces:** package root

**Usage**

```ts
luSolve(fac: LUResult, b: ArrayLike<number>): number[]
```

<!-- END GENERATED -->

Solve `A · x = b` from the LU factors of [`lu`](../../../functions/cas/j-l/lu.md).

## Details

- `luSolve({ L, U, P }, b)` applies the row permutation to `b`, forward-substitutes the unit lower-triangular `L`, and back-substitutes the upper-triangular `U`.
- Each call is O(n²), so factor once with [`lu`](../../../functions/cas/j-l/lu.md) and call `luSolve` once per right-hand side to solve many systems against the same matrix.
- `b` is a `number[]` or `Float64Array` of length `n`; the result is a plain `number[]`. A length mismatch throws.

## Examples

### Basic Examples

```ts
const fac = lu([
  [2, 1],
  [1, 3],
]);
luSolve(fac, [5, 10]); // => [1, 3]
```

## See Also

[`lu`](../../../functions/cas/j-l/lu.md) builds the factors, and [`lstsq`](lstsq.md) handles an over-determined system.
