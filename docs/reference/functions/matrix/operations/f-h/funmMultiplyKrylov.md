# funmMultiplyKrylov

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/sparse-linalg/matrix-action-and-eigen.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/sparse-linalg/matrix-action-and-eigen.ts)

**Surfaces:** functions export

**Usage**

```ts
funmMultiplyKrylov(f: (H: number[][]) => number[][], A: LinearOperatorLike, b: readonly number[], opts?: FunmMultiplyKrylovOptions): number[]
```

**See Also:** [`eigsSparse`](../e/eigsSparse.md) · [`expmMultiply`](../e/expmMultiply.md) · [`lobpcg`](../l/lobpcg.md) · [`onenormest`](../n-o/onenormest.md)
<!-- END GENERATED -->

Compute `f(t·A)·b` with a restarted Krylov scheme.

## Details

- `funmMultiplyKrylov(f, A, b, opts?)` builds small Krylov bases `b, Ab, A²b, ...` of the operator action and applies `f` to the projected small matrix `H`, restarting with a new basis when the tolerance is not met (Afanasjew et al. 2008).
- `f` is a function on small dense matrices (e.g. `expm`), and `t` scales the action `f(t·A)·b`.
- `opts.atol`, `opts.rtol`, `opts.restartEveryM`, `opts.maxRestarts` tune the restart loop.

## Options

- `opts.t` — scale factor `t` in `f(t·A)·b` (default `1`).
- `opts.atol`, `opts.rtol` — convergence tolerances (`0` and `1e-6`).
- `opts.restartEveryM` — Krylov dimension per restart (default `min(20, n)`).
- `opts.maxRestarts` — restart cap (default `20`).

## Examples

### Basic Examples

```ts
funmMultiplyKrylov(
  (H) => H.map((r, i) => r.map((v, j) => (i === j ? Math.exp(v) : v))),
  [
    [0, 0],
    [0, 0],
  ],
  [1, 2]
); // => [1, 2]
```

## See Also

[`expmMultiply`](../e/expmMultiply.md) runs the specialized exponential action.
