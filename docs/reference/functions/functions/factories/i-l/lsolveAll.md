# lsolveAll

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-04.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-04.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
lsolveAll(...args: unknown[]): DenseMatrix[] | unknown[][][]
```

**See Also:** [`concat`](../a-c/concat.md) · [`csAmd`](../a-c/csAmd.md) · [`csCounts`](../a-c/csCounts.md) · [`csSqr`](../a-c/csSqr.md) · [`csSymperm`](../a-c/csSymperm.md) · [`inv`](inv.md) · [`isInteger`](isInteger.md) · [`lsolve`](lsolve.md)
<!-- END GENERATED -->

Solve the lower triangular system `L·x = b` and return every solution.

## Details

- The result is the array of solutions the system happens to admit; the common case is the single solution inside an outer array, as `lsolveAll(L, b)[0]` reads.
- A non-trivial null space surfaces as more than one solution, which the plain [`lsolve`](lsolve.md) does not report.
- The call mirrors `lsolve` on the other argument forms (matrix or array containers, scalar or column of the right-hand side).

## Examples

### Basic Examples

```ts
lsolveAll(
  [
    [2, 0],
    [1, 3],
  ],
  [4, 10]
); // => [[[2],[2.6666666666666665]]]
```

## See Also

[`lsolve`](lsolve.md) returns the same system without the outer array, and [`usolveAll`](../u-z/usolveAll.md) is the upper-triangular twin.
