# FrobeniusSolve

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/integer-programs.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/integer-programs.ts)

**Surfaces:** functions export

**Usage**

```ts
FrobeniusSolve(coefficients: readonly number[], target: number, count?: number): number[][]
```

**See Also:** [`KnapsackSolve`](../i-l/KnapsackSolve.md)
<!-- END GENERATED -->

List all non-negative integer solutions of a linear coin equation.

## Details

- `FrobeniusSolve(coefficients, target)` returns every vector `x` of non-negative integers with `Σ coefficients[i] · x[i] = target`, in lexicographic order.
- The optional `count` limits the number of returned solutions; without it all solutions up to 1,000,000 are returned.
- Coefficients must be positive safe integers and the target must be a safe integer; a negative target gives an empty list.

## Examples

### Basic Examples

```ts
FrobeniusSolve([6, 9, 20], 42); // => [[1, 4, 0], [4, 2, 0], [7, 0, 0]]
FrobeniusSolve([3, 5], -1); // => []
```

### Scope

```ts
FrobeniusSolve([3, 5], 100, 2); // => [[0, 20], [5, 17]]
```

## See Also

[`frobeniusNumber`](frobeniusNumber.md) for the largest non-representable amount and [`linearDiophantine`](../i-l/linearDiophantine.md) for the two-variable equation.
