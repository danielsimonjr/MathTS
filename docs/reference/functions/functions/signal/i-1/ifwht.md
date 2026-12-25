# ifwht

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/transforms-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/transforms-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
ifwht(x: unknown, nOrOrdering?: number | FwhtOrdering, ordering?: FwhtOrdering): number[]
```

**See Also:** [`bitrevorder`](../b-1/bitrevorder.md) · [`dht`](../d-2/dht.md) · [`digitrevorder`](../d-2/digitrevorder.md) · [`fht`](../f-1/fht.md) · [`fhtoffset`](../f-1/fhtoffset.md) · [`fourierParameters`](../f-3/fourierParameters.md) · [`fwht`](../f-3/fwht.md) · [`idht`](idht.md)
<!-- END GENERATED -->

Inverse Fast Walsh-Hadamard Transform.

## Details

- `ifwht(x, nOrOrdering?, ordering?)` inverts `fwht` with the same ordering, `'sequency'` (default), `'hadamard'` or `'dyadic'`.
- The optional power-of-two length `n` must match the forward call.

## Examples

### Basic Examples

```ts
ifwht(fwht([1, 2, 3, 4])); // => [1, 2, 3, 4]
```

## See Also

[`fwht`](../f-3/fwht.md) is the forward transform.
