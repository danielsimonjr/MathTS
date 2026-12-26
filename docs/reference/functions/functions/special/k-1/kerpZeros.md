# kerpZeros

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/wave-and-other/kelvin-zeros.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/wave-and-other/kelvin-zeros.ts)

**Surfaces:** functions export

**Usage**

```ts
kerpZeros(nt: number): number[]
```

**See Also:** [`kei`](kei.md) · [`keiZeros`](keiZeros.md) · [`keip`](keip.md) · [`keipZeros`](keipZeros.md) · [`kelvinZeros`](kelvinZeros.md) · [`ker`](ker.md) · [`kerZeros`](kerZeros.md) · [`kerp`](kerp.md)
<!-- END GENERATED -->

First `nt` positive zeros of `ker'`.

## Details

- `scipy.special.kerp_zeros(nt)`.

## Examples

### Basic Examples

```ts
kerpZeros(1)[0]; // => 2.6658397930175566
```

## See Also

[`keipZeros`](keipZeros.md).
