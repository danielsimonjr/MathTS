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

The worksheet node class over one `Node` base class, built once per base.

## Details

- `worksheetNodeFor(Node)` derives a `WorksheetNode` class whose prototype chain holds the given `Node` base, so a host that owns node classes gets worksheet nodes that `instanceof` its own base. One class is kept per base, and repeated calls return it.
- The constructor is `new Ws(kind, args, detail?)`: `kind` one of the worksheet kinds, `args` the child nodes, and `detail` the extra members `name`, `order` and `directives`.
- The instances render with `toString()` and `toTex()`, report `type: 'WorksheetNode'`, and compile like every other node.

## Examples

### Basic Examples

```ts
const Ws = worksheetNodeFor(Node);
const r = new Ws('range', [parse('1'), parse('10')]);
r.type; // => 'WorksheetNode'
r.toString(); // => '1..10'
```

## See Also

[`isWorksheetNode`](isWorksheetNode.md) recognizes the instances, and [`parse`](../../../functions/support/c-w/parse.md) builds worksheet trees with `{ worksheet: true }`.
