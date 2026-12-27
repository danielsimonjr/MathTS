# axiomaticTheory

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/discrete-algorithms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/discrete-algorithms.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
axiomaticTheory(name: string, symbols?: Readonly<Record<string, string>>): AxiomaticTheoryResult
```

**See Also:** [`clusteringTree`](../c-e/clusteringTree.md) · [`findEquationalProof`](../f-g/findEquationalProof.md) · [`findShortestTour`](../f-g/findShortestTour.md) · [`generateSymmetricKey`](../f-g/generateSymmetricKey.md) · [`substitutionSystem`](../s-u/substitutionSystem.md)
<!-- END GENERATED -->

Retrieve the axioms and operator arities of a standard algebraic theory.

## Details

- `axiomaticTheory(name)` returns an `AxiomaticTheoryResult` with `operators` and the equational `axioms` of a named theory.
- Supported names include `GroupTheory`, `AbelianGroupTheory`, `MonoidTheory`, `RingTheory`, `BooleanAlgebra`, `LatticeTheory`, and `PeanoArithmetic`, case-insensitively.
- The optional `symbols` map renames operators and constants; an unknown theory throws `RangeError`.

## Examples

### Basic Examples

```ts
axiomaticTheory('GroupTheory').name; // => "GroupTheory"
axiomaticTheory('GroupTheory').axioms.length; // => 5
```

### Scope

```ts
axiomaticTheory('MonoidTheory').operators; // => {"mul":2,"e":0}
axiomaticTheory('BooleanAlgebra').operators.mul; // => undefined
```

## See Also

[`findEquationalProof`](../f-g/findEquationalProof.md) for proving theorems from the axioms and [`proofObject`](../n-r/proofObject.md) for checking a proof.
