# variables

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/algebra/expressions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/algebra/expressions.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
variables(expr: string): string[]
```

**See Also:** [`collect`](../c-3/collect.md) · [`expand`](../e-1/expand.md)
<!-- END GENERATED -->

Free variable names of an expression string, sorted.

## Details

- `expr` — Expression string.
- Function names (math calls) and constants such as `pi` and `e` are filtered out.
- Number literals are blanked first, so the exponent of `1e+3` is not read as the name `e+3`; a digit inside a name (`x2`) stays.

## Examples

### Basic Examples

```ts
variables('x^2 + 2*y + sin(z)'); // => ['x', 'y', 'z']
variables('pi * r^2'); // => ['r']
```

## See Also

[[`collect`](../c-3/collect.md)](../c-3/collect.md) and [[`expand`](../e-1/expand.md)](../e-1/expand.md) use the variable set internally.
