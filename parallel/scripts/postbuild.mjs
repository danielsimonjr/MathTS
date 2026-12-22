// Post-build step for @danielsimonjr/mathts-parallel (worker pool declarations).
//
// The published declarations must be self-contained: a consumer with `skipLibCheck: false`
// and no `@types/node` has to load them. They therefore name no type of the `workerpool`
// package (its own `.d.ts` files import `child_process` and `worker_threads`) and no
// DOM or Node global. `src/pool-types.ts` holds the pool types instead.
//
// This script runs strictly AFTER `tsc -p tsconfig.dts.json` and fails the build when a
// declaration file still imports `workerpool`, has a triple-slash path reference, or names
// the DOM `Transferable`.
import {
  copyFileSync,
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const pkgRoot = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const dist = path.join(pkgRoot, 'dist');
if (!existsSync(path.join(dist, 'index.d.ts'))) {
  throw new Error(
    `postbuild: expected ${dist}/index.d.ts to exist (run after the tsc declaration step)`
  );
}

const forbidden = [
  [/from\s+['"]workerpool['"]|import\(['"]workerpool['"]\)/, "imports 'workerpool'"],
  [/vendored-workerpool/, "references 'vendored-workerpool'"],
  [/reference\s+path=/, 'has a triple-slash path reference'],
  [/(?<![\w.])Transferable\b/, "names the DOM 'Transferable'"],
];
const problems = [];
for (const name of readdirSync(dist).filter((f) => f.endsWith('.d.ts'))) {
  const text = readFileSync(path.join(dist, name), 'utf8');
  // Ignore comment lines, which may quote the names above.
  const code = text
    .split(/\r?\n/)
    .filter((line) => !/^\s*(\*|\/\/|\/\*)/.test(line))
    .join('\n');
  for (const [re, what] of forbidden) if (re.test(code)) problems.push(`${name} ${what}`);
}
if (problems.length > 0) {
  throw new Error(
    `postbuild: published declarations are not self-contained:\n${problems.join('\n')}`
  );
}

// The `"./worker"` export names `./dist/worker.d.ts`, but `tsc` emits the worker
// declaration next to its source, at `dist/workerpool/worker.d.ts`. Copy it (and its
// declaration map) to the path the export names.
for (const name of ['worker.d.ts', 'worker.d.ts.map']) {
  const from = path.join(dist, 'workerpool', name);
  if (!existsSync(from)) {
    throw new Error(`postbuild: expected ${from} to exist (run after the tsc declaration step)`);
  }
  copyFileSync(from, path.join(dist, name));
}

// The copied declaration map still holds paths relative to `dist/workerpool/`
// (`../../src/...`). One directory up, each source path needs one `../` fewer.
const copiedMap = path.join(dist, 'worker.d.ts.map');
const map = JSON.parse(readFileSync(copiedMap, 'utf8'));
map.sources = map.sources.map((source) => {
  if (!source.startsWith('../')) {
    throw new Error(`postbuild: unexpected source path ${source} in ${copiedMap}`);
  }
  return source.slice('../'.length);
});
writeFileSync(copiedMap, JSON.stringify(map));

// Copy the vendored CommonJS workerpool runtime into `dist/vendored-workerpool/` so
// `ensure-js-sourcemaps.mjs` emits maps for every packed `.js` file and the build-only
// `browser-bundle.js` stays out of the published tarball.
const vendorSrc = path.join(pkgRoot, 'vendored-workerpool');
const vendorDist = path.join(dist, 'vendored-workerpool');
mkdirSync(vendorDist, { recursive: true });
cpSync(path.join(vendorSrc, 'cjs'), path.join(vendorDist, 'cjs'), { recursive: true });
for (const file of ['package.json', 'LICENSE', 'NOTICE']) {
  copyFileSync(path.join(vendorSrc, file), path.join(vendorDist, file));
}
