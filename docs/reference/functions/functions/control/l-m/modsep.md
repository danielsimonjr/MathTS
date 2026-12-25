# modsep

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/state-realizations/separation.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/state-realizations/separation.ts)

**Surfaces:** functions export

**Usage**

```ts
modsep(sys: LtiModelInput, count: number, region: (pole: ComplexPoint) => number): ModalSeparationResult
```

**See Also:** [`freqsep`](../e-h/freqsep.md) · [`modalsep`](modalsep.md) · [`stabsep`](../s-1/stabsep.md)
<!-- END GENERATED -->

The older MATLAB name of [`modalsep`](modalsep.md), with a required region function.

## Details

- `count` is the number of regions and `region` maps a pole to its index `1 .. N`.
- Returns `{ components, staticGain }`.
- A region must keep conjugate poles together.
- The call is the same computation as `modalsep` with both arguments given.

## Examples

### Basic Examples

```ts
modsep(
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

[`modalsep`](modalsep.md), [`freqsep`](../e-h/freqsep.md), [`stabsep`](../s-1/stabsep.md).
