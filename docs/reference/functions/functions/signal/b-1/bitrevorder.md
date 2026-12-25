# bitrevorder

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/transforms-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/transforms-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
bitrevorder<T>(x: readonly T[]): T[]
bitrevorder(x: unknown): unknown[]
bitrevorder(x: unknown): unknown[]
```

**See Also:** [`dht`](../d-2/dht.md) · [`digitrevorder`](../d-2/digitrevorder.md) · [`fht`](../f-1/fht.md) · [`fhtoffset`](../f-1/fhtoffset.md) · [`fourierParameters`](../f-3/fourierParameters.md) · [`fwht`](../f-3/fwht.md) · [`idht`](../i-1/idht.md) · [`ifht`](../i-1/ifht.md)
<!-- END GENERATED -->

Reorder an array into bit-reversed index order.

## Details

- `bitrevorder(x)` permutes a power-of-two-length array so position `i` holds the element at the bit-reversed index of `i`; it matches MATLAB `bitrevorder`.
- A length that is not a power of 2 throws a `RangeError`; an empty array returns an empty array.

## Examples

### Basic Examples

```ts
bitrevorder([0, 1, 2, 3, 4, 5, 6, 7]); // => [0, 4, 2, 6, 1, 5, 3, 7]
```

## See Also

[`digitrevorder`](../d-2/digitrevorder.md) generalizes the permutation to any radix, and [`fwht`](../f-3/fwht.md) runs a transform in this or another ordering.
