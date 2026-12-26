# mathieuCem

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/wave-and-other/mathieu.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/wave-and-other/mathieu.ts)

**Surfaces:** functions export

**Usage**

```ts
mathieuCem(n: number, q: f64, x: f64): [f64, f64]
```

**See Also:** [`mathieuA`](mathieuA.md) · [`mathieuB`](mathieuB.md) · [`mathieuCe`](mathieuCe.md) · [`mathieuCePrime`](mathieuCePrime.md) · [`mathieuSe`](mathieuSe.md) · [`mathieuSePrime`](mathieuSePrime.md) · [`mathieuSem`](mathieuSem.md)
<!-- END GENERATED -->

Even angular Mathieu function and its derivative `[ce_n, ce'_n]`.

## Details

- `scipy.special.mathieu_cem(n, q, x)` with `x` in radians.

## Examples

### Basic Examples

```ts
mathieuCem(2, 1, 0.5)[0]; // => 0.7607684421678567
mathieuCem(2, 1, 0.5)[1]; // => -1.300908416039995
```

## See Also

[`mathieuCe`](mathieuCe.md), [`mathieuSePrime`](mathieuSePrime.md).
