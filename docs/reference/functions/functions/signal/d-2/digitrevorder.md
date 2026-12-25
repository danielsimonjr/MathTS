# digitrevorder

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/transforms-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/transforms-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
digitrevorder<T>(x: readonly T[], radix: number): T[]
digitrevorder(x: unknown, radix: number): unknown[]
digitrevorder(x: unknown, radix: number): unknown[]
```

**See Also:** [`bitrevorder`](../b-1/bitrevorder.md) · [`dht`](dht.md) · [`fht`](../f-1/fht.md) · [`fhtoffset`](../f-1/fhtoffset.md) · [`fourierParameters`](../f-3/fourierParameters.md) · [`fwht`](../f-3/fwht.md) · [`idht`](../i-1/idht.md) · [`ifht`](../i-1/ifht.md)
<!-- END GENERATED -->

Reorder an array into digit-reversed index order.

## Details

- `digitrevorder(x, radix)` reverses the base-`radix` digits of each index, matching MATLAB `digitrevorder(x, radix)`.
- The length must be an exact power of `radix`, and `radix` is an integer from 2 to 36.
- An empty array returns an empty array.

## Examples

### Basic Examples

```ts
digitrevorder([0, 1, 2, 3, 4, 5, 6, 7, 8], 3); // => [0, 3, 6, 1, 4, 7, 2, 5, 8]
```

## See Also

[`bitrevorder`](../b-1/bitrevorder.md) is the base-2 case, and [`fwht`](../f-3/fwht.md) orders its Walsh basis in one of the three ways.
