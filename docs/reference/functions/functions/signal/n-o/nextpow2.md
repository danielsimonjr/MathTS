# nextpow2

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/transforms-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/transforms-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
nextpow2(n: number): number
nextpow2(n: readonly number[]): number[]
nextpow2(n: unknown): unknown
nextpow2(n: unknown): unknown
```

**See Also:** [`bitrevorder`](../b-1/bitrevorder.md) · [`dht`](../d-2/dht.md) · [`digitrevorder`](../d-2/digitrevorder.md) · [`fht`](../f-1/fht.md) · [`fhtoffset`](../f-1/fhtoffset.md) · [`fourierParameters`](../f-3/fourierParameters.md) · [`fwht`](../f-3/fwht.md) · [`idht`](../i-1/idht.md)
<!-- END GENERATED -->

Exponent of the next power of two.

## Details

- `nextpow2(n)` returns the exponent `p` of the smallest power of two at or above `|n|` (`2^p >= |n|`), the MATLAB convention; a number or an array.
- An input of exactly a power of two gives its own exponent.

## Examples

### Basic Examples

```ts
nextpow2(5); // => 3
```

### Scope

```ts
nextpow2([1, 2, 3, 4, 5]); // => [0, 1, 2, 2, 3]
```

## See Also

[`pow2`](../p-2/pow2.md) evaluates the power, and [`nextFastLen`](nextFastLen.md) finds a fast FFT length.
