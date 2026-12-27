# arrayEquiv

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-ops/comparisons.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-ops/comparisons.ts)

**Surfaces:** functions export

**Usage**

```ts
arrayEquiv(a1: ArrayOpsInput, a2: ArrayOpsInput): boolean
```

**See Also:** [`allclose`](allclose.md) · [`arrayEqual`](arrayEqual.md) · [`greater`](../g/greater.md) · [`greaterEqual`](../g/greaterEqual.md) · [`isapprox`](../i-1/isapprox.md) · [`isclose`](../i-1/isclose.md) · [`less`](../l-3/less.md) · [`lessEqual`](../l-3/lessEqual.md)
<!-- END GENERATED -->

Whether broadcast-compatible arrays have equal broadcast elements (`numpy.array_equiv`).

## Details

- `a1`, `a2` — Arrays to compare; incompatible shapes return `false` without throwing.
- `NaN` never equals `NaN`.

## Examples

### Basic Examples

```ts
arrayEquiv(
  [1, 2],
  [
    [1, 2],
    [1, 2],
  ]
); // => true
```

## See Also

[`arrayEqual`](arrayEqual.md) demands identical shapes.
