# explicit

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/expression-forms/explicit-values.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/expression-forms/explicit-values.ts)

**Surfaces:** functions export

**Usage**

```ts
explicit(expr: SymInput, values: Readonly<Record<string, SymInput>>, names: readonly string[] = Object.keys(values)): string
```

**See Also:** [`decomp`](../d-2/decomp.md)
<!-- END GENERATED -->

Substitute values into an expression.

## Details

- `explicit(expr, values, names?)` replaces the names of the expression with their values from the record; `names` picks the ones to replace, default all of the record.

## Examples

### Basic Examples

```ts
explicit('x^2 + y^2', { x: 3, y: 4 }); // => '3 ^ 2 + 4 ^ 2'
```

### See Also`[decomp](../d-2/decomp.md)`, `[evaluate](../../support/c-w/evaluate.md)`, `[vpa](../t-z/vpa.md)`

```

```
