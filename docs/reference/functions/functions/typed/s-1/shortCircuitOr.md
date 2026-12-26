# shortCircuitOr

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-ops/comparisons.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-ops/comparisons.ts)

**Surfaces:** functions export

**Usage**

```ts
shortCircuitOr(a: ShortCircuitOperand, b: ShortCircuitOperand, ...rest: ShortCircuitOperand[]): boolean
```

**See Also:** [`allclose`](../a-1/allclose.md) · [`arrayEqual`](../a-1/arrayEqual.md) · [`arrayEquiv`](../a-1/arrayEquiv.md) · [`greater`](../g/greater.md) · [`greaterEqual`](../g/greaterEqual.md) · [`isapprox`](../i-1/isapprox.md) · [`isclose`](../i-1/isclose.md) · [`less`](../l-3/less.md)
<!-- END GENERATED -->

MATLAB scalar short-circuit `||`: evaluate the first operand, and the second only when needed.

## Details

- `a`, `b` — Operands convertible to logical scalars; non-scalars and `NaN` throw `TypeError`. A thunk operand is called lazily.

## Examples

### Basic Examples

```ts
shortCircuitOr(false, () => true); // => true
shortCircuitOr(true, () => {
  throw new Error('not evaluated');
}); // => true
```

## See Also

[`or`](../o/or.md) combines already evaluated operands.
