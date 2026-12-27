# scalarGrammarAccepts

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-expression`](https://www.npmjs.com/package/@danielsimonjr/mathts-expression)

**Source:** [`expression/src/scalar-tree/scalar-enumerate.ts`](https://github.com/danielsimonjr/MathTS/blob/main/expression/src/scalar-tree/scalar-enumerate.ts)

**Surfaces:** package root

**Usage**

```ts
scalarGrammarAccepts(grammar: ScalarGrammar, node: ScalarNode, effectiveMaxSize?: number): boolean
```

**See Also:** [`enumerateScalars`](enumerateScalars.md)
<!-- END GENERATED -->

Whether a scalar tree satisfies the structural rules of a grammar.

## Details

- The check covers operator arities and membership (`binary`, `unary`, `nary` of `ScalarGrammar` used by [`enumerateScalars`](enumerateScalars.md)), symbol membership against `variables` and `parameters`, the `maxSize` and `maxDepth` budgets, per-operator `argumentLimits` (a cap of `-1` means no cap), and the `nesting` record that caps how often one operator may appear inside another. It never calls the grammar's `admit`.
- Number nodes must be finite. An operator below arity `2` cannot appear in `binary`, and one below `3` in `nary`; the run-time arity comes from the operator registry.
- When `effectiveMaxSize` is supplied the size check uses `min(grammar.maxSize, effectiveMaxSize)`, so a caller can ramp the effective limit during warm-up without ever exceeding `grammar.maxSize`.

## Examples

### Basic Examples

```ts
const b = createScalarBuilder();
const g = { variables: ['x', 'y'], binary: ['+', '*'], unary: ['log'], maxSize: 6 };
scalarGrammarAccepts(g, b.call('ln', b.symbol('x'))); // => true
scalarGrammarAccepts(g, b.op('+', [b.call('ln', b.symbol('x')), b.symbol('y')])); // => true
scalarGrammarAccepts(g, b.call('ln', b.symbol('t'))); // => false
scalarGrammarAccepts(g, b.op('-', [b.symbol('x'), b.symbol('y')])); // => false
```

## See Also

[`enumerateScalars`](enumerateScalars.md) applies this to every candidate it yields, [`scalarSize`](scalarSize.md) is the size the budget reads, and [`scalarDepth`](scalarDepth.md) is the depth the budget reads.
