# nanToNum

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-ops/extrema-rounding.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-ops/extrema-rounding.ts)

**Surfaces:** functions export

**Usage**

```ts
nanToNum(x: ArrayOpsInput, options?: ArrayNanToNumOptions): NestedValues<number | Complex>
```

**See Also:** [`clip`](../c-2/clip.md) · [`dotLeftDivide`](../d-1/dotLeftDivide.md) · [`fmax`](../f-1/fmax.md) · [`fmin`](../f-1/fmin.md) · [`leftDivide`](../l-2/leftDivide.md) · [`maximum`](../m-1/maximum.md) · [`minimum`](../m-1/minimum.md) · [`roundOptions`](../r-2/roundOptions.md)
<!-- END GENERATED -->

Replace `NaN` with zero and `±Infinity` with large finite numbers (or supplied values) (`numpy.nan_to_num`).

## Details

- `x` — Real scalar, `Complex` (component-wise), array, TypedArray, matrix, or tensor.
- `options` — `{ nan, posinf, neginf }` supply the replacements; defaults use `0` and `±Number.MAX_VALUE`.

## Examples

### Basic Examples

```ts
nanToNum([NaN, Infinity, -Infinity]); // => [0, 1.7976931348623157e+308, -1.7976931348623157e+308]
```

## See Also

[[`fmax`](../f-1/fmax.md)](../f-1/fmax.md) and [[`fmin`](../f-1/fmin.md)](../f-1/fmin.md) skip `NaN` pairwise.
