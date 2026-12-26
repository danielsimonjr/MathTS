# Checking equational proofs in Lean

Use the same theory that supplied the proof. The prover retains only
equations and step labels, so the exporter needs the theory to associate
each label with its statement and identify constant symbols.

```ts
import { axiomaticTheory, findEquationalProof } from '@danielsimonjr/mathts-functions';
import { toLeanEquationalProof } from '@danielsimonjr/mathts-lean';

const theory = axiomaticTheory('GroupTheory');
const proof = findEquationalProof('mul(e, mul(a, e)) == a', theory);
const exported = toLeanEquationalProof(proof, theory);
console.log('theorem example1 ' + exported.statement + ' := ' + exported.solution);
```

The theorem is conditional on the hypotheses it uses. The example needs
only the two identity laws. All generated identifiers are local names
allocated by the exporter. The returned `symbols` and `hypotheses` arrays
map them back to the input. Free terms are parameters of one carrier
type. A nullary symbol listed in `operators` is a constant, while an
undeclared bare identifier in a law is universally quantified.

The exporter checks each numbered step against its named axiom, direction
and full substitution. It uses `congrArg` to abstract precisely one
occurrence, including repeated subterms. A proof of a reflexive theorem can
use no steps or valid intermediate rewrites. The exporter rejects broken
chains even if the final equality is true.

To check the integration on Linux, run `bun lean/scripts/equations.mjs`
from the repository root with Bubblewrap and the pinned toolchain in
`LEAN_SYSROOT`. This checks all twelve built-in theories in the isolated
Lake comparator and separately verifies that reversing one proof step
fails. The script generates both files from structured records. Never
feed external Lean source to the replay helper.

## Verification

Adding the optional Lean workspace must preserve the repository's existing
runtime cycle count. Check the dependency graph with
`repo-tools check . --docs=docs/Architecture`. The separate
`bun run check:browser-safety` check ensures that the Lean browser entry
cannot reach the Node process runner.

| Claim               | Value | Source                                                              |
| ------------------- | ----- | ------------------------------------------------------------------- |
| runtimeCircularDeps | 1     | `repo-tools map . --out=<tmp>`, statistics in dependency-graph.json |
