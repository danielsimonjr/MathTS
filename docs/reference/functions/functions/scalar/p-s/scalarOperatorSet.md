# scalarOperatorSet

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/scalar/user-operators/operator-set.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/scalar/user-operators/operator-set.ts)

**Surfaces:** functions export

**Usage**

```ts
scalarOperatorSet(operators: ScalarOperatorsByArity): Required<Pick<ScalarGrammar, 'unary' | 'binary' | 'nary'>>
```

<!-- END GENERATED -->

Turns operators keyed by arity into the grammar fields of a `ScalarGrammar`.

## Details

- Input is `{ 1: [...], 2: [...], 3: [...] }`; an omitted arity has no operators. `1` fills `unary`, `2` fills `binary`, and arity `3` and above fills `nary`.
- Each entry may be a built-in name (`'sin'`, `'+'`), the handle of [`defineScalarOperatorFromFormula`](../a-f/defineScalarOperatorFromFormula.md), a `ScalarOperator` function name, or a formula string such as `'inv2(x) = 1/x^2'`, which is defined on the way.
- `ln` resolves to natural log and `log` to base 10, as in the scalar builder; a duplicate name is added once, keeping the given order.
- A key that is not an integer `>= 1`, an unknown operator, or an operator with another arity throws `RangeError`.

## Examples

### Basic Examples

```ts
const ops = scalarOperatorSet({ 1: ['sin'], 2: ['+', 'max'], 3: ['clamp'] });
ops.nary; // => ['clamp']
```

### Properties and Relations

```ts
const s = scalarOperatorSet({ 1: ['cos', 'cos'], 2: ['+'] });
s.unary; // => ['cos']
s.binary; // => ['+']
s.nary; // => []
```

## See Also

[`defineScalarOperatorFromFormula`](../a-f/defineScalarOperatorFromFormula.md) defines each formula entry, and [`extendOperators`](../a-f/extendOperators.md) builds the same fields from descriptor lists.
