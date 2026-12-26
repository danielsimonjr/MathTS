# Checking polynomial CAS outputs

Build the workspace packages and install the pinned Lean toolchain as described in
[Lean verification](lean.md). From the repository root, set `LEAN_SYSROOT` to the
unpacked toolchain and run `bun lean/scripts/polynomials.mjs`. The script prints
the seed, calls the installed CAS and submits the entire corpus to the isolated
comparator. Pull requests use seed 3030. Scheduled runs draw more samples and
use the UTC date as the seed. Each operation also has a deliberately wrong
result. Lean checks an explicit counterexample with every guard satisfied for
each one. A timeout or a failed proof cannot make a negative test pass.

To check your own results, pass a file containing a JSON array to
`bun lean/scripts/check-certificates.mjs batch.json`. For example, save these
two certificates as `batch.json`.

```json
[
  {
    "version": 1,
    "kind": "polynomial-identity",
    "call": {
      "fn": "FactorList",
      "args": ["2*(x-1)^3"],
      "result": [
        ["2", 1],
        ["x-1", 3]
      ]
    },
    "witness": {}
  },
  {
    "version": 1,
    "kind": "polynomial-identity",
    "call": {
      "fn": "partialFractionElements",
      "args": ["1/(x^2-1)", "x"],
      "result": ["1/(2*(x-1))", "-1/(2*(x+1))"]
    },
    "witness": { "x": "3" }
  }
]
```

## What Lean checks

- `expand`, `factor`, `casExpand`, `casFactor`, `Factor`, `FactorSquareFree`
  and `simplify` preserve the expression over the rationals. For `simplify`
  the corpus serializes the returned node as expression text. Equality alone
  leaves irreducibility, square-freeness and simplicity open.
- `FactorList` reconstructs the product from constant content followed by
  factors raised to their positive integer multiplicities. The checker limits
  the list to 32 entries and multiplicities to 24.
- `apart`, `ApartSquareFree` and the sum of `partialFractionElements` equal
  their input wherever **all** input and output denominators are nonzero.
  One joint rational witness rules out vacuous hypotheses. The result can
  still have removable singularities or redundant terms.
- Indefinite polynomial `integrate` returns a polynomial whose formal
  derivative is the integrand. TypeScript collects coefficients in the
  integration variable and generates the power rule term by term. Lean
  checks reconstruction of the answer and equality of its derivative with
  the input. The constant of integration is unconstrained.
- For symbolic `Resultant`, TypeScript constructs the Sylvester matrix from
  descending coefficients and expands its determinant by minors. Lean checks
  both input reconstructions and equality of the claimed result with that
  determinant. For example, the resultant of `x` and `x-1` is `-1`, even
  though a Bézout combination could also produce `5`. A zero polynomial gives
  zero. Two nonzero constants give the empty determinant, one.

The last two checks trust the TypeScript generation of the power rule and
matrix layout. They support at most three variables, exact integer or
rational coefficients and a Sylvester matrix of order at most five.
Finite-field and extension options are unsupported. For ideal membership,
GCD and Gröbner basis claims see [rational polynomial ideals](lean-ideals.md).

## Verification

Adding the optional Lean workspace must preserve the repository's existing
runtime cycle count. Check the dependency graph with
`repo-tools check . --docs=docs/Architecture`. The separate
`bun run check:browser-safety` check ensures that the Lean browser entry
cannot reach the Node process runner.

| Claim               | Value | Source                                                              |
| ------------------- | ----- | ------------------------------------------------------------------- |
| runtimeCircularDeps | 1     | `repo-tools map . --out=<tmp>`, statistics in dependency-graph.json |
