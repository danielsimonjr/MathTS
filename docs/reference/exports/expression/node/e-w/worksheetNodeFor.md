# worksheetNodeFor

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-expression`](https://www.npmjs.com/package/@danielsimonjr/mathts-expression)

**Source:** [`expression/src/node/WorksheetNode.ts`](https://github.com/danielsimonjr/MathTS/blob/main/expression/src/node/WorksheetNode.ts)

**Surfaces:** package root

**Usage**

```ts
worksheetNodeFor(Node: new () => MathNode): WorksheetNodeClass
```

<!-- END GENERATED -->

The worksheet node class over one host `Node` base class.

## Details

- `worksheetNodeFor(Node)` returns one class per base class, remembered per process: a second call with the same base returns the first class. The class extends the given `Node`, so the nodes of a host graph share one prototype chain.
- One class carries every worksheet construct, told apart by `kind` (`'program'`, `'if'`, `'for'`, `'while'`, `'range'`, `'element'`, `'global'`, `'symbolic'`, `'prime'`, ...). Construct it with `(kind, args, detail?)`; `detail.name` is the loop variable, array or function, `detail.order` the derivative order, and `detail.directives` the steps after `→`.
- The class implements `toString`, `toTex`, `toHTML` and `toJSON` over the same rendering rules the built-in nodes of the package use; `toJSON` writes the `mathts` key tag.

## Examples

### Basic Examples

```ts
const WS = worksheetNodeFor(parse('1').constructor);
const ret = new WS('return', [parse('x * 2')]);
ret.type; // => 'WorksheetNode'
ret.kind; // => 'return'
ret.toString(); // => 'return x * 2'
const dfn = new WS('range', [parse('1'), parse('10')]);
dfn.toString(); // => '1..10'
worksheetNodeFor(parse('1').constructor) === WS; // => true
```

## See Also

[`isWorksheetNode`](isWorksheetNode.md) is the guard the same shape backs, and [`compile`](../../compiler/c/compile.md) is the tree walker the class compiles against.
