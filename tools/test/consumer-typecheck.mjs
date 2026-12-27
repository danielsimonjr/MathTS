#!/usr/bin/env node
/**
 * Consumer type check of the PACKED public packages.
 *
 * This script checks the declarations that npm consumers really receive. It does these steps:
 *   1. Build the workspace (`bun run build`), unless `--skip-build` is given.
 *   2. `npm pack` every non-private workspace package into a temporary directory.
 *   3. Install all tarballs, plus the repository's TypeScript version, into a temporary
 *      consumer project.
 *   4. Check the AssemblyScript binary each SHIPPED_WASM package must carry: present in
 *      the installed package, valid WebAssembly, and matching its SHA-384 manifest.
 *   5. Import every public entry point (each `exports` subpath that has `types`) and run
 *      `tsc --noEmit` with `strict` and `skipLibCheck: false`.
 *   6. In the same run, assert that every export which is a function at runtime is declared
 *      callable (or constructible). 131 `functions` exports (`det`, `inv`, `zeros`, ...)
 *      were once declared `unknown` or as their return value, so every consumer call
 *      needed a cast, and step 5 could not see it: an uncallable declaration is still a
 *      valid one.
 *
 *   7. Load every entry point by `import()` and by `require()` (Node >= 22.12 loads an ES module
 *      through `require()` when the package has a `default` export condition and no top-level
 *      await), bundle every browser-facing entry point with `esbuild --platform=browser` and
 *      scan the bundle for Node builtins, and run the README fences (see `readme-fences.mjs`).
 *      esbuild is installed in the temporary consumer only.
 *
 * Any compiler error, load error, browser-bundle finding, README fence problem or shipped-wasm
 * problem fails the run (exit 1), except the pre-existing
 * compiler errors in KNOWN_ERRORS. The monorepo's own `tsc` runs do not find these
 * errors: they read source, not the emitted `.d.ts`, and consumers with `skipLibCheck: false`
 * also check the emitted `.d.ts` against their own lib (for example TS2416 in core 0.15.0
 * `dist/map.d.ts`, where `keys()` returned `IterableIterator` but the TS >= 5.6 `Map` declares
 * `MapIterator`).
 *
 * Options:
 *   --module-resolution=<Bundler|NodeNext|both>  TypeScript modes to check. Default: Bundler.
 *   --packages=<dir,dir>                    Limit to these workspace directories.
 *   --skip-build                            Use the existing dist folders.
 *   --keep                                  Keep the temporary directory.
 *
 * Run it with `node` (never `bun run`): `[run] bun = true` would put it on Bun.
 */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { repoRoot, workspaceDirs } from './workspaces.mjs';
import { browserBundleProblems, loadProblems } from './consumer-checks.mjs';
import {
  entrySpecifiers,
  installInto,
  makeScratch,
  readEntryPolicy,
  runTsc,
} from './consumer-env.mjs';
import { fenceProblems } from './readme-fences.mjs';

/**
 * Pre-existing consumer errors, accepted by package and error code so that any NEW error fails.
 * Remove an entry when its cause is fixed; the script warns when an entry no longer matches.
 */
const KNOWN_ERRORS = [];

/**
 * Packages whose tarball must carry the AssemblyScript binary. `copy-wasm.mjs` fails
 * the build without it, but a publish from a machine with a stale cache could still
 * ship a dist that lacks it, and consumers would then silently run the JS fallback.
 * So the INSTALLED package is checked: the file exists, is valid WebAssembly, and its
 * SHA-384 matches the manifest beside it, which the loaders verify before instantiating.
 */
const SHIPPED_WASM = [
  { pkg: '@danielsimonjr/mathts-matrix', file: 'dist/wasm/mathts-as.wasm' },
  { pkg: '@danielsimonjr/mathts-functions', file: 'dist/wasm/mathts-as.wasm' },
];

/** Problems with the wasm shipped in the installed packages (empty when all are sound). */
function shippedWasmProblems(consumerDir, selectedNames) {
  const problems = [];
  for (const { pkg, file } of SHIPPED_WASM) {
    if (!selectedNames.has(pkg)) continue;
    const wasmPath = join(consumerDir, 'node_modules', pkg, file);
    if (!existsSync(wasmPath)) {
      problems.push(`${pkg}: ${file} is missing from the packed tarball`);
      continue;
    }
    const bytes = readFileSync(wasmPath);
    if (!WebAssembly.validate(bytes)) problems.push(`${pkg}: ${file} is not valid WebAssembly`);
    const manifestPath = join(dirname(wasmPath), 'wasm-manifest.json');
    if (!existsSync(manifestPath)) {
      problems.push(`${pkg}: no wasm-manifest.json beside ${file}`);
      continue;
    }
    const expected = JSON.parse(readFileSync(manifestPath, 'utf8'))[basename(file)];
    const actual = `sha384-${createHash('sha384').update(bytes).digest('base64')}`;
    if (expected !== actual) {
      problems.push(`${pkg}: manifest says ${expected ?? '(no entry)'} but ${file} is ${actual}`);
    }
  }
  return problems;
}

/**
 * Entry points the callability check cannot import: a worker script registers the
 * importing process as a pool worker (and throws outside a worker). They are still
 * type-checked by step 5.
 */
const WORKER_ENTRIES = new Set(Object.keys(readEntryPolicy().workerScripts));

/**
 * The exports of each entry point that are functions at runtime, read by importing the
 * installed packages in Node from the consumer directory.
 * @returns {Record<string, string[]>} specifier -> export names
 */
function runtimeFunctionExports(consumerDir, specifiers) {
  const outFile = join(consumerDir, '.runtime-functions.json');
  const script = [
    'import { writeFileSync } from "node:fs";',
    'const out = {};',
    'for (const s of JSON.parse(process.argv[1])) {',
    '  const m = await import(s);',
    "  out[s] = Object.keys(m).filter((k) => typeof m[k] === 'function');",
    '}',
    'writeFileSync(process.argv[2], JSON.stringify(out));',
    'process.exit(0);',
  ].join('\n');
  try {
    execFileSync(
      process.execPath,
      ['--input-type=module', '-e', script, JSON.stringify(specifiers), outFile],
      { cwd: consumerDir, stdio: 'inherit' }
    );
    return JSON.parse(readFileSync(outFile, 'utf8'));
  } finally {
    rmSync(outFile, { force: true });
  }
}

/**
 * A module asserting, one line per export, that each runtime function is declared callable.
 * @returns {{ text: string, lineNames: Map<number, string> }}
 */
function callableAssertions(specifiers, functionsBySpecifier) {
  const lines = [
    '// Generated by consumer-typecheck: every runtime-function export must be callable.',
    'type IsCallable<T> = [T] extends [(...args: never[]) => unknown]',
    '  ? true',
    '  : [T] extends [abstract new (...args: never[]) => unknown]',
    '    ? true',
    '    : [T] extends [{ prototype: unknown }]',
    '      ? true // a class with a private constructor, such as core BigNumber',
    '      : false;',
  ];
  specifiers.forEach((s, i) => lines.push(`import type * as m${i} from '${s}';`));
  const lineNames = new Map();
  let n = 0;
  specifiers.forEach((s, i) => {
    for (const name of functionsBySpecifier[s]) {
      const key = /^[A-Za-z_$][\w$]*$/.test(name) ? `.${name}` : `[${JSON.stringify(name)}]`;
      lines.push(`export const c${n++}: true = null as unknown as IsCallable<typeof m${i}${key}>;`);
      lineNames.set(lines.length, `${s} export '${name}'`);
    }
  });
  return { text: `${lines.join('\n')}\n`, lineNames };
}

/**
 * Exact-return cases. `Equals` is true only when the two types are identical, so a
 * declaration that is `unknown` or `any` fails here. An assignment to an annotated
 * `number` would pass for `any`. Each `ok…` constant is typed `true`, so the run fails
 * when the typed call returns a different type.
 */
const RETURNS_FIXTURE = [
  "import { Coefficient, hessian } from '@danielsimonjr/mathts-cas';",
  "import { median, mode, mad } from '@danielsimonjr/mathts-statistics';",
  "import { centerOfMass } from '@danielsimonjr/mathts-image';",
  "import { parallelFFT } from '@danielsimonjr/mathts-signal';",
  "import { matrix, bignumber } from '@danielsimonjr/mathts-functions';",
  "import { DenseMatrix } from '@danielsimonjr/mathts-matrix';",
  '',
  'type Equals<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2',
  '  ? true',
  '  : false;',
  '',
  "const coefficient = Coefficient('3*x^2 + 5*x + 1', 'x', 2);",
  'export const okCoefficient: Equals<typeof coefficient, string> = true;',
  "const symbolicHessian = hessian('x^2 + x*y + y^2', ['x', 'y']);",
  'export const okSymbolicHessian: Equals<typeof symbolicHessian, string[][]> = true;',
  'const xs: number[] = [1, 2, 3, 4, 5];',
  'const grid: number[][] = [',
  '  [1, 2],',
  '  [3, 4],',
  '];',
  'const center = centerOfMass(grid);',
  'export const okCenter: Equals<typeof center, number[]> = true;',
  'const centers = centerOfMass(grid, grid, [1, 2]);',
  'export const okCenters: Equals<typeof centers, number[][]> = true;',
  'const medianOf = median(xs);',
  'export const okMedian: Equals<typeof medianOf, number> = true;',
  'const modeOf = mode(xs);',
  'export const okMode: Equals<typeof modeOf, number[] | number> = true;',
  'const madOf = mad(xs);',
  'export const okMad: Equals<typeof madOf, number> = true;',
  'const scalarMedian = median(5, 2, 7);',
  'export const okScalarMedian: Equals<typeof scalarMedian, number> = true;',
  '// A 2-D array is flattened: the result is the same type as for a vector.',
  'const medianGrid = median(grid);',
  'export const okMedianGrid: Equals<typeof medianGrid, number> = true;',
  'const madGrid = mad(grid);',
  'export const okMadGrid: Equals<typeof madGrid, number> = true;',
  'const modeGrid = mode(grid);',
  'export const okModeGrid: Equals<typeof modeGrid, number[] | number> = true;',
  '// With a dimension the result is a number (1-D) or one number per slice (2-D).',
  'const medianAlong = median(grid, 0);',
  'export const okMedianAlong: Equals<typeof medianAlong, number | number[]> = true;',
  '// The public Matrix type is the Float64Array-backed class, so its elements are numbers.',
  'const dense = new DenseMatrix([',
  '  [1, 2],',
  '  [3, 4],',
  ']);',
  'const medianDense = median(dense);',
  'export const okMedianDense: Equals<typeof medianDense, number> = true;',
  'const madDense = mad(dense);',
  'export const okMadDense: Equals<typeof madDense, number> = true;',
  'const modeDense = mode(dense);',
  'export const okModeDense: Equals<typeof modeDense, number[] | number> = true;',
  '// A compat matrix (any element type, for example BigNumber) is typed `unknown`, and the',
  '// result of the call is `unknown`, not `number`.',
  'const compat = matrix([bignumber(1), bignumber(5), bignumber(3)]);',
  'const medianCompat = median(compat);',
  'export const okMedianCompat: Equals<typeof medianCompat, unknown> = true;',
  '// A wide input still compiles: the fallback overload returns unknown.',
  'export const wideMedian: unknown = median(xs as unknown[]);',
  'export async function fftBins(): Promise<void> {',
  '  const { real, imag } = await parallelFFT(new Float64Array([0, 1, 0, -1]));',
  '  const bins: Equals<typeof real, Float64Array> = true;',
  '  const bins2: Equals<typeof imag, Float64Array> = true;',
  '  console.log(bins, bins2, real.length, imag.length);',
  '}',
  '// A number[] gives the result at once, a Float64Array gives a Promise.',
  'const syncFft = parallelFFT([0, 1, 0, -1]);',
  'export const okSyncFft: Equals<',
  '  typeof syncFft,',
  '  { real: Float64Array; imag: Float64Array; originalLength: number }',
  '> = true;',
  'const asyncFft = parallelFFT(new Float64Array([0, 1, 0, -1]));',
  'export const okAsyncFft: Equals<',
  '  typeof asyncFft,',
  '  Promise<{ real: Float64Array; imag: Float64Array; originalLength: number }>',
  '> = true;',
  '// A read-only vector is valid input.',
  'const readOnly: readonly number[] = [0, 1, 0, -1];',
  'const readOnlyFft = parallelFFT(readOnly);',
  'export const okReadOnlyFft: Equals<',
  '  typeof readOnlyFft,',
  '  { real: Float64Array; imag: Float64Array; originalLength: number }',
  '> = true;',
  '// The runtime transform of a 2-D array is NaN, so the types must refuse it.',
  '// @ts-expect-error parallelFFT takes a vector, not a grid',
  'parallelFFT(grid);',
  '',
].join('\n');

const args = process.argv.slice(2);
const option = (name) => args.find((a) => a.startsWith(`--${name}=`))?.split('=')[1];
const flag = (name) => args.includes(`--${name}`);

const resolution = option('module-resolution') ?? 'Bundler';
if (!['Bundler', 'NodeNext', 'both'].includes(resolution)) {
  console.error(`consumer-typecheck: unknown --module-resolution=${resolution}`);
  process.exit(2);
}
const resolutions = resolution === 'both' ? ['Bundler', 'NodeNext'] : [resolution];
const onlyDirs = option('packages')?.split(',');

const isWindows = process.platform === 'win32';
/**
 * Run a command and stream its output.
 * @param {string} cmd - executable name.
 * @param {string[]} argv - arguments.
 * @param {string} cwd - working directory.
 */
function run(cmd, argv, cwd) {
  execFileSync(cmd, argv, { cwd, stdio: 'inherit', shell: isWindows });
}

function checkDeclarations(consumer, project, mode, lineNames) {
  console.log(`consumer-typecheck: checking declarations with moduleResolution ${mode}`);
  const diagnostics = runTsc(consumer, project).map((d) => {
    const line = Number(d.match(/^callable\.ts\((\d+),/)?.[1]);
    const name = lineNames.get(line);
    return name ? `${d}\n  -> ${name} is a function at runtime but not callable in its .d.ts` : d;
  });
  const hits = new Map(KNOWN_ERRORS.map((k) => [k, 0]));
  const unexpected = diagnostics.filter((d) => {
    const known = KNOWN_ERRORS.find(
      (k) => d.startsWith(`node_modules/${k.pkg}/`) && d.includes(`error ${k.code}:`)
    );
    if (known) hits.set(known, hits.get(known) + 1);
    return !known;
  });
  for (const [k, n] of hits) {
    if (n > 0)
      console.log(`consumer-typecheck [${mode}]: known ${k.code} x${n} in ${k.pkg} (${k.reason})`);
    else
      console.warn(
        `consumer-typecheck [${mode}]: WARNING known entry ${k.pkg} ${k.code} no longer matches; remove it`
      );
  }
  return unexpected.map((diagnostic) => `[${mode}] ${diagnostic}`);
}

const packages = workspaceDirs()
  .filter((dir) => !onlyDirs || onlyDirs.includes(dir))
  .map((dir) => ({
    dir,
    pkg: JSON.parse(readFileSync(join(repoRoot, dir, 'package.json'), 'utf8')),
  }))
  .filter(({ pkg }) => !pkg.private);
if (packages.length === 0) {
  console.error('consumer-typecheck: no public packages selected');
  process.exit(2);
}

if (!flag('skip-build')) run('bun', ['run', 'build'], repoRoot);

const work = makeScratch('mathts-consumer-', { keep: flag('keep') });
const tarballs = join(work, 'tarballs');
const consumer = join(work, 'consumer');
let exitCode = 1;
mkdirSync(tarballs);
try {
  for (const { dir } of packages) {
    run(
      'npm',
      ['pack', '--ignore-scripts', '--silent', '--pack-destination', tarballs],
      join(repoRoot, dir)
    );
  }
  const tgz = readdirSync(tarballs).filter((f) => f.endsWith('.tgz'));
  const installedVersion = (name) =>
    JSON.parse(readFileSync(join(repoRoot, 'node_modules', name, 'package.json'), 'utf8')).version;
  const tsVersion = installedVersion('typescript');
  // plot/render is a Node entry (it uses Buffer), so the consumer is a Node consumer.
  const nodeTypesVersion = installedVersion('@types/node');
  const npmVersion = execFileSync('npm', ['--version'], {
    encoding: 'utf8',
    shell: isWindows,
  }).trim();

  // Every public entry point that declares types.
  const specifiers = packages.flatMap(({ pkg }) => {
    const exp = pkg.exports ?? { '.': { types: pkg.types } };
    return Object.entries(exp)
      .filter(([, target]) => typeof target === 'object' && target !== null && target.types)
      .map(([sub]) => (sub === '.' ? pkg.name : `${pkg.name}/${sub.slice(2)}`));
  });

  const files = {
    'package.json': JSON.stringify(
      { name: 'mathts-consumer', private: true, type: 'module' },
      null,
      2
    ),
    'index.ts':
      specifiers.map((s, i) => `import * as m${i} from '${s}';`).join('\n') +
      `\nexport const all = [${specifiers.map((_, i) => `m${i}`).join(', ')}];\n`,
    'returns.ts': RETURNS_FIXTURE,
  };
  if (specifiers.includes('@danielsimonjr/mathts-compat')) {
    files['index.ts'] += [
      "import math, { all as factories, create, type ConfigOptions, type MathJsInstance } from '@danielsimonjr/mathts-compat';",
      "declare module '@danielsimonjr/mathts-compat' { interface MathJsInstance { testFun(): number } }",
      "const options: ConfigOptions = { number: 'Fraction' };",
      'const instance = create(factories, options);',
      'const extensions = { testFun: () => 5 };',
      'for (const target of [instance, instance.create(factories, options), math]) {',
      '  target.import(extensions);',
      '  const typed: MathJsInstance = target;',
      '  const result: number = typed.testFun();',
      '}',
    ].join('\n');
    for (const [name, fixture] of [
      ['collections', 'types/collection-type-consumer.mts'],
      ['vector-callbacks', 'types/vector-callback-type-consumer.mts'],
      ['expressions', 'expression/parse-and-evaluate/expression-type-consumer.mts'],
      ['units', 'units/reflection-and-types/unit-type-consumer.mts'],
      ['public-type-scan', 'types/public-type-scan-consumer.mts'],
    ]) {
      files[`${name}.mts`] = readFileSync(join(repoRoot, 'compat/tests', fixture), 'utf8');
      files['index.ts'] += `\nimport './${name}.mjs';\n`;
    }
  }
  const projects = resolutions.map((mode, index) => {
    const project = index === 0 ? 'tsconfig.json' : 'tsconfig.nodenext.json';
    files[project] = JSON.stringify(
      {
        compilerOptions: {
          strict: true,
          skipLibCheck: false,
          noEmit: true,
          target: 'ES2022',
          lib: ['ESNext', 'DOM'],
          module: mode === 'NodeNext' ? 'NodeNext' : 'ESNext',
          moduleResolution: mode,
          types: ['node'],
        },
        files: ['index.ts', 'callable.ts', 'returns.ts'],
      },
      null,
      2
    );
    return { mode, project };
  });
  mkdirSync(consumer);
  for (const [name, text] of Object.entries(files)) writeFileSync(join(consumer, name), text);

  installInto(consumer, [
    `typescript@${tsVersion}`,
    `@types/node@${nodeTypesVersion}`,
    `esbuild@${installedVersion('esbuild')}`,
    ...tgz.map((f) => join(tarballs, f)),
  ]);

  console.log(
    `consumer-typecheck: ${packages.length} packages, ${specifiers.length} entry points, ` +
      `moduleResolution ${resolution}, TypeScript ${tsVersion}, npm ${npmVersion}`
  );
  const selectedNames = new Set(packages.map(({ pkg }) => pkg.name));
  const wasmProblems = shippedWasmProblems(consumer, selectedNames);
  const wasmChecked = SHIPPED_WASM.filter(({ pkg }) => selectedNames.has(pkg)).length;
  if (wasmProblems.length > 0) {
    for (const problem of wasmProblems) console.error(`consumer-typecheck: ${problem}`);
  } else if (wasmChecked > 0) {
    console.log(`consumer-typecheck: shipped wasm OK in ${wasmChecked} package(s)`);
  }
  const importable = specifiers.filter((s) => !WORKER_ENTRIES.has(s));
  const functionsBySpecifier = runtimeFunctionExports(consumer, importable);
  const callable = callableAssertions(importable, functionsBySpecifier);
  writeFileSync(join(consumer, 'callable.ts'), callable.text);
  console.log(
    `consumer-typecheck: asserting ${callable.lineNames.size} runtime-function exports are callable`
  );
  const unexpected = projects.flatMap(({ mode, project }) =>
    checkDeclarations(consumer, project, mode, callable.lineNames)
  );
  // Load, browser-bundle and README-fence checks.
  const policy = readEntryPolicy();
  const jsEntries = entrySpecifiers(packages);
  const loadIssues = loadProblems(consumer, jsEntries, policy);
  const browserEntries = jsEntries.filter((s) => !(s in policy.notBrowserFacing));
  const bundle = browserBundleProblems(consumer, browserEntries);
  const fences = fenceProblems(
    consumer,
    packages.map(({ pkg }) => pkg.name)
  );
  const extra = [...loadIssues, ...bundle.problems, ...fences.problems];
  console.log(
    `consumer-typecheck: loaded ${jsEntries.length} entries by import() and require(), ` +
      `bundled ${browserEntries.length} for the browser, ran README fences ` +
      `(${fences.counts.node} node, ${fences.counts.browser} browser, ${fences.counts.example} example)`
  );
  for (const problem of extra) console.error(`consumer-typecheck: ${problem}`);

  if (unexpected.length === 0 && wasmProblems.length === 0 && extra.length === 0) {
    console.log('consumer-typecheck: PASS (0 unexpected errors)');
    exitCode = 0;
  } else if (unexpected.length === 0) {
    console.error(
      `consumer-typecheck: FAIL (${wasmProblems.length} shipped-wasm problem(s), ${extra.length} load/bundle/fence problem(s))`
    );
  } else {
    console.error(unexpected.join('\n'));
    console.error(`consumer-typecheck: FAIL (${unexpected.length} unexpected errors)`);
  }
} finally {
  if (flag('keep')) console.log(`consumer-typecheck: kept ${work}`);
}
process.exit(exitCode);
