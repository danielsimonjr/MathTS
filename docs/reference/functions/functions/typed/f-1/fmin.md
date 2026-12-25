# fmin

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-ops/extrema-rounding.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-ops/extrema-rounding.ts)

**Surfaces:** functions export

**Usage**

```ts
fmin(x1: ArrayOpsInput, x2: ArrayOpsInput): NestedValues<number>
```

**See Also:** [`clip`](../c-2/clip.md) · [`dotLeftDivide`](../d-1/dotLeftDivide.md) · [`fmax`](fmax.md) · [`leftDivide`](../l-2/leftDivide.md) · [`maximum`](../m-1/maximum.md) · [`minimum`](../m-1/minimum.md) · [`nanToNum`](../n-1/nanToNum.md) · [`roundOptions`](../r-2/roundOptions.md)
<!-- END GENERATED -->

Element-wise minimum ignoring `NaN` when the other operand is non-`NaN` (`numpy.fmin`).

## Details

- `x1`, `x2` — Two array-like inputs.

## Examples

### Basic Examples

```ts
fmin([2, NaN], [1, 3]); // => [1, 3]
```

## See Also

[[`minimum`](../m-1/minimum.md)](../m-1/minimum.md) propagates `NaN` instead.
