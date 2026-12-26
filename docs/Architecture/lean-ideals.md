# Rational polynomial ideals

Run `bun lean/scripts/ideals.mjs` from the repository root with the
pinned toolchain in `LEAN_SYSROOT` and Bubblewrap available. The script
uses seed 3030 for pull requests and a larger date-seeded corpus on the
weekly schedule. A JSON file argument checks an array of call records.
The following record uses the default lexicographic order.

```json
[
  {
    "version": 1,
    "kind": "polynomial-ideal",
    "call": {
      "fn": "PolynomialReduce",
      "args": ["x^2-y^2", ["x-y"], ["x", "y"]],
      "result": [["x+y"], "0"]
    },
    "witness": {}
  }
]
```

`toLeanIdeal` constructs a theorem statement and records the variable
order, monomial order, claim and number of identities. Only a successful
isolated replay of the whole batch establishes all those identities.
Claims use rational coefficients, with exact integers or explicit
fractions. Declared symbols are indeterminates. Variable denominators,
unsupported coefficient extensions and prime moduli are rejected.

## Scope of each claim

- For univariate `PolynomialGCD`, Lean verifies two divisibility identities
  and a polynomial Bézout combination. `PolynomialExtendedGCD` uses the
  returned cofactors and additionally requires a monic nonzero result
  unless both inputs vanish. These identities determine a gcd up to a
  nonzero rational factor. For multivariate `PolynomialGCD`, only common
  divisibility is checked.
- For `PolynomialReduce` and `polynomialReduce`, Lean verifies the
  reconstruction identity. The TypeScript checker expands the remainder
  exactly and rejects any term divisible by a divisor's leading monomial.
  The default orders are respectively lex and grevlex. An explicit
  `monomialOrder` may also select grlex.
- For `GroebnerBasis`, Lean checks expressions of every generator in the
  returned basis and every basis element in the original generators.
  The latter combinations are found by exact Gaussian elimination on
  monomial multiples. For every pair, Lean checks the S-polynomial
  combination with zero remainder. The TypeScript checker constructs the
  S-polynomial, requires each nonzero summand's leading monomial to be
  strictly below the least common multiple of the pair's leading
  monomials, and checks that the basis is monic and reduced.
  Agreement of common zero sets is insufficient for these tests.

The parser, monomial and divisibility checks, and construction of the
identities are in TypeScript. Lean verifies the identities, without
formalizing Buchberger's criterion itself.

The checker accepts up to three variables and six generators or basis
elements. Cofactor search tries multipliers through total degree five.
Size, degree and division limits keep the search bounded. Exhausting
them provides no certificate and cannot disprove ideal membership.

## Verification

Adding the optional Lean workspace must preserve the repository's existing
runtime cycle count. Check the dependency graph with
`repo-tools check . --docs=docs/Architecture`. The separate
`bun run check:browser-safety` check ensures that the Lean browser entry
cannot reach the Node process runner.

| Claim               | Value | Source                                                              |
| ------------------- | ----- | ------------------------------------------------------------------- |
| runtimeCircularDeps | 1     | `repo-tools map . --out=<tmp>`, statistics in dependency-graph.json |
