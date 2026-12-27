# mathieuSe

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/wave-and-other/mathieu.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/wave-and-other/mathieu.ts)

**Surfaces:** functions export

**Usage**

```ts
mathieuSe(n: number, q: f64, x: f64): f64
```

**See Also:** [`mathieuA`](mathieuA.md) · [`mathieuB`](mathieuB.md) · [`mathieuCe`](mathieuCe.md) · [`mathieuCePrime`](mathieuCePrime.md) · [`mathieuCem`](mathieuCem.md) · [`mathieuSePrime`](mathieuSePrime.md) · [`mathieuSem`](mathieuSem.md)
<!-- END GENERATED -->

Odd angular Mathieu function `se_n(x, q)`.

## Details

- The sine-elliptic solution, `se_n(x, 0) = sin(nx)`, from the odd eigenmode with the same normalisation.

## Examples

### Basic Examples

```ts
mathieuSe(1, 1, 0.5); // => 0.36986839755591117
```

## See Also

[`mathieuSem`](mathieuSem.md).
