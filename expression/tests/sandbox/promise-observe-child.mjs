/**
 * Child process for promise-observe.test.ts.
 * argv[2] selects the case. Prints "alive" and exits 0 only if the process
 * is still running after the rejected promise has had a turn to settle.
 */
import { createEvaluate } from '../../src/evaluator/evaluate.ts';
import { createParse } from '../../src/parsing/parse.ts';
const mode = process.argv[2];
const parse = createParse();
const evaluate = createEvaluate(parse, {});
const factoryMath = { config: { matrix: 'Array' } };

async function boom() {
  throw new Error('async rejection');
}

function scopeFor(kind) {
  if (kind === 'symbol' || kind === 'nested') {
    return { p: Promise.reject(new Error('scope rejection')) };
  }
  if (kind === 'method') {
    return { o: { f: boom } };
  }
  return { f: boom };
}

function runSafe(expr, scope) {
  try {
    evaluate(expr, scope);
  } catch {
    // The safe policy refuses a promise. The rejection must still be observed.
  }
}

function runUnsafe(expr, scope) {
  const result = evaluate(expr, scope, { unsafe: true });
  void result;
}

function runFactory(expr, scope) {
  const node = parse(expr);
  try {
    const compiled = node._compile(factoryMath, {});
    compiled(new Map(Object.entries(scope)), {}, null);
  } catch {
    // Factory compile returns the promise or throws later. Either way the
    // rejection must be observed.
  }
}

const cases = {
  'safe-symbol': () => runSafe('p', scopeFor('symbol')),
  'safe-nested': () => runSafe('[p]', scopeFor('nested')),
  'safe-call': () => runSafe('f()', scopeFor('call')),
  'safe-method': () => runSafe('o.f()', scopeFor('method')),
  'safe-block': () => runSafe('f(); 2', scopeFor('call')),
  'unsafe-symbol': () => runUnsafe('p', scopeFor('symbol')),
  'unsafe-nested': () => runUnsafe('[p]', scopeFor('nested')),
  'unsafe-call': () => runUnsafe('f()', scopeFor('call')),
  'unsafe-method': () => runUnsafe('o.f()', scopeFor('method')),
  'factory-symbol': () => runFactory('p', scopeFor('symbol')),
  'factory-nested': () => runFactory('[p]', scopeFor('nested')),
  'factory-call': () => runFactory('f()', scopeFor('call')),
  'factory-method': () => runFactory('o.f()', scopeFor('method')),
};

const run = cases[mode];
if (!run) {
  console.error('unknown mode', mode);
  process.exit(2);
}
run();

await new Promise((resolve) => setTimeout(resolve, 80));
console.log('alive');
