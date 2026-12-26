# kei

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/wave-and-other/kelvin-zeros.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/wave-and-other/kelvin-zeros.ts)

**Surfaces:** functions export

**Usage**

```ts
kei<T extends RealInput>(x: T): RealResult<T>
```

**See Also:** [`keiZeros`](keiZeros.md) · [`keip`](keip.md) · [`keipZeros`](keipZeros.md) · [`kelvinZeros`](kelvinZeros.md) · [`ker`](ker.md) · [`kerZeros`](kerZeros.md) · [`kerp`](kerp.md) · [`kerpZeros`](kerpZeros.md)
<!-- END GENERATED -->

Kelvin function `kei(x)` of order 0.

## Details

- `scipy.special.kei(x)`: `-pi/4` at 0, `NaN` below 0.

## Examples

### Basic Examples

```ts
kei(1); // => -0.49499463651871983
```

## See Also

[`ker`](ker.md).
