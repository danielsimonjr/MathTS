# polyeig

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/roots.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/roots.ts)

**Surfaces:** functions export

**Usage**

```ts
polyeig(...matrices: [readonly NativeMatrixInput<readonly number[][]>[]] | NativeMatrixInput<readonly number[][]>[]): PolyEigResult
```

**See Also:** [`poly`](../p-1/poly.md) · [`polyfromroots`](polyfromroots.md) · [`polyroots`](../p-3/polyroots.md) · [`roots`](../r-2/roots.md)
<!-- END GENERATED -->

Find the eigenvalues and eigenvectors of a matrix polynomial.

## Details

- Supply two or more real square matrices of the same size, as separate arguments or in a single list. Their order follows increasing powers of `λ` in `(A₀ + λ A₁ + … + λᵖ Aₚ) x = 0`.
- A regular degree-`p` problem of size `n` has `p n` eigenvalues, counting multiplicity. A singular leading matrix can give infinite eigenvalues.
- The result contains complex `values`, the corresponding columns of `vectors`, and one entry in `conditionNumbers` per eigenvalue.

## Examples

### Basic Examples

The pencil `A + λI` has the negatives of the eigenvalues of `A`.

```ts
const pencil = polyeig(
  [
    [2, 1],
    [1, 2],
  ],
  [
    [1, 0],
    [0, 1],
  ]
);
pencil.values.map((z) => z.re).sort((a, b) => a - b); // => [-3, -1]
```

### Scope

A scalar quadratic `λ² − 4` uses three one-by-one matrices.

```ts
const roots = polyeig([[-4]], [[0]], [[1]]);
roots.values.map((z) => z.re).sort((a, b) => a - b); // => [-2, 2]
```

## See Also

[`polyroots`](../p-3/polyroots.md) is the scalar-coefficient special case.
