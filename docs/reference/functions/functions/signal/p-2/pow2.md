# pow2

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/transforms-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/transforms-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
pow2(f: number, e?: number): number
pow2(f: readonly number[], e?: number | readonly number[]): number[]
pow2(f: number, e: readonly number[]): number[]
pow2(f: unknown, e?: unknown): unknown
pow2(f: unknown, e?: unknown): unknown
```

**See Also:** [`bitrevorder`](../b-1/bitrevorder.md) · [`dht`](../d-2/dht.md) · [`digitrevorder`](../d-2/digitrevorder.md) · [`fht`](../f-1/fht.md) · [`fhtoffset`](../f-1/fhtoffset.md) · [`fourierParameters`](../f-3/fourierParameters.md) · [`fwht`](../f-3/fwht.md) · [`idht`](../i-1/idht.md)
<!-- END GENERATED -->

Base-2 power and floating-point scaling.

## Details

- `pow2(f)` returns `2^f`.
- `pow2(f, e)` returns `f · 2^trunc(e)` (the C `ldexp`); the exponent truncates toward zero.
- Both arguments are numbers or arrays of equal length.

## Examples

### Basic Examples

```ts
pow2(3); // => 8
```

### Scope

```ts
pow2(1.5, 3); // => 12
pow2([1, 2], [3, 4]); // => [8, 32]
```

## See Also

[`nextpow2`](../n-o/nextpow2.md) returns the exponent itself.
