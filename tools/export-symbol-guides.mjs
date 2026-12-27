import { scalarExamples } from './export-scalar-examples.mjs';
import { tensorExample } from './export-tensor-guides.mjs';
import { classExamples } from './export-class-examples.mjs';

/** Usage notes that cannot be inferred from a TypeScript declaration. Each example
 * runs after the page's named import. Outputs are included only for fixed results. */
const example = (caption, input, output) => ({ caption, input, output });

const parallel = {
  ComputePool: {
    usage: 'new ComputePool(config?)',
    details: [
      'Create a pool to control worker limits and thresholds independently. The shared computePool uses its own configuration.',
      'Operations return a ParallelResult. Read result for the computed value and parallelized to see where it ran. Small workloads can finish on the calling thread.',
      'The first parallel request starts workers. After terminate(), call initialize() before using the pool again.',
    ],
    examples: [
      example(
        'Sum three values with the shared pool.',
        `const data = new Float64Array([2, 3, 5]);
const { result } = await computePool.sum(data);
console.log(result);`,
        '10'
      ),
      example(
        'Force worker execution on a private pool and release it even if the call fails.',
        `const pool = new ComputePool({ maxWorkers: 2 });
try {
  const data = new Float64Array(65_536).fill(1);
  const { result, parallelized } = await pool.sum(data, { forceParallel: true });
  console.log(result, parallelized);
} finally {
  await pool.terminate();
}`,
        '65536 true'
      ),
    ],
    see: ['DEFAULT_POOL_CONFIG', 'DEFAULT_THRESHOLD_BY_OP', 'MathWorkerPool', 'WorkerPool'],
  },
  MathWorkerPool: {
    usage: 'new MathWorkerPool(config?)',
    details: [
      'The package locates the worker script and registers its numeric kernels automatically. The shared mathWorkerPool is independent of the pool inside computePool.',
      'Use exec to invoke a registered method by name. Set taskTimeout in the third argument to bound the wait in milliseconds.',
    ],
    examples: [
      example(
        'Sum two elements starting at index 1. The final argument of sumChunk is a length.',
        `const pool = new MathWorkerPool({ maxWorkers: 1 });
try {
  const data = new Float64Array([2, 3, 5, 7]);
  const total = await pool.exec('sumChunk', [data.buffer, 1, 2]);
  console.log(total);
} finally {
  await pool.terminate();
}`,
        '8'
      ),
      example(
        'Read the current worker count without starting a new pool.',
        'console.log(mathWorkerPool.stats().totalWorkers);'
      ),
    ],
    see: [
      'initializePool',
      'terminatePool',
      'getPoolStats',
      'DEFAULT_WORKER_CONFIG',
      'ComputePool',
    ],
  },
  WorkerPool: {
    usage: 'new WorkerPool(workerScript, maxWorkers?, options?)',
    details: [
      'Supply a worker script for your own message protocol. In Node.js, pass a path or a file URL string. For the built-in numerical kernels use ComputePool or MathWorkerPool.',
      'The worker receives a task with an id and data. Echo the id in the reply so the pool can resolve the correct promise. To reject a task, reply with type "error" and an error message.',
      'The timeout in execute(data, transferables, timeoutMs) includes time in the queue. A timed-out active worker is replaced. Calling terminate() rejects outstanding tasks.',
    ],
    examples: [
      example(
        'Save the worker as double.mjs in a Node.js project.',
        `import { parentPort } from 'node:worker_threads';

parentPort.on('message', ({ id, data }) => {
  parentPort.postMessage({ id, type: 'result', data: data * 2 });
});`
      ),
      example(
        'In a second module next to double.mjs, submit a task with a five-second deadline.',
        `const script = new URL('./double.mjs', import.meta.url).href;
const pool = new WorkerPool(script, 1);
try {
  console.log(await pool.execute(21, [], 5000));
} finally {
  await pool.terminate();
}`,
        '42'
      ),
    ],
    see: ['ComputePool', 'MathWorkerPool'],
  },
  ThresholdDispatcher: {
    details: [
      'The shared thresholdDispatcher uses the default compute pool. An uninitialized or disabled pool selects sequential execution regardless of input size.',
      'A category cutoff applies to a group of operations. ComputePool also consults individual operation thresholds.',
    ],
    examples: [
      example(
        'Set a sorting threshold without changing the shared dispatcher.',
        `const local = new ThresholdDispatcher({ sort: 2000 });
console.log(local.getThreshold('sort'));`,
        '2000'
      ),
      example(
        'Inspect the reason for the current recommendation.',
        "console.log(thresholdDispatcher.dispatch(500, 'sort').reason);"
      ),
    ],
    see: ['DEFAULT_THRESHOLDS', 'shouldParallelize', 'ComputePool'],
  },
  DEFAULT_POOL_CONFIG: {
    examples: [
      example(
        'Override the worker limit in a local copy of the defaults.',
        'const config = { ...DEFAULT_POOL_CONFIG, maxWorkers: 2 };\nconsole.log(config.chunkSize);',
        '10000'
      ),
    ],
    see: ['ComputePool', 'DEFAULT_THRESHOLD_BY_OP'],
  },
  DEFAULT_WORKER_CONFIG: {
    examples: [
      example(
        'Convert the default task deadline from milliseconds to seconds.',
        'console.log(DEFAULT_WORKER_CONFIG.taskTimeout / 1000);',
        '300'
      ),
    ],
    see: ['MathWorkerPool', 'initializePool'],
  },
  DEFAULT_THRESHOLD_BY_OP: {
    details: [
      'A numeric entry is a cutoff. The value "never" keeps the operation sequential unless a call forces parallel execution.',
    ],
    examples: [
      example(
        'Check the default dispatch policy for sine.',
        'console.log(DEFAULT_THRESHOLD_BY_OP.sin);',
        'never'
      ),
    ],
    see: ['ComputePool', 'DEFAULT_THRESHOLDS'],
  },
  DEFAULT_THRESHOLDS: {
    examples: [
      example(
        'Read the default reduction cutoff in elements.',
        'console.log(DEFAULT_THRESHOLDS.reduce);',
        '100000'
      ),
    ],
    see: ['ThresholdDispatcher', 'DEFAULT_THRESHOLD_BY_OP'],
  },
  shouldParallelize: {
    examples: [
      example(
        'A hundred elements fall below the default sorting threshold.',
        "console.log(shouldParallelize(100, 'sort'));",
        'false'
      ),
    ],
    see: ['ThresholdDispatcher', 'shouldChunkParallelize'],
  },
  shouldChunkParallelize: {
    details: [
      'This predicate compares the element count with a cutoff. It does not inspect the worker pool.',
    ],
    examples: [
      example(
        'The cutoff is inclusive.',
        'console.log(shouldChunkParallelize(127, 128), shouldChunkParallelize(128, 128));',
        'false true'
      ),
    ],
    see: ['shouldParallelize', 'calculateOptimalChunks'],
  },
  MIN_WORKER_CHUNK: {
    examples: [
      example(
        'Compute the bytes occupied by one minimum chunk of 64-bit values.',
        'console.log(MIN_WORKER_CHUNK * Float64Array.BYTES_PER_ELEMENT);',
        '524288'
      ),
    ],
    see: ['MathWorkerPool'],
  },
  Transfer: {
    examples: [
      example(
        'Mark the typed array’s backing buffer for transfer with its message.',
        `const data = new Float64Array([3, 5]);
const task = new Transfer(data, [data.buffer]);
console.log(task.transfer[0] === data.buffer);`,
        'true'
      ),
    ],
    see: ['transferFloat64', 'transferTypedArray', 'transferArrayBuffer'],
  },
};

const shifts = {
  leftShift: ['<<', '12, -16'],
  rightArithShift: ['>>', '3, -4'],
  rightLogShift: ['>>>', '3, 2147483644'],
};
const bitwise = {
  bitAnd: ['&', '2, 4'],
  bitOr: ['|', '7, 13'],
  bitXor: ['^', '5, 9'],
  bitNot: ['~', '-7, -6'],
};

function parallelGuide(name, specifier) {
  if (name === 'initializePool' || name === 'terminatePool') {
    const other = name === 'initializePool' ? 'terminatePool' : 'initializePool';
    return {
      details: [
        'These lifecycle helpers manage the shared mathWorkerPool. Pools created directly remain under the caller’s control.',
      ],
      examples: [
        example(
          'Start a shared pool, submit a reduction and shut the workers down.',
          `import { ${other} } from '${specifier}';

const pool = await initializePool({ maxWorkers: 1 });
try {
  const data = new Float64Array([5, 7]);
  console.log(await pool.exec('sumChunk', [data.buffer, 0, 2]));
} finally {
  await terminatePool();
}`,
          '12'
        ),
      ],
      see: [other, 'MathWorkerPool', 'getPoolStats'],
    };
  }
  const shift = Object.hasOwn(shifts, name);
  if (shift || Object.hasOwn(bitwise, name)) {
    const [op, output] = (shift ? shifts : bitwise)[name];
    const args = shift
      ? 'new Int32Array([6, -8]), 1'
      : 'new Int32Array([6, 5])' + (name === 'bitNot' ? '' : ', new Int32Array([3, 12])');
    return {
      details: [
        'The operation returns a fresh Int32Array and runs in the calling thread.',
        ...(shift
          ? [
              'A scalar shift count applies to every element. Only the low five bits of each count are used.',
            ]
          : name === 'bitNot'
            ? []
            : ['The two input arrays must have equal lengths.']),
      ],
      examples: [
        example(
          `Apply the JavaScript ${op} operator element by element.`,
          `const result = ${name}(${args});\nconsole.log(result.join(', '));`,
          output
        ),
      ],
      see: Object.keys(shift ? shifts : bitwise).filter((n) => n !== name),
    };
  }
  return parallel[name];
}

const guides = {
  ...scalarExamples,
  'matrix/BatchExecutor': example(
    'In a WebGPU environment, queue a one-row addition and explicitly submit it.',
    `import { GPUContext, ShaderManager, BufferPool } from '@danielsimonjr/mathts-gpu';
import { BUILTIN_SHADERS } from '@danielsimonjr/mathts-matrix';

const context = new GPUContext();
const buffers = new BufferPool(context);
try {
  if (await context.initialize()) {
    const shaders = new ShaderManager(context);
    shaders.registerShader('matrixAdd', BUILTIN_SHADERS.matrixAdd);
    const batch = new BatchExecutor(context, shaders, buffers, { autoFlush: false });
    const a = buffers.acquireStorageBuffer(8);
    const b = buffers.acquireStorageBuffer(8);
    const sum = buffers.acquireStorageBuffer(8);
    context.writeBuffer(a, new Float32Array([1, 2]));
    context.writeBuffer(b, new Float32Array([3, 4]));
    batch.add(a, b, sum, { rows: 1, cols: 2 });
    const report = await batch.flush();
    if (!report.success) throw new Error(report.error);
    console.log(new Float32Array(await context.readBuffer(sum, 0, 8)));
  }
} finally {
  buffers.destroy();
  context.destroy();
}`
  ),
  'matrix/SyncManager': example(
    'Round-trip two single-precision values through a GPU storage buffer on a WebGPU device.',
    `import { GPUContext, BufferPool } from '@danielsimonjr/mathts-gpu';

const context = new GPUContext();
const buffers = new BufferPool(context);
const sync = new SyncManager(context, buffers);
try {
  if (await context.initialize()) {
    const values = new Float32Array([2, 5]);
    const buffer = buffers.acquireStorageBuffer(values.byteLength);
    const report = await sync.upload(values, buffer);
    if (!report.success) throw new Error(report.error);
    console.log(await sync.download(buffer, { size: values.byteLength }));
  }
} finally {
  sync.destroy();
  buffers.destroy();
  context.destroy();
}`
  ),
  'algebra/CyclotomicNumber': example(
    'Square a primitive fourth root of unity and compare it to the exact integer −1.',
    'const i = CyclotomicNumber.root(4);\nconsole.log(i.mul(i).equals(-1n));',
    'true'
  ),
  'knots/primeKnotNames': example(
    'Select the prime knots with five crossings by their table labels.',
    "console.log(primeKnotNames.filter(name => name.startsWith('5_')).join(', '));",
    '5_1, 5_2'
  ),
  'matrix/SparseMatrix': example(
    'Count the stored entries of a four-by-four identity matrix.',
    'console.log(SparseMatrix.identity(4).nnz);',
    '4'
  ),
  'matrix/CooMatrix': example(
    'Store a single value at row 1, column 0 using coordinate lists.',
    'const a = new CooMatrix(2, 2, [1], [0], [7]);\nconsole.log(a.get(1, 0));',
    '7'
  ),
  'matrix/CsrMatrix': example(
    'Multiply a diagonal matrix by a dense vector using compressed rows.',
    "const a = CsrMatrix.fromArray([[1, 0], [0, 3]]);\nconsole.log(a.matvec([3, 4]).join(', '));",
    '3, 12'
  ),
  'matrix/CscMatrix': example(
    'Read the offsets delimiting the two compressed columns.',
    "const a = CscMatrix.fromArray([[1, 0], [2, 3]]);\nconsole.log(a.indptr.join(', '));",
    '0, 2, 3'
  ),
  'matrix/DiaMatrix': example(
    'Locate the populated diagonal. Offset zero denotes the main diagonal.',
    'const a = DiaMatrix.fromArray([[1, 0], [0, 3]]);\nconsole.log(a.offsets[0]);',
    '0'
  ),
  'matrix/DokMatrix': example(
    'Insert a single entry and test for its presence.',
    'const a = new DokMatrix(2, 2);\na.set(1, 0, 7);\nconsole.log(a.has(1, 0));',
    'true'
  ),
  'matrix/BsrMatrix': example(
    'Pack a two-by-two diagonal matrix into one dense block.',
    'const a = BsrMatrix.fromArray([[1, 0], [0, 3]], [2, 2]);\nconsole.log(a.numBlocks);',
    '1'
  ),
  'matrix/LilMatrix': example(
    'Insert two entries out of order and read the sorted column indices.',
    "const a = new LilMatrix(2, 3);\na.set(0, 2, 3);\na.set(0, 1, 7);\nconsole.log(a.rowCols[0].join(', '));",
    '1, 2'
  ),
  'matrix/LaplacianNd': example(
    'Read the second-difference stencil at the middle of a three-point grid.',
    "console.log(new LaplacianNd([3]).toarray()[1].join(', '));",
    '1, -2, 1'
  ),
  'matrix/LinearOperator': example(
    'Represent a diagonal map without allocating its coefficient matrix.',
    `const op = new LinearOperator({
  shape: [2, 2],
  matvec: ([x, y]) => [2 * x, 3 * y],
});
console.log(op.matvec([4, 5]).join(', '));`,
    '8, 15'
  ),
  'matrix/MatrixDecomposition': example(
    'Solve two systems that share the same coefficient matrix.',
    `const factors = new MatrixDecomposition([[1, 0], [0, 3]]);
console.log(factors.solve([1, 6]).join(', '));
console.log(factors.solve([2, 9]).join(', '));`,
    '1, 2\n2, 3'
  ),
  'matrix/matrixPinv': example(
    'Invert the nonzero entry of a singular diagonal matrix.',
    'const a = matrixPinv([[4, 0], [0, 0]]);\nconsole.log(a.get(0, 0), a.get(1, 1));',
    '0.25 0'
  ),
  'matrix/SuperLU': example(
    'Solve a system using identity factors and no row or column swaps.',
    `import { SparseMatrix } from '@danielsimonjr/mathts-matrix';

const eye = SparseMatrix.identity(2);
const factors = new SuperLU(eye, eye, [0, 1], [0, 1]);
console.log(factors.solve([3, 5]).join(', '));`,
    '3, 5'
  ),
  'matrix/Matrix': example(
    'Recognize dense and sparse implementations through the abstract base class.',
    `import { DenseMatrix, SparseMatrix } from '@danielsimonjr/mathts-matrix';

const inputs = [DenseMatrix.identity(2), SparseMatrix.identity(2)];
console.log(inputs.every(a => a instanceof Matrix));`,
    'true'
  ),
  'matrix/LinAlgError': example(
    'Reject a singular diagonal system before attempting division.',
    `function solveDiagonal(d = 1, b = 0) {
  if (d === 0) throw new LinAlgError('Zero diagonal entry');
  return b / d;
}
try {
  solveDiagonal(0, 2);
} catch (error) {
  if (!(error instanceof LinAlgError)) throw error;
  console.log(error.message);
}`,
    'Zero diagonal entry'
  ),
  'matrix/transposeNestedArray': example(
    'Turn one row into a column.',
    'console.log(JSON.stringify(transposeNestedArray([[1, 2, 3]])));',
    '[[1],[2],[3]]'
  ),
  'matrix/transpose': example(
    'Transpose one row into a column.',
    `import { DenseMatrix } from '@danielsimonjr/mathts-matrix';

const column = transpose(new DenseMatrix([[1, 2, 3]]));
if (column instanceof DenseMatrix) console.log(column.rows, column.cols);`,
    '3 1'
  ),
  'matrix/random': example(
    'Generate six random entries. The dimensions are fixed across calls.',
    `import { DenseMatrix } from '@danielsimonjr/mathts-matrix';

const sample = random(2, 3);
if (sample instanceof DenseMatrix) console.log(sample.rows, sample.cols);`,
    '2 3'
  ),
  'matrix/parallelMatrixOperations': example(
    'Build an identity matrix through the parallel interface and read a diagonal entry.',
    `import { DenseMatrix } from '@danielsimonjr/mathts-matrix';

const eye = await parallelMatrixOperations.identity(3);
if (eye instanceof DenseMatrix) console.log(eye.get(2, 2));`,
    '1'
  ),
  'matrix/DEFAULT_BACKEND_HINTS': example(
    'Read the default WebAssembly threshold before overriding a local configuration.',
    'console.log(DEFAULT_BACKEND_HINTS.wasmThreshold);',
    '1000'
  ),
  'matrix/DEFAULT_EXTENDED_HINTS': example(
    'Look up the operation-specific WebAssembly threshold for multiplication.',
    'console.log(DEFAULT_EXTENDED_HINTS.operationThresholds.multiply?.wasm);',
    '13824'
  ),
  'matrix/DENSE_MATRIX_MAX_ELEMENTS': example(
    'Check whether a square matrix with 20,000 rows exceeds the dense allocation limit.',
    'console.log(20_000 ** 2 > DENSE_MATRIX_MAX_ELEMENTS);',
    'true'
  ),
  'matrix/DEFAULT_SOLVER_MAX_ELEMENTS': example(
    'Find the side length of a square system at the default element limit.',
    'console.log(Math.floor(Math.sqrt(DEFAULT_SOLVER_MAX_ELEMENTS)));',
    '4096'
  ),
  'matrix/BUILTIN_SHADERS': example(
    'Select the bundled transpose shader for registration under a local name.',
    `import { GPUContext, ShaderManager } from '@danielsimonjr/mathts-gpu';

const shaders = new ShaderManager(new GPUContext());
shaders.registerShader('swapAxes', BUILTIN_SHADERS.transpose);
console.log(shaders.hasRegisteredShader('swapAxes'));`,
    'true'
  ),
  'matrix/GPUBackend': example(
    'Ask whether this machine can dispatch a 512-by-512 matrix to the GPU.',
    `const gpu = new GPUBackend();
try {
  const ready = await gpu.initialize();
  console.log(ready && gpu.shouldUseGPU(512, 512));
} finally {
  gpu.destroy();
}`
  ),
  'gpu/GPU_MIN_ELEMENTS': example(
    'Compare the default workload cutoff to the number of entries in a square image.',
    'console.log(256 * 256 >= GPU_MIN_ELEMENTS);',
    'true'
  ),
  'gpu/GPUContext': example(
    'Select a fallback when the current environment cannot initialize WebGPU.',
    `const context = new GPUContext();
try {
  console.log((await context.initialize()) ? 'WebGPU ready' : 'Use CPU');
} finally {
  context.destroy();
}`
  ),
  'gpu/ShaderManager': example(
    'Register a compute shader before compiling it on a device.',
    `import { GPUContext } from '@danielsimonjr/mathts-gpu';

const shaders = new ShaderManager(new GPUContext());
shaders.registerShader('empty', '@compute @workgroup_size(1) fn main() {}');
console.log(shaders.hasRegisteredShader('empty'));`,
    'true'
  ),
  'gpu/BufferPool': example(
    'Reserve space for 256 single-precision entries and return the buffer to the pool on a WebGPU device.',
    `import { GPUContext } from '@danielsimonjr/mathts-gpu';

const context = new GPUContext();
const pool = new BufferPool(context);
try {
  if (await context.initialize()) {
    const buffer = pool.acquireStorageBuffer(256 * Float32Array.BYTES_PER_ELEMENT);
    pool.release(buffer);
    console.log(pool.getStats().totalBuffers);
  }
} finally {
  pool.destroy();
  context.destroy();
}`
  ),
  'matrix/BackendManager': example(
    'Check which backend would handle a 100-by-100 matrix on this device.',
    'console.log(backendManager.getActiveBackend(100 * 100));'
  ),
  'matrix/BackendRegistry': example(
    'Register the JavaScript backend in an independent registry.',
    `import { jsBackend } from '@danielsimonjr/mathts-matrix';

const registry = new BackendRegistry();
registry.register(jsBackend);
console.log(registry.has(jsBackend.type));`,
    'true'
  ),
  'matrix/JSBackend': example(
    'Scale a matrix and retrieve its bottom-right entry.',
    `import { DenseMatrix } from '@danielsimonjr/mathts-matrix';

const a = new DenseMatrix([[1, 2], [3, 4]]);
console.log(jsBackend.scale(a, 2).get(1, 1));`,
    '8'
  ),
  'matrix/ParallelBackend': example(
    'Sum all entries. This small matrix can use the sequential path.',
    `import { DenseMatrix } from '@danielsimonjr/mathts-matrix';

const a = new DenseMatrix([[1, 2], [3, 4]]);
console.log(await parallelBackend.sum(a));`,
    '10'
  ),
  'matrix/GPUMatrixBackend': example(
    'Set the element cutoff for a private backend without changing the shared one.',
    'const local = new GPUMatrixBackend({ minElements: 1000 });\nconsole.log(local.getConfig().minElements);',
    '1000'
  ),
  'matrix/WASMBackend': example(
    'Use the shared backend for a reduction. Small inputs can run in JavaScript.',
    `import { DenseMatrix } from '@danielsimonjr/mathts-matrix';

const row = new DenseMatrix([[1, 4, 9]]);
console.log(wasmBackend.sum(row));`,
    '14'
  ),
  'core/BigNumber': example(
    'Add decimal strings without first rounding them to binary floating point.',
    "console.log(new BigNumber('0.1').add('0.2').toString());",
    '0.3'
  ),
  'core/Complex': example(
    'Find the magnitude of 3 + 4i.',
    'console.log(new Complex(3, 4).abs());',
    '5'
  ),
  'core/Fraction': example(
    'Add two rational numbers and keep the reduced fraction.',
    'const total = new Fraction(1, 3).add(new Fraction(1, 6));\nconsole.log(total.toFraction());',
    '1/2'
  ),
  'core/Unit': example(
    'Express a length in metres.',
    "console.log(Unit.parse('2 km').toNumeric('m'));",
    '2000'
  ),
  'matrix/DenseMatrix': example(
    'Read the first element of the second row using zero-based indices.',
    'const a = new DenseMatrix([[1, 2], [3, 4]]);\nconsole.log(a.get(1, 0));',
    '3'
  ),
  'tensor/Tensor': example(
    'Interpret four values as a two-by-two tensor and access one entry.',
    'const t = new Tensor([2, 2], new Float64Array([1, 2, 3, 4]));\nconsole.log(t.get(1, 0));',
    '3'
  ),
  'core/PI': example(
    'Find the area of a disk of radius three.',
    'console.log(PI * 3 ** 2);',
    '28.274333882308138'
  ),
  'core/BIGNUMBER_PI': example(
    'Round a full turn in radians to five decimal places.',
    'console.log(BIGNUMBER_PI.mul(2).toFixed(5));',
    '6.28319'
  ),
  'core/I': example('Square the imaginary unit.', 'console.log(I.mul(I).toString());', '-1'),
  'core/ALL_UNITS': example(
    'Look up the length exponent of the metre.',
    'console.log(ALL_UNITS.m.dimensions.length);',
    '1'
  ),
  'functions/speedOfLight': example(
    'Convert the speed of light to kilometres per second.',
    "console.log(speedOfLight.toNumeric('km/s'));",
    '299792.458'
  ),
};

// Compatibility help also contains expression-language syntax and examples that
// depend on earlier assignments. Accept only a direct call with JSON literals.
// Never evaluate help text when building the site.
function helpCall(entry) {
  if (!entry?.detail?.examples || entry.name === 'simplifyConstant') return;
  const prefix = entry.name + '(';
  for (const text of entry.detail.examples) {
    if (!text.startsWith(prefix) || !text.endsWith(')')) continue;
    try {
      const args = JSON.parse('[' + text.slice(prefix.length, -1) + ']');
      if (args.length) return prefix + args.map((value) => JSON.stringify(value)).join(', ') + ')';
    } catch {
      // Expressions such as 2i and [1,2;3,4] require the expression parser.
    }
  }
}

/** Supplement declarations with tested examples and links local to this package. */
export function symbolGuide(pkg, entry, links, declaration) {
  const {
    key,
    surface: { specifier },
  } = pkg;
  const { name, detail } = entry;
  if (key === 'parallel') return parallelGuide(name, specifier) ?? {};
  const item =
    classExamples[key + '/' + name] ??
    guides[key + '/' + name] ??
    (key === 'tensor' ? tensorExample(name) : undefined);
  if (key === 'matrix' && name === 'BatchExecutor') {
    return {
      details: [
        'Register the shader for each operation before submitting work. With autoFlush disabled, operations remain queued until flush() or flushSync().',
        'Await flush() and check the success flag before reading a result. The default configuration waits for submitted work to complete.',
      ],
      examples: [item],
      see: ['BUILTIN_SHADERS', 'SyncManager', 'BufferPool', 'ShaderManager'],
    };
  }
  if (key === 'matrix' && name === 'SyncManager') {
    return {
      details: [
        'Pass offsets and lengths in bytes. The download method interprets the transferred bytes as a Float32Array.',
        'The upload promise reports success or failure. Check the result before using the destination buffer.',
      ],
      examples: [item],
      see: ['BatchExecutor', 'BufferPool', 'GPUContext'],
    };
  }
  if (item) return { examples: [item] };
  if (detail.keys) {
    const product = name.slice(0, -'Dependencies'.length);
    const call = helpCall(links.get(product));
    return {
      usage: `create(${name})`,
      examples: [
        example(
          call ? `Use ${product} in a custom instance.` : 'Create an instance with this bundle.',
          `import { create } from '${specifier}';\n\nconst math = create(${name});` +
            (call ? `\nconsole.log(math.${call});` : '')
        ),
      ],
    };
  }
  const call = key === 'compat' && helpCall(entry);
  if (call)
    return {
      examples: [example('Call the compatibility function directly.', `console.log(${call});`)],
    };
  if (key === 'functions' && declaration.type === 'CoreUnit') {
    return {
      examples: [
        example(
          'Express the quantity in SI base units.',
          `console.log(${name}.toSI().toString());`
        ),
      ],
    };
  }
  return {};
}
