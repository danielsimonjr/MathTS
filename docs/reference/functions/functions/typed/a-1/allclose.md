# allclose

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-ops/comparisons.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-ops/comparisons.ts)

**Surfaces:** functions export

**Usage**

```ts
allclose(a: ArrayOpsInput, b: ArrayOpsInput, rtolOrOptions?: number | ArrayCloseOptions, atol?: number, equalNan?: boolean): boolean
```

**See Also:** [`arrayEqual`](arrayEqual.md) · [`arrayEquiv`](arrayEquiv.md) · [`greater`](../g/greater.md) · [`greaterEqual`](../g/greaterEqual.md) · [`isapprox`](../i-1/isapprox.md) · [`isclose`](../i-1/isclose.md) · [`less`](../l-3/less.md) · [`lessEqual`](../l-3/lessEqual.md)
<!-- END GENERATED -->

Whether two arrays are element-wise equal within a tolerance (`numpy.allclose`).

## Details

- `a`, `b` — Two array-like inputs, broadcast together.
- Equivalent to every element of `isclose(a, b, ...)` being `true`; empty broadcast-compatible inputs give `true`.

## Examples

### Basic Examples

```ts
allclose([1.0, 2.0], [1.0, 2.0000000001]); // => true
```

## See Also

[[`isclose`](../i-1/isclose.md)](../i-1/isclose.md) returns the element-wise booleans.
