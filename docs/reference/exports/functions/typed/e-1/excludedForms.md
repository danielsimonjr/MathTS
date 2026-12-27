# excludedForms

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/algebra/symbolic-simplify.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/algebra/symbolic-simplify.ts)

**Surfaces:** functions export

**Usage**

```ts
excludedForms(...patterns: ExcludedFormPattern[]): ExcludedFormsSpec
```

**See Also:** [`complexityFunction`](../c-3/complexityFunction.md) · [`generateConditions`](../g/generateConditions.md) · [`timeConstraint`](../t-1/timeConstraint.md) · [`transformationFunctions`](../t-1/transformationFunctions.md)
<!-- END GENERATED -->

Protect matching subexpressions from transformation inside `casSimplify` and `fullSimplify` (Mathematica `ExcludedForms` option).

## Details

- `patterns` — One or more expression strings (or AST nodes) to keep untouched.
- Returns an `ExcludedForms` specification to pass as an option.

## Examples

### Basic Examples

```ts
excludedForms('sin(x)'); // => { kind: 'ExcludedForms', patterns: ['sin(x)'] }
```

## See Also

[`transformationFunctions`](../t-1/transformationFunctions.md) is the complementary option builder.
