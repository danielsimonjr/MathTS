# solveBoxLcp

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/optimizers/box-lcp.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/optimizers/box-lcp.ts)

**Surfaces:** functions export

**Usage**

```ts
solveBoxLcp(A: ArrayLike<number>, b: ArrayLike<number>, lo: ArrayLike<number>, hi: ArrayLike<number>, x: { readonly length: number; [i: number]: number }, options?: BoxLcpOptions): BoxLcpResult
```

<!-- END GENERATED -->

Box-constrained linear complementarity problem solver.

## Details

- `solveBoxLcp(A, b, lo, hi, x, options?)` solves the LCP `w = A x - b, 0 <= w in (lo <= x <= hi) complementarity` by the boxed Lemke-style path — the contact solver behind the physics module; `x` updates in place and returns `undefined`, so read the solution from the array (or from `options.result`, which the run fills).
- `lo`/`hi` hold `-Infinity`/`Infinity` freely with `lo[i] <= hi[i]`; the result `{ iterations, residual, converged }` reports the path.

## Examples

### Basic Examples

Unbounded least-squares style case:

```ts
const x = [0, 0];
solveBoxLcp([2, -1, -1, 2], [1, 1], [0, 0], [Infinity, Infinity], x);
x; // => [0.9999999999708962, 0.9999999999854481]
```

## See Also

[`nnls`](../n/nnls.md) carries the plain non-negative least-squares case, and [`solveBlock`](../../cas/s-1/solveBlock.md) wraps the Mathcad user surface.
