# generateConditions

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/algebra/symbolic-simplify.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/algebra/symbolic-simplify.ts)

**Surfaces:** functions export

**Usage**

```ts
generateConditions(expr: string, options?: Omit<CasSimplifyOptions, 'generateConditions'>): GeneratedConditionsResult
```

**See Also:** [`complexityFunction`](../c-3/complexityFunction.md) · [`excludedForms`](../e-1/excludedForms.md) · [`timeConstraint`](../t-1/timeConstraint.md) · [`transformationFunctions`](../t-1/transformationFunctions.md)
<!-- END GENERATED -->

Simplify an expression and collect the algebraic and domain conditions under which the result is valid (Mathematica `GenerateConditions`).

## Details

- `expr` — Expression string.
- `local` — Optional local assumptions.
- Returns `{ expression, simplified, conditions }`; cancelling `(x^2 - 1)/(x - 1)` records `'x - 1 != 0'`.

## Examples

### Basic Examples

```ts
generateConditions('(x^2 - 1)/(x - 1)'); // => { expression: '(x^2 - 1)/(x - 1)', simplified: 'x + 1', conditions: ['x - 1 != 0'] }
```

## See Also

[`fullSimplify`](../f-2/fullSimplify.md) discards conditions and returns the form.
