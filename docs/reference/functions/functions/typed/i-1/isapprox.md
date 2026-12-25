# isapprox

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-ops/comparisons.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-ops/comparisons.ts)

**Surfaces:** functions export

**Usage**

```ts
isapprox(a: ArrayOpsInput, b: ArrayOpsInput, tolOrOptions?: ArrayApproxLevel | ArrayApproxOptions): NestedValues<boolean>
```

**See Also:** [`allclose`](../a-1/allclose.md) · [`arrayEqual`](../a-1/arrayEqual.md) · [`arrayEquiv`](../a-1/arrayEquiv.md) · [`greater`](../g/greater.md) · [`greaterEqual`](../g/greaterEqual.md) · [`isclose`](isclose.md) · [`less`](../l-3/less.md) · [`lessEqual`](../l-3/lessEqual.md)
<!-- END GENERATED -->

MATLAB-style approximate equality: `|a - b| <= max(absTol, relTol * max(|a|, |b|))`.

## Details

- `a`, `b` — Values to compare; `Complex` and arrays are supported.
- `options` — `{ relTol, absTol, equalNan }`.

## Examples

### Basic Examples

```ts
isapprox(1.0, 1.000001); // => false
```

## See Also

[[`isclose`](isclose.md)](isclose.md) is the NumPy-spelled comparison.
