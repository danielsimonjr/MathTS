/** Collection-contract fixtures for degree-based, pi-scaled, and variant trig functions (#1606). */
const anglesDeg = [
  [0, 30],
  [45, 60],
];
const nonzeroAnglesDeg = [
  [30, 45],
  [60, 90],
];
const unitInterval = [
  [0, 0.5],
  [-0.5, 1],
];
const absAtLeastOne = [
  [1, 2],
  [-2, 4],
];
const realVals = [
  [0, 0.5],
  [1, 2],
];
const atan2Y = [
  [0, 1],
  [2, 3],
];
const atan2X = [
  [1, 2],
  [3, 4],
];
const piScaled = [
  [0, 0.25],
  [0.5, 1],
];
const unitPositive = [
  [0, 0.25],
  [0.5, 1],
];

export default {
  sind: [[anglesDeg]],
  cosd: [[anglesDeg]],
  tand: [[anglesDeg]],
  cotd: [[nonzeroAnglesDeg]],
  secd: [[anglesDeg]],
  cscd: [[nonzeroAnglesDeg]],
  asind: [[unitInterval]],
  acosd: [[unitInterval]],
  atand: [[realVals]],
  acotd: [[realVals]],
  asecd: [[absAtLeastOne]],
  acscd: [[absAtLeastOne]],
  atan2d: [[atan2Y, atan2X]],
  sinpi: [[piScaled]],
  cospi: [[piScaled]],
  toRadians: [[anglesDeg]],
  toDegrees: [[realVals]],
  gudermannian: [[realVals]],
  inverseGudermannian: [[unitInterval]],
  haversineFn: [[realVals]],
  inverseHaversine: [[unitPositive]],
  sincUnnormalized: [[realVals]],
};

export const PER_OPERAND = ['atan2d'];
