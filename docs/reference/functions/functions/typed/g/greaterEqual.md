# greaterEqual

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-ops/comparisons.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-ops/comparisons.ts)

**Surfaces:** functions export

**Usage**

```ts
greaterEqual(...args: OrderedNumericScalar[]): boolean
```

**See Also:** [`allclose`](../a-1/allclose.md) · [`arrayEqual`](../a-1/arrayEqual.md) · [`arrayEquiv`](../a-1/arrayEquiv.md) · [`greater`](greater.md) · [`isapprox`](../i-1/isapprox.md) · [`isclose`](../i-1/isclose.md) · [`less`](../l-3/less.md) · [`lessEqual`](../l-3/lessEqual.md)
<!-- END GENERATED -->

N-ary chained greater-than-or-equal comparison (Wolfram `GreaterEqual`).

## Details

- `...args` — Real numeric scalars; equal neighbours satisfy the chain.

## Examples

### Basic Examples

```ts
greaterEqual(3, 3, 2); // => true
```

## See Also

[`lessEqual`](../l-3/lessEqual.md) is the mirror relation.
