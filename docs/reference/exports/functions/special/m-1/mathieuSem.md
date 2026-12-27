# mathieuSem

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/wave-and-other/mathieu.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/wave-and-other/mathieu.ts)

**Surfaces:** functions export

**Usage**

```ts
mathieuSem(n: number, q: f64, x: f64): [f64, f64]
```

**See Also:** [`mathieuA`](mathieuA.md) · [`mathieuB`](mathieuB.md) · [`mathieuCe`](mathieuCe.md) · [`mathieuCePrime`](mathieuCePrime.md) · [`mathieuCem`](mathieuCem.md) · [`mathieuSe`](mathieuSe.md) · [`mathieuSePrime`](mathieuSePrime.md)
<!-- END GENERATED -->

Odd angular Mathieu function and its derivative `[se_n, se'_n]`.

## Details

- `scipy.special.mathieu_sem(n, q, x)` with `x` in radians; order `n >= 1`.

## Examples

### Basic Examples

```ts
mathieuSem(1, 1, 0.5)[0]; // => 0.36986839755591117
```

## See Also

[`mathieuSe`](mathieuSe.md), [`mathieuCem`](mathieuCem.md).
