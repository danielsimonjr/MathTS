# beip

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/wave-and-other/kelvin-ber-bei-zeros.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/wave-and-other/kelvin-ber-bei-zeros.ts)

**Surfaces:** functions export

**Usage**

```ts
beip(x: number): number
beip(x: number | Float64Array<ArrayBufferLike>): Float64Array
beip(x: RealUfuncArg): number[]
```

**See Also:** [`beiZeros`](beiZeros.md) · [`beipZeros`](beipZeros.md) · [`berZeros`](berZeros.md) · [`berp`](berp.md) · [`berpZeros`](berpZeros.md)
<!-- END GENERATED -->

Derivative `bei'(x)` of the Kelvin function of order 0.

## Details

- `scipy.special.beip(x)`.

## Examples

### Basic Examples

```ts
beip(1); // => 0.4973965114680977
```

## See Also

[`berp`](berp.md).
