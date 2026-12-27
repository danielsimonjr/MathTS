# templateSpec

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/scalar/expression-specs/template-expression.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/scalar/expression-specs/template-expression.ts)

**Surfaces:** functions export

**Usage**

```ts
templateSpec(options: Pick<TemplateExpressionDefinition, 'expressions' | 'parameters'> & { readonly variables?: readonly string[]; }, combine: string | TemplateCombiner): TemplateExpressionSpec
```

<!-- END GENERATED -->

Builds a template expression specification from a structure description.

## Details

- `templateSpec({ expressions, parameters? }, combine)` creates the `TemplateExpressionSpec` that a search evolves inside; `combine` is either a structure string such as `'p[1] * sin(f(x1)) + g(x2)^2'` or a builder callback.
- Without `options.variables`, the variable names are read from the `combine` string: names not used as sub-expressions (`f(x1)`), parameter classes (`p[1]`) or local values (`a = f(x1)`) become data columns. A callback `combine` requires `options.variables` to be listed.
- `parameters` maps each parameter class name to the length of its fitted vector; the fitted scalars appear as `p_1`, `p_2`, ... and `spec.arity` records how many arguments each sub-expression takes in the structure.
- The full definition (with `variables` and parameter-category columns) is the `TemplateExpressionSpec` class; this factory fills in the variables it can read from the structure.

## Examples

### Basic Examples

```ts
const spec = templateSpec(
  { expressions: ['f'], variables: ['x1'], parameters: { p: 1 } },
  'p[1] * sin(f(x1))'
);
spec.kind; // => 'template'
spec.arity.f; // => 1
spec.parameterNames.join(','); // => 'p_1'
```

### Scope

```ts
const spec = templateSpec({ expressions: ['f'] }, 'sin(f(x1))');
spec.expressions.join(','); // => 'f'
```

## See Also

`TemplateExpressionSpec` and its `seeds` for the search, and [`searchScalars`](../p-s/searchScalars.md) for the evolution itself.
