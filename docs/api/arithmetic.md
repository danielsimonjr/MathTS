# @danielsimonjr/mathts-arithmetic API Reference

Typed arithmetic functions for MathTS: the arithmetic operators, rounding, roots, logarithms, comparisons, and the reductions that the functions package shares.

arithmetic depends on core, matrix and parallel. Its root entry exports the typed arithmetic functions and the typedArithmetic dispatch object. The functions package imports the same bindings and takes the factory creators from the ./internal entry.

- **Package:** `@danielsimonjr/mathts-arithmetic` 0.2.4
- **Directory:** `arithmetic/`
- **Dependencies:** `mathts-core`, `mathts-matrix`, `mathts-parallel`
- **Entry points:** `.`, `./internal`, `./package.json`

## Installation

```bash
npm install @danielsimonjr/mathts-arithmetic
```

## Exports

46 exported names, read from the built entry of this package.

### function (45)

`abs`, `add`, `cbrt`, `ceil`, `compare`, `cosh`, `cube`, `divide`, `dot`, `equal`, `exp`, `expm1`, `fix`, `floor`, `gcd`, `larger`, `largerEq`, `lcm`, `log`, `log10`, `log1p`, `log2`, `max`, `mean`, `min`, `mod`, `multiply`, `norm`, `nthRoot`, `pow`, `round`, `sign`, `sinh`, `smaller`, `smallerEq`, `sqrt`, `square`, `std`, `subtract`, `sum`, `tanh`, `unaryMinus`, `unaryPlus`, `variance`, `xgcd`

### object (1)

`typedArithmetic`

## Exports of `./internal`

123 exported names, read from the built entry of this package.

### function (120)

`abs`, `add`, `cbrt`, `ceil`, `compare`, `cosh`, `createAbs`, `createAddScalar`, `createCbrt`, `createCeil`, `createCeilNumber`, `createCompatSqrt`, `createCompatSubtract`, `createCompatUnaryMinus`, `createCube`, `createDivide`, `createDivideScalar`, `createDotDivide`, `createDotMultiply`, `createDotPow`, `createExp`, `createExpm1`, `createFix`, `createFixNumber`, `createFloor`, `createFloorNumber`, `createGcd`, `createHypot`, `createInvmod`, `createLcm`, `createLog`, `createLog10`, `createLog1p`, `createLog2`, `createMod`, `createMultiplyScalar`, `createNodeOperations`, `createNorm`, `createNthRoot`, `createNthRoots`, `createPow`, `createRound`, `createSelectedAdd`, `createSelectedDivide`, `createSelectedHypot`, `createSelectedInvmod`, `createSelectedMultiply`, `createSelectedXgcd`, `createSign`, `createSqrt`, `createSquare`, `createSubtract`, `createSubtractScalar`, `createUnaryMinus`, `createUnaryPlus`, `createXgcd`, `cube`, `divide`, `dot`, `equal`, `euclidSnap`, `exactReductions`, `exp`, `expm1`, `factoryImplementation`, `factorySignatures`, `fix`, `floor`, `floorDivide`, `fractionNumDen`, `fsum`, `gcd`, `getComputePool`, `initializePool`, `larger`, `largerEq`, `lcm`, `log`, `log10`, `log1p`, `log2`, `matmul`, `matrixWithNumber`, `matvec`, `max`, `mean`, `min`, `mod`, `multiply`, `nanmean`, `nanstd`, `nanvariance`, `nativeRoundingResult`, `norm`, `nthRoot`, `outer`, `pow`, `registerCompatFactoryTypes`, `registerExactReductions`, `round`, `shouldParallelize`, `sign`, `sinh`, `smaller`, `smallerEq`, `snapBig`, `snapNumber`, `sqrt`, `square`, `standaloneReductions`, `std`, `subtract`, `sum`, `tanh`, `terminatePool`, `transpose`, `unaryMinus`, `unaryPlus`, `variance`, `xgcd`

### object (3)

`arithmeticFactories`, `factoryScope`, `typedArithmetic`

## See also

- [arithmetic/README.md](../../arithmetic/README.md) — package README
- [API index](./README.md)
