# decomp

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/expression-forms/explicit-values.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/expression-forms/explicit-values.ts)

**Surfaces:** functions export

**Usage**

```ts
decomp(expr: SymInput, options?: DecompOptions): DecompResult<string>
decomp(expr: readonly SymInput[], options?: DecompOptions): DecompResult<string[]>
decomp(expr: SymInput | readonly SymInput[], options: DecompOptions = {}): DecompResult<string> | DecompResult<string[]>
```

**See Also:** [`explicit`](../e/explicit.md)
<!-- END GENERATED -->

Names for the repeated parts of an expression.

## Details

- `decomp(expr, options?)` writes one expression, or a list of them, with names for the parts that occur more than once, and returns `{ expr, definitions }` with the pairs of new name and its replacement.
- `options` carries `parts` (`'power'`, `'func'`, `'coeff'`, `'expr'`), `max` (the most names) and `prefix` (default `'t'`).

## Examples

### Basic Examples

```ts
decomp('sin(a + b)^2*(a + b)'); // => { expr: 't1*sin(t1)^2', definitions: [['t1', 'a + b']] }
```

## See Also

[`subexpr`](../s-1/subexpr.md), [`Collect`](../c-1/Collect.md), [`simplifyFraction`](../s-1/simplifyFraction.md).
