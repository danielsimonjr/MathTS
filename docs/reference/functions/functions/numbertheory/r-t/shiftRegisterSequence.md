# shiftRegisterSequence

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/parity-1662/sequences.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/parity-1662/sequences.ts)

**Surfaces:** functions export

**Usage**

```ts
shiftRegisterSequence(n: number, length?: number): number[]
shiftRegisterSequence(spec: ShiftRegisterSpec, init?: readonly number[], length?: number): number[]
shiftRegisterSequence(spec: number | ShiftRegisterSpec, lengthOrInit?: number | readonly number[], length?: number): number[]
```

**See Also:** [`cellularAutomaton`](../c-e/cellularAutomaton.md) · [`mersennePrimeExponent`](../m-o/mersennePrimeExponent.md) · [`mersennePrimeExponentQ`](../m-o/mersennePrimeExponentQ.md) · [`partitionsQ`](../p-q/partitionsQ.md) · [`perfectNumber`](../p-q/perfectNumber.md) · [`polygonalNumber`](../p-q/polygonalNumber.md) · [`riemannR`](riemannR.md) · [`rudinShapiro`](rudinShapiro.md)
<!-- END GENERATED -->

Generate a linear-feedback shift register sequence.

## Details

- `shiftRegisterSequence(n)` produces a maximal-length binary sequence for register size `n`, seeded with `[0, ..., 0, 1]` and using a verified primitive polynomial.
- The default length is `2^n - 1` for `n` from 1 to 32; an explicit length truncates or repeats the output.
- A `{ n, taps, mod }` specification with optional initial state supports custom feedback polynomials and moduli.

## Examples

### Basic Examples

```ts
shiftRegisterSequence(3); // => [0, 0, 1, 1, 1, 0, 1]
shiftRegisterSequence(4, 15); // => [0, 0, 0, 1, 1, 1, 1, 0, 1, 0, 1, 1, 0, 0, 1]
```

### Scope

```ts
shiftRegisterSequence({ n: 3, taps: [1, 3] }, [1, 0, 0], 7); // => [1, 0, 0, 1, 1, 1, 0]
```

## See Also

[`grayCode`](../f-h/grayCode.md) for another binary sequence and [`cellularAutomaton`](../c-e/cellularAutomaton.md) for rule-based binary evolution.
