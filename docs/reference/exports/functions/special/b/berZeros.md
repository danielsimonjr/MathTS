# berZeros

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/wave-and-other/kelvin-ber-bei-zeros.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/wave-and-other/kelvin-ber-bei-zeros.ts)

**Surfaces:** functions export

**Usage**

```ts
berZeros(nt: number): number[]
```

**See Also:** [`beiZeros`](beiZeros.md) · [`beip`](beip.md) · [`beipZeros`](beipZeros.md) · [`berp`](berp.md) · [`berpZeros`](berpZeros.md)
<!-- END GENERATED -->

First `nt` positive zeros of the Kelvin function `ber`.

## Details

- `scipy.special.ber_zeros(nt)`, in increasing order; Newton refinement runs on the complex Bessel form of the function.

## Examples

### Basic Examples

```ts
berZeros(1)[0]; // => 2.848917820795139
```

## See Also

[`beiZeros`](beiZeros.md), [`kelvinZeros`](../k-1/kelvinZeros.md).
