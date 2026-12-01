// Compare mathematically valid calls on additional exports without editing the shared fixture table.
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

const math = await import(pathToFileURL(path.resolve(process.argv[2], 'functions/dist/index.js')));
const sample = [1, 2, 4, 3, 5, 9, 8, 6, 7, 10];
const counts = [
  [12, 8],
  [10, 10],
];
const pair = [
  [1, 2, 5],
  [2, 4, 8],
];
const groups = [
  [1, 3, 5, 7],
  [2, 4, 6, 9],
  [3, 6, 7, 8],
];
const cases = {
  andersonDarlingTest: [sample],
  shapiroWilkTest: [sample],
  chiSquareTest: counts,
  mahalanobis: [
    [1, 2],
    [3, 4],
    [
      [1, 0],
      [0, 1],
    ],
  ],
  moodMedianTest: [groups],
  hotellingT2: [
    [
      [1, 2],
      [3, 4],
      [5, 3],
      [4, 2],
    ],
    [0, 0],
  ],
  multipleComparison: [[0.01, 0.05, 0.2]],
  proportionZTest: [
    [6, 14],
    [10, 20],
  ],
  gTest: counts,
  powerDivergence: counts,
  runsTest: [sample],
  gstd: [sample],
  gzscore: [sample],
  pmean: [sample, 2],
  theilSen: [sample, sample],
  siegelSlopes: [sample, sample],
  partialCorrelation: [sample, [2, 2, 4, 5, 3, 6, 6, 7, 8, 9], [2, 1, 2, 1, 2, 1, 2, 1, 2, 1]],
  energyDistance: pair,
  wassersteinDistance: pair,
  cohensD: pair,
  hedgesG: pair,
  rankBiserial: pair,
  weightedMean: pair,
  weightedQuantile: [...pair, 0.5],
  signTest: [sample],
  ecdf: [sample],
  orient2D: [
    [0, 0],
    [2, 0],
    [0, 2],
  ],
  orient3D: [
    [0, 0, 0],
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ],
  inCircle: [
    [0, 0],
    [2, 0],
    [0, 2],
    [0.5, 0.5],
  ],
  barycentricCoordinates: [
    [0.5, 0.5],
    [0, 0],
    [2, 0],
    [0, 2],
  ],
  pointInTriangle: [
    [0.5, 0.5],
    [0, 0],
    [2, 0],
    [0, 2],
  ],
  polygonIsConvex: [
    [
      [0, 0],
      [2, 0],
      [1, 0.5],
      [2, 2],
      [0, 2],
    ],
  ],
};

function observed(name, value) {
  if (name === 'ecdf')
    return { x: value.x, y: value.y, cdf: [0, 3.5, 10, 11].map((t) => value.evaluate(t)) };
  if (typeof value?.toArray === 'function') return value.toArray();
  return value;
}
function encode(value) {
  return JSON.stringify(value, (_, v) =>
    typeof v === 'number' && !Number.isFinite(v) ? String(v) : v
  );
}
async function classify(name, expected, invoke) {
  try {
    const result = await invoke();
    const actual = observed(name, result);
    if (!isDeepStrictEqual(expected, actual)) return 'different ' + encode(actual);
    return typeof result?.toArray === 'function' ? 'match (matrix result)' : 'match';
  } catch (error) {
    return 'throws ' + error.message;
  }
}
console.log('export\tarray reference\tdirect\texpression');
for (const [name, args] of Object.entries(cases)) {
  const expected = observed(name, await math[name](...structuredClone(args)));
  const box = () => structuredClone(args).map((x) => (Array.isArray(x) ? math.matrix(x) : x));
  const names = args.map((_, i) => 'arg' + i);
  const direct = await classify(name, expected, () => math[name](...box()));
  const expr = await classify(name, expected, () =>
    math.evaluate(
      name + '(' + names.join(',') + ')',
      Object.fromEntries(box().map((v, i) => [names[i], v]))
    )
  );
  console.log([name, encode(expected), direct, expr].join('\t'));
}
