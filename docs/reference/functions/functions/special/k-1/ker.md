# ker

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/wave-and-other/kelvin-zeros.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/wave-and-other/kelvin-zeros.ts)

**Surfaces:** functions export

**Usage**

```ts
ker<T extends RealInput>(x: T): RealResult<T>
```

**See Also:** [`kei`](kei.md) · [`keiZeros`](keiZeros.md) · [`keip`](keip.md) · [`keipZeros`](keipZeros.md) · [`kelvinZeros`](kelvinZeros.md) · [`kerZeros`](kerZeros.md) · [`kerp`](kerp.md) · [`kerpZeros`](kerpZeros.md)
<!-- END GENERATED -->

Kelvin function `ker(x)` of order 0.

## Details

- `scipy.special.ker(x)`; `-Infinity`-scaled decay at a large `x` is kept through the complex Bessel form.

## Examples

### Basic Examples

```ts
ker(1); // => 0.2867062087283159
```

## See Also

[`kei`](kei.md), [`kerZeros`](kerZeros.md).
