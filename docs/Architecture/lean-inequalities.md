# Rational inequality and endpoint evidence

Run `bun lean/scripts/inequalities.mjs` from the repository root after
building the workspace dependencies, with Bubblewrap installed and
`LEAN_SYSROOT` pointing to the pinned toolchain. A file argument checks
one JSON inequality certificate. The default corpus includes a wrong
weight that must fail replay.

The exporter accepts comparisons of the form `p >= 0` and `p > 0`.
It distinguishes boolean answers to `isAlways` and `ForAll` from the
literal solution set `"true"` returned by `Reduce`. Residual conditions
and other solution sets have no translation here. Use
`{unknown: 'error'}` with `isAlways`. An undecided call cannot be used
as evidence for a negative answer.

The following Bun example constructs a certificate within the repository.

```ts
import { isAlways } from '@danielsimonjr/mathts-functions';
import { checkInequality, squareEvidence } from './lean/scripts/inequalities.mjs';

const p = 'x^2 + 2*x*y + 3*y^2';
const args = [p + ' >= 0', { unknown: 'error' }] as const;
const certificate = {
  version: 1,
  kind: 'inequality',
  call: { fn: 'isAlways', args, result: isAlways(...args) },
  witness: {},
  data: squareEvidence(p),
};
console.log(checkInequality(certificate));
```

The internal decomposition keeps each positive rational pivot and its
polynomial factor before the public formatter absorbs the square root.
Lean checks that the weighted squares sum to the target polynomial.
For a strict bound, pass a positive shift such as
`{numerator: 3n, denominator: 2n}` to `squareEvidence`. The squares
must sum to the polynomial minus the shift. Under explicit assumptions
such as `data: {positive: ['x', 'y']}`, sums and products of positive
variables can also be checked. Divisions retain their nonzero hypotheses
and require a common point satisfying the guards.

A negative answer needs a counterexample such as
`witness: {x: '1/2'}`, with `data: {}`. Lean checks the violation at the
given rational point. The inequality `(x^2-2)^2 > 0` has only irrational
counterexamples. The checker reports no certificate for that case.
A missing decomposition, including the Motzkin example, is inconclusive.

## Half-open root brackets

`toLeanEndpointEvidence(coefficients, [a, b])` translates finite binary64
inputs exactly to rationals. For polynomials of degree at most six, an
extended Euclidean calculation supplies a candidate common divisor
`g` of `p` and its derivative. Lean checks the coefficient identities
`p = g q`, `p' = g d` and `g = u p + v p'`. Thus the sign test uses the
square-free quotient `q`, including for repeated roots. Evidence requires
`a < b` and either opposite signs at the endpoints or a zero at `b`.
A zero only at `a` does not count. Intermediate rational components
are capped at 2048 bits.

These inequalities are over rational inputs. Endpoint checks establish
sign evidence only. Real-root existence needs continuity, and a large
`minWidth` can group multiple roots in a single bracket.

## Verification

Adding the optional Lean workspace must preserve the repository's existing
runtime cycle count. Check the dependency graph with
`repo-tools check . --docs=docs/Architecture`. The separate
`bun run check:browser-safety` check ensures that the Lean browser entry
cannot reach the Node process runner.

| Claim               | Value | Source                                                              |
| ------------------- | ----- | ------------------------------------------------------------------- |
| runtimeCircularDeps | 1     | `repo-tools map . --out=<tmp>`, statistics in dependency-graph.json |
