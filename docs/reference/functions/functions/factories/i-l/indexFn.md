# indexFn

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-13.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-13.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
indexFn(name: string, signatures: { [x: string]: (...args: never[]) => unknown; } | TypedFunction, ...moreSignatures: Array<{ [x: string]: (...args: never[]) => unknown; } | import("@daniel...
indexFn(...args: unknown[]): unknown
```

**Aliases:** `index`

**See Also:** [`column`](../a-c/column.md) · [`cross`](../a-c/cross.md) · [`csChol`](../a-c/csChol.md) · [`csLu`](../a-c/csLu.md) · [`csSpsolve`](../a-c/csSpsolve.md) · [`diff`](../d-h/diff.md) · [`freqz`](../d-h/freqz.md) · [`intersect`](intersect.md)
<!-- END GENERATED -->

Index object that selects a subset of an array or matrix.

## Details

- `indexFn(row, column?)` wraps one or two dimensions (ranges, integers or arrays of indices) into the index object that `subset` reads; the second argument is omitted for a one-dimensional selection.
- A non-integer or negative index inside the arrays throws (`Index parameters must be positive integer numbers`).
- The returned object belongs to the index layer; hand it to [`subset`](../s-t/subset.md) rather than reading its fields.

## Examples

### Basic Examples

```ts
const A = matrix([
  [1, 2],
  [3, 4],
]);
A.subset(indexFn(range(0, 1, 1), range(0, 1, 1))).toArray(); // => [[1]]
A.subset(indexFn([0], [0, 1])).toArray(); // => [[1,2]]
```

## See Also

[`subset`](../s-t/subset.md) is the accessor that consumes the index, and [`range`](../m-r/range.md) builds the ranges inside it.
