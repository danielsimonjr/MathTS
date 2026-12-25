# lup

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-13.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-13.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
lup(name: string, signatures: { [x: string]: (...args: never[]) => unknown; } | TypedFunction, ...moreSignatures: Array<{ [x: string]: (...args: never[]) => unknown; } | import("@daniel...
lup(...args: unknown[]): unknown
```

**See Also:** [`column`](../a-c/column.md) · [`cross`](../a-c/cross.md) · [`csChol`](../a-c/csChol.md) · [`csLu`](../a-c/csLu.md) · [`csSpsolve`](../a-c/csSpsolve.md) · [`diff`](../d-h/diff.md) · [`freqz`](../d-h/freqz.md) · [`indexFn`](indexFn.md)
<!-- END GENERATED -->

LU factorization with partial pivoting.

## Details

- `lup(A)` returns `{ L, U, P? }`: the unit lower triangular `L`, the upper triangular `U` and (when the factorization permutes rows) the permutation `P`, with `L·U = P·A`.
- A matrix input returns matrix factors with `.toArray()`; an array input may return plain arrays for `L` and `U`, and `P` is present only when rows were swapped.
- Non-square inputs throw the square check of the underlying factorization.

## Examples

### Basic Examples

```ts
const r = lup(
  matrix([
    [1, 2],
    [3, 4],
  ])
);
r.L.toArray(); // => [[1,0],[0.3333333333333333,1]]
r.U.toArray(); // => [[3,4],[0,0.6666666666666667]]
```

## See Also

[`lusolve`](lusolve.md) reuses a factorization to solve right-hand sides, and [`slu`](../s-t/slu.md) is the sparse variant of the same decomposition.
