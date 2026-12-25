# usolveAll

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-04.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-04.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
usolveAll(...args: unknown[]): unknown[][][] | DenseMatrix[]
```

**See Also:** [`concat`](../a-c/concat.md) · [`csAmd`](../a-c/csAmd.md) · [`csCounts`](../a-c/csCounts.md) · [`csSqr`](../a-c/csSqr.md) · [`csSymperm`](../a-c/csSymperm.md) · [`inv`](../i-l/inv.md) · [`isInteger`](../i-l/isInteger.md) · [`lsolve`](../i-l/lsolve.md)
<!-- END GENERATED -->

Solve the upper triangular system `U·x = b` and return every solution.

## Details

- The result is the array of solutions the system admits; the common case is one solution inside an outer array, as `usolveAll(U, b)[0]` reads.
- A non-trivial structure surfaces as more than one solution, which the plain [`usolve`](usolve.md) does not report.
- The call mirrors `usolve` on the argument forms (matrix or array containers).

## Examples

### Basic Examples

```ts
usolveAll(
  [
    [2, 1],
    [0, 3],
  ],
  [4, 9]
); // => [[[0.5],[3]]]
```

## See Also

[`usolve`](usolve.md) returns the same system without the outer array, and [`lsolveAll`](../i-l/lsolveAll.md) is the lower-triangular twin.
