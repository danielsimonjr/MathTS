# frexp

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/ufuncs/float-bits.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/ufuncs/float-bits.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
frexp(args_0: Float64Array<ArrayBufferLike>): [Float64Array<ArrayBufferLike>, Int32Array<ArrayBufferLike>]
frexp(args_0: number): [number, number]
frexp(...args: unknown[]): [unknown, unknown] | [number, number] | [unknown[], unknown[]] | [Float64Array<ArrayBufferLike>, Int32Array<ArrayBufferLike>]
```

**See Also:** [`copysign`](../a-e/copysign.md) · [`ldexp`](ldexp.md) · [`modf`](modf.md) · [`nextafter`](nextafter.md) · [`signbit`](../p-s/signbit.md) · [`spacing`](../p-s/spacing.md)
<!-- END GENERATED -->

Decompose a float into a mantissa and a power-of-two exponent.

## Details

- `frexp(x)` returns `[m, e]` with `x = m * 2^e` and `0.5 <= |m| < 1` for nonzero finite `x`.
- Zero and non-finite inputs return `[x, 0]`.
- `Float64Array` inputs return `[Float64Array, Int32Array]`; arrays and matrices return a pair of matching containers.

## Examples

### Basic Examples

```ts
frexp(8); // => [0.5, 4]
frexp(0); // => [0, 0]
```

### Scope

```ts
frexp([8, 4]); // => [[0.5, 0.5], [4, 3]]
```

### Properties and Relations

```ts
const [m, e] = frexp(12);
m * 2 ** e; // => 12
```

## See Also

[`ldexp`](ldexp.md), [`log2`](../../arith-dispatch/a-l/log2.md), and [`modf`](modf.md).
