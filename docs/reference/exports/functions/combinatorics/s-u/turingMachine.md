# turingMachine

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/turing-machine.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/turing-machine.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
turingMachine(rule: TuringMachineRuleNumber | readonly TuringMachineRule[], init: TuringMachineInitial, steps = 1): TuringMachineState[]
```

**See Also:** [`turingMachineRules`](turingMachineRules.md)
<!-- END GENERATED -->

Evolve a one-dimensional Turing machine and return its configurations.

## Details

- `turingMachine(rule, init, steps)` returns the configurations after `0, 1, ..., steps` steps; `steps` defaults to 1.
- A rule is a number or an array of explicit `{ state, color, nextState, nextColor, move }` rules; `turingMachineRules` exposes the numbered rules.
- The tape can be a cyclic array or `{ cells, background }` with a head position; the run stops early when no rule matches.
- Each result entry carries the state, head position, and tape.

## Examples

### Basic Examples

```ts
turingMachine(2506, { tape: { cells: [], background: 0 } }, 3).map((c) => c.state); // => [1, 2, 1, 2]
turingMachine(2506, { tape: { cells: [], background: 0 } }, 3).length; // => 4
```

### Scope

```ts
turingMachine(0, { tape: [1] }, 0).length; // => 1
```

## See Also

[`turingMachineRules`](turingMachineRules.md) for the explicit rule list and [`cellularAutomaton`](../../numbertheory/c-e/cellularAutomaton.md) for a different discrete evolution model.
