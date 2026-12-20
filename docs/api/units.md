# @danielsimonjr/mathts-units API Reference

Standalone units and dimensional analysis for MathTS: the Unit class, the unit registry and SI prefixes, re-exported as a focused package from @danielsimonjr/mathts-core.

units depends on core. It re-exports Unit, the unit and prefix registries, and the exact-scale helpers used for dimensional arithmetic.

- **Package:** `@danielsimonjr/mathts-units` 0.8.2
- **Directory:** `units/`
- **Dependencies:** `mathts-core`
- **Entry points:** `.`, `./package.json`

## Installation

```bash
npm install @danielsimonjr/mathts-units
```

## Exports

55 exported names, read from the built entry of this package.

### class (2)

`DimensionMismatchError`, `UnitParseError`

### function (35)

`Unit`, `addExactScales`, `binaryExactScale`, `clearExactScaleNumberCache`, `decimalExactScale`, `dim`, `divideExactScales`, `exactScaleNumberCacheSize`, `exactScaleOf`, `exactScaleToNumber`, `exactScalesEqual`, `formatExactScale`, `fromSiDimensionVector`, `fromSiDimensions`, `getPrefix`, `getUnitDef`, `getUnitPrefix`, `getUnitRow`, `irrationalPower`, `isRationalScale`, `isUnit`, `isUnitValue`, `multiplyExactScales`, `namedExactScale`, `namedIrrationalScale`, `powerExactScale`, `ratioExactScale`, `readScaleExpression`, `readUnitScale`, `toSiDimensionVector`, `toSiDimensions`, `unitPrefixExactScale`, `unitRowExactOffset`, `unitRowExactScale`, `unitRowValue`

### number (2)

`SI_DIMENSION_LENGTH`, `UNIT_DIMENSION_LENGTH`

### object (16)

`ALL_UNITS`, `BASE_UNITS`, `BEST_PREFIXES`, `DERIVED_UNITS`, `DIMENSIONLESS`, `LN2_EXACT_SCALE`, `NAMED_IRRATIONALS`, `NAMED_SCALES`, `PI_EXACT_SCALE`, `REFUSED_UNIT_SPELLINGS`, `SI_PREFIXES`, `UNIT_ALIASES`, `UNIT_EXACT_SCALE`, `UNIT_PREFIX_SETS`, `UNIT_ROWS`, `UNIT_ROW_ALIASES`

## See also

- [units/README.md](../../units/README.md) — package README
- [API index](./README.md)
