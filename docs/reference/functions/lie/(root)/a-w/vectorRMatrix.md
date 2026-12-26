# vectorRMatrix

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-lie`](https://github.com/danielsimonjr/MathTS/blob/main/lie/README.md)

**Source:** [`lie/src/crystals.ts`](https://github.com/danielsimonjr/MathTS/blob/main/lie/src/crystals.ts)

**Surfaces:** package root

**Usage**

```ts
vectorRMatrix(n: number, normalization?: 'gl' | 'sl'): VectorR
```

**See Also:** [`crystalOperator`](crystalOperator.md)
<!-- END GENERATED -->

Construct the sparse R-matrix on the tensor square of the vector representation.

## Details

Both matrix indices start at zero, in lexicographic order on pairs. The gl normalization uses q. The sl normalization sets q = uⁿ and scales every coefficient by u⁻¹. Dimensions n from two to 32 are supported.

## Examples

### Basic Examples

```ts
vectorRMatrix(2).entries.length; // => 5
vectorRMatrix(3).size; // => 9
```

### Properties and Relations

The equal-index coefficient in sl normalization is u raised to n−1.

```ts
const first = vectorRMatrix(3, 'sl').entries[0].value;
first.variables; // => ['u']
first.terms[0][0]; // => [2]
```
