# clip

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-ops/extrema-rounding.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-ops/extrema-rounding.ts)

**Surfaces:** functions export

**Usage**

```ts
clip(a: ArrayOpsInput, aMin: ArrayOpsInput | null | undefined, aMax: ArrayOpsInput | null | undefined): NestedValues<number>
```

**See Also:** [`dotLeftDivide`](../d-1/dotLeftDivide.md) · [`fmax`](../f-1/fmax.md) · [`fmin`](../f-1/fmin.md) · [`leftDivide`](../l-2/leftDivide.md) · [`maximum`](../m-1/maximum.md) · [`minimum`](../m-1/minimum.md) · [`nanToNum`](../n-1/nanToNum.md) · [`roundOptions`](../r-2/roundOptions.md)
<!-- END GENERATED -->

Clip array values into `[min, max]` with NumPy broadcasting (`numpy.clip`).

## Details

- `a` — Array-like input.
- [`min`](../../../arithmetic/arith-dispatch/m-s/min.md), [`max`](../../../arithmetic/arith-dispatch/m-s/max.md) — Lower and upper bounds, broadcast against `a`; mathjs [`clamp`](../../../statistics/descriptive-measures/a-c/clamp.md) stays untouched.

## Examples

### Basic Examples

```ts
clip([1, 5, 9], 2, 8); // => [2, 5, 8]
```

## See Also

[[`maximum`](../m-1/maximum.md)](../m-1/maximum.md) and [[`minimum`](../m-1/minimum.md)](../m-1/minimum.md) are the two-operand forms.
