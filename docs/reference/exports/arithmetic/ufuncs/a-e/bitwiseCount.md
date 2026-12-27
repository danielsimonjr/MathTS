# bitwiseCount

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/ufuncs/bits-and-predicates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/ufuncs/bits-and-predicates.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
bitwiseCount(args_0: Int32Array<ArrayBufferLike>): Uint8Array<ArrayBufferLike>
bitwiseCount(args_0: bigint): number
bitwiseCount(args_0: number): number
bitwiseCount(...args: unknown[]): unknown
```

**See Also:** [`bitget`](bitget.md) · [`bitset`](bitset.md) · [`boole`](boole.md) · [`cantorStaircase`](cantorStaircase.md) · [`functionInjective`](../f-n/functionInjective.md) · [`functionSign`](../f-n/functionSign.md) · [`heaviside`](../f-n/heaviside.md) · [`numericalOrder`](../f-n/numericalOrder.md)
<!-- END GENERATED -->

Count the 1-bits in the absolute value of an integer.

## Details

- `bitwiseCount(x)` returns the population count of `|x|`.
- The signed-integer convention matches NumPy 2.x: `bitwiseCount(-7) === bitwiseCount(7)`.
- Integer typed arrays return a `Uint8Array`; arrays and matrices map element-wise.

## Examples

### Basic Examples

```ts
bitwiseCount(7); // => 3
bitwiseCount(-7); // => 3
```

### Scope

```ts
bitwiseCount([0, 1, 15]); // => [0, 1, 4]
```

### Properties and Relations

```ts
bitwiseCount(-255n); // => 8
```

## See Also

[`bitget`](bitget.md), [`bitset`](bitset.md), and [`packbits`](../p-s/packbits.md).
