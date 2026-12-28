/** Shared allowlist for the conversion bridge. Keep unit spelling and case intact. */
export interface UnitGroup {
  name: string;
  units: Readonly<Record<string, string>>;
}

/** Supported units, grouped by compatible dimensions. */
export const unitGroups: readonly UnitGroup[] = [
  {
    name: 'Information',
    units: {
      bit: 'Bit',
      B: 'Byte',
      kB: 'Kilobyte',
      MB: 'Megabyte',
      GB: 'Gigabyte',
      TB: 'Terabyte',
      PB: 'Petabyte',
      KiB: 'Kibibyte',
      MiB: 'Mebibyte',
      GiB: 'Gibibyte',
      TiB: 'Tebibyte',
      PiB: 'Pebibyte',
    },
  },
  {
    name: 'Length',
    units: {
      m: 'Metre',
      nm: 'Nanometre',
      um: 'Micrometre',
      mm: 'Millimetre',
      cm: 'Centimetre',
      km: 'Kilometre',
      in: 'Inch',
      ft: 'Foot',
      yd: 'Yard',
      mi: 'Mile',
    },
  },
  {
    name: 'Mass',
    units: {
      kg: 'Kilogram',
      g: 'Gram',
      mg: 'Milligram',
      lb: 'Pound',
      oz: 'Ounce',
      tonne: 'Metric tonne',
    },
  },
  {
    name: 'Time',
    units: { s: 'Second', ms: 'Millisecond', min: 'Minute', h: 'Hour', day: 'Day', week: 'Week' },
  },
  { name: 'Temperature', units: { degC: 'Celsius', degF: 'Fahrenheit', K: 'Kelvin' } },
  { name: 'Angle', units: { rad: 'Radian', deg: 'Degree', grad: 'Gradian' } },
  {
    name: 'Speed',
    units: {
      'm/s': 'Metres per second',
      'km/h': 'Kilometres per hour',
      'ft/s': 'Feet per second',
      mph: 'Miles per hour',
    },
  },
  {
    name: 'Acceleration',
    units: {
      'm/s^2': 'Metres per second squared',
      'ft/s^2': 'Feet per second squared',
      'cm/s^2': 'Centimetres per second squared',
      Gal: 'Galileo',
    },
  },
  {
    name: 'Area',
    units: {
      'm^2': 'Square metre',
      'cm^2': 'Square centimetre',
      'km^2': 'Square kilometre',
      'ft^2': 'Square foot',
      acre: 'Acre',
    },
  },
  {
    name: 'Volume',
    units: {
      L: 'Litre',
      mL: 'Millilitre',
      'm^3': 'Cubic metre',
      'cm^3': 'Cubic centimetre',
      gal: 'Gallon',
    },
  },
  {
    name: 'Pressure',
    units: {
      Pa: 'Pascal',
      kPa: 'Kilopascal',
      MPa: 'Megapascal',
      bar: 'Bar',
      atm: 'Atmosphere',
      psi: 'Pounds per square inch',
    },
  },
  {
    name: 'Energy',
    units: {
      J: 'Joule',
      kJ: 'Kilojoule',
      MJ: 'Megajoule',
      Wh: 'Watt-hour',
      kWh: 'Kilowatt-hour',
      cal: 'Calorie',
      kcal: 'Kilocalorie',
      eV: 'Electronvolt',
    },
  },
  { name: 'Power', units: { W: 'Watt', kW: 'Kilowatt', MW: 'Megawatt', hp: 'Horsepower' } },
  { name: 'Force', units: { N: 'Newton', kN: 'Kilonewton', lbf: 'Pound-force' } },
  {
    name: 'Frequency',
    units: { Hz: 'Hertz', kHz: 'Kilohertz', MHz: 'Megahertz', GHz: 'Gigahertz' },
  },
];

/** Match a case-sensitive pair without accepting arbitrary unit expressions over IPC. */
export function validPair(from: string, to: string): boolean {
  return (
    typeof from === 'string' &&
    typeof to === 'string' &&
    unitGroups.some(({ units }) => Object.hasOwn(units, from) && Object.hasOwn(units, to))
  );
}

/** Accept ordinary signed decimals and scientific notation, never JavaScript literals. */
export function conversionValue(text: string): number | undefined {
  const decimal = text.trim();
  if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(decimal)) return;
  const value = Number(decimal);
  if (!Number.isFinite(value)) return;
  if (value === 0 && /[1-9]/.test(decimal.split(/[eE]/)[0])) return;
  return value;
}

/** Each library selection has a runnable, editable workbook expression. */
export interface Entry {
  title: string;
  description: string;
  source: string;
  answer?: string;
}

type Section = { name: string; entries: Entry[] };

/** Use reviewed examples. The workbook catalogue includes non-evaluator exports too. */
function functions(name: string, examples: [string, string, string, string][]): Section {
  return {
    name,
    entries: examples.map(([title, description, source, answer]) => ({
      title,
      description,
      source,
      answer,
    })),
  };
}

const functionGroups = [
  functions('Arithmetic', [
    [
      'abs(x)',
      'Return the absolute value of a real number or the magnitude of a complex number.',
      'abs(-12)',
      '12',
    ],
    ['ceil(x)', 'Round toward positive infinity.', 'ceil(3.2)', '4'],
    ['floor(x)', 'Round toward negative infinity.', 'floor(3.8)', '3'],
    ['round(x)', 'Round to the nearest integer.', 'round(3.6)', '4'],
    [
      'sqrt(x)',
      'Return the square root. For a non-negative input, this is the non-negative number whose square is x.',
      'sqrt(9)',
      '3',
    ],
  ]),
  functions('Trigonometry', [
    [
      'sin(x)',
      'Sine of an angle. Bare numbers are in radians. Add deg for degrees.',
      'sin(pi / 2)',
      '1',
    ],
    ['cos(x)', 'Cosine of an angle. Bare numbers are in radians.', 'cos(0)', '1'],
    ['tan(x)', 'Tangent of an angle. Bare numbers are in radians.', 'tan(0)', '0'],
  ]),
  functions('Statistics', [
    ['mean(A)', 'Arithmetic mean of the values in a list.', 'mean([2, 4, 6])', '4'],
    ['median(A)', 'The middle value after sorting a list.', 'median([4, 1, 3])', '3'],
    ['std(A)', 'Sample standard deviation of a list.', 'std([1, 2, 3])', '1'],
    ['variance(A)', 'Sample variance of a list.', 'variance([1, 2, 3])', '1'],
    ['sum(A)', 'Add the values in a list.', 'sum([1, 2, 3])', '6'],
    ['prod(A)', 'Multiply the values in a list.', 'prod([2, 3, 4])', '24'],
  ]),
  functions('Powers and logs', [
    ['cbrt(x)', 'Real cube root.', 'cbrt(27)', '3'],
    ['nthRoot(x, n)', 'Return the nth root of x.', 'nthRoot(16, 4)', '2'],
    ['exp(x)', 'Raise Euler’s number to a power.', 'exp(0)', '1'],
    ['log(x)', 'Natural logarithm. Supply a second argument for another base.', 'log(1)', '0'],
    ['log10(x)', 'Base-10 logarithm.', 'log10(1000)', '3'],
    ['log2(x)', 'Base-2 logarithm.', 'log2(8)', '3'],
  ]),
  functions('Integers', [
    ['factorial(n)', 'Product of the positive integers through n.', 'factorial(5)', '120'],
    [
      'combinations(n, k)',
      'Count unordered selections of k objects from n.',
      'combinations(5, 2)',
      '10',
    ],
    [
      'permutations(n, k)',
      'Count ordered selections of k objects from n.',
      'permutations(5, 2)',
      '20',
    ],
    ['gcd(x, y)', 'Greatest common divisor.', 'gcd(18, 24)', '6'],
    ['lcm(x, y)', 'Least common multiple.', 'lcm(3, 5)', '15'],
    ['mod(x, y)', 'Remainder after division by y.', 'mod(17, 5)', '2'],
  ]),
  functions('Vectors and matrices', [
    ['det(A)', 'Determinant of a square matrix.', 'det([1, 2; 3, 4])', '-2'],
    ['dot(a, b)', 'Inner product of two vectors.', 'dot([1, 2], [3, 4])', '11'],
    ['norm(a)', 'Euclidean length of a vector.', 'norm([3, 4])', '5'],
    [
      'transpose(A)',
      'Exchange the rows and columns of a matrix.',
      'transpose([1, 2; 3, 4])',
      '[[1, 3], [2, 4]]',
    ],
  ]),
  functions('Complex numbers', [
    [
      'complex(a, b)',
      'Build a complex number with real part a and imaginary part b.',
      'complex(2, 3)',
      '2 + 3i',
    ],
    ['conj(z)', 'Reverse the sign of the imaginary part.', 'conj(2 + 3i)', '2 - 3i'],
    ['re(z)', 'Extract the real part.', 're(2 + 3i)', '2'],
    ['im(z)', 'Extract the imaginary part.', 'im(2 + 3i)', '3'],
  ]),
];

function constants(name: string, values: Record<string, string>): Section {
  return {
    name,
    entries: Object.entries(values).map(([title, description]) => ({
      title,
      description,
      source: title,
    })),
  };
}

/** Static metadata keeps the full evaluator out of the browser. */
export const catalog: Record<'Functions' | 'Constants' | 'Units', Section[]> = {
  Functions: functionGroups,
  Constants: [
    constants('Mathematics', {
      pi: 'Ratio of circumference to diameter (π).',
      e: 'Euler’s number, the base of natural logarithms.',
      i: 'Imaginary unit. Its square is −1.',
      tau: 'One revolution in radians (2π).',
      phi: 'Golden ratio, (1 + √5) / 2.',
      SQRT2: 'Square root of two.',
      LN2: 'Natural logarithm of two.',
    }),
    constants('Physics', {
      gravity: 'Standard acceleration of gravity, 9.80665 m/s².',
      speedOfLight: 'Speed of light in vacuum, 299,792,458 m/s.',
      planckConstant: 'Planck constant, in joule seconds.',
      reducedPlanckConstant: 'Planck constant divided by 2π.',
      gravitationConstant: 'Newtonian constant of gravitation.',
      electricConstant: 'Vacuum permittivity.',
      magneticConstant: 'Vacuum permeability.',
      elementaryCharge: 'Magnitude of the electric charge on a proton.',
      electronMass: 'Rest mass of an electron.',
      protonMass: 'Rest mass of a proton.',
    }),
    constants('Thermodynamics', {
      avogadro: 'Particles per mole.',
      boltzmann: 'Boltzmann constant, in joules per kelvin.',
      gasConstant: 'Molar gas constant.',
    }),
  ],
  Units: unitGroups.map(({ name, units }) => ({
    name,
    entries: Object.entries(units).map(([symbol, label]) => ({
      title: label + ' (' + symbol + ')',
      description:
        name + ' measured in ' + label.toLowerCase() + ' units. Replace 1 with the desired value.',
      source: '1 ' + symbol,
    })),
  })),
};

/** Selected argument offsets are relative to the inserted text. */
export type Insertion = [source: string, start?: number, end?: number];

/** Key labels and the corresponding MathTS syntax. "=" would be a blocked assignment. */
export const keypadRows: [label: string, source: string][][] = [
  [
    ['sin', 'sin(pi / 2)'],
    ['cos', 'cos(0)'],
    ['tan', 'tan(0)'],
    ['log', 'log10(100)'],
    ['ln', 'log(2)'],
    ['sqrt', 'sqrt(9)'],
    ['x²', '^2'],
    ['x³', '^3'],
    ['xʸ', '^'],
    ['(', '('],
    [')', ')'],
  ],
  [
    ['abs', 'abs(-12)'],
    ['ceil', 'ceil(3.2)'],
    ['floor', 'floor(3.8)'],
    ['round', 'round(3.6)'],
    ['exp', 'exp(1)'],
    ['π', 'pi'],
    ['e', 'e'],
    ['deg', ' deg'],
    ['rad', ' rad'],
    ['7', '7'],
    ['8', '8'],
    ['9', '9'],
  ],
  [
    ['n!', 'factorial(5)'],
    ['C(n,k)', 'combinations(5, 2)'],
    ['P(n,k)', 'permutations(5, 2)'],
    ['|x|', 'abs(-12)'],
    ['%', '%'],
    ['÷', ' / '],
    ['×', ' * '],
    ['−', ' - '],
    ['+', ' + '],
    ['4', '4'],
    ['5', '5'],
    ['6', '6'],
  ],
  [
    ['!', '!'],
    ['==', ' == '],
    ['≠', ' != '],
    ['<', ' < '],
    ['≤', ' <= '],
    ['>', ' > '],
    ['≥', ' >= '],
    [',', ', '],
    ['.', '.'],
    ['1', '1'],
    ['2', '2'],
    ['3', '3'],
    ['0', '0'],
  ],
];

/** Place the caret on the first argument without splitting vector or matrix literals. */
export function insertion(source: string, degrees: boolean): Insertion {
  const open = source.indexOf('(');
  if (open <= 0) return source.startsWith('1 ') ? [source, 0, 1] : [source];
  const name = source.slice(0, open);
  if (degrees && ['sin', 'cos', 'tan'].includes(name))
    return [name + '(30 deg)', open + 1, open + 3];
  const arg = source.slice(open + 1, -1);
  const length = arg.startsWith('[') ? arg.indexOf(']') + 1 : arg.split(',')[0].length;
  return [source, open + 1, open + 1 + length];
}
