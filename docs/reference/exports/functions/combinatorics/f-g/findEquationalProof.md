# findEquationalProof

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/discrete-algorithms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/discrete-algorithms.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
findEquationalProof(theorem: string | { readonly lhs: string; readonly rhs: string }, axioms: AxiomaticTheoryResult | readonly (string | EquationalAxiom)[], options?: EquationalProofOptions): EquationalProofResult
```

**See Also:** [`axiomaticTheory`](../a-b/axiomaticTheory.md) · [`clusteringTree`](../c-e/clusteringTree.md) · [`findShortestTour`](findShortestTour.md) · [`generateSymmetricKey`](generateSymmetricKey.md) · [`substitutionSystem`](../s-u/substitutionSystem.md)
<!-- END GENERATED -->

Search for a verified equational proof from a set of axioms.

## Details

- `findEquationalProof(theorem, axioms)` uses bidirectional size-guided rewriting and returns `{ proved, steps, stepCount, statesExplored }`.
- The theorem can be a string `lhs == rhs` or a `{ lhs, rhs }` record; axioms can come from `axiomaticTheory` or be given as equation strings.
- Terms use prefix syntax such as `mul(inv(a), a) == e`; bare theorem identifiers are Skolemized constants.
- The search is bounded by `maxStates` and `maxTermSize`.

## Examples

### Basic Examples

```ts
findEquationalProof('mul(e, mul(a, e)) == a', axiomaticTheory('GroupTheory')).proved; // => true
findEquationalProof('mul(e, mul(a, e)) == a', axiomaticTheory('GroupTheory')).stepCount; // => 2
```

### Scope

```ts
findEquationalProof('mul(e, a) == a', axiomaticTheory('MonoidTheory')).proved; // => true
```

## See Also

[`axiomaticTheory`](../a-b/axiomaticTheory.md) for the axiom sets and [`proofObject`](../n-r/proofObject.md) for independently checking the returned steps.
