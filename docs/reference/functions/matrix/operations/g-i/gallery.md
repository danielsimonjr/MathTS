# gallery

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/special-matrices/gallery.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/special-matrices/gallery.ts)

**Surfaces:** functions export

**Usage**

```ts
gallery(name: GalleryName | 3 | 5 | string, ...args: unknown[]): number[][] | Complex[][]
```

<!-- END GENERATED -->

Build a named test matrix of the MATLAB `gallery` collection.

## Details

- `gallery(name, ...args)` constructs a named test matrix. The name is a string (case-insensitive), and the numeric shortcuts `3` and `5` build their classic fixed matrices.
- The collection spans the MATLAB test-matrix catalog: `'cauchy'`, `'chebspec'`, `'chebvand'`, `'chow'`, `'clement'`, `'compan'`, `'condex'`, `'cycol'`, `'dorr'`, `'dramadah'`, `'fiedler'`, `'forsythe'`, `'frank'`, `'gearmat'`, `'grcar'`, `'hanowa'`, `'hilb'`, `'invhess'`, `'invol'`, `'ipjfact'`, `'jordbloc'`, `'kahan'`, `'kms'`, `'krylov'`, `'lauchli'`, `'lehmer'`, `'lesp'`, `'lotkin'`, `'minij'`, `'moler'`, `'neumann'`, `'orthog'`, `'parter'`, `'pei'`, `'poisson'`, `'prolate'`, `'randhess'`, `'redheff'`, `'riemann'`, `'ris'`, `'smoke'`, `'toeppd'`, `'toeppen'`, `'tridiag'`, `'triw'`, `'wathen'`, `'wilk'`.
- An unknown name throws.

## Options

- `args` — per-name parameters of the MATLAB `gallery` catalog.

## Examples

### Basic Examples

```ts
gallery('hilb', 3)[0]; // => [1, 0.5, 0.3333333333333333]
```

### Scope

```ts
gallery('minij', 3); // => [[1, 1, 1], [1, 2, 2], [1, 2, 3]]
```

## See Also

[`magic`](../m-n/magic.md), [`toeplitz`](../t-u/toeplitz.md), and [`wilkinson`](../v-w/wilkinson.md) build other named test matrices one at a time.
