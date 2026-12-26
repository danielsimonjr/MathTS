# replacer

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/factory-substrate/runtime/json-replacer.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/factory-substrate/runtime/json-replacer.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
replacer(_key: string, value: unknown): unknown
```

<!-- END GENERATED -->

`JSON.stringify` replacer that preserves non-finite numbers and `bigint` values as tagged objects.

## Details

- `Infinity`, `-Infinity` and `NaN` become `{ mathts: 'number', value: 'Infinity' | '-Infinity' | 'NaN' }`.
- A `bigint` becomes `{ mathts: 'bigint', value: '10' }`, keeping its exact value for a reader with the matching reviver.
- `Complex` and `Fraction` values already serialize through their own `toJSON()` and pass through unchanged.
- Every other value is returned untouched, so the replacer is safe to apply to arbitrary payloads.

## Examples

### Basic Examples

```ts
JSON.stringify({ finite: 1.5, infinite: Infinity, big: 10n }, replacer);
// => "{\"finite\":1.5,\"infinite\":{\"mathts\":\"number\",\"value\":\"Infinity\"},\"big\":{\"mathts\":\"bigint\",\"value\":\"10\"}}"
```

### Scope

```ts
JSON.stringify([NaN], replacer); // => "[{\"mathts\":\"number\",\"value\":\"NaN\"}]"
JSON.stringify([1.5], replacer); // => "[1.5]"
```

## See Also

[`isBigNumber`](isBigNumber.md), [`isFraction`](../../type-guards/i-1/isFraction.md), and [`isComplex`](../../../functions/shared/i/isComplex.md) guard the values that the replacer leaves to their own `toJSON()`.
