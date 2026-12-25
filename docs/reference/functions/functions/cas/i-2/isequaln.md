# isequaln

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-toolbox/sym-operators.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-toolbox/sym-operators.ts)

**Surfaces:** functions export

**Usage**

```ts
isequaln(a: ArrayOpsInput, b: ArrayOpsInput, ...rest: ArrayOpsInput[]): boolean
isequaln(a: unknown, b: unknown, ...rest: unknown[]): boolean
isequaln(a: unknown, b: unknown, ...rest: unknown[]): boolean
```

**See Also:** [`all`](../a-1/all.md) · [`any`](../a-1/any.md) · [`colon`](../c-1/colon.md) · [`eq`](../e/eq.md) · [`ge`](../g-h/ge.md) · [`gt`](../g-h/gt.md) · [`isfinite`](isfinite.md) · [`isinf`](isinf.md)
<!-- END GENERATED -->

Elementwise equality that treats NaN as equal.

## Details

- `isequaln(a, b, ...rest)` compares the operands elementwise, with NaNs counting as equal; extra arguments chain the comparison.

## Examples

### Basic Examples

```ts
isequaln([1, 2], [1, 2]); // => true
```

## See Also

[`eq`](../e/eq.md), [`ne`](../n-o/ne.md), [`isfinite`](isfinite.md).
