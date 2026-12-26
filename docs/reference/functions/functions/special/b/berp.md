# berp

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/wave-and-other/kelvin-ber-bei-zeros.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/wave-and-other/kelvin-ber-bei-zeros.ts)

**Surfaces:** functions export

**Usage**

```ts
berp(x: number): number
berp(x: number | Float64Array<ArrayBufferLike>): Float64Array
berp(x: RealUfuncArg): number[]
```

**See Also:** [`beiZeros`](beiZeros.md) · [`beip`](beip.md) · [`beipZeros`](beipZeros.md) · [`berZeros`](berZeros.md) · [`berpZeros`](berpZeros.md)
<!-- END GENERATED -->

Derivative `ber'(x)` of the Kelvin function of order 0.

## Details

- `scipy.special.berp(x)`, the order-0 form of `kelvinBerp`; maps over flat vectors.

## Examples

### Basic Examples

```ts
berp(1); // => -0.06244575217903101
```

## See Also

[`beip`](beip.md), [`berZeros`](berZeros.md).
