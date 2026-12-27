# kerp

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/wave-and-other/kelvin-zeros.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/wave-and-other/kelvin-zeros.ts)

**Surfaces:** functions export

**Usage**

```ts
kerp<T extends RealInput>(x: T): RealResult<T>
```

**See Also:** [`kei`](kei.md) · [`keiZeros`](keiZeros.md) · [`keip`](keip.md) · [`keipZeros`](keipZeros.md) · [`kelvinZeros`](kelvinZeros.md) · [`ker`](ker.md) · [`kerZeros`](kerZeros.md) · [`kerpZeros`](kerpZeros.md)
<!-- END GENERATED -->

Derivative `ker'(x)` of order 0.

## Details

- `scipy.special.kerp(x)`: `-Infinity` at 0, `NaN` below 0.

## Examples

### Basic Examples

```ts
kerp(1); // => -0.6946038911006903
```

## See Also

[`keip`](keip.md).
