# modalsep

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/state-realizations/separation.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/state-realizations/separation.ts)

**Surfaces:** functions export

**Usage**

```ts
modalsep(sys: LtiModelInput, count?: number, region?: (pole: ComplexPoint) => number): ModalSeparationResult
```

**See Also:** [`freqsep`](../e-h/freqsep.md) · [`modsep`](modsep.md) · [`stabsep`](../s-1/stabsep.md)
<!-- END GENERATED -->

Region-based modal decomposition.

## Details

- The result is `G = D + H_1 + ... + H_N`, where component `j` holds the poles for which `region(pole)` returns `j`, counting from one.
- A region must keep conjugate poles together.
- Without `count` and `region`, every block of the modal form gives one component.
- Returns `{ components, staticGain }`.

## Examples

### Basic Examples

```ts
modalsep(
  ss(
    [
      [-1, 0],
      [0, -100],
    ],
    [[1], [1]],
    [[1, 1]],
    [[0]]
  ),
  2,
  (p) => (p.re < -10 ? 2 : 1)
).components.length; // => 2
```

## See Also

[`modsep`](modsep.md), [`freqsep`](../e-h/freqsep.md), [`stabsep`](../s-1/stabsep.md).
