import {
  createSpeedOfLight,
  factoryScope,
  createGravitationConstant,
  createPlanckConstant,
  createReducedPlanckConstant,
  createMagneticConstant,
  createElectricConstant,
  createVacuumImpedance,
  createCoulomb,
  createCoulombConstant,
  createElementaryCharge,
  createBohrMagneton,
  createConductanceQuantum,
  createInverseConductanceQuantum,
  createMagneticFluxQuantum,
  createNuclearMagneton,
  createKlitzing,
  createJosephson,
  createFaraday,
  createFineStructure,
  createBoltzmann,
  createGasConstant,
  createMolarVolume,
  createMolarMass,
  createMolarMassC12,
  createMolarPlanckConstant,
  createAvogadro,
  createLoschmidt,
  createSackurTetrode,
  createStefanBoltzmann,
  createFirstRadiation,
  createSpectralRadiance,
  createSecondRadiation,
  createWienDisplacement,
  createElectronMass,
  createProtonMass,
  createNeutronMass,
  createDeuteronMass,
  createAtomicMass,
  createBohrRadius,
  createClassicalElectronRadius,
  createGravity,
  createPlanckLength,
  createPlanckMass,
  createPlanckTime,
  createPlanckCharge,
  createPlanckTemperature,
  createHartreeEnergy,
  createQuantumOfCirculation,
  createRydberg,
  createThomsonCrossSection,
  createWeakMixingAngle,
  createEfimovFactor,
  createFermiCoupling,
} from '../dependencies.js';

// ---------------------------------------------------------------------------
// Tier 19: physical constants — leaf factories that need `config`, `Unit`
// (tier 12), and `BigNumber`. Activated under the default `number` config;
// each produces a `Unit` (or a dimensionless number) — see EXPANSION_PLAN W1.
// ---------------------------------------------------------------------------

export const speedOfLight = createSpeedOfLight(
  factoryScope as Parameters<typeof createSpeedOfLight>[0]
);
export const gravitationConstant = createGravitationConstant(
  factoryScope as Parameters<typeof createGravitationConstant>[0]
);
export const planckConstant = createPlanckConstant(
  factoryScope as Parameters<typeof createPlanckConstant>[0]
);
export const reducedPlanckConstant = createReducedPlanckConstant(
  factoryScope as Parameters<typeof createReducedPlanckConstant>[0]
);
export const magneticConstant = createMagneticConstant(
  factoryScope as Parameters<typeof createMagneticConstant>[0]
);
export const electricConstant = createElectricConstant(
  factoryScope as Parameters<typeof createElectricConstant>[0]
);
export const vacuumImpedance = createVacuumImpedance(
  factoryScope as Parameters<typeof createVacuumImpedance>[0]
);
export const coulomb = createCoulomb(factoryScope as Parameters<typeof createCoulomb>[0]);
export const coulombConstant = createCoulombConstant(
  factoryScope as Parameters<typeof createCoulombConstant>[0]
);
export const elementaryCharge = createElementaryCharge(
  factoryScope as Parameters<typeof createElementaryCharge>[0]
);
export const bohrMagneton = createBohrMagneton(
  factoryScope as Parameters<typeof createBohrMagneton>[0]
);
export const conductanceQuantum = createConductanceQuantum(
  factoryScope as Parameters<typeof createConductanceQuantum>[0]
);
export const inverseConductanceQuantum = createInverseConductanceQuantum(
  factoryScope as Parameters<typeof createInverseConductanceQuantum>[0]
);
export const magneticFluxQuantum = createMagneticFluxQuantum(
  factoryScope as Parameters<typeof createMagneticFluxQuantum>[0]
);
export const nuclearMagneton = createNuclearMagneton(
  factoryScope as Parameters<typeof createNuclearMagneton>[0]
);
export const klitzing = createKlitzing(factoryScope as Parameters<typeof createKlitzing>[0]);
export const josephson = createJosephson(factoryScope as Parameters<typeof createJosephson>[0]);
export const faraday = createFaraday(factoryScope as Parameters<typeof createFaraday>[0]);
export const fineStructure = createFineStructure(
  factoryScope as Parameters<typeof createFineStructure>[0]
);
export const boltzmann = createBoltzmann(factoryScope as Parameters<typeof createBoltzmann>[0]);
export const gasConstant = createGasConstant(
  factoryScope as Parameters<typeof createGasConstant>[0]
);
export const molarVolume = createMolarVolume(
  factoryScope as Parameters<typeof createMolarVolume>[0]
);
export const molarMass = createMolarMass(factoryScope as Parameters<typeof createMolarMass>[0]);
export const molarMassC12 = createMolarMassC12(
  factoryScope as Parameters<typeof createMolarMassC12>[0]
);
export const molarPlanckConstant = createMolarPlanckConstant(
  factoryScope as Parameters<typeof createMolarPlanckConstant>[0]
);
export const avogadro = createAvogadro(factoryScope as Parameters<typeof createAvogadro>[0]);
export const loschmidt = createLoschmidt(factoryScope as Parameters<typeof createLoschmidt>[0]);
export const sackurTetrode = createSackurTetrode(
  factoryScope as Parameters<typeof createSackurTetrode>[0]
);
export const stefanBoltzmann = createStefanBoltzmann(
  factoryScope as Parameters<typeof createStefanBoltzmann>[0]
);
export const firstRadiation = createFirstRadiation(
  factoryScope as Parameters<typeof createFirstRadiation>[0]
);
export const spectralRadiance = createSpectralRadiance(
  factoryScope as Parameters<typeof createSpectralRadiance>[0]
);
export const secondRadiation = createSecondRadiation(
  factoryScope as Parameters<typeof createSecondRadiation>[0]
);
export const wienDisplacement = createWienDisplacement(
  factoryScope as Parameters<typeof createWienDisplacement>[0]
);
export const electronMass = createElectronMass(
  factoryScope as Parameters<typeof createElectronMass>[0]
);
export const protonMass = createProtonMass(factoryScope as Parameters<typeof createProtonMass>[0]);
export const neutronMass = createNeutronMass(
  factoryScope as Parameters<typeof createNeutronMass>[0]
);
export const deuteronMass = createDeuteronMass(
  factoryScope as Parameters<typeof createDeuteronMass>[0]
);
export const atomicMass = createAtomicMass(factoryScope as Parameters<typeof createAtomicMass>[0]);
export const bohrRadius = createBohrRadius(factoryScope as Parameters<typeof createBohrRadius>[0]);
export const classicalElectronRadius = createClassicalElectronRadius(
  factoryScope as Parameters<typeof createClassicalElectronRadius>[0]
);
export const gravity = createGravity(factoryScope as Parameters<typeof createGravity>[0]);
export const planckLength = createPlanckLength(
  factoryScope as Parameters<typeof createPlanckLength>[0]
);
export const planckMass = createPlanckMass(factoryScope as Parameters<typeof createPlanckMass>[0]);
export const planckTime = createPlanckTime(factoryScope as Parameters<typeof createPlanckTime>[0]);
export const planckCharge = createPlanckCharge(
  factoryScope as Parameters<typeof createPlanckCharge>[0]
);
export const planckTemperature = createPlanckTemperature(
  factoryScope as Parameters<typeof createPlanckTemperature>[0]
);
export const hartreeEnergy = createHartreeEnergy(
  factoryScope as Parameters<typeof createHartreeEnergy>[0]
);
export const quantumOfCirculation = createQuantumOfCirculation(
  factoryScope as Parameters<typeof createQuantumOfCirculation>[0]
);
export const rydberg = createRydberg(factoryScope as Parameters<typeof createRydberg>[0]);
export const thomsonCrossSection = createThomsonCrossSection(
  factoryScope as Parameters<typeof createThomsonCrossSection>[0]
);
export const weakMixingAngle = createWeakMixingAngle(
  factoryScope as Parameters<typeof createWeakMixingAngle>[0]
);
export const efimovFactor = createEfimovFactor(
  factoryScope as Parameters<typeof createEfimovFactor>[0]
);
export const fermiCoupling = createFermiCoupling(
  factoryScope as Parameters<typeof createFermiCoupling>[0]
);
