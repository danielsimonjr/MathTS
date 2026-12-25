# usolve

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-04.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-04.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
usolve(name: string, signatures: { [x: string]: (...args: never[]) => unknown; } | TypedFunction, ...moreSignatures: Array<{ [x: string]: (...args: never[]) => unknown; } | import("@daniel...
usolve(...args: unknown[]): unknown
```

**See Also:** [`concat`](../a-c/concat.md) · [`csAmd`](../a-c/csAmd.md) · [`csCounts`](../a-c/csCounts.md) · [`csSqr`](../a-c/csSqr.md) · [`csSymperm`](../a-c/csSymperm.md) · [`inv`](../i-l/inv.md) · [`isInteger`](../i-l/isInteger.md) · [`lsolve`](../i-l/lsolve.md)
<!-- END GENERATED -->

Solve the upper triangular system `U·x = b`.

## Details

- `U` must be upper triangular; the solve runs backward without pivoting, so a zero on the diagonal makes the result unreliable (no singularity check runs here).
- The result is a column vector: an array of one-element rows for an array input, a column matrix for a matrix input.

## Examples

### Basic Examples

```ts
usolve(
  [
    [2, 1],
    [0, 3],
  ],
  [4, 9]
); // => [[0.5],[3]]
```

## See Also

[`lsolve`](../i-l/lsolve.md) is the lower-triangular mirror, and [`usolveAll`](usolveAll.md) wraps the same solve in the all-solutions form.
