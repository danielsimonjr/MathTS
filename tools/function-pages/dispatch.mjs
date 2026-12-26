/**
 * Source evidence for optional acceleration paths. Restrict this to reviewed
 * bridge APIs. No entry means unknown, and a call does not imply the runtime
 * selected an accelerator. In particular, a WASM bridge can always use JS.
 */
import { existsSync, readFileSync } from 'node:fs';
import { join, posix } from 'node:path';
import ts from 'typescript-parser';

const policyPath = 'core/src/platform/wasm-policy.ts';
const matrix = '@danielsimonjr/mathts-matrix';
const gpuCalls = new Set([
  'fftGpuDispatch',
  'fft2dGpuDispatch',
  'convolveGpuDispatch',
  'elementwiseChainGpuDispatch',
  'elementwiseChainReduceGpuDispatch',
]);
const matrixCalls = new Set(['multiplyAsync', 'addAsync', 'transposeAsync', 'scaleAsync']);

// Only report kernels present in the default policy. Numeric thresholds in
// this table are policy bands, not promises about the crossover at runtime.
function policyKeys(root) {
  const path = join(root, policyPath);
  const source = ts.createSourceFile(path, readFileSync(path, 'utf8'), ts.ScriptTarget.Latest);
  for (const statement of source.statements) {
    if (!ts.isVariableStatement(statement)) continue;
    for (const d of statement.declarationList.declarations) {
      if (d.name.getText(source) !== 'WASM_DISPATCH_POLICY') continue;
      if (!d.initializer || !ts.isObjectLiteralExpression(d.initializer)) break;
      return new Set(
        d.initializer.properties.map((p) => {
          if (!ts.isPropertyAssignment(p) || !ts.isIdentifier(p.name))
            throw new Error('Review kernel names in ' + policyPath);
          return p.name.text;
        })
      );
    }
  }
  throw new Error('Review dispatch policy in ' + policyPath);
}

function imported(declaration, file) {
  if (!declaration || !ts.isImportSpecifier(declaration) || declaration.isTypeOnly) return;
  const clause = declaration.parent.parent;
  if (clause.isTypeOnly) return;
  const path = clause.parent.moduleSpecifier.text;
  return {
    path: path.startsWith('.') ? posix.join(posix.dirname(file), path) : path,
    name: (declaration.propertyName ?? declaration.name).text,
  };
}

function analyze(root, file, kernels) {
  const path = join(root, file);
  // Resolve names within a single file, including imported aliases and local
  // shadows. Do not load dependencies or require a build of any package.
  const program = ts.createProgram([path], { noResolve: true, noLib: true, types: [] });
  const checker = program.getTypeChecker();
  const source = program.getSourceFile(path);
  const binding = (id) =>
    checker
      .getSymbolAtLocation(id)
      ?.declarations?.find((d) => !ts.isFunctionDeclaration(d) || d.body);
  const routes = new Map();
  function scan(body) {
    const result = new Set();
    const seen = new Set();
    function wasm(key) {
      if (kernels.has(key)) result.add('WASM (`' + key + '`)');
    }
    function call(fn, args) {
      if (ts.isPropertyAccessExpression(fn) && ts.isIdentifier(fn.expression)) {
        const receiver = binding(fn.expression);
        const method = fn.name.text;
        let ref = imported(receiver, file);
        // The parallel wrappers allow callers to supply their own pool.
        if (
          receiver &&
          ts.isVariableDeclaration(receiver) &&
          receiver.initializer &&
          ts.isBinaryExpression(receiver.initializer)
        ) {
          const init = receiver.initializer;
          if (
            init.operatorToken.kind === ts.SyntaxKind.QuestionQuestionToken &&
            ts.isIdentifier(init.right)
          )
            ref = imported(binding(init.right), file);
        }
        if (ref?.path === matrix && ref.name === 'gpuMatrixBackend' && matrixCalls.has(method))
          result.add('WebGPU (f32)');
        if (
          ref?.path === matrix &&
          ref.name === 'backendManager' &&
          (method === 'multiply' || (method === 'selectBackend' && args[1]?.text === 'multiply'))
        )
          result.add('WASM (matrix multiplication)');
        if (
          ref?.name === 'computePool' &&
          ((ref.path === '@danielsimonjr/mathts-parallel' && method === 'fftBatch') ||
            ref.path === 'parallel/src/ComputePool.js')
        )
          result.add('worker pool (`' + method + '`)');
      }
      if (!ts.isIdentifier(fn)) return;
      const d = binding(fn);
      if (!d) return;
      // FFT and convolution expose wrappers around local functions.
      if (ts.isFunctionDeclaration(d) && d.body && d.parent === source && !seen.has(d.body)) {
        seen.add(d.body);
        visit(d.body);
        return;
      }
      const ref = imported(d, file);
      if (!ref) return;
      const { path, name } = ref;
      if (
        (path === 'signal/src/gpu.js' || path === 'functions/src/gpu-kernels/index.js') &&
        gpuCalls.has(name)
      )
        result.add('WebGPU (f32)');
      if (
        path === matrix + '/internal' &&
        name === 'f64UnaryDispatched' &&
        args[1] &&
        ts.isStringLiteral(args[1])
      )
        wasm('array_' + args[1].text + '_ptr');
      if (
        path === 'functions/src/wasm/elementwise/wasm-bridge.js' &&
        name === 'elementwiseChainDispatch'
      )
        wasm('fused_chain');
      if (path === 'functions/src/wasm/special/array-dispatch/orthogonal-poly.js') {
        if (name === 'chebyshevTDispatch') wasm('chebyshev_t_ptr');
        if (name === 'legendrePDispatch') wasm('legendre_p_ptr');
      }
    }
    function visit(node) {
      if (ts.isCallExpression(node)) call(node.expression, node.arguments);
      // Typed overloads can name an implementation instead of calling it inline.
      if (
        ts.isPropertyAssignment(node) &&
        ts.isStringLiteral(node.name) &&
        ts.isIdentifier(node.initializer)
      )
        call(node.initializer, []);
      ts.forEachChild(node, visit);
    }
    seen.add(body);
    visit(body);
    return [...result].sort();
  }
  for (const stmt of source.statements) {
    if (!stmt.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword)) continue;
    if (ts.isFunctionDeclaration(stmt) && stmt.body && stmt.name)
      routes.set(stmt.name.text, scan(stmt.body));
    if (ts.isVariableStatement(stmt))
      for (const d of stmt.declarationList.declarations)
        if (ts.isIdentifier(d.name) && d.initializer) routes.set(d.name.text, scan(d.initializer));
  }
  return routes;
}

/** Cache only the route strings per run, never TypeScript programs. */
export function dispatchReader(root) {
  const cache = new Map();
  let kernels;
  return ({ sourceFile: file, canonicalName, name }) => {
    if (
      !file ||
      !/^(?:arithmetic\/src\/arith-dispatch|trigonometry\/src\/trig-dispatch|functions\/src\/typed\/(?:fast-paths|special)|signal\/src\/typed\/signal-processing|parallel\/src\/operations)\/[\w-]+\.ts$/.test(
        file
      )
    )
      return [];
    if (!cache.has(file)) {
      if (!existsSync(join(root, file))) return [];
      kernels ??= policyKeys(root);
      cache.set(file, analyze(root, file, kernels));
    }
    return cache.get(file).get(canonicalName ?? name) ?? [];
  };
}
