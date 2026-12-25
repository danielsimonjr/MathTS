# PadRight

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/array-structures/list-padding.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/array-structures/list-padding.ts)

**Surfaces:** functions export

**Usage**

```ts
PadRight(list: readonly unknown[], n?: PadSize, padding?: unknown, margin?: number | readonly number[]): unknown[]
```

**See Also:** [`PadLeft`](PadLeft.md)
<!-- END GENERATED -->

Pad a list on the right to a target size.

## Details

- `PadRight(list, n?, padding?, margin?)` mirrors [`PadLeft`](PadLeft.md) on the other side: `list` sits at the left, `padding` (default `0`) at the right, and `margin` shifts each side.

## Options

- `n` — target length (default `'Automatic'`); truncates when shorter than the list.
- `padding` — fill value (default `0`).
- `margin` — extra padding per side, a number or pair (default `0`).

## Examples

### Basic Examples

```ts
PadRight([1, 2, 3], 5); // => [1, 2, 3, 0, 0]
```

## See Also

[`PadLeft`](PadLeft.md) mirrors the side and [`CenterArray`](../c-1/CenterArray.md) pads symmetrically.
