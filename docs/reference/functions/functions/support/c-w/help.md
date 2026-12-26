# help

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/support/help.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/support/help.ts)

**Surfaces:** functions export

**Usage**

```ts
help(search: unknown): HelpResult
```

<!-- END GENERATED -->

Retrieve help on a function or constant (mathjs `math.help`).

## Details

- Takes a function-name string or a function/constant value (resolved back to its name).
- Returns a `Help` object that stringifies to the documentation text.

## Examples

### Basic Examples

```ts
help('sin').toString().includes('Name: sin'); // => true
```

## See Also

[`evaluate`](evaluate.md), [`config`](config.md), and [`parse`](parse.md).
