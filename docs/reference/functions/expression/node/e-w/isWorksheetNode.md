# isWorksheetNode

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-expression`](https://www.npmjs.com/package/@danielsimonjr/mathts-expression)

**Source:** [`expression/src/node/worksheet-node-shape.ts`](https://github.com/danielsimonjr/MathTS/blob/main/expression/src/node/worksheet-node-shape.ts)

**Surfaces:** package root

**Usage**

```ts
isWorksheetNode(node: unknown): node is MathNode & WorksheetNodeShape
```

<!-- END GENERATED -->

True for an AST node that the worksheet syntax built.

## Details

- `isWorksheetNode(node)` checks `node.isWorksheetNode === true`; any other value is `false`.
- The worksheet constructs are `program`, `block`, `if`, `for`, `while`, `break`, `continue`, `return`, `try`, `range`, `element`, `global`, `symbolic` and `prime`, held in the node's `kind`. A guard pass narrows the value to `MathNode & WorksheetNodeShape`.
- Only `parse(text, { worksheet: true })` produces such nodes; the default grammar never does.

## Examples

### Basic Examples

```ts
isWorksheetNode(parse('a + b')); // => false
const node = parse('x ≡ 3', { worksheet: true });
node.kind; // => 'global'
isWorksheetNode(node); // => true
```

## See Also

[`worksheetNodeFor`](worksheetNodeFor.md) builds the class whose instances this guard accepts.
