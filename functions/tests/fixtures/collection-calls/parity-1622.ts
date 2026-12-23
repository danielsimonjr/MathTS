/**
 * Collection-contract fixtures for the steps, pulses and impulses, and for the inverse continuous
 * wavelet transform (#1622).
 */
const table = [
  [0, 0.25],
  [-0.75, 2],
];

export default {
  dirac: [[table], [1, table]],
  diracComb: [[table]],
  diracDelta: [[table]],
  heavisideLambda: [[table]],
  heavisidePi: [[table]],
  heavisideTheta: [[table]],
  icwt: [[table, [1, 2]]],
  ramp: [[table]],
  rectangularPulse: [[table], [-1, 1, table]],
  triangularPulse: [[table], [-1, 1, table], [-1, 0, 2, table]],
  unitBox: [[table]],
  unitStep: [[table]],
  unitTriangle: [[table]],
};
