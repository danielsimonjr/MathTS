# PolynomialHermiteReduce

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/exact-forms/polynomial-forms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/exact-forms/polynomial-forms.ts)

**Surfaces:** functions export

**Usage**

```ts
PolynomialHermiteReduce(A: PolynomialMatrixInput, options: CoefficientOutputOptions): Fraction[][][]
PolynomialHermiteReduce(A: PolynomialMatrixInput, options?: PolynomialMatrixOptions): string[][]
```

**See Also:** [`PolynomialHermiteDecomposition`](PolynomialHermiteDecomposition.md) · [`PolynomialSmithDecomposition`](PolynomialSmithDecomposition.md) · [`PolynomialSmithReduce`](PolynomialSmithReduce.md) · [`PopovDecomposition`](PopovDecomposition.md)
<!-- END GENERATED -->

Hermite column form of a polynomial matrix.

## Details

- `PolynomialHermiteReduce(A, options?)` returns the column Hermite form `H` of the polynomial matrix `A` over the polynomial ring (see [`PolynomialHermiteDecomposition`](PolynomialHermiteDecomposition.md) for the transformation and options).

## Options

- `options.variable` — the polynomial variable (default `'x'`).

## Examples

### Basic Examples

```ts
PolynomialHermiteReduce([
  ['x', 0],
  [0, 'x'],
])[0][0]; // => 'x'
```

## See Also

[`PolynomialHermiteDecomposition`](PolynomialHermiteDecomposition.md) adds the transformation, and [`HermiteReduce`](../g-i/HermiteReduce.md) handles the integer ring.
