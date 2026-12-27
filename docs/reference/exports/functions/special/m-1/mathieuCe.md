# mathieuCe

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/wave-and-other/mathieu.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/wave-and-other/mathieu.ts)

**Surfaces:** functions export

**Usage**

```ts
mathieuCe(n: number, q: f64, x: f64): f64
```

**See Also:** [`mathieuA`](mathieuA.md) · [`mathieuB`](mathieuB.md) · [`mathieuCePrime`](mathieuCePrime.md) · [`mathieuCem`](mathieuCem.md) · [`mathieuSe`](mathieuSe.md) · [`mathieuSePrime`](mathieuSePrime.md) · [`mathieuSem`](mathieuSem.md)
<!-- END GENERATED -->

Even angular Mathieu function `ce_n(x, q)`.

## Details

- The Fourier series of the eigenmode, normalised so `(1/pi) integral_0^(2pi) ce_n^2 = 1`; `ce_n(x, 0) = cos(nx)`.

## Examples

### Basic Examples

```ts
mathieuCe(0, 1, 0.5); // => 0.5002352024610974
```

## See Also

[`mathieuCem`](mathieuCem.md), [`mathieuSe`](mathieuSe.md).
