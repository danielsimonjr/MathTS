import type { UnitInstance } from '@danielsimonjr/mathts-core';
import { factory } from '../../utils/factory.js';
import type { ConfigOptions } from '../../core/config.js';
import type { Decimal } from 'decimal.js';

/**
 * Constructor for BigNumber instances
 */
interface BigNumberConstructor {
  new (value: string | number): Decimal;
}

/**
 * Unit class interface for physical constants. The `Unit` dependency is core's Unit class,
 * so each unit-valued constant is a full core `UnitInstance` (it was declared as a stub
 * `{ fixPrefix: boolean }`, which hid `toNumeric`, `to`, `format`, ... from callers).
 */
interface UnitClass {
  new (value: number | Decimal, unit: string): UnitInstance;
}

/**
 * Dependencies for unit factory functions
 */
interface UnitFactoryDependencies {
  config: ConfigOptions;
  Unit: UnitClass;
  BigNumber: BigNumberConstructor;
}

/**
 * Dependencies for number factory functions
 */
interface NumberFactoryDependencies {
  config: ConfigOptions;
  BigNumber: BigNumberConstructor;
}

// Source: CODATA-2022, cross-checked against `scipy.constants` (scipy >= 1.15).
// The 2019 SI redefinition fixed c, h, e, k, N_A EXACTLY — those (and constants
// derived purely from them) are identical in CODATA-2018 and 2022. Only measured
// constants (masses, alpha, G-derived permittivities, etc.) shifted in 2022.
// Guarded by functions/tests/physical-constants-codata2022.test.ts.

// Universal constants
export const createSpeedOfLight = /* #__PURE__ */ unitFactory(
  'speedOfLight',
  '299792458',
  'm s^-1'
);
export const createGravitationConstant = /* #__PURE__ */ unitFactory(
  'gravitationConstant',
  '6.67430e-11',
  'm^3 kg^-1 s^-2'
);
export const createPlanckConstant = /* #__PURE__ */ unitFactory(
  'planckConstant',
  '6.62607015e-34',
  'J s'
);
export const createReducedPlanckConstant = /* #__PURE__ */ unitFactory(
  'reducedPlanckConstant',
  '1.0545718176461565e-34',
  'J s'
);

// Electromagnetic constants
export const createMagneticConstant = /* #__PURE__ */ unitFactory(
  'magneticConstant',
  '1.25663706127e-6',
  'N A^-2'
);
export const createElectricConstant = /* #__PURE__ */ unitFactory(
  'electricConstant',
  '8.8541878188e-12',
  'F m^-1'
);
export const createVacuumImpedance = /* #__PURE__ */ unitFactory(
  'vacuumImpedance',
  // Characteristic impedance of vacuum, Z0 = μ0·c. This is the CODATA 2022
  // published value; μ0·c itself is that figure to the 12 digits CODATA prints.
  '376.730313412',
  'ohm'
);
export const createCoulomb = /* #__PURE__ */ unitFactory(
  'coulomb',
  '8.987551786170797e9',
  'N m^2 C^-2'
); // Deprecated in favor of coulombConstant
export const createCoulombConstant = /* #__PURE__ */ unitFactory(
  'coulombConstant',
  '8.987551786170797e9',
  'N m^2 C^-2'
);
export const createElementaryCharge = /* #__PURE__ */ unitFactory(
  'elementaryCharge',
  '1.602176634e-19',
  'C'
);
export const createBohrMagneton = /* #__PURE__ */ unitFactory(
  'bohrMagneton',
  '9.2740100657e-24',
  'J T^-1'
);
export const createConductanceQuantum = /* #__PURE__ */ unitFactory(
  'conductanceQuantum',
  '7.748091729863649e-5',
  'S'
);
export const createInverseConductanceQuantum = /* #__PURE__ */ unitFactory(
  'inverseConductanceQuantum',
  '12906.403729652257',
  'ohm'
);
export const createMagneticFluxQuantum = /* #__PURE__ */ unitFactory(
  'magneticFluxQuantum',
  '2.0678338484619295e-15',
  'Wb'
);
export const createNuclearMagneton = /* #__PURE__ */ unitFactory(
  'nuclearMagneton',
  '5.0507837393e-27',
  'J T^-1'
);
export const createKlitzing = /* #__PURE__ */ unitFactory('klitzing', '25812.807459304513', 'ohm');
export const createJosephson = /* #__PURE__ */ unitFactory(
  'josephson',
  '4.835978484169836e14',
  'Hz V^-1'
);

// Atomic and nuclear constants
export const createBohrRadius = /* #__PURE__ */ unitFactory('bohrRadius', '5.29177210544e-11', 'm');
export const createClassicalElectronRadius = /* #__PURE__ */ unitFactory(
  'classicalElectronRadius',
  '2.8179403205e-15',
  'm'
);
export const createElectronMass = /* #__PURE__ */ unitFactory(
  'electronMass',
  '9.1093837139e-31',
  'kg'
);
export const createFermiCoupling = /* #__PURE__ */ unitFactory(
  'fermiCoupling',
  '1.1663787e-5',
  'GeV^-2'
);
export const createFineStructure = numberFactory('fineStructure', 7.2973525643e-3);
export const createHartreeEnergy = /* #__PURE__ */ unitFactory(
  'hartreeEnergy',
  '4.359744722206e-18',
  'J'
);
export const createProtonMass = /* #__PURE__ */ unitFactory(
  'protonMass',
  '1.67262192595e-27',
  'kg'
);
export const createDeuteronMass = /* #__PURE__ */ unitFactory(
  'deuteronMass',
  '3.3435837768e-27',
  'kg'
);
export const createNeutronMass = /* #__PURE__ */ unitFactory(
  'neutronMass',
  '1.67492750056e-27',
  'kg'
);
export const createQuantumOfCirculation = /* #__PURE__ */ unitFactory(
  'quantumOfCirculation',
  '3.6369475467e-4',
  'm^2 s^-1'
);
export const createRydberg = /* #__PURE__ */ unitFactory('rydberg', '10973731.568157', 'm^-1');
export const createThomsonCrossSection = /* #__PURE__ */ unitFactory(
  'thomsonCrossSection',
  '6.6524587051e-29',
  'm^2'
);
export const createWeakMixingAngle = numberFactory('weakMixingAngle', 0.22305);
export const createEfimovFactor = numberFactory('efimovFactor', 22.7);

// Physico-chemical constants
export const createAtomicMass = /* #__PURE__ */ unitFactory(
  'atomicMass',
  '1.66053906892e-27',
  'kg'
);
export const createAvogadro = /* #__PURE__ */ unitFactory('avogadro', '6.02214076e23', 'mol^-1');
export const createBoltzmann = /* #__PURE__ */ unitFactory('boltzmann', '1.380649e-23', 'J K^-1');
export const createFaraday = /* #__PURE__ */ unitFactory(
  'faraday',
  '96485.33212331001',
  'C mol^-1'
);
export const createFirstRadiation = /* #__PURE__ */ unitFactory(
  'firstRadiation',
  '3.7417718521927573e-16',
  'W m^2'
);
export const createSpectralRadiance = /* #__PURE__ */ unitFactory(
  'spectralRadiance',
  '1.1910429723971881e-16',
  'W m^2 sr^-1'
);
export const createLoschmidt = /* #__PURE__ */ unitFactory(
  'loschmidt',
  '2.686780111798444e25',
  'm^-3'
);
export const createGasConstant = /* #__PURE__ */ unitFactory(
  'gasConstant',
  '8.31446261815324',
  'J K^-1 mol^-1'
);
export const createMolarPlanckConstant = /* #__PURE__ */ unitFactory(
  'molarPlanckConstant',
  '3.990312712893431e-10',
  'J s mol^-1'
);
export const createMolarVolume = /* #__PURE__ */ unitFactory(
  'molarVolume',
  '0.022413969545014137',
  'm^3 mol^-1'
);
export const createSackurTetrode = numberFactory('sackurTetrode', -1.16487052149);
export const createSecondRadiation = /* #__PURE__ */ unitFactory(
  'secondRadiation',
  '0.014387768775039337',
  'm K'
);
export const createStefanBoltzmann = /* #__PURE__ */ unitFactory(
  'stefanBoltzmann',
  '5.6703744191844314e-8',
  'W m^-2 K^-4'
);
export const createWienDisplacement = /* #__PURE__ */ unitFactory(
  'wienDisplacement',
  '2.8977719551851727e-3',
  'm K'
);

// Adopted values
export const createMolarMass = /* #__PURE__ */ unitFactory(
  'molarMass',
  '1.00000000105e-3',
  'kg mol^-1'
);
export const createMolarMassC12 = /* #__PURE__ */ unitFactory(
  'molarMassC12',
  '12.0000000126e-3',
  'kg mol^-1'
);
export const createGravity = /* #__PURE__ */ unitFactory('gravity', '9.80665', 'm s^-2');
// atm is defined in Unit.js

// Natural units
export const createPlanckLength = /* #__PURE__ */ unitFactory('planckLength', '1.616255e-35', 'm');
export const createPlanckMass = /* #__PURE__ */ unitFactory('planckMass', '2.176434e-8', 'kg');
export const createPlanckTime = /* #__PURE__ */ unitFactory('planckTime', '5.391247e-44', 's');
export const createPlanckCharge = /* #__PURE__ */ unitFactory(
  'planckCharge',
  '1.8755460384151476e-18',
  'C'
);
export const createPlanckTemperature = /* #__PURE__ */ unitFactory(
  'planckTemperature',
  '1.416784e+32',
  'K'
);

/**
 * Absolute CODATA 2022 uncertainties (NIST allascii). Exact constants are 0.
 * `coulomb` / `coulombConstant` follow ε₀ (k = 1/(4πε₀)), so the relative
 * uncertainty is ε₀'s. `planckCharge` follows α via e/√α (e exact), half of α's
 * relative uncertainty. `efimovFactor` is not a CODATA entry.
 */
const CODATA_2022_UNCERTAINTY: Record<string, string> = {
  speedOfLight: '0',
  gravitationConstant: '1.5e-15',
  planckConstant: '0',
  reducedPlanckConstant: '0',
  magneticConstant: '2.0e-16',
  electricConstant: '1.4e-21',
  vacuumImpedance: '5.9e-8',
  coulomb: '1.421087146347029',
  coulombConstant: '1.421087146347029',
  elementaryCharge: '0',
  bohrMagneton: '2.9e-33',
  conductanceQuantum: '0',
  inverseConductanceQuantum: '0',
  magneticFluxQuantum: '0',
  nuclearMagneton: '1.6e-36',
  klitzing: '0',
  josephson: '0',
  bohrRadius: '8.2e-21',
  classicalElectronRadius: '1.3e-24',
  electronMass: '2.8e-40',
  fermiCoupling: '6e-12',
  fineStructure: '1.1e-12',
  hartreeEnergy: '4.8e-30',
  protonMass: '5.2e-37',
  deuteronMass: '1.0e-36',
  neutronMass: '8.5e-37',
  quantumOfCirculation: '1.1e-10',
  rydberg: '1.2e-5',
  thomsonCrossSection: '6.2e-38',
  weakMixingAngle: '0.00023',
  atomicMass: '5.2e-37',
  avogadro: '0',
  boltzmann: '0',
  faraday: '0',
  firstRadiation: '0',
  spectralRadiance: '0',
  loschmidt: '0',
  gasConstant: '0',
  molarPlanckConstant: '0',
  molarVolume: '0',
  sackurTetrode: '4.7e-10',
  secondRadiation: '0',
  stefanBoltzmann: '0',
  wienDisplacement: '0',
  molarMass: '3.1e-13',
  molarMassC12: '3.7e-12',
  gravity: '0',
  planckLength: '1.8e-40',
  planckMass: '2.4e-13',
  planckTime: '6.0e-48',
  planckCharge: '1.413595289577848e-28',
  planckTemperature: '1.6e30',
};

/** Attach a CODATA absolute uncertainty to a physical-constant unit. */
function attachUncertainty(unit: UnitInstance, uncertaintyAbsolute: string): UnitInstance {
  const unc = parseFloat(uncertaintyAbsolute);
  Object.defineProperty(unit, 'uncertainty', {
    value: unc,
    enumerable: true,
    writable: false,
    configurable: true,
  });
  Object.defineProperty(unit, 'unc', {
    get(): number {
      return unc;
    },
    enumerable: true,
    configurable: true,
  });
  return unit;
}

/**
 * Helper function to create a factory function which creates a physical constant,
 * a Unit with either a number value or a BigNumber value depending on the configuration
 * @param name - The name of the physical constant
 * @param valueStr - The string representation of the constant's value
 * @param unitStr - The unit string (e.g., 'm s^-1')
 * @param uncertaintyAbsolute - Optional CODATA absolute uncertainty for the constant
 * @param includeUncertainty - Attach the MathTS CODATA uncertainty metadata
 * @returns A factory function that creates the physical constant
 */
function unitFactory(
  name: string,
  valueStr: string,
  unitStr: string,
  uncertaintyAbsolute?: string,
  includeUncertainty = true
) {
  const dependencies = ['config', 'Unit', 'BigNumber'];

  return factory(
    name,
    dependencies,
    ({ config, Unit, BigNumber }: UnitFactoryDependencies): UnitInstance => {
      // Note that we can parse into number or BigNumber.
      // We do not parse into Fractions as that doesn't make sense: we would lose precision of the values
      // Therefore we dont use Unit.parse()
      const value: number | Decimal =
        config.number === 'BigNumber' ? new BigNumber(valueStr) : parseFloat(valueStr);

      const unit = new Unit(value, unitStr);
      unit.fixPrefix = true;
      const unc = includeUncertainty
        ? (uncertaintyAbsolute ?? CODATA_2022_UNCERTAINTY[name])
        : undefined;
      return unc === undefined ? unit : attachUncertainty(unit, unc);
    }
  );
}

/**
 * Helper function to create a factory function which creates a numeric constant,
 * either a number or BigNumber depending on the configuration
 * @param name - The name of the constant
 * @param value - The numeric value of the constant
 * @returns A factory function that creates the numeric constant
 */
/** Dimensionless CODATA value that still participates in arithmetic via valueOf. */
class CodataScalar {
  readonly unc: number;
  readonly uncertainty: number;
  constructor(
    private readonly magnitude: number,
    unc: number
  ) {
    this.unc = unc;
    this.uncertainty = unc;
  }
  valueOf(): number {
    return this.magnitude;
  }
  toJSON(): number {
    return this.magnitude;
  }
  [Symbol.toPrimitive](hint: string): number | string {
    return hint === 'string' ? String(this.magnitude) : this.magnitude;
  }
}

function numberFactory(name: string, value: number, includeUncertainty = true) {
  const dependencies = ['config', 'BigNumber'];

  return factory(
    name,
    dependencies,
    ({ config, BigNumber }: NumberFactoryDependencies): number | Decimal => {
      const numeric = config.number === 'BigNumber' ? new BigNumber(value) : value;
      const uncText = includeUncertainty ? CODATA_2022_UNCERTAINTY[name] : undefined;
      if (uncText === undefined) return numeric;
      const unc = parseFloat(uncText);
      if (typeof numeric === 'number') {
        // Published type stays `number` (valueOf). `.unc` is the CODATA uncertainty.
        return new CodataScalar(numeric, unc) as unknown as number;
      }
      Object.defineProperty(numeric, 'unc', { value: unc, enumerable: true });
      Object.defineProperty(numeric, 'uncertainty', { value: unc, enumerable: true });
      return numeric;
    }
  );
}

// Values supplied by the MathJS 15.2 selected factories. MathTS factories above use CODATA 2022.
export const compatCreateAtomicMass = /* #__PURE__ */ unitFactory(
  'atomicMass',
  '1.66053906660e-27',
  'kg',
  undefined,
  false
);
export const compatCreateAvogadro = /* #__PURE__ */ unitFactory(
  'avogadro',
  '6.02214076e23',
  'mol^-1',
  undefined,
  false
);
export const compatCreateBohrMagneton = /* #__PURE__ */ unitFactory(
  'bohrMagneton',
  '9.2740100783e-24',
  'J T^-1',
  undefined,
  false
);
export const compatCreateBohrRadius = /* #__PURE__ */ unitFactory(
  'bohrRadius',
  '5.29177210903e-11',
  'm',
  undefined,
  false
);
export const compatCreateBoltzmann = /* #__PURE__ */ unitFactory(
  'boltzmann',
  '1.380649e-23',
  'J K^-1',
  undefined,
  false
);
export const compatCreateClassicalElectronRadius = /* #__PURE__ */ unitFactory(
  'classicalElectronRadius',
  '2.8179403262e-15',
  'm',
  undefined,
  false
);
export const compatCreateConductanceQuantum = /* #__PURE__ */ unitFactory(
  'conductanceQuantum',
  '7.748091729863649e-5',
  'S',
  undefined,
  false
);
export const compatCreateCoulomb = /* #__PURE__ */ unitFactory(
  'coulomb',
  '8.987551792261171e9',
  'N m^2 C^-2',
  undefined,
  false
);
export const compatCreateCoulombConstant = /* #__PURE__ */ unitFactory(
  'coulombConstant',
  '8.987551792261171e9',
  'N m^2 C^-2',
  undefined,
  false
);
export const compatCreateDeuteronMass = /* #__PURE__ */ unitFactory(
  'deuteronMass',
  '3.3435830926e-27',
  'kg',
  undefined,
  false
);
export const compatCreateEfimovFactor = /* #__PURE__ */ numberFactory('efimovFactor', 22.7, false);
export const compatCreateElectricConstant = /* #__PURE__ */ unitFactory(
  'electricConstant',
  '8.8541878128e-12',
  'F m^-1',
  undefined,
  false
);
export const compatCreateElectronMass = /* #__PURE__ */ unitFactory(
  'electronMass',
  '9.1093837015e-31',
  'kg',
  undefined,
  false
);
export const compatCreateElementaryCharge = /* #__PURE__ */ unitFactory(
  'elementaryCharge',
  '1.602176634e-19',
  'C',
  undefined,
  false
);
export const compatCreateFaraday = /* #__PURE__ */ unitFactory(
  'faraday',
  '96485.33212331001',
  'C mol^-1',
  undefined,
  false
);
export const compatCreateFermiCoupling = /* #__PURE__ */ unitFactory(
  'fermiCoupling',
  '1.1663787e-5',
  'GeV^-2',
  undefined,
  false
);
export const compatCreateFineStructure = /* #__PURE__ */ numberFactory(
  'fineStructure',
  7.2973525693e-3,
  false
);
export const compatCreateFirstRadiation = /* #__PURE__ */ unitFactory(
  'firstRadiation',
  '3.7417718521927573e-16',
  'W m^2',
  undefined,
  false
);
export const compatCreateGasConstant = /* #__PURE__ */ unitFactory(
  'gasConstant',
  '8.31446261815324',
  'J K^-1 mol^-1',
  undefined,
  false
);
export const compatCreateGravitationConstant = /* #__PURE__ */ unitFactory(
  'gravitationConstant',
  '6.67430e-11',
  'm^3 kg^-1 s^-2',
  undefined,
  false
);
export const compatCreateGravity = /* #__PURE__ */ unitFactory(
  'gravity',
  '9.80665',
  'm s^-2',
  undefined,
  false
);
export const compatCreateHartreeEnergy = /* #__PURE__ */ unitFactory(
  'hartreeEnergy',
  '4.3597447222071e-18',
  'J',
  undefined,
  false
);
export const compatCreateInverseConductanceQuantum = /* #__PURE__ */ unitFactory(
  'inverseConductanceQuantum',
  '12906.403729652257',
  'ohm',
  undefined,
  false
);
export const compatCreateKlitzing = /* #__PURE__ */ unitFactory(
  'klitzing',
  '25812.807459304513',
  'ohm',
  undefined,
  false
);
export const compatCreateLoschmidt = /* #__PURE__ */ unitFactory(
  'loschmidt',
  '2.686780111798444e25',
  'm^-3',
  undefined,
  false
);
export const compatCreateMagneticConstant = /* #__PURE__ */ unitFactory(
  'magneticConstant',
  '1.25663706212e-6',
  'N A^-2',
  undefined,
  false
);
export const compatCreateMagneticFluxQuantum = /* #__PURE__ */ unitFactory(
  'magneticFluxQuantum',
  '2.0678338484619295e-15',
  'Wb',
  undefined,
  false
);
export const compatCreateMolarMass = /* #__PURE__ */ unitFactory(
  'molarMass',
  '0.99999999965e-3',
  'kg mol^-1',
  undefined,
  false
);
export const compatCreateMolarMassC12 = /* #__PURE__ */ unitFactory(
  'molarMassC12',
  '11.9999999958e-3',
  'kg mol^-1',
  undefined,
  false
);
export const compatCreateMolarPlanckConstant = /* #__PURE__ */ unitFactory(
  'molarPlanckConstant',
  '3.990312712893431e-10',
  'J s mol^-1',
  undefined,
  false
);
export const compatCreateMolarVolume = /* #__PURE__ */ unitFactory(
  'molarVolume',
  '0.022413969545014137',
  'm^3 mol^-1',
  undefined,
  false
);
export const compatCreateNeutronMass = /* #__PURE__ */ unitFactory(
  'neutronMass',
  '1.6749271613e-27',
  'kg',
  undefined,
  false
);
export const compatCreateNuclearMagneton = /* #__PURE__ */ unitFactory(
  'nuclearMagneton',
  '5.0507837461e-27',
  'J T^-1',
  undefined,
  false
);
export const compatCreatePlanckCharge = /* #__PURE__ */ unitFactory(
  'planckCharge',
  '1.87554603778e-18',
  'C',
  undefined,
  false
);
export const compatCreatePlanckConstant = /* #__PURE__ */ unitFactory(
  'planckConstant',
  '6.62607015e-34',
  'J s',
  undefined,
  false
);
export const compatCreatePlanckLength = /* #__PURE__ */ unitFactory(
  'planckLength',
  '1.616255e-35',
  'm',
  undefined,
  false
);
export const compatCreatePlanckMass = /* #__PURE__ */ unitFactory(
  'planckMass',
  '2.176435e-8',
  'kg',
  undefined,
  false
);
export const compatCreatePlanckTemperature = /* #__PURE__ */ unitFactory(
  'planckTemperature',
  '1.416785e+32',
  'K',
  undefined,
  false
);
export const compatCreatePlanckTime = /* #__PURE__ */ unitFactory(
  'planckTime',
  '5.391245e-44',
  's',
  undefined,
  false
);
export const compatCreateProtonMass = /* #__PURE__ */ unitFactory(
  'protonMass',
  '1.67262192369e-27',
  'kg',
  undefined,
  false
);
export const compatCreateQuantumOfCirculation = /* #__PURE__ */ unitFactory(
  'quantumOfCirculation',
  '3.6369475516e-4',
  'm^2 s^-1',
  undefined,
  false
);
export const compatCreateReducedPlanckConstant = /* #__PURE__ */ unitFactory(
  'reducedPlanckConstant',
  '1.0545718176461565e-34',
  'J s',
  undefined,
  false
);
export const compatCreateRydberg = /* #__PURE__ */ unitFactory(
  'rydberg',
  '10973731.568160',
  'm^-1',
  undefined,
  false
);
export const compatCreateSackurTetrode = /* #__PURE__ */ numberFactory(
  'sackurTetrode',
  -1.16487052358,
  false
);
export const compatCreateSecondRadiation = /* #__PURE__ */ unitFactory(
  'secondRadiation',
  '0.014387768775039337',
  'm K',
  undefined,
  false
);
export const compatCreateSpeedOfLight = /* #__PURE__ */ unitFactory(
  'speedOfLight',
  '299792458',
  'm s^-1',
  undefined,
  false
);
export const compatCreateStefanBoltzmann = /* #__PURE__ */ unitFactory(
  'stefanBoltzmann',
  '5.67037441918443e-8',
  'W m^-2 K^-4',
  undefined,
  false
);
export const compatCreateThomsonCrossSection = /* #__PURE__ */ unitFactory(
  'thomsonCrossSection',
  '6.6524587321e-29',
  'm^2',
  undefined,
  false
);
export const compatCreateVacuumImpedance = /* #__PURE__ */ unitFactory(
  'vacuumImpedance',
  '376.730313667',
  'ohm',
  undefined,
  false
);
export const compatCreateWeakMixingAngle = /* #__PURE__ */ numberFactory(
  'weakMixingAngle',
  0.2229,
  false
);
export const compatCreateWienDisplacement = /* #__PURE__ */ unitFactory(
  'wienDisplacement',
  '2.897771955e-3',
  'm K',
  undefined,
  false
);
