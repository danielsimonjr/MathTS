# unpackbits

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/ufuncs/bits-and-predicates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/ufuncs/bits-and-predicates.ts)

**Surfaces:** functions export

**Usage**

```ts
unpackbits(a: unknown, options?: UnpackbitsOptions): Uint8Array | number[][]
```

**See Also:** [`bitget`](../a-e/bitget.md) · [`bitset`](../a-e/bitset.md) · [`bitwiseCount`](../a-e/bitwiseCount.md) · [`boole`](../a-e/boole.md) · [`cantorStaircase`](../a-e/cantorStaircase.md) · [`functionInjective`](../f-n/functionInjective.md) · [`functionSign`](../f-n/functionSign.md) · [`heaviside`](../f-n/heaviside.md)
<!-- END GENERATED -->

Unpack a byte array into a binary-valued `Uint8Array`.

## Details

- `unpackbits(a)` expands each byte into eight bits, MSB-first by default.
- The `bitorder` option selects `'big'` or `'little'`; the `count` option truncates or zero-pads the result.
- A negative `count` trims bits from the end; byte values must be integers in `[0, 255]`.

## Examples

### Basic Examples

```ts
Array.from(unpackbits([160])); // => [1, 0, 1, 0, 0, 0, 0, 0]
```

### Scope

```ts
Array.from(unpackbits([160], { count: 3 })); // => [1, 0, 1]
```

### Properties and Relations

```ts
Array.from(unpackbits(packbits([1, 0, 1]))); // => [1, 0, 1, 0, 0, 0, 0, 0]
```

## See Also

[`packbits`](../p-s/packbits.md), [`bitwiseCount`](../a-e/bitwiseCount.md), and [`bitget`](../a-e/bitget.md).
