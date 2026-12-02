const values = [
  [0, 1],
  [2, 3],
];
export const DIMENSION_REDUCTIONS = ['mean', 'median', 'std', 'variance'];
const fixtures: Record<string, unknown[][]> = {};
for (const name of DIMENSION_REDUCTIONS) {
  fixtures[name] = [
    [values, 0],
    [values, 1],
  ];
  if (name === 'std' || name === 'variance') fixtures[name]!.push([values, 0, 'uncorrected']);
}
export default fixtures;
