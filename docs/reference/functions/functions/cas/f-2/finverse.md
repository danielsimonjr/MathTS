# finverse

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/equation-solving/equation-tools.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/equation-solving/equation-tools.ts)

**Surfaces:** functions export

**Usage**

```ts
finverse(expr: string, variable?: string): string
```

**See Also:** [`equationsToMatrix`](../e/equationsToMatrix.md) · [`findDecoupledBlocks`](findDecoupledBlocks.md) · [`isolate`](../i-2/isolate.md) · [`poles`](../p-q/poles.md) · [`symLinsolve`](../s-2/symLinsolve.md)
<!-- END GENERATED -->

The functional inverse of an expression.

## Details

- `finverse(f, variable?)` returns the expression `g` with `f(g(x)) = x`, solved from the equation; `variable` names the variable of `f` and of the inverse.
- Throws when the inverse has no closed form.

## Examples

### Basic Examples

```ts
finverse('exp(x)', 'x'); // => 'log(x)'
```

## See Also

[`compose`](../c-1/compose.md), [`Solve`](../s-1/Solve.md), [`ToRadicals`](../t-z/ToRadicals.md).
