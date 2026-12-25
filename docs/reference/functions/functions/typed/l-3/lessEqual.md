# lessEqual

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-ops/comparisons.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-ops/comparisons.ts)

**Surfaces:** functions export

**Usage**

```ts
lessEqual(...args: OrderedNumericScalar[]): boolean
```

**See Also:** [`allclose`](../a-1/allclose.md) · [`arrayEqual`](../a-1/arrayEqual.md) · [`arrayEquiv`](../a-1/arrayEquiv.md) · [`greater`](../g/greater.md) · [`greaterEqual`](../g/greaterEqual.md) · [`isapprox`](../i-1/isapprox.md) · [`isclose`](../i-1/isclose.md) · [`less`](less.md)
<!-- END GENERATED -->

N-ary chained less-than-or-equal comparison (Wolfram `LessEqual`).

## Details

- `...args` — Real numeric scalars; equal neighbours satisfy the chain.

## Examples

### Basic Examples

```ts
lessEqual(1, 1, 2); // => true
```

## See Also

[`greaterEqual`](../g/greaterEqual.md) is the mirror relation.
