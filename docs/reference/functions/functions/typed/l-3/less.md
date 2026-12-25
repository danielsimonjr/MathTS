# less

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-ops/comparisons.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-ops/comparisons.ts)

**Surfaces:** functions export

**Usage**

```ts
less(...args: OrderedNumericScalar[]): boolean
```

**See Also:** [`allclose`](../a-1/allclose.md) · [`arrayEqual`](../a-1/arrayEqual.md) · [`arrayEquiv`](../a-1/arrayEquiv.md) · [`greater`](../g/greater.md) · [`greaterEqual`](../g/greaterEqual.md) · [`isapprox`](../i-1/isapprox.md) · [`isclose`](../i-1/isclose.md) · [`lessEqual`](lessEqual.md)
<!-- END GENERATED -->

N-ary chained strict less-than comparison (`args[0] < args[1] < ...`), as Wolfram `Less`.

## Details

- `...args` — Real numeric scalars (number, bigint, `BigNumber`, or `Fraction`).

## Examples

### Basic Examples

```ts
less(1, 2, 3); // => true
less(2, 1); // => false
```

## See Also

[[`greater`](../g/greater.md)](../g/greater.md) is the mirror relation.
