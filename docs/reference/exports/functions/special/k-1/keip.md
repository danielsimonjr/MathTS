# keip

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/wave-and-other/kelvin-zeros.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/wave-and-other/kelvin-zeros.ts)

**Surfaces:** functions export

**Usage**

```ts
keip<T extends RealInput>(x: T): RealResult<T>
```

**See Also:** [`kei`](kei.md) · [`keiZeros`](keiZeros.md) · [`keipZeros`](keipZeros.md) · [`kelvinZeros`](kelvinZeros.md) · [`ker`](ker.md) · [`kerZeros`](kerZeros.md) · [`kerp`](kerp.md) · [`kerpZeros`](kerpZeros.md)
<!-- END GENERATED -->

Derivative `kei'(x)` of order 0.

## Details

- `scipy.special.keip(x)`: `0` at 0, `NaN` below 0.

## Examples

### Basic Examples

```ts
keip(1); // => 0.3523699133361705
```

## See Also

[`kerp`](kerp.md).
