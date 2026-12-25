# idht

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/transforms-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/transforms-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
idht(X: unknown, opts?: DhtOptions): number[]
```

**See Also:** [`bitrevorder`](../b-1/bitrevorder.md) · [`dht`](../d-2/dht.md) · [`digitrevorder`](../d-2/digitrevorder.md) · [`fht`](../f-1/fht.md) · [`fhtoffset`](../f-1/fhtoffset.md) · [`fourierParameters`](../f-3/fourierParameters.md) · [`fwht`](../f-3/fwht.md) · [`ifht`](ifht.md)
<!-- END GENERATED -->

Inverse Discrete Hartley Transform.

## Details

- `idht(X, opts?)` inverts the DHT, which is its own inverse up to scaling; the `n` and `norm` options must match the forward `dht` call.
- With both calls under `norm: 'ortho'`, the round trip is exact.

## Examples

### Basic Examples

```ts
const H = dht([1, 2, 3, 4], { norm: 'ortho' });
idht(H, { norm: 'ortho' }); // => [1, 2, 3, 4]
```

## See Also

[`dht`](../d-2/dht.md) is the forward transform.
