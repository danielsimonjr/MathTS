# resize

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-04.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-04.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
resize(name: string, signatures: { [x: string]: (...args: never[]) => unknown; } | TypedFunction, ...moreSignatures: Array<{ [x: string]: (...args: never[]) => unknown; } | import("@daniel...
resize(...args: unknown[]): unknown
```

**See Also:** [`concat`](../a-c/concat.md) · [`csAmd`](../a-c/csAmd.md) · [`csCounts`](../a-c/csCounts.md) · [`csSqr`](../a-c/csSqr.md) · [`csSymperm`](../a-c/csSymperm.md) · [`inv`](../i-l/inv.md) · [`isInteger`](../i-l/isInteger.md) · [`lsolve`](../i-l/lsolve.md)
<!-- END GENERATED -->

Grow or shrink a collection to a shape, filling the new space.

## Details

- `resize(x, size, defaultValue?)` returns a container of the requested shape: entries keep their positions, a grown area fills with `defaultValue` (`0` by default), and shrinking keeps the leading slice.
- An array input gives an array, a matrix input a matrix of the storage of the input.

## Examples

### Basic Examples

```ts
resize(
  [
    [1, 2],
    [3, 4],
  ],
  [2, 3]
); // => [[1,2,0],[3,4,0]]
resize(
  [
    [1, 2],
    [3, 4],
  ],
  [2, 3],
  9
); // => [[1,2,9],[3,4,9]]
```

## See Also

[`reshape`](reshape.md) reinterprets the same entries without filling, and [`subset`](../s-t/subset.md) writes into one region.
