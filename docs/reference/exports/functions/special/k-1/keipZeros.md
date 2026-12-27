# keipZeros

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/wave-and-other/kelvin-zeros.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/wave-and-other/kelvin-zeros.ts)

**Surfaces:** functions export

**Usage**

```ts
keipZeros(nt: number): number[]
```

**See Also:** [`kei`](kei.md) · [`keiZeros`](keiZeros.md) · [`keip`](keip.md) · [`kelvinZeros`](kelvinZeros.md) · [`ker`](ker.md) · [`kerZeros`](kerZeros.md) · [`kerp`](kerp.md) · [`kerpZeros`](kerpZeros.md)
<!-- END GENERATED -->

First `nt` positive zeros of `kei'`.

## Details

- `scipy.special.keip_zeros(nt)`; the zero of `kei'` at the origin is not included.

## Examples

### Basic Examples

```ts
keipZeros(1)[0]; // => 4.931811941152376
```

## See Also

[`kerpZeros`](kerpZeros.md).
