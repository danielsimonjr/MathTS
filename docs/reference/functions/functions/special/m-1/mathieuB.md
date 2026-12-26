# mathieuB

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/wave-and-other/mathieu.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/wave-and-other/mathieu.ts)

**Surfaces:** functions export

**Usage**

```ts
mathieuB(n: number, q: f64): f64
```

**See Also:** [`mathieuA`](mathieuA.md) · [`mathieuCe`](mathieuCe.md) · [`mathieuCePrime`](mathieuCePrime.md) · [`mathieuCem`](mathieuCem.md) · [`mathieuSe`](mathieuSe.md) · [`mathieuSePrime`](mathieuSePrime.md) · [`mathieuSem`](mathieuSem.md)
<!-- END GENERATED -->

Characteristic value `b_n(q)` of the odd Mathieu solutions.

## Details

- `b_n(0) = n^2` for `n >= 1`.

## Examples

### Basic Examples

```ts
mathieuB(1, 1); // => -0.11024881699209518
```

## See Also

[`mathieuA`](mathieuA.md).
