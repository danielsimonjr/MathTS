# cellularAutomaton

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/parity-1662/sequences.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/parity-1662/sequences.ts)

**Surfaces:** functions export

**Usage**

```ts
cellularAutomaton(rule: CellularAutomatonRule, init: readonly number[] | CellularAutomatonBackgroundInit, steps = 1): number[][]
```

**See Also:** [`mersennePrimeExponent`](../m-o/mersennePrimeExponent.md) · [`mersennePrimeExponentQ`](../m-o/mersennePrimeExponentQ.md) · [`partitionsQ`](../p-q/partitionsQ.md) · [`perfectNumber`](../p-q/perfectNumber.md) · [`polygonalNumber`](../p-q/polygonalNumber.md) · [`riemannR`](../r-t/riemannR.md) · [`rudinShapiro`](../r-t/rudinShapiro.md) · [`shiftRegisterSequence`](../r-t/shiftRegisterSequence.md)
<!-- END GENERATED -->

Evolve a one-dimensional cellular automaton and return every generation.

## Details

- `cellularAutomaton(rule, init, steps)` returns `steps + 1` rows, with `result[0]` the initial state and `steps` defaulting to 1.
- The rule can be an elementary rule number `0..255`, a `{ ruleNumber, k, r, totalistic }` specification, or a neighborhood callback.
- A plain array uses periodic wrap-around; `{ list, background }` embeds a finite seed in a uniform background that grows each step.

## Examples

### Basic Examples

```ts
cellularAutomaton(110, [0, 0, 1, 0, 0], 2); // => [[0, 0, 1, 0, 0], [0, 1, 1, 0, 0], [1, 1, 1, 0, 0]]
cellularAutomaton(30, { list: [1], background: 0 }, 3); // => [[1], [1, 1, 1], [1, 1, 0, 0, 1], [1, 1, 0, 1, 1, 1, 1]]
```

### Scope

```ts
cellularAutomaton(30, [], 2); // => [[], [], []]
cellularAutomaton((nb) => (nb[0] + nb[2]) % 2, [0, 0, 1, 0, 0], 1); // => [[0, 0, 1, 0, 0], [0, 1, 0, 1, 0]]
```

## See Also

[`thueMorse`](../r-t/thueMorse.md) and [`rudinShapiro`](../r-t/rudinShapiro.md) for other binary sequences, and [`shiftRegisterSequence`](../r-t/shiftRegisterSequence.md) for linear recurrences.
