# nextFastLen

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/transforms-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/transforms-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
nextFastLen(target: number, real: boolean = false): number
```

**See Also:** [`bitrevorder`](../b-1/bitrevorder.md) · [`dht`](../d-2/dht.md) · [`digitrevorder`](../d-2/digitrevorder.md) · [`fht`](../f-1/fht.md) · [`fhtoffset`](../f-1/fhtoffset.md) · [`fourierParameters`](../f-3/fourierParameters.md) · [`fwht`](../f-3/fwht.md) · [`idht`](../i-1/idht.md)
<!-- END GENERATED -->

Next fast FFT length.

## Details

- `nextFastLen(target, real?)` returns the smallest smooth length at or above `target`, matching `scipy.fft.next_fast_len`.
- With `real: false` (default) it uses 11-smooth numbers (`2^a · 3^b · 5^c · 7^d · 11^e`, pocketfft); with `real: true` it uses 5-smooth numbers.
- `target` is a non-negative integer at most `MAX_FAST_LEN_TARGET`; a target of 6 or less returns itself.

## Examples

### Basic Examples

```ts
nextFastLen(99, true); // => 100
```

### Scope

```ts
nextFastLen(100); // => 100
```

## See Also

[`prevFastLen`](../p-2/prevFastLen.md) walks down instead of up.
