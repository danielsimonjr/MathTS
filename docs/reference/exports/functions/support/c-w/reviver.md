# reviver

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/support/evaluate.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/support/evaluate.ts)

**Surfaces:** functions export

**Usage**

```ts
reviver(_key: string, value: unknown): unknown
```

**See Also:** [`compileExpr`](compileExpr.md) · [`createInstanceEvaluator`](createInstanceEvaluator.md) · [`evaluate`](evaluate.md) · [`parse`](parse.md) · [`parser`](parser.md) · [`physicsScope`](physicsScope.md)
<!-- END GENERATED -->

A `JSON.parse` reviver that reconstructs tagged MathTS values and AST nodes.

## Details

- Rebuilds `Complex`, `Fraction`, `BigNumber`, `Unit`, `Range`, matrices, bigints, non-finite numbers, and the expression node classes.
- A revived node tree compiles against the sandboxed expression namespace.

## Examples

### Basic Examples

```ts
JSON.parse(JSON.stringify(parse('2 + x')), reviver).evaluate({ x: 3 }); // => 5
```

## See Also

[`parse`](parse.md), [`evaluate`](evaluate.md), and [`frontToJson`](frontToJson.md).
