# Simplifier rule and domain audit

[Tracking issue #3034](https://github.com/danielsimonjr/MathTS/issues/3034) · [Lean plan](../roadmap/LEAN_INTEGRATION_PLAN.md) · [Executable probes](../../tools/test/simplify-rules.test.mjs)

**The real context still splits a square root over two negative factors.** At `x = y = -1`, the input `(x*y)^(1/2)` evaluates to 1. The rewritten expression evaluates to approximately −1 on the principal complex branch. Over the reals alone its right side has no value. The isolated rule at position 13 exhibits the same problem. The pinned mathjs 15.3.0 and MathTS compat also perform this rewrite.

This is a behavior audit of the simplifier sources at `6d5bedbc` and a list of proof obligations. A passing probe reproduces an observation. Formal proof coverage must be checked separately. The audit changes no defaults.

## Checked rational cases

[Rule lemmas](../../lean/lake/MathTS/Cert/Simplify.lean) cover the 50
algebraic positions in this register for exact rational operands. Each
`ruleN` carries the pattern of row N. The source test checks this mapping
against both the table and the installed rules. The Lean job separately
checks the theorem inventory and replays the compiled terms.

Operands must already be defined. Powers use natural exponents, with an
explicit reciprocal for negative powers. Division requires a nonzero
denominator even when Lean can assign a value at zero. For example, rule
53 retains both nonzero conditions. Rule 13 covers a natural power and
does not justify the real square root split at negative factors.

The rational lemmas give no assurance about arbitrary callback evaluations
(1, 23 and 39), logarithms (2), noncommuting matrices, floating-point
rounding or more general real and complex powers. See #3034 and #3040.

## Coverage of the four remaining positions

The [counterexample report](https://github.com/danielsimonjr/MathTS/issues/3034#issuecomment-8099243934)
records the removed singularity at position 1 and rounding at positions
23 and 39. Run the isolated callbacks in the source test to reproduce
them. Position 2 is the real logarithm identity from target 1 of the
[Mathlib checks](../../lean-mathlib/Targets.lean), subject to resolving
the symbol to Euler’s number. The same report discusses the invalid
real-power extension at position 13 and the dormant guard at 51.

## Definedness decision for proof consumers

Use **equality everywhere on the stated input domain** for a universal claim from `isAlways`. Require the two original expressions to be defined at every allowed input and to have the same value there. Evaluate domain conditions before cancellation. An unresolved condition must remain a hypothesis or yield an unknown result. The current boolean API can conflate unknown with false.

Use **equality on a nonempty common domain** for a successful algebraic comparison by `symbolicEqual`. Keep the original domain restrictions with the result. For example, `x/x` and `1` agree for `x ≠ 0`. Replacing the quotient by 1 in an executable expression also requires retaining its excluded point. For value-preserving simplification, require a stronger two-way check that both sides have the same definedness and agree wherever defined.

These are interpretation and acceptance rules for future certificates. Both functions can currently return true on expressions that violate even common-domain equality, as the square-root example shows. Neither boolean is sufficient evidence for a certificate. Keep the shared compatibility behavior pinned. Any change to the shared rules needs the compat oracle tests and an explicit decision about a stricter native mode.

## Reproduce the observations

On Node 22.18 or later, after installing dependencies and building the functions and compat workspaces, run from the repository root

```sh
node --test tools/test/simplify-rules.test.mjs
```

The test compares this table with [the source factory](../../functions/src/algebra/symbolic/simplify/rules.ts) and the built rule list, checks selected rules in isolation and exercises the native, compat and pinned reference surfaces. It also evaluates concrete witnesses. Run with fresh package builds. If a rule changes, review its hypotheses before updating the row.

| Input         | Default   | Real      | Positive | Classification                                                                                                                  |
| ------------- | --------- | --------- | -------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `x/x`         | `1`       | `x/x`     | `1`      | Generic cancellation convention. Guarded in the real context. Zero is outside the positive domain.                              |
| `(x^2)^(1/2)` | `x`       | unchanged | `x`      | Position 15 is disabled in real mode. At −3 the default changes 3 to −3. Positivity is sufficient.                              |
| `(x*y)^(1/2)` | split     | split     | split    | Real-context defect at (−1,−1). Positivity of both factors suffices.                                                            |
| `0*(1/x)`     | `0`       | `0`       | `0`      | Core removes a singularity at zero, where evaluation gives NaN.                                                                 |
| `(1/x)-(1/x)` | `0`       | `0`       | `0`      | Self-cancellation can discard two undefined operands. Position 25 alone removes them in the addition form.                      |
| `x/(y/z)`     | `x*z/y`   | `x*z/y`   | `x*z/y`  | Position 53 loses `z ≠ 0`. At (1,2,0) the original has a real-domain hole. IEEE evaluation can still return 0 through infinity. |
| `abs(x)`      | unchanged | unchanged | `x`      | The positive context sets `abs.trivial`.                                                                                        |
| `(x*y)^(-1)`  | `1/x/y`   | `1/x/y`   | `1/x/y`  | With noncommutative multiplication the result is `y^(-1)*x^(-1)`.                                                               |

All three implementations agree on these eight probes across the four contexts below. They also agree on the two `symbolicEqual` columns. Only native MathTS is tested for `isAlways`.

| Equality                         | `symbolicEqual` | With real context | `isAlways` | Missing condition or witness |
| -------------------------------- | --------------- | ----------------- | ---------- | ---------------------------- |
| `x/x == 1`                       | true            | false             | true       | `x ≠ 0`                      |
| `(x^2-1)/(x-1) == x+1`           | false           | false             | true       | `x ≠ 1`                      |
| `(x^2)^(1/2) == x`               | true            | false             | true       | `x ≥ 0`                      |
| `(x*y)^(1/2) == x^(1/2)*y^(1/2)` | true            | true              | true       | (−1,−1)                      |

The [symbolic comparator](../../functions/src/algebra/symbolic/symbolicEqual.ts) checks syntactic polynomial identity, then exact polynomial identity when no options are supplied, then simplifies the difference. A negative answer can mean the search was inconclusive. [The universal predicate](../../functions/src/cas/symbolic-logic/logic-cad.ts) first simplifies the two sides separately with `casSimplify` and can accept matching results before the later proof and counterexample paths. Thus the two APIs take different routes even for a rational identity.

## Reading the ordered register

The rewrite column states the candidate equality from left to right. Quantify each placeholder over defined values of the indicated structure, using the same value at each occurrence. An algebraic theorem also requires the listed mathematical conditions, independently of the implementation flags. The wildcard classes constrain syntax, not signs or invertibility.

The four positions in the enabled column mean **D** default, **R** real, **P** positive and **N** default with only `multiply.commutative=false`. A dash means the incoming guard rejects the rule. Eligibility does not imply a match or determine the final result after repeated passes.

- [Context lookup](../../functions/src/algebra/symbolic/simplifyUtil.ts) gives addition and multiplication associativity, commutativity and totality by default. Division and subtraction default to total. Real mode clears totality for division and log. Positive mode clears subtraction totality and sets `abs.trivial` and `log.total`.
- [The visitor](../../functions/src/algebra/symbolic/simplify/visit.ts) checks every `assuming` property against the incoming context before applying `imposeContext` during matching. Positions 42 and 43 limit matching after checking commutativity. Position 52 may match the unit on either side, so prove both unit laws. It gives no permission to commute unrelated factors.
- Position 51 tests `addition`, while the built-in key is `add`. The fallback `defaultF` has both queried properties false. Supplying an explicit `addition` override activates the isolated rule. Treat this as a dormant guard mismatch pending compatibility review.
- In the targets, **A** is an abelian additive group, **Ring** an associative unital ring with possibly noncommutative multiplication, and **M** a monoid. Use `x/y = x * y⁻¹` for right division. For a field, a unit condition means nonzero. **Pow** permits natural powers in a monoid, integer powers of a unit, or real exponents of a strictly positive real base. Use one interpretation consistently. **InvPow** additionally requires an invertible base for negative powers, including when a symbolic exponent may change sign. A zero base can be admitted separately when all powers are defined and the zero-power convention is fixed.
- For an ordered product, use associativity, the specified side of distributivity, and powers of the same element. Only the rows explicitly requiring commuting factors may exchange them. A decimal literal denotes an exact scalar under the chosen embedding. These obligations concern exact algebra. Floating-point rounding, NaNs and infinities require a separate model.

| #   | Rewrite or callback                                           | assuming                                             | imposeContext              | Repeat | Enabled | Mathematical target or condition                              |
| --- | ------------------------------------------------------------- | ---------------------------------------------------- | -------------------------- | ------ | ------- | ------------------------------------------------------------- |
| 1   | `simplifyCore`                                                | —                                                    | —                          | no     | DRPN    | Core callback, see below                                      |
| 2   | `log(e) -> 1`                                                 | —                                                    | —                          | no     | DRPN    | Real log, e is the unshadowed Euler constant                  |
| 3   | `n-n1 -> n+-n1`                                               | subtract.total=true                                  | —                          | no     | DR-N    | A, subtraction definition                                     |
| 4   | `n-n -> 0`                                                    | subtract.total=false                                 | —                          | no     | --P-    | A, self-subtraction where both inputs are defined             |
| 5   | `-(cl*v) -> v * (-cl)`                                        | multiply.commutative=true, subtract.total=true       | —                          | no     | DR--    | Ring, cl commutes with v                                      |
| 6   | `-(cl*v) -> (-cl) * v`                                        | multiply.commutative=false, subtract.total=true      | —                          | no     | ---N    | Ring, negate left factor                                      |
| 7   | `-(v*cl) -> v * (-cl)`                                        | multiply.commutative=false, subtract.total=true      | —                          | no     | ---N    | Ring, negate right factor                                     |
| 8   | `-(n1/n2) -> -n1/n2`                                          | —                                                    | —                          | no     | DRPN    | Ring, n2 a unit                                               |
| 9   | `-v -> v * (-1)`                                              | —                                                    | —                          | no     | DRPN    | Ring, right multiplication by −1                              |
| 10  | `(n1 + n2)*(-1) -> n1*(-1) + n2*(-1)`                         | —                                                    | —                          | yes    | DRPN    | Ring, right distributivity                                    |
| 11  | `n/n1^n2 -> n*n1^-n2`                                         | —                                                    | —                          | no     | DRPN    | InvPow on n1, inverse of a power                              |
| 12  | `n/n1 -> n*n1^-1`                                             | —                                                    | —                          | no     | DRPN    | Ring, n1 a unit                                               |
| 13  | `(n1*n2)^n3 -> n1^n3 * n2^n3`                                 | multiply.commutative=true                            | —                          | no     | DRP-    | Pow on commuting bases, both positive for general real powers |
| 14  | `(n1*n2)^(-1) -> n2^(-1) * n1^(-1)`                           | multiply.commutative=false                           | —                          | no     | ---N    | Group, both factors units, reverse order                      |
| 15  | `(n ^ n1) ^ n2 -> n ^ (n1 * n2)`                              | divide.total=true                                    | —                          | no     | D-PN    | Pow, same base and compatible exponents                       |
| 16  | `vd * ( vd * n1 + n2) -> vd^2 * n1 + vd * n2`                 | —                                                    | —                          | no     | DRPN    | Ring, left distributivity and associativity                   |
| 17  | `vd * (vd^n4 * n1 + n2) -> vd^(1+n4) * n1 + vd * n2`          | divide.total=true                                    | —                          | no     | D-PN    | Ring and Pow on vd, left distributivity                       |
| 18  | `vd^n3 * ( vd * n1 + n2) -> vd^(n3+1) * n1 + vd^n3 * n2`      | divide.total=true                                    | —                          | no     | D-PN    | Ring and Pow on vd, left distributivity                       |
| 19  | `vd^n3 * (vd^n4 * n1 + n2) -> vd^(n3+n4) * n1 + vd^n3 * n2`   | divide.total=true                                    | —                          | no     | D-PN    | Ring and Pow on vd, add exponents                             |
| 20  | `n*n -> n^2`                                                  | —                                                    | —                          | no     | DRPN    | M, definition of square                                       |
| 21  | `n * n^n1 -> n^(n1+1)`                                        | divide.total=true                                    | —                          | no     | D-PN    | Pow on n                                                      |
| 22  | `n^n1 * n^n2 -> n^(n1+n2)`                                    | divide.total=true                                    | —                          | no     | D-PN    | Pow on n                                                      |
| 23  | `simplifyConstant`                                            | —                                                    | —                          | no     | DRPN    | Constant callback, before collection                          |
| 24  | `n+n -> 2*n`                                                  | add.total=true                                       | —                          | no     | DRPN    | Ring, 2 is 1+1                                                |
| 25  | `n+-n -> 0`                                                   | —                                                    | —                          | no     | DRPN    | A, n defined                                                  |
| 26  | `vd*n + vd -> vd*(n+1)`                                       | —                                                    | —                          | no     | DRPN    | Ring, factor on left                                          |
| 27  | `n3*n1 + n3*n2 -> n3*(n1+n2)`                                 | —                                                    | —                          | no     | DRPN    | Ring, left distributivity                                     |
| 28  | `n3^(-n4)*n1 + n3 * n2 -> n3^(-n4)*(n1 + n3^(n4+1) *n2)`      | —                                                    | —                          | no     | DRPN    | Ring and InvPow on n3, factor on left                         |
| 29  | `n3^(-n4)*n1 + n3^n5 * n2 -> n3^(-n4)*(n1 + n3^(n4+n5)*n2)`   | —                                                    | —                          | no     | DRPN    | Ring and InvPow on n3, factor on left                         |
| 30  | `n*vd + vd -> (n+1)*vd`                                       | multiply.commutative=false                           | —                          | no     | ---N    | Ring, factor on right                                         |
| 31  | `vd + n*vd -> (1+n)*vd`                                       | multiply.commutative=false                           | —                          | no     | ---N    | Ring, factor on right                                         |
| 32  | `n1*n3 + n2*n3 -> (n1+n2)*n3`                                 | multiply.commutative=false                           | —                          | no     | ---N    | Ring, right distributivity                                    |
| 33  | `n^n1 * n -> n^(n1+1)`                                        | divide.total=true, multiply.commutative=false        | —                          | no     | ---N    | Pow on n, right factor is the same base                       |
| 34  | `n1*n3^(-n4) + n2 * n3 -> (n1 + n2*n3^(n4 + 1))*n3^(-n4)`     | multiply.commutative=false                           | —                          | no     | ---N    | Ring and InvPow on n3, factor on right                        |
| 35  | `n1*n3^(-n4) + n2 * n3^n5 -> (n1 + n2*n3^(n4 + n5))*n3^(-n4)` | multiply.commutative=false                           | —                          | no     | ---N    | Ring and InvPow on n3, factor on right                        |
| 36  | `n*cd + cd -> (n+1)*cd`                                       | —                                                    | —                          | no     | DRPN    | Ring, factor on right                                         |
| 37  | `cd*n + cd -> cd*(n+1)`                                       | multiply.commutative=false                           | —                          | no     | ---N    | Ring, factor on left                                          |
| 38  | `cd + cd*n -> cd*(1+n)`                                       | multiply.commutative=false                           | —                          | no     | ---N    | Ring, factor on left                                          |
| 39  | `simplifyConstant`                                            | —                                                    | —                          | no     | DRPN    | Constant callback, after collection                           |
| 40  | `(-n)*n1 -> -(n*n1)`                                          | subtract.total=true                                  | —                          | no     | DR-N    | Ring, negate left factor                                      |
| 41  | `n1*(-n) -> -(n1*n)`                                          | subtract.total=true, multiply.commutative=false      | —                          | no     | ---N    | Ring, negate right factor                                     |
| 42  | `ce+ve -> ve+ce`                                              | add.commutative=true                                 | add.commutative=false      | no     | DRPN    | A, addition commutes                                          |
| 43  | `vd*cd -> cd*vd`                                              | multiply.commutative=true                            | multiply.commutative=false | no     | DRP-    | M, vd and cd commute                                          |
| 44  | `n+-n1 -> n-n1`                                               | —                                                    | —                          | no     | DRPN    | A, subtraction defined                                        |
| 45  | `n+-(n1) -> n-(n1)`                                           | —                                                    | —                          | no     | DRPN    | A, subtraction defined                                        |
| 46  | `n*(n1^-1) -> n/n1`                                           | multiply.commutative=true                            | —                          | no     | DRP-    | Ring, n1 a unit                                               |
| 47  | `n*n1^-n2 -> n/n1^n2`                                         | multiply.commutative=true                            | —                          | no     | DRP-    | InvPow on n1                                                  |
| 48  | `n^-1 -> 1/n`                                                 | multiply.commutative=true                            | —                          | no     | DRP-    | Ring, n a unit                                                |
| 49  | `n^1 -> n`                                                    | —                                                    | —                          | no     | DRPN    | M, first power                                                |
| 50  | `n*(n1/n2) -> (n*n1)/n2`                                      | multiply.associative=true                            | —                          | no     | DRPN    | Ring, n2 a unit and right division                            |
| 51  | `n-(n1+n2) -> n-n1-n2`                                        | addition.associative=true, addition.commutative=true | —                          | no     | ----    | A, subtraction defined                                        |
| 52  | `1*n -> n`                                                    | —                                                    | multiply.commutative=true  | no     | DRPN    | M, both unit laws                                             |
| 53  | `n1/(n2/n3) -> (n1*n3)/n2`                                    | multiply.associative=true                            | —                          | no     | DRPN    | Ring, n2 and n3 units and right division                      |
| 54  | `n1/(-n2) -> -n1/n2`                                          | —                                                    | —                          | no     | DRPN    | Ring, n2 a unit and inverse of its negation                   |

## Callback boundaries and additional proof targets

[Core simplification](../../functions/src/algebra/symbolic/simplifyCore.ts) at position 1 is a recursive program. Prove scalar zero, unit and sign rules as ring identities on defined arguments. For `0/t` require `t ≠ 0`. For `0*t` and `t^0` require that evaluating `t` succeeds, even though its value disappears. Unary triviality needs the identity of that specific function on the input domain. Double Boolean negation needs a Boolean operand, and a bitwise involution needs the corresponding fixed-width type. Operator conversion also needs the function and operator to implement the same operation.

[Constant folding](../../functions/src/algebra/symbolic/simplifyConstant.ts) occurs at 23 and 39. The first pass precedes collection and the second sees newly formed constants. Require the folded node to denote the original value in its actual numeric type. Exact fractions need exact operands and nonzero denominators. A fallback to doubles can round. For instance the mathematical integer sum `9007199254740992 + 1` cannot be represented exactly in binary64. Treat a retained radical and a rounded number as different proof cases.

The [native factory](../../functions/src/algebra/symbolic/simplify/factory.ts) also has a distinct-symbol shortcut, a possible additional fold after preserving a radical, and a polynomial canonicalization path. Its four additional trigonometric identities sit outside `defaultRulesFor`. The table covers the 54 returned entries only. Proving the table alone does not establish correctness of those paths, substitutions, matching, repeated passes or numerical evaluation.

## Real-analysis targets for [#3040](https://github.com/danielsimonjr/MathTS/issues/3040)

The [separate Mathlib project](../../lean-mathlib/Targets.lean) checks entries 1–10. All ten passed on [Lean 4.37.1](https://github.com/danielsimonjr/MathTS/actions/runs/51980112402/job/160714385944). Entries 11 and 12 remain candidates outside the default rule table. Keep domain hypotheses even where a theorem prover assigns values at singular points.

1. `log(exp(1)) = 1` for position 2, with the constant resolved to Euler's number.
2. `sqrt(x²) = abs(x)` for every real x.
3. `abs(x) = x` for x ≥ 0, covering the positive callback.
4. `sqrt(x*y) = sqrt(x)*sqrt(y)` for x ≥ 0 and y ≥ 0.
5. `(x*y)^a = x^a*y^a` for x > 0 and y > 0, position 13.
6. `(x^a)^b = x^(a*b)` for x > 0, position 15.
7. `x^a*x^b = x^(a+b)` for x > 0, positions 17–19, 21–22 and 33.
8. `x^(-a) = 1/x^a` for x > 0, positions 11, 28–29, 34–35 and 47.
9. `sin(x)^2 + cos(x)^2 = 1` for every real x.
10. `cosh(x)^2 - sinh(x)^2 = 1` for every real x.
11. `sec(x)^2 - tan(x)^2 = 1` where cos(x) ≠ 0.
12. `csc(x)^2 - cot(x)^2 = 1` where sin(x) ≠ 0.

The integer-exponent instances can proceed separately using the unit hypotheses in the register. For example, in an associative ring the right-division target at 53 follows from `(y*z⁻¹)⁻¹ = z*y⁻¹` for units y and z. This calculation keeps the factor order and explains exactly why associativity alone is insufficient.
