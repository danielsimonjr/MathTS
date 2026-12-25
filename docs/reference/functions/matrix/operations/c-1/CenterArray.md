# CenterArray

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/decompositions-1703/matrix-utils.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/decompositions-1703/matrix-utils.ts)

**Surfaces:** functions export

**Usage**

```ts
CenterArray<T = number>(arr: T | unknown[], dims: number | readonly number[], pad?: T): unknown[]
```

**See Also:** [`Adjugate`](../a-b/Adjugate.md) · [`Band`](../a-b/Band.md) · [`Minors`](../m/Minors.md) · [`Permanent`](../p-1/Permanent.md) · [`adjugate`](../a-b/adjugate-2.md) · [`bandwidth`](../a-b/bandwidth.md) · [`cond1`](cond1.md) · [`conde`](../c-2/conde.md)
<!-- END GENERATED -->

Center an array inside a larger or smaller target shape, padding or cropping.

## Details

- `CenterArray(arr, dims, pad?)` places `arr` centered in a `dims` array, filling the surround with `pad` (default `0`); a target larger than the input pads symmetrically, a target smaller crops symmetrically from the center.
- A scalar input becomes a rank-`k` block of `1`s first, so `CenterArray(7, [2, 2])` works.
- The input rank must equal `dims.length`; dimensions must be non-negative integers.

## Options

- `pad` — fill value (default `0`).

## Examples

### Basic Examples

```ts
CenterArray([1, 2, 3], 5); // => [0, 1, 2, 3, 0]
```

### Scope

```ts
CenterArray([1, 2, 3], 2); // => [1, 2]
```

```ts
CenterArray(7, [2, 2]); // => [[7, 0], [0, 0]]
```

## See Also

[`PadLeft`](../p-1/PadLeft.md) and [`PadRight`](../p-1/PadRight.md) pad one axis from a chosen side.
