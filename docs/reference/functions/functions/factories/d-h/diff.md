# diff

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-13.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-13.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
diff(name: string, signatures: { [x: string]: (...args: never[]) => unknown; } | TypedFunction, ...moreSignatures: Array<{ [x: string]: (...args: never[]) => unknown; } | import("@daniel...
diff(...args: unknown[]): unknown
```

**See Also:** [`column`](../a-c/column.md) · [`cross`](../a-c/cross.md) · [`csChol`](../a-c/csChol.md) · [`csLu`](../a-c/csLu.md) · [`csSpsolve`](../a-c/csSpsolve.md) · [`freqz`](freqz.md) · [`indexFn`](../i-l/indexFn.md) · [`intersect`](../i-l/intersect.md)
<!-- END GENERATED -->

First differences of an array or matrix.

## Details

- `diff(a)` applies the differences along **dimension 0** by default; a trailing integer `dim` names the axis, and a negative or non-integer dimension throws `RangeError`.
- The result has one fewer element along the axis: `diff([1, 4, 9, 16])` is `[3, 5, 7]`.
- A matrix input returns a matrix of the input storage, an array an array.

## Examples

### Basic Examples

```ts
diff([1, 4, 9, 16]); // => [3,5,7]
diff([
  [1, 2],
  [4, 6],
]); // => [[3,4]]
```

## See Also

[`cumsum`](../a-c/cumsum.md) is the operation [`diff`](diff.md) undoes, and [`mapSlices`](../m-r/mapSlices.md) applies any reduction along a dimension.
