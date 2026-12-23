---
'@danielsimonjr/mathts-functions': minor
---

Implement parity issue #1625 (FN-CAS-7-p2), symbolic matrices and functions, polynomial algebra, finite fields and quantifier elimination:

- Add `Resolve`, `GenericCylindricalDecomposition`, `CylindricalDecompositionFunction` and `SemialgebraicComponentInstances`. `CylindricalDecomposition`, `Exists`, `ForAll` and `isAlways` are exact in any number of variables and read roots, absolute values, `pi` and `e`.
- Add `FiniteField` and its elements, maps and embeddings, `IsolatingInterval`, `RootApproximant` and `QuadraticIrrationalQ`.
- Add polynomial division, reduction, subresultants, symmetric polynomials, term lists, square-free factors, `RootSum`, `SolveAlways`, `AsymptoticSolve` and sums of squares. `Factor`, `FactorList` and `PolynomialGCD` accept `extension`.
- Add the symbolic matrix functions `symRref`, `symQr`, `symOrth`, `symPinv`, `symSvd`, `symSqrtm`, `symNorm` and the array functions, and `symfun`, `symFunType`, `symmatrix`, `symfunmatrix` and `sympref`.
- Add `numer`, `denom`, `rectangular`, `confrac`, `explicit`, `decomp`, `symbolicPrincipalValue`, `dilog` and `Li`, and new targets of `rewrite`.
