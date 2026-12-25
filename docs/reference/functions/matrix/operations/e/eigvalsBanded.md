# eigvalsBanded

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/structured-solve/banded-eigen.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/structured-solve/banded-eigen.ts)

**Surfaces:** functions export

**Usage**

```ts
eigvalsBanded(aBand: ComplexOrRealMatrixInput, options?: EigvalsBandedOptions): number[]
```

**See Also:** [`eigBanded`](eigBanded.md) · [`eighTridiagonal`](eighTridiagonal.md) · [`eigvalshTridiagonal`](eigvalshTridiagonal.md) · [`pinvh`](../p-1/pinvh.md)
<!-- END GENERATED -->

Eigenvalues of a symmetric or Hermitian band matrix.

## Details

- `eigvalsBanded(aBand, options?)` returns the ascending eigenvalues of the band matrix in the band storage of [`eigBanded`](eigBanded.md): `(u+1) × n`, diagonal in the last row for upper storage.
- The same `select` / `selectRange` options apply.

## Options

- `options.lower` — read lower-stored bands when `true`.
- `options.select` / `options.selectRange` — `'a'` all (default), `'v'` value interval, `'i'` index range.

## Examples

### Basic Examples

```ts
eigvalsBanded([
  [0, 1],
  [2, 2],
]); // => [1, 3]
```

## See Also

[`eigBanded`](eigBanded.md) adds the orthonormal vectors.
