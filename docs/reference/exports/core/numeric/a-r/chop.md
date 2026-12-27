# chop

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/numeric/precision.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/numeric/precision.ts)

**Surfaces:** functions export

**Usage**

```ts
chop(x: number, delta?: number): number
chop(x: Complex, delta?: number): Complex
chop(x: BigNumber, delta?: number): BigNumber
chop(x: bigint, delta?: number): bigint
chop(x: Fraction, delta?: number): Fraction
chop(x: Float64Array, delta?: number): Float64Array
chop(x: Float32Array, delta?: number): Float32Array
chop<M extends MappableMatrix<number>>(x: M, delta?: number): M
chop<M extends MappableMatrix<unknown>>(x: M, delta?: number): M
chop<T extends ChopInput>(x: readonly T[], delta?: number): T[]
chop(x: ChopInput, delta?: number): ChopInput
```

**See Also:** [`accuracy`](accuracy.md) · [`digits`](digits.md) · [`inexactNumberQ`](inexactNumberQ.md) · [`numeratorDenominator`](numeratorDenominator.md) · [`precision`](precision.md) · [`realExponent`](realExponent.md) · [`realValuedNumberQ`](realValuedNumberQ.md) · [`setAccuracy`](../s/setAccuracy.md)
<!-- END GENERATED -->

Replace approximate numbers below a threshold with `0` (Wolfram `Chop` parity).

## Details

- The threshold `delta` defaults to `1e-10`. A number with magnitude strictly below `delta` is replaced by `0`; values at or above it are kept.
- Exact types (`bigint`, `Fraction`) are left unchanged.
- `NaN` and `±Infinity` are preserved: `NaN` is never smaller than `delta`.
- The function recurses over `Complex` parts, `BigNumber`, `Float64Array`, `Float32Array`, nested arrays and matrices. `Complex` with a `NaN` part keeps its `NaN`.
- `delta` must be a non-negative finite-precision number: `NaN` or a negative value throws `RangeError`, and a non-number throws `TypeError`.
- `delta = 0` leaves a `BigNumber` unchanged; `delta = Infinity` chops every finite `BigNumber` to `0`.

## Examples

### Basic Examples

```ts
chop(0.001, 0.01); // => 0
chop(2.675, 0.001); // => 2.675
chop(Math.sin(0.1) ** 2 + Math.cos(0.1) ** 2 - 1); // => 0
```

### Scope

```ts
chop([1e-12, 2.5]); // => [0, 2.5]
chop(new Complex(1.2, 1e-12), 1e-10).im; // => 0
```

## See Also

[`precision`](precision.md), [`accuracy`](accuracy.md), and [`setPrecision`](../s/setPrecision.md).
