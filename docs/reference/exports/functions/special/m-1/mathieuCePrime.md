# mathieuCePrime

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/wave-and-other/mathieu.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/wave-and-other/mathieu.ts)

**Surfaces:** functions export

**Usage**

```ts
mathieuCePrime(n: number, q: f64, x: f64): f64
```

**See Also:** [`mathieuA`](mathieuA.md) · [`mathieuB`](mathieuB.md) · [`mathieuCe`](mathieuCe.md) · [`mathieuCem`](mathieuCem.md) · [`mathieuSe`](mathieuSe.md) · [`mathieuSePrime`](mathieuSePrime.md) · [`mathieuSem`](mathieuSem.md)
<!-- END GENERATED -->

Derivative `d/dx ce_n(x, q)`.

## Details

- Summed together with the value from the same coefficients.

## Examples

### Basic Examples

```ts
mathieuCePrime(0, 1, 0.5); // => 0.44815428144199443
```

## See Also

[`mathieuCe`](mathieuCe.md).
