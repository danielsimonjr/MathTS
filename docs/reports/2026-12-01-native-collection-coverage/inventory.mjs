// Run with Bun. The first argument selects a built worktree, the second its audit output,
// and the third a TypeScript compiler package that exposes the JavaScript checker API.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const [candidate, auditFile, compiler, ...flags] = process.argv.slice(2);
const manifestFlag = flags.find((flag) => flag.startsWith('--manifest='));
const mathjsOnly = flags.includes('--mathjs');
const root = path.resolve(candidate);
const require = createRequire(import.meta.url);
const ts = require(compiler);
const load = (file) => import(pathToFileURL(path.join(root, file)).href);
const math = await load('functions/dist/index.js');
const { CALLS } = await load('functions/tests/fixtures/public-api-calls.ts');
const configPath = path.join(root, 'functions/tsconfig.json');
const config = ts.readConfigFile(configPath, ts.sys.readFile);
const options = ts.parseJsonConfigFileContent(config.config, ts.sys, path.dirname(configPath));
const program = ts.createProgram(options.fileNames, options.options);
const checker = program.getTypeChecker();
const entry = program.getSourceFile(path.join(root, 'functions/src/index.ts'));
const runs = new Map();
for (const line of readFileSync(auditFile, 'utf8').trim().split('\n').slice(1)) {
  const [label, direct, expression] = line.split('\t');
  const [, name, index] = /^(\w+)(?:\[(\d+)\])?$/.exec(label);
  if (!CALLS[name]?.[index ?? 0]) throw Error('Missing fixture ' + label);
  if (!runs.has(name)) runs.set(name, []);
  runs.get(name).push({ index: Number(index ?? 0), direct, expression });
}
const manifest = new Map();
if (manifestFlag) {
  for (const line of readFileSync(manifestFlag.slice('--manifest='.length), 'utf8').split('\n')) {
    if (!line.trim()) continue;
    const entry = JSON.parse(line);
    if (!manifest.has(entry.name)) manifest.set(entry.name, []);
    manifest.get(entry.name).push(entry);
  }
}
const mathjs = mathjsOnly
  ? createRequire(path.join(root, 'functions/package.json'))('mathjs')
  : null;
const typedArray = /^(?:(?:Uint|Int|Float)\d+(?:Clamped)?|Big(?:Int|Uint)64)Array$/;
const matrixClass = /^(?:Matrix|DenseMatrix|SparseMatrix|MatrixData)$/;
const numericArray = (x) =>
  Array.isArray(x) && x.every((v) => Number.isFinite(v) || numericArray(v));
const boxed = (x) =>
  numericArray(x) || x instanceof Float64Array || (x && numericArray(x.re) && numericArray(x.im));
function kind(type, seen = new Set()) {
  if (!type || seen.has(type)) return [];
  seen = new Set(seen).add(type);
  if (type.isUnionOrIntersection()) return type.types.flatMap((t) => kind(t, seen));
  if (type.flags & ts.TypeFlags.TypeParameter) {
    const bound = checker.getBaseConstraintOfType(type);
    return bound ? kind(bound, seen) : ['unconstrained'];
  }
  if (type.flags & (ts.TypeFlags.Any | ts.TypeFlags.Unknown)) return ['unconstrained'];
  if (type.getCallSignatures().length) return [];
  const symbol = type.getSymbol()?.getName() ?? '';
  if (typedArray.test(symbol)) return ['typed-sample'];
  if (matrixClass.test(symbol)) return ['matrix'];
  if (checker.isArrayType(type) || checker.isTupleType(type) || symbol === 'ArrayLike') {
    const parts = checker.getTypeArguments(type);
    const units = parts.flatMap((t) => kind(t, seen));
    const numeric = parts.some(
      (t) =>
        t.flags & ts.TypeFlags.NumberLike ||
        (t.isUnion() && t.types.some((v) => v.flags & ts.TypeFlags.NumberLike))
    );
    if (numeric || units.some((k) => ['numeric-array', 'typed-sample', 'matrix'].includes(k)))
      return ['numeric-array'];
    if (units.includes('unconstrained')) return ['generic-array'];
    return ['domain-array'];
  }
  if (
    type.flags & ts.TypeFlags.Object &&
    type.getNumberIndexType()?.flags & ts.TypeFlags.NumberLike
  )
    return ['numeric-indexed'];
  if (type.getProperty('toArray') && (type.getProperty('size') || type.getProperty('shape')))
    return ['matrix-contract'];
  return [];
}
function dispatchKind(token) {
  if (token === 'Array') return 'dispatch-array';
  if (matrixClass.test(token)) return 'matrix';
  if (typedArray.test(token)) return 'typed-sample';
  if (token === 'any') return 'unconstrained';
}
// These positions describe storage, dimensions or traversal, independently of their element type.
const domainRoles = new Map([
  ['csCounts:2', 'elimination tree'],
  ['csCounts:3', 'postorder'],
  ['csSpsolve:4', 'mutable index workspace'],
  ['csSpsolve:5', 'mutable solution workspace'],
  ['csSpsolve:6', 'inverse permutation'],
  ['csSymperm:2', 'inverse permutation'],
  ['solveBoxLcp:5', 'mutable solution buffer'],
  ...['identity', 'ones', 'zeros', 'random', 'randomInt'].map((name) => [
    name + ':1',
    'output dimensions',
  ]),
  ['reshape:2', 'output dimensions'],
  ['resize:2', 'output dimensions'],
  ['index:1', 'index specification'],
  ['indexFn:1', 'index specification'],
]);
const rows = [];
for (const exp of checker.getExportsOfModule(checker.getSymbolAtLocation(entry))) {
  const name = exp.getName();
  if (typeof math[name] !== 'function') continue;
  if (mathjs && typeof mathjs[name] !== 'function') continue;
  const sym = exp.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(exp) : exp;
  const decl = sym.valueDeclaration ?? sym.declarations?.[0];
  if (!decl) continue;
  const operands = new Map();
  const record = (i, label, kinds, rest) => {
    if (!kinds.length) return;
    if (!operands.has(i)) operands.set(i, { labels: new Set(), kinds: new Set(), rest: false });
    const op = operands.get(i);
    op.labels.add(label);
    kinds.forEach((k) => op.kinds.add(k));
    op.rest ||= rest;
  };
  const fn = checker.getTypeOfSymbolAtLocation(sym, decl);
  for (const sig of fn.getCallSignatures()) {
    sig.parameters.forEach((p, i) => {
      const d = p.valueDeclaration ?? decl;
      const type = checker.getTypeOfSymbolAtLocation(p, d);
      const rest = !!d.dotDotDotToken;
      function positional(value, index, variadic) {
        if (
          variadic &&
          math[name].signatures &&
          value.flags & (ts.TypeFlags.Unknown | ts.TypeFlags.Any)
        )
          return;
        record(index, p.getName() + ': ' + checker.typeToString(value), kind(value), variadic);
      }
      function spread(value) {
        if (value.isUnion()) return value.types.forEach(spread);
        if (checker.isTupleType(value)) {
          checker
            .getTypeArguments(value)
            .forEach((part, j) =>
              positional(
                part,
                i + j,
                Boolean(value.target.elementFlags[j] & ts.ElementFlags.Variable)
              )
            );
          return;
        }
        positional(
          checker.isArrayType(value) ? checker.getTypeArguments(value)[0] : value,
          i,
          true
        );
      }
      if (rest) spread(type);
      else positional(type, i, false);
    });
  }
  for (const sig of Object.keys(math[name].signatures ?? {})) {
    sig.split(',').forEach((token, i) => {
      const rest = token.startsWith('...');
      const parts = token.replace(/^\.\.\./, '').split('|');
      const matched = parts.filter((t) => dispatchKind(t));
      record(i, matched.join('|'), matched.map(dispatchKind), rest);
    });
  }
  // A successfully substituted fixture can also expose a collection behind an opaque options record.
  for (const run of runs.get(name) ?? []) {
    CALLS[name][run.index].forEach((v, i) => {
      if (boxed(v) && !operands.has(i) && ![...operands].some(([j, op]) => op.rest && j < i))
        record(i, 'fixture', ['observed-only'], false);
    });
  }
  for (const [i, op] of operands) {
    const results = (runs.get(name) ?? []).filter((r) => {
      const args = CALLS[name][r.index];
      return op.rest ? args.slice(i).some(boxed) : boxed(args[i]);
    });
    const kinds = [...op.kinds].sort();
    let status = 'fixture gap';
    const source = path.relative(root, decl.getSourceFile().fileName);
    const storageKernel = [
      'functions/src/geometry/frustum.ts',
      'functions/src/geometry/sym3.ts',
      'functions/src/geometry/kernels.generated.ts',
      'functions/src/geometry/mat4.ts',
    ].includes(source);
    const role = storageKernel
      ? 'offset-addressed kernel buffer'
      : domainRoles.get(name + ':' + (i + 1));
    const collected = (manifest.get(name) ?? []).filter((entry) =>
      entry.positions.some((position) => (op.rest ? position >= i + 1 : position === i + 1))
    );
    if (collected.length) status = 'collection contract observed';
    else if (results.length)
      status = results.every((r) => r.expression !== undefined) ? 'exercised' : 'incomplete run';
    else if (role) status = 'domain operand';
    else if (
      kinds.every((k) => k === 'typed-sample' || k === 'unconstrained') &&
      kinds.includes('typed-sample')
    )
      status = 'typed-buffer fixture gap';
    else if (kinds.every((k) => k === 'unconstrained')) status = 'unknown contract';
    else if (kinds.every((k) => k === 'domain-array')) status = 'domain collection';
    const evidence = results
      .map((r) => r.index + ':' + r.direct + '/' + (r.expression ?? 'unobserved'))
      .join('; ');
    const collectionEvidence = collected
      .map(
        (r) =>
          `collection case ${r.case} operands ${r.positions.join('+')}: ${r.representations.join(', ')}; expression ${r.expressionEligible ? 'eligible' : 'skipped'}; ${r.differences.length ? r.differences.join(', ') : 'no observed differences'}`
      )
      .join('; ');

    rows.push([
      name,
      i + 1,
      op.rest ? 'yes' : 'no',
      status,
      role ?? '',
      kinds.join(', '),
      [...op.labels].sort().join('; '),
      [evidence, collectionEvidence].filter(Boolean).join('; '),
      source,
    ]);
  }
}
rows.sort((a, b) => a[0].localeCompare(b[0], 'en') || a[1] - b[1]);
console.log(
  'export\targument\tvariadic\tcoverage\trole\tcollection evidence\tdeclaration or dispatch token\tfixture index:direct/expression\tsource'
);
for (const row of rows) console.log(row.map((v) => String(v).replace(/[\t\n]/g, ' ')).join('\t'));
