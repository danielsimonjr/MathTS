# complexityFunction

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/algebra/symbolic-simplify.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/algebra/symbolic-simplify.ts)

**Surfaces:** functions export

**Usage**

```ts
complexityFunction(expr: string): number
```

**See Also:** [`excludedForms`](../e-1/excludedForms.md) · [`generateConditions`](../g/generateConditions.md) · [`timeConstraint`](../t-1/timeConstraint.md) · [`transformationFunctions`](../t-1/transformationFunctions.md)
<!-- END GENERATED -->

Numeric complexity measure of an expression, used to decide which simplification form is simplest.

## Details

- `expr` — Expression string.
- Lower values mean simpler forms; the value counts expression size, nesting and call factors.

## Examples

### Basic Examples

```ts
complexityFunction('x^2 + sin(x)*y'); // => 21
```

## See Also

[`fullSimplify`](../f-2/fullSimplify.md) uses this measure to pick its result.
