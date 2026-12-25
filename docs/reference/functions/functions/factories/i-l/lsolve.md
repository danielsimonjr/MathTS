# lsolve

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-04.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-04.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
lsolve(name: string, signatures: { [x: string]: (...args: never[]) => unknown; } | TypedFunction, ...moreSignatures: Array<{ [x: string]: (...args: never[]) => unknown; } | import("@daniel...
lsolve(...args: unknown[]): unknown
```

**See Also:** [`concat`](../a-c/concat.md) · [`csAmd`](../a-c/csAmd.md) · [`csCounts`](../a-c/csCounts.md) · [`csSqr`](../a-c/csSqr.md) · [`csSymperm`](../a-c/csSymperm.md) · [`inv`](inv.md) · [`isInteger`](isInteger.md) · [`lsolveAll`](lsolveAll.md)
<!-- END GENERATED -->

Solve the lower triangular system `L·x = b`.

## Details

- `L` must be lower triangular; the solve runs forward without pivoting, so a zero on the diagonal makes the result unreliable (no singularity check runs here).
- The columns of `b` solve one by one, and the result is a column vector: an array in gives an array of one-element rows, a matrix in a column matrix.

## Examples

### Basic Examples

```ts
lsolve(
  [
    [2, 0],
    [1, 3],
  ],
  [4, 10]
); // => [[2],[2.6666666666666665]]
```

## See Also

[`usolve`](../u-z/usolve.md) is the upper-triangular mirror, and [`lusolve`](lusolve.md) solves a full system after the [`lup`](lup.md) factorization.
