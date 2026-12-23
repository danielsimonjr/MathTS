### Added

- **Symbolic matrices, polynomial algebra and quantifier elimination (#1625, FN-CAS-7-p2):** `@danielsimonjr/mathts-functions` adds exact algebra for polynomials, finite fields, matrices of expressions and real formulas.
  - **Real formulas:** `Resolve`, `GenericCylindricalDecomposition`, `CylindricalDecompositionFunction`, `SemialgebraicComponentInstances`, and the domains `Reals` and `Complexes`. `CylindricalDecomposition`, `Exists`, `ForAll` and `isAlways` use an exact decomposition in any number of variables, and read roots, absolute values, `max`, `min`, `pi` and `e`.
  - **Finite fields:** `FiniteField`, `FiniteFieldElement`, `FiniteFieldElementNorm`, `FiniteFieldElementTrace`, `FiniteFieldElementPrimitiveQ`, `FiniteFieldEmbedding`, `FiniteFieldIndex`, `FrobeniusAutomorphism`, `FromFiniteField`, `FromFiniteFieldIndex`, `ToFiniteField` and `PrimitivePolynomialQ`.
  - **Algebraic numbers:** `IsolatingInterval`, `RootApproximant` and `QuadraticIrrationalQ`.
  - **Polynomials:** `PolynomialExtendedGCD`, `PolynomialQuotientRemainder`, `PolynomialMod`, `PolynomialReduce`, `PolynomialReduction`, `polynomialReduce`, `Subresultants`, `SubresultantPolynomials`, `SubresultantPolynomialRemainders`, `SymmetricPolynomial`, `SymmetricReduction`, `CoefficientRules`, `MonomialList`, `polynomialDegree`, `sym2poly`, `poly2sym`, `Cyclotomic`, `FactorTerms`, `FactorTermsList`, `FactorSquareFreeList`, `ApartSquareFree`, `IrreduciblePolynomialQ`, `RootSum`, `SolveAlways`, `PolynomialSumOfSquaresList` and `AsymptoticSolve`. `Factor`, `FactorList` and `PolynomialGCD` accept an `extension`, and `Roots` and `ToRadicals` accept `cubics` and `quartics`.
  - **Matrices of expressions:** `symRref`, `symQr`, `symOrth`, `symPinv`, `symSvd`, `symSqrtm`, `symNorm`, `symTranspose`, `symTril`, `symTriu`, `symReshape`, `symVertcat`, `symSort` and `symNthroot`.
  - **Symbolic functions:** `symfun`, `symFunType`, `symtrue`, `symfalse`, `symmatrix`, `symmatrix2sym`, `symfunmatrix`, `symfunmatrix2symfun` and `sympref`. `or`, `xor` and `not` accept symbolic conditions.
  - **Forms and functions:** `numer`, `denom`, `rectangular`, `confrac`, `explicit`, `decomp`, `symbolicPrincipalValue`, `dilog` and `Li`. `rewrite` has the new targets `gamma`, `factorial`, `sign`, `abs`, `heaviside`, `erf`, `asinh` and `atanh`.

### Fixed

- **functions:** `CylindricalDecomposition`, `Exists`, `ForAll` and `isAlways` no longer sample a formula that is not rational, which gave wrong answers such as `false` for `Exists('x', 'sin(x) > 1/2')`. Such a formula gives a `RangeError`, or `false` in `isAlways` where the truth is not known.
- **functions:** a product of a quotient and an expression, such as `x/(y + 1)*z` in the `sym` matrix functions, no longer moves the last factor into the denominator.
- **functions:** `SymFunction.call` and `SymExpr.subs` put in all values at the same time, so `f(y, x)` exchanges the arguments.
- **functions:** `minimalPolynomial` is exact for nested and mixed radicals of any degree up to 64.
- **functions:** `rowReduce` and `matrixRank` use exact arithmetic for matrices of integers and fractions.
- **functions:** `logIntegral(0)` is 0 and `logIntegral(1)` is `-Infinity`; both were NaN.
