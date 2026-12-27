# PadLeft

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/array-structures/list-padding.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/array-structures/list-padding.ts)

**Surfaces:** functions export

**Usage**

```ts
PadLeft(list: readonly unknown[], n?: PadSize, padding?: unknown, margin?: number | readonly number[]): unknown[]
```

**See Also:** [`PadRight`](PadRight.md)
<!-- END GENERATED -->

Pad a list on the left to a target size.

## Details

- `PadLeft(list, n?, padding?, margin?)` returns a list of length `n` (default `'Automatic'`, the padded-till-even shape; the list itself when no size fits) with `list` at the right and `padding` (default `0`) at the left.
- A negative `n` pads to `|n|` only when the list is shorter, otherwise it truncates from the right; `margin` shifts the padding on both sides (a pair shifts left and right independently), so `PadLeft(list, n, padding, {m1, m2})` trims or grows accordingly (an even `margin` adds to the left).

## Options

- `n` — target length (default `'Automatic'`); truncates when shorter than the list.
- `padding` — fill value (default `0`).
- `margin` — extra padding per side, a number or pair (default `0`).

## Examples

### Basic Examples

```ts
PadLeft([1, 2, 3], 5); // => [0, 0, 1, 2, 3]
```

### Scope

```ts
PadLeft([1, 2, 3], 6, 'x'); // => ['x', 'x', 'x', 1, 2, 3]
```

```ts
PadLeft([1, 2, 3], 7, 0, 2); // => [0, 0, 1, 2, 3, 0, 0]
```

## See Also

[`PadRight`](PadRight.md) mirrors the side and [`CenterArray`](../c-1/CenterArray.md) pads symmetrically.
