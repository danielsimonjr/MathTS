# TargetStructure

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/array-structures/target-structure.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/array-structures/target-structure.ts)

**Surfaces:** functions export

**Usage**

```ts
TargetStructure(array: PageArrayInput, structure: 'Structured'): StructuredArray
TargetStructure(array: PageArrayInput, structure: 'Sparse'): ArrayRulesResult
TargetStructure(array: PageArrayInput, structure: TargetStructureName): ArrayRulesResult | StructuredArray | unknown[]
```

**See Also:** [`UnitVector`](UnitVector.md)
<!-- END GENERATED -->

Rebuild an array in the requested structural form.

## Details

- `TargetStructure(array, structure)` re-casts the input: `'Dense'` and `'Automatic'` return the plain nested array, `'Sparse'` returns the `ArrayRules` result of the nonzero pattern, and `'Structured'` detects special band/triangular/symmetric patterns and returns their structured representation.
- An unknown structure name throws.

## Options

- `structure` — `'Automatic'`, `'Dense'`, `'Sparse'`, or `'Structured'`.

## Examples

### Basic Examples

```ts
TargetStructure(
  [
    [0, 5],
    [0, 0],
  ],
  'Sparse'
).rules; // => [{ index: [0, 1], value: 5 }]
```

## See Also

[`ArrayRules`](../a-b/ArrayRules.md) extracts the rules directly, and [`UnitVector`](UnitVector.md) consumes the same option set.
