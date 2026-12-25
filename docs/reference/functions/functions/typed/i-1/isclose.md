# isclose

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-ops/comparisons.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-ops/comparisons.ts)

**Surfaces:** functions export

**Usage**

```ts
isclose(a: ArrayOpsInput, b: ArrayOpsInput, rtolOrOptions?: number | ArrayCloseOptions, atol?: number, equalNan?: boolean): NestedValues<boolean>
```

**See Also:** [`allclose`](../a-1/allclose.md) · [`arrayEqual`](../a-1/arrayEqual.md) · [`arrayEquiv`](../a-1/arrayEquiv.md) · [`greater`](../g/greater.md) · [`greaterEqual`](../g/greaterEqual.md) · [`isapprox`](isapprox.md) · [`less`](../l-3/less.md) · [`lessEqual`](../l-3/lessEqual.md)
<!-- END GENERATED -->

Element-wise approximate equality within absolute and relative tolerances (`numpy.isclose`).

## Details

- `a`, `b` — Two array-like inputs, broadcast together.
- `options` — `{ rtol, atol, equal_nan }`; the default tolerances are rtol `1e-05`, atol `1e-08`.

## Examples

### Basic Examples

```ts
isclose([1, 2], [1.0000001, 2.0000002]); // => [true, true]
isclose([1, 2], [1.1, 2]); // => [false, true]
```

## See Also

[[`allclose`](../a-1/allclose.md)](../a-1/allclose.md) reduces the result to one boolean, [[`isapprox`](isapprox.md)](isapprox.md) is the MATLAB-form comparison.
