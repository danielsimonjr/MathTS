# prevFastLen

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/transforms-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/transforms-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
prevFastLen(target: number, real: boolean = false): number
```

**See Also:** [`bitrevorder`](../b-1/bitrevorder.md) · [`dht`](../d-2/dht.md) · [`digitrevorder`](../d-2/digitrevorder.md) · [`fht`](../f-1/fht.md) · [`fhtoffset`](../f-1/fhtoffset.md) · [`fourierParameters`](../f-3/fourierParameters.md) · [`fwht`](../f-3/fwht.md) · [`idht`](../i-1/idht.md)
<!-- END GENERATED -->

Previous fast FFT length.

## Details

- `prevFastLen(target, real?)` returns the largest smooth length at or below `target`, the counterpart of `nextFastLen` from `scipy.fft.prev_fast_len`.
- With `real: false` (default) it uses 11-smooth numbers; with `real: true` it uses 5-smooth numbers.
- `target` is a non-negative integer at most `MAX_FAST_LEN_TARGET`.

## Examples

### Basic Examples

```ts
prevFastLen(97, true); // => 96
```

### Scope

```ts
prevFastLen(100); // => 100
```

## See Also

[`nextFastLen`](../n-o/nextFastLen.md) walks up instead of down.
