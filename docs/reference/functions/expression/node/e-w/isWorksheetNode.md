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

True for a node the worksheet syntax built.

## Details

- Recognizes the flag `isWorksheetNode: true` on the object — the marker `parse(text, { worksheet: true })` sets. A plain expression node (`parse('2 + 3')`) and a plain object return `false`.
- The guard types the node as `MathNode & WorksheetNodeShape`: it carries `kind` (`'program'`, `'if'`, `'for'`, `'range'`, `'element'`, `'global'`, `'symbolic'`, `'prime'`, ...), the `args` of the construct, and the detail fields `name`, `order` and `directives` where the construct has them.
- The compiler reads worksheet nodes through this shape so that the compiler does not import the node class; a host with its own node classes reuses the same check.

## Examples

### Basic Examples

```ts
isWorksheetNode({}); // => false
isWorksheetNode(parse('2 + 3')); // => false
const ws = parse('program { 2 + 3; }', { worksheet: true });
isWorksheetNode(ws); // => true
ws.kind; // => 'program'
```

## See Also

[`worksheetNodeFor`](worksheetNodeFor.md) builds the node class a host node graph uses, and [`compileExpressionWithDeps`](../../evaluator/c-r/compileExpressionWithDeps.md) documents the policy flags the validator reads for the constructs the marker stands for.
