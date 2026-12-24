# turingMachineRules

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/turing-machine.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/turing-machine.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
turingMachineRules(rule: TuringMachineRuleNumber): TuringMachineRule[]
```

**See Also:** [`turingMachine`](turingMachine.md)
<!-- END GENERATED -->

Return the explicit rules of a numbered Turing machine.

## Details

- `turingMachineRules(rule)` decodes a Wolfram NKS rule number into explicit `[state, color] -> [state, color, move]` rules.
- A bare number uses 2 states, 2 colors, and offsets `[-1, 1]`; a tuple `[n, states, colors, offsets]` selects another machine.
- The rule number must lie in `[0, (m·s·k)^(s·k) - 1]`.

## Examples

### Basic Examples

```ts
turingMachineRules([596440, 2, 3])[0]; // => [[1, 2], [1, 1, -1]]
turingMachineRules(0).length; // => 4
```

### Scope

```ts
turingMachineRules(8n ** 4n - 1n)[0]; // => [[1, 1], [2, 1, 1]]
```

## See Also

[`turingMachine`](turingMachine.md) for running the rules and [`cellularAutomaton`](../../numbertheory/c-e/cellularAutomaton.md) for rule-based evolution.
