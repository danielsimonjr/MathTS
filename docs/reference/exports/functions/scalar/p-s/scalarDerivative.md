# scalarDerivative

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/scalar/expression-specs/scalar-tree-derivative.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/scalar/expression-specs/scalar-tree-derivative.ts)

**Surfaces:** functions export

**Usage**

```ts
scalarDerivative(node: ScalarNode, name: string): ScalarNode
```

<!-- END GENERATED -->

Symbolic derivative of a `ScalarNode` with respect to one named symbol.

## Details

- Returns a new `ScalarNode`; the input is not modified. Trees are canonical before differentiating, so the result of `d/dx x^2` is `(2 * x)`.
- Works over the tree operators and the lowered unary functions of the scalar grammar; an operator without a symbolic derivative throws.
- This complements forward-mode [`derivativeAt`](../a-f/derivativeAt.md) (numeric, exact value at a point) and [`templateSpec`](../t-z/templateSpec.md), which supports `D(f, 1)(x1)` inside the template structure.

## Examples

### Basic Examples

```ts
const d = scalarDerivative(scalar.op('^', [scalar.symbol('x'), scalar.number(2)]), 'x');
scalarToEquationString(d); // => '(2 * x)'
```

### Scope

```ts
const d = scalarDerivative(scalar.call('sin', scalar.symbol('x')), 'x');
scalarToEquationString(d); // => 'cos(x)'
```

## See Also

[`derivativeAt`](../a-f/derivativeAt.md) for exact numeric derivatives, and [`numericallyEquivalent`](../g-n/numericallyEquivalent.md) to check the result by sampling.
