# fwht

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/transforms-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/transforms-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
fwht(x: unknown, nOrOrdering?: number | FwhtOrdering, ordering?: FwhtOrdering): number[]
```

**See Also:** [`bitrevorder`](../b-1/bitrevorder.md) · [`dht`](../d-2/dht.md) · [`digitrevorder`](../d-2/digitrevorder.md) · [`fht`](../f-1/fht.md) · [`fhtoffset`](../f-1/fhtoffset.md) · [`fourierParameters`](fourierParameters.md) · [`idht`](../i-1/idht.md) · [`ifht`](../i-1/ifht.md)
<!-- END GENERATED -->

Fast Walsh-Hadamard Transform.

## Details

- `fwht(x, nOrOrdering?, ordering?)` zero-pads `x` to the next power of two (or to the explicit power-of-two `n`) and divides by `N`, the MATLAB convention.
- The ordering is `'sequency'` (default), `'hadamard'` or `'dyadic'`.
- The input is a real 1-D signal.

## Examples

### Basic Examples

```ts
fwht([1, 2, 3, 4]); // => [2.5, -1, 0, -0.5]
```

### Scope

```ts
fwht([1, 2, 3, 4], 'hadamard'); // => [2.5, -0.5, -1, 0]
```

## See Also

[`ifwht`](../i-1/ifwht.md) inverts it.
