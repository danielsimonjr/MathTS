# greater

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-ops/comparisons.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-ops/comparisons.ts)

**Surfaces:** functions export

**Usage**

```ts
greater(...args: OrderedNumericScalar[]): boolean
```

**See Also:** [`allclose`](../a-1/allclose.md) · [`arrayEqual`](../a-1/arrayEqual.md) · [`arrayEquiv`](../a-1/arrayEquiv.md) · [`greaterEqual`](greaterEqual.md) · [`isapprox`](../i-1/isapprox.md) · [`isclose`](../i-1/isclose.md) · [`less`](../l-3/less.md) · [`lessEqual`](../l-3/lessEqual.md)
<!-- END GENERATED -->

N-ary chained strict greater-than comparison (`args[0] > args[1] > ...`), as Wolfram `Greater`.

## Details

- `...args` — Real numeric scalars (number, bigint, `BigNumber`, or `Fraction`).
- A single argument is `true` when it is not `NaN`; zero arguments give `true`.

## Examples

### Basic Examples

```ts
greater(3, 2, 1); // => true
greater(1, 2); // => false
```

## See Also

[[`less`](../l-3/less.md)](../l-3/less.md) is the mirror relation, [`greaterEqual`](greaterEqual.md) is non-strict.
