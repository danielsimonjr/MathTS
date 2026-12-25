# UnitVector

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/array-structures/target-structure.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/array-structures/target-structure.ts)

**Surfaces:** functions export

**Usage**

```ts
UnitVector(k: number): number[]
UnitVector(n: number, k: number): number[]
UnitVector(n: number, k: number, options: UnitVectorOptions): number[] | ArrayRulesResult | StructuredArray
```

**See Also:** [`TargetStructure`](TargetStructure.md)
<!-- END GENERATED -->

Build the canonical unit vector with a target structure.

## Details

- `UnitVector(k)` returns the length-2 vector with `1` at `k`; `UnitVector(n, k)` the length-`n` one. Passing options gives the result in the requested `targetStructure` (`'Sparse'` builds the `ArrayRules` form, `'Structured'` the structured one).

## Options

- `options.targetStructure` — `'Automatic'`, `'Dense'`, `'Sparse'`, or `'Structured'` (default `'Automatic'`).

## Examples

### Basic Examples

```ts
UnitVector(3, 1); // => [0, 1, 0]
```

## See Also

[`TargetStructure`](TargetStructure.md) converts arrays to a requested form, and [`sparseEye`](../s-1/sparseEye.md)-style matrices stack unit columns.
