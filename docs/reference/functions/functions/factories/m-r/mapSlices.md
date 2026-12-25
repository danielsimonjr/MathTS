# mapSlices

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-04.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-04.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
mapSlices(name: string, signatures: { [x: string]: (...args: never[]) => unknown; } | TypedFunction, ...moreSignatures: Array<{ [x: string]: (...args: never[]) => unknown; } | import("@daniel...
mapSlices(...args: unknown[]): unknown
```

**Aliases:** `apply`

**See Also:** [`concat`](../a-c/concat.md) · [`csAmd`](../a-c/csAmd.md) · [`csCounts`](../a-c/csCounts.md) · [`csSqr`](../a-c/csSqr.md) · [`csSymperm`](../a-c/csSymperm.md) · [`inv`](../i-l/inv.md) · [`isInteger`](../i-l/isInteger.md) · [`lsolve`](../i-l/lsolve.md)
<!-- END GENERATED -->

Reduce every axis-aligned slice of an array or matrix to one value through a callback.

## Details

- The call form is `mapSlices(A, dim, cb)`: `cb` receives each slice of `A` along dimension `dim` (an array of the slice's entries) and returns a scalar; the result has one fewer dimension than `A`.
- `mapSlices([[1, 2], [3, 4]], 0, cb)` reduces down the columns (`[4, 6]` for a sum), and `dim 1` across the rows (`[3, 7]`).
- A matrix input returns a matrix of the input storage, an array an array; a dimension outside the rank throws, and the dimension counts from zero.

## Examples

### Basic Examples

```ts
mapSlices(
  [
    [1, 2],
    [3, 4],
  ],
  0,
  (v) => v.reduce((a, b) => a + b, 0)
); // => [4,6]
mapSlices(
  [
    [1, 2],
    [3, 4],
  ],
  1,
  (v) => v.reduce((a, b) => a + b, 0)
); // => [3,7]
```

## See Also

[`map`](map.md) transforms entry by entry, and [`diff`](../d-h/diff.md) is a fixed two-term version of the same slice walk.
