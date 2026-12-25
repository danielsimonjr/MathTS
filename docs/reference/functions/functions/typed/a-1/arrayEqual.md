# arrayEqual

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-ops/comparisons.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-ops/comparisons.ts)

**Surfaces:** functions export

**Usage**

```ts
arrayEqual(a1: ArrayOpsInput, a2: ArrayOpsInput, equalNanOrOptions?: boolean | { readonly equalNan?: boolean }): boolean
```

**See Also:** [`allclose`](allclose.md) · [`arrayEquiv`](arrayEquiv.md) · [`greater`](../g/greater.md) · [`greaterEqual`](../g/greaterEqual.md) · [`isapprox`](../i-1/isapprox.md) · [`isclose`](../i-1/isclose.md) · [`less`](../l-3/less.md) · [`lessEqual`](../l-3/lessEqual.md)
<!-- END GENERATED -->

Whether two arrays have the same shape and exactly equal elements (`numpy.array_equal`).

## Details

- `a1`, `a2` — Arrays (or scalars) to compare exactly.
- `options` — `{ equalNan }` controls whether `NaN` at matching positions counts as equal. No numerical tolerance is applied.

## Examples

### Basic Examples

```ts
arrayEqual([1, 2], [1, 2]); // => true
arrayEqual([1, 2], [1, 3]); // => false
```

## See Also

[`arrayEquiv`](arrayEquiv.md) allows broadcast-compatible shapes.
