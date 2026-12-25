# cdf2rdf

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/decompositions-1703/schur-reorder.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/decompositions-1703/schur-reorder.ts)

**Surfaces:** functions export

**Usage**

```ts
cdf2rdf(V: ComplexMatrixParts | LinalgMatrixInput, D: ComplexMatrixParts | readonly SchurEigenvalue[] | LinalgMatrixInput): Cdf2RdfResult
```

**See Also:** [`ordeig`](../n-o/ordeig.md) · [`ordqz`](../n-o/ordqz.md) · [`ordschur`](../n-o/ordschur.md) · [`rsf2csf`](../q-r/rsf2csf.md)
<!-- END GENERATED -->

Convert a complex diagonalization into real block-diagonal form.

## Details

- `cdf2rdf(V, D)` rewrites `V·D·V⁻¹` with complex diagonal `D` (adjacent conjugate pairs expected) into `Vr·Dr·Vr⁻¹` with real `Dr` made of 2 × 2 rotation blocks `[a, b; -b, a]` and `Vr` of paired columns `[Re(v), Im(v)]`.
- `V` is the complex eigenvector matrix (as `{ re, im }` parts or a real matrix with zero imaginary parts), and `D` is the eigenvalue list, a complex diagonal matrix (`{ re, im }`), or a real diagonal matrix.
- Complex eigenvalues must arrive in adjacent conjugate pairs; an unmatched pair throws.

## Options

- None.

## Examples

### Basic Examples

```ts
const V = {
  re: [
    [0.7071067811865476, 0.7071067811865476],
    [0.7071067811865476, -0.7071067811865476],
  ],
  im: [
    [0, 0],
    [0, 0],
  ],
};
cdf2rdf(V, [
  { re: 1, im: 1 },
  { re: 1, im: -1 },
]).D; // => [[1, 1], [-1, 1]]
```

## See Also

[`eigsSparse`](../e-f/eigsSparse.md) computes the complex form directly, and [`ordschur`](../o/ordschur.md) reorders the real block structure.
