# minimum

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-ops/extrema-rounding.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-ops/extrema-rounding.ts)

**Surfaces:** functions export

**Usage**

```ts
minimum(x1: ArrayOpsInput, x2: ArrayOpsInput): NestedValues<number>
```

**See Also:** [`clip`](../c-2/clip.md) · [`dotLeftDivide`](../d-1/dotLeftDivide.md) · [`fmax`](../f-1/fmax.md) · [`fmin`](../f-1/fmin.md) · [`leftDivide`](../l-2/leftDivide.md) · [`maximum`](maximum.md) · [`nanToNum`](../n-1/nanToNum.md) · [`roundOptions`](../r-2/roundOptions.md)
<!-- END GENERATED -->

Element-wise minimum with NumPy broadcasting, propagating `NaN` (`numpy.minimum`).

## Details

- `x1`, `x2` — Two array-like inputs.

## Examples

### Basic Examples

```ts
minimum([2, 5], [1, 3]); // => [1, 3]
```

## See Also

[[`fmin`](../f-1/fmin.md)](../f-1/fmin.md) ignores `NaN`, [[`maximum`](maximum.md)](maximum.md) is the high side.
