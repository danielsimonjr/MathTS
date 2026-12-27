# defineScalarOperatorFromFormula

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/scalar/user-operators/formula-operator.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/scalar/user-operators/formula-operator.ts)

**Surfaces:** functions export

**Usage**

```ts
defineScalarOperatorFromFormula(source: string, options?: FormulaOperatorOptions): ScalarOperatorHandle
```

<!-- END GENERATED -->

Registers a custom scalar operator from a formula string and returns its handle.

## Details

- The source is an equation such as `'f(a, b) = a * b + 1'`: a name, an argument list and a defining expression, all written with the scalar grammar.
- The returned handle descriptor carries the resolved `name`, the `arity` read from the argument list, `differentiable` (whether the defining expression has symbolic derivatives) and `complexity` of the definition.
- The operator joins the scalar operator registry, so it is usable by name in [`scalarOperatorSet`](../p-s/../p-s/scalarOperatorSet.md) grammars and in `ScalarRegressor` operator lists; `isCustomScalarOperator` and `listCustomScalarOperators` of the expression package read it back.
- Duplicate `(name, arity)` registrations replace the earlier definition.

## Examples

### Basic Examples

```ts
const handle = defineScalarOperatorFromFormula('f(a, b) = a * b + 1');
handle.name; // => 'f'
handle.arity; // => 2
handle.differentiable; // => true
```

## See Also

[`scalarOperatorSet`](../p-s/../p-s/scalarOperatorSet.md) turns formula keys into grammar fields, and [`listCustomScalarOperators`](../../../expression/scalar-tree/d-s/listCustomScalarOperators.md) reads the registry back.
