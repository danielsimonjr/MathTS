# crystalOperator

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-lie`](https://github.com/danielsimonjr/MathTS/blob/main/lie/README.md)

**Source:** [`lie/src/crystals.ts`](https://github.com/danielsimonjr/MathTS/blob/main/lie/src/crystals.ts)

**Surfaces:** package root

**Usage**

```ts
crystalOperator(tableau: readonly (readonly number[])[], i: number, operator: 'e' | 'f'): number[][] | null
```

**See Also:** [`vectorRMatrix`](vectorRMatrix.md)
<!-- END GENERATED -->

Apply a type A crystal operator to a semistandard tableau.

## Details

Use positive entries, weakly increasing rows and strictly increasing columns. The operator f at node i changes one i to i+1. Its partial inverse e changes one i+1 to i. The result is null when the string ends.

## Examples

### Basic Examples

```ts
crystalOperator([[1, 1], [2]], 1, 'f'); // => [[1, 2], [2]]
crystalOperator([[1], [2]], 1, 'f'); // => null
```

### Properties and Relations

Applying the raising operator reverses a successful lowering step.

```ts
const next = crystalOperator([[1, 1]], 1, 'f');
crystalOperator(next, 1, 'e'); // => [[1, 1]]
```
