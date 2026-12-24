# proofObject

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/proof-object.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/proof-object.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
proofObject(proof: Pick<EquationalProofResult, 'theorem' | 'axioms' | 'steps'> & Partial<Pick<EquationalProofResult, 'proved'>>): ProofObjectView
```

<!-- END GENERATED -->

Wrap an equational proof with a checker and its metadata.

## Details

- `proofObject(proof)` takes the result of `findEquationalProof` (or a record with the same theorem, axioms, and steps) and returns a `ProofObjectView`.
- `.verify()` replays every rewrite step against the axioms; `.proved` reports whether the proof reaches the theorem.
- Hand-written steps must name the substituted variables; malformed steps throw `TypeError`.

## Examples

### Basic Examples

```ts
proofObject(findEquationalProof('mul(e, mul(a, e)) == a', axiomaticTheory('GroupTheory'))).verify(); // => true
proofObject(findEquationalProof('mul(e, mul(a, e)) == a', axiomaticTheory('GroupTheory')))
  .proofLength; // => 2
```

### Scope

```ts
proofObject(findEquationalProof('mul(e, a) == a', axiomaticTheory('MonoidTheory'))).proved; // => true
```

## See Also

[`findEquationalProof`](../f-g/findEquationalProof.md) for generating the proof and [`axiomaticTheory`](../a-b/axiomaticTheory.md) for the axioms.
