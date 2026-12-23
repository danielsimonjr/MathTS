/**
 * Native-parity work package 6 (#1860): the dimensionless CODATA constants are numbers.
 *
 * `fineStructure`, `sackurTetrode` and `weakMixingAngle` were `CodataScalar` objects (a
 * number by `valueOf()` with a `.unc`). Typed dispatch, the expression sandbox and every
 * `typeof x === 'number'` path rejected them: `multiply(fineStructure, 2)` threw and
 * `evaluate('fineStructure')` was refused as a host object. They are now plain numbers
 * (BigNumbers under `number: 'BigNumber'`), and the CODATA uncertainty moved to the
 * accessor `codataUncertainty(name)`.
 *
 * The expression scope also binds every physical constant to the live config: under
 * `number: 'BigNumber'` a constant is built from its decimal string, so
 * `evaluate('reducedPlanckConstant * 2')` no longer throws "Cannot implicitly convert a
 * number with >15 significant digits" (19 Unit constants did).
 *
 * Values are checked against the repo's CODATA 2022 table (scipy.constants, copied in
 * `physical-constants-codata2022.test.ts`) and against exact identities between constants,
 * which also proves each unit's dimension.
 */
import { describe, it, expect } from 'vitest';
import { BigNumber, Unit, isUnit } from '@danielsimonjr/mathts-core';
import {
  add,
  bignumber,
  codataUncertainty,
  coulomb,
  divide,
  evaluate,
  fineStructure,
  format,
  multiply,
  number as toNumber,
  pow,
  runWithConfig,
  sackurTetrode,
  sqrt,
  typeOf,
  weakMixingAngle,
} from '../../src/index.js';

/** `evaluate` typed as returning `unknown`: a constant evaluates to a number, a BigNumber or a Unit. */
const ev = (expr: string, scope?: Record<string, unknown>): unknown => evaluate(expr, scope);

/** CODATA 2022 values of the three constants (scipy.constants, as in the CODATA 2022 guard). */
const DIMENSIONLESS: Record<string, { value: number; text: string; unc: number }> = {
  fineStructure: { value: 0.0072973525643, text: '0.0072973525643', unc: 1.1e-12 },
  sackurTetrode: { value: -1.16487052149, text: '-1.16487052149', unc: 4.7e-10 },
  weakMixingAngle: { value: 0.22305, text: '0.22305', unc: 0.00023 },
};

const NAMED: Record<string, unknown> = { fineStructure, sackurTetrode, weakMixingAngle };

/** The 51 physical constants of mathjs 15.3.0 (`efimovFactor` included). */
const MATHJS_PHYSICAL_CONSTANTS = [
  'speedOfLight',
  'gravitationConstant',
  'planckConstant',
  'reducedPlanckConstant',
  'magneticConstant',
  'electricConstant',
  'vacuumImpedance',
  'coulomb',
  'coulombConstant',
  'elementaryCharge',
  'bohrMagneton',
  'conductanceQuantum',
  'inverseConductanceQuantum',
  'magneticFluxQuantum',
  'nuclearMagneton',
  'klitzing',
  'bohrRadius',
  'classicalElectronRadius',
  'electronMass',
  'fermiCoupling',
  'fineStructure',
  'hartreeEnergy',
  'protonMass',
  'deuteronMass',
  'neutronMass',
  'quantumOfCirculation',
  'rydberg',
  'thomsonCrossSection',
  'weakMixingAngle',
  'efimovFactor',
  'atomicMass',
  'avogadro',
  'boltzmann',
  'faraday',
  'firstRadiation',
  'loschmidt',
  'gasConstant',
  'molarPlanckConstant',
  'molarVolume',
  'sackurTetrode',
  'secondRadiation',
  'stefanBoltzmann',
  'wienDisplacement',
  'molarMass',
  'molarMassC12',
  'gravity',
  'planckLength',
  'planckMass',
  'planckTime',
  'planckCharge',
  'planckTemperature',
] as const;

const DIMENSIONLESS_NAMES = new Set([
  'fineStructure',
  'sackurTetrode',
  'weakMixingAngle',
  'efimovFactor',
]);

const bigConfig = { number: 'BigNumber' as const };

describe('dimensionless CODATA constants are numbers (#1860 package 6)', () => {
  for (const [name, { value, text, unc }] of Object.entries(DIMENSIONLESS)) {
    describe(name, () => {
      const c = NAMED[name] as number;

      it('is a plain number with the CODATA 2022 value', () => {
        expect(typeof c).toBe('number');
        expect(c).toBe(value);
        expect(typeOf(c)).toBe('number');
        expect(format(c)).toBe(text);
        expect(JSON.stringify(c)).toBe(text);
      });

      it('takes part in arithmetic and in every typed function', () => {
        expect(multiply(c, 2)).toBe(2 * value);
        expect(add(c, 1)).toBe(value + 1);
        expect(divide(1, c)).toBe(1 / value);
        expect(pow(c, 2)).toBe(value ** 2);
        if (value > 0) expect(sqrt(c)).toBe(Math.sqrt(value));
        expect(toNumber(c)).toBe(value);
        const big = bignumber(c) as BigNumber;
        expect(big).toBeInstanceOf(BigNumber);
        expect(big.toString()).toBe(text);
      });

      it('resolves in expressions under the default config', () => {
        expect(ev(name)).toBe(value);
        expect(ev(`${name} * 2`)).toBe(2 * value);
        expect(ev(`typeOf(${name})`)).toBe('number');
      });

      it('is an exact BigNumber in expressions under number: BigNumber', () => {
        const big = runWithConfig(bigConfig, () => ev(name)) as BigNumber;
        expect(big).toBeInstanceOf(BigNumber);
        expect(big.toString()).toBe(text);
        const twice = runWithConfig(bigConfig, () => ev(`${name} * 2`)) as BigNumber;
        expect(twice).toBeInstanceOf(BigNumber);
        expect(twice.toString()).toBe(new BigNumber(text).multiply(2).toString());
      });

      it('keeps its CODATA 2022 absolute uncertainty on codataUncertainty', () => {
        expect(codataUncertainty(name)).toBe(unc);
      });
    });
  }

  it('codataUncertainty covers the Unit constants and is 0 for the exact ones', () => {
    expect(codataUncertainty('electronMass')).toBe(2.8e-40);
    expect(codataUncertainty('gravitationConstant')).toBe(1.5e-15);
    for (const exact of [
      'speedOfLight',
      'planckConstant',
      'elementaryCharge',
      'boltzmann',
      'avogadro',
    ]) {
      expect(codataUncertainty(exact)).toBe(0);
    }
    // efimovFactor is not a CODATA entry, and an unknown name has no uncertainty.
    expect(codataUncertainty('efimovFactor')).toBeUndefined();
    expect(codataUncertainty('notAConstant')).toBeUndefined();
    expect(codataUncertainty('toString')).toBeUndefined();
  });
});

describe('every mathjs physical constant is usable natively (#1860 package 6)', () => {
  for (const name of MATHJS_PHYSICAL_CONSTANTS) {
    it(`${name}: arithmetic and expressions, default and BigNumber config`, () => {
      const plain = ev(`${name} * 2`);
      const big = runWithConfig(bigConfig, () => ev(`${name} * 2`));
      if (DIMENSIONLESS_NAMES.has(name)) {
        expect(typeof plain).toBe('number');
        expect(big).toBeInstanceOf(BigNumber);
        expect(Number((big as BigNumber).toString())).toBeCloseTo(plain as number, 12);
        return;
      }
      expect(isUnit(plain)).toBe(true);
      expect(isUnit(big)).toBe(true);
      // The BigNumber constant is built from the decimal string, not from the double.
      expect((big as Unit).value).toBeInstanceOf(BigNumber);
      const ratio = Number(ev(`(${name} * 2) / ${name}`));
      expect(ratio).toBe(2);
      const bigRatio = runWithConfig(bigConfig, () => ev(`(${name} * 2) / ${name}`));
      expect(String(bigRatio)).toBe('2');
    });
  }
});

describe('exact SI constants stay exact (2019 SI)', () => {
  const EXACT: Record<string, string> = {
    speedOfLight: '299792458',
    planckConstant: '6.62607015e-34',
    elementaryCharge: '1.602176634e-19',
    boltzmann: '1.380649e-23',
    avogadro: '6.02214076e+23',
  };
  for (const [name, text] of Object.entries(EXACT)) {
    it(`${name} is ${text} exactly, with uncertainty 0`, () => {
      const big = runWithConfig(bigConfig, () => ev(name)) as Unit;
      expect((big.toNumeric() as BigNumber).toString()).toBe(new BigNumber(text).toString());
      expect((ev(name) as Unit).toNumeric()).toBe(Number(text));
      expect(codataUncertainty(name)).toBe(0);
    });
  }
});

/**
 * Identities between constants. Each side is a Unit expression; their quotient must be a
 * dimensionless 1, which checks the unit of the left side as well as its value. The
 * tolerance comes from the repo's CODATA 2022 uncertainty table: three relative
 * uncertainties of the left side plus four of each measured constant on the right side (no
 * exponent on the right exceeds 4 for a measured constant), or 1e-12 when all are exact.
 */
/** Relative CODATA 2022 uncertainty of a Unit constant (0 for a name that is not one). */
function relUnc(name: string): number {
  const unc = codataUncertainty(name);
  if (unc === undefined) return 0;
  const value = (ev(name) as Unit).toNumeric() as number;
  return Math.abs(unc / value);
}

describe('identities between the CODATA 2022 constants (value and unit)', () => {
  // x = 5 (1 - e^-x): the root behind Wien's displacement law, by fixed-point iteration.
  let wienX = 5;
  for (let i = 0; i < 100; i++) wienX = 5 * (1 - Math.exp(-wienX));
  const alpha = '0.0072973525643';
  const IDENTITIES: Record<string, string> = {
    reducedPlanckConstant: 'planckConstant / (2 pi)',
    vacuumImpedance: 'magneticConstant * speedOfLight',
    electricConstant: '1 / (magneticConstant * speedOfLight^2)',
    coulomb: '1 / (4 pi electricConstant)',
    coulombConstant: '1 / (4 pi electricConstant)',
    bohrMagneton: 'elementaryCharge reducedPlanckConstant / (2 electronMass)',
    nuclearMagneton: 'elementaryCharge reducedPlanckConstant / (2 protonMass)',
    conductanceQuantum: '2 elementaryCharge^2 / planckConstant',
    inverseConductanceQuantum: 'planckConstant / (2 elementaryCharge^2)',
    magneticFluxQuantum: 'planckConstant / (2 elementaryCharge)',
    klitzing: 'planckConstant / elementaryCharge^2',
    bohrRadius: `reducedPlanckConstant / (electronMass speedOfLight ${alpha})`,
    classicalElectronRadius: `${alpha}^2 bohrRadius`,
    hartreeEnergy: `electronMass * speedOfLight^2 * ${alpha}^2`,
    rydberg: `${alpha}^2 electronMass speedOfLight / (2 planckConstant)`,
    thomsonCrossSection: '(8 pi / 3) * classicalElectronRadius^2',
    quantumOfCirculation: 'planckConstant / (2 electronMass)',
    faraday: 'avogadro elementaryCharge',
    gasConstant: 'avogadro boltzmann',
    molarPlanckConstant: 'avogadro planckConstant',
    molarVolume: 'gasConstant 273.15 K / (101.325 kPa)',
    loschmidt: 'avogadro / molarVolume',
    firstRadiation: '2 pi planckConstant speedOfLight^2',
    secondRadiation: 'planckConstant speedOfLight / boltzmann',
    stefanBoltzmann: '2 pi^5 boltzmann^4 / (15 planckConstant^3 speedOfLight^2)',
    wienDisplacement: `planckConstant speedOfLight / (boltzmann ${wienX})`,
    molarMassC12: '12 molarMass',
    atomicMass: 'molarMass / avogadro',
    planckLength: 'sqrt(reducedPlanckConstant gravitationConstant / speedOfLight^3)',
    planckMass: 'sqrt(reducedPlanckConstant speedOfLight / gravitationConstant)',
    planckTime: 'sqrt(reducedPlanckConstant gravitationConstant / speedOfLight^5)',
    planckCharge: 'sqrt(4 pi electricConstant reducedPlanckConstant speedOfLight)',
    planckTemperature:
      'sqrt(reducedPlanckConstant speedOfLight^5 / gravitationConstant) / boltzmann',
  };
  // The fine-structure constant itself: alpha = e^2 / (4 pi eps0 hbar c).
  it('fineStructure = e^2 / (4 pi eps0 hbar c)', () => {
    const ratio = ev(
      'fineStructure / (elementaryCharge^2 / (4 pi electricConstant reducedPlanckConstant speedOfLight))'
    );
    expect(typeof ratio).toBe('number');
    expect(Math.abs((ratio as number) - 1)).toBeLessThan(3 * (1.6e-10 + 1.1e-12 / 0.0072973525643));
  });
  for (const [name, rhs] of Object.entries(IDENTITIES)) {
    it(`${name} = ${rhs}`, () => {
      // In an expression `coulomb` is the unit (#1711), so this row binds the exported constant.
      const ratio = ev(`${name} / (${rhs})`, name === 'coulomb' ? { coulomb } : {});
      // Equal dimensions divide to a plain number.
      expect(typeof ratio).toBe('number');
      let tolerance = 3 * relUnc(name);
      for (const used of rhs.match(/[A-Za-z]{3,}/g) ?? []) tolerance += 4 * relUnc(used);
      if (rhs.includes(alpha)) tolerance += 4 * (1.1e-12 / 0.0072973525643);
      expect(Math.abs((ratio as number) - 1)).toBeLessThanOrEqual(Math.max(tolerance, 1e-12));
    });
  }
});
