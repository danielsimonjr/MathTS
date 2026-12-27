# leftDivide

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-ops/extrema-rounding.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-ops/extrema-rounding.ts)

**Surfaces:** functions export

**Usage**

```ts
leftDivide(a: ArrayOpsInput, b: ArrayOpsInput): NestedValues<number>
```

**See Also:** [`clip`](../c-2/clip.md) · [`dotLeftDivide`](../d-1/dotLeftDivide.md) · [`fmax`](../f-1/fmax.md) · [`fmin`](../f-1/fmin.md) · [`maximum`](../m-1/maximum.md) · [`minimum`](../m-1/minimum.md) · [`nanToNum`](../n-1/nanToNum.md) · [`roundOptions`](../r-2/roundOptions.md)
<!-- END GENERATED -->

Solve `A * X = B` (MATLAB matrix left division `\`).

## Details

- `A`, `B` — Matrix system; a scalar `A` divides element-wise.
- Square non-singular `A` solves through partial-pivoted LU; rectangular or rank-deficient `A` falls back to least squares.

## Examples

### Basic Examples

```ts
leftDivide(
  [
    [2, 0],
    [0, 2],
  ],
  [4, 8]
); // => [2, 4]
```

## See Also

[`dotLeftDivide`](../d-1/dotLeftDivide.md) is the element-wise form.
