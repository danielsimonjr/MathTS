# getOperator

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-expression`](https://www.npmjs.com/package/@danielsimonjr/mathts-expression)

**Source:** [`expression/src/node/operators.ts`](https://github.com/danielsimonjr/MathTS/blob/main/expression/src/node/operators.ts)

**Surfaces:** package root

**Usage**

```ts
getOperator(fn: string): string | null
```

**See Also:** [`getAssociativity`](getAssociativity.md) · [`getPrecedence`](getPrecedence.md) · [`isAssociativeWith`](isAssociativeWith.md)
<!-- END GENERATED -->

Get the operator symbol for a function name from the precedence table.

## Details

- Looks up `OperatorNode:<fn>` in the same table `getPrecedence` uses and returns its `op` field: `'add'` gives `'+'`, `'pow'` gives `'^'`, `'mod'` gives `'mod'`.
- Returns `null` both for a name that is no operator in the table and for an operator entry that carries no `op` field (the bare `AssignmentNode` and `ConditionalNode` groups); it never reads or calls the node, only the table.
- This is a pure table read: a function node in a tree is not needed, so a host can resolve text before it parses anything.

## Examples

### Basic Examples

```ts
getOperator('add'); // => '+'
getOperator('pow'); // => '^'
getOperator('mod'); // => 'mod'
getOperator('log'); // => null
```

## See Also

[`getPrecedence`](getPrecedence.md) reads the same table from the node side, [`getAssociativity`](getAssociativity.md) reads the associativity an entry carries, and [`isAssociativeWith`](isAssociativeWith.md) reads `associativeWith`.
