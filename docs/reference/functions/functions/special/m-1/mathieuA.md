# mathieuA

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/wave-and-other/mathieu.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/wave-and-other/mathieu.ts)

**Surfaces:** functions export

**Usage**

```ts
mathieuA(n: number, q: f64): f64
```

**See Also:** [`mathieuB`](mathieuB.md) · [`mathieuCe`](mathieuCe.md) · [`mathieuCePrime`](mathieuCePrime.md) · [`mathieuCem`](mathieuCem.md) · [`mathieuSe`](mathieuSe.md) · [`mathieuSePrime`](mathieuSePrime.md) · [`mathieuSem`](mathieuSem.md)
<!-- END GENERATED -->

Characteristic value `a_n(q)` of the even Mathieu solutions.

## Details

- The eigenvalue of the symmetric tridiagonal Fourier matrix; `a_n(0) = n^2`, and the eigenvalues are computed with a mode-local truncation.

## Examples

### Basic Examples

```ts
mathieuA(2, 1); // => 4.371300982735085
```

## See Also

[`mathieuB`](mathieuB.md), [`mathieuCem`](mathieuCem.md).
