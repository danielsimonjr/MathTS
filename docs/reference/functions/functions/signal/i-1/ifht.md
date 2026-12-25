# ifht

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/transforms-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/transforms-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
ifht(A: number[], dln: number, mu: number, offset?: number, bias?: number): number[]
ifht(A: number[][], dln: number, mu: number, offset?: number, bias?: number): number[][]
ifht(A: unknown, dln: number, mu: number, offset?: number, bias?: number): unknown
ifht(A: unknown, dln: number, mu: number, offset: number = 0, bias: number = 0): unknown
```

**See Also:** [`bitrevorder`](../b-1/bitrevorder.md) · [`dht`](../d-2/dht.md) · [`digitrevorder`](../d-2/digitrevorder.md) · [`fht`](../f-1/fht.md) · [`fhtoffset`](../f-1/fhtoffset.md) · [`fourierParameters`](../f-3/fourierParameters.md) · [`fwht`](../f-3/fwht.md) · [`idht`](idht.md)
<!-- END GENERATED -->

Inverse Fast Hankel Transform (FFTLog).

## Details

- `ifht(A, dln, mu, offset?, bias?)` inverts `fht` on a logarithmically spaced sequence, transformed along its last axis, matching `scipy.fft.ifht`.
- The `dln`, `mu`, `offset` and `bias` arguments must match the forward transform.

## Examples

### Basic Examples

```ts
const F = fht([1, 2, 3, 4], Math.log(4) / 4, 0);
ifht(F, Math.log(4) / 4, 0); // => [1, 2, 3, 4]
```

## See Also

[`fht`](../f-1/fht.md) is the forward transform.
