# dotLeftDivide

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-ops/extrema-rounding.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-ops/extrema-rounding.ts)

**Surfaces:** functions export

**Usage**

```ts
dotLeftDivide(a: ArrayOpsInput, b: ArrayOpsInput): NestedValues<number | Complex>
```

**See Also:** [`clip`](../c-2/clip.md) · [`fmax`](../f-1/fmax.md) · [`fmin`](../f-1/fmin.md) · [`leftDivide`](../l-2/leftDivide.md) · [`maximum`](../m-1/maximum.md) · [`minimum`](../m-1/minimum.md) · [`nanToNum`](../n-1/nanToNum.md) · [`roundOptions`](../r-2/roundOptions.md)
<!-- END GENERATED -->

Element-wise left division `a .\ b = b / a` with broadcasting (MATLAB [`ldivide`](../../cas/j-l/ldivide.md)).

## Details

- `a`, `b` — Real numbers, `Complex` scalars/arrays, or array-like inputs.

## Examples

### Basic Examples

```ts
dotLeftDivide([2, 4], [10, 12]); // => [5, 3]
```

## See Also

[`leftDivide`](../l-2/leftDivide.md) solves a linear system instead.
