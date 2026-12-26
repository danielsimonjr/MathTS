# searchTypedScalars

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/scalar/typed-values/typed-search.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/scalar/typed-values/typed-search.ts)

**Surfaces:** functions export

**Usage**

```ts
function searchTypedScalars<T>(
  problem: TypedSearchProblem<T>,
  options: TypedSearchOptions<T>
): Promise<TypedSearchResult<T>>;
```

<!-- END GENERATED -->

Evolutionary search over scalar trees with a custom element type.

## Details

- Returns `Promise<TypedSearchResult<T>>`: the same evolution as [`searchScalars`](searchScalars.md), but every value, constant and loss flows through the `ScalarTypeSpec<T>` given in the problem (`compileScalarTyped` evaluates the trees).
- The spec supplies the operator table by grammar name, the row loss `(prediction, target) => number` and the constant sampler and mutator, so the search needs no numeric gradient machinery.
- Use [`complexScalarType`](../a-f/complexScalarType.md) for the built-in complex element type; the complex spec rounds components per its `precision`.

## Examples

### Basic Examples

```ts
const z = [new Complex(1, 0), new Complex(0, 1), new Complex(1, 1)];
const result = await searchTypedScalars(
  { variables: ['z'], columns: [z], observed: z.map((v) => v.multiply(v)) },
  {
    type: complexScalarType(),
    grammar: { variables: ['z'], binary: ['*'], unary: [], maxSize: 5 },
    seed: 1,
    maxEvaluations: 200,
  }
);
result.front.at(-1).loss; // => 0
```

## See Also

[`searchScalars`](searchScalars.md) for the numeric search, and [`compileScalarTyped`](../a-f/compileScalarTyped.md) for typed evaluation.
