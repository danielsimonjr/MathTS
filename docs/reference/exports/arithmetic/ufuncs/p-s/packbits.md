# packbits

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/ufuncs/bits-and-predicates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/ufuncs/bits-and-predicates.ts)

**Surfaces:** functions export

**Usage**

```ts
packbits(a: unknown, options?: PackbitsOptions): Uint8Array | number[][]
```

**See Also:** [`bitget`](../a-e/bitget.md) · [`bitset`](../a-e/bitset.md) · [`bitwiseCount`](../a-e/bitwiseCount.md) · [`boole`](../a-e/boole.md) · [`cantorStaircase`](../a-e/cantorStaircase.md) · [`functionInjective`](../f-n/functionInjective.md) · [`functionSign`](../f-n/functionSign.md) · [`heaviside`](../f-n/heaviside.md)
<!-- END GENERATED -->

Pack binary-valued elements into bits in a `Uint8Array`.

## Details

- `packbits(a)` flattens the input and writes nonzero entries as 1-bits, zero-padding the final byte.
- The `bitorder` option selects `'big'` (MSB-first, default) or `'little'` (LSB-first).
- The `axis` option packs rows or columns of a 2-D array and returns `number[][]`.

## Examples

### Basic Examples

```ts
Array.from(packbits([1, 0, 1])); // => [160]
```

### Scope

```ts
Array.from(packbits([1, 0, 1, 1, 0, 0, 0, 0], { bitorder: 'little' })); // => [13]
```

### Properties and Relations

```ts
packbits([[1, 0]], { axis: 1 }); // => [[128]]
```

## See Also

[`unpackbits`](../t-v/unpackbits.md), [`bitwiseCount`](../a-e/bitwiseCount.md), and [`bitget`](../a-e/bitget.md).
