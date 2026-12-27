/** Tensor examples share small inputs so results can be compared across operations. */
const storage = {
  bool: ['bool', 2],
  float16: ['float16', 4],
  float32: ['float32', 8],
  single: ['float32', 8],
  float64: ['float64', 16],
  double: ['float64', 16],
  longdouble: ['float64', 16],
  complex64: ['complex64', 16],
  complex128: ['complex128', 32],
  clongdouble: ['complex128', 32],
  int8: ['int8', 2],
  int16: ['int16', 4],
  int32: ['int32', 8],
  int64: ['int64', 16],
  intp: ['int64', 16],
  uint8: ['uint8', 2],
  uint16: ['uint16', 4],
  uint32: ['uint32', 8],
  uint64: ['uint64', 16],
  uintp: ['uint64', 16],
};

const direct = {
  typecast: [
    'Reinterpret four bytes as two 16-bit integers.',
    "typecast(new Uint8Array([1, 0, 2, 0]), 'uint16').size",
    '2',
  ],
  einsumPath: [
    'Plan a matrix product from the operand shapes alone.',
    "einsumPath('ij,jk->ik', [[2, 3], [3, 4]]).steps[0].outputShape.join(' × ')",
    '2 × 4',
  ],
  arrayReduce: [
    'Sum the elements of each row along axis 1.',
    "JSON.stringify(arrayReduce('sum', [[1, 2], [3, 4]], 1).toArray())",
    '[3,7]',
  ],
  allfinite: ['Detect a nonfinite entry.', 'allfinite([1, Infinity, 3])', 'false'],
  anynan: ['Find a missing numerical observation.', 'anynan([1, NaN, 3])', 'true'],
  arrayDepth: ['Count the levels of a rectangular array.', 'arrayDepth([[1, 2], [3, 4]])', '2'],
  canCast: [
    'Check whether a signed byte can be widened to 16 bits.',
    "canCast('int8', 'int16')",
    'true',
  ],
  cast: [
    'Convert four integers to a single-precision tensor.',
    "cast([1, 2, 3, 4], 'float32').nbytes",
    '16',
  ],
  commonType: [
    'Find the working precision of two floating-point inputs.',
    "commonType('float32', 'float64')",
    'float64',
  ],
  eps: ['Check that adding one unit of spacing changes 1.', '1 + eps() > 1', 'true'],
  finfo: [
    'Read the storage width of a single-precision float in bits.',
    "finfo('float32').bits",
    '32',
  ],
  flintmax: [
    'Find the largest consecutive integer representable at single precision.',
    "flintmax('float32')",
    '16777216',
  ],
  idx: ['Give the column axis a name and dimension.', "idx(3, 'column').dim", '3'],
  Index: ['Name an axis with four components.', "new Index(4, { name: 'row' }).name", 'row'],
  idivide: ['Compute the integer quotient of seven and two.', 'idivide(7, 2).toArray()', '3'],
  iinfo: ['Find the smallest 16-bit signed integer.', "iinfo('int16').min", '-32768'],
  intmax: ['Read the largest unsigned byte.', "intmax('uint8')", '255'],
  intmin: ['Read the lower bound of a signed byte.', "intmin('int8')", '-128'],
  promoteTypes: [
    'Promote a short integer and a single-precision float.',
    "promoteTypes('int16', 'float32')",
    'float32',
  ],
  randomTensor: [
    'Allocate a two-by-three sample. The values vary, but the shape fixes the size.',
    'randomTensor([2, 3]).size',
    '6',
  ],
  realmax: [
    'Compare the upper limits of two floating-point formats.',
    "realmax('float32') < realmax('float64')",
    'true',
  ],
  realmin: [
    'Compare the smallest positive normal values of two formats.',
    "realmin('float32') > realmin('float64')",
    'true',
  ],
  resultType: [
    'Find a result type wide enough for both integer inputs.',
    "resultType('int8', 'int16')",
    'int16',
  ],
  tensorSymbol: [
    'Record the shape of a symbolic linear map.',
    "tensorSymbol('A', [2, 3]).dims.join(' × ')",
    '2 × 3',
  ],
  leviCivitaTensor: [
    'Read the sign of the identity permutation in three dimensions.',
    'leviCivitaTensor(3).get(0, 1, 2)',
    '1',
  ],
};

// The first entry describes the indexing or reduction rule illustrated by the
// expression. JSON gives a compact, deterministic representation of nested arrays.
const matrix = {
  isinf: [
    'Locate infinite entries element by element.',
    'isinf(float64([1, Infinity])).toArray()',
    '[false,true]',
  ],
  argpartition: [
    'Locate the original index of the median without a full sort.',
    'argpartition(float64([9, 2, 5]), 1).get(1)',
    '2',
  ],
  argsort: [
    'Obtain indices that sort a vector into ascending order.',
    'argsort(float64([9, 2, 5])).toArray()',
    '[1,2,0]',
  ],
  choose: [
    'Pick the first value from the second array and the second value from the first.',
    'choose(float64([1, 0]), [[3, 4], [5, 6]]).toArray()',
    '[5,4]',
  ],
  hodgeDual: [
    'Map a three-dimensional basis vector to its antisymmetric dual.',
    'hodgeDual(float64([1, 0, 0]), 3).toArray()',
    '[[0,0,0],[0,0,1],[0,-1,0]]',
  ],
  nonzero: [
    'Return row and column indices for the nonzero entries.',
    'nonzero(float64([[0, 2], [3, 0]])).map(v => v.toArray())',
    '[[0,1],[1,0]]',
  ],
  partition: [
    'Read the middle value after partitioning around index 1.',
    'partition(float64([9, 2, 5]), 1).get(1)',
    '5',
  ],
  put: ['Replace the entry at flattened index 1.', 'put(a, 1, 9).toArray()', '[[1,9],[3,4]]'],
  scatter: [
    'Write one column of updates into column zero.',
    'scatter(a, 1, [0], float64([[7], [8]])).toArray()',
    '[[7,2],[8,4]]',
  ],
  searchsorted: [
    'Find where 3 belongs in an ascending sequence.',
    'searchsorted(float64([1, 2, 4]), [3]).toArray()',
    '[2]',
  ],
  slice: [
    'Keep every row and start at column 1.',
    'slice(a, [null, { start: 1 }]).toArray()',
    '[[2],[4]]',
  ],
  tensorSymmetry: [
    'Detect symmetry in a real matrix.',
    'tensorSymmetry(float64([[1, 2], [2, 3]]))',
    '{"kind":"Symmetric","slots":[0,1]}',
  ],
  all: ['Test whether every entry is nonzero.', 'all(a).toArray()', 'true'],
  any: ['Test whether at least one entry is nonzero.', 'any(a).toArray()', 'true'],
  argmax: ['Find the maximum in flattened row-major order.', 'argmax(a).toArray()', '3'],
  argmin: ['Find the minimum in flattened row-major order.', 'argmin(a).toArray()', '0'],
  clip: [
    'Restrict every entry to the closed interval from 2 to 3.',
    'clip(a, 2, 3).toArray()',
    '[[2,2],[3,3]]',
  ],
  compress: [
    'Keep the second row using a Boolean mask.',
    'compress(a, [false, true], 0).toArray()',
    '[[3,4]]',
  ],
  concatenate: [
    'Join two matrices along their column axis.',
    'concatenate([a, a], 1).toArray()',
    '[[1,2,1,2],[3,4,3,4]]',
  ],
  conjugate: [
    'Conjugation leaves real entries unchanged.',
    'conjugate(a).toArray()',
    '[[1,2],[3,4]]',
  ],
  einsum: ['Sum the diagonal with a repeated index.', "einsum('ii->', a).toArray()", '5'],
  flip: ['Reverse the row order along axis 0.', 'flip(a, 0).toArray()', '[[3,4],[1,2]]'],
  gather: ['Select the second column twice.', 'gather(a, 1, [1, 1]).toArray()', '[[2,2],[4,4]]'],
  inner: [
    'Contract the last axis of the first argument with the first axis of the second.',
    'inner(a, a).toArray()',
    '[[7,10],[15,22]]',
  ],
  isfloat: [
    'Check the storage type of a tensor whose values are whole numbers.',
    'isfloat(a)',
    'true',
  ],
  isinteger: ['Whole values can still use floating-point storage.', 'isinteger(a)', 'false'],
  isreal: ['Test a tensor with real entries.', 'isreal(a)', 'true'],
  isscalar: ['A two-by-two matrix has two axes.', 'isscalar(a)', 'false'],
  ndim: ['Count the axes of a matrix.', 'ndim(a)', '2'],
  pad: [
    'Insert one zero column to the left.',
    'pad(a, [[0, 0], [1, 0]]).toArray()',
    '[[0,1,2],[0,3,4]]',
  ],
  ravel: [
    'Read a matrix as a single vector in row-major order.',
    'ravel(a).toArray()',
    '[1,2,3,4]',
  ],
  repeat: [
    'Duplicate each row along axis 0.',
    'repeat(a, 2, 0).toArray()',
    '[[1,2],[1,2],[3,4],[3,4]]',
  ],
  roll: [
    'Shift columns by one place, wrapping the last column around.',
    'roll(a, 1, 1).toArray()',
    '[[2,1],[4,3]]',
  ],
  shape: ['Read the length of each axis.', 'shape(a)', '[2,2]'],
  stack: ['Add an outer axis for two copies of the matrix.', 'stack([a, a]).shape', '[2,2,2]'],
  swapaxes: ['Exchange the row and column axes.', 'swapaxes(a, 0, 1).toArray()', '[[1,3],[2,4]]'],
  take: ['Select the first row and keep the row axis.', 'take(a, [0], 0).toArray()', '[[1,2]]'],
  tensorContract: [
    'Contract axes 0 and 1 to get the trace.',
    'tensorContract(a, [[0, 1]]).toArray()',
    '5',
  ],
  tensorDimensions: ['Read the dimensions of a matrix.', 'tensorDimensions(a)', '[2,2]'],
  tensorKron: [
    'Each axis of a matrix Kronecker product has the product of the input dimensions.',
    'tensorKron(a, a).shape',
    '[4,4]',
  ],
  tensorRank: [
    'Count tensor axes independently of the linear independence of the rows.',
    'tensorRank(a)',
    '2',
  ],
  tensorTranspose: [
    'Transpose a matrix by swapping its two axes.',
    'tensorTranspose(a, [1, 0]).toArray()',
    '[[1,3],[2,4]]',
  ],
};

// A positive diagonal input makes the factors and the spectrum easy to check by hand.
const diagonal = {
  tensorCholesky: [
    'The diagonal of the lower factor contains the positive square roots.',
    'tensorCholesky(a, [0]).L.toArray()',
    '[[2,0],[0,3]]',
  ],
  tensorEig: [
    'Find the real eigenvalues of a diagonal matrix.',
    'tensorEig(a, [0]).eigenvalues.toArray()',
    '[4,9]',
  ],
  tensorEigWasm: [
    'Await the real eigenvalues from the WebAssembly implementation.',
    '(await tensorEigWasm(a, [0])).eigenvalues.toArray()',
    '[4,9]',
  ],
  tensorLU: [
    'Read the upper triangular factor. This input requires no pivot swaps.',
    'tensorLU(a, [0]).U.toArray()',
    '[[4,0],[0,9]]',
  ],
  tensorPinv: [
    'The first diagonal entry of the pseudoinverse is the reciprocal of 4.',
    'tensorPinv(a, [0]).get(0, 0)',
    '0.25',
  ],
  tensorQr: ['Read the dimensions of the triangular factor.', 'tensorQr(a, [0]).R.shape', '[2,2]'],
  tensorSolve: [
    'Solve the equations 4x = 8 and 9y = 27 together.',
    'tensorSolve(a, float64([8, 27])).x.toArray()',
    '[2,3]',
  ],
  tensorSvd: [
    'Read the singular values in descending order.',
    'tensorSvd(a, [0]).S.toArray()',
    '[9,4]',
  ],
  tensorSvdWasm: [
    'Await the singular values in descending order.',
    '(await tensorSvdWasm(a, [0])).S.toArray()',
    '[9,4]',
  ],
};

const symbolic = {
  tensorAdd: ['Build a symbolic sum with two terms.', 'tensorAdd(x, x).terms.length', '2'],
  tensorProduct: [
    'Combine two symbols without allocating their numerical product.',
    'tensorProduct(x, x).factors.length',
    '2',
  ],
  tensorScale: [
    'Track the scalar coefficient separately from the symbolic matrix.',
    'tensorScale(3, x).factor',
    '3',
  ],
  tensorReduce: [
    'Multiplication by one reduces to the original symbol.',
    'tensorReduce(tensorScale(1, x)).kind',
    'symbol',
    'tensorScale',
  ],
  tensorExpand: [
    'Distribute the factor over a sum. The outer operation becomes addition.',
    'tensorExpand(tensorScale(2, tensorAdd(x, x))).kind',
    'add',
    'tensorScale, tensorAdd',
  ],
  evaluateTensorExpr: [
    'Bind X to a numerical matrix and read its bottom-right entry.',
    'evaluateTensorExpr(x, { X: float64([[1, 2], [3, 4]]) }).get(1, 1)',
    '4',
    'float64',
  ],
};

const symmetries = {
  symmetric: 6,
  antisymmetric: 3,
  hermitian: 6,
  antihermitian: 6,
  zeroSymmetric: 0,
};

const rules = {
  symmetrizedIndependentComponents: [
    'Count the independent entries of a symmetric two-by-two matrix.',
    'symmetrizedIndependentComponents([2, 2], symmetry).length',
    '3',
  ],
  symmetrizedDependentComponents: [
    'Both off-diagonal positions share one value.',
    'symmetrizedDependentComponents([0, 1], symmetry).length',
    '2',
  ],
  symmetrizedReplacePart: [
    'Set one entry and read its mirror across the diagonal.',
    'symmetrizedReplacePart(a, { index: [0, 1], value: 3 }, symmetry).get(1, 0)',
    '3',
  ],
  symmetrizedArrayRules: [
    'Count the nonzero independent entries of a diagonal matrix.',
    'symmetrizedArrayRules(a, symmetry).length',
    '2',
  ],
};

/** Build a worked example for a tensor export using its public spelling. */
export function tensorExample(name) {
  if (name === 'contractNetwork') {
    return {
      caption: 'Contract two vectors that share an index. The result is their dot product.',
      input: `import { idx, Tensor } from '@danielsimonjr/mathts-tensor';

const i = idx(2, 'i');
const a = new Tensor([2], new Float64Array([1, 2]), [i]);
const b = new Tensor([2], new Float64Array([3, 4]), [i]);
console.log(contractNetwork([a, b]).result.toArray());`,
      output: '11',
    };
  }
  const factory = name[0].toLowerCase() + name.slice(1);
  if (Object.hasOwn(symmetries, factory)) {
    const args = factory === 'zeroSymmetric' ? '' : '[0, 1]';
    return {
      caption:
        'Count independent component positions in a three-by-three matrix with this symmetry.',
      input: `import { symmetrizedIndependentComponents } from '@danielsimonjr/mathts-tensor';

const symmetry = ${factory === name ? '' : 'new '}${name}(${args});
console.log(symmetrizedIndependentComponents([3, 3], symmetry).length);`,
      output: String(symmetries[factory]),
    };
  }
  if (Object.hasOwn(rules, name)) {
    const [caption, expression, output] = rules[name];
    const matrixNeeded = expression.includes('(a,');
    return {
      caption,
      input: `import { ${matrixNeeded ? 'float64, ' : ''}symmetric } from '@danielsimonjr/mathts-tensor';

const symmetry = symmetric([0, 1]);
${matrixNeeded ? 'const a = float64([[4, 0], [0, 9]]);\n' : ''}console.log(${expression});`,
      output,
    };
  }
  if (Object.hasOwn(symbolic, name)) {
    const [caption, expression, output, imports] = symbolic[name];
    return {
      caption,
      input: `import { tensorSymbol${imports ? ', ' + imports : ''} } from '@danielsimonjr/mathts-tensor';

const x = tensorSymbol('X', [2, 2]);
console.log(${expression});`,
      output,
    };
  }
  if (Object.hasOwn(storage, name)) {
    const [type, bytes] = storage[name];
    return {
      caption: 'Measure the storage in bytes for two entries after conversion.',
      input: `const values = ${name}([0, 1]);\nconsole.log(values.dtype, values.nbytes);`,
      output: `${type} ${bytes}`,
    };
  }
  if (Object.hasOwn(direct, name)) {
    const [caption, expression, output] = direct[name];
    return { caption, input: `console.log(${expression});`, output };
  }
  const isDiagonal = Object.hasOwn(diagonal, name);
  if (Object.hasOwn(matrix, name) || isDiagonal) {
    const [caption, expression, output] = (isDiagonal ? diagonal : matrix)[name];
    const setup = /\ba\b/.test(expression)
      ? `const a = float64(${isDiagonal ? '[[4, 0], [0, 9]]' : '[[1, 2], [3, 4]]'});\n`
      : '';
    return {
      caption,
      input: `import { float64 } from '@danielsimonjr/mathts-tensor';

${setup}console.log(JSON.stringify(${expression}));`,
      output,
    };
  }
}
